import React from "react";
import { View, StyleSheet } from "react-native";
import { useTheme, elevation } from "../theme";
import RoleIcon from "./RoleIcon";

export default function RoleEmblem({ role, icon, size = 112 }) {
  const { colors } = useTheme();
  const radius = size / 2;
  return (
    <View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors.primaryContainer,
          borderColor: colors.primary,
        },
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            width: size - 16,
            height: size - 16,
            borderRadius: radius,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <RoleIcon
          role={role}
          icon={icon}
          size={size - 16}
          isCircular={true}
          style={[styles.icon, { fontSize: Math.round(size * 0.47) }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    ...elevation.medium,
  },
  inner: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  icon: { textAlign: "center" },
});
