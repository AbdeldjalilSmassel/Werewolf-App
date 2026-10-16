import React from "react";
import { View, StyleSheet, Text } from "react-native";
import { useTheme, gothicBorders, gothicElevation, getTypography } from "../theme";
import { useI18n } from "../i18n";

export default function GothicCard({
  children,
  style,
  variant = "iron", // "iron" | "gold" | "crimson" | "parchment"
  headerTitle,
  headerKicker,
  elevated = true,
  hasCorners = true,
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);

  let bg = colors.surface;
  let borderColor = colors.border;
  let cornerColor = colors.borderStrong;
  let shadowStyle = elevated ? gothicElevation.low : gothicElevation.none;

  if (variant === "gold") {
    bg = colors.surfaceElevated;
    borderColor = "#D4AF37";
    cornerColor = "#FDE68A";
    shadowStyle = elevated ? gothicElevation.goldGlow : gothicElevation.none;
  } else if (variant === "crimson") {
    bg = colors.surfaceElevated;
    borderColor = colors.danger;
    cornerColor = "#E63946";
    shadowStyle = elevated ? gothicElevation.crimsonGlow : gothicElevation.none;
  } else if (variant === "parchment") {
    bg = "#FAF2E1";
    borderColor = "#D4AF37";
    cornerColor = "#8C6D1F";
    shadowStyle = elevated ? gothicElevation.medium : gothicElevation.none;
  } else {
    // "iron" (default)
    bg = colors.surface;
    borderColor = colors.border;
    cornerColor = colors.borderStrong;
    shadowStyle = elevated ? gothicElevation.low : gothicElevation.none;
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: bg,
          borderColor,
        },
        shadowStyle,
        style,
      ]}
    >
      {/* Decorative corner accents */}
      {hasCorners && (
        <>
          <View style={[styles.cornerTL, { borderColor: cornerColor }]} />
          <View style={[styles.cornerTR, { borderColor: cornerColor }]} />
          <View style={[styles.cornerBL, { borderColor: cornerColor }]} />
          <View style={[styles.cornerBR, { borderColor: cornerColor }]} />
        </>
      )}

      {/* Optional Card Header */}
      {(headerTitle || headerKicker) && (
        <View style={styles.header}>
          {headerKicker && (
            <Text
              style={[
                styles.headerKicker,
                type.caption,
                { color: variant === "gold" ? colors.primary : colors.textSecondary },
              ]}
            >
              {headerKicker}
            </Text>
          )}
          {headerTitle && (
            <Text
              style={[
                styles.headerTitle,
                type.section,
                { color: variant === "parchment" ? "#151003" : colors.textPrimary },
              ]}
            >
              {headerTitle}
            </Text>
          )}
          <View style={[styles.divider, { backgroundColor: borderColor }]} />
        </View>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.card,
    padding: 16,
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 3,
    left: 3,
    width: 8,
    height: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 8,
    height: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    position: "absolute",
    bottom: 3,
    left: 3,
    width: 8,
    height: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    position: "absolute",
    bottom: 3,
    right: 3,
    width: 8,
    height: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  header: {
    marginBottom: 12,
    alignItems: "center",
  },
  headerKicker: {
    letterSpacing: 2,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  headerTitle: {
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
  },
  divider: {
    width: "60%",
    height: 1,
    marginTop: 8,
    opacity: 0.5,
  },
});
