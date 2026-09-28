import test from "node:test";
import assert from "node:assert/strict";
import {
  GAME_PHASES,
  ACTION_TYPES,
  TEAMS,
  WINNERS,
  TIE_BREAKERS,
  GAME_MODES,
  HANDOFF_STAGES,
} from "../src/game/engine/constants.js";
import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  resolveNight,
  proceedToDiscussion,
  proceedToVoting,
  submitVote,
  resolveVoting,
  submitDeathTrigger,
  proceedToNextNight,
  setPassPlayHandoffStage,
  submitPassPlayNightAction,
  submitPassPlayVote,
  investigatePassPlayTarget,
} from "../src/game/engine/GameEngine.js";
import { getScopedPlayerView } from "../src/game/engine/PlayerViewFilter.js";

// Helper to build standard game setups
function createGame(roles) {
  const assignments = roles.map((roleId, idx) => ({
    playerId: `p${idx + 1}`,
    playerName: `Player ${idx + 1}`,
    roleId,
    alive: true,
  }));
  return createInitialGameState({ assignments });
}

test("TEST 1: 3+ villagers + werewolf + seer + doctor initializes properly", () => {
  const state = createGame([
    "villager",
    "villager",
    "villager",
    "werewolf",
    "seer",
    "doctor",
  ]);

  assert.equal(state.players.length, 6);
  assert.equal(state.players.filter((p) => p.alive).length, 6);
  assert.equal(state.phase, GAME_PHASES.SETUP);

  const night1 = startNight(state);
  assert.equal(night1.phase, GAME_PHASES.NIGHT_INTRO);
  assert.equal(night1.nightNumber, 1);
  // Default order: doctor, werewolf, seer
  assert.equal(night1.currentNightActions.length, 3);
  assert.equal(night1.currentNightActions[0].roleId, "doctor");
  assert.equal(night1.currentNightActions[1].roleId, "werewolf");
  assert.equal(night1.currentNightActions[2].roleId, "seer");
});

test("TEST 2: Werewolf attacks player, Doctor protects that player -> player survives", () => {
  let state = createGame(["werewolf", "doctor", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Doctor acts -> protects p3 (villager)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "doctor");
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p3",
  });
  assert.equal(res.success, true);
  state = res.state;

  // Werewolf acts -> attacks p3 (villager)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "werewolf");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  assert.equal(res.success, true);
  state = res.state;

  // All night actions finished, should be at DAYBREAK
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.players.find((p) => p.id === "p3").alive, true);
});

test("TEST 3: Werewolf attacks player, Doctor protects someone else -> target dies", () => {
  let state = createGame(["werewolf", "doctor", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Doctor protects p4
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p4",
  });
  state = res.state;

  // Werewolves attack p3
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 1);
  assert.equal(state.nightResults.deaths[0].playerId, "p3");
  assert.equal(state.players.find((p) => p.id === "p3").alive, false);
});

test("TEST 4: Seer investigates Werewolf -> Seer receives Werewolf-side result", () => {
  let state = createGame(["werewolf", "seer", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolf attacks p3
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  // Seer investigates p1 (werewolf)
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p1",
  });
  state = res.state;

  assert.ok(state.nightResults.investigation);
  assert.equal(state.nightResults.investigation.targetId, "p1");
  assert.equal(state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);
});

test("TEST 5: Witch saves werewolf victim -> victim survives -> potion becomes unavailable", () => {
  let state = createGame(["werewolf", "witch", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolves attack p3
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  // Witch saves victim
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "witch");
  assert.equal(state.roleState.witch.healingPotions, 1);

  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.players.find((p) => p.id === "p3").alive, true);
  assert.equal(state.roleState.witch.healingPotions, 0);
});

