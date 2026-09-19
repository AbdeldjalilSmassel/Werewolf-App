import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../theme";

// A lightweight, code-drawn scene that gives every screen the same nocturnal
// identity while keeping the active palette fully in control of the colors.
export default function MoonlitBackdrop() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={styles.scene}>
      <View
        style={[
          styles.moonGlow,
          { backgroundColor: colors.primaryContainer, borderColor: colors.border },
        ]}
      />
      <View style={[styles.moon, { backgroundColor: colors.moon }]} />
      <Text style={[styles.stars, { color: colors.textPrimary }]}>✦ · ✧ · ✦</Text>
      <Text style={[styles.starsSmall, { color: colors.textSecondary }]}>· ✦ · ✧</Text>
      <View
        style={[styles.hillBack, { backgroundColor: colors.surfaceVariant }]}
      />
      <View style={[styles.hillFront, { backgroundColor: colors.surface }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { ...StyleSheet.absoluteFillObject, overflow: "hidden" },
  moonGlow: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    top: -78,
    right: -54,
    opacity: 0.34,
    borderWidth: 1,
  },
  moon: {
    position: "absolute",
    width: 68,
    height: 68,
    borderRadius: 34,
    top: -10,
    right: 15,
    opacity: 0.14,
  },
  stars: { position: "absolute", top: 38, left: 20, fontSize: 13, opacity: 0.18 },
  starsSmall: { position: "absolute", top: 105, right: 26, fontSize: 10, opacity: 0.15 },
  hillBack: {
    position: "absolute",
    width: "140%",
    height: 130,
    borderRadius: 100,
    bottom: -94,
    left: "-20%",
    opacity: 0.3,
  },
  hillFront: {
    position: "absolute",
    width: "130%",
    height: 104,
    borderRadius: 90,
    bottom: -78,
    right: "-15%",
    opacity: 0.62,
  },
});
