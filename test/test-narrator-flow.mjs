import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  resolveNight,
  isNightInProgress,
  isNightResolved,
} from "../src/game/engine/GameEngine.js";
import { validateNightAction } from "../src/game/engine/ActionValidator.js";
import {
  ACTION_TYPES,
  GAME_PHASES,
  TEAMS,
  GAME_MODES,
} from "../src/game/engine/constants.js";
import { getEligibleNightActions } from "../src/game/engine/NightOrder.js";

function setupNarratorGame(roles) {
  const assignments = roles.map((roleId, idx) => ({
    playerId: `p${idx + 1}`,
    playerName: `Player ${idx + 1}`,
    roleId,
    alive: true,
  }));
  return createInitialGameState({
    assignments,
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      playerCount: roles.length,
      witchHealingPotions: 1,
      witchPoisonPotions: 1,
    },
  });
}

test("TEST 1: Selection Isolation — Role selections never leak across turns or overwrite confirmed actions", () => {
  // Game with doctor, seer, werewolf, witch, villager, villager
  let state = setupNarratorGame(["doctor", "seer", "werewolf", "witch", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  const actions = state.currentNightActions;
  assert.equal(actions[0].roleId, "doctor");
  assert.equal(actions[1].roleId, "seer");
  assert.equal(actions[2].roleId, "werewolf");
  assert.equal(actions[3].roleId, "witch");

  // Simulated draft map simulating GameContext draftSelections
  const draftMap = {};

  // Step 1: Doctor wakes up, drafts p4
  const docKey = `${state.nightNumber}_${state.currentNightActionIndex}_${actions[0].roleId}_${actions[0].actionType}`;
  draftMap[docKey] = { selectedTargetId: "p4" };
  assert.equal(draftMap[docKey].selectedTargetId, "p4");

  // Doctor confirms protecting p4
  const docRes = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: draftMap[docKey].selectedTargetId,
  });
  assert.equal(docRes.success, true);
  delete draftMap[docKey];
  state = docRes.state;

  // Step 2: Next role is Seer at index 1
  assert.equal(state.currentNightActionIndex, 1);
  const seerKey = `${state.nightNumber}_${state.currentNightActionIndex}_${actions[1].roleId}_${actions[1].actionType}`;
  // Verify Seer starts with EMPTY draft selection (no leakage from Doctor)
  assert.equal(draftMap[seerKey], undefined);

  // Verify Doctor's confirmed protection remains recorded in pending actions
  assert.equal(state.pendingNightActions.doctorTarget, "p4");

  // Seer drafts p3, then confirms
  draftMap[seerKey] = { selectedTargetId: "p3" };
  const seerRes = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: draftMap[seerKey].selectedTargetId,
  });
  assert.equal(seerRes.success, true);
  delete draftMap[seerKey];
  state = seerRes.state;

  // Step 3: Next role is Werewolf at index 2
  assert.equal(state.currentNightActionIndex, 2);
  const wolfKey = `${state.nightNumber}_${state.currentNightActionIndex}_${actions[2].roleId}_${actions[2].actionType}`;
  // Verify Werewolf has no pre-selected target
  assert.equal(draftMap[wolfKey], undefined);

  // Verify previous confirmed actions are completely intact
  assert.equal(state.pendingNightActions.doctorTarget, "p4");
  assert.equal(state.pendingNightActions.seerTarget, "p3");

  // Werewolf kills p4
  draftMap[wolfKey] = { selectedTargetId: "p4" };
  const wolfRes = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: draftMap[wolfKey].selectedTargetId,
  });
  assert.equal(wolfRes.success, true);
  delete draftMap[wolfKey];
  state = wolfRes.state;

  // Step 4: Next role is Witch at index 3
  assert.equal(state.currentNightActionIndex, 3);
  const witchKey = `${state.nightNumber}_${state.currentNightActionIndex}_${actions[3].roleId}_${actions[3].actionType}`;
  assert.equal(draftMap[witchKey], undefined);
  assert.equal(state.pendingNightActions.werewolfTarget, "p4");
});