test("TEST 6: Witch poisons player -> player dies -> poison becomes unavailable", () => {
  let state = createGame(["werewolf", "witch", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolves attack p3
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  // Witch heals p3 and poisons p4
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
    poisonTargetId: "p4",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  // p3 survived (healed), p4 died (poisoned)
  assert.equal(state.nightResults.deaths.length, 1);
  assert.equal(state.nightResults.deaths[0].playerId, "p4");
  assert.equal(state.players.find((p) => p.id === "p4").alive, false);
  assert.equal(state.players.find((p) => p.id === "p3").alive, true);
  assert.equal(state.roleState.witch.poisonPotions, 0);
  assert.equal(state.roleState.witch.healingPotions, 0);
});

test("TEST 7: Hunter dies -> Hunter gets death-triggered action", () => {
  let state = createGame(["werewolf", "hunter", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolf kills hunter (p2)
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p2",
  });
  state = res.state;

  // Hunter died -> triggers death action before daybreak
  assert.equal(state.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(state.activeDeathTrigger.type, "hunter");

  // Hunter shoots werewolf p1!
  res = submitDeathTrigger(state, { targetId: "p1" });
  state = res.state;

  // Werewolf died -> Village victory immediately detected!
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, WINNERS.VILLAGE);
  assert.equal(state.players.find((p) => p.id === "p1").alive, false);
  assert.equal(state.players.find((p) => p.id === "p2").alive, false);
});

test("TEST 8: Cupid links two players -> one lover dies -> other lover dies according to rules", () => {
  let state = createGame(["cupid", "werewolf", "villager", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Cupid links p3 and p4
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "cupid");
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.CUPID_LINK,
    targetA: "p3",
    targetB: "p4",
  });
  state = res.state;

  // Werewolf kills lover p3
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  // Both lovers die!
  assert.equal(state.nightResults.deaths.length, 2);
  const deadIds = state.nightResults.deaths.map((d) => d.playerId);
  assert.ok(deadIds.includes("p3"));
  assert.ok(deadIds.includes("p4"));
  assert.equal(state.players.find((p) => p.id === "p3").alive, false);
  assert.equal(state.players.find((p) => p.id === "p4").alive, false);
});

test("TEST 9: Dead player attempts night action -> rejected", () => {
  let state = createGame(["werewolf", "seer", "villager", "villager"]);
  // Mark seer as dead
  state.players.find((p) => p.id === "p2").alive = false;

  state = startNight(state);
  // Seer should not even be in eligible actions
  const seerAction = state.currentNightActions.find((a) => a.roleId === "seer");
  assert.equal(seerAction, undefined);

  state = proceedFromNightIntro(state);
  // If we try to submit seer action anyway, it should be rejected
  const res = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p1",
  });
  assert.equal(res.success, false);
});

test("TEST 10: Dead player attempts vote -> rejected", () => {
  let state = createGame(["werewolf", "villager", "villager", "villager"]);
  // Mark p2 dead
  state.players.find((p) => p.id === "p2").alive = false;

  state.phase = GAME_PHASES.VOTING;
  const res = submitVote(state, { voterId: "p2", targetId: "p1" });
  assert.equal(res.success, false);
  assert.ok(res.error.includes("Dead players"));
});

test("TEST 11: All Werewolves die -> Village victory immediately detected", () => {
  let state = createGame(["werewolf", "villager", "villager", "villager"]);
  state.phase = GAME_PHASES.VOTING;

  // Living villagers vote out p1 (werewolf)
  submitVote(state, { voterId: "p2", targetId: "p1" });
  submitVote(state, { voterId: "p3", targetId: "p1" });
  state.votes = { p2: "p1", p3: "p1" };

  state = resolveVoting(state);

  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, WINNERS.VILLAGE);
});

test("TEST 12: Werewolves reach their configured victory condition -> Werewolf victory immediately detected", () => {
  // 2 werewolves and 2 villagers -> Parity reached!
  let state = createGame(["werewolf", "werewolf", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Wolves kill p3 -> living werewolves (2), living villagers (2) -> Parity!
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, WINNERS.WEREWOLF);
});

test("TEST 13: Multiple simultaneous deaths -> all effects resolve correctly", () => {
  // Werewolf kills p3, Witch poisons p4, p3 and p5 are lovers
  let state = createGame(["cupid", "werewolf", "witch", "villager", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Cupid links p4 and p5
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.CUPID_LINK,
    targetA: "p4",
    targetB: "p5",
  });
  state = res.state;

  // Werewolf kills p6
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p6",
  });
  state = res.state;

  // Witch poisons p4 (lover)
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    poisonTargetId: "p4",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  // p6 died by wolf, p4 died by poison, p5 died by heartbreak from p4!
  const deadIds = state.nightResults.deaths.map((d) => d.playerId);
  assert.equal(deadIds.length, 3);
  assert.ok(deadIds.includes("p6"));
  assert.ok(deadIds.includes("p4"));
  assert.ok(deadIds.includes("p5"));
});

