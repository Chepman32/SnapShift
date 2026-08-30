package com.snapshift

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import java.util.concurrent.Executors
import kotlin.math.roundToInt

private const val MAX_OUTPUT_DIMENSION = 2560
private const val DEFAULT_TARGET_OUTPUT_RATIO = 0.50
private const val DEFAULT_MIN_ENCODER_QUALITY = 45

private data class ConvertedOutput(val path: String, val metadata: WritableMap)

class RNImageConverterModule(
  private val appContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(appContext) {
  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = NAME

  override fun invalidate() {
    executor.shutdownNow()
    super.invalidate()
  }

  @ReactMethod
  fun getSupportedFormats(promise: Promise) {
    val input = Arguments.createArray().apply {
      pushString("png")
      pushString("jpeg")
      pushString("webp")
      pushString("heic")
    }
    val output = Arguments.createArray().apply {
      pushString("jpeg")
      pushString("webp")
    }

    promise.resolve(Arguments.createMap().apply {
      putArray("input", input)
      putArray("output", output)
    })
  }

  @ReactMethod
  fun getImageMetadata(sourcePath: String, promise: Promise) {
    executor.execute {
      try {
        promise.resolve(buildSourceMetadata(sourcePath))
      } catch (error: Exception) {
        promise.reject("metadata_error", error.message, error)
      }
    }
  }

  @ReactMethod
  fun convertImage(
    sourcePath: String,
    outputFormat: String,
    quality: Double,
    options: ReadableMap?,
    promise: Promise,
  ) {
    executor.execute {
      try {
        val converted = convert(sourcePath, outputFormat, quality, options)
        promise.resolve(Arguments.createMap().apply {
          putString("outputPath", converted.path)
          putMap("metadata", converted.metadata)
        })
      } catch (error: Exception) {
        promise.reject("convert_error", error.message, error)
      }
    }
  }

  @ReactMethod
  fun convertBatch(
    sourcePaths: ReadableArray,
    outputFormat: String,
    quality: Double,
    options: ReadableMap?,
    promise: Promise,
  ) {
    executor.execute {
      val outputPaths = Arguments.createArray()
      val failed = Arguments.createArray()

      for (index in 0 until sourcePaths.size()) {
        val sourcePath = sourcePaths.getString(index) ?: continue
        try {
          outputPaths.pushString(convert(sourcePath, outputFormat, quality, options).path)
        } catch (error: Exception) {
          failed.pushMap(Arguments.createMap().apply {
            putString("sourcePath", sourcePath)
            putString("reason", error.message ?: "Unknown conversion error")
          })
        }
      }

      promise.resolve(Arguments.createMap().apply {
        putArray("outputPaths", outputPaths)
        putArray("failed", failed)
      })
    }
  }

  @ReactMethod
  fun cancelConversion(conversionId: String, promise: Promise) {
    promise.resolve(null)
  }

  private fun convert(
    sourcePath: String,
    outputFormat: String,
    quality: Double,
    options: ReadableMap?,
  ): ConvertedOutput {
    var bitmap = decodeBitmap(sourcePath)
    bitmap = orientBitmap(sourcePath, bitmap)
    bitmap = scaleDown(bitmap)
    if (outputFormat.equals("jpeg", ignoreCase = true) || outputFormat.equals("jpg", ignoreCase = true)) {
      bitmap = flattenAlphaForJpeg(bitmap)
    }

    val outputFile = createOutputFile(sourcePath, outputFormat)
    try {
      val preserveMetadata = options?.hasKey("preserveMetadata") == true && options.getBoolean("preserveMetadata")
      val minimumQuality = optionDouble(options, "minimumQuality", DEFAULT_MIN_ENCODER_QUALITY / 100.0)
        .coerceIn(0.20, 0.95)
      val targetOutputRatio = optionDouble(options, "targetOutputRatio", DEFAULT_TARGET_OUTPUT_RATIO)
        .coerceIn(0.10, 0.95)
      encodeWithSavings(
        bitmap,
        outputFile,
        outputFormat,
        quality,
        sourceByteSize(sourcePath),
        preserveMetadata,
        sourcePath,
        minimumQuality,
        targetOutputRatio,
      )
      return ConvertedOutput(outputFile.absolutePath, buildMetadata(outputFile, outputFormat))
    } finally {
      if (!bitmap.isRecycled) {
        bitmap.recycle()
      }
    }
  }

  private fun decodeBitmap(sourcePath: String): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openInputStream(sourcePath).use { input -> BitmapFactory.decodeStream(input, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
      throw IOException("Unable to decode source image")
    }

    val options = BitmapFactory.Options().apply {
      inSampleSize = sampleSizeFor(bounds.outWidth, bounds.outHeight)
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    return openInputStream(sourcePath).use { input ->
      BitmapFactory.decodeStream(input, null, options)
        ?: throw IOException("Unable to decode source image")
    }
  }

  private fun sampleSizeFor(width: Int, height: Int): Int {
    var sampleSize = 1
    while (width / sampleSize > MAX_OUTPUT_DIMENSION || height / sampleSize > MAX_OUTPUT_DIMENSION) {
      sampleSize *= 2
    }
    return sampleSize
  }

  private fun orientBitmap(sourcePath: String, bitmap: Bitmap): Bitmap {
    val orientation = try {
      openInputStream(sourcePath).use { input ->
        ExifInterface(input).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
      }
    } catch (_: Exception) {
      ExifInterface.ORIENTATION_NORMAL
    }

    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.preScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.preScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.preScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.preScale(-1f, 1f)
      }
    }

    if (matrix.isIdentity) {
      return bitmap
    }

    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true).also {
      bitmap.recycle()
    }
  }

  private fun scaleDown(bitmap: Bitmap): Bitmap {
    val largestDimension = maxOf(bitmap.width, bitmap.height)
    if (largestDimension <= MAX_OUTPUT_DIMENSION) {
      return bitmap
    }

    val scale = MAX_OUTPUT_DIMENSION.toFloat() / largestDimension
    val width = (bitmap.width * scale).roundToInt().coerceAtLeast(1)
    val height = (bitmap.height * scale).roundToInt().coerceAtLeast(1)
    return Bitmap.createScaledBitmap(bitmap, width, height, true).also {
      bitmap.recycle()
    }
  }

  private fun flattenAlphaForJpeg(bitmap: Bitmap): Bitmap {
    if (!bitmap.hasAlpha()) {
      return bitmap
    }

    val flattened = Bitmap.createBitmap(bitmap.width, bitmap.height, Bitmap.Config.RGB_565)
    Canvas(flattened).apply {
      drawColor(Color.WHITE)
      drawBitmap(bitmap, 0f, 0f, null)
    }
    bitmap.recycle()
    return flattened
  }

  private fun encodeWithSavings(
    bitmap: Bitmap,
    outputFile: File,
    outputFormat: String,
    requestedQuality: Double,
    sourceSize: Long,
    preserveMetadata: Boolean,
    sourcePath: String,
    minimumQuality: Double,
    targetOutputRatio: Double,
  ) {
    val format = compressionFormat(outputFormat)
    val minimumEncoderQuality = (minimumQuality * 100).roundToInt().coerceIn(20, 95)
    val initialQuality = (requestedQuality * 100).roundToInt().coerceIn(minimumEncoderQuality, 95)
    val targetSize = if (sourceSize > 0) {
      (sourceSize * targetOutputRatio).toLong().coerceAtLeast(1)
    } else {
      Long.MAX_VALUE
    }
    var lastEncodedQuality = -1

    fun encodeAt(encoderQuality: Int) {
      FileOutputStream(outputFile, false).use { stream ->
        if (!bitmap.compress(format, encoderQuality, stream)) {
          throw IOException("Unable to encode image")
        }
      }

      if (preserveMetadata) {
        copyExifMetadata(sourcePath, outputFile)
      }
      lastEncodedQuality = encoderQuality
    }

    encodeAt(initialQuality)
    if (outputFile.length() <= targetSize || initialQuality == minimumEncoderQuality) {
      return
    }

    var lowerBound = minimumEncoderQuality
    var upperBound = initialQuality - 1
    var bestQuality: Int? = null

    while (lowerBound <= upperBound) {
      val candidateQuality = lowerBound + (upperBound - lowerBound) / 2
      encodeAt(candidateQuality)
      if (outputFile.length() <= targetSize) {
        bestQuality = candidateQuality
        lowerBound = candidateQuality + 1
      } else {
        upperBound = candidateQuality - 1
      }
    }

    val finalQuality = bestQuality ?: minimumEncoderQuality
    if (lastEncodedQuality != finalQuality) {
      encodeAt(finalQuality)
    }
  }

  private fun optionDouble(options: ReadableMap?, key: String, fallback: Double): Double =
    if (options?.hasKey(key) == true && !options.isNull(key)) options.getDouble(key) else fallback

  private fun compressionFormat(outputFormat: String): Bitmap.CompressFormat = when (outputFormat.lowercase()) {
    "jpeg", "jpg" -> Bitmap.CompressFormat.JPEG
    "webp" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      Bitmap.CompressFormat.WEBP_LOSSY
    } else {
      @Suppress("DEPRECATION")
      Bitmap.CompressFormat.WEBP
    }
    else -> throw IllegalArgumentException("Unsupported output format: $outputFormat")
  }

  private fun createOutputFile(sourcePath: String, outputFormat: String): File {
    val date = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    val directory = File(appContext.filesDir, "SnapShift/Converted/$date")
    if (!directory.exists() && !directory.mkdirs()) {
      throw IOException("Unable to create conversion directory")
    }

    val sourceName = sourceFileName(sourcePath)
    val baseName = sourceName.substringBeforeLast('.', sourceName)
    val extension = when (outputFormat.lowercase()) {
      "jpeg", "jpg" -> "jpg"
      "webp" -> "webp"
      else -> throw IllegalArgumentException("Unsupported output format: $outputFormat")
    }
    return File(directory, "${baseName}_${System.currentTimeMillis()}_${UUID.randomUUID().toString().take(8)}.$extension")
  }

  private fun sourceByteSize(sourcePath: String): Long {
    val uri = Uri.parse(sourcePath)
    if (uri.scheme == ContentResolver.SCHEME_CONTENT) {
      appContext.contentResolver.openFileDescriptor(uri, "r")?.use { descriptor ->
        if (descriptor.statSize >= 0) {
          return descriptor.statSize
        }
      }
      appContext.contentResolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val index = cursor.getColumnIndex(OpenableColumns.SIZE)
          if (index >= 0 && !cursor.isNull(index)) {
            return cursor.getLong(index)
          }
        }
      }
      return 0
    }

    return File(normalizedPath(sourcePath)).length()
  }

  private fun openInputStream(sourcePath: String): InputStream {
    val uri = Uri.parse(sourcePath)
    if (uri.scheme == ContentResolver.SCHEME_CONTENT) {
      return appContext.contentResolver.openInputStream(uri)
        ?: throw IOException("Unable to read content URI")
    }
    return FileInputStream(normalizedPath(sourcePath))
  }

  private fun normalizedPath(sourcePath: String): String =
    if (sourcePath.startsWith("file://")) Uri.parse(sourcePath).path ?: sourcePath else sourcePath

  private fun sourceFileName(sourcePath: String): String {
    val uri = Uri.parse(sourcePath)
    if (uri.scheme == ContentResolver.SCHEME_CONTENT) {
      appContext.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (index >= 0) {
            return cursor.getString(index)
          }
        }
      }
    }

    return File(normalizedPath(sourcePath)).name.ifBlank { "image" }
  }

  private fun buildSourceMetadata(sourcePath: String): WritableMap {
    val dimensions = imageDimensions(sourcePath)
    return Arguments.createMap().apply {
      putInt("width", dimensions.first)
      putInt("height", dimensions.second)
      putDouble("size", sourceByteSize(sourcePath).toDouble())
      putString("format", formatForName(sourceFileName(sourcePath)))
      putString("fileName", sourceFileName(sourcePath))
    }
  }

  private fun buildMetadata(file: File, outputFormat: String): WritableMap {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.absolutePath, options)
    return Arguments.createMap().apply {
      putInt("width", options.outWidth.coerceAtLeast(0))
      putInt("height", options.outHeight.coerceAtLeast(0))
      putDouble("size", file.length().toDouble())
      putString("format", outputFormat.lowercase())
      putString("fileName", file.name)
      putString("createdAt", file.lastModified().toString())
      putString("modifiedAt", file.lastModified().toString())
    }
  }

  private fun imageDimensions(sourcePath: String): Pair<Int, Int> {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openInputStream(sourcePath).use { input -> BitmapFactory.decodeStream(input, null, options) }
    return Pair(options.outWidth.coerceAtLeast(0), options.outHeight.coerceAtLeast(0))
  }

  private fun formatForName(fileName: String): String = when (fileName.substringAfterLast('.', "jpg").lowercase()) {
    "jpg", "jpeg" -> "jpeg"
    "png" -> "png"
    "webp" -> "webp"
    "heic", "heif" -> "heic"
    else -> "jpeg"
  }

  private fun copyExifMetadata(sourcePath: String, outputFile: File) {
    try {
      val sourceExif = openInputStream(sourcePath).use { input -> ExifInterface(input) }
      val outputExif = ExifInterface(outputFile.absolutePath)
      EXIF_TAGS.forEach { tag ->
        sourceExif.getAttribute(tag)?.let { value -> outputExif.setAttribute(tag, value) }
      }
      outputExif.setAttribute(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL.toString())
      outputExif.saveAttributes()
    } catch (_: Exception) {
      // Metadata preservation is best effort and must not invalidate a completed conversion.
    }
  }

  companion object {
    const val NAME = "RNImageConverter"

    private val EXIF_TAGS = arrayOf(
      ExifInterface.TAG_DATETIME,
      ExifInterface.TAG_MAKE,
      ExifInterface.TAG_MODEL,
      ExifInterface.TAG_F_NUMBER,
      ExifInterface.TAG_EXPOSURE_TIME,
      ExifInterface.TAG_ISO_SPEED_RATINGS,
      ExifInterface.TAG_FOCAL_LENGTH,
      ExifInterface.TAG_GPS_LATITUDE,
      ExifInterface.TAG_GPS_LATITUDE_REF,
      ExifInterface.TAG_GPS_LONGITUDE,
      ExifInterface.TAG_GPS_LONGITUDE_REF,
    )
  }
}

class RNImageConverterPackage : ReactPackage {
  @Suppress("OVERRIDE_DEPRECATION")
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(RNImageConverterModule(reactContext))

  @Suppress("OVERRIDE_DEPRECATION")
  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
