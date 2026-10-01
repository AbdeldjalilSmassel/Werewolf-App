import "./setup-env.js";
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
  generateNightHandoffQueue,
  generateVotingHandoffQueue,
} from "../src/game/engine/GameEngine.js";
import { getScopedPlayerView } from "../src/game/engine/PlayerViewFilter.js";
import {
  checkWinCondition,
  checkInitialComposition,
  getLivingTeamCounts,
} from "../src/game/engine/WinCondition.js";
import { validateSetup } from "../src/game/validation.js";
import {
  tallyWolfVotes,
  resolveWolfKillTarget,
} from "../src/game/engine/WolfVoteResolver.js";
import { getInvestigativeTeam } from "../src/game/engine/roleRegistry.js";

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

  // All 5 living players must be in the queue (randomized order)
  assert.equal(state.passPlay.handoffQueue.length, 5);
  assert.deepEqual([...state.passPlay.handoffQueue].sort(), ["p1", "p2", "p3", "p4", "p5"]);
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
  assert.deepEqual([...state.passPlay.handoffQueue].sort(), ["p1", "p2", "p3"]);
  assert.equal(state.passPlay.handoffIndex, 0);

  // Each player votes when they receive the phone (p1 votes p2, villagers vote p1)
  while (state.phase === GAME_PHASES.VOTING) {
    const currentVoterId = state.passPlay.handoffQueue[state.passPlay.handoffIndex];
    const targetId = currentVoterId === "p1" ? "p2" : "p1";
    const res = submitPassPlayVote(state, currentVoterId, targetId);
    assert.equal(res.success, true);
    state = res.state;
  }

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

test("TEST 25: Wolf & Village win conditions (parity between living wolves and village-side, dead excluded, special roles counted)", () => {
  // 1 wolf + 1 villager -> wolves win
  let result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "villager", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 2 wolves + 2 villagers -> wolves win
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "werewolf", alive: true },
    { id: "p3", roleId: "villager", alive: true },
    { id: "p4", roleId: "villager", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 3 wolves + 3 villagers -> wolves win
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "werewolf", alive: true },
    { id: "p3", roleId: "fatherWolf", alive: true },
    { id: "p4", roleId: "villager", alive: true },
    { id: "p5", roleId: "villager", alive: true },
    { id: "p6", roleId: "villager", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 2 wolves + 3 villagers -> no win yet
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "werewolf", alive: true },
    { id: "p3", roleId: "villager", alive: true },
    { id: "p4", roleId: "villager", alive: true },
    { id: "p5", roleId: "villager", alive: true },
  ]);
  assert.equal(result.ended, false);
  assert.equal(result.winner, null);

  // 1 wolf + 2 villagers -> no win yet during gameplay (parity not reached)
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "villager", alive: true },
    { id: "p3", roleId: "villager", alive: true },
  ]);
  assert.equal(result.ended, false);
  assert.equal(result.winner, null);

  // 0 living wolves -> village wins
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: false },
    { id: "p2", roleId: "villager", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.VILLAGE);

  // Dead wolves excluded: 2 wolves (1 dead, 1 alive) + 2 villagers (both alive) -> 1 living wolf vs 2 village -> null
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "werewolf", alive: false },
    { id: "p3", roleId: "villager", alive: true },
    { id: "p4", roleId: "villager", alive: true },
  ]);
  assert.equal(result.ended, false);
  assert.equal(result.winner, null);

  // Special village roles counted as village: 1 wolf + 1 seer -> parity -> wolf wins
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "seer", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 1 wolf + 1 doctor + 1 witch -> 1 wolf vs 2 village -> null
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "doctor", alive: true },
    { id: "p3", roleId: "witch", alive: true },
  ]);
  assert.equal(result.ended, false);
  assert.equal(result.winner, null);
});

