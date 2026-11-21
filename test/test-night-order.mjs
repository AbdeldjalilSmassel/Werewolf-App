import "./setup-env.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ACTION_TYPES,
  GAME_PHASES,
  TEAMS,
} from "../src/game/engine/constants.js";
import {
  PHASE_1_NIGHT_ONE_ORDER,
  PHASE_2_EVERY_NIGHT_ORDER,
  NIGHT_ONE_ORDER,
  getEligibleNightActions,
} from "../src/game/engine/NightOrder.js";
import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  proceedToNextNight,
} from "../src/game/engine/GameEngine.js";
import { applyPresetToSetup } from "../src/game/presets.js";

function makePlayer(id, roleId, name = id, alive = true) {
  return {
    id,
    roleId,
    name,
    alive,
    team:
      roleId === "werewolf" ||
      roleId === "fatherWolf" ||
      roleId === "blackWolf" ||
      roleId === "mysticWolf"
        ? TEAMS.WEREWOLF
        : TEAMS.VILLAGE,
  };
}

test("NIGHT ORDER: Night 1 exact sequence contains Phase I then Phase II", () => {
  const allRoles = [
    "cupid",
    "wildChild",
    "bear",
    "doctor",
    "fox",
    "seer",
    "werewolf",
    "blackWolf",
    "mysticWolf",
    "witch",
    "priest",
  ];
  const players = allRoles.map((roleId, idx) => makePlayer(`p${idx + 1}`, roleId));
  const gameState = {
    nightNumber: 1,
    players,
    roleState: {
      witch: { healingPotions: 1, poisonPotions: 1 },
      fox: { usesRemaining: 2 },
      priest: { holyWaterUsed: false },
    },
  };

  const actions = getEligibleNightActions(gameState);
  const actionRoleIds = actions.map((a) => a.roleId);

  const expectedOrder = [
    "cupid",
    "wildChild",
    "bear",
    "doctor",
    "fox",
    "seer",
    "werewolf",
    "blackWolf",
    "mysticWolf",
    "witch",
    "priest",
  ];

  assert.deepEqual(actionRoleIds, expectedOrder);

  // Check phase tags
  assert.equal(actions[0].phase, 1);
  assert.equal(actions[1].phase, 1);
  assert.equal(actions[2].phase, 1);
  assert.equal(actions[3].phase, 2);
  assert.equal(actions[10].phase, 2);
});

test("NIGHT ORDER: Night 2 exact sequence runs Phase II only and skips Phase I", () => {
  const allRoles = [
    "cupid",
    "wildChild",
    "bear",
    "doctor",
    "fox",
    "seer",
    "werewolf",
    "blackWolf",
    "mysticWolf",
    "witch",
    "priest",
  ];
  const players = allRoles.map((roleId, idx) => makePlayer(`p${idx + 1}`, roleId));
  const gameState = {
    nightNumber: 2,
    players,
    roleState: {
      witch: { healingPotions: 1, poisonPotions: 1 },
      fox: { usesRemaining: 2 },
      priest: { holyWaterUsed: false },
    },
  };

  const actions = getEligibleNightActions(gameState);
  const actionRoleIds = actions.map((a) => a.roleId);

  const expectedOrder = [
    "doctor",
    "fox",
    "seer",
    "werewolf",
    "blackWolf",
    "mysticWolf",
    "witch",
    "priest",
  ];

  assert.deepEqual(actionRoleIds, expectedOrder);

  // Phase I roles must NEVER appear on Night 2
  assert.ok(!actionRoleIds.includes("cupid"));
  assert.ok(!actionRoleIds.includes("wildChild"));
  assert.ok(!actionRoleIds.includes("bear"));

  // All actions are Phase 2
  actions.forEach((a) => {
    assert.equal(a.phase, 2);
    assert.equal(a.phaseKey, "phase_2");
  });
});

