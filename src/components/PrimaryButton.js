import React from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useTheme, radii, spacing, typography, elevation } from "../theme";

export default function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = "primary",
  loading,
  style,
}) {
  const { colors } = useTheme();

  const isOutline = variant === "outline";
  const isDanger = variant === "danger";
  const backgroundColor = isOutline
    ? "transparent"
    : isDanger
      ? colors.danger
      : colors.primary;
  const borderColor = isOutline
    ? colors.border
    : isDanger
      ? colors.danger
      : colors.primary;
  const textColor = isOutline ? colors.textPrimary : colors.background;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: 1,
        },
        !disabled && !loading && !isOutline && elevation.low,
        (disabled || loading) && styles.disabled,
        pressed && !disabled && !loading && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    ...typography.button,
    textAlign: "center",
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
