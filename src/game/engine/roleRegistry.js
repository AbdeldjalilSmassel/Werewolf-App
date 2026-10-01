import { TEAMS, ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";

export const ROLE_DEFINITIONS = {
  werewolf: {
    id: "werewolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30, // Wakes together
      isTeamAction: true,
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
  doctor: {
    id: "doctor",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.DOCTOR_PROTECT,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 20,
      isTeamAction: false,
    },
  },
  witch: {
    id: "witch",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.WITCH_ACT,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 50, // Wakes after wolves to see victim
      isTeamAction: false,
    },
  },
  cupid: {
    id: "cupid",
    team: TEAMS.VILLAGE,
    nightAction: {
      actionType: ACTION_TYPES.CUPID_LINK,
      availability: NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY,
      order: 10, // First night only, before attacks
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
  lycan: {
    id: "lycan",
    team: TEAMS.VILLAGE,
    investigationTeam: TEAMS.WEREWOLF, // Lycan appears as werewolf
  },
  fatherWolf: {
    id: "fatherWolf",
    team: TEAMS.WEREWOLF,
    voteWeight: 2,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30,
      isTeamAction: true,
    },
  },
  blackWolf: {
    id: "blackWolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30,
      isTeamAction: true,
    },
  },
  mysticWolf: {
    id: "mysticWolf",
    team: TEAMS.WEREWOLF,
    nightAction: {
      actionType: ACTION_TYPES.WEREWOLF_KILL,
      availability: NIGHT_AVAILABILITY.EVERY_NIGHT,
      order: 30,
      isTeamAction: true,
    },
  },
  bear: {
    id: "bear",
    team: TEAMS.VILLAGE,
  },
  raven: {
    id: "raven",
    team: TEAMS.VILLAGE,
  },
};

export function getRoleDefinition(roleId) {
  return ROLE_DEFINITIONS[roleId] || {
    id: roleId,
    team: TEAMS.VILLAGE,
  };
}

export function getPlayerTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (player.team) return player.team;
  const def = getRoleDefinition(player.roleId);
  return def.team || TEAMS.VILLAGE;
}

export function getInvestigativeTeam(player) {
  if (!player) return TEAMS.VILLAGE;
  if (player.infected || player.roleId === "infectedWolf") {
    return TEAMS.VILLAGE;
  }
  const def = getRoleDefinition(player.roleId);
  if (def.investigationTeam) {
    return def.investigationTeam;
  }
  return def.team || TEAMS.VILLAGE;
}