test("NIGHT ORDER: skips absent, dead, and exhausted roles gracefully", () => {
  const players = [
    makePlayer("p1", "cupid", "Cupid", false), // dead cupid
    makePlayer("p2", "doctor", "Doctor", true),
    makePlayer("p3", "werewolf", "Wolf", true),
    makePlayer("p4", "witch", "Witch", true),
    makePlayer("p5", "priest", "Priest", true),
    makePlayer("p6", "villager", "Villager", true),
  ];

  // A. Night 1 with exhausted witch and used priest holy water
  const gameState = {
    nightNumber: 1,
    players,
    roleState: {
      witch: { healingPotions: 0, poisonPotions: 0 }, // exhausted potions
      priest: { holyWaterUsed: true }, // holy water already used
    },
  };

  const actions = getEligibleNightActions(gameState);
  const actionRoleIds = actions.map((a) => a.roleId);

  // Cupid dead -> skipped
  assert.ok(!actionRoleIds.includes("cupid"));
  // Witch exhausted -> skipped
  assert.ok(!actionRoleIds.includes("witch"));
  // Priest exhausted -> skipped
  assert.ok(!actionRoleIds.includes("priest"));

  // Eligible actions: Doctor, Werewolf
  assert.deepEqual(actionRoleIds, ["doctor", "werewolf"]);
});

test("NIGHT ORDER: Three-Faced acts at the slot corresponding to its rotating ability", () => {
  const players = [
    makePlayer("p1", "threeFaced", "ThreeFaced", true),
    makePlayer("p2", "werewolf", "Wolf", true),
    makePlayer("p3", "villager", "V1", true),
  ];

  // Night 1: Three-Faced acts as Doctor (position before werewolf)
  const n1Actions = getEligibleNightActions({
    nightNumber: 1,
    players,
    roleState: { threeFaced: { healingPotions: 1, poisonPotions: 1 } },
  });
  const n1Roles = n1Actions.map((a) => a.roleId);
  assert.deepEqual(n1Roles, ["threeFaced", "werewolf"]);
  assert.equal(n1Actions[0].persona, "doctor");

  // Night 2: Three-Faced acts as Seer (position before werewolf)
  const n2Actions = getEligibleNightActions({
    nightNumber: 2,
    players,
    roleState: { threeFaced: { healingPotions: 1, poisonPotions: 1 } },
  });
  const n2Roles = n2Actions.map((a) => a.roleId);
  assert.deepEqual(n2Roles, ["threeFaced", "werewolf"]);
  assert.equal(n2Actions[0].persona, "seer");

  // Night 3: Three-Faced acts as Witch (position after werewolf)
  const n3Actions = getEligibleNightActions({
    nightNumber: 3,
    players,
    roleState: { threeFaced: { healingPotions: 1, poisonPotions: 1 } },
  });
  const n3Roles = n3Actions.map((a) => a.roleId);
  assert.deepEqual(n3Roles, ["werewolf", "threeFaced"]);
  assert.equal(n3Actions[1].persona, "witch");
});