test("TEST 26: Pre-game setup validation rejects compositions that already satisfy win conditions (1w+1v, 1w+2v, 2w+2v, 0w)", () => {
  // checkInitialComposition:
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 1 }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 2 }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 2, villagerCount: 2 }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 0, villagerCount: 4 }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 2, villagerCount: 3 }).valid,
    true,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 3 }).valid,
    true,
  );

  // validateSetup integration:
  // 1 wolf + 2 villagers (total 3 players) -> invalid with WOLVES_ALREADY_WIN
  const v1 = validateSetup({
    playerCount: 3,
    roleQuantities: { werewolf: 1, villager: 2 },
  });
  assert.equal(v1.valid, false);
  assert.ok(v1.errors.some((e) => e.code === "WOLVES_ALREADY_WIN"));

  // 2 wolves + 2 villagers (total 4 players) -> invalid with WOLVES_ALREADY_WIN
  const v2 = validateSetup({
    playerCount: 4,
    roleQuantities: { werewolf: 2, villager: 2 },
  });
  assert.equal(v2.valid, false);
  assert.ok(v2.errors.some((e) => e.code === "WOLVES_ALREADY_WIN"));

  // 0 wolves + 4 villagers -> invalid with NO_WEREWOLF
  const v3 = validateSetup({
    playerCount: 4,
    roleQuantities: { villager: 4 },
  });
  assert.equal(v3.valid, false);
  assert.ok(v3.errors.some((e) => e.code === "NO_WEREWOLF"));

  // 1 wolf + 3 villagers (total 4 players) -> valid!
  const v4 = validateSetup({
    playerCount: 4,
    roleQuantities: { werewolf: 1, villager: 3 },
  });
  assert.equal(v4.valid, true);

  // 2 wolves + 3 villagers (total 5 players) -> valid!
  const v5 = validateSetup({
    playerCount: 5,
    roleQuantities: { werewolf: 2, villager: 3 },
  });
  assert.equal(v5.valid, true);
});

test("TEST 27: Randomization of phone-passing order preserves turns without mutating player order or IDs", () => {
  const roles = ["werewolf", "seer", "doctor", "villager", "villager"];
  const state = createGame(roles);
  const originalPlayerIds = state.players.map((p) => p.id);

  // Night queue
  const nightQueue = generateNightHandoffQueue(state);
  assert.equal(nightQueue.length, 5);
  // All living players present with no duplicates
  assert.equal(new Set(nightQueue).size, 5);
  for (const id of originalPlayerIds) {
    assert.ok(nightQueue.includes(id));
  }
  // Original player order in state.players was not mutated
  assert.deepEqual(state.players.map((p) => p.id), originalPlayerIds);

  // Voting queue
  const votingQueue = generateVotingHandoffQueue(state);
  assert.equal(votingQueue.length, 5);
  assert.equal(new Set(votingQueue).size, 5);
  for (const id of originalPlayerIds) {
    assert.ok(votingQueue.includes(id));
  }
  assert.deepEqual(state.players.map((p) => p.id), originalPlayerIds);

  // Cupid night 1 priority
  const cupidState = createGame(["cupid", "werewolf", "villager", "villager", "villager"]);
  const cupidQueue = generateNightHandoffQueue(cupidState);
  assert.equal(cupidQueue[0], "p1"); // Cupid is placed first on night 1
});

test("TEST 28: Witch revival before Doctor action preserves revival and prevents double-potion consumption", () => {
  const roles = ["werewolf", "witch", "doctor", "villager", "villager"];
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

  // 1. Werewolf attacks p4 (Villager)
  state = submitPassPlayNightAction(state, "p1", { targetId: "p4" }).state;

  // 2. Witch uses revive potion on p4
  const witchRes = submitPassPlayNightAction(state, "p2", { heal: true });
  state = witchRes.state;
  assert.equal(state.roleState.witch.healingPotions, 0); // Potion consumed

  // 3. Doctor wakes up later and ALSO protects p4
  const doctorRes = submitPassPlayNightAction(state, "p3", { targetId: "p4" });
  state = doctorRes.state;

  // Doctor action succeeded
  assert.equal(state.pendingNightActions.doctorTarget, "p4");
  // Witch potion was NOT consumed again or affected
  assert.equal(state.roleState.witch.healingPotions, 0);

  // Pass turns for remaining players (p4, p5)
  state = submitPassPlayNightAction(state, "p4", {}).state;
  state = submitPassPlayNightAction(state, "p5", {}).state;

  // Night resolves to Daybreak
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  // p4 survived! Zero casualties
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.players.find((p) => p.id === "p4").alive, true);
});

