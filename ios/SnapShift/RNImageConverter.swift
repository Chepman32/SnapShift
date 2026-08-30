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

  private func isLossyOutputFormat(_ format: String) -> Bool {
    switch format.lowercased() {
    case "jpeg", "jpg", "heic", "heif", "webp":
      return true
    default:
      return false
    }
  }

  private func fileSize(at url: URL) -> Int64 {
    let attributes = try? FileManager.default.attributesOfItem(atPath: url.path)
    return (attributes?[.size] as? NSNumber)?.int64Value ?? 0
  }

  private func encode(
    image: CGImage,
    outputURL: URL,
    outputFormat: String,
    uti: String,
    quality: Float,
    sourceProperties: [CFString: Any],
    preserveMetadata: Bool
  ) throws {
    if FileManager.default.fileExists(atPath: outputURL.path) {
      try FileManager.default.removeItem(at: outputURL)
    }

    guard let destination = CGImageDestinationCreateWithURL(outputURL as CFURL, uti as CFString, 1, nil) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1003,
        userInfo: [NSLocalizedDescriptionKey: "Unable to initialize destination encoder"]
      )
    }

    var destinationProperties: [CFString: Any] = preserveMetadata ? sourceProperties : [:]
    if isLossyOutputFormat(outputFormat) {
      destinationProperties[kCGImageDestinationLossyCompressionQuality] = max(0.01, min(quality, 1.0))
    }

    CGImageDestinationAddImage(destination, image, destinationProperties as CFDictionary)
    guard CGImageDestinationFinalize(destination) else {
      throw NSError(
        domain: "RNImageConverter",
        code: 1004,
        userInfo: [NSLocalizedDescriptionKey: "Failed to finalize converted image"]
      )
    }
  }

  private func encodeWithSavings(
    image: CGImage,
    outputURL: URL,
    outputFormat: String,
    uti: String,
    requestedQuality: Float,
    minimumQuality: Float,
    targetOutputRatio: Double,
    sourceSize: Int64,
    sourceProperties: [CFString: Any],
    preserveMetadata: Bool
  ) throws {
    let boundedMinimum = max(0.20, min(minimumQuality, 1.0))
    let boundedInitial = max(boundedMinimum, min(requestedQuality, 1.0))

    guard isLossyOutputFormat(outputFormat), sourceSize > 0 else {
      try encode(
        image: image,
        outputURL: outputURL,
        outputFormat: outputFormat,
        uti: uti,
        quality: boundedInitial,
        sourceProperties: sourceProperties,
        preserveMetadata: preserveMetadata
      )
      return
    }

    let targetSize = max(1, Int64(Double(sourceSize) * max(0.10, min(targetOutputRatio, 0.95))))
    let minimumPercent = Int((boundedMinimum * 100).rounded())
    let initialPercent = Int((boundedInitial * 100).rounded())
    var lastEncodedPercent = -1

    func encodeAt(_ percent: Int) throws {
      try encode(
        image: image,
        outputURL: outputURL,
        outputFormat: outputFormat,
        uti: uti,
        quality: Float(percent) / 100,
        sourceProperties: sourceProperties,
        preserveMetadata: preserveMetadata
      )
      lastEncodedPercent = percent
    }

    try encodeAt(initialPercent)
    if fileSize(at: outputURL) <= targetSize || initialPercent == minimumPercent {
      return
    }

    var lowerBound = minimumPercent
    var upperBound = initialPercent - 1
    var bestPercent: Int?

    while lowerBound <= upperBound {
      let candidate = lowerBound + (upperBound - lowerBound) / 2
      try encodeAt(candidate)
      if fileSize(at: outputURL) <= targetSize {
        bestPercent = candidate
        lowerBound = candidate + 1
      } else {
        upperBound = candidate - 1
      }
    }

    let finalPercent = bestPercent ?? minimumPercent
    if lastEncodedPercent != finalPercent {
      try encodeAt(finalPercent)
    }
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
    let minimumQuality = (options["minimumQuality"] as? NSNumber)?.floatValue ?? 0.45
    let targetOutputRatio = (options["targetOutputRatio"] as? NSNumber)?.doubleValue ?? 0.50
    let sourceProperties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] ?? [:]
    let sourceSize = fileSize(at: inputURL)

    let outputDir = try convertedDirectory()
    let baseName = inputURL.deletingPathExtension().lastPathComponent
    let ext = fileExtension(for: outputFormat)
    let outputURL = outputDir.appendingPathComponent("\(baseName)_\(Int(Date().timeIntervalSince1970)).\(ext)")

    let uti = destinationUTI(for: outputFormat)
    try encodeWithSavings(
      image: image,
      outputURL: outputURL,
      outputFormat: outputFormat,
      uti: uti,
      requestedQuality: quality,
      minimumQuality: minimumQuality,
      targetOutputRatio: targetOutputRatio,
      sourceSize: sourceSize,
      sourceProperties: sourceProperties,
      preserveMetadata: preserveMetadata
    )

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
