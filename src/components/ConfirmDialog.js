import React from "react";
import { Modal, View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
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
  const type = getTypography(isRTL);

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
              direction: isRTL ? "rtl" : "ltr",
            },
            elevation.medium,
          ]}
        >
          <ScrollView
            style={styles.copy}
            contentContainerStyle={styles.copyContent}
            showsVerticalScrollIndicator={false}
          >
            <Text
              style={[
                styles.title,
                type.card,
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
                type.body,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {body}
            </Text>
          </ScrollView>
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
    maxHeight: "90%",
  },
  copy: { flexShrink: 1 },
  copyContent: { paddingBottom: spacing.xs },
  title: { marginBottom: spacing.sm },
  body: { marginBottom: spacing.xl },
  actions: { gap: spacing.sm, flexWrap: "wrap" },
  actionBtn: { flex: 1, minWidth: 120 },
});
