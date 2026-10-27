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

  const borderColor = accent === "crimson" ? "#8B1E1E" : "#967341";
  const ribbonColor = accent === "crimson" ? "#B92B27" : "#D4AF37";
  const titleColor = accent === "crimson" ? "#5A1215" : "#241908";

  return (
    <View style={[styles.banner, { borderColor }, gothicElevation.low, style]}>
      <View style={[styles.ribbonBar, { backgroundColor: ribbonColor }]} />

      <View style={styles.innerFrame}>
        {title && (
          <View
            style={[
              styles.titleRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[styles.diamond, { backgroundColor: ribbonColor }]}
            />
            <Text
              style={[
                styles.title,
                type.section,
                { color: titleColor, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {title}
            </Text>
          </View>
        )}
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              type.helper,
              { color: "#433422", textAlign: isRTL ? "right" : "left" },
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
    backgroundColor: "#EBDCC2",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    overflow: "hidden",
    marginVertical: 6,
  },
  ribbonBar: {
    height: 3.5,
    width: "100%",
  },
  innerFrame: {
    margin: 4,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(150, 115, 65, 0.35)",
    borderRadius: 5,
  },
  titleRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  diamond: {
    width: 6,
    height: 6,
    transform: [{ rotate: "45deg" }],
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1,
    flexShrink: 1,
  },
  subtitle: {
    lineHeight: 20,
    fontWeight: "600",
  },
});
