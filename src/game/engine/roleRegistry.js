import { TEAMS, ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";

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
 * An Infected Wolf is ALWAYS seen as Village by the Seer.
 * Lycan is seen as Werewolf.
 */
export function getSeerVisibleTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (player.infected || player.roleId === "infectedWolf") {
    return TEAMS.VILLAGE;
  }
  if (player.roleId === "lycan") {
    return TEAMS.WEREWOLF;
  }
  return getActualTeam(player);
}

/**
 * Fox detection considers Infected Wolf as Village.
 * Lycan is detected as Werewolf.
 */
export function getFoxVisibleTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (player.infected || player.roleId === "infectedWolf") {
    return TEAMS.VILLAGE;
  }
  if (player.roleId === "lycan") {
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
