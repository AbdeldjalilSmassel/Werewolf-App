import React from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";

export default function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = "primary",
  loading,
  style,
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);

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
  const textColor = isOutline
    ? colors.textPrimary
    : isDanger
      ? colors.onError
      : colors.onPrimary;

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
        <Text style={[styles.label, type.button, { color: textColor }]}>
          {label}
        </Text>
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
    flexShrink: 1,
    width: "100%",
    textAlign: "center",
    includeFontPadding: true,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
