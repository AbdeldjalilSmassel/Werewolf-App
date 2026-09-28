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

export default function CompletionScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const {
    totalPlayers,
    assignments,
    abilityState,
    adjustAbilityRemaining,
    setPlayerAlive,
    resetSetup,
    resetGame,
    initGameplay,
    engineStartNight,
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

  const renderAssignment = (assignment, index) => {
    const role = getRoleById(assignment.roleId);
    return (
      <Pressable
        key={assignment.playerId}
        onPress={() =>
          navigation.navigate("NarratorRoleReveal", {
            playerId: assignment.playerId,
          })
        }
        style={({ pressed }) => [
          styles.playerRow,
          {
            backgroundColor: assignment.alive
              ? colors.surface
              : colors.surfaceVariant,
            borderColor: colors.border,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
          pressed && styles.playerRowPressed,
          !assignment.alive && styles.deadPlayerRow,
        ]}
      >
        <Text style={styles.avatar}>👤</Text>
        <Text
          style={[
            styles.playerName,
            type.card,
            {
              color: colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {assignment.playerName}
        </Text>
        <RoleIcon role={role} size={30} style={styles.roleIcon} />
        <Text
          style={[
            styles.assignedRole,
            type.helper,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {role ? localize(role.names) : ""}
        </Text>
        <View
          style={styles.playerActions}
          onStartShouldSetResponder={() => true}
        >
          <Text
            style={[
              styles.status,
              type.helper,
              { color: assignment.alive ? colors.success : colors.danger },
            ]}
          >
            {assignment.alive ? t("statusAlive") : t("statusDead")}
          </Text>
          <PrimaryButton
            label={assignment.alive ? t("markDead") : t("markAlive")}
            onPress={() =>
              setPlayerAlive(assignment.playerId, !assignment.alive)
            }
            variant={assignment.alive ? "danger" : "primary"}
            style={styles.actionButton}
          />
        </View>
        {role?.abilities?.some((ability) => ability.limited) && (
          <View style={[styles.abilities, { borderTopColor: colors.border }]}>
            <Text style={[styles.abilityTitle, { color: colors.textPrimary }]}>
              {t("abilities")}
            </Text>
            {role.abilities
              .filter((ability) => ability.limited)
              .map((ability) => {
                const current = abilityState?.[index]?.[ability.id] || 0;
                return (
                  <AbilityCounter
                    key={ability.id}
                    ability={ability}
                    value={current}
                    onChange={(value) =>
                      adjustAbilityRemaining(index, ability.id, value - current)
                    }
                  />
                );
              })}
          </View>
        )}
      </Pressable>
    );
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
          <PrimaryButton
            label={`🌙  ${t("beginNightOne")}`}
            onPress={() => {
              initGameplay();
              engineStartNight();
              navigation.navigate("Gameplay");
            }}
            style={{ width: "100%", marginTop: spacing.sm, marginBottom: spacing.sm }}
          />
          <NarratorTimer />
        </View>

        <NightOrderTimeline assignments={assignments} />

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t("alivePlayers")}
        </Text>
        {aliveAssignments.length > 0 ? (
          aliveAssignments.map((assignment) =>
            renderAssignment(assignment, assignments.indexOf(assignment)),
          )
        ) : (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            {t("noLivingPlayers")}
          </Text>
        )}

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {t("deadPlayers")}
        </Text>
        {deadAssignments.length > 0 ? (
          deadAssignments.map((assignment) =>
            renderAssignment(assignment, assignments.indexOf(assignment)),
          )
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