test("TEST 14: Tie vote -> correct configured tie behavior (no elimination)", () => {
  let state = createGame(["werewolf", "villager", "villager", "villager"]);
  state.phase = GAME_PHASES.VOTING;
  state.tieBreaker = TIE_BREAKERS.NO_ELIMINATION;

  // p1 votes for p2, p2 votes for p1
  state.votes = { p1: "p2", p2: "p1" };

  state = resolveVoting(state);

  assert.equal(state.phase, GAME_PHASES.VOTE_RESOLUTION);
  assert.equal(state.dayResults.eliminatedPlayerId, null);
  assert.equal(state.dayResults.deaths.length, 0);
  assert.equal(state.players.filter((p) => p.alive).length, 4);
});

test("TEST 15: First night -> first-night-only actions occur, normal-night behaves correctly", () => {
  let state = createGame(["cupid", "werewolf", "doctor", "villager", "villager", "villager"]);
  
  // Night 1: Cupid should be eligible
  state = startNight(state);
  assert.equal(state.nightNumber, 1);
  const night1Roles = state.currentNightActions.map((a) => a.roleId);
  assert.ok(night1Roles.includes("cupid"));

  state = proceedFromNightIntro(state);
  // Cupid links
  state = submitNightAction(state, { actionType: ACTION_TYPES.CUPID_LINK, targetA: "p4", targetB: "p5" }).state;
  // Doctor protects
  state = submitNightAction(state, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p4" }).state;
  // Wolves attack
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p6" }).state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);

  // Transition through Day
  state = proceedToDiscussion(state);
  state = proceedToVoting(state);
  state = resolveVoting(state);
  assert.equal(state.phase, GAME_PHASES.VOTE_RESOLUTION);

  // Night 2: Cupid should NOT be eligible
  state = proceedToNextNight(state);
  assert.equal(state.nightNumber, 2);
  const night2Roles = state.currentNightActions.map((a) => a.roleId);
  assert.ok(!night2Roles.includes("cupid"));
  assert.ok(night2Roles.includes("doctor"));
  assert.ok(night2Roles.includes("werewolf"));
});

test("TEST 16: Complete End-to-End Playthrough Simulation (Night 1 to Village Victory)", () => {
  let state = createGame(["cupid", "werewolf", "doctor", "seer", "witch", "villager"]);

  // Start Night 1
  state = startNight(state);
  assert.equal(state.nightNumber, 1);
  state = proceedFromNightIntro(state);

  // 1. Cupid links p4 (seer) and p6 (villager)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "cupid");
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.CUPID_LINK,
    targetA: "p4",
    targetB: "p6",
  });
  assert.equal(res.success, true);
  state = res.state;

  // 2. Doctor protects p6
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "doctor");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p6",
  });
  assert.equal(res.success, true);
  state = res.state;

  // 3. Werewolf attacks p4 (seer)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "werewolf");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p4",
  });
  assert.equal(res.success, true);
  state = res.state;

  // 4. Seer investigates p2 (werewolf)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "seer");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p2",
  });
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);

  // 5. Witch heals p4
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "witch");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
  });
  assert.equal(res.success, true);
  state = res.state;

  // Daybreak check: p4 was healed, 0 deaths!
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);

  // Day Discussion
  state = proceedToDiscussion(state);
  assert.equal(state.phase, GAME_PHASES.DISCUSSION);

  // Day Voting
  state = proceedToVoting(state);
  assert.equal(state.phase, GAME_PHASES.VOTING);

  // Players vote for werewolf p2
  submitVote(state, { voterId: "p1", targetId: "p2" });
  submitVote(state, { voterId: "p3", targetId: "p2" });
  submitVote(state, { voterId: "p4", targetId: "p2" });
  state.votes = { p1: "p2", p3: "p2", p4: "p2" };

  // Resolve Vote -> Werewolf eliminated
  state = resolveVoting(state);

  // Win condition -> Village victory!
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.gameOver, true);
  assert.equal(state.winner, WINNERS.VILLAGE);
  assert.equal(state.players.find((p) => p.id === "p2").alive, false);
});

test("TEST 17: Doctor consecutive protection restriction is enforced by engine", () => {
  let state = createGame(["doctor", "werewolf", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Doctor protects p3 on Night 1
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p3",
  });
  assert.equal(res.success, true);
  state = res.state;

  // Wolves kill p4
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p4",
  });
  state = res.state;

  // Daybreak -> Discussion -> Voting (abstain) -> Next Night
  state = proceedToDiscussion(state);
  state = proceedToVoting(state);
  state = resolveVoting(state);
  state = proceedToNextNight(state);

  assert.equal(state.nightNumber, 2);
  state = proceedFromNightIntro(state);

  // Doctor attempts to protect p3 again on Night 2 -> Engine must reject!
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p3",
  });
  assert.equal(res.success, false);
  assert.ok(res.error.includes("consecutive") || res.error.includes("two nights"));

  // Doctor protects p1 instead -> accepted
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p1",
  });
  assert.equal(res.success, true);
});

