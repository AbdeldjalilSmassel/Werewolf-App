import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, BackHandler } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { isNightInProgress, isNightResolved } from "../game/engine/GameEngine.js";
import { TEAMS, GAME_MODES, GAME_PHASES } from "../game/engine/constants.js";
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
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  Page,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
  Dialog,
} from "../components/storybook";
import AbilityCounter from "../components/AbilityCounter";
import NarratorTimer from "../components/NarratorTimer";
import NightMemoryCard from "../components/NightMemoryCard";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleCard from "../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;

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

const STATUS_CHIP_META = {
  [PLAYER_STATUS.INFECTED]: { tone: "danger", icon: "paw", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.TRANSFORMED]: { tone: "danger", icon: "moon", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.REVEALED_MAYOR]: { tone: "village", icon: "crown", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.ELECTED_MAYOR]: { tone: "village", icon: "crown", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.MAYOR]: { tone: "village", icon: "crown", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.LOVER]: { tone: "neutral", icon: "heart", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.ROLE_MODEL]: { tone: "success", icon: "users", scope: STATUS_SCOPE.PERMANENT },
  [PLAYER_STATUS.PROTECTED]: { tone: "info", icon: "shield", scope: STATUS_SCOPE.NIGHT },
  [PLAYER_STATUS.SILENCED]: { tone: "muted", icon: "lock", scope: STATUS_SCOPE.DAY },
  [PLAYER_STATUS.MARKED]: { tone: "warning", icon: "feather", scope: STATUS_SCOPE.DAY },
};

