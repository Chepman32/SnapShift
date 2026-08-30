import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, Share, StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import type { SelectedImage } from '../../types/image';
import { theme } from '../../theme';
import { formatBytes } from '../../utils/formatters';
import { FORMAT_LABELS } from '../../utils/formats';
import { AppText } from '../common/AppText';
import { MotionModal } from '../common/MotionModal';
import { PressableScale } from '../common/PressableScale';

interface ImageDetailModalProps {
  image?: SelectedImage;
  images?: SelectedImage[];
  initialImageId?: string;
  visible: boolean;
  onClose: () => void;
  onDelete?: (imageId: string) => void;
  onReduceAgain: () => void;
}

export const ImageDetailModal: React.FC<ImageDetailModalProps> = ({
  image,
  images,
  initialImageId,
  visible,
  onClose,
  onDelete,
  onReduceAgain,
}) => {
  const { t } = useTranslation(['common']);
  const incomingImages = useMemo(
    () => (images && images.length > 0 ? images : image ? [image] : []),
    [image, images],
  );
  const retainedImages = useRef<SelectedImage[]>(incomingImages);
  if (incomingImages.length > 0) {
    retainedImages.current = incomingImages;
  }
  const displayedImages =
    incomingImages.length > 0 ? incomingImages : retainedImages.current;
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (incomingImages.length === 0) {
      return;
    }
    const requestedIndex = initialImageId
      ? incomingImages.findIndex(item => item.id === initialImageId)
      : 0;
    setCurrentIndex(requestedIndex >= 0 ? requestedIndex : 0);
  }, [incomingImages, initialImageId]);

  const boundedIndex = Math.min(
    currentIndex,
    Math.max(displayedImages.length - 1, 0),
  );
  const displayedImage = displayedImages[boundedIndex];

  if (!displayedImage) {
    return null;
  }

  const handleShare = async () => {
    await Share.share({
      url: displayedImage.uri,
      message: displayedImage.fileName,
      title: displayedImage.fileName,
    });
  };

  return (
    <MotionModal
      visible={visible}
      presentation="fullScreen"
      swipeToDismiss
      onRequestClose={onClose}
      backdropColor={theme.colors.black}
      contentStyle={styles.container}
    >
      <View style={styles.topBar}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('common:image.close')}
          onPress={onClose}
          style={styles.iconButton}
        >
          <Feather name="x" size={24} color={theme.colors.white} />
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('common:image.share')}
          onPress={handleShare}
          style={styles.iconButton}
        >
          <Feather name="share-2" size={22} color={theme.colors.white} />
        </PressableScale>
      </View>

      <ScrollView
        style={styles.viewer}
        contentContainerStyle={styles.viewerContent}
        minimumZoomScale={1}
        maximumZoomScale={5}
        bouncesZoom
        centerContent
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <Image
          accessibilityLabel={displayedImage.fileName}
          source={{ uri: displayedImage.uri }}
          style={styles.image}
          resizeMode="contain"
        />
      </ScrollView>

      <View style={styles.bottomBar}>
        {displayedImages.length > 1 ? (
          <View style={styles.galleryNav}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('common:image.previous')}
              accessibilityState={{ disabled: boundedIndex === 0 }}
              disabled={boundedIndex === 0}
              onPress={() => setCurrentIndex(index => Math.max(index - 1, 0))}
              style={styles.galleryButton}
            >
              <Feather name="chevron-left" size={22} color={theme.colors.white} />
            </PressableScale>
            <AppText
              accessibilityLabel={t('common:image.counter', {
                current: boundedIndex + 1,
                total: displayedImages.length,
              })}
              variant="captionLarge"
              color={theme.colors.white}
            >
              {t('common:image.counter', {
                current: boundedIndex + 1,
                total: displayedImages.length,
              })}
            </AppText>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('common:image.next')}
              accessibilityState={{
                disabled: boundedIndex === displayedImages.length - 1,
              }}
              disabled={boundedIndex === displayedImages.length - 1}
              onPress={() =>
                setCurrentIndex(index =>
                  Math.min(index + 1, displayedImages.length - 1),
                )
              }
              style={styles.galleryButton}
            >
              <Feather name="chevron-right" size={22} color={theme.colors.white} />
            </PressableScale>
          </View>
        ) : null}
        <AppText
          variant="bodyMedium"
          color={theme.colors.white}
          numberOfLines={1}
        >
          {displayedImage.fileName}
        </AppText>

        <View style={styles.metaRow}>
          <View style={styles.formatBadge}>
            <AppText variant="captionLarge" color={theme.colors.white}>
              {FORMAT_LABELS[displayedImage.format]}
            </AppText>
          </View>

          <AppText
            variant="captionLarge"
            color={theme.colors.whiteSoft}
            style={styles.metaText}
          >
            {displayedImage.width} × {displayedImage.height}
          </AppText>

          <AppText
            variant="captionLarge"
            color={theme.colors.whiteSoft}
            style={styles.metaText}
          >
            {formatBytes(displayedImage.size)}
          </AppText>
        </View>

        <View style={styles.actions}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('common:image.share')}
            onPress={handleShare}
            style={styles.roundButton}
          >
            <Feather name="share-2" size={22} color={theme.colors.white} />
          </PressableScale>

          <PressableScale onPress={onReduceAgain} style={styles.convertButton}>
            <Feather name="repeat" size={18} color={theme.colors.white} />
            <AppText
              variant="bodyMedium"
              color={theme.colors.white}
              style={styles.convertText}
            >
              {t('common:image.reduceAgain')}
            </AppText>
          </PressableScale>

          {onDelete ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('common:image.delete')}
              onPress={() => onDelete(displayedImage.id)}
              style={styles.deleteButton}
            >
              <Feather name="trash-2" size={22} color={theme.colors.error} />
            </PressableScale>
          ) : null}
        </View>
      </View>
    </MotionModal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.black,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: theme.spacing.md,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.whiteControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewer: {
    flex: 1,
  },
  viewerContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '80%',
  },
  bottomBar: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
    backgroundColor: theme.colors.viewerBar,
  },
  galleryNav: {
    minHeight: 48,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  galleryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.whiteControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  formatBadge: {
    backgroundColor: `${theme.colors.primary}CC`,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 4,
  },
  metaText: {
    marginLeft: theme.spacing.sm,
  },
  actions: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: theme.spacing.md,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.whiteControlStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.deleteSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertButton: {
    height: 48,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertText: {
    marginLeft: theme.spacing.xs,
  },
});