test("TEST 18: Mayor voting weight breaks ties", () => {
  let state = createGame(["werewolf", "villager", "villager", "villager"]);
  state.phase = GAME_PHASES.VOTING;
  // Designate p2 as Mayor
  state.mayorPlayerId = "p2";

  // p1 votes for p2 (1 vote)
  // p2 (Mayor) votes for p1 (2 votes!)
  state.votes = { p1: "p2", p2: "p1" };

  state = resolveVoting(state);

  // p1 has 2 votes, p2 has 1 vote -> p1 (werewolf) eliminated!
  assert.equal(state.dayResults.eliminatedPlayerId, "p1");
  assert.equal(state.dayResults.tally["p1"], 2);
  assert.equal(state.dayResults.tally["p2"], 1);
});

test("TEST 19: Lycan appears as Werewolf to Seer but belongs to Village team", () => {
  let state = createGame(["werewolf", "seer", "lycan", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Wolves attack p4
  state = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p4",
  }).state;

  // Seer investigates Lycan (p3)
  const res = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p3",
  });
  state = res.state;

  // Seer receives Werewolf team
  assert.equal(state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);
  // But player team is Village
  assert.equal(state.players.find((p) => p.id === "p3").team, TEAMS.VILLAGE);
});

test("TEST 20: Pass & Play: All living players queued for night; privacy filter returns ONLY scoped player info", () => {
  const roles = ["werewolf", "werewolf", "seer", "doctor", "villager"];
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

  // All 5 living players must be in the queue in order
  assert.equal(state.passPlay.handoffQueue.length, 5);
  assert.deepEqual(state.passPlay.handoffQueue, ["p1", "p2", "p3", "p4", "p5"]);
  assert.equal(state.passPlay.handoffIndex, 0);
  assert.equal(state.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Check scoped view for p1 (Werewolf)
  const p1View = getScopedPlayerView(state, "p1");
  assert.equal(p1View.roleId, "werewolf");
  assert.equal(p1View.team, TEAMS.WEREWOLF);
  assert.equal(p1View.wolfTeammates.length, 1);
  assert.equal(p1View.wolfTeammates[0].id, "p2");
  // CRITICAL: Must not leak roles of p3, p4, p5!
  assert.equal(p1View.livingTargets.length, 5);
  p1View.livingTargets.forEach((t) => {
    assert.strictEqual(t.roleId, undefined);
    assert.strictEqual(t.team, undefined);
  });

  // Check scoped view for p5 (Villager)
  const p5View = getScopedPlayerView(state, "p5");
  assert.equal(p5View.roleId, "villager");
  assert.strictEqual(p5View.wolfTeammates, undefined);
  assert.strictEqual(p5View.hasWolfAction, undefined);
  assert.strictEqual(p5View.hasSeerAction, undefined);
  assert.strictEqual(p5View.hasDoctorAction, undefined);
  p5View.livingTargets.forEach((t) => {
    assert.strictEqual(t.roleId, undefined);
    assert.strictEqual(t.team, undefined);
  });
});

test("TEST 21: Pass & Play: Full night cycle completes via handoffs and auto-resolves to Daybreak", () => {
  const roles = ["werewolf", "doctor", "seer", "villager"];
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
  assert.equal(state.phase, GAME_PHASES.NIGHT_ACTION);

  // Player 1 (Werewolf) attacks Player 4
  state = setPassPlayHandoffStage(state, HANDOFF_STAGES.CONFIRM);
  state = setPassPlayHandoffStage(state, HANDOFF_STAGES.ACTIVE);
  let res = submitPassPlayNightAction(state, "p1", { targetId: "p4" });
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.passPlay.handoffIndex, 1); // Advanced to Player 2
  assert.equal(state.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Player 2 (Doctor) protects Player 3 (Doctor does NOT protect p4)
  res = submitPassPlayNightAction(state, "p2", { targetId: "p3" });
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.passPlay.handoffIndex, 2); // Advanced to Player 3

  // Player 3 (Seer) investigates Player 1
  const invRes = investigatePassPlayTarget(state, "p3", "p1");
  assert.equal(invRes.success, true);
  assert.equal(invRes.investigation.resultTeam, TEAMS.WEREWOLF);
  state = invRes.state;

  res = submitPassPlayNightAction(state, "p3", { targetId: "p1" });
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.passPlay.handoffIndex, 3); // Advanced to Player 4

  // Player 4 (Villager) takes phone, sees sleeping text, passes
  res = submitPassPlayNightAction(state, "p4", {});
  assert.equal(res.success, true);
  state = res.state;

  // Last player finished -> Night AUTOMATICALLY resolved!
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.dayNumber, 1);
  // Player 4 was attacked and not protected -> died!
  assert.equal(state.players.find((p) => p.id === "p4").alive, false);
  assert.equal(state.nightResults.deaths.length, 1);
  assert.equal(state.nightResults.deaths[0].playerId, "p4");
});