const PlayerRosterCard = memo(function PlayerRosterCard({
  assignment,
  index,
  statuses = [],
  statusRecords = [],
  roleTrackNote = null,
  canRevealMayor = false,
  abilityValues,
  storybook,
  t,
  localize,
  onOpenPlayerReveal,
  onToggleAlive,
  onRevealMayor,
  onAdjustAbility,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = storybook;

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
          return t("badgeInfected");
        case PLAYER_STATUS.TRANSFORMED:
          return t("statusTransformed") || "Transformed";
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
    const scope =
      record?.scope || STATUS_CHIP_META[status]?.scope || getStatusScope(status);
    if (scope === STATUS_SCOPE.NIGHT) return t("statusScopeNight");
    if (scope === STATUS_SCOPE.DAY) return t("statusScopeDay");
    return t("statusScopePermanent");
  };

  let roleTitle = originalRole ? localize(originalRole.names) : "";
  if (assignment.infected && secondaryRole) {
    roleTitle = `${localize(secondaryRole.names)} / ${localize(originalRole.names)}`;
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
            : colors.surfaceSunken,
          borderColor: assignment.alive
            ? isWolfTeam
              ? colors.factions.werewolf.border
              : colors.borderStrong
            : colors.semantic.error.border,
          borderWidth: borders.hairline,
          borderRadius: radii.lg,
          padding: spacing.md,
          gap: spacing.sm,
        },
        !assignment.alive && styles.deadPlayerRow,
      ]}
    >
      <View
        style={[
          styles.playerTopSection,
          { flexDirection: rowDirection, gap: spacing.md },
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
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <Text
                style={[
                  type.section,
                  styles.playerName,
                  { color: colors.inkPrimary, textAlign },
                ]}
                numberOfLines={1}
              >
                {assignment.playerName}
              </Text>
              <StatusChip
                label={assignment.alive ? t("statusAlive") : t("statusDead")}
                tone={assignment.alive ? "success" : "danger"}
              />
            </View>

            <View
              style={[
                styles.badgeGroupRow,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <StatusChip
                label={isWolfTeam ? t("factionWerewolf") : t("factionVillage")}
                tone={isWolfTeam ? "werewolf" : "village"}
              />

              {statuses.map((status) => {
                const meta = STATUS_CHIP_META[status];
                if (!meta) return null;
                const record = statusRecords.find((r) => r.type === status) || null;
                const scope = record?.scope || meta.scope || getStatusScope(status);
                const isTemporary = scope !== STATUS_SCOPE.PERMANENT;
                return (
                  <StatusChip
                    key={status}
                    label={getStatusLabel(status, record)}
                    tone={meta.tone}
                    scopeTag={`[${getScopeTag(status, record)}]`}
                    style={isTemporary ? styles.temporaryChip : null}
                  />
                );
              })}
            </View>

            <Text
              style={[
                type.cardTitle,
                {
                  color: isWolfTeam
                    ? colors.factions.werewolfDanger.text
                    : colors.goldInk,
                  textAlign,
                  marginTop: 2,
                },
              ]}
            >
              {roleTitle}
            </Text>

            {!assignment.alive && deathReasonLabel ? (
              <View
                style={[
                  styles.deathReasonBox,
                  { flexDirection: rowDirection, gap: spacing.xs },
                ]}
              >
                <StorybookIcon
                  name="warning"
                  size={13}
                  color={colors.semantic.error.icon}
                />
                <Text
                  style={[
                    type.caption,
                    { color: colors.semantic.error.text, textAlign, flex: 1 },
                  ]}
                >
                  {deathReasonLabel}
                </Text>
              </View>
            ) : originalRole?.descriptions ? (
              <Text
                style={[
                  type.helper,
                  { color: colors.inkSecondary, textAlign },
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
              {
                alignItems: isRTL ? "flex-end" : "flex-start",
                marginTop: spacing.xs,
              },
            ]}
          >
            <View
              style={[
                styles.actionButtonRow,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <SealButton
                label={assignment.alive ? t("markDead") : t("markAlive")}
                icon={assignment.alive ? "warning" : "shield"}
                onPress={handleToggleAlive}
                variant={assignment.alive ? "danger" : "primary"}
                size="compact"
                style={styles.actionButton}
              />
              {canRevealMayor && onRevealMayor && (
                <SealButton
                  label={t("revealMayorAction") || "Reveal Mayor"}
                  icon="crown"
                  onPress={handleRevealMayor}
                  variant="secondary"
                  size="compact"
                  style={styles.actionButton}
                />
              )}
            </View>
            {roleTrackNote && (
              <View
                style={[
                  styles.trackNoteRow,
                  { flexDirection: rowDirection, gap: spacing.xs, marginTop: spacing.xs },
                ]}
              >
                <StorybookIcon name="sparkles" size={13} color={colors.goldInk} />
                <Text
                  style={[
                    type.caption,
                    { color: colors.goldInk, textAlign, flex: 1 },
                  ]}
                >
                  {roleTrackNote}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {limitedAbilities.length > 0 && (
        <View
          style={[
            styles.abilities,
            {
              borderTopColor: colors.divider,
              borderTopWidth: borders.hairline,
              paddingTop: spacing.sm,
              gap: spacing.xs,
            },
          ]}
        >
          <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
            {t("abilities")}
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

const CollapsibleSectionHeader = memo(function CollapsibleSectionHeader({
  title,
  count,
  icon,
  tone = "gold",
  expanded,
  onToggle,
  storybook,
}) {
  const { colors, spacing, borders, type, rowDirection } = storybook;
  const isDanger = tone === "danger";
  const accentColor = isDanger
    ? colors.semantic.error.text
    : colors.goldInk;
  const badgeBg = isDanger
    ? colors.semantic.error.bg
    : colors.goldSurface;
  const badgeBorder = isDanger
    ? colors.semantic.error.border
    : colors.goldLeaf;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.sectionHeaderRow,
        {
          flexDirection: rowDirection,
          minHeight: spacing.touchMin,
          gap: spacing.sm,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.sectionIconCircle,
          {
            backgroundColor: badgeBg,
            borderColor: badgeBorder,
            borderWidth: borders.hairline,
          },
        ]}
      >
        <StorybookIcon name={icon} size={15} color={accentColor} />
      </View>
      <Text style={[type.kicker, { color: accentColor }]}>
        {typeof count === "number" ? `${title} (${count})` : title}
      </Text>
      <View
        style={[
          styles.sectionLine,
          {
            backgroundColor: isDanger
              ? colors.semantic.error.border
              : colors.divider,
          },
        ]}
      />
      <StorybookIcon
        name={expanded ? "chevronUp" : "chevronDown"}
        size={17}
        color={accentColor}
      />
    </Pressable>
  );
});

export default function CompletionScreen({ navigation }) {
  const storybook = useStorybookTheme(STORYBOOK_MODES.DAY);
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = storybook;
  const { t, localize } = useI18n();

  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const [aliveExpanded, setAliveExpanded] = useState(true);
  const [deadExpanded, setDeadExpanded] = useState(true);
  const [recentExpanded, setRecentExpanded] = useState(true);

  const {
    setup,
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
    engineStartMayorElection,
    engineRevealMayor,
    resumeGameSession,
    deleteGameSession,
    getRecentGameSessions,
    ensureSessionId,
  } = useGame();
  const [recentGames, setRecentGames] = useState([]);
  const [gameToDelete, setGameToDelete] = useState(null);

  const gameMode = setup?.gameMode || gameState?.gameMode || null;

  const canViewNarratorHall = canAccessNarratorHall({
    assignments,
    currentPlayerIndex,
    narratorHandoffConfirmed,
    gameMode,
  });

  useEffect(() => {
    if (canViewNarratorHall && typeof ensureSessionId === "function") {
      ensureSessionId();
    }
  }, [canViewNarratorHall, ensureSessionId]);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      if (mounted && typeof getRecentGameSessions === "function") {
        getRecentGameSessions()
          .then((games) => {
            if (mounted) setRecentGames(games || []);
          })
          .catch(() => {});
      }
    }, 0);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [getRecentGameSessions]);

  const handleResumeGame = useCallback(
    (game) => {
      if (!game) return;
      resumeGameSession(game);
      const isPassPlaySession =
        (game.setup?.gameMode || game.gameState?.gameMode) === GAME_MODES.PASS_AND_PLAY;
      if (game.gameState) {
        navigation.navigate("Gameplay");
      } else if (isPassPlaySession) {
        const isComplete =
          game.assignments &&
          typeof game.currentPlayerIndex === "number" &&
          game.currentPlayerIndex >= game.assignments.length;
        navigation.navigate(isComplete ? "Gameplay" : "RoleReveal");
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
    },
    [resumeGameSession, navigation],
  );

  const handleReviewGame = useCallback(
    (game) => {
      if (!game) return;
      resumeGameSession(game);
      const isPassPlaySession =
        (game.setup?.gameMode || game.gameState?.gameMode) === GAME_MODES.PASS_AND_PLAY;
      if (game.gameState || isPassPlaySession) {
        navigation.navigate("Gameplay");
      } else {
        navigation.navigate("Completion");
      }
    },
    [resumeGameSession, navigation],
  );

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
      gameMode,
    });
    if (dest !== REVEAL_DESTINATIONS.COMPLETION) {
      navigation.replace(dest);
    }
  }, [assignments, currentPlayerIndex, narratorHandoffConfirmed, gameMode, navigation]);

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

  const handleOpenPlayerReveal = useCallback(
    (playerId) => {
      navigation.navigate("NarratorRoleReveal", { playerId });
    },
    [navigation],
  );

  const handleTogglePlayerAlive = useCallback(
    (playerId, nextAlive) => {
      setPlayerAlive(playerId, nextAlive);
    },
    [setPlayerAlive],
  );

  const handleAdjustAbility = useCallback(
    (idx, abilityId, delta) => {
      adjustAbilityRemaining(idx, abilityId, delta);
    },
    [adjustAbilityRemaining],
  );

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
            statuses: enginePlayer.statuses.length
              ? enginePlayer.statuses
              : EMPTY_ARRAY,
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
      if (
        assignment.roleId === "cupid" &&
        Array.isArray(gameState.lovers) &&
        gameState.lovers.length === 2
      ) {
        const aName = playersById.get(gameState.lovers[0])?.name || "";
        const bName = playersById.get(gameState.lovers[1])?.name || "";
        return t("roleTrackLoversLinked", { a: aName, b: bName });
      }
      if (
        assignment.roleId === "doctor" &&
        gameState.roleState?.doctor?.lastProtectedId
      ) {
        const targetName = playersById.get(
          gameState.roleState.doctor.lastProtectedId,
        )?.name;
        return targetName
          ? t("roleTrackLastProtected", { name: targetName })
          : null;
      }
      if (
        assignment.roleId === "threeFaced" &&
        gameState.roleState?.threeFaced?.lastProtectedId
      ) {
        const targetName = playersById.get(
          gameState.roleState.threeFaced.lastProtectedId,
        )?.name;
        return targetName
          ? t("roleTrackLastProtected", { name: targetName })
          : null;
      }
      if (assignment.roleId === "fox" && gameState.roleState?.fox?.powerLost) {
        return t("roleTrackFoxPowerLost");
      }
      if (
        assignment.roleId === "priest" &&
        gameState.roleState?.priest?.holyWaterUsed
      ) {
        return t("roleTrackHolyWaterUsed");
      }
      if (
        assignment.roleId === "fatherWolf" &&
        gameState.roleState?.fatherWolf?.infectionUsed
      ) {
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
        storybook={storybook}
        t={t}
        localize={localize}
        onOpenPlayerReveal={handleOpenPlayerReveal}
        onToggleAlive={handleTogglePlayerAlive}
        onRevealMayor={engineRevealMayor}
        onAdjustAbility={handleAdjustAbility}
      />
    );
  };

  // Determine Night state for Narrator Hall primary action
  const nightInProgress = isNightInProgress(gameState);
  const nightResolved = isNightResolved(gameState);

  const needsPreNightMayor =
    !gameState?.gameOver &&
    (gameState?.mayorOption || setup?.mayorOption || "elected") === "elected" &&
    !gameState?.mayorPlayerId &&
    (gameState?.nightNumber || 0) === 0 &&
    (gameState?.dayNumber || 0) === 0;

  const handleNightAction = useCallback(() => {
    if (gameState?.gameOver || gameState?.phase === GAME_PHASES.MAYOR_ELECTION) {
      navigation.navigate("Gameplay");
    } else if (nightInProgress) {
      navigation.navigate("Gameplay");
    } else if (nightResolved) {
      engineStartNight();
      navigation.navigate("Gameplay");
    } else {
      const current = gameState || initGameplay();
      if (
        (current?.mayorOption || setup?.mayorOption || "elected") === "elected" &&
        !current?.mayorPlayerId &&
        (current?.nightNumber || 0) === 0 &&
        (current?.dayNumber || 0) === 0
      ) {
        engineStartMayorElection({ awaitingCandidates: true });
      } else {
        engineStartNight();
      }
      navigation.navigate("Gameplay");
    }
  }, [
    gameState,
    setup?.mayorOption,
    nightInProgress,
    nightResolved,
    initGameplay,
    engineStartNight,
    engineStartMayorElection,
    navigation,
  ]);

  let nightButtonLabel = t("beginNightOne") || "Begin Night 1";
  let nightButtonIcon = "moon";
  if (gameState?.gameOver) {
    nightButtonLabel = t("viewGameOver") || "View Game Over";
    nightButtonIcon = "crown";
  } else if (gameState?.phase === GAME_PHASES.MAYOR_ELECTION || needsPreNightMayor) {
    nightButtonLabel = t("mayorElectionTitle") || "Elect the Mayor";
    nightButtonIcon = "crown";
  } else if (nightInProgress) {
    nightButtonLabel =
      t("resumeNightN", { night: gameState.nightNumber }) ||
      `Resume Night ${gameState.nightNumber}`;
    nightButtonIcon = "sparkles";
  } else if (nightResolved) {
    nightButtonLabel =
      t("startNightN", { night: gameState.nightNumber + 1 }) ||
      `Start Night ${gameState.nightNumber + 1}`;
    nightButtonIcon = "moon";
  }

  if (!canViewNarratorHall) {
    return <Page pageMode={STORYBOOK_MODES.NIGHT} />;
  }

  const hasDeaths = Boolean(gameState?.nightResults?.deaths?.length > 0);

  return (
    <Page padded={false}>
      <ScrollView
        style={styles.roster}
        contentContainerStyle={[
          styles.rosterContent,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.xl,
            gap: spacing.md,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Storyteller Ledger Header Plate */}
        <View
          style={[
            styles.headerCard,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <View
            style={[
              styles.headerMedallion,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="scroll"
              size={22}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("narratorHallKicker")}
            title={t("rosterTitle")}
            subtitle={t("allPlayersReceived", { count: totalPlayers })}
            size="chapter"
            align="center"
          />

          <Text
            style={[
              type.helper,
              styles.centeredText,
              { color: colors.inkSecondary },
            ]}
          >
            {t("gameReadyToBegin")}
          </Text>

          <OrnamentDivider variant="vines" />

          <SealButton
            label={nightButtonLabel}
            icon={nightButtonIcon}
            showSeal
            lockMs={0}
            onPress={handleNightAction}
            variant="primary"
            size="large"
            style={styles.fullWidth}
          />

          <NarratorTimer />
        </View>

        {/* Last Night Results Summary */}
        {gameState &&
          gameState.nightNumber > 0 &&
          (gameState.nightResolved || gameState.nightCompleted) && (
            <View
              style={[
                styles.nightResultsBox,
                elevation.card,
                {
                  backgroundColor: hasDeaths
                    ? colors.semantic.error.bg
                    : colors.goldSurface,
                  borderColor: hasDeaths
                    ? colors.semantic.error.border
                    : colors.goldLeaf,
                  borderWidth: borders.hairline,
                  borderRadius: radii.lg,
                  padding: spacing.md,
                  gap: spacing.xs + 2,
                },
              ]}
            >
              <View
                style={[
                  styles.nightResultsHeader,
                  { flexDirection: rowDirection, gap: spacing.xs + 2 },
                ]}
              >
                <StorybookIcon
                  name={hasDeaths ? "warning" : "shield"}
                  size={18}
                  color={
                    hasDeaths
                      ? colors.semantic.error.icon
                      : colors.goldOnSurface
                  }
                />
                <Text
                  style={[
                    type.cardTitle,
                    {
                      color: hasDeaths
                        ? colors.semantic.error.text
                        : colors.goldOnSurface,
                      textAlign,
                      flex: 1,
                    },
                  ]}
                >
                  {t("nightConcludedTitle", { night: gameState.nightNumber })}
                </Text>
              </View>

              {hasDeaths ? (
                <View style={{ gap: spacing.xs }}>
                  {gameState.nightResults.deaths.map((death) => {
                    const role = getRoleById(death.roleId);
                    const reasonLabel =
                      death.reason === "werewolf"
                        ? t("deathReasonWolf")
                        : death.reason === "witch_poison"
                        ? t("deathReasonPoison")
                        : death.reason === "heartbreak"
                        ? t("deathReasonHeartbreak")
                        : death.reason === "hunter" ||
                          death.reason === "hunter_shot"
                        ? t("deathReasonHunter")
                        : death.reason === "priest_holy_water"
                        ? t("deathReasonPriest")
                        : death.reason === "priest_backlash"
                        ? t("deathReasonBacklash")
                        : death.reason === "village_lynch"
                        ? t("deathReasonLynch")
                        : t("deathReasonNight");

                    return (
                      <View
                        key={death.playerId}
                        style={[
                          styles.deathLineRow,
                          { flexDirection: rowDirection, gap: spacing.xs + 2 },
                        ]}
                      >
                        <StorybookIcon
                          name="paw"
                          size={13}
                          color={colors.semantic.error.icon}
                        />
                        <Text
                          style={[
                            type.bodyStrong,
                            {
                              color: colors.semantic.error.text,
                              textAlign,
                              flex: 1,
                            },
                          ]}
                        >
                          {death.playerName} (
                          {role ? localize(role.names) : death.roleId}) —{" "}
                          {reasonLabel}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text
                  style={[
                    type.helper,
                    { color: colors.goldOnSurface, textAlign },
                  ]}
                >
                  {t("peacefulNight")}
                </Text>
              )}

              {gameState.nightResults?.bearResult === "danger" && (
                <Banner
                  variant="warning"
                  message={t("bearWarningNightResult")}
                  tornEdge={false}
                />
              )}
            </View>
          )}

        <NightOrderTimeline assignments={assignments} gameState={gameState} />

        <NightMemoryCard gameState={gameState} />

        {/* Collapsible Living Players Roster */}
        <CollapsibleSectionHeader
          title={t("alivePlayers")}
          count={aliveAssignments.length}
          icon="shield"
          tone="gold"
          expanded={aliveExpanded}
          onToggle={() => setAliveExpanded((prev) => !prev)}
          storybook={storybook}
        />
        {aliveExpanded &&
          (aliveAssignments.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {aliveAssignments.map(renderRosterCard)}
            </View>
          ) : (
            <Text
              style={[
                type.helper,
                { color: colors.inkSecondary, textAlign, paddingVertical: spacing.xs },
              ]}
            >
              {t("noLivingPlayers")}
            </Text>
          ))}

        {/* Collapsible Fallen Players Roster */}
        {deadAssignments.length > 0 && (
          <>
            <CollapsibleSectionHeader
              title={t("deadPlayers")}
              count={deadAssignments.length}
              icon="warning"
              tone="danger"
              expanded={deadExpanded}
              onToggle={() => setDeadExpanded((prev) => !prev)}
              storybook={storybook}
            />
            {deadExpanded && (
              <View style={{ gap: spacing.sm }}>
                {deadAssignments.map(renderRosterCard)}
              </View>
            )}
          </>
        )}

        {/* Collapsible Recent Games / Village Archives */}
        <CollapsibleSectionHeader
          title={t("recentGamesTitle")}
          count={recentGames.length}
          icon="scroll"
          tone="gold"
          expanded={recentExpanded}
          onToggle={() => setRecentExpanded((prev) => !prev)}
          storybook={storybook}
        />

        {recentExpanded && (
          <View style={{ gap: spacing.sm }}>
            <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
              {t("recentGamesSubtitle")}
            </Text>

            {recentGames && recentGames.length > 0 ? (
              recentGames.map((game) => {
                const isCompleted = game.status === "completed";
                const summary = game.summary || {};
                const phaseLabel = isCompleted
                  ? summary.winner === "village"
                    ? t("villageWins")
                    : summary.winner === "werewolf"
                    ? t("werewolvesWin")
                    : t("statusCompleted")
                  : summary.phase === "night-actions" ||
                    summary.phase === "night-intro"
                  ? t("nightPhaseLabel", { number: summary.nightNumber || 1 })
                  : summary.phase === "discussion" || summary.phase === "voting"
                  ? t("dayPhaseLabel", { number: summary.dayNumber || 1 })
                  : t("setupPhaseLabel");

                return (
                  <View
                    key={game.id}
                    style={[
                      styles.recentGameCard,
                      elevation.card,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                        borderWidth: borders.hairline,
                        borderRadius: radii.md,
                        padding: spacing.md,
                        gap: spacing.sm,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.recentTopRow,
                        { flexDirection: rowDirection, gap: spacing.sm },
                      ]}
                    >
                      <StatusChip
                        label={
                          isCompleted
                            ? t("statusCompleted")
                            : t("statusInProgress")
                        }
                        tone={isCompleted ? "success" : "village"}
                        icon={isCompleted ? "check" : "moon"}
                      />

                      <Text
                        style={[
                          type.caption,
                          styles.recentTimestamp,
                          { color: colors.inkMuted },
                        ]}
                      >
                        {formatGameTimestamp(game.updatedAt || game.createdAt)}
                      </Text>

                      <Pressable
                        onPress={() => setGameToDelete(game.id)}
                        accessibilityRole="button"
                        accessibilityLabel={t("deleteGameSession")}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.deleteIconButton,
                          {
                            minWidth: spacing.touchMin,
                            minHeight: spacing.touchMin,
                            borderRadius: radii.sm,
                            backgroundColor: pressed
                              ? colors.semantic.error.bg
                              : "transparent",
                          },
                        ]}
                      >
                        <StorybookIcon
                          name="trash"
                          size={16}
                          color={colors.semantic.error.icon}
                        />
                      </Pressable>
                    </View>

                    <View
                      style={[
                        styles.recentBodyRow,
                        { flexDirection: rowDirection, gap: spacing.sm },
                      ]}
                    >
                      <View style={styles.recentInfoColumn}>
                        <Text
                          style={[
                            type.cardTitle,
                            { color: colors.inkPrimary, textAlign },
                          ]}
                        >
                          {summary.playerCount || 8} {t("players")} ·{" "}
                          {summary.gameMode === "narrator"
                            ? t("modeNarrator")
                            : t("modePassAndPlay")}
                        </Text>
                        <Text
                          style={[
                            type.caption,
                            {
                              color: isCompleted
                                ? colors.semantic.success.text
                                : colors.goldInk,
                              textAlign,
                            },
                          ]}
                        >
                          {phaseLabel}
                        </Text>
                      </View>

                      <SealButton
                        label={isCompleted ? t("reviewGame") : t("resumeGame")}
                        icon={isCompleted ? "scroll" : "sparkles"}
                        onPress={() =>
                          isCompleted
                            ? handleReviewGame(game)
                            : handleResumeGame(game)
                        }
                        variant={isCompleted ? "secondary" : "primary"}
                        size="compact"
                        style={styles.recentActionButton}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
                {t("noRecentGames")}
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Pinned Storybook Footer */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.divider,
            borderTopWidth: borders.hairline,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
            gap: spacing.xs + 2,
          },
        ]}
      >
        <View
          style={[
            styles.footerSecondaryRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <SealButton
            label={t("secretWord")}
            icon="lock"
            onPress={() => navigation.navigate("SecretWord")}
            variant="secondary"
            size="compact"
            style={styles.footerHalfBtn}
          />
          <SealButton
            label={t("returnToMainMenu")}
            icon="arrowBack"
            onPress={() => setMainMenuVisible(true)}
            variant="secondary"
            size="compact"
            style={styles.footerHalfBtn}
          />
        </View>
        <SealButton
          label={t("startNewDistribution")}
          icon="swords"
          onPress={() => setNewDistributionVisible(true)}
          variant="primary"
          size="regular"
          style={styles.fullWidth}
        />
      </View>

      <Dialog
        visible={newDistributionVisible}
        title={t("newDistributionConfirmTitle")}
        body={t("newDistributionConfirmBody")}
        confirmLabel={t("startNewDistribution")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={confirmNewDistribution}
        onCancel={() => setNewDistributionVisible(false)}
      />

      <Dialog
        visible={mainMenuVisible}
        title={t("mainMenuConfirmTitle")}
        body={t("mainMenuConfirmBody")}
        confirmLabel={t("returnToMainMenu")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={confirmMainMenu}
        onCancel={() => setMainMenuVisible(false)}
      />

      <Dialog
        visible={Boolean(gameToDelete)}
        title={t("deleteGameConfirmTitle")}
        body={t("deleteGameConfirmBody")}
        confirmLabel={t("deleteGameSession")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={handleConfirmDeleteGame}
        onCancel={() => setGameToDelete(null)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  roster: {
    flex: 1,
    minHeight: 0,
  },
  rosterContent: {
    flexGrow: 1,
  },
  headerCard: {
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  headerMedallion: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  centeredText: {
    textAlign: "center",
  },
  fullWidth: {
    width: "100%",
  },
  nightResultsBox: {
    width: "100%",
  },
  nightResultsHeader: {
    alignItems: "center",
  },
  deathLineRow: {
    alignItems: "center",
  },
  sectionHeaderRow: {
    alignItems: "center",
  },
  sectionIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  sectionLine: {
    flex: 1,
    height: 1,
  },
  playerCard: {
    width: "100%",
  },
  playerRowPressed: {
    opacity: 0.88,
  },
  deadPlayerRow: {
    opacity: 0.78,
  },
  playerTopSection: {
    alignItems: "flex-start",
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
  playerInfoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  nameStatusRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  playerName: {
    flex: 1,
    minWidth: 0,
  },
  badgeGroupRow: {
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 2,
  },
  temporaryChip: {
    borderStyle: "dashed",
  },
  deathReasonBox: {
    alignItems: "center",
    marginTop: 2,
  },
  playerActions: {
    width: "100%",
  },
  actionButtonRow: {
    flexWrap: "wrap",
  },
  actionButton: {
    minWidth: 118,
  },
  trackNoteRow: {
    alignItems: "center",
  },
  abilities: {
    width: "100%",
  },
  recentGameCard: {
    width: "100%",
  },
  recentTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  recentTimestamp: {
    flex: 1,
    textAlign: "center",
  },
  deleteIconButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  recentBodyRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  recentInfoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  recentActionButton: {
    minWidth: 108,
  },
  footer: {
    flexShrink: 0,
  },
  footerSecondaryRow: {
    width: "100%",
  },
  footerHalfBtn: {
    flex: 1,
    minWidth: 0,
  },
});