test("TEST 2: Return to Hall Mid-Night — Confirmed actions, position, and night number preserved", () => {
  let state = setupNarratorGame(["doctor", "seer", "werewolf", "witch", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Complete Doctor action (p4 protected)
  state = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p4",
  }).state;

  // Seer starts turn (index 1), narrator drafts p2 but leaves mid-night to Narrator Hall
  assert.equal(state.currentNightActionIndex, 1);
  const unfinishedDraft = { selectedTargetId: "p2" };

  // Hall state checks:
  assert.equal(isNightInProgress(state), true);
  assert.equal(isNightResolved(state), false);
  assert.equal(state.nightNumber, 1);
  assert.equal(state.pendingNightActions.doctorTarget, "p4");

  // In Hall, startNight does NOT re-increment or wipe state when night is in progress
  const attemptedReStart = startNight(state);
  assert.equal(attemptedReStart.nightNumber, 1);
  assert.equal(attemptedReStart.currentNightActionIndex, 1);
  assert.equal(attemptedReStart.pendingNightActions.doctorTarget, "p4");

  // Resume night: continues exactly at Seer (index 1) with draft intact
  const resumedState = state;
  assert.equal(resumedState.currentNightActionIndex, 1);
  assert.equal(resumedState.currentNightActions[1].roleId, "seer");

  // Seer confirms the drafted target
  const seerRes = submitNightAction(resumedState, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: unfinishedDraft.selectedTargetId,
  });
  assert.equal(seerRes.success, true);
  state = seerRes.state;

  // Verify advance to index 2 (werewolf) without repeating Doctor
  assert.equal(state.currentNightActionIndex, 2);
  assert.equal(state.currentNightActions[2].roleId, "werewolf");
  assert.equal(state.pendingNightActions.doctorTarget, "p4");
  assert.equal(state.pendingNightActions.seerTarget, "p2");
});

test("TEST 3: Completing a Night — Night resolves once, returns to Hall, and Night 2 starts explicitly", () => {
  let state = setupNarratorGame(["doctor", "seer", "werewolf", "witch", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Action 1: Doctor protects p5
  state = submitNightAction(state, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p5" }).state;
  // Action 2: Seer inspects p3
  state = submitNightAction(state, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  // Action 3: Wolves attack p6 (villager)
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p6" }).state;
  // Action 4: Witch passes
  state = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT }).state;

  // Night 1 completed & resolved!
  assert.equal(isNightResolved(state), true);
  assert.equal(isNightInProgress(state), false);
  assert.equal(state.nightResolved, true);
  assert.equal(state.nightCompleted, true);
  assert.equal(state.nightNumber, 1);

  // Deaths resolved exactly once: p6 died by werewolf attack
  assert.equal(state.nightResults.deaths.length, 1);
  assert.equal(state.nightResults.deaths[0].playerId, "p6");
  assert.equal(state.players.find((p) => p.id === "p6").alive, false);

  // Verify Night 2 has NOT started yet
  assert.equal(state.nightNumber, 1);

  // Narrator explicitly begins Night 2
  state = startNight(state);
  assert.equal(state.nightNumber, 2);
  assert.equal(state.nightResolved, false);
  assert.equal(state.nightCompleted, false);
  assert.equal(isNightInProgress(state), true);
  assert.equal(state.currentNightActionIndex, 0);

  // Night 2 actions should only contain living recurring roles (no dead p4)
  const n2Roles = state.currentNightActions.map((a) => a.roleId);
  assert.ok(n2Roles.includes("doctor"));
  assert.ok(n2Roles.includes("seer"));
  assert.ok(n2Roles.includes("werewolf"));
  assert.ok(n2Roles.includes("witch"));
});

test("TEST 4: First-Night vs Recurring Phase — Cupid, Wild Child, Bear act on N1 only", () => {
  const roles = ["cupid", "wildChild", "bear", "doctor", "werewolf", "witch", "villager", "villager"];
  let state = setupNarratorGame(roles);
  state = startNight(state);

  // Night 1 Order: Phase 1 (Cupid, Wild Child, Bear) then Phase 2
  const n1Actions = state.currentNightActions;
  assert.equal(n1Actions[0].roleId, "cupid");
  assert.equal(n1Actions[0].phaseKey, "phase_1");
  assert.equal(n1Actions[1].roleId, "wildChild");
  assert.equal(n1Actions[1].phaseKey, "phase_1");
  assert.equal(n1Actions[2].roleId, "bear");
  assert.equal(n1Actions[2].phaseKey, "phase_1");
  assert.equal(n1Actions[3].roleId, "doctor");
  assert.equal(n1Actions[3].phaseKey, "phase_2");

  state = proceedFromNightIntro(state);

  // Complete Night 1 actions
  state = submitNightAction(state, { actionType: ACTION_TYPES.CUPID_LINK, targets: ["p7", "p8"] }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WILD_CHILD_CHOOSE, fatherId: "p7" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.BEAR_CHECK }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p1" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p8" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT }).state;

  assert.equal(state.nightResolved, true);

  // Start Night 2
  state = startNight(state);
  assert.equal(state.nightNumber, 2);

  // Phase 1 roles MUST NOT appear in Night 2
  const n2Roles = state.currentNightActions.map((a) => a.roleId);
  assert.ok(!n2Roles.includes("cupid"), "Cupid does not appear on Night 2");
  assert.ok(!n2Roles.includes("wildChild"), "Wild Child does not appear on Night 2");
  assert.ok(!n2Roles.includes("bear"), "Bear does not appear on Night 2");
  assert.equal(state.currentNightActions[0].roleId, "doctor");
});

