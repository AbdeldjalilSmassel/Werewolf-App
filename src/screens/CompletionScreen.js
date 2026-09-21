import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  radii,
  spacing,
  typography,
  getTypography,
  elevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import AbilityCounter from "../components/AbilityCounter";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import ConfirmDialog from "../components/ConfirmDialog";
import NarratorTimer from "../components/NarratorTimer";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleIcon from "../components/RoleIcon";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

export default function CompletionScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const [infoRole, setInfoRole] = useState(null);
  const {
    totalPlayers,
    assignments,
    abilityState,
    adjustAbilityRemaining,
    setPlayerAlive,
    resetSetup,
    resetGame,
  } = useGame();

  const confirmMainMenu = () => {
    setMainMenuVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  const confirmNewDistribution = () => {
    setNewDistributionVisible(false);
    resetGame();
    navigation.reset({ index: 0, routes: [{ name: "GameSetup" }] });
  };

  const renderAssignmentGrid = (list) => {
    return Array.from({ length: Math.ceil(list.length / 2) }, (_, rowIndex) => {
      const firstAssignment = list[rowIndex * 2];
      const secondAssignment = list[rowIndex * 2 + 1];

      const firstRole = getRoleById(firstAssignment.roleId);
      const firstIndex = assignments.indexOf(firstAssignment);

      const secondRole = secondAssignment
        ? getRoleById(secondAssignment.roleId)
        : null;
      const secondIndex = secondAssignment
        ? assignments.indexOf(secondAssignment)
        : -1;

      return (
        <View
          key={firstAssignment.playerId}
          style={[
            styles.gridRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <RoleCard
            role={firstRole}
            variant="roster"
            playerName={firstAssignment.playerName}
            isAlive={firstAssignment.alive}
            onToggleAlive={() =>
              setPlayerAlive(firstAssignment.playerId, !firstAssignment.alive)
            }
            onInfoPress={setInfoRole}
            onPress={() =>
              navigation.navigate("NarratorRoleReveal", {
                playerId: firstAssignment.playerId,
              })
            }
            abilities={firstRole?.abilities?.filter((a) => a.limited) || []}
            abilityState={abilityState?.[firstIndex] || {}}
            onAbilityChange={(abilityId, value) => {
              const current = abilityState?.[firstIndex]?.[abilityId] || 0;
              adjustAbilityRemaining(firstIndex, abilityId, value - current);
            }}
          />
          {secondAssignment && secondRole ? (
            <RoleCard
              role={secondRole}
              variant="roster"
              playerName={secondAssignment.playerName}
              isAlive={secondAssignment.alive}
              onToggleAlive={() =>
                setPlayerAlive(
                  secondAssignment.playerId,
                  !secondAssignment.alive,
                )
              }
              onInfoPress={setInfoRole}
              onPress={() =>
                navigation.navigate("NarratorRoleReveal", {
                  playerId: secondAssignment.playerId,
                })
              }
              abilities={secondRole?.abilities?.filter((a) => a.limited) || []}
              abilityState={abilityState?.[secondIndex] || {}}
              onAbilityChange={(abilityId, value) => {
                const current = abilityState?.[secondIndex]?.[abilityId] || 0;
                adjustAbilityRemaining(secondIndex, abilityId, value - current);
              }}
            />
          ) : (
            <View style={styles.gridPlaceholder} />
          )}
        </View>
      );
    });
  };

  const aliveAssignments = assignments.filter((assignment) => assignment.alive);
  const deadAssignments = assignments.filter((assignment) => !assignment.alive);

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView
        style={styles.roster}
        contentContainerStyle={styles.rosterContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.center}>
          <Text style={styles.icon}>🌙</Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {t("rosterTitle")}
          </Text>
          <Text
            style={[styles.body, type.helper, { color: colors.textSecondary }]}
          >
            {t("allPlayersReceived", { count: totalPlayers })}
          </Text>
          <Text
            style={[styles.body, type.helper, { color: colors.textSecondary }]}
          >
            {t("gameReadyToBegin")}
          </Text>
          <NarratorTimer />
        </View>

        <NightOrderTimeline assignments={assignments} />

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t("alivePlayers")}
        </Text>
        {aliveAssignments.length > 0 ? (
          renderAssignmentGrid(aliveAssignments)
        ) : (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            {t("noLivingPlayers")}
          </Text>
        )}

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t("deadPlayers")}
        </Text>
        {deadAssignments.length > 0 ? (
          renderAssignmentGrid(deadAssignments)
        ) : (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            {t("noDeadPlayers")}
          </Text>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <PrimaryButton
          label={`🔐  ${t("secretWord")}`}
          onPress={() => navigation.navigate("SecretWord")}
          variant="outline"
        />
        <PrimaryButton
          label={t("returnToMainMenu")}
          onPress={() => setMainMenuVisible(true)}
        />
        <PrimaryButton
          label={t("startNewDistribution")}
          onPress={() => setNewDistributionVisible(true)}
          variant="outline"
        />
      </View>

      <ConfirmDialog
        visible={newDistributionVisible}
        title={t("newDistributionConfirmTitle")}
        body={t("newDistributionConfirmBody")}
        confirmLabel={t("startNewDistribution")}
        cancelLabel={t("cancel")}
        onConfirm={confirmNewDistribution}
        onCancel={() => setNewDistributionVisible(false)}
      />

      <ConfirmDialog
        visible={mainMenuVisible}
        title={t("mainMenuConfirmTitle")}
        body={t("mainMenuConfirmBody")}
        confirmLabel={t("returnToMainMenu")}
        cancelLabel={t("cancel")}
        onConfirm={confirmMainMenu}
        onCancel={() => setMainMenuVisible(false)}
      />

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: spacing.md },
  center: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.xs },
  icon: { fontSize: 34, marginBottom: spacing.sm },
  title: {
    ...typography.screen,
    marginBottom: 0,
    textAlign: "center",
  },
  body: {
    ...typography.helper,
    marginBottom: 0,
    textAlign: "center",
  },
  roster: { flex: 1, minHeight: 0 },
  rosterContent: { gap: spacing.sm, paddingBottom: spacing.lg },
  gridRow: {
    gap: spacing.sm,
  },
  gridPlaceholder: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    ...typography.section,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  emptySection: { ...typography.helper, paddingVertical: spacing.sm },
  playerRow: {
    minHeight: 58,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
    ...elevation.low,
  },
  playerRowPressed: { opacity: 0.8 },
  deadPlayerRow: { opacity: 0.78 },
  avatar: { fontSize: 22 },
  playerName: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    ...typography.card,
  },
  roleIcon: { fontSize: 22 },
  assignedRole: {
    flexShrink: 1,
    minWidth: 0,
    ...typography.helper,
    fontWeight: "600",
    textAlign: "right",
  },
  abilities: {
    width: "100%",
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  playerActions: {
    width: "100%",
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: "transparent",
  },
  status: { ...typography.helper, fontWeight: "800" },
  actionButton: { minHeight: 44, paddingVertical: spacing.sm },
  abilityTitle: { fontSize: 13, lineHeight: 18, fontWeight: "800" },
  footer: {
    flexShrink: 0,
    gap: spacing.sm,
    borderTopWidth: 1,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
});
