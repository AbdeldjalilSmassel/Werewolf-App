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
  FATHER_WOLF_INFECT: "father_wolf_infect",
  BLACK_WOLF_SILENCE: "black_wolf_silence",
  MYSTIC_INVESTIGATE: "mystic_investigate",
  SEER_INVESTIGATE: "seer_investigate",
  DOCTOR_PROTECT: "doctor_protect",
  WITCH_ACT: "witch_act",
  CUPID_LINK: "cupid_link",
  HUNTER_SHOOT: "hunter_shoot",
  FOX_INVESTIGATE: "fox_investigate",
  BEAR_CHECK: "bear_check",
  WILD_CHILD_CHOOSE: "wild_child_choose",
  RAVEN_CURSE: "raven_curse",
  THREE_FACED_CYCLE: "three_faced_cycle",
  PRIEST_HOLY_WATER: "priest_holy_water",
  DETECTIVE_COMPARE: "detective_compare",
  THIEF_STEAL: "thief_steal",
  GUARDIAN_ANGEL_SHIELD: "guardian_angel_shield",
  FALLEN_ANGEL_CURSE: "fallen_angel_curse",
  WHITE_WOLF_KILL: "white_wolf_kill",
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
  JESTER: "jester",
  WHITE_WOLF: "white_wolf",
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

export const NIGHT_ACTION_STATUS = {
  NOT_STARTED: "not_started",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  SKIPPED: "skipped",
};
