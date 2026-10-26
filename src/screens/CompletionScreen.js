import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import AbilityCounter from "../components/AbilityCounter";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import NarratorTimer from "../components/NarratorTimer";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleCard from "../components/RoleCard";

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
    const isWerewolf =
      role?.category === "werewolf" || role?.category === "werewolves";
    const limitedAbilities =
      role?.abilities?.filter((ability) => ability.limited) || [];

    const openPlayerReveal = () =>
      navigation.navigate("NarratorRoleReveal", {
        playerId: assignment.playerId,
      });

    return (
      <Pressable
        key={assignment.playerId}
        onPress={openPlayerReveal}
        style={({ pressed }) => [
          styles.playerCard,
          {
            backgroundColor: assignment.alive
              ? colors.surface
              : colors.surfaceVariant,
            borderColor: assignment.alive
              ? isWerewolf
                ? "rgba(230, 57, 70, 0.45)"
                : colors.borderStrong
              : colors.border,
          },
          pressed && styles.playerRowPressed,
          !assignment.alive && styles.deadPlayerRow,
        ]}
      >
        <View
          style={[
            styles.playerTopSection,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {/* Full recognizable portrait RoleCard for each player */}
          <RoleCard
            role={role}
            size="roster"
            selected={assignment.alive}
            disabled={!assignment.alive}
            onPress={openPlayerReveal}
          />

          <View style={styles.playerInfoColumn}>
            <View
              style={[
                styles.nameStatusRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.playerName,
                  type.card,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
                numberOfLines={1}
              >
                {assignment.playerName}
              </Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: assignment.alive
                      ? "rgba(46, 125, 50, 0.2)"
                      : "rgba(158, 42, 43, 0.22)",
                    borderColor: assignment.alive
                      ? colors.success
                      : colors.danger,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    type.caption,
                    {
                      color: assignment.alive ? colors.success : colors.danger,
                    },
                  ]}
                >
                  {assignment.alive
                    ? t("statusAlive").toUpperCase()
                    : t("statusDead").toUpperCase()}
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.assignedRole,
                type.card,
                {
                  color: isWerewolf ? colors.danger : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {role ? localize(role.names).toUpperCase() : ""}
            </Text>

            {role?.descriptions && (
              <Text
                style={[
                  styles.roleBrief,
                  type.caption,
                  {
                    color: colors.textSecondary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
                numberOfLines={2}
              >
                {localize(role.descriptions)}
              </Text>
            )}

            <View
              style={[
                styles.playerActions,
                { alignItems: isRTL ? "flex-end" : "flex-start" },
              ]}
              onStartShouldSetResponder={() => true}
            >
              <GameButton
                label={assignment.alive ? t("markDead") : t("markAlive")}
                onPress={() =>
                  setPlayerAlive(assignment.playerId, !assignment.alive)
                }
                variant={assignment.alive ? "crimson" : "gold"}
                size="compact"
                style={styles.actionButton}
              />
            </View>
          </View>
        </View>

        {limitedAbilities.length > 0 && (
          <View
            style={[styles.abilities, { borderTopColor: colors.border }]}
            onStartShouldSetResponder={() => true}
          >
            <Text
              style={[
                styles.abilityTitle,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ {t("abilities").toUpperCase()} ◈
            </Text>
            {limitedAbilities.map((ability) => {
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
    <ScreenContainer style={styles.container} phase="twilight">
      <ScrollView
        style={styles.roster}
        contentContainerStyle={styles.rosterContent}
        showsVerticalScrollIndicator={false}
      >
        <GothicCard variant="dark" elevated style={styles.headerCard}>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ VILLAGE ARCHIVES & GRIMOIRE ◈
          </Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {t("rosterTitle").toUpperCase()}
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
          <GameButton
            label={`🌙  ${t("beginNightOne")}`}
            onPress={() => {
              initGameplay();
              engineStartNight();
              navigation.navigate("Gameplay");
            }}
            variant="gold"
            size="large"
            hasOrnaments
            style={{
              width: "100%",
              marginTop: spacing.md,
              marginBottom: spacing.xs,
            }}
          />
          <NarratorTimer />
        </GothicCard>

        <NightOrderTimeline assignments={assignments} />

        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          ◈ {t("alivePlayers").toUpperCase()} ({aliveAssignments.length}) ◈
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

        {deadAssignments.length > 0 && (
          <>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.danger, marginTop: spacing.md },
              ]}
            >
              ◈ {t("deadPlayers").toUpperCase()} ({deadAssignments.length}) ◈
            </Text>
            {deadAssignments.map((assignment) =>
              renderAssignment(assignment, assignments.indexOf(assignment)),
            )}
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: "transparent" }]}>
        <GameButton
          label={`🔐  ${t("secretWord")}`}
          onPress={() => navigation.navigate("SecretWord")}
          variant="iron"
          size="regular"
        />
        <GameButton
          label={t("returnToMainMenu")}
          onPress={() => setMainMenuVisible(true)}
          variant="iron"
          size="regular"
        />
        <GameButton
          label={t("startNewDistribution")}
          onPress={() => setNewDistributionVisible(true)}
          variant="gold"
          size="regular"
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
  container: { paddingVertical: spacing.sm },
  headerCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: {
    ...typography.screen,
    fontWeight: "900",
    letterSpacing: 1.5,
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
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  emptySection: { ...typography.helper, paddingVertical: spacing.sm },
  playerCard: {
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    padding: spacing.md,
    gap: spacing.sm,
    ...gothicElevation.low,
  },
  playerRowPressed: { opacity: 0.88 },
  deadPlayerRow: { opacity: 0.75 },
  playerTopSection: {
    alignItems: "center",
    gap: spacing.md,
  },
  playerInfoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 6,
    justifyContent: "space-between",
  },
  nameStatusRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  playerName: {
    flex: 1,
    minWidth: 0,
    fontWeight: "800",
    fontSize: 18,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  assignedRole: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 14,
  },
  roleBrief: {
    lineHeight: 16,
    fontSize: 12,
  },
  playerActions: {
    marginTop: 4,
  },
  actionButton: { minWidth: 120 },
  abilities: {
    width: "100%",
    borderTopWidth: 1,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  abilityTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  footer: {
    flexShrink: 0,
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
});
