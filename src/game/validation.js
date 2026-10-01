import { countAssignedRoles } from "./distribution.js";
import { CATEGORIES, CONFIGURABLE_ROLES } from "../data/roles.js";
import { checkInitialComposition } from "./engine/WinCondition.js";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 40;

// Validates a game setup configuration and returns a plain result
// object. Error entries carry a `code` plus any `params` needed to
// render a localized message, keeping this file free of UI strings.
export function validateSetup({
  playerCount,
  roleQuantities,
  collectPlayerNames = false,
  playerNames = [],
}) {
  const errors = [];
  const count = Number(playerCount) || 0;
  const assigned = countAssignedRoles(roleQuantities);
  const remainingVillagers = count - assigned;

  if (!count || count < MIN_PLAYERS) {
    errors.push({ code: "MIN_PLAYERS", params: { min: MIN_PLAYERS } });
  } else if (count > MAX_PLAYERS) {
    errors.push({ code: "MAX_PLAYERS", params: { max: MAX_PLAYERS } });
  }

  if (count > 0 && assigned > count) {
    errors.push({
      code: "TOO_MANY_ROLES",
      params: { assigned, players: count, over: assigned - count },
    });
  }

  const werewolfCount = CONFIGURABLE_ROLES.filter(
    (role) => role.category === CATEGORIES.WEREWOLF,
  ).reduce(
    (sum, role) =>
      sum +
      Math.max(0, Math.floor((roleQuantities && roleQuantities[role.id]) || 0)),
    0,
  );

  const villagerCount = Math.max(0, count - werewolfCount);
  const compositionCheck = checkInitialComposition({ werewolfCount, villagerCount });
  if (!compositionCheck.valid) {
    if (compositionCheck.code === "NO_WEREWOLF") {
      errors.push({ code: "NO_WEREWOLF" });
    } else {
      errors.push({
        code: compositionCheck.code,
        params: {
          werewolfCount,
          villagerCount,
          reason: compositionCheck.reason,
        },
      });
    }
  }

  if (collectPlayerNames) {
    const names = Array.from({ length: count }, (_, index) =>
      String(playerNames[index] || "").trim(),
    );
    if (names.some((name) => !name)) {
      errors.push({ code: "PLAYER_NAMES_REQUIRED" });
    } else {
      const uniqueNames = new Set(
        names.map((name) => name.toLocaleLowerCase()),
      );
      if (uniqueNames.size !== names.length) {
        errors.push({ code: "PLAYER_NAMES_DUPLICATE" });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    assigned,
    remainingVillagers: Math.max(0, remainingVillagers),
  };
}
