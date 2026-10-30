import React, { memo } from "react";
import { View, StyleSheet, Text } from "react-native";
import { useTheme, gothicBorders, gothicElevation, getTypography } from "../theme";
import { useI18n } from "../i18n";

function GothicCard({
  children,
  style,
  variant = "iron", // "iron" | "dark" | "gold" | "crimson" | "parchment"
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
  let topHighlight = "rgba(212, 175, 55, 0.08)";
  let shadowStyle = elevated ? gothicElevation.low : gothicElevation.none;

  if (variant === "gold") {
    bg = "#151B2C";
    borderColor = "#D4AF37";
    cornerColor = "#FDE68A";
    topHighlight = "rgba(212, 175, 55, 0.24)";
    shadowStyle = elevated ? gothicElevation.goldGlow : gothicElevation.none;
  } else if (variant === "crimson") {
    bg = "#1B1218";
    borderColor = "#9E2A2B";
    cornerColor = "#E04F4B";
    topHighlight = "rgba(224, 79, 75, 0.22)";
    shadowStyle = elevated ? gothicElevation.crimsonGlow : gothicElevation.none;
  } else if (variant === "parchment") {
    bg = "#EADBC0";
    borderColor = "#967341";
    cornerColor = "#694D25";
    topHighlight = "rgba(255, 250, 240, 0.45)";
    shadowStyle = elevated ? gothicElevation.medium : gothicElevation.none;
  } else if (variant === "dark") {
    bg = "#0C111F";
    borderColor = "#2A324B";
    cornerColor = "#967341";
    topHighlight = "rgba(150, 115, 65, 0.14)";
    shadowStyle = elevated ? gothicElevation.ironDepth : gothicElevation.none;
  } else {
    // "iron" (default)
    bg = colors.surface;
    borderColor = colors.border;
    cornerColor = colors.borderStrong;
    topHighlight = "rgba(150, 115, 65, 0.12)";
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
      <View
        pointerEvents="none"
        style={[styles.topBevel, { backgroundColor: topHighlight }]}
      />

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
                {
                  color:
                    variant === "gold"
                      ? colors.primary
                      : variant === "crimson"
                      ? "#F08C89"
                      : colors.textSecondary,
                },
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
                {
                  color:
                    variant === "parchment" ? "#1E160A" : colors.textPrimary,
                },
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
  topBevel: {
    position: "absolute",
    top: 0,
    left: 6,
    right: 6,
    height: 1,
  },
  cornerTL: {
    position: "absolute",
    top: 3,
    left: 3,
    width: 8,
    height: 8,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerTR: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 8,
    height: 8,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
  },
  cornerBL: {
    position: "absolute",
    bottom: 3,
    left: 3,
    width: 8,
    height: 8,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerBR: {
    position: "absolute",
    bottom: 3,
    right: 3,
    width: 8,
    height: 8,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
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
    opacity: 0.55,
  },
});

export default memo(GothicCard);