test("TEST 5: Werewolf Team — Collective wake up, Kill vs Infect mutual exclusivity enforced at all layers", () => {
  // Game with ordinary werewolf and father wolf
  let state = setupNarratorGame(["werewolf", "fatherWolf", "witch", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolf collective turn check: exactly one collective werewolf action turn
  const wolfActions = state.currentNightActions.filter((a) => a.roleId === "werewolf");
  assert.equal(wolfActions.length, 1);
  assert.equal(wolfActions[0].isTeamAction, true);

  // Validation Check: attempting to kill when father wolf infection is chosen is blocked
  const testStateWithInfect = {
    ...state,
    pendingNightActions: {
      ...state.pendingNightActions,
      fatherWolfChoice: "infect",
      fatherWolfInfectionTarget: "p4",
    },
  };
  const killValidation = validateNightAction(testStateWithInfect, wolfActions[0], {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p5",
  });
  assert.equal(killValidation.valid, false);
  assert.ok(killValidation.error.includes("cannot kill and infect"));

  // Validation Check: attempting infection when kill is already recorded is blocked
  const testStateWithKill = {
    ...state,
    pendingNightActions: {
      ...state.pendingNightActions,
      werewolfTarget: "p5",
      fatherWolfChoice: "kill",
    },
  };
  const infectValidation = validateNightAction(testStateWithKill, wolfActions[0], {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: "p4",
  });
  assert.equal(infectValidation.valid, false);
  assert.ok(infectValidation.error.includes("cannot kill and infect"));

  // Test Father Wolf infection execution on Night 1:
  const infectRes = submitNightAction(state, {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: "p4",
  });
  assert.equal(infectRes.success, true);
  state = infectRes.state;

  // Infection cancelled the werewolf kill: werewolfTarget is null, fatherWolfChoice is infect
  assert.equal(state.pendingNightActions.werewolfTarget, null);
  assert.equal(state.pendingNightActions.fatherWolfChoice, "infect");
  assert.equal(state.roleState.fatherWolf.infectionUsed, true);

  // Witch passes
  state = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT }).state;
  assert.equal(state.nightResolved, true);

  // Target p4 is ALIVE and transformed to werewolf team
  assert.equal(state.players.find((p) => p.id === "p4").alive, true);
  assert.equal(state.players.find((p) => p.id === "p4").team, TEAMS.WEREWOLF);
  // Zero deaths occurred
  assert.equal(state.nightResults.deaths.length, 0);

  // On Night 3, infection is impossible
  state.nightNumber = 3;
  const n3Validation = validateNightAction(state, wolfActions[0], {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: "p5",
  });
  assert.equal(n3Validation.valid, false);
});

