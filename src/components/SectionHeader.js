import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";

export default function SectionHeader({ title, eyebrow, style }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <View style={[styles.wrap, style]}>
      {eyebrow ? (
        <Text style={[styles.eyebrow, type.caption, { color: colors.accent }]}>
          {eyebrow}
        </Text>
      ) : null}
      <Text style={[styles.title, type.screen, { color: colors.textPrimary }]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  eyebrow: { letterSpacing: 1.4, textTransform: "uppercase" },
  title: {},
});
