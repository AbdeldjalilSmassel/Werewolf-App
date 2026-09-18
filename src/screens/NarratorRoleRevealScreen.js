import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, radii, spacing } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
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
        <Text style={[styles.playerName, { color: colors.textPrimary }]}>
          {assignment.playerName}
        </Text>
        <Text style={styles.roleIcon}>{role.icon}</Text>
        <Text style={[styles.roleName, { color: colors.primary }]}>
          {localize(role.names)}
        </Text>
        <Text
          style={[
            styles.description,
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
  playerName: { fontSize: 28, fontWeight: "800", textAlign: "center" },
  roleIcon: { fontSize: 56 },
  roleName: { fontSize: 24, fontWeight: "800", textAlign: "center" },
  description: {
    width: "100%",
    maxWidth: 520,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.lg,
    fontSize: 16,
    lineHeight: 24,
  },
  footer: { paddingBottom: spacing.lg },
});