test("TEST 29: Day phase announces Seer vision (Wolf vs Innocent) without leaking identity, and treats infected wolves as village", () => {
  // getInvestigativeTeam checks:
  assert.equal(
    getInvestigativeTeam({ roleId: "werewolf" }),
    TEAMS.WEREWOLF,
  );
  assert.equal(
    getInvestigativeTeam({ roleId: "villager" }),
    TEAMS.VILLAGE,
  );
  assert.equal(
    getInvestigativeTeam({ roleId: "lycan" }),
    TEAMS.WEREWOLF, // Lycan appears as werewolf
  );
  assert.equal(
    getInvestigativeTeam({ roleId: "werewolf", infected: true }),
    TEAMS.VILLAGE, // Infected wolf appears as village
  );
  assert.equal(
    getInvestigativeTeam({ roleId: "infectedWolf" }),
    TEAMS.VILLAGE, // infectedWolf role appears as village
  );

  // Pass & Play investigation test
  const roles = ["seer", "werewolf", "villager", "villager"];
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

  // Seer investigates werewolf (p2)
  const res = investigatePassPlayTarget(state, "p1", "p2");
  assert.equal(res.success, true);
  assert.equal(res.investigation.resultTeam, TEAMS.WEREWOLF);
  assert.equal(res.state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);

  // Seer investigates infected wolf
  const infectedPlayer = { id: "p5", name: "Infected Player", roleId: "villager", infected: true, alive: true };
  state.players.push(infectedPlayer);
  const resInfected = investigatePassPlayTarget(state, "p1", "p5");
  assert.equal(resInfected.success, true);
  assert.equal(resInfected.investigation.resultTeam, TEAMS.VILLAGE);
});

