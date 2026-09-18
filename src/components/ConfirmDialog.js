import React from "react";
import { Modal, View, Text, StyleSheet } from "react-native";
import { useTheme, radii, spacing, typography, elevation } from "../theme";
import { useI18n } from "../i18n";
import PrimaryButton from "./PrimaryButton";

export default function ConfirmDialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = true,
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
            elevation.medium,
          ]}
        >
          <Text
            style={[
              styles.title,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              styles.body,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {body}
          </Text>
          <View
            style={[
              styles.actions,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <PrimaryButton
              label={cancelLabel}
              onPress={onCancel}
              variant="outline"
              style={styles.actionBtn}
            />
            <PrimaryButton
              label={confirmLabel}
              onPress={onConfirm}
              variant={destructive ? "danger" : "primary"}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  title: {
    ...typography.card,
    marginBottom: spacing.sm,
  },
  body: { ...typography.body, marginBottom: spacing.xl },
  actions: { gap: spacing.sm },
  actionBtn: { flex: 1 },
});
