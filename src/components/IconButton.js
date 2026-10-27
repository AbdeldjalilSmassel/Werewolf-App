import React from "react";
import { Pressable, Text, StyleSheet, View } from "react-native";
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
  const bg = isGold ? "#2A2110" : colors.surfaceElevated;
  const border = isGold ? colors.primary : colors.borderStrong;
  const textColor = isGold ? "#FDE68A" : colors.textPrimary;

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
      <View pointerEvents="none" style={styles.topBevel} />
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
    borderWidth: gothicBorders.beveled,
    minWidth: 40,
    minHeight: 40,
    position: "relative",
    overflow: "hidden",
  },
  topBevel: {
    position: "absolute",
    top: 0,
    left: 2,
    right: 2,
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.22)",
  },
  label: {
    fontSize: 18,
    fontWeight: "900",
    includeFontPadding: true,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
