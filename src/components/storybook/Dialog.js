import React, { memo } from "react";
import { Modal, View, Text, ScrollView, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import SealButton from "./SealButton";

const { CornerFlourish } = ORNAMENTS;

function Dialog({
  visible = false,
  title,
  body,
  kicker,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = false,
  icon,
  children,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const tone = destructive ? colors.semantic.error : colors.factions.village;
  const resolvedIcon = icon || (destructive ? "warning" : "scroll");

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View
        style={[
          styles.scrim,
          { backgroundColor: colors.scrim, padding: spacing.lg },
        ]}
      >
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            elevation.floating,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: destructive ? tone.border : colors.borderStrong,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              direction: isRTL ? "rtl" : "ltr",
            },
          ]}
        >
          <View pointerEvents="none" style={[styles.corner, styles.cornerTL]}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={[styles.corner, styles.cornerTR]}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <ScrollView
            style={styles.scrollArea}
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
                    backgroundColor: tone.bg,
                    borderColor: tone.border,
                    borderWidth: borders.hairline,
                    borderRadius: radii.pill,
                  },
                ]}
              >
                <StorybookIcon
                  name={resolvedIcon}
                  size={20}
                  color={destructive ? colors.semantic.error.icon : colors.goldInk}
                />
              </View>

              <View style={styles.headerText}>
                {Boolean(kicker) && (
                  <Text
                    style={[
                      type.kicker,
                      {
                        color: destructive
                          ? colors.semantic.error.text
                          : colors.goldInk,
                        textAlign,
                        marginBottom: spacing.xxs,
                      },
                    ]}
                  >
                    {kicker}
                  </Text>
                )}
                {Boolean(title) && (
                  <Text
                    style={[
                      type.section,
                      { color: colors.inkPrimary, textAlign },
                    ]}
                  >
                    {title}
                  </Text>
                )}
              </View>
            </View>

            {Boolean(body) && (
              <Text
                style={[
                  type.body,
                  { color: colors.inkSecondary, textAlign },
                ]}
              >
                {body}
              </Text>
            )}

            {children}
          </ScrollView>

          {/* Stacked actions prevent clipping on narrow 360-390px viewports */}
          <View style={[styles.actions, { marginTop: spacing.lg, gap: spacing.sm }]}>
            {Boolean(confirmLabel) && (
              <SealButton
                label={confirmLabel}
                onPress={onConfirm}
                variant={destructive ? "danger" : "primary"}
                size="regular"
                showSeal={!destructive}
                pageMode={pageMode}
                modeOverride={modeOverride}
                isRTLOverride={isRTLOverride}
              />
            )}
            {Boolean(cancelLabel) && (
              <SealButton
                label={cancelLabel}
                onPress={onCancel}
                variant="secondary"
                size="regular"
                pageMode={pageMode}
                modeOverride={modeOverride}
                isRTLOverride={isRTLOverride}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "82%",
    position: "relative",
    overflow: "hidden",
  },
  corner: {
    position: "absolute",
  },
  cornerTL: { top: 8, left: 8 },
  cornerTR: { top: 8, right: 8 },
  scrollArea: {
    flexGrow: 0,
  },
  headerRow: {
    alignItems: "center",
  },
  iconMedallion: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    width: "100%",
  },
});

export default memo(Dialog);
