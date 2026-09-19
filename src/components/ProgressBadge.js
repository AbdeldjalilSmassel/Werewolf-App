import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";

export default function ProgressBadge({ label }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.surfaceVariant, borderColor: colors.border },
      ]}
    >
      <Text
        style={[styles.label, type.caption, { color: colors.textSecondary }]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  label: { letterSpacing: 0.5, includeFontPadding: true },
});
