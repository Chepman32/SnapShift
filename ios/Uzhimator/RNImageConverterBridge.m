#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(RNImageConverter, NSObject)

RCT_EXTERN_METHOD(convertImage:(NSString *)sourcePath
                  outputFormat:(NSString *)outputFormat
                  quality:(nonnull NSNumber *)quality
                  options:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(convertBatch:(NSArray<NSString *> *)sourcePaths
                  outputFormat:(NSString *)outputFormat
                  quality:(nonnull NSNumber *)quality
                  options:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(getImageMetadata:(NSString *)imagePath
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(cancelConversion:(NSString *)conversionId
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(getSupportedFormats:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
