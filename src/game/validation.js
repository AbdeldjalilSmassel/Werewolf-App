import { countAssignedRoles } from "./distribution.js";
import { CATEGORIES, CONFIGURABLE_ROLES, FALLBACK_ROLE, getMaxQuantityForRole, getRoleById } from "../data/roles.js";
import { checkInitialComposition } from "./engine/WinCondition.js";
import { normalizeWolfWinCondition } from "./engine/winConditionConfig.js";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 40;
export const ASSIGNMENT_MODES = {
  RANDOM: "random",
  MANUAL: "manual",
};

// Derives a { roleId: quantity } map for configurable roles from an array of role IDs.
export function deriveRoleQuantitiesFromManualIds(manualRoleIds = [], playerCount = 0) {
  const quantities = {};
  const count = Math.max(0, Number(playerCount) || manualRoleIds.length);
  for (let i = 0; i < count; i += 1) {
    const roleId = manualRoleIds[i];
    if (!roleId) continue;
    const role = getRoleById(roleId);
    if (role && !role.isFallback) {
      quantities[role.id] = (quantities[role.id] || 0) + 1;
    }
  }
  return quantities;
}

// Validates a game setup configuration and returns a plain result
// object. Error entries carry a `code` plus any `params` needed to
// render a localized message, keeping this file free of UI strings.
export function validateSetup({
  playerCount,
  roleQuantities,
  collectPlayerNames = false,
  playerNames = [],
  mayorOption,
  settings,
  wolfWinCondition,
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

  const mayorCount = Math.max(0, Math.floor((roleQuantities && roleQuantities.mayor) || 0));
  if (mayorOption === "elected" && mayorCount > 0) {
    errors.push({ code: "MAYOR_ROLE_DISALLOWED" });
  }
  if (mayorOption === "role" && mayorCount === 0) {
    errors.push({ code: "MAYOR_ROLE_REQUIRED" });
  }
  if (mayorCount > 1) {
    errors.push({ code: "MAYOR_MAX_EXCEEDED" });
  }

  for (const role of CONFIGURABLE_ROLES) {
    if (role.id === "mayor") continue;
    const cap = getMaxQuantityForRole(role.id);
    const qty = Math.max(0, Math.floor((roleQuantities && roleQuantities[role.id]) || 0));
    if (Number.isFinite(cap) && qty > cap) {
      errors.push({
        code: "ROLE_MAX_EXCEEDED",
        params: { roleId: role.id, max: cap, count: qty },
      });
    }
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
  const resolvedWinCondition = normalizeWolfWinCondition(
    wolfWinCondition !== undefined ? wolfWinCondition : settings,
  );
  const compositionCheck = checkInitialComposition({
    werewolfCount,
    villagerCount,
    wolfWinCondition: resolvedWinCondition,
  });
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

// Validates narrator-controlled manual role assignments where each player slot
// (0 .. playerCount - 1) must have a unique name and a valid role card assigned,
// and the resulting composition must satisfy all standard game rules.
export function validateManualAssignments({
  playerCount,
  playerNames = [],
  manualRoleIds = [],
  mayorOption,
  settings,
  wolfWinCondition,
}) {
  const errors = [];
  const count = Number(playerCount) || 0;

  if (!count || count < MIN_PLAYERS) {
    errors.push({ code: "MIN_PLAYERS", params: { min: MIN_PLAYERS } });
  } else if (count > MAX_PLAYERS) {
    errors.push({ code: "MAX_PLAYERS", params: { max: MAX_PLAYERS } });
  }

  const names = Array.from({ length: count }, (_, index) =>
    String(playerNames[index] || "").trim(),
  );
  if (names.some((name) => !name)) {
    errors.push({ code: "PLAYER_NAMES_REQUIRED" });
  } else {
    const uniqueNames = new Set(names.map((name) => name.toLocaleLowerCase()));
    if (uniqueNames.size !== names.length) {
      errors.push({ code: "PLAYER_NAMES_DUPLICATE" });
    }
  }

  let assignedCount = 0;
  let werewolfCount = 0;
  let villagerCount = 0;

  for (let i = 0; i < count; i += 1) {
    const roleId = manualRoleIds[i];
    const role = roleId ? getRoleById(roleId) : null;
    if (role) {
      assignedCount += 1;
      if (role.category === CATEGORIES.WEREWOLF) {
        werewolfCount += 1;
      } else {
        villagerCount += 1;
      }
    }
  }

  const mayorCount = manualRoleIds.slice(0, count).filter((id) => id === "mayor").length;
  if (mayorOption === "elected" && mayorCount > 0) {
    errors.push({ code: "MAYOR_ROLE_DISALLOWED" });
  }
  if (mayorOption === "role" && mayorCount === 0) {
    errors.push({ code: "MAYOR_ROLE_REQUIRED" });
  }
  if (mayorCount > 1) {
    errors.push({ code: "MAYOR_MAX_EXCEEDED" });
  }

  const manualCounts = deriveRoleQuantitiesFromManualIds(manualRoleIds, count);
  for (const role of CONFIGURABLE_ROLES) {
    if (role.id === "mayor") continue;
    const cap = getMaxQuantityForRole(role.id);
    const qty = Math.max(0, Math.floor(manualCounts[role.id] || 0));
    if (Number.isFinite(cap) && qty > cap) {
      errors.push({
        code: "ROLE_MAX_EXCEEDED",
        params: { roleId: role.id, max: cap, count: qty },
      });
    }
  }

  const unassignedCount = Math.max(0, count - assignedCount);
  if (unassignedCount > 0) {
    errors.push({
      code: "UNASSIGNED_PLAYERS",
      params: { unassigned: unassignedCount, assigned: assignedCount, players: count },
    });
  } else if (count >= MIN_PLAYERS) {
    const resolvedWinCondition = normalizeWolfWinCondition(
      wolfWinCondition !== undefined ? wolfWinCondition : settings,
    );
    const compositionCheck = checkInitialComposition({
      werewolfCount,
      villagerCount,
      wolfWinCondition: resolvedWinCondition,
    });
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
  }

  return {
    valid: errors.length === 0,
    errors,
    assignedCount,
    unassignedCount,
    werewolfCount,
    villagerCount,
    roleQuantities: deriveRoleQuantitiesFromManualIds(manualRoleIds, count),
  };
}

// Reconciles manual role assignments against a configured setup so that:
// 1. Array length matches setup.playerCount.
// 2. Roles assigned to players exist in the configured role pool (including fallback villagers).
// 3. No role is assigned more times than its configured quantity in that setup session.
// Any invalid or excess assignment is reset to null without losing valid assignments.
export function reconcileManualAssignments(manualRoleIds, setup) {
  if (!setup) return [];
  const count = Number(setup.playerCount) || 0;
  const configuredPool = { ...(setup.roleQuantities || {}) };
  const assignedRolesCount = countAssignedRoles(configuredPool);
  const remainingVillagers = Math.max(0, count - assignedRolesCount);
  const fallbackId = FALLBACK_ROLE?.id || "villager";
  if (remainingVillagers > 0) {
    configuredPool[fallbackId] = (configuredPool[fallbackId] || 0) + remainingVillagers;
  }

  const used = {};
  return Array.from({ length: count }, (_, idx) => {
    const roleId = manualRoleIds?.[idx];
    if (!roleId) return null;
    const maxAllowed = configuredPool[roleId] || 0;
    const currentUsed = used[roleId] || 0;
    if (currentUsed < maxAllowed) {
      used[roleId] = currentUsed + 1;
      return roleId;
    }
    return null;
  });
}

// Fills unassigned seats with the fallback role ("villager") ONLY up to the
// quantity of villagers available in the setup pool that have not yet been assigned.
// Never creates more villagers than the setup allows.
export function fillRemainingWithVillagers(manualRoleIds = [], setup = {}) {
  const count = Number(setup?.playerCount) || 0;
  const current = Array.from(
    { length: count },
    (_, idx) => manualRoleIds?.[idx] || null,
  );

  const fallbackId = FALLBACK_ROLE?.id || "villager";
  const roleQuantities = setup?.roleQuantities || {};
  const assignedSpecialCount = countAssignedRoles(roleQuantities);
  const backfilledVillagers = Math.max(0, count - assignedSpecialCount);
  const totalVillagersInPool =
    Math.max(0, Math.floor(Number(roleQuantities[fallbackId]) || 0)) +
    backfilledVillagers;

  const alreadyAssignedVillagers = current.filter(
    (roleId) => roleId === fallbackId,
  ).length;

  const availableToFill = Math.max(
    0,
    totalVillagersInPool - alreadyAssignedVillagers,
  );

  let filledCount = 0;
  const nextManualRoleIds = current.map((roleId) => {
    if (!roleId && filledCount < availableToFill) {
      filledCount += 1;
      return fallbackId;
    }
    return roleId;
  });

  const remainingUnassigned = nextManualRoleIds.filter((roleId) => !roleId).length;

  return {
    manualRoleIds: nextManualRoleIds,
    filledCount,
    remainingUnassigned,
    availableBeforeFill: availableToFill,
  };
}
// Roles that require a human narrator (e.g. peeking during the wolf phase,
// or stealing another player's role privately on Night 1).
export const NARRATOR_ONLY_ROLES = new Set(["littleGirl", "thief"]);

export function isRoleLockedInGameMode(roleId, gameMode) {
  return gameMode === "pass_and_play" && NARRATOR_ONLY_ROLES.has(roleId);
}

// Removes narrator-only roles when switching into Pass & Play mode.
export function stripNarratorOnlyRoles(setup) {
  if (!setup) return { setup, removedRoleIds: [] };
  const nextRoles = { ...(setup.roleQuantities || {}) };
  const removedRoleIds = [];
  for (const roleId of NARRATOR_ONLY_ROLES) {
    const qty = Math.max(0, Math.floor(Number(nextRoles[roleId]) || 0));
    const inManual =
      Array.isArray(setup.manualRoleIds) && setup.manualRoleIds.includes(roleId);
    if (qty > 0 || inManual) {
      removedRoleIds.push(roleId);
    }
    delete nextRoles[roleId];
  }
  if (removedRoleIds.length === 0) {
    return { setup, removedRoleIds };
  }
  const nextSetup = {
    ...setup,
    roleQuantities: nextRoles,
  };
  return {
    setup: {
      ...nextSetup,
      manualRoleIds: reconcileManualAssignments(setup.manualRoleIds, nextSetup),
    },
    removedRoleIds,
  };
}

// Clamps a role quantity against per-role caps (e.g. max 1 Mayor), Option 1 lock,
// and Pass & Play narrator-only role locks.
export function clampRoleQuantity(
  roleId,
  quantity,
  mayorOption = "elected",
  gameMode = null,
) {
  const normalized = Math.max(0, Math.floor(Number(quantity) || 0));
  if (roleId === "mayor" && mayorOption !== "role") {
    return 0;
  }
  if (isRoleLockedInGameMode(roleId, gameMode)) {
    return 0;
  }
  const cap = getMaxQuantityForRole(roleId);
  return Number.isFinite(cap) ? Math.min(normalized, cap) : normalized;
}

// Applies a Mayor mode switch:
// - Switching to Option 1 ("elected") removes any Mayor role while preserving other roles.
// - Switching to Option 2 ("role") enforces 1 Mayor by replacing 1 Villager if available,
//   or preserves special roles without dropping any when no Villager slot exists.
export function applyMayorOptionToSetup(setup, option) {
  const nextOption = option === "role" ? "role" : "elected";
  if (!setup) return { setup, mayorRemoved: false, mayorBlockedNoVillager: false };
  if (setup.mayorOption === nextOption) {
    return { setup, mayorRemoved: false, mayorBlockedNoVillager: false };
  }

  const nextRoles = { ...(setup.roleQuantities || {}) };
  if (nextOption === "elected") {
    const hadMayor =
      (Number(nextRoles.mayor) || 0) > 0 ||
      (Array.isArray(setup.manualRoleIds) && setup.manualRoleIds.includes("mayor"));
    delete nextRoles.mayor;
    const nextSetup = {
      ...setup,
      mayorOption: "elected",
      roleQuantities: nextRoles,
    };
    return {
      setup: {
        ...nextSetup,
        manualRoleIds: reconcileManualAssignments(setup.manualRoleIds, nextSetup),
      },
      mayorRemoved: hadMayor,
      mayorBlockedNoVillager: false,
    };
  }

  const currentMayor = Math.max(0, Math.floor(Number(nextRoles.mayor) || 0));
  let mayorBlockedNoVillager = false;
  if (currentMayor >= 1) {
    nextRoles.mayor = 1;
  } else {
    const rolesWithoutMayor = { ...nextRoles };
    delete rolesWithoutMayor.mayor;
    const assignedWithoutMayor = countAssignedRoles(rolesWithoutMayor);
    const availableVillagers = Math.max(0, (setup.playerCount || 0) - assignedWithoutMayor);
    if (availableVillagers >= 1) {
      nextRoles.mayor = 1;
    } else {
      delete nextRoles.mayor;
      mayorBlockedNoVillager = true;
    }
  }

  const nextSetup = {
    ...setup,
    mayorOption: "role",
    roleQuantities: nextRoles,
  };
  return {
    setup: {
      ...nextSetup,
      manualRoleIds: reconcileManualAssignments(setup.manualRoleIds, nextSetup),
    },
    mayorRemoved: false,
    mayorBlockedNoVillager,
  };
}