test("TEST 22: Pass & Play: Secret voting handoff queue auto-resolves elimination & win detection", () => {
  const roles = ["werewolf", "villager", "villager"];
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

  // Jump to Discussion then Voting
  state.phase = GAME_PHASES.DISCUSSION;
  state = proceedToVoting(state);

  assert.equal(state.phase, GAME_PHASES.VOTING);
  assert.deepEqual(state.passPlay.handoffQueue, ["p1", "p2", "p3"]);
  assert.equal(state.passPlay.handoffIndex, 0);

  // Player 1 votes for p2
  let res = submitPassPlayVote(state, "p1", "p2");
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.passPlay.handoffIndex, 1);

  // Player 2 votes for p1 (werewolf)
  res = submitPassPlayVote(state, "p2", "p1");
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.passPlay.handoffIndex, 2);

  // Player 3 votes for p1 (werewolf)
  res = submitPassPlayVote(state, "p3", "p1");
  assert.equal(res.success, true);
  state = res.state;

  // All votes submitted -> Voting AUTOMATICALLY resolved!
  // p1 had 2 votes vs p2 had 1 vote -> p1 eliminated -> Werewolf died -> Village Wins!
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.gameOver, true);
  assert.equal(state.winner, WINNERS.VILLAGE);
  assert.equal(state.players.find((p) => p.id === "p1").alive, false);
});

test("TEST 23: Pass & Play: Hunter eliminated in voting gets queued for private death trigger handoff", () => {
  const roles = ["werewolf", "hunter", "villager"];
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

  state.phase = GAME_PHASES.DISCUSSION;
  state = proceedToVoting(state);

  // p1 and p3 vote out Hunter (p2)
  state = submitPassPlayVote(state, "p1", "p2").state;
  state = submitPassPlayVote(state, "p2", "p1").state;
  state = submitPassPlayVote(state, "p3", "p2").state;

  // Voting resolved: p2 (hunter) died, but before ending, Hunter triggers death action!
  assert.equal(state.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(state.activeDeathTrigger.type, "hunter");
  assert.deepEqual(state.passPlay.handoffQueue, ["p2"]);
  assert.equal(state.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Hunter (p2) gets phone, shoots werewolf (p1)
  const res = submitDeathTrigger(state, { targetId: "p1" });
  assert.equal(res.success, true);
  state = res.state;

  // Werewolf died -> Village Victory!
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, WINNERS.VILLAGE);
});

test("TEST 24: Pass & Play: Witch sees werewolf victim, heals victim, and poisons werewolf", () => {
  const roles = ["werewolf", "witch", "villager"];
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

  // Player 1 (Werewolf) attacks Player 3 (Villager)
  state = submitPassPlayNightAction(state, "p1", { targetId: "p3" }).state;

  // Player 2 (Witch) takes the phone
  const witchView = getScopedPlayerView(state, "p2");
  assert.equal(witchView.roleId, "witch");
  assert.equal(witchView.werewolfVictim.id, "p3"); // Witch sees who was attacked
  assert.equal(witchView.healingPotions, 1);
  assert.equal(witchView.poisonPotions, 1);

  // Witch heals p3 and poisons p1 (the werewolf!)
  state = submitPassPlayNightAction(state, "p2", { heal: true, poisonTargetId: "p1" }).state;

  // Player 3 (Villager) passes phone
  state = submitPassPlayNightAction(state, "p3", {}).state;

  // Night auto-resolved!
  // p3 was healed -> alive!
  // p1 was poisoned -> dead!
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.winner, WINNERS.VILLAGE);
  assert.equal(state.players.find((p) => p.id === "p3").alive, true);
  assert.equal(state.players.find((p) => p.id === "p1").alive, false);
});



