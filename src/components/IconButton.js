import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { useTheme, radii, typography } from "../theme";

export default function IconButton({ label, onPress, disabled, size = 36 }) {
  const { colors } = useTheme();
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
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.border,
        },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    minWidth: 40,
    minHeight: 40,
  },
  label: { ...typography.card, fontSize: 18 },
  disabled: { opacity: 0.38 },
  pressed: { opacity: 0.7 },
});
