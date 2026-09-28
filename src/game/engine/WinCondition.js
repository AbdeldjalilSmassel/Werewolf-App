import { WINNERS, TEAMS } from "./constants.js";
import { getPlayerTeam } from "./roleRegistry.js";

export function checkWinCondition(gameState) {
  const livingPlayers = gameState.players.filter((p) => p.alive);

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
  if (
    livingPlayers.length === 2 &&
    gameState.lovers &&
    gameState.lovers.length === 2
  ) {
    const [loverA, loverB] = gameState.lovers;
    const livingIds = new Set(livingPlayers.map((p) => p.id));
    if (livingIds.has(loverA) && livingIds.has(loverB)) {
      return {
        ended: true,
        winner: WINNERS.LOVERS,
        reason: "The lovers are the sole survivors.",
      };
    }
  }

  const livingWerewolves = livingPlayers.filter(
    (p) => getPlayerTeam(p) === TEAMS.WEREWOLF,
  );
  const livingVillagers = livingPlayers.filter(
    (p) => getPlayerTeam(p) !== TEAMS.WEREWOLF,
  );

  // 3. Village Victory: All werewolves eliminated
  if (livingWerewolves.length === 0) {
    return {
      ended: true,
      winner: WINNERS.VILLAGE,
      reason: "All werewolves have been eliminated.",
    };
  }

  // 4. Werewolf Victory: Parity (werewolves >= villagers)
  if (livingWerewolves.length >= livingVillagers.length) {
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
