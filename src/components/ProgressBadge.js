import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { StorybookIcon } from "../assets";

function ProgressBadge({
  label,
  icon = "sparkles",
  pageMode = STORYBOOK_MODES.NIGHT,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  return (
    <View
      style={[
        styles.badge,
        elevation.card,
        {
          flexDirection: rowDirection,
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.goldLeaf,
          borderWidth: borders.hairline,
          borderRadius: radii.pill,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
          marginBottom: spacing.md,
          gap: spacing.xs + 2,
        },
        style,
      ]}
    >
      <View style={[styles.pin, { backgroundColor: colors.goldLeaf }]} />
      {Boolean(icon) && (
        <StorybookIcon name={icon} size={13} color={colors.goldInk} />
      )}
      <Text
        style={[
          type.kicker,
          styles.label,
          { color: colors.goldInk },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={[styles.pin, { backgroundColor: colors.goldLeaf }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center",
    alignItems: "center",
  },
  pin: {
    width: 4.5,
    height: 4.5,
    transform: [{ rotate: "45deg" }],
  },
  label: {
    includeFontPadding: true,
  },
});

export default memo(ProgressBadge);
