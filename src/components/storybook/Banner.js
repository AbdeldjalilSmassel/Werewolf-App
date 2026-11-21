import React, { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS, StorybookIcon } from "../../assets";

const { TornNoteEdge } = ORNAMENTS;

function Banner({
  variant = "info", // "error" | "warning" | "info" | "success"
  title,
  message,
  actionLabel,
  onAction,
  onDismiss,
  dismissLabel = "Close",
  tornEdge = true,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const semantic = colors.semantic[variant] || colors.semantic.info;
  const iconName =
    variant === "error"
      ? "error"
      : variant === "warning"
      ? "warning"
      : variant === "success"
      ? "check"
      : "info";

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.wrapper,
        {
          borderRadius: radii.sm,
          overflow: "hidden",
        },
        style,
      ]}
    >
      {tornEdge && <TornNoteEdge color={semantic.bg} height={6} />}
      <View
        style={[
          styles.body,
          {
            backgroundColor: semantic.bg,
            borderColor: semantic.border,
            borderWidth: borders.hairline,
            borderTopWidth: tornEdge ? 0 : borders.hairline,
            borderLeftWidth: isRTL ? borders.hairline : borders.strong + 1,
            borderRightWidth: isRTL ? borders.strong + 1 : borders.hairline,
            borderBottomLeftRadius: radii.sm,
            borderBottomRightRadius: radii.sm,
            borderTopLeftRadius: tornEdge ? 0 : radii.sm,
            borderTopRightRadius: tornEdge ? 0 : radii.sm,
            padding: spacing.md,
          },
        ]}
      >
        <View style={[styles.row, { flexDirection: rowDirection, gap: spacing.sm }]}>
          <View style={styles.iconCol}>
            <StorybookIcon name={iconName} size={20} color={semantic.icon} />
          </View>

          <View style={styles.textCol}>
            {Boolean(title) && (
              <Text
                style={[
                  type.bodyStrong,
                  { color: semantic.text, textAlign },
                ]}
              >
                {title}
              </Text>
            )}
            {Boolean(message) && (
              <Text
                style={[
                  type.helper,
                  {
                    color: semantic.text,
                    textAlign,
                    marginTop: title ? spacing.xxs : 0,
                  },
                ]}
              >
                {message}
              </Text>
            )}
            {Boolean(actionLabel && onAction) && (
              <Pressable
                onPress={onAction}
                accessibilityRole="button"
                accessibilityLabel={actionLabel}
                style={({ pressed }) => [
                  styles.actionBtn,
                  {
                    alignSelf: isRTL ? "flex-end" : "flex-start",
                    marginTop: spacing.sm,
                    borderColor: semantic.border,
                    borderWidth: borders.hairline,
                    borderRadius: radii.sm,
                    paddingHorizontal: spacing.md,
                    minHeight: spacing.touchMin,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text style={[type.caption, { color: semantic.text }]}>
                  {actionLabel}
                </Text>
              </Pressable>
            )}
          </View>

          {Boolean(onDismiss) && (
            <Pressable
              onPress={onDismiss}
              accessibilityRole="button"
              accessibilityLabel={dismissLabel}
              hitSlop={8}
              style={({ pressed }) => [
                styles.dismissBtn,
                {
                  minWidth: spacing.touchMin,
                  minHeight: spacing.touchMin,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <StorybookIcon name="close" size={16} color={semantic.text} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  body: {
    width: "100%",
  },
  row: {
    alignItems: "flex-start",
  },
  iconCol: {
    paddingTop: 2,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  actionBtn: {
    justifyContent: "center",
    alignItems: "center",
  },
  dismissBtn: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -8,
    marginHorizontal: -8,
  },
});

export default memo(Banner);
