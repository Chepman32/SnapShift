import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTranslation } from 'react-i18next';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import type { Asset } from 'react-native-image-picker';
import { theme } from '../../theme';
import {
  CONVERSIONS,
  detectFormatFromMime,
  getConversionPresetMeta,
  parseImageFormatFromName,
} from '../../utils/formats';
import { id } from '../../utils/id';
import type { ConvertedImage, HistoryItem, SelectedImage } from '../../types/image';
import { useConversionStore } from '../../store/useConversionStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { conversionService, ConversionCancelledError } from '../../services/conversion/conversionService';
import { useHistoryStore } from '../../store/useHistoryStore';
import { analytics } from '../../services/analytics/analyticsService';
import { formatBytes } from '../../utils/formatters';
import { AppText } from '../../components/common/AppText';
import { PressableScale } from '../../components/common/PressableScale';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { EmptyState } from '../../components/common/EmptyState';
import { FormatCard } from '../../components/conversion/FormatCard';
import { AddMoreCard } from '../../components/conversion/AddMoreCard';
import { ImageGridCard } from '../../components/conversion/ImageGridCard';
import { ConversionProgressModal } from '../../components/conversion/ConversionProgressModal';
import { ConversionResultModal } from '../../components/conversion/ConversionResultModal';
import { ExportDestinationModal } from '../../components/conversion/ExportDestinationModal';
import { ImageDetailModal } from '../../components/conversion/ImageDetailModal';
import { QualityComparisonModal } from '../../components/conversion/QualityComparisonModal';
import { useHaptics } from '../../hooks/useHaptics';

type AddMoreGridItem = {
  id: string;
  add: true;
};

type GridItem = SelectedImage | AddMoreGridItem;
type ExportDestination = 'gallery' | 'files';

interface HomeScreenProps {
  active: boolean;
}

const toSelectedImage = (asset: Asset): SelectedImage | undefined => {
  if (!asset.uri || !asset.fileName) {
    return undefined;
  }

  const format =
    detectFormatFromMime(asset.type) ??
    parseImageFormatFromName(asset.fileName) ??
    parseImageFormatFromName(asset.uri) ??
    'jpeg';

  return {
    id: id('img'),
    uri: asset.uri,
    sourceUri: asset.uri,
    fileName: asset.fileName,
    format,
    size: asset.fileSize ?? 0,
    width: asset.width ?? 0,
    height: asset.height ?? 0,
    thumbnailUri: asset.uri,
    selected: false,
  };
};

