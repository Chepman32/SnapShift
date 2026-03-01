import Foundation
import ImageIO
import UniformTypeIdentifiers
import UIKit
import React

@objc(RNImageConverter)
class RNImageConverter: NSObject {
  private let queue = DispatchQueue(label: "com.snapshift.converter", qos: .userInitiated)
  private var cancelledIds: Set<String> = []
  private let lock = NSLock()

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc
  func getSupportedFormats(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve([
      "input": ["png", "jpeg", "webp", "heic"],
      "output": ["png", "jpeg", "webp", "heic"]
    ])
  }

  @objc
  func getImageMetadata(
    _ imagePath: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    queue.async {
      do {
        let normalized = self.normalizedPath(imagePath)
        let metadata = try self.buildMetadata(path: normalized)
        resolve(metadata)
      } catch {
        reject("metadata_error", error.localizedDescription, error)
      }
    }
  }

  @objc
  func convertImage(
    _ sourcePath: String,
    outputFormat: String,
    quality: NSNumber,
    options: NSDictionary,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    queue.async {
      do {
        let converted = try self.convertSingle(
          sourcePath: sourcePath,
          outputFormat: outputFormat,
          quality: quality.floatValue,
          options: options
        )
        resolve([
          "outputPath": converted.outputPath,
          "metadata": converted.metadata
        ])
      } catch {
        reject("convert_error", error.localizedDescription, error)
      }
    }
  }

  @objc
  func convertBatch(
    _ sourcePaths: [String],
    outputFormat: String,
    quality: NSNumber,
    options: NSDictionary,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    queue.async {
      var outputPaths: [String] = []
      var failed: [[String: String]] = []

      for sourcePath in sourcePaths {
        do {
          let converted = try self.convertSingle(
            sourcePath: sourcePath,
            outputFormat: outputFormat,
            quality: quality.floatValue,
            options: options
          )
          outputPaths.append(converted.outputPath)
        } catch {
          failed.append([
            "sourcePath": sourcePath,
            "reason": error.localizedDescription
          ])
        }
      }

      resolve([
        "outputPaths": outputPaths,
        "failed": failed
      ])
    }
  }

  @objc
  func cancelConversion(
    _ conversionId: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    lock.lock()
    cancelledIds.insert(conversionId)
    lock.unlock()
    resolve(nil)
  }

  private func normalizedPath(_ path: String) -> String {
    if path.hasPrefix("file://") {
      return String(path.dropFirst(7))
    }

    return path
  }

  private func destinationUTI(for format: String) -> String {
    switch format.lowercased() {
    case "png":
      return UTType.png.identifier
    case "jpeg", "jpg":
      return UTType.jpeg.identifier
    case "webp":
      if #available(iOS 14.0, *) {
        return UTType.webP.identifier
      }
      return UTType.jpeg.identifier
    case "heic", "heif":
      if #available(iOS 11.0, *) {
        return UTType.heic.identifier
      }
      return UTType.jpeg.identifier
    default:
      return UTType.jpeg.identifier
    }
  }

  private func fileExtension(for format: String) -> String {
    switch format.lowercased() {
    case "png":
      return "png"
    case "jpeg", "jpg":
      return "jpg"
    case "webp":
      return "webp"
    case "heic", "heif":
      return "heic"
    default:
      return "jpg"
    }
  }

  private func convertedDirectory() throws -> URL {
    let formatter = DateFormatter()
    formatter.dateFormat = "yyyy-MM-dd"
    let folder = formatter.string(from: Date())

    let root = try FileManager.default
      .url(
        for: .documentDirectory,
        in: .userDomainMask,
        appropriateFor: nil,
        create: true
      )
      .appendingPathComponent("SnapShift")
      .appendingPathComponent("Converted")
      .appendingPathComponent(folder)

    try FileManager.default.createDirectory(
      at: root,
      withIntermediateDirectories: true,
      attributes: nil
    )

    return root
  }

  private func convertSingle(
    sourcePath: String,
    outputFormat: String,
    quality: Float,
    options: NSDictionary
  ) throws -> (outputPath: String, metadata: [String: Any]) {
    let normalized = normalizedPath(sourcePath)
    let inputURL = URL(fileURLWithPath: normalized)

    guard let source = CGImageSourceCreateWithURL(inputURL as CFURL, nil) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1001,
        userInfo: [NSLocalizedDescriptionKey: "Unable to load source image"]
      )
    }

    guard let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1002,
        userInfo: [NSLocalizedDescriptionKey: "Unable to decode source image"]
      )
    }

    let preserveMetadata = options["preserveMetadata"] as? Bool ?? true
    let sourceProperties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] ?? [:]

    let outputDir = try convertedDirectory()
    let baseName = inputURL.deletingPathExtension().lastPathComponent
    let ext = fileExtension(for: outputFormat)
    let outputURL = outputDir.appendingPathComponent("\(baseName)_\(Int(Date().timeIntervalSince1970)).\(ext)")

    let uti = destinationUTI(for: outputFormat)
    guard let destination = CGImageDestinationCreateWithURL(outputURL as CFURL, uti as CFString, 1, nil) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1003,
        userInfo: [NSLocalizedDescriptionKey: "Unable to initialize destination encoder"]
      )
    }

    var destinationProperties: [CFString: Any] = [:]
    switch outputFormat.lowercased() {
    case "jpeg", "jpg", "heic", "heif", "webp":
      destinationProperties[kCGImageDestinationLossyCompressionQuality] = max(0.01, min(quality, 1.0))
    default:
      break
    }

    if preserveMetadata {
      sourceProperties.forEach { key, value in
        destinationProperties[key] = value
      }
    }

    CGImageDestinationAddImage(destination, image, destinationProperties as CFDictionary)

    guard CGImageDestinationFinalize(destination) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1004,
        userInfo: [NSLocalizedDescriptionKey: "Failed to finalize converted image"]
      )
    }

    let metadata = try buildMetadata(path: outputURL.path)
    return (outputURL.path, metadata)
  }

  private func buildMetadata(path: String) throws -> [String: Any] {
    let url = URL(fileURLWithPath: path)
    let fileName = url.lastPathComponent

    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1005,
        userInfo: [NSLocalizedDescriptionKey: "Unable to read image metadata"]
      )
    }

    let width = props[kCGImagePropertyPixelWidth] as? Int ?? 0
    let height = props[kCGImagePropertyPixelHeight] as? Int ?? 0

    let attributes = try FileManager.default.attributesOfItem(atPath: path)
    let size = attributes[.size] as? NSNumber ?? 0
    let createdAt = (attributes[.creationDate] as? Date)?.ISO8601Format()
    let modifiedAt = (attributes[.modificationDate] as? Date)?.ISO8601Format()

    let ext = url.pathExtension.lowercased()
    let formatMap: [String: String] = [
      "jpg": "jpeg",
      "jpeg": "jpeg",
      "png": "png",
      "webp": "webp",
      "heic": "heic",
      "heif": "heic"
    ]

    return [
      "width": width,
      "height": height,
      "size": size,
      "format": formatMap[ext] ?? "jpeg",
      "fileName": fileName,
      "createdAt": createdAt ?? "",
      "modifiedAt": modifiedAt ?? "",
      "exif": props[kCGImagePropertyExifDictionary] as? [String: Any] ?? [:]
    ]
  }
}
