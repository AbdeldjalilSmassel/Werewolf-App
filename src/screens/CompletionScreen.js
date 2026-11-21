import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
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
import { TEAMS } from "../game/engine/constants.js";
import {
  getPlayerStatuses,
  getPlayerStatusRecords,
  getStatusScope,
  PLAYER_STATUS,
  STATUS_SCOPE,
} from "../game/engine/PlayerStatusSystem.js";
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
import NightMemoryCard from "../components/NightMemoryCard";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleCard from "../components/RoleCard";

const EMPTY_ARRAY = Object.freeze([]);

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

const STATUS_PILL_STYLE = {
  [PLAYER_STATUS.INFECTED]: { bg: "rgba(224, 79, 75, 0.25)", border: "rgba(224, 79, 75, 0.72)", text: "#F08C89", icon: "🧬", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.TRANSFORMED]: { bg: "rgba(224, 79, 75, 0.22)", border: "rgba(224, 79, 75, 0.68)", text: "#FCA5A5", icon: "🌙", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.REVEALED_MAYOR]: { bg: "rgba(212, 175, 55, 0.25)", border: "rgba(212, 175, 55, 0.8)", text: "#FDE68A", icon: "👑", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.ELECTED_MAYOR]: { bg: "rgba(212, 175, 55, 0.2)", border: "rgba(212, 175, 55, 0.6)", text: "#FDE68A", icon: "🎖️", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.MAYOR]: { bg: "rgba(212, 175, 55, 0.12)", border: "rgba(212, 175, 55, 0.42)", text: "#E5C158", icon: "🪪", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.LOVER]: { bg: "rgba(244, 114, 182, 0.2)", border: "rgba(244, 114, 182, 0.6)", text: "#F472B6", icon: "💘", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.ROLE_MODEL]: { bg: "rgba(16, 185, 129, 0.18)", border: "rgba(16, 185, 129, 0.55)", text: "#6EE7B7", icon: "🧒", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.PROTECTED]: { bg: "rgba(56, 189, 248, 0.18)", border: "rgba(56, 189, 248, 0.6)", text: "#7DD3FC", icon: "🛡️", scope: STATUS_SCOPE.NIGHT },
  [PLAYER_STATUS.SILENCED]: { bg: "rgba(156, 163, 175, 0.2)", border: "rgba(156, 163, 175, 0.55)", text: "#D1D5DB", icon: "🤐", scope: STATUS_SCOPE.DAY },
  [PLAYER_STATUS.MARKED]: { bg: "rgba(245, 158, 11, 0.2)", border: "rgba(245, 158, 11, 0.6)", text: "#FCD34D", icon: "🏴", scope: STATUS_SCOPE.DAY },
};

