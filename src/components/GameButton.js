import React, { memo } from "react";
import { Pressable, Text, StyleSheet, ActivityIndicator, View } from "react-native";
import { useTheme, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import GothicIcon from "./GothicIcon";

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

  let bg = colors.primary;
  let border = "#FDE68A";
  let innerHighlight = "rgba(255, 248, 220, 0.35)";
  let textColor = colors.onPrimary;
  let shadowStyle = gothicElevation.goldGlow;

  if (variant === "crimson" || variant === "danger") {
    bg = "#8B1E1E";
    border = "#E04F4B";
    innerHighlight = "rgba(255, 180, 180, 0.22)";
    textColor = "#F2E8D5";
    shadowStyle = gothicElevation.crimsonGlow;
  } else if (variant === "iron" || variant === "outline") {
    bg = colors.surfaceElevated;
    border = colors.borderStrong;
    innerHighlight = "rgba(212, 175, 55, 0.14)";
    textColor = colors.textPrimary;
    shadowStyle = gothicElevation.ironDepth;
  } else if (variant === "parchment") {
    bg = "#EADBC0";
    border = "#967341";
    innerHighlight = "rgba(255, 255, 255, 0.4)";
    textColor = "#1C140A";
    shadowStyle = gothicElevation.medium;
  } else {
    // "gold" or "primary"
    bg = colors.primary;
    border = "#FDE68A";
    innerHighlight = "rgba(255, 250, 224, 0.38)";
    textColor = colors.onPrimary;
    shadowStyle = gothicElevation.goldGlow;
  }

  const isCompact = size === "compact";
  const isLarge = size === "large";

  const renderedIcon =
    typeof icon === "string" ? (
      <GothicIcon
        name={icon}
        size={isCompact ? 15 : isLarge ? 20 : 17}
        color={textColor}
      />
    ) : (
      icon
    );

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
          paddingVertical: isCompact ? 8 : isLarge ? 15 : 12,
          paddingHorizontal: isCompact ? 14 : isLarge ? 24 : 18,
          minHeight: isCompact ? 40 : isLarge ? 58 : 50,
        },
        !disabled && !loading && shadowStyle,
        disabled && styles.disabled,
        pressed && !disabled && !loading && styles.pressed,
        style,
      ]}
    >
      {/* Subtle chiseled top bevel highlight */}
      <View
        pointerEvents="none"
        style={[styles.topHighlight, { backgroundColor: innerHighlight }]}
      />

      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View
          pointerEvents="none"
          style={[
            styles.contentRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {hasOrnaments && !isCompact && (
            <View
              style={[
                styles.diamondOrnament,
                { backgroundColor: textColor, marginRight: 10 },
              ]}
            />
          )}
          {renderedIcon && <View style={styles.iconSlot}>{renderedIcon}</View>}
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
            <View
              style={[
                styles.diamondOrnament,
                { backgroundColor: textColor, marginLeft: 10 },
              ]}
            />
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
    position: "relative",
    overflow: "hidden",
  },
  topHighlight: {
    position: "absolute",
    top: 0,
    left: 2,
    right: 2,
    height: 1.5,
  },
  contentRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    textAlign: "center",
    letterSpacing: 1.3,
    fontWeight: "900",
  },
  labelLarge: {
    fontSize: 16,
    letterSpacing: 1.8,
  },
  diamondOrnament: {
    width: 5,
    height: 5,
    transform: [{ rotate: "45deg" }],
    opacity: 0.78,
  },
  iconSlot: {
    marginHorizontal: 7,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
});
