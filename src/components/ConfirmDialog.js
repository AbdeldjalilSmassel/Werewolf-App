import React from "react";
import { Modal, View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import GameButton from "./GameButton";
import GothicCard from "./GothicCard";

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
      <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.78)" }]}>
        <GothicCard
          variant={destructive ? "crimson" : "gold"}
          elevated
          style={[
            styles.card,
            { direction: isRTL ? "rtl" : "ltr" },
          ]}
        >
          <ScrollView
            style={styles.copy}
            contentContainerStyle={styles.copyContent}
            showsVerticalScrollIndicator={false}
          >
            <Text
              style={[
                styles.kicker,
                type.caption,
                {
                  color: destructive ? colors.danger : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ CONFIRMATION ◈
            </Text>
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
            <GameButton
              label={cancelLabel}
              onPress={onCancel}
              variant="iron"
              size="regular"
              style={styles.actionBtn}
            />
            <GameButton
              label={confirmLabel}
              onPress={onConfirm}
              variant={destructive ? "crimson" : "gold"}
              size="regular"
              hasOrnaments
              style={styles.actionBtn}
            />
          </View>
        </GothicCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    padding: spacing.xl,
    maxHeight: "90%",
  },
  copy: { flexShrink: 1 },
  copyContent: { paddingBottom: spacing.xs },
  kicker: {
    letterSpacing: 2,
    fontWeight: "800",
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  body: {
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  actions: { gap: spacing.sm },
  actionBtn: { flex: 1, minWidth: 120 },
});
