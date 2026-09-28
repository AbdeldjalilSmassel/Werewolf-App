import { ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";
import { getRoleDefinition } from "./roleRegistry.js";

export const DEFAULT_NIGHT_ORDER = [
  "cupid",
  "doctor",
  "werewolf",
  "seer",
  "witch",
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
