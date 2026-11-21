import React, { memo } from "react";
import { Modal, View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import GameButton from "./GameButton";
import GothicCard from "./GothicCard";
import GothicIcon from "./GothicIcon";

function ConfirmDialog({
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
      <View style={[styles.overlay, { backgroundColor: "rgba(5, 7, 13, 0.86)" }]}>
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
            <View
              style={[
                styles.headerRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon
                name={destructive ? "warning" : "scroll"}
                size={34}
                medallion
                variant={destructive ? "crimson" : "gold"}
              />
              <View style={styles.headerTextCol}>
                <Text
                  style={[
                    styles.kicker,
                    type.caption,
                    {
                      color: destructive ? "#F08C89" : colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  DECREE CONFIRMATION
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
              </View>
            </View>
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
            {cancelLabel ? (
              <GameButton
                label={cancelLabel}
                onPress={onCancel}
                variant="iron"
                size="regular"
                style={styles.actionBtn}
              />
            ) : null}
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
  headerRow: {
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  headerTextCol: {
    flex: 1,
  },
  kicker: {
    letterSpacing: 1.8,
    fontWeight: "800",
    marginBottom: 2,
  },
  title: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  body: {
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  actions: { gap: spacing.sm },
  actionBtn: { flex: 1, minWidth: 120 },
});

export default memo(ConfirmDialog);