test("NIGHT ORDER: Priest Holy Water purges Werewolf target and kills Priest on Village target", () => {
  const setup = {
    playerCount: 6,
    roleQuantities: { priest: 1, werewolf: 1, doctor: 1, seer: 1 },
  };
  const assignments = [
    { playerId: "p1", roleId: "priest", name: "Father John", alive: true },
    { playerId: "p2", roleId: "werewolf", name: "Bad Wolf", alive: true },
    { playerId: "p3", roleId: "doctor", name: "Dr Smith", alive: true },
    { playerId: "p4", roleId: "seer", name: "Seer Clara", alive: true },
    { playerId: "p5", roleId: "villager", name: "Bob", alive: true },
    { playerId: "p6", roleId: "villager", name: "Alice", alive: true },
  ];

  // 1. Holy water against werewolf target -> werewolf dies!
  let state = createInitialGameState({ setup, assignments });
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Skip doctor, seer, werewolf actions
  state = submitNightAction(state, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p3" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p5" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" }).state;

  // Priest uses holy water on Werewolf (p2)
  const priestAction = state.currentNightActions[state.currentNightActionIndex];
  assert.equal(priestAction.roleId, "priest");
  const priestRes = submitNightAction(state, {
    actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
    targetId: "p2",
  });
  assert.equal(priestRes.success, true);
  state = priestRes.state;

  // Night resolved -> only werewolf died so game ends in village victory
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, "village");
  // Werewolf died from priest holy water!
  assert.ok(
    state.nightResults.deaths.some((d) => d.playerId === "p2" && d.reason === "priest_holy_water"),
  );
  // Priest's holy water is now marked as used
  assert.equal(state.roleState.priest.holyWaterUsed, true);

  // 2. Holy water against village target -> Priest dies from backlash!
  let state2 = createInitialGameState({ setup, assignments });
  state2 = startNight(state2);
  state2 = proceedFromNightIntro(state2);

  state2 = submitNightAction(state2, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p3" }).state;
  state2 = submitNightAction(state2, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p5" }).state;
  state2 = submitNightAction(state2, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p4" }).state;

  // Priest uses holy water on innocent villager (p5)
  const priestRes2 = submitNightAction(state2, {
    actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
    targetId: "p5",
  });
  assert.equal(priestRes2.success, true);
  state2 = priestRes2.state;

  assert.equal(state2.phase, GAME_PHASES.DAYBREAK);
  // Priest died from holy backlash!
  assert.ok(
    state2.nightResults.deaths.some((d) => d.playerId === "p1" && d.reason === "priest_backlash"),
  );
});

test("NIGHT ORDER: custom preset game executes the agreed two-phase night order", () => {
  const customPreset = {
    id: "custom_comp_1",
    name: "Custom Faction",
    playerCount: 6,
    roleQuantities: {
      cupid: 1,
      doctor: 1,
      seer: 1,
      werewolf: 1,
      priest: 1,
    },
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    isCustom: true,
  };

  const setup = applyPresetToSetup({ playerCount: 6, roleQuantities: {} }, "custom_comp_1", [customPreset]);
  assert.equal(setup.selectedPresetId, "custom_comp_1");

  const assignments = [
    { playerId: "p1", roleId: "cupid", name: "Cupid", alive: true },
    { playerId: "p2", roleId: "doctor", name: "Doctor", alive: true },
    { playerId: "p3", roleId: "seer", name: "Seer", alive: true },
    { playerId: "p4", roleId: "werewolf", name: "Wolf", alive: true },
    { playerId: "p5", roleId: "priest", name: "Priest", alive: true },
    { playerId: "p6", roleId: "villager", name: "Villager", alive: true },
  ];

  let state = createInitialGameState({ setup, assignments });
  state = startNight(state);

  // Night 1 order: Cupid (Phase 1) -> Doctor -> Seer -> Werewolf -> Priest (Phase 2)
  const n1Roles = state.currentNightActions.map((a) => a.roleId);
  assert.deepEqual(n1Roles, ["cupid", "doctor", "seer", "werewolf", "priest"]);
  assert.equal(state.currentNightActions[0].phase, 1);
  assert.equal(state.currentNightActions[1].phase, 2);
  assert.equal(state.nightPhase, "phase_1");

  state = proceedFromNightIntro(state);
  // Complete Cupid -> advances to phase 2
  state = submitNightAction(state, { actionType: ACTION_TYPES.CUPID_LINK, targetA: "p5", targetB: "p6" }).state;
  assert.equal(state.nightPhase, "phase_2");
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "doctor");
});

test("NIGHT ORDER UI: NightOrderTimeline and NightActionView integrate two-phase progression", async () => {
  const fs = await import("fs");

  const actionViewCode = fs.readFileSync("src/screens/gameplay/NightActionView.js", "utf8");
  assert.ok(actionViewCode.includes("ACTION_TYPES.PRIEST_HOLY_WATER"), "NightActionView handles priest holy water");
  assert.ok(actionViewCode.includes("phaseOneFirstNight"), "NightActionView displays phase badge");
  assert.ok(actionViewCode.includes("priestWakePrompt"), "NightActionView includes priest wake prompt");

  const timelineCode = fs.readFileSync("src/components/NightOrderTimeline.js", "utf8");
  assert.ok(timelineCode.includes("PHASE_1_NIGHT_ONE_ORDER"), "NightOrderTimeline uses PHASE_1_NIGHT_ONE_ORDER");
  assert.ok(timelineCode.includes("PHASE_2_EVERY_NIGHT_ORDER"), "NightOrderTimeline uses PHASE_2_EVERY_NIGHT_ORDER");
  assert.ok(timelineCode.includes("littleGirlNote"), "NightOrderTimeline shows Little Girl peeking note");
  assert.ok(timelineCode.includes("hunterNote"), "NightOrderTimeline shows Hunter passive note");
  assert.ok(timelineCode.includes("threeFacedCycleNote"), "NightOrderTimeline shows Three-Faced cycle note");
  assert.ok(timelineCode.includes("nightSequenceComplete"), "NightOrderTimeline shows night sequence complete");
});
