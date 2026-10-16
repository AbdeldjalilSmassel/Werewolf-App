import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { gothicBorders, gothicElevation, getTypography } from "../theme";
import { useI18n } from "../i18n";

export default function ParchmentBanner({
  title,
  subtitle,
  children,
  style,
  accent = "gold", // "gold" | "crimson"
}) {
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);

  const borderColor = accent === "crimson" ? "#9E2A2B" : "#D4AF37";
  const titleColor = accent === "crimson" ? "#5A1215" : "#2B210D";

  return (
    <View style={[styles.banner, { borderColor }, gothicElevation.low, style]}>
      {/* Heraldic top ribbon indicator */}
      <View style={[styles.ribbonBar, { backgroundColor: borderColor }]} />

      <View style={styles.inner}>
        {title && (
          <Text
            style={[
              styles.title,
              type.section,
              { color: titleColor, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            ◈ {title} ◈
          </Text>
        )}
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              type.helper,
              { color: "#4A3B2C", textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {subtitle}
          </Text>
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#FAF2E1",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    overflow: "hidden",
    marginVertical: 6,
  },
  ribbonBar: {
    height: 3,
    width: "100%",
  },
  inner: {
    padding: 12,
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    lineHeight: 19,
  },
});
