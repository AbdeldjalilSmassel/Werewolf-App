import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, BackHandler } from "react-native";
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
import { isNightInProgress, isNightResolved } from "../game/engine/GameEngine.js";
import {
  REVEAL_DESTINATIONS,
  canAccessNarratorHall,
  getRevealDestination,
} from "../game/revealFlow";
import { getRoleById } from "../data/roles";
import AbilityCounter from "../components/AbilityCounter";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ConfirmDialog from "../components/ConfirmDialog";
import NarratorTimer from "../components/NarratorTimer";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleCard from "../components/RoleCard";

function formatGameTimestamp(timestamp) {
  if (!timestamp) return "";
  try {
    const d = new Date(timestamp);
    return d.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function CompletionScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const {
    totalPlayers,
    assignments,
    currentPlayerIndex,
    narratorHandoffConfirmed,
    abilityState,
    adjustAbilityRemaining,
    setPlayerAlive,
    resetSetup,
    resetGame,
    gameState,
    initGameplay,
    engineStartNight,
    resumeGameSession,
    deleteGameSession,
    getRecentGameSessions,
    ensureSessionId,
  } = useGame();
  const [recentGames, setRecentGames] = useState([]);
  const [gameToDelete, setGameToDelete] = useState(null);

  const canViewNarratorHall = canAccessNarratorHall({
    assignments,
    currentPlayerIndex,
    narratorHandoffConfirmed,
  });

  useEffect(() => {
    if (canViewNarratorHall && typeof ensureSessionId === "function") {
      ensureSessionId();
    }
  }, [canViewNarratorHall, ensureSessionId]);

  useEffect(() => {
    let mounted = true;
    if (typeof getRecentGameSessions === "function") {
      getRecentGameSessions()
        .then((games) => {
          if (mounted) setRecentGames(games || []);
        })
        .catch(() => {});
    }
    // Determine Night state for Narrator Hall primary action
  const nightStarted = Boolean(gameState && gameState.nightNumber > 0);
  const nightInProgress = isNightInProgress(gameState);
  const nightResolved = isNightResolved(gameState);

  let nightButtonLabel = t("beginNightOne") || "Begin Night 1";
  let nightButtonIcon = "moon";
  let handleNightAction = () => {
    if (!gameState) {
      initGameplay();
    }
    engineStartNight();
    navigation.navigate("Gameplay");
  };

  if (gameState?.gameOver) {
    nightButtonLabel = t("viewGameOver") || "View Game Over";
    handleNightAction = () => navigation.navigate("Gameplay");
  } else if (nightInProgress) {
    nightButtonLabel =
      t("resumeNightN", { night: gameState.nightNumber }) ||
      `Resume Night ${gameState.nightNumber}`;
    nightButtonIcon = "play";
    handleNightAction = () => navigation.navigate("Gameplay");
  } else if (nightResolved) {
    nightButtonLabel =
      t("startNightN", { night: gameState.nightNumber + 1 }) ||
      `Start Night ${gameState.nightNumber + 1}`;
    nightButtonIcon = "moon";
    handleNightAction = () => {
      engineStartNight();
      navigation.navigate("Gameplay");
    };
  }

  return () => {
      mounted = false;
    };
  }, [getRecentGameSessions]);

  const handleResumeGame = (game) => {
    if (!game) return;
    resumeGameSession(game);
    if (game.gameState) {
      navigation.navigate("Gameplay");
    } else if (game.narratorHandoffConfirmed) {
      navigation.navigate("Completion");
    } else {
      const isComplete =
        game.assignments &&
        typeof game.currentPlayerIndex === "number" &&
        game.currentPlayerIndex >= game.assignments.length;
      if (isComplete) {
        navigation.navigate("NarratorHandoff");
      } else {
        navigation.navigate("RoleReveal");
      }
    }
  };

  const handleReviewGame = (game) => {
    if (!game) return;
    resumeGameSession(game);
    if (game.gameState) {
      navigation.navigate("Gameplay");
    } else {
      navigation.navigate("Completion");
    }
  };

  const handleConfirmDeleteGame = async () => {
    if (!gameToDelete) return;
    await deleteGameSession(gameToDelete);
    setGameToDelete(null);
    const updated = await getRecentGameSessions();
    setRecentGames(updated || []);
  };

  useEffect(() => {
    const dest = getRevealDestination({
      assignments,
      currentPlayerIndex,
      narratorHandoffConfirmed,
    });
    if (dest !== REVEAL_DESTINATIONS.COMPLETION) {
      navigation.replace(dest);
    }
  }, [assignments, currentPlayerIndex, narratorHandoffConfirmed, navigation]);

  useEffect(() => {
    const onBackPress = () => {
      setMainMenuVisible(true);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, []);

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
                ? "rgba(224, 79, 75, 0.55)"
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
                      ? "rgba(64, 145, 108, 0.22)"
                      : "rgba(185, 43, 39, 0.24)",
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
                      color: assignment.alive ? "#52B788" : "#F08C89",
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
                  color: isWerewolf ? "#F08C89" : "#FDE68A",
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
                icon={assignment.alive ? "skull" : "shield"}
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
                  color: colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("abilities").toUpperCase()}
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

  const aliveAssignments = (assignments || []).filter((assignment) => assignment.alive);
  const deadAssignments = (assignments || []).filter((assignment) => !assignment.alive);

  // Determine Night state for Narrator Hall primary action
  const nightStarted = Boolean(gameState && gameState.nightNumber > 0);
  const nightInProgress = isNightInProgress(gameState);
  const nightResolved = isNightResolved(gameState);

  let nightButtonLabel = t("beginNightOne") || "Begin Night 1";
  let nightButtonIcon = "moon";
  let handleNightAction = () => {
    if (!gameState) {
      initGameplay();
    }
    engineStartNight();
    navigation.navigate("Gameplay");
  };

  if (gameState?.gameOver) {
    nightButtonLabel = t("viewGameOver") || "View Game Over";
    handleNightAction = () => navigation.navigate("Gameplay");
  } else if (nightInProgress) {
    nightButtonLabel =
      t("resumeNightN", { night: gameState.nightNumber }) ||
      `Resume Night ${gameState.nightNumber}`;
    nightButtonIcon = "play";
    handleNightAction = () => navigation.navigate("Gameplay");
  } else if (nightResolved) {
    nightButtonLabel =
      t("startNightN", { night: gameState.nightNumber + 1 }) ||
      `Start Night ${gameState.nightNumber + 1}`;
    nightButtonIcon = "moon";
    handleNightAction = () => {
      engineStartNight();
      navigation.navigate("Gameplay");
    };
  }

  if (!canViewNarratorHall) {
    return <ScreenContainer style={styles.container} phase="night" />;
  }

  return (
    <ScreenContainer style={styles.container} phase="twilight">
      <ScrollView
        style={styles.roster}
        contentContainerStyle={styles.rosterContent}
        showsVerticalScrollIndicator={false}
      >
        <GothicCard variant="gold" elevated style={styles.headerCard}>
          <GothicIcon name="scroll" size={40} medallion variant="gold" />
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.primary, marginTop: 4 },
            ]}
          >
            VILLAGE ARCHIVES & GRIMOIRE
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
            label={gameState ? (t("resumeGame") || "Resume Game") : t("beginNightOne")}
            icon="moon"
            onPress={() => {
              if (!gameState) {
                initGameplay();
                engineStartNight();
              }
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

        <NightOrderTimeline assignments={assignments} gameState={gameState} />

        <View
          style={[
            styles.sectionHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GothicIcon name="shield" size={22} medallion variant="gold" />
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            {t("alivePlayers").toUpperCase()} ({aliveAssignments.length})
          </Text>
          <View style={styles.sectionLine} />
        </View>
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
            <View
              style={[
                styles.sectionHeaderRow,
                {
                  flexDirection: isRTL ? "row-reverse" : "row",
                  marginTop: spacing.md,
                },
              ]}
            >
              <GothicIcon name="skull" size={22} medallion variant="crimson" />
              <Text style={[styles.sectionTitle, { color: "#F08C89" }]}>
                {t("deadPlayers").toUpperCase()} ({deadAssignments.length})
              </Text>
              <View
                style={[
                  styles.sectionLine,
                  { backgroundColor: "rgba(224, 79, 75, 0.35)" },
                ]}
              />
            </View>
            {deadAssignments.map((assignment) =>
              renderAssignment(assignment, assignments.indexOf(assignment)),
            )}
          </>
        )}
        {/* Recent Games / Village Archives Section */}
        <View
          style={[
            styles.sectionHeaderRow,
            {
              flexDirection: isRTL ? "row-reverse" : "row",
              marginTop: spacing.xl,
            },
          ]}
        >
          <GothicIcon name="scroll" size={22} medallion variant="gold" />
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            {t("recentGamesTitle").toUpperCase()}
          </Text>
          <View style={styles.sectionLine} />
        </View>

        <Text
          style={[
            styles.recentSubtitle,
            type.caption,
            { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("recentGamesSubtitle")}
        </Text>

        {recentGames && recentGames.length > 0 ? (
          recentGames.map((game) => {
            const isCompleted = game.status === "completed";
            const summary = game.summary || {};
            const phaseLabel = isCompleted
              ? summary.winner === "village"
                ? `🕊️ ${t("villageWins")}`
                : summary.winner === "werewolf"
                ? `🐺 ${t("werewolvesWin")}`
                : t("statusCompleted")
              : summary.phase === "night-actions" || summary.phase === "night-intro"
              ? t("nightPhaseLabel", { number: summary.nightNumber || 1 })
              : summary.phase === "discussion" || summary.phase === "voting"
              ? t("dayPhaseLabel", { number: summary.dayNumber || 1 })
              : t("setupPhaseLabel");

            return (
              <GothicCard
                key={game.id}
                variant="iron"
                style={styles.recentGameCard}
              >
                <View
                  style={[
                    styles.recentTopRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: isCompleted
                          ? "rgba(64, 145, 108, 0.22)"
                          : "rgba(212, 175, 55, 0.22)",
                        borderColor: isCompleted
                          ? colors.success
                          : colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        type.caption,
                        { color: isCompleted ? "#52B788" : "#FDE68A" },
                      ]}
                    >
                      {isCompleted
                        ? t("statusCompleted").toUpperCase()
                        : t("statusInProgress").toUpperCase()}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.recentTimestamp,
                      type.caption,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {formatGameTimestamp(game.updatedAt || game.createdAt)}
                  </Text>

                  <Pressable
                    onPress={() => setGameToDelete(game.id)}
                    accessibilityRole="button"
                    accessibilityLabel={t("deleteGameSession")}
                    style={styles.deleteIconButton}
                    hitSlop={8}
                  >
                    <GothicIcon name="skull" size={14} color="#F08C89" />
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.recentBodyRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View style={styles.recentInfoColumn}>
                    <Text
                      style={[
                        styles.recentMetaText,
                        type.card,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {summary.playerCount || 8} {t("players")} • {summary.gameMode === "narrator" ? t("modeNarrator") : t("modePassAndPlay")}
                    </Text>
                    <Text
                      style={[
                        styles.recentPhaseText,
                        type.caption,
                        {
                          color: isCompleted ? "#52B788" : "#D4AF37",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {phaseLabel}
                    </Text>
                  </View>

                  <GameButton
                    label={isCompleted ? t("reviewGame") : t("resumeGame")}
                    icon={isCompleted ? "scroll" : "play"}
                    onPress={() =>
                      isCompleted
                        ? handleReviewGame(game)
                        : handleResumeGame(game)
                    }
                    variant={isCompleted ? "iron" : "gold"}
                    size="compact"
                    style={styles.recentActionButton}
                  />
                </View>
              </GothicCard>
            );
          })
        ) : (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            {t("noRecentGames")}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: "transparent" }]}>
        <GameButton
          label={t("secretWord")}
          icon="lock"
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
          hasOrnaments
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

      <ConfirmDialog
        visible={Boolean(gameToDelete)}
        title={t("deleteGameConfirmTitle")}
        body={t("deleteGameConfirmBody")}
        confirmLabel={t("deleteGameSession")}
        cancelLabel={t("cancel")}
        onConfirm={handleConfirmDeleteGame}
        onCancel={() => setGameToDelete(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: spacing.sm },
  recentSubtitle: {
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
    lineHeight: 18,
  },
  recentGameCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  recentTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  recentTimestamp: {
    flex: 1,
    textAlign: "center",
    fontSize: 11.5,
  },
  deleteIconButton: {
    padding: 4,
    borderRadius: 4,
  },
  recentBodyRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  recentInfoColumn: {
    flex: 1,
    gap: 2,
  },
  recentMetaText: {
    fontSize: 14,
    fontWeight: "800",
  },
  recentPhaseText: {
    fontSize: 12,
    fontWeight: "700",
  },
  recentActionButton: {
    minWidth: 110,
  },
  nightResultsBox: {
    width: "100%",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  nightResultsHeader: {
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: 4,
  },
  nightResultsTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  deathsList: {
    gap: 4,
    marginTop: 2,
  },
  deathItemText: {
    fontSize: 14,
    lineHeight: 20,
  },
  headerCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "800",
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
  sectionHeaderRow: {
    alignItems: "center",
    gap: 10,
    marginTop: spacing.xs,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  sectionLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: "rgba(150, 115, 65, 0.35)",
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
  deadPlayerRow: { opacity: 0.72 },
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
    borderRadius: 8,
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
  actionButton: { minWidth: 124 },
  abilities: {
    width: "100%",
    borderTopWidth: 1,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  abilityTitle: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "900",
    letterSpacing: 1,
  },
  footer: {
    flexShrink: 0,
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
});
