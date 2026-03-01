# Software Design Document
## SnapShift - Image Format Converter for iOS

## 1. Product Overview
### 1.1 Product Vision
SnapShift is a premium offline iOS image conversion application that transforms image files between formats with exceptional speed and visual polish. The application prioritizes gesture-driven interaction, fluid animations, and an intuitive user experience that makes professional-grade image conversion feel effortless.

### 1.2 Core Capabilities
- Converts images between PNG, JPEG, WEBP, and HEIC.
- Supports batch processing with preview capabilities.
- Performs all processing locally on device with no network dependency (except initial app download and optional asset loading).

### 1.3 Technical Foundation
- React Native (iOS primary target)
- TypeScript
- React Native Reanimated
- React Native Skia
- React Native MMKV
- React Native Vision Camera
- React Native Image Picker
- Native iOS ImageIO bridge for format conversion

## 2. Application Architecture
### 2.1 Stack
- UI: React Native, Reanimated, Skia, Gesture Handler, Bottom Sheet, Vector Icons
- State: Zustand + scoped React Context + Reanimated shared values
- Storage: MMKV + file-system services
- Processing: Native `RNImageConverter` bridge

### 2.2 Three-Layer Pattern
- Presentation Layer: screens, animated UI, gestures, transitions
- Business Logic Layer: conversion service, file service, settings/history, batch coordinator
- Data Layer: MMKV adapter, cache/queue manager, file interfaces

### 2.3 File Structure
```text
src/
├── screens/
│   ├── SplashScreen/
│   ├── HomeScreen/
│   ├── ConversionScreen/
│   ├── HistoryScreen/
│   └── SettingsScreen/
├── components/
│   ├── common/
│   ├── animated/
│   ├── gestures/
│   └── conversion/
├── services/
│   ├── conversion/
│   ├── storage/
│   └── file-system/
├── hooks/
├── utils/
├── navigation/
├── theme/
├── assets/
└── native-modules/
```

## 3. Visual Design System
### 3.1 Color Palette
- Primary: `#6366F1`, Primary Dark: `#4F46E5`, Primary Light: `#818CF8`, Primary Subtle: `#EEF2FF`
- Success `#10B981`, Warning `#F59E0B`, Error `#EF4444`, Info `#3B82F6`
- Neutrals: Gray 950..50 + White
- Format colors: PNG `#8B5CF6`, JPEG `#EC4899`, WEBP `#14B8A6`, HEIC `#F97316`

### 3.2 Typography
- SF Pro / SF Pro Display / SF Mono
- Scale from Display Large (34/700) to Caption Small (11/400)

### 3.3 Layout Tokens
- Spacing base unit 4
- Radius: 8 / 12 / 16 / 24 / circular
- Elevation levels 1..5

### 3.4 Motion
- Duration: 150/250/350/500/700ms
- Curves: ease-in/ease-out/ease-in-out
- Springs:
  - gentle: damping 20, stiffness 150
  - standard: damping 18, stiffness 200
  - snappy: damping 15, stiffness 250
  - bouncy: damping 12, stiffness 180

## 4. Splash Screen
- Skia-based particle logo animation with 4 phases:
  1. Assembly (0-800ms)
  2. Breakdown explosion (800-1600ms)
  3. Text reveal (1400-2000ms)
  4. Cross-fade transition (2000-2400ms)
- Gradient background (`Gray 50 -> White`) + subtle ambient pulse.

## 5. Navigation System
- Custom bottom tabs: Home, History, Settings
- Animated active pill indicator
- Tap transition: fade-through
- Horizontal swipe between tabs with velocity/threshold rules

## 6. Home (Conversion) Screen
- Header: title/subtitle with scroll-compression behavior
- Format carousel cards for supported conversion pairs
- File preview zone:
  - Empty state (upload icon, CTA)
  - 2-column image grid with metadata, remove action, long-press menu
  - Add More card
- Bottom action zone:
  - Convert button with disabled/loading/progress states
- Picker integration via iOS photo picker (`selectionLimit: 50`)

## 7. Conversion Flow
- Pipeline:
  1. Pre-flight validation (readability, storage, compatibility)
  2. Queue init
  3. Sequential conversion + progress updates
  4. Post-processing and save handling
  5. Result presentation
- Modal states:
  - Progress (current file, percentage, throughput)
  - Success
  - Partial success (failed list + retry)
  - Complete failure
