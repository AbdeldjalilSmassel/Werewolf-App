import React from "react";
import { View, StyleSheet } from "react-native";
import { useTheme, elevation, radii, spacing } from "../theme";

export default function SurfaceCard({ children, style, elevated = false }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
          borderColor: colors.border,
        },
        elevated && elevation.low,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
});