test("TEST 30: Sequential wolf discussion & messaging enforce strict progressive privacy and prevent leakage", () => {
  const roles = ["werewolf", "werewolf", "werewolf", "villager", "villager"];
  const assignments = roles.map((r, i) => ({
    playerId: `w${i + 1}`,
    playerName: `Wolf ${i + 1}`,
    roleId: r,
    alive: true,
  }));
  assignments[3] = { playerId: "v1", playerName: "Villager 1", roleId: "villager", alive: true };
  assignments[4] = { playerId: "v2", playerName: "Villager 2", roleId: "villager", alive: true };

  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  // Deterministic handoff queue: w1 -> w2 -> w3 -> v1 -> v2
  state = startNight(state, { handoffQueue: ["w1", "w2", "w3", "v1", "v2"] });

  // 1. Wolf 1 takes the phone
  const viewW1 = getScopedPlayerView(state, "w1");
  assert.equal(viewW1.previousWolfVotes.length, 0); // First wolf sees NO previous votes
  assert.equal(viewW1.currentWolfTarget, null);

  // W1 votes for v1 and writes a message
  state = submitPassPlayNightAction(state, "w1", {
    targetId: "v1",
    message: "Let's target Villager 1 first",
  }).state;

  // 2. Wolf 2 takes the phone
  const viewW2 = getScopedPlayerView(state, "w2");
  assert.equal(viewW2.previousWolfVotes.length, 1);
  assert.equal(viewW2.previousWolfVotes[0].wolfId, "w1");
  assert.equal(viewW2.previousWolfVotes[0].targetId, "v1");
  assert.equal(viewW2.previousWolfVotes[0].message, "Let's target Villager 1 first");
  // W2 does NOT see W3
  assert.ok(!viewW2.previousWolfVotes.some((v) => v.wolfId === "w3"));

  // W2 votes for v2 and writes a message
  state = submitPassPlayNightAction(state, "w2", {
    targetId: "v2",
    message: "No, Villager 2 is more dangerous",
  }).state;

  // 3. Wolf 3 takes the phone
  const viewW3 = getScopedPlayerView(state, "w3");
  assert.equal(viewW3.previousWolfVotes.length, 2);
  assert.equal(viewW3.previousWolfVotes[0].wolfId, "w1");
  assert.equal(viewW3.previousWolfVotes[0].targetId, "v1");
  assert.equal(viewW3.previousWolfVotes[1].wolfId, "w2");
  assert.equal(viewW3.previousWolfVotes[1].targetId, "v2");

  // W3 votes for v2
  state = submitPassPlayNightAction(state, "w3", {
    targetId: "v2",
    message: "Agree with w2",
  }).state;

  // Majority check: v1 had 1 vote, v2 had 2 votes -> v2 is resolved!
  assert.equal(state.pendingNightActions.werewolfTarget, "v2");

  // 4. Non-wolf privacy check (Villager 1 takes the phone)
  const viewV1 = getScopedPlayerView(state, "v1");
  assert.equal(viewV1.previousWolfVotes, undefined); // Zero wolf leakage
  assert.equal(viewV1.currentWolfTarget, undefined);
  assert.equal(viewV1.wolfTeammates, undefined);
});

test("TEST 31: Wolf majority voting, single-resolution random tie-breaking, and Father Wolf double weight", () => {
  const livingWolves = [
    { id: "w1", roleId: "werewolf" },
    { id: "w2", roleId: "werewolf" },
    { id: "w3", roleId: "werewolf" },
    { id: "fw", roleId: "fatherWolf" },
  ];

  // Majority: 3 normal wolves: w1 -> A, w2 -> A, w3 -> B
  const majorityVotes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "A" },
    { wolfId: "w3", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(majorityVotes, livingWolves), "A");

  // 3-way tie: w1 -> A, w2 -> B, w3 -> C (1 vote each)
  const tie3Votes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "w3", targetId: "C" },
  ];
  // Deterministic tie resolution via randomFn
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0), "A");
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0.4), "B");
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0.99), "C");

  // 2-2 tie: w1 -> A, w2 -> A, w3 -> B, w4 -> B
  const tie2Votes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "A" },
    { wolfId: "w3", targetId: "B" },
    { wolfId: "fw", targetId: "B", voteWeight: 1 }, // temporary weight 1 to test 2-2 tie
  ];
  assert.equal(resolveWolfKillTarget(tie2Votes, livingWolves, () => 0), "A");
  assert.equal(resolveWolfKillTarget(tie2Votes, livingWolves, () => 0.99), "B");

  // Father Wolf double weight (alive):
  // w1 -> A (1), w2 -> B (1), fw -> B (2) -> B total 3, A total 1 -> B wins
  const fwVotes1 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "fw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes1, livingWolves), "B");

  // w1 -> A (1), w2 -> B (1), fw -> C (2) -> C total 2, A total 1, B total 1 -> C wins
  const fwVotes2 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "fw", targetId: "C" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes2, livingWolves), "C");

  // w1 -> A (1), fw -> B (2) -> B wins
  const fwVotes3 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "fw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes3, livingWolves), "B");

  // Dead Father Wolf: fw is NOT in livingWolves
  const livingWithoutFW = livingWolves.filter((w) => w.id !== "fw");
  const fwDeadVotes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "fw", targetId: "B" }, // dead FW vote ignored
  ];
  assert.equal(resolveWolfKillTarget(fwDeadVotes, livingWithoutFW), "A");
});



