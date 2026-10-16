import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { useTheme, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";

export default function IconButton({
  label,
  onPress,
  disabled,
  size = 36,
  variant = "iron",
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);

  const isGold = variant === "gold";
  const bg = isGold ? colors.primaryContainer : colors.surfaceElevated;
  const border = isGold ? colors.primary : colors.borderStrong;
  const textColor = isGold ? colors.onPrimaryContainer : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          width: Math.max(size, 40),
          height: Math.max(size, 40),
          borderRadius: gothicBorders.radii.subtle,
          backgroundColor: bg,
          borderColor: border,
        },
        !disabled && gothicElevation.low,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, type.card, { color: textColor }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: gothicBorders.hairline,
    minWidth: 40,
    minHeight: 40,
  },
  label: {
    fontSize: 18,
    fontWeight: "700",
    includeFontPadding: true,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
});
