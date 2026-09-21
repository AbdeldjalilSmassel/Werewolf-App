import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { assignments } = useGame();
  const playerId = route.params?.playerId;
  const assignment = assignments?.find((item) => item.playerId === playerId);
  const role = assignment ? getRoleById(assignment.roleId) : null;
  const [infoRole, setInfoRole] = useState(null);

  if (!assignment || !role) {
    return (
      <ScreenContainer>
        <PrimaryButton label={t("back")} onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, type.caption, { color: colors.accent }]}>
          {t("rosterTitle")}
        </Text>
        <Text
          style={[styles.playerName, type.title, { color: colors.textPrimary }]}
        >
          {assignment.playerName}
        </Text>
        <RoleCard
          role={role}
          variant="reveal"
          onInfoPress={() => setInfoRole(role)}
        />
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
          {localize(role.detailedDescriptions || role.descriptions)}
        </Text>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label={t("done")} onPress={() => navigation.goBack()} />
      </View>

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  eyebrow: { letterSpacing: 1.5, textTransform: "uppercase" },
  playerName: { textAlign: "center" },
  description: {
    width: "100%",
    maxWidth: 360,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.lg,
    ...elevation.low,
  },
  footer: { paddingBottom: spacing.lg, paddingTop: spacing.sm },
});
