export const GAME_PHASES = {
  SETUP: "setup",
  NIGHT_INTRO: "night_intro",
  NIGHT_ACTION: "night_action",
  NIGHT_RESOLUTION: "night_resolution",
  DAYBREAK: "daybreak",
  MAYOR_ELECTION: "mayor_election",
  DISCUSSION: "discussion",
  VOTING: "voting",
  VOTE_RESOLUTION: "vote_resolution",
  DEATH_TRIGGER: "death_trigger",
  GAME_OVER: "game_over",
};

export const ACTION_TYPES = {
  WEREWOLF_KILL: "werewolf_kill",
  SEER_INVESTIGATE: "seer_investigate",
  DOCTOR_PROTECT: "doctor_protect",
  WITCH_ACT: "witch_act",
  CUPID_LINK: "cupid_link",
  HUNTER_SHOOT: "hunter_shoot",
  VOTE: "vote",
  MAYOR_VOTE: "mayor_vote",
  PASS: "pass",
};

export const TEAMS = {
  VILLAGE: "village",
  WEREWOLF: "werewolf",
  NEUTRAL: "neutral",
};

export const WINNERS = {
  VILLAGE: "village",
  WEREWOLF: "werewolf",
  LOVERS: "lovers",
  DRAW: "draw",
};

export const TIE_BREAKERS = {
  NO_ELIMINATION: "no_elimination",
  REVOTE: "revote",
};

export const NIGHT_AVAILABILITY = {
  FIRST_NIGHT_ONLY: "first_night_only",
  EVERY_NIGHT: "every_night",
  SUBSEQUENT_NIGHTS_ONLY: "subsequent_nights_only",
};

export const GAME_MODES = {
  PASS_AND_PLAY: "pass_and_play",
  NARRATOR: "narrator",
};

export const HANDOFF_STAGES = {
  HANDOFF: "handoff",
  CONFIRM: "confirm",
  ACTIVE: "active",
};

export const PASS_PLAY_PHASES = {
  NIGHT_PASS: "night_pass",
  VOTE_PASS: "vote_pass",
  MAYOR_PASS: "mayor_pass",
  HUNTER_PASS: "hunter_pass",
};