- Save location: `Documents/SnapShift/Converted/YYYY-MM-DD`

## 8. History Screen
- Search + filter + grouped date sections
- Conversion cards with type badge, time, image count, size, thumbnail row
- Actions: View / Share / Delete
- Swipe left delete, swipe right share
- Filter sheet:
  - Date range
  - Format pair chips
  - Size slider
- Empty states for no history, no search results, no filtered results
- Pull-to-refresh and infinite scroll

## 9. Settings Screen
- Sections: Conversion, Storage, General, About, Advanced
- Conversion:
  - Output quality
  - Preserve metadata
  - Auto-save to Photos
  - File naming pattern
- Storage:
  - Usage card, segmented bar, clear cache
- General:
  - Haptics toggle
  - Sound toggle
  - Appearance selection
- Advanced:
  - Reset settings
  - Export history CSV
  - Delete all history

## 10. Image Detail View
- Full-screen modal over black background
- Zoom/pan support
- Top controls: close + actions
- Bottom info bar: filename, format, dimensions, size
- Quick actions: share, convert again, delete

## 11. Batch Conversion Enhancements
- Batch selection mode (long press to enter)
- Selection header with count, cancel, select-all
- Batch action bar: convert/share/delete
- Batch results summary with success/failure/time stats

## 12. Quality Comparison Feature
- Split-view original vs converted
- Adjustable divider (20%-80%)
- Synchronized zoom/pan
- Metrics: size reduction and quality score

## 13. Native Image Processing
### 13.1 `RNImageConverter` Interface
- `convertImage(sourcePath, outputFormat, quality, options)`
- `convertBatch(sourcePaths, outputFormat, quality, options)`
- `getImageMetadata(imagePath)`
- `cancelConversion(conversionId)`
- `getSupportedFormats()`

### 13.2 iOS Implementation
- ImageIO read/write
- JPEG/PNG/HEIC/WebP handling
- Metadata preservation options (EXIF/IPTC/XMP where supported)
- Memory-aware conversion strategy

## 14. Animation System
- Reanimated for gesture-driven UI/thread-safe animation
- Skia for particles, progress graphics, complex transitions
- Shared spring presets across app

## 15. Performance Strategy
- Virtualized lists
- Thumbnail pipeline + cache
- Memory-aware image loading
- Minimal bridge overhead and memoized components
- Launch target: interactive < 3s

## 16. Error Handling
- Permissions denied, unsupported/corrupt files, storage/memory constraints
- Retry strategy for conversion failures
- Partial-success handling
- Crash/interruption recovery with persisted queue state

## 17. Accessibility
- VoiceOver labels/hints and focus management
- Dynamic Type support
- WCAG AA contrast
- Reduced Motion compliance
- Minimum 44x44 touch targets
- Optional haptic feedback with settings toggle

## 18. Icons and Assets
- Feather icon set throughout app
- App icon variants (default/dark/gradient/minimal/retro)
- Optional remote placeholders with local fallback

## 19. Localization Readiness
- React i18next with externalized strings
- Locale-aware dates/numbers
- RTL-ready layout conventions

## 20. Testing and QA
- Unit tests (services/utilities/stores)
- Integration tests (screen flows)
- E2E critical journeys (Detox)
- Performance profiling (RN profiler + Instruments)
- Accessibility audits
- Device matrix testing (small/standard/large iPhones)

## 21. Analytics and Monitoring
- Privacy-first event model
- No personal image content collection
- Conversion, settings, navigation, and error events
- Performance metric tracking

## 22. Future Enhancements
- Editing tools, shortcuts, share extension, widgets
- Additional formats (GIF/SVG/RAW/PDF)
- Cloud backup and iPad optimization

## 23. Development Roadmap
1. Phase 1: Core conversion + baseline UX
2. Phase 2: Enhanced UX/animations/filters
3. Phase 3: Advanced integrations/features
4. Phase 4: Platform expansion

## 24. Dependencies (Planned)
- `react-native-reanimated`, `@shopify/react-native-skia`, `zustand`, `react-native-mmkv`, `react-native-image-picker`, `@gorhom/bottom-sheet`, `react-native-vector-icons`, `date-fns`, `react-i18next`, etc.

## 25. Deployment
- App Store listing with screenshot/video set
- Semantic versioning
- Release checklist: tests/perf/accessibility/compliance

---

This `SDD.md` captures the complete SnapShift product direction and implementation requirements as specified.
