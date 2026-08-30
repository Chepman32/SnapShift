import React from 'react';
import { StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import { theme } from '../../theme';
import { AppText } from '../common/AppText';
import { MotionModal } from '../common/MotionModal';
import { PrimaryButton } from '../common/PrimaryButton';

interface ExportDestinationModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectGallery: () => void;
  onSelectFiles: () => void;
}

export const ExportDestinationModal: React.FC<ExportDestinationModalProps> = ({
  visible,
  onClose,
  onSelectGallery,
  onSelectFiles,
}) => {
  const { t } = useTranslation(['common']);

  return (
    <MotionModal
      visible={visible}
      onRequestClose={onClose}
      dismissOnBackdrop
      swipeToDismiss
      containerStyle={styles.modalContainer}
      contentStyle={styles.card}
    >
      <View style={styles.iconWrap}>
        <Feather name="download" size={24} color={theme.colors.primary} />
      </View>

      <AppText variant="headlineMedium" style={styles.title}>
        {t('common:exportDestination.title')}
      </AppText>
      <AppText
        variant="bodySmall"
        color={theme.colors.gray600}
        style={styles.subtitle}
      >
        {t('common:exportDestination.subtitle')}
      </AppText>

      <PrimaryButton
        label={t('common:exportDestination.gallery')}
        icon="image"
        onPress={onSelectGallery}
        style={styles.actionButton}
      />
      <PrimaryButton
        label={t('common:exportDestination.files')}
        icon="folder"
        variant="secondary"
        onPress={onSelectFiles}
        style={styles.actionButton}
      />
      <PrimaryButton
        label={t('common:buttons.cancel')}
        icon="x"
        variant="ghost"
        onPress={onClose}
        style={styles.cancelButton}
      />
    </MotionModal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    padding: theme.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surfaceRaised,
    padding: theme.spacing.lg,
    ...theme.shadows.level5,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    marginBottom: theme.spacing.md,
  },
  actionButton: {
    marginTop: theme.spacing.sm,
  },
  cancelButton: {
    marginTop: theme.spacing.md,
  },
});