const buildHistoryItem = (resultId: string, converted: ConvertedImage[], failedCount: number): HistoryItem => {
  const now = new Date().toISOString();

  const sourceFormat = converted[0]?.sourceUri.endsWith('.png')
    ? 'png'
    : converted[0]?.sourceUri.endsWith('.webp')
      ? 'webp'
      : converted[0]?.sourceUri.endsWith('.heic')
        ? 'heic'
        : 'jpeg';

  const targetFormat = converted[0]?.format ?? 'jpeg';

  return {
    id: resultId,
    sourceFormat,
    targetFormat,
    totalImages: converted.length + failedCount,
    successCount: converted.length,
    failedCount,
    totalSizeBefore: converted.reduce((sum, item) => sum + item.originalSize, 0),
    totalSizeAfter: converted.reduce((sum, item) => sum + item.outputSize, 0),
    durationMs: converted.reduce((sum, item) => sum + item.conversionDurationMs, 0),
    createdAt: now,
    images: converted,
    failures: [],
  };
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ active }) => {
  const { t } = useTranslation(['home', 'errors']);
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const scrollY = useSharedValue(0);

  const selectedConversion = useConversionStore(state => state.selectedConversion);
  const selectedImages = useConversionStore(state => state.selectedImages);
  const isConverting = useConversionStore(state => state.isConverting);
  const progress = useConversionStore(state => state.progress);
  const result = useConversionStore(state => state.result);
  const batchMode = useConversionStore(state => state.batchMode);
  const currentImageId = useConversionStore(state => state.currentImageId);

  const setConversion = useConversionStore(state => state.setConversion);
  const addImages = useConversionStore(state => state.addImages);
  const removeImage = useConversionStore(state => state.removeImage);
  const startConversion = useConversionStore(state => state.startConversion);
  const updateProgress = useConversionStore(state => state.updateProgress);
  const setCurrentImage = useConversionStore(state => state.setCurrentImage);
  const setResult = useConversionStore(state => state.setResult);
  const clearResult = useConversionStore(state => state.clearResult);
  const toggleImageSelection = useConversionStore(state => state.toggleImageSelection);
  const setBatchMode = useConversionStore(state => state.setBatchMode);
  const selectAll = useConversionStore(state => state.selectAll);
  const deselectAll = useConversionStore(state => state.deselectAll);

  const settings = useSettingsStore(state => state.settings);
  const addHistoryItem = useHistoryStore(state => state.addHistoryItem);

  const [detailImage, setDetailImage] = useState<SelectedImage | undefined>();
  const [showComparison, setShowComparison] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [lastExportDestination, setLastExportDestination] = useState<ExportDestination>('gallery');
  const [comparisonPair, setComparisonPair] = useState<{
    original: SelectedImage;
    converted: SelectedImage;
  } | null>(null);
  const [viewingConverted, setViewingConverted] = useState<SelectedImage[]>([]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (active) {
      analytics.track('screen_viewed', { screen: 'home' });
    }
  }, [active]);

  const selectedBatchCount = useMemo(
    () => selectedImages.filter(item => item.selected).length,
    [selectedImages],
  );

  const currentImage = useMemo(
    () => selectedImages.find(item => item.id === currentImageId),
    [currentImageId, selectedImages],
  );

  const canReduce = batchMode ? selectedBatchCount > 0 : selectedImages.length > 0;
  const selectedModeMeta = useMemo(
    () => getConversionPresetMeta(selectedConversion.id),
    [selectedConversion.id],
  );

  const data = useMemo<GridItem[]>(() => {
    return [...selectedImages, { id: 'add-card', add: true }];
  }, [selectedImages]);

  const headerStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(scrollY.value, [0, 60], [1, 0.85]),
        },
      ],
    };
  });

  const subtitleStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(scrollY.value, [0, 60], [1, 0]),
    };
  });

  const onScroll = (event: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollY.value = event.nativeEvent.contentOffset.y;
  };

  const pickImages = async () => {
    const response = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 50,
      quality: 1,
      includeExtra: false,
    });

    if (response.didCancel || !response.assets) {
      return;
    }

    const picked = response.assets.map(toSelectedImage).filter(Boolean) as SelectedImage[];
    if (picked.length === 0) {
      return;
    }

    addImages(picked);
    haptics.trigger('selection');
    analytics.track('images_selected', { count: picked.length });
  };

  const shareSelected = async () => {
    const targets = batchMode ? selectedImages.filter(item => item.selected) : selectedImages;

    if (targets.length === 0) {
      return;
    }

    await Share.share({
      title: 'SnapShift Reduced Batch',
      message: targets.map(item => item.fileName).join(', '),
      url: targets[0]?.uri,
    });
  };

  const deleteSelectedBatch = () => {
    const targets = selectedImages.filter(item => item.selected);
    targets.forEach(item => removeImage(item.id));
    setBatchMode(false);
  };

  const handleConvert = async (destination: ExportDestination = 'gallery') => {
    const targets = batchMode ? selectedImages.filter(item => item.selected) : selectedImages;
    if (targets.length === 0) {
      return;
    }

    try {
      setShowExportModal(false);
      await conversionService.validateSelection(targets);
      const required = conversionService.estimateRequiredStorage(targets);
      const hasStorage = await conversionService.checkAvailableStorage(required);

      if (!hasStorage) {
        Alert.alert(
          t('errors:insufficientStorage.title'),
          t('errors:insufficientStorage.message', { required: formatBytes(required) }),
        );
        haptics.trigger('warning');
        return;
      }

      startConversion();
      analytics.track('reduction_started', {
        mode: selectedConversion.id,
        source: selectedConversion.source,
        target: selectedConversion.target,
        imageCount: targets.length,
      });

      abortRef.current = new AbortController();
      const conversionResult = await conversionService.convertImages(
        targets,
        selectedConversion,
        settings,
        {
          onProgress: updateProgress,
          onCurrentImage: setCurrentImage,
        },
        abortRef.current.signal,
        {
          saveToPhotos: destination === 'gallery',
        },
      );

      setResult(conversionResult);
      const historyItem = buildHistoryItem(
        conversionResult.conversionId,
        conversionResult.successful,
        conversionResult.failed.length,
      );
      addHistoryItem(historyItem);

      const converted = conversionResult.successful.map(item => ({
        ...item,
        id: id('converted'),
        uri: item.outputUri,
        sourceUri: item.outputUri,
        thumbnailUri: item.outputUri,
      }));
      setViewingConverted(converted);

      if (conversionResult.successful.length > 0) {
        const firstConverted = converted[0];
        const original = targets.find(item => item.id === conversionResult.successful[0].sourceId);
        if (original) {
          setComparisonPair({
            original,
            converted: firstConverted,
          });
        }

        if (destination === 'files') {
          const firstUri = conversionResult.successful[0]?.outputUri;
          if (firstUri) {
            try {
              await Share.share({
                title: 'SnapShift Reduced Images',
                message: `Reduced ${conversionResult.successful.length} images. Choose "Save to Files" to export.`,
                url: firstUri,
              });
            } catch {
              // Share sheet cancellation or failure is non-fatal.
            }
          }
        }
      }

      haptics.trigger(conversionResult.failed.length > 0 ? 'warning' : 'success');
      analytics.track('reduction_completed', {
        mode: selectedConversion.id,
        successful: conversionResult.successful.length,
        failed: conversionResult.failed.length,
      });
    } catch (error) {
      if (error instanceof ConversionCancelledError) {
        haptics.trigger('warning');
        clearResult();
        Alert.alert(t('errors:conversionCancelled'));
        analytics.track('reduction_cancelled');
      } else {
        haptics.trigger('error');
        Alert.alert(t('errors:conversionFailed'));
        analytics.track('reduction_failed', {
          mode: selectedConversion.id,
          reason: error instanceof Error ? error.message : 'unknown',
        });
      }
    }
  };

  const promptExportDestination = () => {
    if (!canReduce || isConverting) {
      return;
    }
    setShowExportModal(true);
  };

  const cancelConversion = () => {
    abortRef.current?.abort();
  };

  const closeResult = () => {
    clearResult();
    setBatchMode(false);
  };

  const openResults = () => {
    if (viewingConverted.length > 0) {
      setDetailImage(viewingConverted[0]);
    }
  };

  const retryFailed = async () => {
    const failedIds = new Set(result?.failed.map(item => item.sourceId) ?? []);
    const retryImages = selectedImages.filter(item => failedIds.has(item.id));
    if (retryImages.length === 0) {
      return;
    }

    clearResult();
    await handleConvert(lastExportDestination);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.white, theme.colors.gray50]}
        style={[styles.header, { paddingTop: insets.top + theme.spacing.md }]}
      >
        {batchMode ? (
          <View style={styles.batchHeader}>
            <PressableScale
              onPress={() => {
                setBatchMode(false);
                deselectAll();
              }}
            >
              <AppText variant="bodyMedium" color={theme.colors.white}>
                {t('home:batch.cancel')}
              </AppText>
            </PressableScale>

            <AppText variant="headlineMedium" color={theme.colors.white}>
              {t('home:batch.selected', { count: selectedBatchCount })}
            </AppText>

            <PressableScale
              onPress={() => {
                if (selectedBatchCount === selectedImages.length) {
                  deselectAll();
                } else {
                  selectAll();
                }
              }}
            >
              <AppText variant="bodyMedium" color={theme.colors.white}>
                {t('home:batch.selectAll')}
              </AppText>
            </PressableScale>
          </View>
        ) : (
          <>
            <Animated.View style={headerStyle}>
              <AppText variant="displayMedium">{t('home:title')}</AppText>
            </Animated.View>
            <Animated.View style={subtitleStyle}>
              <AppText variant="bodySmall" color={theme.colors.gray600}>
                {t('home:subtitle')}
              </AppText>
            </Animated.View>
          </>
        )}
      </LinearGradient>

      <View style={styles.formatZone}>
        <View style={styles.modeHeader}>
          <AppText variant="bodyMedium">{t('home:presetTitle')}</AppText>
          <AppText variant="captionLarge" color={theme.colors.gray600}>
            {selectedModeMeta.subtitle}
          </AppText>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.formatContent}>
          {CONVERSIONS.map(conversion => (
            <FormatCard
              key={conversion.id}
              conversion={conversion}
              selected={selectedConversion.id === conversion.id}
              onPress={setConversion}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.previewZone}>
        {selectedImages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="upload-cloud"
              title={t('home:empty.title')}
              subtitle={t('home:empty.subtitle')}
              ctaLabel={t('home:empty.cta')}
              onPressCta={pickImages}
            />
          </View>
        ) : (
          <FlatList<GridItem>
            data={data}
            keyExtractor={item => item.id}
            renderItem={({ item }) => {
              if ('add' in item && item.add) {
                return <AddMoreCard onPress={pickImages} />;
              }

              return (
                <ImageGridCard
                  image={item as SelectedImage}
                  selectable={batchMode}
                  selected={(item as SelectedImage).selected}
                  onToggleSelect={() => toggleImageSelection((item as SelectedImage).id)}
                  onPress={() => setDetailImage(item as SelectedImage)}
                  onLongPress={() => {
                    setBatchMode(true);
                    toggleImageSelection((item as SelectedImage).id);
                    haptics.trigger('selection');
                  }}
                  onRemove={() => removeImage((item as SelectedImage).id)}
                />
              );
            }}
            numColumns={2}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridColumn}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <View style={[styles.actionZone, { paddingBottom: insets.bottom + theme.spacing.sm }]}> 
        {batchMode ? (
          <View style={styles.batchActions}>
            <PressableScale
              onPress={promptExportDestination}
              style={[styles.batchButton, !canReduce && styles.batchButtonDisabled]}
              disabled={!canReduce}
            >
              <Feather name="zap" size={20} color={canReduce ? theme.colors.primary : theme.colors.gray500} />
              <AppText
                variant="captionLarge"
                color={canReduce ? theme.colors.primary : theme.colors.gray500}
              >
                Reduce ({selectedBatchCount})
              </AppText>
            </PressableScale>

            <PressableScale
              onPress={shareSelected}
              style={[styles.batchButton, !canReduce && styles.batchButtonDisabled]}
              disabled={!canReduce}
            >
              <Feather name="share-2" size={20} color={canReduce ? theme.colors.gray700 : theme.colors.gray500} />
              <AppText variant="captionLarge" color={canReduce ? theme.colors.gray700 : theme.colors.gray500}>
                Share
              </AppText>
            </PressableScale>

            <PressableScale
              onPress={deleteSelectedBatch}
              style={[styles.batchButton, !canReduce && styles.batchButtonDisabled]}
              disabled={!canReduce}
            >
              <Feather name="trash-2" size={20} color={canReduce ? theme.colors.error : theme.colors.gray500} />
              <AppText variant="captionLarge" color={canReduce ? theme.colors.error : theme.colors.gray500}>
                Delete
              </AppText>
            </PressableScale>
          </View>
        ) : (
          <PrimaryButton
            label={
              isConverting
                ? t('home:reducing')
                : t('home:reduceButton', {
                    count: selectedImages.length,
                  })
            }
            icon={isConverting ? undefined : 'zap'}
            loading={isConverting}
            disabled={!canReduce}
            onPress={promptExportDestination}
          />
        )}
      </View>

      <ExportDestinationModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
        onSelectGallery={() => {
          setLastExportDestination('gallery');
          handleConvert('gallery');
        }}
        onSelectFiles={() => {
          setLastExportDestination('files');
          handleConvert('files');
        }}
      />

      <ConversionProgressModal
        visible={isConverting}
        progress={progress}
        currentImage={currentImage}
        onCancel={cancelConversion}
      />

      <ConversionResultModal
        visible={Boolean(result)}
        result={result}
        onClose={closeResult}
        onViewResults={openResults}
        onCompare={() => setShowComparison(true)}
        onRetryFailed={retryFailed}
      />

      <ImageDetailModal
        image={detailImage}
        visible={Boolean(detailImage)}
        onClose={() => setDetailImage(undefined)}
        onDelete={imageId => {
          removeImage(imageId);
          setDetailImage(undefined);
        }}
        onReduceAgain={() => {
          setDetailImage(undefined);
          promptExportDestination();
        }}
      />

      <QualityComparisonModal
        visible={showComparison && Boolean(comparisonPair)}
        original={comparisonPair?.original}
        converted={comparisonPair?.converted}
        onClose={() => setShowComparison(false)}
        onSwap={() => {
          setComparisonPair(current => {
            if (!current) {
              return null;
            }

            return {
              original: current.converted,
              converted: current.original,
            };
          });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.gray50,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    minHeight: 120,
    justifyContent: 'flex-end',
  },
  batchHeader: {
    height: 56,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
  },
  formatZone: {
    height: 208,
    paddingVertical: theme.spacing.md,
  },
  modeHeader: {
    paddingHorizontal: theme.spacing.lg,
    rowGap: 4,
    marginBottom: theme.spacing.xs,
  },
  formatContent: {
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  previewZone: {
    flex: 1,
    backgroundColor: theme.colors.gray50,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    overflow: 'hidden',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  gridContent: {
    padding: theme.spacing.md,
    paddingBottom: 140,
  },
  gridColumn: {
    columnGap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  actionZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.gray200,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    ...theme.shadows.level3,
  },
  batchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: theme.spacing.sm,
  },
  batchButton: {
    flex: 1,
    height: 56,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 4,
    backgroundColor: theme.colors.gray100,
  },
  batchButtonDisabled: {
    opacity: 0.5,
  },
});