const PlayerRosterCard = memo(function PlayerRosterCard({
  assignment,
  index,
  statuses = [],
  statusRecords = [],
  roleTrackNote = null,
  canRevealMayor = false,
  abilityValues,
  colors,
  t,
  localize,
  isRTL,
  type,
  onOpenPlayerReveal,
  onToggleAlive,
  onRevealMayor,
  onAdjustAbility,
}) {
  const originalRole = getRoleById(assignment.roleId);
  const secondaryRoleId =
    assignment.secondaryRoleId || (assignment.infected ? "werewolf" : null);
  const secondaryRole = secondaryRoleId ? getRoleById(secondaryRoleId) : null;
  const isWolfTeam =
    assignment.team === TEAMS.WEREWOLF ||
    assignment.infected ||
    originalRole?.category === "werewolf" ||
    originalRole?.category === "werewolves";

  const limitedAbilities =
    originalRole?.abilities?.filter((ability) => ability.limited) || [];

  const handleOpenReveal = useCallback(() => {
    onOpenPlayerReveal(assignment.playerId);
  }, [onOpenPlayerReveal, assignment.playerId]);

  const handleToggleAlive = useCallback(() => {
    onToggleAlive(assignment.playerId, !assignment.alive);
  }, [onToggleAlive, assignment.playerId, assignment.alive]);

  const handleRevealMayor = useCallback(() => {
    if (onRevealMayor) onRevealMayor(assignment.playerId);
  }, [onRevealMayor, assignment.playerId]);

  const getStatusLabel = (status, record = null) => {
    const baseLabel = (() => {
      switch (status) {
        case PLAYER_STATUS.INFECTED:
          return t("badgeInfected").toUpperCase();
        case PLAYER_STATUS.TRANSFORMED:
          return (t("statusTransformed") || "Transformed").toUpperCase();
        case PLAYER_STATUS.REVEALED_MAYOR:
          return t("statusRevealedMayor") || "Revealed Mayor (3x)";
        case PLAYER_STATUS.ELECTED_MAYOR:
          return t("statusElectedMayor") || "Elected Mayor (2x)";
        case PLAYER_STATUS.MAYOR:
          return t("statusHiddenMayor") || "Hidden Mayor";
        case PLAYER_STATUS.LOVER:
          return t("statusLover");
        case PLAYER_STATUS.ROLE_MODEL:
          return t("statusRoleModel") || "Role Model";
        case PLAYER_STATUS.PROTECTED:
          return t("statusProtected") || "Protected";
        case PLAYER_STATUS.SILENCED:
          return t("statusSilenced") || t("silence");
        case PLAYER_STATUS.MARKED:
          return t("statusMarked") || "Marked (+2)";
        default:
          return status;
      }
    })();

    if (status === PLAYER_STATUS.PROTECTED && record?.sourceRole === "threeFaced") {
      return `${baseLabel} · ${t("statusSourceThreeFaced")}`;
    }
    return baseLabel;
  };

  const getScopeTag = (status, record = null) => {
    const scope = record?.scope || STATUS_PILL_STYLE[status]?.scope || getStatusScope(status);
    if (scope === STATUS_SCOPE.NIGHT) return t("statusScopeNight");
    if (scope === STATUS_SCOPE.DAY) return t("statusScopeDay");
    return t("statusScopePermanent");
  };

  let roleTitle = originalRole ? localize(originalRole.names).toUpperCase() : "";
  if (assignment.infected && secondaryRole) {
    roleTitle = `${localize(secondaryRole.names).toUpperCase()} / ${localize(originalRole.names).toUpperCase()}`;
  }

  let deathReasonLabel = null;
  if (!assignment.alive) {
    const reason = assignment.deathReason;
    deathReasonLabel =
      reason === "werewolf"
        ? t("deathReasonWolf")
        : reason === "witch_poison"
        ? t("deathReasonPoison")
        : reason === "heartbreak"
        ? t("deathReasonHeartbreak")
        : reason === "hunter" || reason === "hunter_shot"
        ? t("deathReasonHunter")
        : reason === "priest_holy_water"
        ? t("deathReasonPriest")
        : reason === "priest_backlash"
        ? t("deathReasonBacklash")
        : reason === "village_lynch"
        ? t("deathReasonLynch")
        : reason === "narrator_mark"
        ? t("deathReasonManual")
        : t("deathReasonNight");
  }

  return (
    <View
      key={assignment.playerId}
      style={[
        styles.playerCard,
        {
          backgroundColor: assignment.alive
            ? colors.surface
            : "rgba(35, 18, 18, 0.75)",
          borderColor: assignment.alive
            ? isWolfTeam
              ? "rgba(224, 79, 75, 0.55)"
              : colors.borderStrong
            : "rgba(185, 43, 39, 0.35)",
        },
        !assignment.alive && styles.deadPlayerRow,
      ]}
    >
      <View
        style={[
          styles.playerTopSection,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <Pressable
          onPress={handleOpenReveal}
          accessibilityRole="button"
          accessibilityLabel={`${assignment.playerName} ${roleTitle}`}
          style={({ pressed }) => [
            styles.cardContainer,
            pressed && styles.playerRowPressed,
          ]}
        >
          <RoleCard
            role={originalRole}
            size="roster"
            selected={assignment.alive}
            disabled={!assignment.alive}
            onPress={handleOpenReveal}
          />
          {assignment.infected && secondaryRole && (
            <View
              style={[
                styles.secondaryRoleBadge,
                isRTL ? styles.secondaryRoleBadgeRTL : styles.secondaryRoleBadgeLTR,
              ]}
            >
              <RoleCard
                role={secondaryRole}
                width={38}
                height={52}
                showName={false}
                disabled={!assignment.alive}
              />
            </View>
          )}
        </Pressable>

        <View style={styles.playerInfoColumn}>
          <Pressable
            onPress={handleOpenReveal}
            accessibilityRole="button"
            accessibilityLabel={`${assignment.playerName} ${roleTitle}`}
            style={({ pressed }) => pressed && styles.playerRowPressed}
          >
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

            <View
              style={[
                styles.badgeGroupRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View
                style={[
                  styles.factionPill,
                  {
                    backgroundColor: isWolfTeam
                      ? "rgba(224, 79, 75, 0.18)"
                      : "rgba(212, 175, 55, 0.16)",
                    borderColor: isWolfTeam
                      ? "rgba(224, 79, 75, 0.55)"
                      : "rgba(212, 175, 55, 0.45)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.factionPillText,
                    { color: isWolfTeam ? "#F08C89" : "#FDE68A" },
                  ]}
                >
                  {isWolfTeam ? `🐺 ${t("factionWerewolf")}` : `🕊️ ${t("factionVillage")}`}
                </Text>
              </View>

              {statuses.map((status) => {
                const cfg = STATUS_PILL_STYLE[status];
                if (!cfg) return null;
                const record = statusRecords.find((r) => r.type === status) || null;
                const scope = record?.scope || cfg.scope || getStatusScope(status);
                const isTemporary = scope !== STATUS_SCOPE.PERMANENT;
                return (
                  <View
                    key={status}
                    style={[
                      styles.factionPill,
                      {
                        backgroundColor: cfg.bg,
                        borderColor: cfg.border,
                        borderStyle: isTemporary ? "dashed" : "solid",
                      },
                    ]}
                  >
                    <Text style={[styles.factionPillText, { color: cfg.text }]}>
                      {cfg.icon} {getStatusLabel(status, record)}{" "}
                      <Text style={styles.statusScopeTag}>
                        [{getScopeTag(status, record)}]
                      </Text>
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text
              style={[
                styles.assignedRole,
                type.card,
                {
                  color: isWolfTeam ? "#F08C89" : "#FDE68A",
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {roleTitle}
            </Text>

            {!assignment.alive && deathReasonLabel ? (
              <View
                style={[
                  styles.deathReasonBox,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <GothicIcon name="skull" size={13} color="#F08C89" />
                <Text
                  style={[
                    styles.deathReasonText,
                    type.caption,
                    {
                      color: "#F08C89",
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {deathReasonLabel}
                </Text>
              </View>
            ) : originalRole?.descriptions ? (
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
                {localize(originalRole.descriptions)}
              </Text>
            ) : null}
          </Pressable>

          <View
            style={[
              styles.playerActions,
              { alignItems: isRTL ? "flex-end" : "flex-start" },
            ]}
          >
            <View style={[styles.actionButtonRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <GameButton
                label={assignment.alive ? t("markDead") : t("markAlive")}
                icon={assignment.alive ? "skull" : "shield"}
                onPress={handleToggleAlive}
                variant={assignment.alive ? "crimson" : "gold"}
                size="compact"
                style={styles.actionButton}
              />
              {canRevealMayor && onRevealMayor && (
                <GameButton
                  label={t("revealMayorAction") || "Reveal Mayor"}
                  icon="crown"
                  onPress={handleRevealMayor}
                  variant="gold"
                  size="compact"
                  style={styles.actionButton}
                />
              )}
            </View>
            {roleTrackNote && (
              <Text style={[type.caption, { color: colors.primary, marginTop: 4, textAlign: isRTL ? "right" : "left" }]}>
                ◈ {roleTrackNote}
              </Text>
            )}
          </View>
        </View>
      </View>

      {limitedAbilities.length > 0 && (
        <View style={[styles.abilities, { borderTopColor: colors.border }]}>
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
            const current = abilityValues?.[ability.id] || 0;
            return (
              <AbilityCounter
                key={ability.id}
                ability={ability}
                value={current}
                onChange={(value) =>
                  onAdjustAbility(index, ability.id, value - current)
                }
              />
            );
          })}
        </View>
      )}
    </View>
  );
});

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
    engineRevealMayor,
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
    return () => {
      mounted = false;
    };
  }, [getRecentGameSessions]);

  const handleResumeGame = useCallback((game) => {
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
  }, [resumeGameSession, navigation]);

  const handleReviewGame = useCallback((game) => {
    if (!game) return;
    resumeGameSession(game);
    if (game.gameState) {
      navigation.navigate("Gameplay");
    } else {
      navigation.navigate("Completion");
    }
  }, [resumeGameSession, navigation]);

  const handleConfirmDeleteGame = useCallback(async () => {
    if (!gameToDelete) return;
    await deleteGameSession(gameToDelete);
    setGameToDelete(null);
    const updated = await getRecentGameSessions();
    setRecentGames(updated || []);
  }, [gameToDelete, deleteGameSession, getRecentGameSessions]);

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

  const confirmMainMenu = useCallback(() => {
    setMainMenuVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  }, [resetSetup, navigation]);

  const confirmNewDistribution = useCallback(() => {
    setNewDistributionVisible(false);
    resetGame();
    navigation.reset({ index: 0, routes: [{ name: "GameSetup" }] });
  }, [resetGame, navigation]);

  const handleOpenPlayerReveal = useCallback((playerId) => {
    navigation.navigate("NarratorRoleReveal", { playerId });
  }, [navigation]);

  const handleTogglePlayerAlive = useCallback((playerId, nextAlive) => {
    setPlayerAlive(playerId, nextAlive);
  }, [setPlayerAlive]);

  const handleAdjustAbility = useCallback((idx, abilityId, delta) => {
    adjustAbilityRemaining(idx, abilityId, delta);
  }, [adjustAbilityRemaining]);

  const aliveAssignments = useMemo(
    () => (assignments || []).filter((assignment) => assignment.alive),
    [assignments],
  );
  const deadAssignments = useMemo(
    () => (assignments || []).filter((assignment) => !assignment.alive),
    [assignments],
  );

  const playersById = useMemo(
    () => new Map((gameState?.players || []).map((p) => [p.id, p])),
    [gameState?.players],
  );

  const assignmentIndexById = useMemo(
    () => new Map((assignments || []).map((a, idx) => [a.playerId, idx])),
    [assignments],
  );

  const rosterStatusByPlayerId = useMemo(() => {
    const map = new Map();
    if (!Array.isArray(assignments)) return map;
    for (const assignment of assignments) {
      const enginePlayer = playersById.get(assignment.playerId);
      if (enginePlayer) {
        if (enginePlayer.alive === false) {
          map.set(assignment.playerId, {
            statuses: EMPTY_ARRAY,
            statusRecords: EMPTY_ARRAY,
          });
        } else if (
          Array.isArray(enginePlayer.statuses) &&
          Array.isArray(enginePlayer.statusRecords)
        ) {
          map.set(assignment.playerId, {
            statuses: enginePlayer.statuses.length ? enginePlayer.statuses : EMPTY_ARRAY,
            statusRecords: enginePlayer.statusRecords.length
              ? enginePlayer.statusRecords
              : EMPTY_ARRAY,
          });
        } else {
          const statusRecords = getPlayerStatusRecords(enginePlayer, gameState);
          map.set(assignment.playerId, {
            statuses: statusRecords.length
              ? statusRecords.map((r) => r.type)
              : EMPTY_ARRAY,
            statusRecords: statusRecords.length ? statusRecords : EMPTY_ARRAY,
          });
        }
      } else {
        const statuses = getPlayerStatuses(assignment, gameState);
        const statusRecords = getPlayerStatusRecords(assignment, gameState);
        map.set(assignment.playerId, {
          statuses: statuses.length ? statuses : EMPTY_ARRAY,
          statusRecords: statusRecords.length ? statusRecords : EMPTY_ARRAY,
        });
      }
    }
    return map;
  }, [assignments, gameState, playersById]);

  const getRoleTrackNote = useCallback(
    (assignment) => {
      if (!gameState) return null;
      if (assignment.roleId === "cupid" && Array.isArray(gameState.lovers) && gameState.lovers.length === 2) {
        const aName = playersById.get(gameState.lovers[0])?.name || "";
        const bName = playersById.get(gameState.lovers[1])?.name || "";
        return t("roleTrackLoversLinked", { a: aName, b: bName });
      }
      if (assignment.roleId === "doctor" && gameState.roleState?.doctor?.lastProtectedId) {
        const targetName = playersById.get(gameState.roleState.doctor.lastProtectedId)?.name;
        return targetName ? t("roleTrackLastProtected", { name: targetName }) : null;
      }
      if (assignment.roleId === "threeFaced" && gameState.roleState?.threeFaced?.lastProtectedId) {
        const targetName = playersById.get(gameState.roleState.threeFaced.lastProtectedId)?.name;
        return targetName ? t("roleTrackLastProtected", { name: targetName }) : null;
      }
      if (assignment.roleId === "fox" && gameState.roleState?.fox?.powerLost) {
        return t("roleTrackFoxPowerLost");
      }
      if (assignment.roleId === "priest" && gameState.roleState?.priest?.holyWaterUsed) {
        return t("roleTrackHolyWaterUsed");
      }
      if (assignment.roleId === "fatherWolf" && gameState.roleState?.fatherWolf?.infectionUsed) {
        return t("roleTrackInfectionUsed");
      }
      return null;
    },
    [gameState, playersById, t],
  );

  const renderRosterCard = (assignment) => {
    const originalIndex = assignmentIndexById.get(assignment.playerId) ?? -1;
    const statusBundle = rosterStatusByPlayerId.get(assignment.playerId);
    const statuses = statusBundle?.statuses || EMPTY_ARRAY;
    const statusRecords = statusBundle?.statusRecords || EMPTY_ARRAY;
    const canRevealMayor =
      Boolean(gameState) &&
      assignment.alive &&
      (gameState.mayorOption || "elected") === "role" &&
      statuses.includes(PLAYER_STATUS.MAYOR);
    return (
      <PlayerRosterCard
        key={assignment.playerId}
        assignment={assignment}
        index={originalIndex}
        statuses={statuses}
        statusRecords={statusRecords}
        roleTrackNote={getRoleTrackNote(assignment)}
        canRevealMayor={canRevealMayor}
        abilityValues={abilityState?.[originalIndex]}
        colors={colors}
        t={t}
        localize={localize}
        isRTL={isRTL}
        type={type}
        onOpenPlayerReveal={handleOpenPlayerReveal}
        onToggleAlive={handleTogglePlayerAlive}
        onRevealMayor={engineRevealMayor}
        onAdjustAbility={handleAdjustAbility}
      />
    );
  };

  // Determine Night state for Narrator Hall primary action
  const nightStarted = Boolean(gameState && gameState.nightNumber > 0);
  const nightInProgress = isNightInProgress(gameState);
  const nightResolved = isNightResolved(gameState);

  const handleNightAction = useCallback(() => {
    if (gameState?.gameOver) {
      navigation.navigate("Gameplay");
    } else if (nightInProgress) {
      navigation.navigate("Gameplay");
    } else if (nightResolved) {
      engineStartNight();
      navigation.navigate("Gameplay");
    } else {
      if (!gameState) {
        initGameplay();
      }
      engineStartNight();
      navigation.navigate("Gameplay");
    }
  }, [gameState, nightInProgress, nightResolved, initGameplay, engineStartNight, navigation]);

  let nightButtonLabel = t("beginNightOne") || "Begin Night 1";
  let nightButtonIcon = "moon";
  if (gameState?.gameOver) {
    nightButtonLabel = t("viewGameOver") || "View Game Over";
  } else if (nightInProgress) {
    nightButtonLabel =
      t("resumeNightN", { night: gameState.nightNumber }) ||
      `Resume Night ${gameState.nightNumber}`;
    nightButtonIcon = "play";
  } else if (nightResolved) {
    nightButtonLabel =
      t("startNightN", { night: gameState.nightNumber + 1 }) ||
      `Start Night ${gameState.nightNumber + 1}`;
    nightButtonIcon = "moon";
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
            label={nightButtonLabel}
            icon={nightButtonIcon}
            onPress={handleNightAction}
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

        {gameState && gameState.nightNumber > 0 && (gameState.nightResolved || gameState.nightCompleted) && (
          <GothicCard
            variant={gameState.nightResults?.deaths?.length > 0 ? "crimson" : "gold"}
            style={styles.nightResultsBox}
          >
            <View
              style={[
                styles.nightResultsHeader,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon
                name={gameState.nightResults?.deaths?.length > 0 ? "skull" : "shield"}
                size={20}
                variant={gameState.nightResults?.deaths?.length > 0 ? "crimson" : "gold"}
              />
              <Text
                style={[
                  styles.nightResultsTitle,
                  {
                    color:
                      gameState.nightResults?.deaths?.length > 0
                        ? "#F08C89"
                        : colors.primary,
                  },
                ]}
              >
                {t("nightConcludedTitle", { night: gameState.nightNumber })}
              </Text>
            </View>

            {gameState.nightResults?.deaths?.length > 0 ? (
              <View style={styles.deathsList}>
                {gameState.nightResults.deaths.map((death) => {
                  const role = getRoleById(death.roleId);
                  const reasonLabel =
                    death.reason === "werewolf"
                      ? t("deathReasonWolf")
                      : death.reason === "witch_poison"
                      ? t("deathReasonPoison")
                      : death.reason === "heartbreak"
                      ? t("deathReasonHeartbreak")
                      : death.reason === "hunter" || death.reason === "hunter_shot"
                      ? t("deathReasonHunter")
                      : death.reason === "priest_holy_water"
                      ? t("deathReasonPriest")
                      : death.reason === "priest_backlash"
                      ? t("deathReasonBacklash")
                      : death.reason === "village_lynch"
                      ? t("deathReasonLynch")
                      : t("deathReasonNight");

                  return (
                    <Text
                      key={death.playerId}
                      style={[
                        styles.deathItemText,
                        type.card,
                        {
                          color: "#F08C89",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      ☠️ {death.playerName} (
                      {role ? localize(role.names) : death.roleId}) —{" "}
                      {reasonLabel}
                    </Text>
                  );
                })}
              </View>
            ) : (
              <Text
                style={[
                  styles.deathItemText,
                  type.helper,
                  {
                    color: colors.textSecondary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("peacefulNight")}
              </Text>
            )}

            {gameState.nightResults?.bearResult === "danger" && (
              <Text
                style={[
                  styles.deathItemText,
                  type.caption,
                  {
                    color: "#F08C89",
                    marginTop: 4,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                ⚠️ {t("bearWarningNightResult")}
              </Text>
            )}
          </GothicCard>
        )}

        <NightOrderTimeline assignments={assignments} gameState={gameState} />

        <NightMemoryCard gameState={gameState} />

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
          aliveAssignments.map(renderRosterCard)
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
            {deadAssignments.map(renderRosterCard)}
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
  cardContainer: {
    position: "relative",
  },
  secondaryRoleBadge: {
    position: "absolute",
    bottom: -6,
    zIndex: 2,
  },
  secondaryRoleBadgeLTR: {
    right: -8,
  },
  secondaryRoleBadgeRTL: {
    left: -8,
  },
  badgeGroupRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginVertical: 2,
  },
  factionPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  factionPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  statusScopeTag: {
    fontSize: 9,
    fontWeight: "700",
    opacity: 0.85,
  },
  infectedPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: "rgba(224, 79, 75, 0.25)",
    borderColor: "rgba(224, 79, 75, 0.7)",
  },
  infectedPillText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#F08C89",
    letterSpacing: 0.6,
  },
  mayorPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: "rgba(212, 175, 55, 0.2)",
    borderColor: "rgba(212, 175, 55, 0.6)",
  },
  mayorPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FDE68A",
  },
  loverPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: "rgba(244, 114, 182, 0.2)",
    borderColor: "rgba(244, 114, 182, 0.6)",
  },
  loverPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#F472B6",
  },
  silencedPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: "rgba(156, 163, 175, 0.2)",
    borderColor: "rgba(156, 163, 175, 0.5)",
  },
  silencedPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#D1D5DB",
  },
  deathReasonBox: {
    alignItems: "center",
    gap: 5,
    paddingVertical: 2,
  },
  deathReasonText: {
    fontSize: 12,
    fontWeight: "700",
  },
  playerActions: {
    marginTop: 4,
  },
  actionButtonRow: {
    flexWrap: "wrap",
    gap: spacing.xs,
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
