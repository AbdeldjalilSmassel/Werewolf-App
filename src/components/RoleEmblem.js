import React from "react";
import { View, StyleSheet } from "react-native";
import { useTheme, gothicBorders, gothicElevation } from "../theme";
import RoleIcon from "./RoleIcon";

export default function RoleEmblem({ role, icon, size = 120 }) {
  const { colors } = useTheme();
  const radius = size / 2;

  const isWolf = role?.category === "werewolf";
  const ringColor = isWolf ? colors.danger : colors.primary;
  const glowStyle = isWolf ? gothicElevation.crimsonGlow : gothicElevation.goldGlow;
  const auraBg = isWolf ? "rgba(158, 42, 43, 0.18)" : "rgba(212, 175, 55, 0.16)";

  return (
    <View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: auraBg,
          borderColor: ringColor,
        },
        glowStyle,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            width: size - 14,
            height: size - 14,
            borderRadius: (size - 14) / 2,
            backgroundColor: colors.surfaceElevated,
            borderColor: ringColor,
          },
        ]}
      >
        <RoleIcon
          role={role}
          icon={icon}
          size={size - 24}
          isCircular={true}
          style={[styles.icon, { fontSize: Math.round(size * 0.45) }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: gothicBorders.ornate,
  },
  inner: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: gothicBorders.hairline,
  },
  icon: {
    textAlign: "center",
  },
});
