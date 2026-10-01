import { ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";
import { getRoleDefinition } from "./roleRegistry.js";

export const DEFAULT_NIGHT_ORDER = [
  "cupid",
  "bear",
  "wildChild",
  "doctor",
  "threeFaced",
  "werewolf",
  "blackWolf",
  "mysticWolf",
  "seer",
  "fox",
  "witch",
  "raven",
];

export function getEligibleNightActions(gameState, nightOrder = DEFAULT_NIGHT_ORDER) {
  const { nightNumber, players, roleState } = gameState;
  const livingPlayers = players.filter((p) => p.alive);

  const eligibleActions = [];

  for (const roleId of nightOrder) {
    const roleDef = getRoleDefinition(roleId);
    const nightAction = roleDef.nightAction;
    if (!nightAction) continue;

    // 1. Availability by night number
    if (
      nightAction.availability === NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY &&
      nightNumber !== 1
    ) {
      continue;
    }
    if (
      nightAction.availability === NIGHT_AVAILABILITY.SUBSEQUENT_NIGHTS_ONLY &&
      nightNumber <= 1
    ) {
      continue;
    }

    // 2. Are there living players with this role?
    const livingWithRole = livingPlayers.filter((p) => p.roleId === roleId);
    if (livingWithRole.length === 0) {
      continue;
    }

    // 3. Role-specific ability availability checks
    if (roleId === "witch") {
      const witchState = roleState?.witch;
      const hasHealing = (witchState?.healingPotions ?? 1) > 0;
      const hasPoison = (witchState?.poisonPotions ?? 1) > 0;
      if (!hasHealing && !hasPoison) {
        // No potions left, skip Witch
        continue;
      }
    }

    if (roleId === "fox") {
      const foxState = roleState?.fox;
      const uses = foxState?.usesRemaining ?? 2;
      if (uses <= 0) {
        // No uses left, skip Fox
        continue;
      }
    }

    if (roleId === "threeFaced") {
      const cycleIndex = (nightNumber - 1) % 3;
      if (cycleIndex === 2) {
        // Witch night for Three-Faced
        const tfState = roleState?.threeFaced;
        const hasHealing = (tfState?.healingPotions ?? 1) > 0;
        const hasPoison = (tfState?.poisonPotions ?? 1) > 0;
        if (!hasHealing && !hasPoison) {
          continue;
        }
      }
    }

    eligibleActions.push({
      roleId,
      actionType: nightAction.actionType,
      isTeamAction: !!nightAction.isTeamAction,
      playerIds: livingWithRole.map((p) => p.id),
      order: nightAction.order ?? 99,
    });
  }

  return eligibleActions;
}
