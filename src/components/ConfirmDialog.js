import React, { memo } from "react";
import { Modal, View, Text, StyleSheet, ScrollView } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ORNAMENTS, StorybookIcon } from "../assets";
import { OrnamentDivider, SealButton } from "./storybook";

const { CornerFlourish } = ORNAMENTS;

function ConfirmDialog({
  visible,
  title,
  body,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = true,
  isDestructive,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();

  const isDanger = typeof isDestructive === "boolean" ? isDestructive : destructive;
  const resolvedBody = body ?? message;
  const accentColor = isDanger
    ? colors.semantic.error.border
    : colors.goldLeaf;
  const accentInk = isDanger
    ? colors.semantic.error.text
    : colors.goldOnSurface;
  const accentBg = isDanger
    ? colors.semantic.error.bg
    : colors.goldSurface;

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
            elevation.floating,
            {
              backgroundColor: colors.surface,
              borderColor: accentColor,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <CornerFlourish position="tl" color={accentColor} size={18} />
          <CornerFlourish position="tr" color={accentColor} size={18} />
          <CornerFlourish position="bl" color={accentColor} size={18} />
          <CornerFlourish position="br" color={accentColor} size={18} />

          <ScrollView
            style={styles.copy}
            contentContainerStyle={{ gap: spacing.sm }}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.headerRow,
                { flexDirection: rowDirection, gap: spacing.md },
              ]}
            >
              <View
                style={[
                  styles.iconMedallion,
                  {
                    backgroundColor: accentBg,
                    borderColor: accentColor,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                <StorybookIcon
                  name={isDanger ? "warning" : "scroll"}
                  size={20}
                  color={accentInk}
                />
              </View>
              <View style={styles.headerTextCol}>
                <Text
                  style={[
                    type.kicker,
                    { color: accentInk, textAlign },
                  ]}
                >
                  {t("decreeConfirmationKicker")}
                </Text>
                <Text
                  style={[
                    type.section,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {title}
                </Text>
              </View>
            </View>

            <OrnamentDivider motif="hairline" />

            {Boolean(resolvedBody) && (
              <Text
                style={[
                  type.body,
                  { color: colors.inkSecondary, textAlign },
                ]}
              >
                {resolvedBody}
              </Text>
            )}
          </ScrollView>

          <View
            style={[
              styles.actions,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            {cancelLabel ? (
              <View style={styles.actionBtn}>
                <SealButton
                  label={cancelLabel}
                  onPress={onCancel}
                  variant="secondary"
                  fullWidth
                />
              </View>
            ) : null}
            <View style={styles.actionBtn}>
              <SealButton
                label={confirmLabel}
                onPress={onConfirm}
                variant={isDanger ? "danger" : "wax"}
                fullWidth
              />
            </View>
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
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "90%",
    position: "relative",
    overflow: "hidden",
  },
  copy: {
    flexShrink: 1,
  },
  headerRow: {
    alignItems: "center",
  },
  iconMedallion: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    width: "100%",
  },
  actionBtn: {
    flex: 1,
    minWidth: 110,
  },
});

export default memo(ConfirmDialog);
