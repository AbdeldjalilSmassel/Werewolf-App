import React from 'react';
import { Modal, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { useI18n } from '../i18n';
import PrimaryButton from './PrimaryButton';

export default function RoleInfoModal({ role, visible, onClose }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();

  if (!role) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.card, { backgroundColor: colors.surface }]} onPress={() => {}}>
          <Text style={styles.icon}>{role.icon}</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{localize(role.names)}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('roleInfoTitle')}</Text>
          <Text
            style={[
              styles.description,
              { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {localize(role.descriptions)}
          </Text>
          <PrimaryButton label={t('close')} onPress={onClose} variant="outline" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 18, padding: 22 },
  icon: { fontSize: 36, textAlign: 'center', marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 2, textAlign: 'center' },
  subtitle: { fontSize: 13, marginBottom: 12, textAlign: 'center' },
  description: { fontSize: 15, lineHeight: 21, marginBottom: 18 },
});
