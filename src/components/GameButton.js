import React, { memo } from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator, View } from "react-native";
import { useTheme, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";

function GameButton({
  label,
  onPress,
  disabled = false,
  variant = "gold", // "gold" | "crimson" | "iron" | "outline" | "parchment"
  loading = false,
  style,
  textStyle,
  icon,
  hasOrnaments = false,
  size = "regular", // "compact" | "regular" | "large"
  children,
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);

  // Compute colors based on variant
  let bg = colors.primary;
  let border = colors.primary;
  let textColor = colors.onPrimary;
  let shadowStyle = gothicElevation.goldGlow;

  if (variant === "crimson" || variant === "danger") {
    bg = colors.danger;
    border = "#E63946";
    textColor = "#FFFFFF";
    shadowStyle = gothicElevation.crimsonGlow;
  } else if (variant === "iron" || variant === "outline") {
    bg = colors.surfaceElevated;
    border = colors.borderStrong;
    textColor = colors.textPrimary;
    shadowStyle = gothicElevation.ironDepth;
  } else if (variant === "parchment") {
    bg = "#FAF2E1";
    border = "#D4AF37";
    textColor = "#151003";
    shadowStyle = gothicElevation.medium;
  } else {
    // "gold" or "primary"
    bg = colors.primary;
    border = "#FDE68A";
    textColor = colors.onPrimary;
    shadowStyle = gothicElevation.goldGlow;
  }

  const isCompact = size === "compact";
  const isLarge = size === "large";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor: border,
          paddingVertical: isCompact ? 8 : isLarge ? 16 : 12,
          paddingHorizontal: isCompact ? 14 : isLarge ? 24 : 18,
          minHeight: isCompact ? 40 : isLarge ? 58 : 50,
        },
        !disabled && !loading && shadowStyle,
        disabled && styles.disabled,
        pressed && !disabled && !loading && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={[styles.contentRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          {hasOrnaments && !isCompact && (
            <Text style={[styles.ornament, { color: textColor }]}>◈ </Text>
          )}
          {icon && <View style={styles.iconSlot}>{icon}</View>}
          {children || (
            <Text
              style={[
                styles.label,
                type.button,
                { color: textColor },
                isLarge && styles.labelLarge,
                textStyle,
              ]}
              numberOfLines={2}
            >
              {label}
            </Text>
          )}
          {hasOrnaments && !isCompact && (
            <Text style={[styles.ornament, { color: textColor }]}> ◈</Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

export default memo(GameButton);

const styles = StyleSheet.create({
  button: {
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.beveled,
    alignItems: "center",
    justifyContent: "center",
  },
  contentRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    textAlign: "center",
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  labelLarge: {
    fontSize: 16,
    letterSpacing: 1.8,
  },
  ornament: {
    fontSize: 12,
    opacity: 0.8,
  },
  iconSlot: {
    marginHorizontal: 6,
  },
  disabled: {
    opacity: 0.42,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});
