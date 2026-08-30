import React from 'react';
import {
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import type { SelectedImage } from '../../types/image';
import { theme } from '../../theme';
import { formatBytes } from '../../utils/formatters';
import { FORMAT_LABELS } from '../../utils/formats';
import { AppText } from '../common/AppText';
import { PressableScale } from '../common/PressableScale';

interface ImageDetailModalProps {
  image?: SelectedImage;
  visible: boolean;
  onClose: () => void;
  onDelete: (imageId: string) => void;
  onReduceAgain: () => void;
}

export const ImageDetailModal: React.FC<ImageDetailModalProps> = ({
  image,
  visible,
  onClose,
  onDelete,
  onReduceAgain,
}) => {
  const { t } = useTranslation(['common']);

  if (!image) {
    return null;
  }

  const handleShare = async () => {
    await Share.share({
      url: image.uri,
      message: image.fileName,
      title: image.fileName,
    });
  };

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <PressableScale onPress={onClose} style={styles.iconButton}>
            <Feather name="x" size={24} color={theme.colors.white} />
          </PressableScale>
          <PressableScale onPress={handleShare} style={styles.iconButton}>
            <Feather
              name="more-vertical"
              size={24}
              color={theme.colors.white}
            />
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
            source={{ uri: image.uri }}
            style={styles.image}
            resizeMode="contain"
          />
        </ScrollView>

        <View style={styles.bottomBar}>
          <AppText
            variant="bodyMedium"
            color={theme.colors.white}
            numberOfLines={1}
          >
            {image.fileName}
          </AppText>

          <View style={styles.metaRow}>
            <View style={styles.formatBadge}>
              <AppText variant="captionLarge" color={theme.colors.white}>
                {FORMAT_LABELS[image.format]}
              </AppText>
            </View>

            <AppText
              variant="captionLarge"
              color="rgba(255,255,255,0.9)"
              style={styles.metaText}
            >
              {image.width} × {image.height}
            </AppText>

            <AppText
              variant="captionLarge"
              color="rgba(255,255,255,0.9)"
              style={styles.metaText}
            >
              {formatBytes(image.size)}
            </AppText>
          </View>

          <View style={styles.actions}>
            <PressableScale onPress={handleShare} style={styles.roundButton}>
              <Feather name="share-2" size={22} color={theme.colors.white} />
            </PressableScale>

            <PressableScale
              onPress={onReduceAgain}
              style={styles.convertButton}
            >
              <Feather name="repeat" size={18} color={theme.colors.white} />
              <AppText
                variant="bodyMedium"
                color={theme.colors.white}
                style={styles.convertText}
              >
                {t('common:image.reduceAgain')}
              </AppText>
            </PressableScale>

            <PressableScale
              onPress={() => onDelete(image.id)}
              style={styles.deleteButton}
            >
              <Feather name="trash-2" size={22} color={theme.colors.error} />
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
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
    backgroundColor: 'rgba(0,0,0,0.8)',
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
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(239,68,68,0.2)',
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
