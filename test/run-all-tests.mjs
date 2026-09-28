import test from "node:test";
import assert from "node:assert/strict";
import { GAME_PHASES, ACTION_TYPES, TEAMS, WINNERS } from "../src/game/engine/constants.js";

test("Constants: GAME_PHASES contains core phases", () => {
  assert.equal(GAME_PHASES.NIGHT_INTRO, "night_intro");
  assert.equal(GAME_PHASES.NIGHT_ACTION, "night_action");
  assert.equal(GAME_PHASES.DAYBREAK, "daybreak");
  assert.equal(GAME_PHASES.DISCUSSION, "discussion");
  assert.equal(GAME_PHASES.VOTING, "voting");
  assert.equal(GAME_PHASES.GAME_OVER, "game_over");
});

test("Constants: ACTION_TYPES contains all core actions", () => {
  assert.equal(ACTION_TYPES.WEREWOLF_KILL, "werewolf_kill");
  assert.equal(ACTION_TYPES.SEER_INVESTIGATE, "seer_investigate");
  assert.equal(ACTION_TYPES.DOCTOR_PROTECT, "doctor_protect");
  assert.equal(ACTION_TYPES.WITCH_ACT, "witch_act");
  assert.equal(ACTION_TYPES.CUPID_LINK, "cupid_link");
  assert.equal(ACTION_TYPES.HUNTER_SHOOT, "hunter_shoot");
  assert.equal(ACTION_TYPES.VOTE, "vote");
});
