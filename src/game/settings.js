// ---------------------------------------------------------------------------
// Pre-Game Settings definitions, defaults, and role visibility rules
// Pure JavaScript logic (no React / React Native dependencies)
// ---------------------------------------------------------------------------

import {
  DEFAULT_WOLF_WIN_CONDITION,
  WOLF_WIN_CONDITIONS,
  normalizeWolfWinCondition,
} from "./engine/winConditionConfig.js";

export { WOLF_WIN_CONDITIONS, DEFAULT_WOLF_WIN_CONDITION };

export const MAYOR_OPTIONS = {
  ELECTED: "elected",
  ROLE: "role",
};

export const DEFAULT_GAME_SETTINGS = {
  witchVictimInfo: "full", // "full" | "partial"
  deathRoleReveal: "role", // "none" | "role" | "allegiance"
  voteTiePolicy: "revote", // "no_elimination" | "revote" | "random"
  wolvesCanTargetOwnTeam: true, // true | false
  seerResultAnnouncement: "announced", // "announced" | "only_seer"
  foxResultAnnouncement: "announced", // "announced" | "only_fox"
  bearWarningAnnouncement: "announced", // "announced" | "only_bear"
  mysticWolfRevealAnnouncement: "announced", // "announced" | "only_mystic_wolf"
  detectiveResultAnnouncement: "announced", // "announced" | "only_detective"
  detectiveNeutralTeamRule: "with_village", // "with_village" | "shared_neutral" | "solo_neutral"
  foolCanDieToOtherKills: true, // true | false (whether revealed Fool can die to wolves/poison/priest/hunter)
  wolfWinCondition: DEFAULT_WOLF_WIN_CONDITION, // "parity" | "total_elimination" | "initial_count"
  parityAllow1v2Win: true, // true (default: wolves win at 1v2) | false (only when wolves >= villagers)
  ravenNapTiming: null, // "before_votes" | "after_votes" (Required if Raven present: NO default)
  priestAlphaInteraction: "target_dies",
  infectedPriestImportantRoles: ["doctor", "witch", "seer"],
  witchHealingPotions: 1,
  witchPoisonPotions: 1,
  threeFacedHealingPotions: 1,
  threeFacedPoisonPotions: 1,
  discussionTimer: "none", // "none" | number in seconds
};

export function normalizeGameSettings(settings = {}) {
  const raw = settings || {};
  const merged = { ...DEFAULT_GAME_SETTINGS, ...raw };
  merged.wolfWinCondition = normalizeWolfWinCondition(raw);
  delete merged.werewolfWinCondition;
  // Ensure infectedPriestImportantRoles is always an array
  if (!Array.isArray(merged.infectedPriestImportantRoles)) {
    merged.infectedPriestImportantRoles = ["doctor", "witch", "seer"];
  }
  return merged;
}

/**
 * Determines if a specific pre-game setting is relevant and should be shown
 * given the roles currently configured for the game.
 *
 * Visibility Rules:
 * - Werewolves targeting own team, Werewolf win condition, death reveal, tie policy, and timer: ALWAYS shown.
 * - Witch info & Witch potions: need Witch in the game.
 * - Three-Faced potions: need Three-Faced in the game.
 * - Seer result announcement: needs Seer OR Three-Faced in the game (Three-Faced inspects as Seer on N2).
 * - Fox result announcement: needs Fox in the game.
 * - Bear warning announcement: needs Bear in the game.
 * - Mystic Wolf reveal announcement: needs Mystic Wolf in the game.
 * - Raven nap timing: needs Raven in the game.
 * - Infected Priest important roles: needs Priest AND Alpha Wolf (Father Wolf) in the game.
 */
export function isSettingVisible(settingKey, roleQuantities = {}) {
  const hasRole = (roleId) => Math.max(0, Math.floor(Number(roleQuantities?.[roleId]) || 0)) > 0;

  switch (settingKey) {
    case "wolvesCanTargetOwnTeam":
    case "wolfWinCondition":
    case "werewolfWinCondition":
    case "deathRoleReveal":
    case "voteTiePolicy":
    case "discussionTimer":
      return true;

    case "witchVictimInfo":
    case "witchPotions":
      return hasRole("witch");

    case "threeFacedPotions":
      return hasRole("threeFaced");

    case "seerResultAnnouncement":
      return hasRole("seer") || hasRole("threeFaced");

    case "foxResultAnnouncement":
      return hasRole("fox");

    case "bearWarningAnnouncement":
      return hasRole("bear");

    case "mysticWolfRevealAnnouncement":
      return hasRole("mysticWolf");

    case "detectiveResultAnnouncement":
    case "detectiveNeutralTeamRule":
      return hasRole("detective");

    case "foolCanDieToOtherKills":
      return hasRole("fool");

    case "ravenNapTiming":
      return hasRole("raven");

    case "priestAlphaInteraction":
    case "infectedPriestImportantRoles":
      return hasRole("priest") && hasRole("fatherWolf");

    default:
      return true;
  }
}

/**
 * Validates pre-game settings before starting the game.
 * Settings that have NO default (Raven's Nap if Raven is active)
 * must be explicitly selected by the player.
 */
export function validateGameSettings(settings, roleQuantities = {}) {
  const normalized = normalizeGameSettings(settings);
  const errors = [];
  const hasRole = (roleId) => Math.max(0, Math.floor(Number(roleQuantities?.[roleId]) || 0)) > 0;

  if (hasRole("raven") && !normalized.ravenNapTiming) {
    errors.push({
      code: "RAVEN_NAP_REQUIRED",
      settingKey: "ravenNapTiming",
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function isSettingsDefault(settings = {}, setup = {}) {
  const current = settings || {};
  for (const [key, defaultVal] of Object.entries(DEFAULT_GAME_SETTINGS)) {
    if (key === "infectedPriestImportantRoles") {
      const arr = Array.isArray(current[key]) ? current[key] : defaultVal;
      if (arr.length !== defaultVal.length || !arr.every((v, i) => v === defaultVal[i])) {
        return false;
      }
      continue;
    }
    if (key === "wolfWinCondition") {
      if (normalizeWolfWinCondition(current) !== defaultVal) {
        return false;
      }
      continue;
    }
    const currentVal = current[key] !== undefined ? current[key] : defaultVal;
    if (currentVal !== defaultVal) {
      return false;
    }
  }

  if (setup?.witchHealingPotions !== undefined && setup.witchHealingPotions !== 1) {
    return false;
  }
  if (setup?.witchPoisonPotions !== undefined && setup.witchPoisonPotions !== 1) {
    return false;
  }

  return true;
}
