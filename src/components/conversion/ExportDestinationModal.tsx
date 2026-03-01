import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { theme } from '../../theme';
import { AppText } from '../common/AppText';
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
  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Feather name="download" size={24} color={theme.colors.primary} />
          </View>

          <AppText variant="headlineMedium" style={styles.title}>
            Export Reduced Images
          </AppText>
          <AppText variant="bodySmall" color={theme.colors.gray600} style={styles.subtitle}>
            Choose where to export after reduction completes.
          </AppText>

          <PrimaryButton
            label="Save to Gallery"
            icon="image"
            onPress={onSelectGallery}
            style={styles.actionButton}
          />
          <PrimaryButton
            label="Export to Files"
            icon="folder"
            variant="secondary"
            onPress={onSelectFiles}
            style={styles.actionButton}
          />
          <PrimaryButton
            label="Cancel"
            icon="x"
            variant="ghost"
            onPress={onClose}
            style={styles.cancelButton}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.white,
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
