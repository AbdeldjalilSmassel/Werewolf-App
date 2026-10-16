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
      <Text
        style={[
          styles.label,
          type.caption,
          { color: colors.primary },
        ]}
      >
        ◈ {label.toUpperCase()} ◈
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
  },
  label: {
    letterSpacing: 1.5,
    fontWeight: "900",
    includeFontPadding: true,
  },
});
