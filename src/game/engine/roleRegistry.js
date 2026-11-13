import { TEAMS, ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";
import { PLAYER_STATUS, hasStatus } from "./PlayerStatusSystem.js";

export const ROLE_DEFINITIONS = {
  // Phase 1 (Night 1 only)
  cupid: {
    id: "cupid",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.CUPID_LINK,
      availability: NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY,
      order: 10,
      isTeamAction: false,
    },
  },
  wildChild: {
    id: "wildChild",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.WILD_CHILD_CHOOSE,
      availability: NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY,
      order: 15,
      isTeamAction: false,
    },
  },
  bear: {
    id: "bear",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.BEAR_CHECK,
      availability: NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY,
      order: 20,
      isTeamAction: false,
    },
  },

  // Phase 2 (Every night)
  doctor: {
    id: "doctor",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.DOCTOR_PROTECT,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30,
      isTeamAction: false,
    },
  },
  fox: {
    id: "fox",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.FOX_INVESTIGATE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 35,
      isTeamAction: false,
    },
  },
  seer: {
    id: "seer",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.SEER_INVESTIGATE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 40,
      isTeamAction: false,
    },
  },
  werewolf: {
    id: "werewolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 50,
      isTeamAction: true,
    },
  },
  fatherWolf: {
    id: "fatherWolf",
    team: TEAMS.WEREWOLF,
    voteWeight: 2,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 50,
      isTeamAction: true,
    },
  },
  blackWolf: {
    id: "blackWolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.BLACK_WOLF_SILENCE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 55,
      isTeamAction: false,
    },
  },
  mysticWolf: {
    id: "mysticWolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.MYSTIC_INVESTIGATE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 60,
      isTeamAction: false,
    },
  },
  witch: {
    id: "witch",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.WITCH_ACT,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 70,
      isTeamAction: false,
    },
  },
  priest: {
    id: "priest",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 80,
      isTeamAction: false,
    },
  },
  threeFaced: {
    id: "threeFaced",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: "three_faced_cycle",
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30,
      isTeamAction: false,
    },
  },
  hunter: {
    id: "hunter",
    team: TEAMS.VILLAGE,
    hasDeathTrigger: true,
  },
  villager: {
    id: "villager",
    team: TEAMS.VILLAGE,
  },
  mayor: {
    id: "mayor",
    team: TEAMS.VILLAGE,
  },
  lycan: {
    id: "lycan",
    team: TEAMS.VILLAGE,
    investigationTeam: TEAMS.WEREWOLF,
  },
  raven: {
    id: "raven",
    team: TEAMS.VILLAGE,
  },
  littleGirl: {
    id: "littleGirl",
    team: TEAMS.VILLAGE,
  },
};

export const ROLE_ALIASES = {
  alphaWolf: "fatherWolf",
  protector: "doctor",
};

ROLE_DEFINITIONS.alphaWolf = ROLE_DEFINITIONS.fatherWolf;
ROLE_DEFINITIONS.protector = ROLE_DEFINITIONS.doctor;

export function getRoleDefinition(roleId) {
  const resolvedId = ROLE_ALIASES[roleId] || roleId;
  return ROLE_DEFINITIONS[resolvedId] || {
    id: roleId,
    team: TEAMS.VILLAGE,
  };
}

export function getActualRole(player) {
  if (!player) return null;
  return player.originalRoleId || player.roleId;
}

export function getActualTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (player.team) return player.team;
  const def = getRoleDefinition(player.roleId);
  return def.team || TEAMS.VILLAGE;
}

export function getPlayerTeam(player) {
  return getActualTeam(player);
}

/**
 * Seer sees ONLY whether target belongs to Village or Werewolf team.
 * Infected players, Werewolves, and Lycan appear as Werewolf.
 */
export function getSeerVisibleTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (
    hasStatus(player, PLAYER_STATUS.INFECTED) ||
    player.infected ||
    player.roleId === "infectedWolf" ||
    player.roleId === "lycan"
  ) {
    return TEAMS.WEREWOLF;
  }
  return getActualTeam(player);
}

/**
 * Fox detection considers Werewolves, infected players, and Lycan as Werewolf.
 */
export function getFoxVisibleTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (
    hasStatus(player, PLAYER_STATUS.INFECTED) ||
    player.infected ||
    player.roleId === "infectedWolf" ||
    player.roleId === "lycan"
  ) {
    return TEAMS.WEREWOLF;
  }
  return getActualTeam(player);
}

/**
 * Mystic Wolf learns the target's EXACT role.
 * Does NOT disguise the Infected Wolf.
 */
export function getMysticVisibleRole(player) {
  if (!player) return null;
  return player.originalRoleId || player.roleId;
}

export function getInvestigativeTeam(player) {
  return getSeerVisibleTeam(player);
}

export function isPlayerWolfTeam(player) {
  return getActualTeam(player) === TEAMS.WEREWOLF;
}

/**
 * Resolves the current pending Werewolf night attack, distinguishing an initial
 * attack from an actual pending death (accounting for Doctor / Three-Faced
 * protection, Alpha Wolf infection, and Witch revival).
 */
export function getPendingWerewolfAttack(gameState) {
  const pending = gameState?.pendingNightActions || {};
  const wolfTargetId = pending.werewolfTarget || null;
  if (!wolfTargetId) {
    return {
      wolfTargetId: null,
      victim: null,
      wasAttacked: false,
      isProtected: false,
      isInfected: false,
      isRevived: false,
      hasPendingDeath: false,
    };
  }

  const victim = gameState.players?.find((p) => p.id === wolfTargetId) || null;
  const isProtected = Boolean(
    pending.doctorTarget === wolfTargetId ||
    pending.doctorProtections?.some((p) => p.targetId === wolfTargetId) ||
    pending.playerNightStatus?.[wolfTargetId]?.protected ||
    hasStatus(victim, PLAYER_STATUS.PROTECTED, gameState),
  );
  const isInfected = Boolean(
    pending.fatherWolfChoice === "infect" &&
    pending.fatherWolfInfectionTarget === wolfTargetId,
  );
  const isRevived = Boolean(
    pending.witchHeal ||
    pending.witchRevivals?.some((r) => r.targetId === wolfTargetId) ||
    pending.playerNightStatus?.[wolfTargetId]?.revived,
  );
  const hasPendingDeath = Boolean(
    victim && victim.alive !== false && !isProtected && !isInfected && !isRevived,
  );

  return {
    wolfTargetId,
    victim,
    wasAttacked: true,
    isProtected,
    isInfected,
    isRevived,
    hasPendingDeath,
  };
}
