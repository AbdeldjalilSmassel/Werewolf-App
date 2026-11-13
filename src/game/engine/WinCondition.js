import { WINNERS, TEAMS } from "./constants.js";
import { getPlayerTeam } from "./roleRegistry.js";
import { PLAYER_STATUS, hasStatus } from "./PlayerStatusSystem.js";

/**
 * Counts living werewolves and village-side members.
 * Dead players are strictly excluded.
 * Only living players are counted.
 */
export function getLivingTeamCounts(players = []) {
  const livingPlayers = players.filter((p) => p.alive);
  const livingWerewolves = livingPlayers.filter(
    (p) => getPlayerTeam(p) === TEAMS.WEREWOLF,
  );
  const livingVillagers = livingPlayers.filter(
    (p) => getPlayerTeam(p) !== TEAMS.WEREWOLF,
  );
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
 * Validates initial setup composition against win conditions.
 * Prevents starting games where a victory condition is already satisfied.
 */
export function checkInitialComposition({ werewolfCount, villagerCount }) {
  if (werewolfCount < 1) {
    return {
      valid: false,
      code: "NO_WEREWOLF",
      reason: "No werewolves configured.",
    };
  }

  if (werewolfCount >= villagerCount || (werewolfCount === 1 && villagerCount <= 2)) {
    return {
      valid: false,
      code: "WOLVES_ALREADY_WIN",
      winner: WINNERS.WEREWOLF,
      reason: "Werewolves already satisfy their victory condition with this composition.",
    };
  }

  return {
    valid: true,
    code: null,
    winner: null,
    reason: null,
  };
}

export function checkWinCondition(gameStateOrPlayers) {
  const players = Array.isArray(gameStateOrPlayers)
    ? gameStateOrPlayers
    : gameStateOrPlayers?.players || [];
  const lovers = Array.isArray(gameStateOrPlayers)
    ? null
    : gameStateOrPlayers?.lovers;

  const {
    livingPlayers,
    werewolfCount,
    villagerCount,
  } = getLivingTeamCounts(players);

  // 1. Draw if all are dead
  if (livingPlayers.length === 0) {
    return {
      ended: true,
      winner: WINNERS.DRAW,
      reason: "All players have perished.",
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

  // 3. Village Victory: All werewolves eliminated
  if (werewolfCount === 0) {
    return {
      ended: true,
      winner: WINNERS.VILLAGE,
      reason: "All werewolves have been eliminated.",
    };
  }

  // 4. Werewolf Victory: Parity (werewolves >= villagers)
  if (werewolfCount >= villagerCount) {
    return {
      ended: true,
      winner: WINNERS.WEREWOLF,
      reason: "Werewolves have reached parity with the village.",
    };
  }

  // Game continues
  return {
    ended: false,
    winner: null,
    reason: null,
  };
}
