import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { assignments } = useGame();
  const playerId = route.params?.playerId;
  const assignment = assignments?.find((item) => item.playerId === playerId);
  const role = assignment ? getRoleById(assignment.roleId) : null;

  if (!assignment || !role) {
    return (
      <ScreenContainer>
        <PrimaryButton label={t("back")} onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text style={[styles.eyebrow, type.caption, { color: colors.accent }]}>
          {t("rosterTitle")}
        </Text>
        <Text
          style={[styles.playerName, type.title, { color: colors.textPrimary }]}
        >
          {assignment.playerName}
        </Text>
        <View
          style={[
            styles.roleMark,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text style={styles.roleIcon}>{role.icon}</Text>
        </View>
        <Text
          style={[styles.roleName, type.display, { color: colors.primary }]}
        >
          {localize(role.names)}
        </Text>
        <Text
          style={[
            styles.description,
            type.body,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {localize(role.detailedDescriptions)}
        </Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label={t("done")} onPress={() => navigation.goBack()} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  eyebrow: { letterSpacing: 1.5, textTransform: "uppercase" },
  playerName: { textAlign: "center" },
  roleMark: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.md,
    ...elevation.low,
  },
  roleIcon: { fontSize: 56 },
  roleName: { fontSize: 30, textAlign: "center" },
  description: {
    width: "100%",
    maxWidth: 520,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.lg,
    ...elevation.low,
  },
  footer: { paddingBottom: spacing.lg },
});
