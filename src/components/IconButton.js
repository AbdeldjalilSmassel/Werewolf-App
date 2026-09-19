import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { useTheme, radii, getTypography } from "../theme";
import { useI18n } from "../i18n";

export default function IconButton({ label, onPress, disabled, size = 36 }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceVariant,
          borderColor: colors.border,
        },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, type.card, { color: colors.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    minWidth: 40,
    minHeight: 44,
    paddingVertical: 2,
  },
  label: { fontSize: 18, includeFontPadding: true },
  disabled: { opacity: 0.38 },
  pressed: { opacity: 0.7 },
});
