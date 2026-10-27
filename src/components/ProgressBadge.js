import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";

export default function ProgressBadge({ label }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.borderStrong,
        },
        gothicElevation.low,
      ]}
    >
      <View style={[styles.pin, { backgroundColor: colors.primary }]} />
      <Text
        style={[
          styles.label,
          type.caption,
          { color: colors.primary },
        ]}
      >
        {label.toUpperCase()}
      </Text>
      <View style={[styles.pin, { backgroundColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    marginBottom: spacing.md,
  },
  pin: {
    width: 4.5,
    height: 4.5,
    transform: [{ rotate: "45deg" }],
  },
  label: {
    letterSpacing: 1.6,
    fontWeight: "900",
    includeFontPadding: true,
  },
});
