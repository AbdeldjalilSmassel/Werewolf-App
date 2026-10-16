import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, radii, spacing, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import RoleEmblem from "../components/RoleEmblem";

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
      <ScreenContainer phase="night">
        <GameButton label={t("back")} onPress={() => navigation.goBack()} variant="iron" />
      </ScreenContainer>
    );
  }

  const isWerewolf = role.faction === "werewolves";

  return (
    <ScreenContainer phase={isWerewolf ? "night" : "twilight"}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, type.caption, { color: colors.textSecondary }]}>
          ◈ {t("rosterTitle").toUpperCase()} ◈
        </Text>
        <Text
          style={[styles.playerName, type.display, { color: colors.textPrimary }]}
        >
          {assignment.playerName}
        </Text>
        <RoleEmblem role={role} icon={role.icon} size={150} />
        <Text
          style={[
            styles.roleName,
            type.display,
            { color: isWerewolf ? colors.danger : colors.primary },
          ]}
        >
          {localize(role.names).toUpperCase()}
        </Text>
        <GothicCard
          variant={isWerewolf ? "crimson" : "gold"}
          elevated
          style={styles.descriptionCard}
        >
          <Text
            style={[
              styles.description,
              type.body,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {localize(role.detailedDescriptions)}
          </Text>
        </GothicCard>
      </ScrollView>
      <View style={styles.footer}>
        <GameButton
          label={t("done")}
          onPress={() => navigation.goBack()}
          variant="gold"
          size="large"
          hasOrnaments
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
  },
  eyebrow: { letterSpacing: 2, fontWeight: "700" },
  playerName: { textAlign: "center", fontWeight: "900", letterSpacing: 1 },
  roleName: { fontSize: 28, lineHeight: 34, textAlign: "center", fontWeight: "900", letterSpacing: 1.2 },
  descriptionCard: {
    width: "100%",
    maxWidth: 520,
    marginTop: spacing.xs,
    padding: spacing.lg,
  },
  description: {
    lineHeight: 22,
  },
  footer: { paddingBottom: spacing.lg },
});
