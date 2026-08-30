import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTranslation } from 'react-i18next';
import type { Asset } from 'react-native-image-picker';
import { theme } from '../../theme';
import {
  CONVERSIONS,
  detectFormatFromMime,
  getConversionPresetMeta,
  parseImageFormatFromName,
} from '../../utils/formats';
import { id } from '../../utils/id';
import type {
  ConversionFailure,
  ConvertedImage,
  HistoryItem,
  SelectedImage,
} from '../../types/image';
import { useConversionStore } from '../../store/useConversionStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import {
  conversionService,
  ConversionCancelledError,
} from '../../services/conversion/conversionService';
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
import { useHaptics } from '../../hooks/useHaptics';
import {
  getConversionTargets,
  getRetryTargets,
} from '../../utils/conversionTargets';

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

const buildHistoryItem = (
  resultId: string,
  converted: ConvertedImage[],
  failures: ConversionFailure[],
): HistoryItem => {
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
    totalImages: converted.length + failures.length,
    successCount: converted.length,
    failedCount: failures.length,
    totalSizeBefore: converted.reduce(
      (sum, item) => sum + item.originalSize,
      0,
    ),
    totalSizeAfter: converted.reduce((sum, item) => sum + item.outputSize, 0),
    durationMs: converted.reduce(
      (sum, item) => sum + item.conversionDurationMs,
      0,
    ),
    createdAt: now,
    images: converted,
    failures,
  };
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ active }) => {
  const { t } = useTranslation(['common', 'home', 'errors']);
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();

  const selectedConversion = useConversionStore(
    state => state.selectedConversion,
  );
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
  const toggleImageSelection = useConversionStore(
    state => state.toggleImageSelection,
  );
  const setBatchMode = useConversionStore(state => state.setBatchMode);
  const selectAll = useConversionStore(state => state.selectAll);
  const deselectAll = useConversionStore(state => state.deselectAll);

  const settings = useSettingsStore(state => state.settings);
  const addHistoryItem = useHistoryStore(state => state.addHistoryItem);

  const [detailImages, setDetailImages] = useState<SelectedImage[]>([]);
  const [detailStartId, setDetailStartId] = useState<string | undefined>();
  const [showExportModal, setShowExportModal] = useState(false);
  const [lastExportDestination, setLastExportDestination] =
    useState<ExportDestination>('gallery');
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

  const canReduce = batchMode
    ? selectedBatchCount > 0
    : selectedImages.length > 0;
  const selectedModeMeta = useMemo(
    () => getConversionPresetMeta(selectedConversion.id),
    [selectedConversion.id],
  );

  const data = useMemo<GridItem[]>(() => {
    return [...selectedImages, { id: 'add-card', add: true }];
  }, [selectedImages]);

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

    const picked = response.assets
      .map(toSelectedImage)
      .filter(Boolean) as SelectedImage[];
    if (picked.length === 0) {
      return;
    }

    addImages(picked);
    haptics.trigger('selection');
    analytics.track('images_selected', { count: picked.length });
  };

  const shareSelected = async () => {
    const targets = batchMode
      ? selectedImages.filter(item => item.selected)
      : selectedImages;

    if (targets.length === 0) {
      return;
    }

    await Share.share({
      title: t('home:share.title'),
      message: targets.map(item => item.fileName).join(', '),
      url: targets[0]?.uri,
    });
  };

  const deleteSelectedBatch = () => {
    const targets = selectedImages.filter(item => item.selected);
    targets.forEach(item => removeImage(item.id));
    setBatchMode(false);
  };

  const handleConvert = async (
    destination: ExportDestination = 'gallery',
    explicitTargets?: SelectedImage[],
  ) => {
    const targets =
      explicitTargets ?? getConversionTargets(selectedImages, batchMode);
    if (targets.length === 0) {
      return;
    }

    try {
      setShowExportModal(false);
      await conversionService.validateSelection(targets);
      const required = conversionService.estimateRequiredStorage(targets);
      const hasStorage = await conversionService.checkAvailableStorage(
        required,
      );

      if (!hasStorage) {
        Alert.alert(
          t('errors:insufficientStorage.title'),
          t('errors:insufficientStorage.message', {
            required: formatBytes(required),
          }),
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
        conversionResult.failed,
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
        if (destination === 'files') {
          const firstUri = conversionResult.successful[0]?.outputUri;
          if (firstUri) {
            try {
              await Share.share({
                title: t('home:share.title'),
                message: t('home:share.filesMessage', {
                  count: conversionResult.successful.length,
                }),
                url: firstUri,
              });
            } catch {
              // Share sheet cancellation or failure is non-fatal.
            }
          }
        }
      }

      haptics.trigger(
        conversionResult.failed.length > 0 ? 'warning' : 'success',
      );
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
      setDetailImages(viewingConverted);
      setDetailStartId(viewingConverted[0]?.id);
    }
  };

  const retryFailed = async () => {
    const retryImages = getRetryTargets(selectedImages, result?.failed ?? []);
    if (retryImages.length === 0) {
      return;
    }

    clearResult();
    await handleConvert(lastExportDestination, retryImages);
  };

  return (
    <View style={styles.container}>
      <View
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
            <View>
              <AppText variant="displayMedium">{t('home:title')}</AppText>
            </View>
            <View>
              <AppText variant="bodySmall" color={theme.colors.gray600}>
                {t('home:subtitle')}
              </AppText>
            </View>
          </>
        )}
      </View>

      <View style={styles.formatZone}>
        <View style={styles.modeHeader}>
          <AppText variant="bodyMedium">{t('home:presetTitle')}</AppText>
          <AppText variant="captionLarge" color={theme.colors.gray600}>
            {t(selectedModeMeta.subtitleKey)}
          </AppText>
        </View>
        <View style={styles.formatContent}>
          {CONVERSIONS.map(conversion => (
            <FormatCard
              key={conversion.id}
              conversion={conversion}
              selected={selectedConversion.id === conversion.id}
              onPress={setConversion}
            />
          ))}
        </View>
      </View>

      <View style={styles.previewZone}>
        {selectedImages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="upload-cloud"
              title={t('home:empty.title')}
              subtitle={t('home:empty.subtitle')}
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
                  onToggleSelect={() =>
                    toggleImageSelection((item as SelectedImage).id)
                  }
                  onPress={() => {
                    const selectedImage = item as SelectedImage;
                    setDetailImages([selectedImage]);
                    setDetailStartId(selectedImage.id);
                  }}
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
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <View
        style={[
          styles.actionZone,
          { paddingBottom: insets.bottom + theme.spacing.sm },
        ]}
      >
        {batchMode ? (
          <View style={styles.batchActions}>
            <PressableScale
              onPress={promptExportDestination}
              style={[
                styles.batchButton,
                !canReduce && styles.batchButtonDisabled,
              ]}
              disabled={!canReduce}
            >
              <Feather
                name="zap"
                size={20}
                color={canReduce ? theme.colors.primary : theme.colors.gray500}
              />
              <AppText
                variant="captionLarge"
                color={canReduce ? theme.colors.primary : theme.colors.gray500}
              >
                {t('home:batch.reduce')} ({selectedBatchCount})
              </AppText>
            </PressableScale>

            <PressableScale
              onPress={shareSelected}
              style={[
                styles.batchButton,
                !canReduce && styles.batchButtonDisabled,
              ]}
              disabled={!canReduce}
            >
              <Feather
                name="share-2"
                size={20}
                color={canReduce ? theme.colors.gray700 : theme.colors.gray500}
              />
              <AppText
                variant="captionLarge"
                color={canReduce ? theme.colors.gray700 : theme.colors.gray500}
              >
                {t('home:batch.share')}
              </AppText>
            </PressableScale>

            <PressableScale
              onPress={deleteSelectedBatch}
              style={[
                styles.batchButton,
                !canReduce && styles.batchButtonDisabled,
              ]}
              disabled={!canReduce}
            >
              <Feather
                name="trash-2"
                size={20}
                color={canReduce ? theme.colors.error : theme.colors.gray500}
              />
              <AppText
                variant="captionLarge"
                color={canReduce ? theme.colors.error : theme.colors.gray500}
              >
                {t('home:batch.delete')}
              </AppText>
            </PressableScale>
          </View>
        ) : (
          <PrimaryButton
            label={
              selectedImages.length === 0
                ? t('home:empty.cta')
                : isConverting
                ? t('home:reducing')
                : t('home:reduceButton', {
                    count: selectedImages.length,
                  })
            }
            icon={
              isConverting
                ? undefined
                : selectedImages.length === 0
                ? 'upload-cloud'
                : 'zap'
            }
            loading={isConverting}
            disabled={selectedImages.length > 0 && !canReduce}
            onPress={
              selectedImages.length === 0 ? pickImages : promptExportDestination
            }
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
        onRetryFailed={retryFailed}
      />

      <ImageDetailModal
        images={detailImages}
        initialImageId={detailStartId}
        visible={detailImages.length > 0}
        onClose={() => {
          setDetailImages([]);
          setDetailStartId(undefined);
        }}
        onDelete={imageId => {
          removeImage(imageId);
          setDetailImages(images => images.filter(item => item.id !== imageId));
        }}
        onReduceAgain={() => {
          setDetailImages([]);
          setDetailStartId(undefined);
          promptExportDestination();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    minHeight: 120,
    justifyContent: 'flex-end',
  },
  batchHeader: {
    minHeight: 56,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  formatZone: {
    minHeight: 300,
    paddingVertical: theme.spacing.md,
  },
  modeHeader: {
    paddingHorizontal: theme.spacing.lg,
    rowGap: 4,
    marginBottom: theme.spacing.xs,
  },
  formatContent: {
    paddingHorizontal: theme.spacing.lg,
    rowGap: theme.spacing.xs,
  },
  previewZone: {
    flex: 1,
    backgroundColor: theme.colors.background,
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
    backgroundColor: theme.colors.surfaceRaised,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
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
    minHeight: 56,
    paddingVertical: theme.spacing.xs,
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
