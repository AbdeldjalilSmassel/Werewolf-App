import { WINNERS, TEAMS } from "./constants.js";
import { getActualRole, getPlayerTeam, getRoleDefinition } from "./roleRegistry.js";
import { PLAYER_STATUS, hasStatus } from "./PlayerStatusSystem.js";
import {
  DEFAULT_WOLF_WIN_CONDITION,
  WOLF_WIN_CONDITIONS,
  normalizeWolfWinCondition,
} from "./winConditionConfig.js";

/**
 * Computes the starting count of Werewolf-team players in the dealt roster.
 * Alpha Wolf counts as 1 wolf (no extra +1); Wild Child and uninfected/untransformed
 * Village/Neutral roles count as 0. Works safely even on mid-game snapshots after
 * infections or transformations because it checks each player's initial role.
 */
export function computeInitialWolfCount(players = []) {
  if (!Array.isArray(players)) return 0;
  return players.filter((p) => {
    const initialRoleId = getActualRole(p);
    if (initialRoleId) {
      const def = getRoleDefinition(initialRoleId);
      if (def?.team === TEAMS.WEREWOLF) return true;
      if (def?.team && def.team !== TEAMS.WEREWOLF) return false;
    }
    return !p?.infected && !p?.transformed && p?.team === TEAMS.WEREWOLF;
  }).length;
}

/**
 * Determines whether a living player belongs to the Werewolf team for victory counting.
 * Includes infected players and transformed Wild Child alongside base wolf roles.
 */
function isLivingWolf(player, gameState = null) {
  if (!player) return false;
  return (
    getPlayerTeam(player) === TEAMS.WEREWOLF ||
    Boolean(player.infected) ||
    Boolean(player.transformed) ||
    hasStatus(player, PLAYER_STATUS.INFECTED, gameState) ||
    hasStatus(player, PLAYER_STATUS.TRANSFORMED, gameState)
  );
}

/**
 * Counts living Werewolf-team players vs all other living players (Village + Neutral).
 * Dead players are strictly excluded.
 */
export function getLivingTeamCounts(players = [], gameState = null) {
  const livingPlayers = players.filter((p) => p.alive);
  const livingWerewolves = livingPlayers.filter((p) => isLivingWolf(p, gameState));
  const livingVillagers = livingPlayers.filter((p) => !isLivingWolf(p, gameState));
  return {
    livingPlayers,
    livingWerewolves,
    livingVillagers,
    werewolfCount: livingWerewolves.length,
    villagerCount: livingVillagers.length,
    totalLiving: livingPlayers.length,
  };
}

/**
 * Option 1 (Default — Parity): Werewolves win when living Wolves >= living Villagers,
 * OR (when `parityAllow1v2Win !== false`, default) when exactly 1 Wolf and 2 Villagers remain.
 */
export function checkParityWin({ werewolfCount, villagerCount, parityAllow1v2Win = true }) {
  if (werewolfCount <= 0) return false;
  if (werewolfCount >= villagerCount) return true;
  return parityAllow1v2Win !== false && werewolfCount === 1 && villagerCount === 2;
}

/**
 * Option 2 (Total elimination): Werewolves win only when all non-wolves are dead.
 */
export function checkTotalEliminationWin({ werewolfCount, villagerCount }) {
  return werewolfCount > 0 && villagerCount === 0;
}

/**
 * Option 3 (Initial count): Werewolves win when living non-wolves <= initialWolfCount,
 * AND at least one Wolf is still alive.
 */
export function checkInitialCountWin({ werewolfCount, villagerCount, initialWolfCount }) {
  if (werewolfCount <= 0) return false;
  const threshold = Math.max(0, Number(initialWolfCount) || 0);
  return villagerCount <= threshold;
}

function evaluateWolfVictory({
  werewolfCount,
  villagerCount,
  initialWolfCount,
  wolfWinCondition,
  parityAllow1v2Win = true,
}) {
  const mode = normalizeWolfWinCondition(wolfWinCondition || DEFAULT_WOLF_WIN_CONDITION);
  switch (mode) {
    case WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION:
      return checkTotalEliminationWin({ werewolfCount, villagerCount });
    case WOLF_WIN_CONDITIONS.INITIAL_COUNT:
      return checkInitialCountWin({ werewolfCount, villagerCount, initialWolfCount });
    case WOLF_WIN_CONDITIONS.PARITY:
    default:
      return checkParityWin({ werewolfCount, villagerCount, parityAllow1v2Win });
  }
}

/**
 * Validates initial setup composition against the chosen Werewolf win condition.
 * Prevents starting games where a victory condition is already satisfied on Turn 0.
 */
