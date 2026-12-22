import { TEAMS, ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";
import { PLAYER_STATUS, hasStatus } from "./PlayerStatusSystem.js";

export const ROLE_DEFINITIONS = {
  // Phase 1 (Night 1 only)
  thief: {
    id: "thief",
    team: TEAMS.NEUTRAL,
    investigationTeam: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.THIEF_STEAL,
      availability: NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY,
      order: 5,
      isTeamAction: false,
    },
  },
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
  guardianAngel: {
    id: "guardianAngel",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.GUARDIAN_ANGEL_SHIELD,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 28,
      isTeamAction: false,
    },
  },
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
  detective: {
    id: "detective",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.DETECTIVE_COMPARE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 42,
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
  fallenAngel: {
    id: "fallenAngel",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.FALLEN_ANGEL_CURSE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 52,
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
  whiteWolf: {
    id: "whiteWolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.WHITE_WOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 62,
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
    nightAction: {
      actionType: ACTION_TYPES.RAVEN_CURSE,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 85,
      isTeamAction: false,
    },
  },
  littleGirl: {
    id: "littleGirl",
    team: TEAMS.VILLAGE,
  },
  fool: {
    id: "fool",
    team: TEAMS.VILLAGE,
  },
  jester: {
    id: "jester",
    team: TEAMS.NEUTRAL,
    investigationTeam: TEAMS.VILLAGE,
  },
  hangman: {
    id: "hangman",
    team: TEAMS.VILLAGE,
  },
  noble: {
    id: "noble",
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
  const def = getRoleDefinition(player.roleId);
  if (def.investigationTeam) {
    return def.investigationTeam;
  }
  return getActualTeam(player);
}

/**
 * Fox detection considers Werewolves, infected players, and Lycan as Werewolf.
 * Jester and un-stolen Thief appear as Village.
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
  const def = getRoleDefinition(player.roleId);
  if (def.investigationTeam) {
    return def.investigationTeam;
  }
  return getActualTeam(player);
}

/**
 * Detective compares two players to determine if they are on the same team.
 * Lycan, infected players, White Wolf, and Fallen Angel count as Werewolf team.
 * Neutral players follow `detectiveNeutralTeamRule`:
 * - "with_village": count as Village
 * - "shared_neutral": share a single Neutral faction
 * - "solo_neutral": each Neutral player is their own unique faction
 */
export function getDetectiveVisibleFaction(player, neutralTeamRule = "with_village") {
  if (!player) return TEAMS.VILLAGE;
  if (
    hasStatus(player, PLAYER_STATUS.INFECTED) ||
    player.infected ||
    player.roleId === "infectedWolf" ||
    player.roleId === "lycan"
  ) {
    return TEAMS.WEREWOLF;
  }
  const actualTeam = getActualTeam(player);
  if (actualTeam === TEAMS.WEREWOLF) return TEAMS.WEREWOLF;
  if (actualTeam === TEAMS.NEUTRAL) {
    if (neutralTeamRule === "shared_neutral") return TEAMS.NEUTRAL;
    if (neutralTeamRule === "solo_neutral") return `solo:${player.id}`;
    return TEAMS.VILLAGE;
  }
  return TEAMS.VILLAGE;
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
    pending.guardianAngelTargets?.includes(wolfTargetId) ||
    pending.playerNightStatus?.[wolfTargetId]?.protected ||
    pending.playerNightStatus?.[wolfTargetId]?.shielded ||
    hasStatus(victim, PLAYER_STATUS.PROTECTED, gameState) ||
    hasStatus(victim, PLAYER_STATUS.SHIELDED, gameState),
  );
  const isCursed = Boolean(
    pending.fallenAngelCurseTargets?.includes(wolfTargetId) ||
    pending.playerNightStatus?.[wolfTargetId]?.cursed ||
    hasStatus(victim, PLAYER_STATUS.CURSED, gameState),
  );
  const effectiveProtected = isProtected && !isCursed;
  const isInfected = Boolean(
    pending.fatherWolfChoice === "infect" &&
    pending.fatherWolfInfectionTarget === wolfTargetId,
  );
  const isRevived = Boolean(
    !isCursed &&
    (pending.witchHeal ||
      pending.witchRevivals?.some((r) => r.targetId === wolfTargetId) ||
      pending.playerNightStatus?.[wolfTargetId]?.revived),
  );
  const hasPendingDeath = Boolean(
    victim && victim.alive !== false && !effectiveProtected && !isInfected && !isRevived,
  );

  return {
    wolfTargetId,
    victim,
    wasAttacked: true,
    isProtected: effectiveProtected,
    isCursed,
    isInfected,
    isRevived,
    hasPendingDeath,
  };
}
