import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, typography } from "../theme";

export default function SectionHeader({ title, eyebrow, style }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      {eyebrow ? (
        <Text style={[styles.eyebrow, { color: colors.accent }]}>
          {eyebrow}
        </Text>
      ) : null}
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  eyebrow: {
    ...typography.caption,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: { ...typography.screen },
});