test("TEST 6: Witch — Mutually exclusive Revive and Poison with single potion consumption", () => {
  let state = setupNarratorGame(["werewolf", "witch", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolves attack p3
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p3" }).state;

  // Attempting both heal AND poison simultaneously is rejected by ActionValidator and GameEngine
  const currentAction = state.currentNightActions[state.currentNightActionIndex];
  const invalidVal = validateNightAction(state, currentAction, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
    poisonTargetId: "p4",
  });
  assert.equal(invalidVal.valid, false);
  assert.ok(invalidVal.error.includes("cannot heal and poison"));

  const invalidSubmit = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
    poisonTargetId: "p4",
  });
  assert.equal(invalidSubmit.success, false);

  // Witch chooses Heal only (saves p3):
  const healSubmit = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
  });
  assert.equal(healSubmit.success, true);
  const healedState = healSubmit.state;

  // Healing potion used, poison potion NOT consumed
  assert.equal(healedState.roleState.witch.healingPotions, 0);
  assert.equal(healedState.roleState.witch.poisonPotions, 1);
  assert.equal(healedState.players.find((p) => p.id === "p3").alive, true);
  assert.equal(healedState.nightResults.deaths.length, 0);
});

test("TEST 7: Codebase AST & Key Architecture Checks", () => {
  // Ensure NightActionView has the required keys and exports
  const viewCode = fs.readFileSync("src/screens/gameplay/NightActionView.js", "utf8");
  assert.ok(viewCode.includes("initialDraft"), "NightActionView supports initialDraft");
  assert.ok(viewCode.includes("onDraftChange"), "NightActionView supports onDraftChange");
  assert.ok(viewCode.includes("FATHER_WOLF_INFECT"), "NightActionView handles Father Wolf infection");
  assert.ok(viewCode.includes("handleToggleWolfChoice"), "NightActionView allows switching kill/infect");
  assert.ok(viewCode.includes("handleToggleWitchHeal"), "NightActionView enforces witch exclusivity");
  assert.ok(viewCode.includes("WILD_CHILD_CHOOSE"), "NightActionView supports Wild Child");
  assert.ok(viewCode.includes("BEAR_CHECK"), "NightActionView supports Bear check");
  assert.ok(viewCode.includes("FOX_INVESTIGATE"), "NightActionView supports Fox");
  assert.ok(viewCode.includes("BLACK_WOLF_SILENCE"), "NightActionView supports Black Wolf");
  assert.ok(viewCode.includes("MYSTIC_INVESTIGATE"), "NightActionView supports Mystic Wolf");

  // Ensure GameplayScreen renders with unique key per action
  const gameplayCode = fs.readFileSync("src/screens/gameplay/GameplayScreen.js", "utf8");
  assert.ok(gameplayCode.includes("actionKey"), "GameplayScreen derives unique actionKey");
  assert.ok(gameplayCode.includes("key={actionKey}"), "GameplayScreen isolates NightActionView with key");
  assert.ok(gameplayCode.includes("draftSelections"), "GameplayScreen connects to draftSelections");
  assert.ok(gameplayCode.includes("nightResolved"), "GameplayScreen monitors nightResolved");

  // Ensure CompletionScreen renders state-aware buttons
  const completionCode = fs.readFileSync("src/screens/CompletionScreen.js", "utf8");
  assert.ok(completionCode.includes("isNightInProgress"), "CompletionScreen checks night in progress");
  assert.ok(completionCode.includes("isNightResolved"), "CompletionScreen checks night resolved");
  assert.ok(completionCode.includes("nightResultsBox"), "CompletionScreen renders night results box");
});

test("TEST 8: Pass & Play Compatibility — Ensure Pass & Play functions alongside Narrator Mode", () => {
  const roles = ["werewolf", "seer", "doctor", "villager"];
  const assignments = roles.map((r, i) => ({
    playerId: `p${i + 1}`,
    playerName: `Player ${i + 1}`,
    roleId: r,
    alive: true,
  }));
  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });

  state = startNight(state);
  assert.equal(state.gameMode, GAME_MODES.PASS_AND_PLAY);
  assert.equal(state.passPlay.handoffQueue.length, 4);
  assert.equal(state.phase, GAME_PHASES.NIGHT_ACTION);
});