export function checkInitialComposition({
  werewolfCount,
  villagerCount,
  wolfWinCondition,
}) {
  if (werewolfCount < 1) {
    return {
      valid: false,
      code: "NO_WEREWOLF",
      reason: "No werewolves configured.",
    };
  }

  const mode = normalizeWolfWinCondition(wolfWinCondition || DEFAULT_WOLF_WIN_CONDITION);
  let alreadyWins = false;

  if (mode === WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION) {
    alreadyWins = villagerCount === 0;
  } else if (mode === WOLF_WIN_CONDITIONS.INITIAL_COUNT) {
    // At game start, initialWolfCount === werewolfCount
    alreadyWins = villagerCount <= werewolfCount;
  } else {
    alreadyWins = checkParityWin({ werewolfCount, villagerCount }) || (werewolfCount === 1 && villagerCount <= 2);
  }

  if (alreadyWins) {
    return {
      valid: false,
      code: "WOLVES_ALREADY_WIN",
      winner: WINNERS.WEREWOLF,
      wolfWinCondition: mode,
      reason: "Too many Werewolves for this win condition. Add Villagers or remove Werewolves.",
    };
  }

  return {
    valid: true,
    code: null,
    winner: null,
    wolfWinCondition: mode,
    reason: null,
  };
}

export function checkWinCondition(gameStateOrPlayers) {
  const isStateObject = Boolean(gameStateOrPlayers && !Array.isArray(gameStateOrPlayers));
  const players = isStateObject
    ? gameStateOrPlayers?.players || []
    : gameStateOrPlayers || [];
  const lovers = isStateObject ? gameStateOrPlayers?.lovers : null;

  const {
    livingPlayers,
    livingWerewolves,
    werewolfCount,
    villagerCount,
  } = getLivingTeamCounts(players, isStateObject ? gameStateOrPlayers : null);

  // 1. Draw if all are dead
  if (livingPlayers.length === 0) {
    return {
      ended: true,
      winner: WINNERS.DRAW,
      reason: "All players have perished.",
    };
  }

  // 1b. Jester immediate solo victory when lynched by the village (unless infected)
  if (isStateObject && gameStateOrPlayers?.jesterWonId) {
    return {
      ended: true,
      winner: WINNERS.JESTER,
      winnerPlayerId: gameStateOrPlayers.jesterWonId,
      reason: "The Jester tricked the village into voting them out.",
    };
  }

  // 2. Lovers Victory check:
  // If exactly 2 players are alive and they are lovers
  if (livingPlayers.length === 2) {
    const livingIds = new Set(livingPlayers.map((p) => p.id));
    const hasLegacyLovers =
      lovers &&
      lovers.length === 2 &&
      livingIds.has(lovers[0]) &&
      livingIds.has(lovers[1]);
    const hasStatusLovers = livingPlayers.every((p) =>
      hasStatus(p, PLAYER_STATUS.LOVER, gameStateOrPlayers),
    );
    if (hasLegacyLovers || hasStatusLovers) {
      return {
        ended: true,
        winner: WINNERS.LOVERS,
        reason: "The lovers are the sole survivors.",
      };
    }
  }

  // 3. Village Victory (priority check): All werewolves eliminated
  if (werewolfCount === 0) {
    return {
      ended: true,
      winner: WINNERS.VILLAGE,
      reason: "All werewolves have been eliminated.",
    };
  }

  // 4. Werewolf Victory according to configured win condition option
  const wolfWinCondition = normalizeWolfWinCondition(
    isStateObject ? gameStateOrPlayers : DEFAULT_WOLF_WIN_CONDITION,
  );
  const parityAllow1v2Win = isStateObject
    ? gameStateOrPlayers?.settings?.parityAllow1v2Win !== false
    : true;
  const initialWolfCount =
    isStateObject &&
    typeof gameStateOrPlayers.initialWolfCount === "number" &&
    Number.isFinite(gameStateOrPlayers.initialWolfCount)
      ? gameStateOrPlayers.initialWolfCount
      : computeInitialWolfCount(players);

  if (
    evaluateWolfVictory({
      werewolfCount,
      villagerCount,
      initialWolfCount,
      wolfWinCondition,
      parityAllow1v2Win,
    })
  ) {
    // White Wolf solo win if they are the last living wolf when wolves win
    if (livingWerewolves.length === 1 && livingWerewolves[0].roleId === "whiteWolf") {
      return {
        ended: true,
        winner: WINNERS.WHITE_WOLF,
        winnerPlayerId: livingWerewolves[0].id,
        reason: "The White Wolf is the last wolf standing.",
      };
    }
    return {
      ended: true,
      winner: WINNERS.WEREWOLF,
      reason: "Werewolves have satisfied their victory condition.",
    };
  }

  // Game continues
  return {
    ended: false,
    winner: null,
    reason: null,
  };
}
