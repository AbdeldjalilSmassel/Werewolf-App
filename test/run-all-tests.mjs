import "./setup-env.js";
import "./test-card-assets.mjs";
import "./test-manual-assignment.mjs";
import "./test-reveal-flow.mjs";
import "./test-game-storage.mjs";
import "./test-previous-games-flow.mjs";
import "./test-custom-presets.mjs";
import "./test-night-order.mjs";
import "./test-narrator-flow.mjs";
import "./test-narrator-roster-sync.mjs";
import "./test-performance.mjs";
import "./test-stability-fixes.mjs";
import "./test-role-descriptions-upgrade.mjs";
import "./test-card-scrolling.mjs";
import "./test-card-interaction-repair.mjs";
import "./test-eas-production-apk.mjs";
import "./test-split-setup-flow.mjs";
import "./test-guides.mjs";
import "./test-narrator-improvements.mjs";
import "./test-narrator-render-stability.mjs";
import "./test-phase8-status-and-night-memory.mjs";
import "./test-wolf-win-conditions.mjs";
import "./test-design-tokens.mjs";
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
  skipDay1Vote,
  investigatePassPlayTarget,
  compareDetectivePassPlayTargets,
  proceedToHangmanBonusVote,
  generateNightHandoffQueue,
  generateVotingHandoffQueue,
  generateMayorHandoffQueue,
  startMayorElection,
  setMayorElectionCandidates,
  submitMayorVote,
  submitPassPlayMayorVote,
  resolveMayorElection,
  proceedFromMayorElection,
} from "../src/game/engine/GameEngine.js";
import {
  GAME_PRESETS,
  getAllPresets,
  getPresetById,
  applyPresetToSetup,
} from "../src/game/presets.js";
import {
  getScopedPlayerView,
  getVisibleDaybreakAnnouncements,
} from "../src/game/engine/PlayerViewFilter.js";
import {
  checkWinCondition,
  checkInitialComposition,
  getLivingTeamCounts,
} from "../src/game/engine/WinCondition.js";
import {
  validateSetup,
  isRoleLockedInGameMode,
  clampRoleQuantity,
} from "../src/game/validation.js";
import { buildRolePool } from "../src/game/distribution.js";
import {
  tallyWolfVotes,
  resolveWolfKillTarget,
  getWolfTiebreakRank,
} from "../src/game/engine/WolfVoteResolver.js";
import {
  getInvestigativeTeam,
  getSeerVisibleTeam,
  getFoxVisibleTeam,
  getDetectiveVisibleFaction,
  getMysticVisibleRole,
  getActualRole,
  getActualTeam,
  isPlayerWolfTeam,
} from "../src/game/engine/roleRegistry.js";
import {
  validateNightAction,
  validateVote,
  validateDeathTrigger,
} from "../src/game/engine/ActionValidator.js";
import { resolveElimination } from "../src/game/engine/DeathSystem.js";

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
  // Agreed night order: doctor, seer, werewolf
  assert.equal(night1.currentNightActions.length, 3);
  assert.equal(night1.currentNightActions[0].roleId, "doctor");
  assert.equal(night1.currentNightActions[1].roleId, "seer");
  assert.equal(night1.currentNightActions[2].roleId, "werewolf");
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
  let state = createGame(["werewolf", "witch", "villager", "villager", "villager", "villager"]);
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
  let state = createGame(["werewolf", "witch", "villager", "villager", "villager", "villager"]);
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolves attack p3
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p3",
  });
  state = res.state;

  // Verify attempting to heal AND poison in the same night is rejected
  const invalidRes = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    heal: true,
    poisonTargetId: "p4",
  });
  assert.equal(invalidRes.success, false);
  assert.ok(invalidRes.error.includes("Witch cannot heal and poison"));

  // Witch poisons p4 (healing remains available for next nights)
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WITCH_ACT,
    poisonTargetId: "p4",
  });
  state = res.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  // p3 died (wolf), p4 died (poisoned)
  assert.equal(state.nightResults.deaths.length, 2);
  const deadIds = state.nightResults.deaths.map((d) => d.playerId);
  assert.ok(deadIds.includes("p3"));
  assert.ok(deadIds.includes("p4"));
  assert.equal(state.players.find((p) => p.id === "p4").alive, false);
  assert.equal(state.players.find((p) => p.id === "p3").alive, false);
  assert.equal(state.roleState.witch.poisonPotions, 0);
  assert.equal(state.roleState.witch.healingPotions, 1);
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

  // 3. Seer investigates p2 (werewolf)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "seer");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p2",
  });
  assert.equal(res.success, true);
  state = res.state;
  assert.equal(state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);

  // 4. Werewolf attacks p4 (seer)
  assert.equal(state.currentNightActions[state.currentNightActionIndex].roleId, "werewolf");
  res = submitNightAction(state, {
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    targetId: "p4",
  });
  assert.equal(res.success, true);
  state = res.state;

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
  let state = createGame(["doctor", "werewolf", "villager", "villager", "villager"]);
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
  const roles = ["werewolf", "doctor", "seer", "villager", "villager"];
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

  // Player 5 (Villager) takes phone and passes -> triggers auto-resolve
  res = submitPassPlayNightAction(state, "p5", {});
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

test("TEST 24: Pass & Play: Witch gets order-independent conditional heal without leaking victim, and poisons separately", () => {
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

  state = startNight(state, { handoffQueue: ["p1", "p2", "p3"] });

  // Player 1 (Werewolf) attacks Player 3 (Villager)
  state = submitPassPlayNightAction(state, "p1", { targetId: "p3" }).state;

  // Player 2 (Witch) takes the phone: NO leak of victim identity or pending kill!
  const witchView = getScopedPlayerView(state, "p2");
  assert.equal(witchView.roleId, "witch");
  assert.equal(witchView.conditionalWitchHeal, true);
  assert.equal(witchView.hasSuccessfulWolfKill, false);
  assert.equal(witchView.werewolfVictim, null);
  assert.equal(witchView.healingPotions, 1);
  assert.equal(witchView.poisonPotions, 1);

  // Witch cannot use BOTH heal and poison on the same night
  const bothRes = submitPassPlayNightAction(state, "p2", { heal: true, poisonTargetId: "p1" });
  assert.equal(bothRes.success, false);

  // Witch poisons p1 (the werewolf!) -> p1 dies, p3 dies to wolf attack -> Game Over
  state = submitPassPlayNightAction(state, "p2", { poisonTargetId: "p1" }).state;
  assert.equal(state.roleState.witch.poisonPotions, 0);
  assert.equal(state.roleState.witch.healingPotions, 1);

  // Player 3 (Villager) passes phone -> Night auto-resolves!
  state = submitPassPlayNightAction(state, "p3", {}).state;

  assert.equal(state.players.find((p) => p.id === "p1").alive, false);
  assert.equal(state.players.find((p) => p.id === "p3").alive, false);
  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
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

  // 1 wolf + 2 villagers -> under Option 1 Parity (1W vs 2V), Werewolves win!
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "villager", alive: true },
    { id: "p3", roleId: "villager", alive: true },
  ]);
  assert.equal(result.ended, true);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 0 living wolves -> village wins
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: false },
    { id: "p2", roleId: "villager", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.VILLAGE);

  // Dead wolves excluded: 2 wolves (1 dead, 1 alive) + 3 villagers (all alive) -> 1 living wolf vs 3 village -> null
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "werewolf", alive: false },
    { id: "p3", roleId: "villager", alive: true },
    { id: "p4", roleId: "villager", alive: true },
    { id: "p5", roleId: "villager", alive: true },
  ]);
  assert.equal(result.ended, false);
  assert.equal(result.winner, null);

  // Special village roles counted as village: 1 wolf + 1 seer -> parity -> wolf wins
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "seer", alive: true },
  ]);
  assert.equal(result.winner, WINNERS.WEREWOLF);

  // 1 wolf + 1 doctor + 1 witch + 1 seer -> 1 wolf vs 3 village -> null
  result = checkWinCondition([
    { id: "p1", roleId: "werewolf", alive: true },
    { id: "p2", roleId: "doctor", alive: true },
    { id: "p3", roleId: "witch", alive: true },
    { id: "p4", roleId: "seer", alive: true },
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

test("TEST 28: Witch conditional heal before Doctor action auto-refunds potion at Dawn when Doctor also protects victim", () => {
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

  state = startNight(state, { handoffQueue: ["p1", "p2", "p3", "p4", "p5"] });

  // 1. Werewolf attacks p4 (Villager)
  state = submitPassPlayNightAction(state, "p1", { targetId: "p4" }).state;

  // 2. Witch arms conditional heal (not yet consumed until Dawn)
  const witchRes = submitPassPlayNightAction(state, "p2", { heal: true });
  state = witchRes.state;
  assert.equal(state.roleState.witch.healingPotions, 1);
  assert.equal(state.pendingNightActions.witchHeal, true);

  // 3. Doctor wakes up later and ALSO protects p4
  const doctorRes = submitPassPlayNightAction(state, "p3", { targetId: "p4" });
  state = doctorRes.state;
  assert.equal(state.pendingNightActions.doctorTarget, "p4");

  // Pass turns for remaining players (p4, p5)
  state = submitPassPlayNightAction(state, "p4", {}).state;
  state = submitPassPlayNightAction(state, "p5", {}).state;

  // Night resolves to Daybreak: p4 survived AND Witch potion was auto-refunded!
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.players.find((p) => p.id === "p4").alive, true);
  assert.equal(state.roleState.witch.healingPotions, 1);
});

test("TEST 29: Day phase announces Seer vision (Wolf vs Innocent) without leaking identity, and treats infected players as werewolf", () => {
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
    TEAMS.WEREWOLF, // Infected player appears as werewolf
  );
  assert.equal(
    getInvestigativeTeam({ roleId: "infectedWolf" }),
    TEAMS.WEREWOLF, // infectedWolf role appears as werewolf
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

  // Seer investigates infected player
  const infectedPlayer = { id: "p5", name: "Infected Player", roleId: "villager", infected: true, alive: true };
  state.players.push(infectedPlayer);
  const resInfected = investigatePassPlayTarget(state, "p1", "p5");
  assert.equal(resInfected.success, true);
  assert.equal(resInfected.investigation.resultTeam, TEAMS.WEREWOLF);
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

test("TEST 31: Wolf majority voting, deterministic priority tiebreak (Alpha > Mystic > Black > WW > Infected), and Father Wolf double weight", () => {
  const livingWolves = [
    { id: "w1", roleId: "werewolf" },
    { id: "w2", roleId: "werewolf" },
    { id: "w3", roleId: "werewolf" },
    { id: "bw", roleId: "blackWolf" },
    { id: "mw", roleId: "mysticWolf" },
    { id: "fw", roleId: "fatherWolf" },
    { id: "inf", roleId: "villager", infected: true },
  ];

  // Priority rank verification: Alpha > Mystic > Black > normal WW > Infected
  assert.ok(getWolfTiebreakRank({ roleId: "fatherWolf" }) > getWolfTiebreakRank({ roleId: "mysticWolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "mysticWolf" }) > getWolfTiebreakRank({ roleId: "blackWolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "blackWolf" }) > getWolfTiebreakRank({ roleId: "werewolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "werewolf" }) > getWolfTiebreakRank({ roleId: "villager", infected: true }));

  // Majority: 3 normal wolves: w1 -> A, w2 -> A, w3 -> B
  const majorityVotes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "A" },
    { wolfId: "w3", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(majorityVotes, livingWolves), "A");

  // 3-way equal-rank tie: latest vote wins deterministically (ignoring randomFn)
  const tie3Votes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "w3", targetId: "C" },
  ];
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0), "C");
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0.4), "C");
  assert.equal(resolveWolfKillTarget(tie3Votes, livingWolves, () => 0.99), "C");

  // Priority tiebreak: Mystic Wolf beats Black Wolf on 1-1 tie regardless of vote order
  const mysticVsBlack = [
    { wolfId: "mw", targetId: "A" },
    { wolfId: "bw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(mysticVsBlack, livingWolves), "A");

  // Priority tiebreak: Black Wolf beats normal Werewolf on 1-1 tie
  const blackVsNormal = [
    { wolfId: "bw", targetId: "A" },
    { wolfId: "w1", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(blackVsNormal, livingWolves), "A");

  // Priority tiebreak: Normal Werewolf beats Infected non-wolf on 1-1 tie
  const normalVsInfected = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "inf", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(normalVsInfected, livingWolves), "A");

  // Priority tiebreak: Father Wolf (with weight overridden to 1) beats Mystic Wolf on 2-2 tie
  const tie2Votes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "mw", targetId: "A" },
    { wolfId: "w3", targetId: "B" },
    { wolfId: "fw", targetId: "B", voteWeight: 1 },
  ];
  assert.equal(resolveWolfKillTarget(tie2Votes, livingWolves, () => 0), "B");
  assert.equal(resolveWolfKillTarget(tie2Votes, livingWolves, () => 0.99), "B");

  // Father Wolf double weight (alive):
  const fwVotes1 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "fw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes1, livingWolves), "B");

  const fwVotes2 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "w2", targetId: "B" },
    { wolfId: "fw", targetId: "C" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes2, livingWolves), "C");

  const fwVotes3 = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "fw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(fwVotes3, livingWolves), "B");

  // Dead Father Wolf: fw is NOT in livingWolves
  const livingWithoutFW = livingWolves.filter((w) => w.id !== "fw");
  const fwDeadVotes = [
    { wolfId: "w1", targetId: "A" },
    { wolfId: "fw", targetId: "B" },
  ];
  assert.equal(resolveWolfKillTarget(fwDeadVotes, livingWithoutFW), "A");
});

test("TEST 32: Predefined Game Presets (8, 10, 15 players), role compositions, potion counts, and setup validation", () => {
  const presets = getAllPresets();
  assert.equal(presets.length, 3);

  // 1. 8-Player Preset
  const p8 = getPresetById("preset-8-players");
  assert.ok(p8);
  assert.equal(p8.playerCount, 8);
  assert.deepEqual(p8.roleQuantities, {
    fatherWolf: 1,
    witch: 1,
    doctor: 1,
    seer: 1,
    villager: 4,
  });
  const totalRoles8 = Object.values(p8.roleQuantities).reduce((sum, n) => sum + n, 0);
  assert.equal(totalRoles8, 8);

  const applied8 = applyPresetToSetup({}, "preset-8-players");
  assert.equal(applied8.playerCount, 8);
  assert.equal(applied8.selectedPresetId, "preset-8-players");
  assert.equal(applied8.witchHealingPotions, 1);
  assert.equal(applied8.witchPoisonPotions, 1);

  // Test setup validation for 8-player preset
  const val8 = validateSetup({ playerCount: 8, roleQuantities: p8.roleQuantities });
  assert.equal(val8.valid, true);
  assert.equal(val8.errors.length, 0);

  const pool8 = buildRolePool(p8.roleQuantities, 8);
  assert.equal(pool8.length, 8);

  // Test win condition check on initial composition (1 wolf vs 7 villagers)
  const comp8 = checkInitialComposition({ werewolfCount: 1, villagerCount: 7 });
  assert.equal(comp8.valid, true);

  // 2. 10-Player Preset
  const p10 = getPresetById("preset-10-players");
  assert.ok(p10);
  assert.equal(p10.playerCount, 10);
  assert.deepEqual(p10.roleQuantities, {
    blackWolf: 1,
    fatherWolf: 1,
    witch: 1,
    seer: 1,
    doctor: 1,
    bear: 1,
    villager: 4,
  });
  const totalRoles10 = Object.values(p10.roleQuantities).reduce((sum, n) => sum + n, 0);
  assert.equal(totalRoles10, 10);

  const applied10 = applyPresetToSetup({}, "preset-10-players");
  assert.equal(applied10.playerCount, 10);
  assert.equal(applied10.witchHealingPotions, 1);
  assert.equal(applied10.witchPoisonPotions, 1);

  const val10 = validateSetup({ playerCount: 10, roleQuantities: p10.roleQuantities });
  assert.equal(val10.valid, true);
  assert.equal(val10.errors.length, 0);

  const pool10 = buildRolePool(p10.roleQuantities, 10);
  assert.equal(pool10.length, 10);

  // 2 wolves vs 8 villagers
  const comp10 = checkInitialComposition({ werewolfCount: 2, villagerCount: 8 });
  assert.equal(comp10.valid, true);

  // 3. 15-Player Preset
  const p15 = getPresetById("preset-15-players");
  assert.ok(p15);
  assert.equal(p15.playerCount, 15);
  assert.deepEqual(p15.roleQuantities, {
    werewolf: 1,
    blackWolf: 1,
    fatherWolf: 1,
    witch: 1,
    seer: 1,
    doctor: 1,
    bear: 1,
    raven: 1,
    hunter: 1,
    villager: 6,
  });
  const totalRoles15 = Object.values(p15.roleQuantities).reduce((sum, n) => sum + n, 0);
  assert.equal(totalRoles15, 15);

  const applied15 = applyPresetToSetup({}, "preset-15-players");
  assert.equal(applied15.playerCount, 15);
  assert.equal(applied15.witchHealingPotions, 1);
  assert.equal(applied15.witchPoisonPotions, 1);

  const val15 = validateSetup({ playerCount: 15, roleQuantities: p15.roleQuantities });
  assert.equal(val15.valid, true);
  assert.equal(val15.errors.length, 0);

  const pool15 = buildRolePool(p15.roleQuantities, 15);
  assert.equal(pool15.length, 15);

  // 3 wolves vs 12 villagers
  const comp15 = checkInitialComposition({ werewolfCount: 3, villagerCount: 12 });
  assert.equal(comp15.valid, true);
});

test("TEST 33: First-day Mayor election engine flow, eligibility, tie-breaking revote, and discussion transition", () => {
  // Setup 5 players: 1 wolf, 1 seer, 1 doctor, 2 villagers
  const state = createGame(["werewolf", "seer", "doctor", "villager", "villager"]);
  // Simulate Day 1 reached (nightNumber: 1, dayNumber: 1)
  state.nightNumber = 1;
  state.dayNumber = 1;
  state.phase = GAME_PHASES.DAYBREAK;

  // Cannot start Mayor election if not Day 1
  const day2State = { ...state, dayNumber: 2, nightNumber: 2 };
  assert.equal(startMayorElection(day2State).phase, GAME_PHASES.DAYBREAK);

  // Start Mayor Election on Day 1
  let electionState = startMayorElection(state);
  assert.equal(electionState.phase, GAME_PHASES.MAYOR_ELECTION);
  assert.equal(electionState.mayorElection.round, 1);
  assert.equal(electionState.mayorElection.isTie, false);
  // All living players (wolves, villagers, special roles) are eligible candidates
  assert.deepEqual(electionState.mayorElection.candidates, ["p1", "p2", "p3", "p4", "p5"]);

  // Dead player cannot vote
  const deadVoterState = {
    ...electionState,
    players: electionState.players.map((p) => (p.id === "p5" ? { ...p, alive: false } : p)),
  };
  const deadRes = submitMayorVote(deadVoterState, "p5", "p1");
  assert.equal(deadRes.success, false);
  assert.match(deadRes.error, /Dead players cannot vote/);

  // Vote for non-candidate is rejected
  const invalidTargetRes = submitMayorVote(electionState, "p1", "invalid_player_id");
  assert.equal(invalidTargetRes.success, false);
  assert.match(invalidTargetRes.error, /Target is not an eligible mayor candidate/);

  // Round 1 Voting:
  // p1 votes p1
  // p2 votes p2
  // p3 votes p1
  // p4 votes p2
  // p5 votes p3
  // Tally: p1 has 2, p2 has 2, p3 has 1 -> Tie between p1 and p2!
  electionState = submitMayorVote(electionState, "p1", "p1").state;
  electionState = submitMayorVote(electionState, "p2", "p2").state;
  electionState = submitMayorVote(electionState, "p3", "p1").state;
  electionState = submitMayorVote(electionState, "p4", "p2").state;
  electionState = submitMayorVote(electionState, "p5", "p3").state;

  // Resolve Round 1
  electionState = resolveMayorElection(electionState);
  assert.equal(electionState.mayorElection.isTie, true);
  assert.equal(electionState.mayorElection.round, 2);
  assert.deepEqual(electionState.mayorElection.candidates, ["p1", "p2"]);
  assert.deepEqual(electionState.mayorElection.tiedCandidates, ["p1", "p2"]);
  assert.equal(electionState.mayorPlayerId, null);
  assert.equal(electionState.mayorId, null);

  // In Round 2: voting for eliminated candidate (p3) is rejected!
  const voteP3Res = submitMayorVote(electionState, "p1", "p3");
  assert.equal(voteP3Res.success, false);
  assert.match(voteP3Res.error, /Target is not an eligible mayor candidate/);

  // Round 2 Voting:
  // p1 -> p1, p2 -> p2, p3 -> p1, p4 -> p1, p5 -> p2
  // Tally: p1 has 3 votes, p2 has 2 votes -> p1 wins!
  electionState = submitMayorVote(electionState, "p1", "p1").state;
  electionState = submitMayorVote(electionState, "p2", "p2").state;
  electionState = submitMayorVote(electionState, "p3", "p1").state;
  electionState = submitMayorVote(electionState, "p4", "p1").state;
  electionState = submitMayorVote(electionState, "p5", "p2").state;

  // Resolve Round 2
  electionState = resolveMayorElection(electionState);
  assert.equal(electionState.mayorElection.isTie, false);
  assert.equal(electionState.mayorElection.resolved, true);
  assert.equal(electionState.mayorElection.electedMayorId, "p1");
  assert.equal(electionState.mayorPlayerId, "p1");
  assert.equal(electionState.mayorId, "p1");

  // Verify Mayor's role and team were NOT changed: p1 remains werewolf on werewolf team
  const p1 = electionState.players.find((p) => p.id === "p1");
  assert.equal(p1.roleId, "werewolf");

  // Attempting to re-run startMayorElection when mayor already exists does nothing
  assert.equal(startMayorElection(electionState), electionState);

  // Transition to Discussion
  const discussionState = proceedFromMayorElection(electionState);
  assert.equal(discussionState.phase, GAME_PHASES.DISCUSSION);
  assert.equal(discussionState.mayorPlayerId, "p1");
  assert.equal(discussionState.mayorId, "p1");
});

test("TEST 34: Pass & Play Mayor election: handoff queue, secret voting, revote queue regeneration, and auto-resolution", () => {
  const state = createGame(["werewolf", "seer", "doctor", "villager"]);
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  state.nightNumber = 1;
  state.dayNumber = 1;
  state.phase = GAME_PHASES.DAYBREAK;

  // Start Mayor Election in Pass & Play
  let pnpState = startMayorElection(state, {
    handoffQueue: ["p1", "p2", "p3", "p4"],
  });
  assert.equal(pnpState.phase, GAME_PHASES.MAYOR_ELECTION);
  assert.deepEqual(pnpState.passPlay.handoffQueue, ["p1", "p2", "p3", "p4"]);
  assert.equal(pnpState.passPlay.handoffIndex, 0);
  assert.equal(pnpState.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Voter 1: p1 votes p1
  let res = submitPassPlayMayorVote(pnpState, "p1", "p1");
  assert.equal(res.success, true);
  pnpState = res.state;
  assert.equal(pnpState.passPlay.handoffIndex, 1);
  assert.equal(pnpState.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Voter 2: p2 votes p2
  res = submitPassPlayMayorVote(pnpState, "p2", "p2");
  pnpState = res.state;
  assert.equal(pnpState.passPlay.handoffIndex, 2);

  // Voter 3: p3 votes p1
  res = submitPassPlayMayorVote(pnpState, "p3", "p1");
  pnpState = res.state;
  assert.equal(pnpState.passPlay.handoffIndex, 3);

  // Voter 4: p4 votes p2 -> ties p1 (2 votes) and p2 (2 votes)!
  // Last voter automatically resolves election and sets up revote!
  res = submitPassPlayMayorVote(pnpState, "p4", "p2", {
    handoffQueue: ["p1", "p2", "p3", "p4"],
  });
  pnpState = res.state;
  assert.equal(pnpState.mayorElection.isTie, true);
  assert.equal(pnpState.mayorElection.round, 2);
  assert.deepEqual(pnpState.mayorElection.candidates, ["p1", "p2"]);
  // Handoff queue reset for round 2 revote
  assert.equal(pnpState.passPlay.handoffIndex, 0);
  assert.equal(pnpState.passPlay.handoffStage, HANDOFF_STAGES.HANDOFF);

  // Revote: p1 -> p2, p2 -> p2, p3 -> p2, p4 -> p1
  pnpState = submitPassPlayMayorVote(pnpState, "p1", "p2").state;
  pnpState = submitPassPlayMayorVote(pnpState, "p2", "p2").state;
  pnpState = submitPassPlayMayorVote(pnpState, "p3", "p2").state;
  res = submitPassPlayMayorVote(pnpState, "p4", "p1");
  pnpState = res.state;

  // Auto-resolved to p2 winning!
  assert.equal(pnpState.mayorElection.resolved, true);
  assert.equal(pnpState.mayorElection.electedMayorId, "p2");
  assert.equal(pnpState.mayorPlayerId, "p2");
  assert.equal(pnpState.mayorId, "p2");

  // Proceed to Discussion
  const discState = proceedFromMayorElection(pnpState);
  assert.equal(discState.phase, GAME_PHASES.DISCUSSION);
  assert.equal(discState.mayorPlayerId, "p2");
});

test("TEST 35: Seer: infected player seen as werewolf, lycan seen as werewolf, repeat inspections allowed, target hidden from public", () => {
  const state = createGame(["seer", "werewolf", "villager", "lycan"]);
  // 1. Regular werewolf appears as Werewolf team
  const wolfPlayer = state.players.find((p) => p.roleId === "werewolf");
  assert.equal(getSeerVisibleTeam(wolfPlayer), TEAMS.WEREWOLF);

  // 2. Villager appears as Village team
  const villager = state.players.find((p) => p.roleId === "villager");
  assert.equal(getSeerVisibleTeam(villager), TEAMS.VILLAGE);

  // 3. Lycan appears as Werewolf team (even though actual team is Village)
  const lycan = state.players.find((p) => p.roleId === "lycan");
  assert.equal(lycan.team, TEAMS.VILLAGE);
  assert.equal(getSeerVisibleTeam(lycan), TEAMS.WEREWOLF);

  // 4. Infected player appears as Werewolf team
  const infectedPlayer = { id: "p5", name: "Infected Villager", roleId: "villager", team: TEAMS.WEREWOLF, infected: true, alive: true };
  assert.equal(getActualTeam(infectedPlayer), TEAMS.WEREWOLF);
  assert.equal(getSeerVisibleTeam(infectedPlayer), TEAMS.WEREWOLF);

  // 5. Repeat inspections allowed across nights
  let n1State = startNight(state);
  const seerActionDef = {
    roleId: "seer",
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    playerIds: [state.players[0].id],
  };
  const validation1 = validateNightAction(
    { ...n1State, phase: GAME_PHASES.NIGHT_ACTION },
    seerActionDef,
    { targetId: villager.id }
  );
  assert.equal(validation1.valid, true);

  // Repeat inspection of same player is valid
  const validation2 = validateNightAction(
    { ...n1State, phase: GAME_PHASES.NIGHT_ACTION, roleState: { seer: { history: [{ targetId: villager.id }] } } },
    seerActionDef,
    { targetId: villager.id }
  );
  assert.equal(validation2.valid, true);

  // 6. Privacy: Scoped player view for seer only contains seer's action
  const seerPlayer = state.players.find((p) => p.roleId === "seer");
  const seerScoped = getScopedPlayerView(n1State, seerPlayer.id);
  assert.equal(seerScoped.hasSeerAction, true);
  // Non-seer view does not expose investigation
  const villagerScoped = getScopedPlayerView(n1State, villager.id);
  assert.equal(villagerScoped.hasSeerAction, undefined);
  assert.equal(villagerScoped.investigationResult, undefined);
});

test("TEST 36: Doctor: consecutive protection blocked, self-protection allowed, does NOT protect against Witch poison", () => {
  let state = createGame(["doctor", "werewolf", "witch", "villager"]);
  const doctor = state.players.find((p) => p.roleId === "doctor");
  const villager = state.players.find((p) => p.roleId === "villager");

  const doctorActionDef = {
    roleId: "doctor",
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    playerIds: [doctor.id],
  };

  // 1. Self-protection is allowed
  const selfProt = validateNightAction(
    { ...state, phase: GAME_PHASES.NIGHT_ACTION },
    doctorActionDef,
    { targetId: doctor.id }
  );
  assert.equal(selfProt.valid, true);

  // 2. Consecutive protection on same target is blocked
  const consecProt = validateNightAction(
    {
      ...state,
      phase: GAME_PHASES.NIGHT_ACTION,
      roleState: { doctor: { lastProtectedId: villager.id } },
    },
    doctorActionDef,
    { targetId: villager.id }
  );
  assert.equal(consecProt.valid, false);
  assert.match(consecProt.error, /cannot protect the same player two nights in a row/i);

  // 3. Protection prevents werewolf kill, but does NOT prevent Witch poison
  state.pendingNightActions = {
    werewolfTarget: villager.id,
    doctorTarget: villager.id,
    witchPoisonTarget: villager.id,
    witchHeal: false,
    playerNightStatus: { [villager.id]: { protected: true } },
  };
  const resolved = resolveNight(state);
  const deadVillager = resolved.players.find((p) => p.id === villager.id);
  assert.equal(deadVillager.alive, false);
  assert.equal(deadVillager.deathReason, "witch_poison");
});

test("TEST 37: Witch: sees successful wolf kill status without victim name, revive prevents death, poison eliminates, cannot revive if doctor protected", () => {
  let state = createGame(["witch", "werewolf", "doctor", "villager"]);
  const witch = state.players.find((p) => p.roleId === "witch");
  const villager = state.players.find((p) => p.roleId === "villager");
  const wolf = state.players.find((p) => p.roleId === "werewolf");

  // 1. Case A: Wolves attack villager, doctor protects someone else -> successful kill exists
  state.pendingNightActions = {
    werewolfTarget: villager.id,
    doctorTarget: witch.id,
  };
  let scopedWitch = getScopedPlayerView(state, witch.id);
  assert.equal(scopedWitch.hasSuccessfulWolfKill, true);
  // Privacy: Witch is NOT given the victim's name or identity, only the ID for engine tracking
  assert.equal(scopedWitch.werewolfVictim.name, undefined);

  // 2. Case B: Doctor protects werewolf victim -> attack fails -> Witch cannot use revive
  state.pendingNightActions = {
    werewolfTarget: villager.id,
    doctorTarget: villager.id,
  };
  scopedWitch = getScopedPlayerView(state, witch.id);
  assert.equal(scopedWitch.hasSuccessfulWolfKill, false);

  const witchActionDef = {
    roleId: "witch",
    actionType: ACTION_TYPES.WITCH_ACT,
    playerIds: [witch.id],
  };
  const invalidHeal = validateNightAction(
    { ...state, phase: GAME_PHASES.NIGHT_ACTION },
    witchActionDef,
    { heal: true }
  );
  assert.equal(invalidHeal.valid, false);
  assert.match(invalidHeal.error, /No successful werewolf kill exists to heal/i);

  // 3. Revive prevents death, poison eliminates target
  state.pendingNightActions = {
    werewolfTarget: villager.id,
    doctorTarget: null,
    witchHeal: true,
    witchPoisonTarget: wolf.id,
  };
  const resolved = resolveNight(state);
  const resolvedVillager = resolved.players.find((p) => p.id === villager.id);
  const resolvedWolf = resolved.players.find((p) => p.id === wolf.id);
  assert.equal(resolvedVillager.alive, true); // Revived!
  assert.equal(resolvedWolf.alive, false); // Poisoned!
  assert.equal(resolvedWolf.deathReason, "witch_poison");
});

test("TEST 38: Hunter: triggers death shot on wolf attack, poison, or village lynch; cannot shoot self", () => {
  const hunterGame = () => createGame(["hunter", "werewolf", "witch", "villager", "villager"]);

  // 1. Hunter killed by werewolf -> death trigger
  let state = hunterGame();
  const hunter = state.players.find((p) => p.roleId === "hunter");
  const wolf = state.players.find((p) => p.roleId === "werewolf");
  state.pendingNightActions.werewolfTarget = hunter.id;
  let resolved = resolveNight(state);
  assert.equal(resolved.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(resolved.activeDeathTrigger?.hunterId, hunter.id);

  // Hunter cannot shoot themselves
  const selfShot = validateDeathTrigger(resolved, resolved.activeDeathTrigger, {
    targetId: hunter.id,
  });
  assert.equal(selfShot.valid, false);
  assert.match(selfShot.error, /cannot choose themselves/i);

  // Hunter shoots werewolf -> werewolf dies
  const shotRes = submitDeathTrigger(resolved, { targetId: wolf.id });
  assert.equal(shotRes.success, true);
  const deadWolf = shotRes.state.players.find((p) => p.id === wolf.id);
  assert.equal(deadWolf.alive, false);
  assert.equal(deadWolf.deathReason, "hunter_shot");

  // 2. Hunter killed by Witch poison -> death trigger
  state = hunterGame();
  state.pendingNightActions.witchPoisonTarget = hunter.id;
  resolved = resolveNight(state);
  assert.equal(resolved.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(resolved.activeDeathTrigger?.hunterId, hunter.id);

  // 3. Hunter lynched by Village vote -> death trigger
  state = hunterGame();
  resolved = resolveElimination(state, hunter.id);
  assert.equal(resolved.pendingDeathTriggers.length, 1);
  assert.equal(resolved.pendingDeathTriggers[0].hunterId, hunter.id);
});

test("TEST 39: Cupid & Lovers: lovers heartbreak cascade, hunter lover activates shot cascade, privacy hides partner ID", () => {
  let state = createGame(["cupid", "hunter", "villager", "werewolf", "villager"]);
  const hunter = state.players.find((p) => p.roleId === "hunter");
  const villager = state.players.find((p) => p.roleId === "villager");

  // Cupid links villager and hunter
  state.lovers = [villager.id, hunter.id];

  // Scoped view check: lover knows they are connected, but partner identity is NOT disclosed
  const loverScoped = getScopedPlayerView(state, villager.id);
  assert.equal(loverScoped.isLover, true);
  assert.equal(loverScoped.loverPartner, null);

  // Lynching the villager causes heartbreak for hunter, which triggers hunter's shot!
  const elimRes = resolveElimination(state, villager.id);
  const deadVillager = elimRes.updatedPlayers.find((p) => p.id === villager.id);
  const deadHunter = elimRes.updatedPlayers.find((p) => p.id === hunter.id);
  assert.equal(deadVillager.alive, false);
  assert.equal(deadVillager.deathReason, "village_lynch");
  assert.equal(deadHunter.alive, false);
  assert.equal(deadHunter.deathReason, "heartbreak");

  // Heartbreak also triggered hunter's death shot!
  assert.equal(elimRes.pendingDeathTriggers.length, 1);
  assert.equal(elimRes.pendingDeathTriggers[0].hunterId, hunter.id);
});

test("TEST 40: Bear: circular physical seating neighbor danger check (Night 1 only)", () => {
  // Seating: [p1: Bear, p2: Villager, p3: Villager, p4: Werewolf]
  // In circular seating: p1's left neighbor is p4 (Werewolf!), right neighbor is p2 (Villager).
  // Bear must sense danger!
  let stateDanger = createGame(["bear", "villager", "villager", "werewolf"]);
  stateDanger.nightNumber = 1;
  const p1 = stateDanger.players[0];
  const scopedDanger = getScopedPlayerView(stateDanger, p1.id);
  assert.equal(scopedDanger.hasBearAction, true);
  assert.equal(scopedDanger.bearResult, "danger");

  // Seating: [p1: Bear, p2: Villager, p3: Werewolf, p4: Villager]
  // In circular seating: p1's left neighbor is p4 (Villager), right neighbor is p2 (Villager).
  // Werewolf is p3 (not adjacent). Bear must be safe!
  let stateSafe = createGame(["bear", "villager", "werewolf", "villager"]);
  stateSafe.nightNumber = 1;
  const scopedSafe = getScopedPlayerView(stateSafe, p1.id);
  assert.equal(scopedSafe.hasBearAction, true);
  assert.equal(scopedSafe.bearResult, "safe");

  // On Night 2, bear action does not occur
  stateDanger.nightNumber = 2;
  const scopedN2 = getScopedPlayerView(stateDanger, p1.id);
  assert.equal(scopedN2.hasBearAction, false);
});

test("TEST 41: Wild Child: father selection on Night 1; transforms into Werewolf when father dies", () => {
  let state = createGame(["wildChild", "villager", "werewolf", "doctor", "villager"]);
  const wc = state.players.find((p) => p.roleId === "wildChild");
  const father = state.players.find((p) => p.roleId === "villager");
  const wolf = state.players.find((p) => p.roleId === "werewolf");

  // 1. Validation: Wild Child CAN pick a Werewolf as father, but CANNOT pick self
  const wcActionDef = {
    roleId: "wildChild",
    actionType: ACTION_TYPES.WILD_CHILD_CHOOSE,
    playerIds: [wc.id],
  };
  const wolfFather = validateNightAction(
    { ...state, phase: GAME_PHASES.NIGHT_ACTION, nightNumber: 1 },
    wcActionDef,
    { fatherId: wolf.id }
  );
  assert.equal(wolfFather.valid, true);
  const selfFather = validateNightAction(
    { ...state, phase: GAME_PHASES.NIGHT_ACTION, nightNumber: 1 },
    wcActionDef,
    { fatherId: wc.id }
  );
  assert.equal(selfFather.valid, false);

  // 2. Wild Child chooses villager as father
  state.nightNumber = 1;
  state.roleState.wildChild.fatherId = father.id;
  assert.equal(getActualTeam(wc), TEAMS.VILLAGE);

  // 3. Father is eliminated in day voting
  const elimRes = resolveElimination(state, father.id);
  const transformedWc = elimRes.updatedPlayers.find((p) => p.id === wc.id);
  assert.equal(transformedWc.team, TEAMS.WEREWOLF);
  assert.equal(transformedWc.transformed, true);
  assert.equal(getActualTeam(transformedWc), TEAMS.WEREWOLF);
  assert.equal(isPlayerWolfTeam(transformedWc), true);
});

test("TEST 42: Father Wolf: infection on Night 1/2 cancels wolf kill; target joins Werewolves; Seer & Fox see infected as Werewolf; Mystic Wolf sees exact role", () => {
  let state = createGame(["fatherWolf", "villager", "seer", "mysticWolf", "fox", "villager"]);
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  state.nightNumber = 1;
  const fatherWolf = state.players.find((p) => p.roleId === "fatherWolf");
  const victim = state.players.find((p) => p.id === "p2");

  // 1. Father Wolf queues explicit infection on p2 (applied at Dawn in Pass & Play!)
  state.passPlay = {
    handoffQueue: [fatherWolf.id, victim.id],
    handoffIndex: 0,
    handoffStage: HANDOFF_STAGES.ACTIVE,
  };
  const actionRes = submitPassPlayNightAction(state, fatherWolf.id, {
    fatherWolfAction: "infect",
    infectTargetId: victim.id,
  });
  assert.equal(actionRes.success, true);
  // Before Dawn: NOT mutated yet (prevents shuffled-order leaks!)
  assert.equal(actionRes.state.players.find((p) => p.id === victim.id).infected, false);
  // Resolve night -> infection applies at Dawn!
  const nextState = resolveNight(actionRes.state);

  // Victim is infected and on Werewolf team
  const infectedVictim = nextState.players.find((p) => p.id === victim.id);
  assert.equal(infectedVictim.infected, true);
  assert.equal(getActualTeam(infectedVictim), TEAMS.WEREWOLF);
  assert.equal(nextState.roleState.fatherWolf.infectionUsed, true);
  // Normal wolf kill was cancelled
  assert.equal(nextState.pendingNightActions.werewolfTarget, null);

  // 2. Seer inspects infected victim -> seen as WEREWOLF team
  assert.equal(getSeerVisibleTeam(infectedVictim), TEAMS.WEREWOLF);

  // 3. Fox inspects infected victim -> seen as WEREWOLF team
  assert.equal(getFoxVisibleTeam(infectedVictim), TEAMS.WEREWOLF);

  // 4. Mystic Wolf inspects infected victim -> sees exact original role (villager)
  assert.equal(getMysticVisibleRole(infectedVictim), "villager");

  // 5. Father Wolf cannot infect again on Night 2
  const fwActionDef = {
    roleId: "fatherWolf",
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    playerIds: [fatherWolf.id],
  };
  const repeatInfect = validateNightAction(
    { ...nextState, phase: GAME_PHASES.NIGHT_ACTION, nightNumber: 2 },
    fwActionDef,
    { targetId: "p6" }
  );
  assert.equal(repeatInfect.valid, false);
  assert.match(repeatInfect.error, /already been used/i);
});

test("TEST 43: Black Wolf: silence applied to discussion/voting; expires on next night; cannot silence same player consecutively", () => {
  let state = createGame(["blackWolf", "villager", "seer", "villager"]);
  const blackWolf = state.players.find((p) => p.roleId === "blackWolf");
  const victim = state.players.find((p) => p.roleId === "villager");

  const bwActionDef = {
    roleId: "blackWolf",
    actionType: ACTION_TYPES.BLACK_WOLF_SILENCE,
    playerIds: [blackWolf.id],
  };

  // 1. Consecutive silence is rejected
  const consecSilence = validateNightAction(
    {
      ...state,
      phase: GAME_PHASES.NIGHT_ACTION,
      roleState: { blackWolf: { lastSilencedId: victim.id } },
    },
    bwActionDef,
    { targetId: victim.id }
  );
  assert.equal(consecSilence.valid, false);
  assert.match(consecSilence.error, /cannot silence the same player two nights in a row/i);

  // 2. Black Wolf applies silence
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  state.nightNumber = 1;
  const res = submitPassPlayNightAction(state, blackWolf.id, {
    silenceTargetId: victim.id,
    targetId: victim.id,
  });
  assert.equal(res.success, true);
  assert.equal(res.state.silencedPlayerId, victim.id);

  // Scoped view shows silenced
  const scopedVictim = getScopedPlayerView(res.state, victim.id);
  assert.equal(scopedVictim.isSilenced, true);

  // 3. When next night starts, silence is cleared
  const n2State = startNight(res.state);
  assert.equal(n2State.silencedPlayerId, null);
});

test("TEST 44: Fox: 3 consecutive seating check; loses power on wolf detected; expires after 2 failed uses", () => {
  // Seating: p1: Fox, p2: Villager, p3: Villager, p4: Werewolf, p5: Villager
  let state = createGame(["fox", "villager", "villager", "werewolf", "villager"]);
  const foxActionDef = {
    roleId: "fox",
    actionType: ACTION_TYPES.FOX_INVESTIGATE,
    playerIds: ["p1"],
  };

  // 1. Non-consecutive players rejected
  const invalidTrio = validateNightAction(
    { ...state, phase: GAME_PHASES.NIGHT_ACTION },
    foxActionDef,
    { targets: ["p1", "p3", "p5"] }
  );
  assert.equal(invalidTrio.valid, false);
  assert.match(invalidTrio.error, /three consecutive players/i);

  // 2. Consecutive innocent trio [p1, p2, p3] -> all_innocent, retains power
  state.phase = GAME_PHASES.NIGHT_ACTION;
  state.currentNightActions = [foxActionDef];
  state.currentNightActionIndex = 0;
  let res = submitNightAction(state, {
    actionType: ACTION_TYPES.FOX_INVESTIGATE,
    targets: ["p1", "p2", "p3"],
  });
  assert.equal(res.success, true);
  assert.equal(res.state.nightResults.foxResult.result, "all_innocent");
  assert.equal(res.state.roleState.fox.usesRemaining, 1);

  // 3. Consecutive trio with wolf [p3, p4, p5] -> wolf_detected, immediately loses power
  res.state.phase = GAME_PHASES.NIGHT_ACTION;
  res.state.currentNightActions = [foxActionDef];
  res.state.currentNightActionIndex = 0;
  res = submitNightAction(res.state, {
    actionType: ACTION_TYPES.FOX_INVESTIGATE,
    targets: ["p3", "p4", "p5"],
  });
  assert.equal(res.success, true);
  assert.equal(res.state.nightResults.foxResult.result, "wolf_detected");
  assert.equal(res.state.roleState.fox.usesRemaining, 0); // Power lost!
});

test("TEST 45: Mystic Wolf: inspects exact role of target and maintains investigation history", () => {
  let state = createGame(["mysticWolf", "doctor", "seer", "villager"]);
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  state.nightNumber = 1;
  const mystic = state.players.find((p) => p.roleId === "mysticWolf");
  const doctor = state.players.find((p) => p.roleId === "doctor");

  // Mystic wolf inspects Doctor
  const res = submitPassPlayNightAction(state, mystic.id, {
    mysticTargetId: doctor.id,
    targetId: doctor.id,
  });
  assert.equal(res.success, true);
  assert.equal(res.state.nightResults.mysticInvestigation.resultRole, "doctor");
  assert.equal(res.state.roleState.mysticWolf.history.length, 1);
  assert.equal(res.state.roleState.mysticWolf.history[0].resultRole, "doctor");

  // Scoped player view returns history
  const scopedMystic = getScopedPlayerView(res.state, mystic.id);
  assert.equal(scopedMystic.hasMysticWolfAction, true);
  assert.equal(scopedMystic.mysticWolfHistory.length, 1);
  assert.equal(scopedMystic.mysticWolfHistory[0].resultRole, "doctor");
});

test("TEST 46: Raven: adds +2 votes to next vote only; clears after vote", () => {
  let state = createGame(["raven", "werewolf", "villager", "villager"]);
  const raven = state.players.find((p) => p.roleId === "raven");
  const wolf = state.players.find((p) => p.roleId === "werewolf");
  const v1 = state.players.find((p) => p.id === "p3");
  const v2 = state.players.find((p) => p.id === "p4");

  // Raven curses the werewolf
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  state.nightNumber = 1;
  const actionRes = submitPassPlayNightAction(state, raven.id, {
    ravenTargetId: wolf.id,
  });
  assert.equal(actionRes.success, true);
  assert.equal(actionRes.state.ravenTargetId, wolf.id);

  // Day voting:
  // v1 votes v2 (1 vote)
  // wolf votes v2 (1 vote) -> v2 has 2 votes
  // v2 votes wolf (1 vote) -> wolf has 1 vote + 2 raven bonus = 3 votes!
  let voteState = proceedToVoting(proceedToDiscussion(resolveNight(actionRes.state)));
  voteState.votes = {
    [v1.id]: v2.id,
    [wolf.id]: v2.id,
    [v2.id]: wolf.id,
  };
  const resolvedVote = resolveVoting(voteState);
  assert.equal(resolvedVote.dayResults.tally[wolf.id], 3); // 1 normal vote + 2 raven bonus
  assert.equal(resolvedVote.dayResults.eliminatedPlayerId, wolf.id);

  // Raven bonus is cleared after the vote
  assert.equal(resolvedVote.ravenTargetId, null);
});

test("TEST 47: Three-Faced: cycle Doctor (N1) -> Seer (N2) -> Witch (N3) -> Doctor (N4)", () => {
  let state = createGame(["threeFaced", "villager", "werewolf", "villager"]);
  const tf = state.players[0];

  // Night 1: Doctor persona
  state.nightNumber = 1;
  let scoped = getScopedPlayerView(state, tf.id);
  assert.equal(scoped.threeFacedPersona, "doctor");

  // Night 2: Seer persona
  state.nightNumber = 2;
  scoped = getScopedPlayerView(state, tf.id);
  assert.equal(scoped.threeFacedPersona, "seer");

  // Night 3: Witch persona
  state.nightNumber = 3;
  scoped = getScopedPlayerView(state, tf.id);
  assert.equal(scoped.threeFacedPersona, "witch");

  // Night 4: Doctor persona again
  state.nightNumber = 4;
  scoped = getScopedPlayerView(state, tf.id);
  assert.equal(scoped.threeFacedPersona, "doctor");
});

test("TEST 48: Little Girl: privacy view provides secret peeking instructions and does not expose wolves directly in data", () => {
  const state = createGame(["littleGirl", "werewolf", "blackWolf", "villager"]);
  const littleGirl = state.players[0];

  const scoped = getScopedPlayerView(state, littleGirl.id);
  assert.equal(scoped.isLittleGirl, true);
  assert.equal(scoped.team, TEAMS.VILLAGE);
  // Privacy: scoped view does NOT leak who the wolves are in data (she must physically peek)
  assert.equal(scoped.wolfTeammates, undefined);
  assert.equal(scoped.currentWolfTarget, undefined);
});

test("TEST 49: Three-Faced: End-to-End action execution across cycling nights (Doctor -> Seer -> Witch)", () => {
  let state = createGame(["threeFaced", "werewolf", "villager", "villager"]);
  state.gameMode = GAME_MODES.PASS_AND_PLAY;
  const tf = state.players[0];
  const wolf = state.players[1];
  const v1 = state.players[2];
  const v2 = state.players[3];

  // Night 1: Doctor action
  state.nightNumber = 1;
  let res = submitPassPlayNightAction(state, tf.id, { targetId: v1.id });
  assert.equal(res.success, true);
  assert.equal(res.state.pendingNightActions.doctorTarget, v1.id);
  assert.equal(res.state.roleState.threeFaced.lastProtectedId, v1.id);

  // Night 2: Seer action
  state = res.state;
  state.nightNumber = 2;
  res = submitPassPlayNightAction(state, tf.id, { targetId: wolf.id });
  assert.equal(res.success, true);
  assert.equal(res.state.nightResults.investigation.resultTeam, TEAMS.WEREWOLF);

  // Night 3: Witch action (heal and poison are mutually exclusive; conditional heal resolves at Dawn)
  state = res.state;
  state.nightNumber = 3;
  state.passPlay = { handoffQueue: [tf.id, wolf.id, v1.id, v2.id], handoffIndex: 0, handoffStage: HANDOFF_STAGES.ACTIVE };
  state.pendingNightActions.werewolfTarget = v2.id;

  const bothRes = submitPassPlayNightAction(state, tf.id, { heal: true, poisonTargetId: wolf.id });
  assert.equal(bothRes.success, false);

  res = submitPassPlayNightAction(state, tf.id, { heal: true });
  assert.equal(res.success, true);
  assert.equal(res.state.pendingNightActions.witchHeal, true);
  assert.equal(res.state.roleState.threeFaced.healingPotions, 1);

  const poisonRes = submitPassPlayNightAction(state, tf.id, { poisonTargetId: wolf.id });
  assert.equal(poisonRes.success, true);
  assert.equal(poisonRes.state.pendingNightActions.witchPoisonTarget, wolf.id);
  assert.equal(poisonRes.state.roleState.threeFaced.poisonPotions, 0);
});

test("TEST 50: Wild Child + Infected Wolf + Lovers compound cascade scenario", () => {
  // Setup:
  // p1: Father Wolf
  // p2: Doctor
  // p3: Villager (infected on Night 1 by Father Wolf, chosen as father by Wild Child p4, and lover of p5)
  // p4: Wild Child (father is p3)
  // p5: Villager (lover of p3)
  // p6: Villager
  let state = createGame(["fatherWolf", "doctor", "villager", "wildChild", "villager", "villager"]);
  const p1 = state.players[0];
  const p3 = state.players[2];
  const p4 = state.players[3];
  const p5 = state.players[4];

  // Night 1:
  // Father Wolf infects p3
  p3.infected = true;
  p3.team = TEAMS.WEREWOLF;
  // Wild Child chooses p3 as father
  state.roleState.wildChild.fatherId = p3.id;
  // Cupid linked p3 and p5
  state.lovers = [p3.id, p5.id];

  assert.equal(getActualTeam(p4), TEAMS.VILLAGE);

  // Day voting: Village lynches p3 (who is an infected wolf)
  const elimRes = resolveElimination(state, p3.id);

  // 1. p3 is dead by lynch
  const deadP3 = elimRes.updatedPlayers.find((p) => p.id === p3.id);
  assert.equal(deadP3.alive, false);
  assert.equal(deadP3.deathReason, "village_lynch");

  // 2. Lover heartbreak: p5 dies because p3 died
  const deadP5 = elimRes.updatedPlayers.find((p) => p.id === p5.id);
  assert.equal(deadP5.alive, false);
  assert.equal(deadP5.deathReason, "heartbreak");

  // 3. Wild Child transforms: p4 transforms into Werewolf because father p3 died
  const transformedP4 = elimRes.updatedPlayers.find((p) => p.id === p4.id);
  assert.equal(transformedP4.team, TEAMS.WEREWOLF);
  assert.equal(transformedP4.transformed, true);
  assert.equal(getActualTeam(transformedP4), TEAMS.WEREWOLF);

  // Verify living counts:
  // Living players: p1 (Father Wolf), p2 (Doctor), p4 (Transformed Wild Child / Werewolf), p6 (Villager)
  // Total living: 4. Wolves: 2 (p1, p4). Villagers: 2 (p2, p6).
  // Parity reached -> Werewolves win!
  const win = checkWinCondition({ players: elimRes.updatedPlayers });
  assert.equal(win.ended, true);
  assert.equal(win.winner, WINNERS.WEREWOLF);
});

test("TEST 51: Pass & Play Witch conditional heal works BEFORE wolves act and consumes potion at Dawn", () => {
  const assignments = [
    { playerId: "p1", playerName: "Witch", roleId: "witch", alive: true },
    { playerId: "p2", playerName: "Wolf", roleId: "werewolf", alive: true },
    { playerId: "p3", playerName: "Doctor", roleId: "doctor", alive: true },
    { playerId: "p4", playerName: "V1", roleId: "villager", alive: true },
    { playerId: "p5", playerName: "V2", roleId: "villager", alive: true },
  ];
  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  state = startNight(state, { handoffQueue: ["p1", "p2", "p3", "p4", "p5"] });

  // Witch acts FIRST (before wolves): sees conditional heal, no wolf kill leak
  const witchView = getScopedPlayerView(state, "p1");
  assert.equal(witchView.conditionalWitchHeal, true);
  assert.equal(witchView.hasSuccessfulWolfKill, false);
  assert.equal(witchView.werewolfVictim, null);

  state = submitPassPlayNightAction(state, "p1", { heal: true }).state;
  // Potion not consumed yet until Dawn resolution
  assert.equal(state.roleState.witch.healingPotions, 1);

  // Wolf attacks V1, Doctor protects V2
  state = submitPassPlayNightAction(state, "p2", { targetId: "p4" }).state;
  state = submitPassPlayNightAction(state, "p3", { targetId: "p5" }).state;
  state = submitPassPlayNightAction(state, "p4", {}).state;
  state = submitPassPlayNightAction(state, "p5", {}).state;

  // Dawn: V1 was saved by conditional heal and potion was consumed!
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.players.find((p) => p.id === "p4").alive, true);
  assert.equal(state.roleState.witch.healingPotions, 0);
});

test("TEST 52: Pass & Play Witch conditional heal auto-refunds when Doctor already saved victim or no kill occurred", () => {
  const assignments = [
    { playerId: "p1", playerName: "Witch", roleId: "witch", alive: true },
    { playerId: "p2", playerName: "Wolf", roleId: "werewolf", alive: true },
    { playerId: "p3", playerName: "Doctor", roleId: "doctor", alive: true },
    { playerId: "p4", playerName: "V1", roleId: "villager", alive: true },
    { playerId: "p5", playerName: "V2", roleId: "villager", alive: true },
  ];
  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  state = startNight(state, { handoffQueue: ["p1", "p2", "p3", "p4", "p5"] });

  // Witch arms conditional heal, Wolf targets V1, Doctor ALSO protects V1
  state = submitPassPlayNightAction(state, "p1", { heal: true }).state;
  state = submitPassPlayNightAction(state, "p2", { targetId: "p4" }).state;
  state = submitPassPlayNightAction(state, "p3", { targetId: "p4" }).state;
  state = submitPassPlayNightAction(state, "p4", {}).state;
  state = submitPassPlayNightAction(state, "p5", {}).state;

  // Dawn: Nobody died AND Witch potion was refunded!
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.roleState.witch.healingPotions, 1);

  // Even when wolves act FIRST, Witch scoped view MUST NOT leak pending kill
  let state2 = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  state2 = startNight(state2, { handoffQueue: ["p2", "p1", "p3", "p4", "p5"] });
  state2 = submitPassPlayNightAction(state2, "p2", { targetId: "p4" }).state;
  const witchViewAfterWolf = getScopedPlayerView(state2, "p1");
  assert.equal(witchViewAfterWolf.conditionalWitchHeal, true);
  assert.equal(witchViewAfterWolf.hasSuccessfulWolfKill, false);
  assert.equal(witchViewAfterWolf.werewolfVictim, null);
});

test("TEST 53: Pass & Play Father Wolf deferred infection applies to final pack target at Dawn", () => {
  const assignments = [
    { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
    { playerId: "mw", playerName: "Mystic", roleId: "mysticWolf", alive: true },
    { playerId: "bw", playerName: "Black", roleId: "blackWolf", alive: true },
    { playerId: "v1", playerName: "Alice", roleId: "villager", alive: true },
    { playerId: "v2", playerName: "Bob", roleId: "villager", alive: true },
    { playerId: "v3", playerName: "Cara", roleId: "villager", alive: true },
    { playerId: "v4", playerName: "Dan", roleId: "villager", alive: true },
    { playerId: "v5", playerName: "Eve", roleId: "villager", alive: true },
    { playerId: "v6", playerName: "Finn", roleId: "villager", alive: true },
  ];
  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  state = startNight(state, {
    handoffQueue: ["fw", "mw", "bw", "v1", "v2", "v3", "v4", "v5", "v6"],
  });

  // Father Wolf acts FIRST and toggles deferred pack-target infection without picking a target yet
  state = submitPassPlayNightAction(state, "fw", {
    fatherWolfAction: "infect",
    infectPackTarget: true,
  }).state;
  assert.equal(state.pendingNightActions.fatherWolfDeferredInfect, true);
  assert.equal(state.roleState.fatherWolf.infectionUsed, false);

  // Mystic Wolf picks v1, Black Wolf picks v2 -> tiebreak picks Mystic Wolf's target (v1)!
  state = submitPassPlayNightAction(state, "mw", { targetId: "v1", intentChip: "infect" }).state;
  state = submitPassPlayNightAction(state, "bw", { targetId: "v2", intentChip: "kill" }).state;
  state = submitPassPlayNightAction(state, "v1", {}).state;
  state = submitPassPlayNightAction(state, "v2", {}).state;
  state = submitPassPlayNightAction(state, "v3", {}).state;
  state = submitPassPlayNightAction(state, "v4", {}).state;
  state = submitPassPlayNightAction(state, "v5", {}).state;
  state = submitPassPlayNightAction(state, "v6", {}).state;

  // Dawn: v1 is alive, infected, and on the Werewolf team; infection is marked used
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  const alice = state.players.find((p) => p.id === "v1");
  assert.equal(alice.alive, true);
  assert.equal(alice.infected, true);
  assert.equal(getActualTeam(alice), TEAMS.WEREWOLF);
  assert.equal(state.roleState.fatherWolf.infectionUsed, true);
});

test("TEST 54: Configurable Daybreak reveals strictly respect pre-game settings", () => {
  const baseState = {
    players: [
      { id: "s1", roleId: "seer", alive: true },
      { id: "f1", roleId: "fox", alive: true },
      { id: "b1", roleId: "bear", alive: true },
      { id: "m1", roleId: "mysticWolf", alive: true },
      { id: "d1", roleId: "detective", alive: true },
    ],
    settings: {
      deathRoleReveal: "role",
      seerResultAnnouncement: "announced",
      foxResultAnnouncement: "announced",
      bearWarningAnnouncement: "announced",
      mysticWolfRevealAnnouncement: "announced",
    },
    nightResults: {
      investigation: { resultTeam: TEAMS.WEREWOLF },
      foxResult: { result: "wolf_detected" },
      bearResult: "danger",
      mysticInvestigation: { resultRole: "doctor" },
    },
  };

  // All announced
  const allVisible = getVisibleDaybreakAnnouncements(baseState);
  assert.equal(allVisible.deathRoleReveal, "role");
  assert.equal(allVisible.showSeerResult, true);
  assert.equal(allVisible.showFoxResult, true);
  assert.equal(allVisible.showBearWarning, true);
  assert.equal(allVisible.showMysticReveal, true);

  // All private / hidden
  const privateState = {
    ...baseState,
    settings: {
      deathRoleReveal: "none",
      seerResultAnnouncement: "only_seer",
      foxResultAnnouncement: "only_fox",
      bearWarningAnnouncement: "only_bear",
      mysticWolfRevealAnnouncement: "only_mystic_wolf",
    },
  };
  const hidden = getVisibleDaybreakAnnouncements(privateState);
  assert.equal(hidden.deathRoleReveal, "none");
  assert.equal(hidden.showSeerResult, false);
  assert.equal(hidden.showFoxResult, false);
  assert.equal(hidden.showBearWarning, false);
  assert.equal(hidden.showMysticReveal, false);

  // Allegiance-only death reveal
  const allegianceOnly = getVisibleDaybreakAnnouncements({
    ...baseState,
    settings: { ...baseState.settings, deathRoleReveal: "allegiance" },
  });
  assert.equal(allegianceOnly.deathRoleReveal, "allegiance");
});

test("TEST 55: Pass & Play Raven Option A honors before_votes (During the night) and after_votes (While voting)", () => {
  const assignments = [
    { playerId: "r1", playerName: "Raven", roleId: "raven", alive: true },
    { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
    { playerId: "v1", playerName: "Alice", roleId: "villager", alive: true },
    { playerId: "v2", playerName: "Bob", roleId: "villager", alive: true },
    { playerId: "v3", playerName: "Cara", roleId: "villager", alive: true },
  ];

  // 1. "before_votes" ("During the night"): Raven acts at night, shown at Daybreak
  let nightState = createInitialGameState({
    assignments,
    setup: {
      gameMode: GAME_MODES.PASS_AND_PLAY,
      settings: { ravenNapTiming: "before_votes" },
    },
  });
  nightState = startNight(nightState, { handoffQueue: ["r1", "w1", "v1", "v2", "v3"] });
  const rViewNight = getScopedPlayerView(nightState, "r1");
  assert.equal(rViewNight.hasRavenAction, true);
  assert.equal(rViewNight.canUseRavenVoteCurse, false);

  nightState = submitPassPlayNightAction(nightState, "r1", { ravenTargetId: "v1" }).state;
  const daybreakBefore = getVisibleDaybreakAnnouncements(nightState);
  assert.equal(daybreakBefore.showRavenMark, true);
  assert.equal(daybreakBefore.ravenMarkedPlayer.id, "v1");

  // 2. "after_votes" ("While voting"): Raven does NOT act at night; places +2 curse on voting ballot
  let voteModeState = createInitialGameState({
    assignments,
    setup: {
      gameMode: GAME_MODES.PASS_AND_PLAY,
      settings: { ravenNapTiming: "after_votes" },
    },
  });
  voteModeState = startNight(voteModeState, { handoffQueue: ["r1", "w1", "v1", "v2", "v3"] });
  const rViewDeferred = getScopedPlayerView(voteModeState, "r1");
  assert.equal(rViewDeferred.hasRavenAction, false);
  assert.equal(rViewDeferred.canUseRavenVoteCurse, true);

  // Move to voting phase with everyone voting Bob except Raven voting Alice and marking Wolf
  voteModeState = {
    ...voteModeState,
    phase: GAME_PHASES.VOTING,
    passPlay: {
      handoffQueue: ["r1", "w1", "v1", "v2", "v3"],
      handoffIndex: 0,
      handoffStage: HANDOFF_STAGES.ACTIVE,
    },
  };
  // Non-raven passing ravenTargetId is ignored
  voteModeState = submitPassPlayVote(voteModeState, "r1", "v1", { ravenTargetId: "w1" }).state;
  voteModeState = submitPassPlayVote(voteModeState, "w1", "v2", { ravenTargetId: "v2" }).state;
  voteModeState = submitPassPlayVote(voteModeState, "v1", "v2").state;
  voteModeState = submitPassPlayVote(voteModeState, "v2", "v1").state;
  voteModeState = submitPassPlayVote(voteModeState, "v3", "v2").state;

  // Tally check: Bob got 3 votes, Wolf got 2 from Raven curse, Alice got 2 -> Bob eliminated, Wolf recorded
  assert.equal(voteModeState.dayResults.tally.w1, 2);
  assert.equal(voteModeState.dayResults.ravenBonusTargetId, "w1");
  assert.equal(voteModeState.dayResults.ravenBonusTargetName, "Wolf");
  assert.equal(voteModeState.ravenTargetId, null);
});

test("TEST 56: Seer once-per-night lock, Daybreak infection announcement, and pre-Night-1 Mayor election with nominees", () => {
  const assignments = [
    { playerId: "s1", playerName: "Seer", roleId: "seer", alive: true },
    { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
    { playerId: "v1", playerName: "Alice", roleId: "villager", alive: true },
    { playerId: "v2", playerName: "Bob", roleId: "villager", alive: true },
    { playerId: "v3", playerName: "Cara", roleId: "villager", alive: true },
    { playerId: "v4", playerName: "Dan", roleId: "villager", alive: true },
  ];

  // 1. Pre-Night-1 Mayor election with awaitingCandidates
  let state = createInitialGameState({
    assignments,
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "elected" },
  });
  state = startMayorElection(state, { awaitingCandidates: true });
  assert.equal(state.phase, GAME_PHASES.MAYOR_ELECTION);
  assert.equal(state.mayorElection.isPreNight1, true);
  assert.equal(state.mayorElection.nominationsConfirmed, false);

  // Only Alice and Bob nominate themselves
  const nomRes = setMayorElectionCandidates(state, ["v1", "v2"], {
    handoffQueue: ["s1", "fw", "v1", "v2", "v3", "v4"],
  });
  assert.equal(nomRes.success, true);
  state = nomRes.state;
  assert.equal(state.mayorElection.nominationsConfirmed, true);
  assert.deepEqual(state.mayorElection.candidates, ["v1", "v2"]);

  // Vote for non-nominee (Cara) is rejected
  const badVote = submitPassPlayMayorVote(state, "s1", "v3");
  assert.equal(badVote.success, false);

  // All voters cast for Alice (v1) -> Alice elected Mayor
  for (const vid of ["s1", "fw", "v1", "v2", "v3", "v4"]) {
    state = submitPassPlayMayorVote(state, vid, "v1").state;
  }
  assert.equal(state.mayorElection.resolved, true);
  assert.equal(state.mayorPlayerId, "v1");

  // Proceeding from pre-Night-1 Mayor election starts Night 1!
  state = proceedFromMayorElection(state);
  assert.equal(state.phase, GAME_PHASES.NIGHT_ACTION);
  assert.equal(state.nightNumber, 1);

  // 2. Seer can only investigate ONCE per night (second attempt rejected)
  const firstInv = investigatePassPlayTarget(state, "s1", "fw");
  assert.equal(firstInv.success, true);
  state = firstInv.state;
  const secondInv = investigatePassPlayTarget(state, "s1", "v1");
  assert.equal(secondInv.success, false);

  // 3. Infection occurred is announced at Daybreak (never reveals infected identity)
  state = submitPassPlayNightAction(state, "s1", {}).state;
  state = submitPassPlayNightAction(state, "fw", {
    fatherWolfAction: "infect",
    infectTargetId: "v2",
  }).state;
  state = submitPassPlayNightAction(state, "v1", {}).state;
  state = submitPassPlayNightAction(state, "v2", {}).state;
  state = submitPassPlayNightAction(state, "v3", {}).state;
  state = submitPassPlayNightAction(state, "v4", {}).state;
  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.infectionOccurred, true);
  assert.equal(getVisibleDaybreakAnnouncements(state).showInfectionOccurred, true);
});

test("TEST 57: Audit fixes — Priest crash/alpha, Wild Child leak, Mayor infect leak, Raven mid-vote leak, voteTiePolicy, parityAllow1v2Win", () => {
  // 1. Priest Holy Water in Pass & Play does not crash & priestAlphaInteraction works
  let ps = createInitialGameState({
    assignments: [
      { playerId: "pr", playerName: "Priest", roleId: "priest", alive: true },
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
      { playerId: "v4", playerName: "V4", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { priestAlphaInteraction: "target_dies" } },
  });
  ps = startNight(ps, { handoffQueue: ["pr", "fw", "v1", "v2", "v3", "v4"] });
  assert.equal(getScopedPlayerView(ps, "pr").hasPriestAction, true);
  ps = submitPassPlayNightAction(ps, "pr", { targetId: "fw" }).state;
  assert.equal(ps.roleState.priest.holyWaterUsed, true);

  // Father Wolf infecting Priest with "target_dies" kills Priest (does NOT announce infection!)
  let ps2 = createInitialGameState({
    assignments: [
      { playerId: "pr", playerName: "Priest", roleId: "priest", alive: true },
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { priestAlphaInteraction: "target_dies" } },
  });
  ps2 = startNight(ps2, { handoffQueue: ["fw", "pr", "v1", "v2", "v3"] });
  ps2 = submitPassPlayNightAction(ps2, "fw", { fatherWolfAction: "infect", infectTargetId: "pr" }).state;
  for (const id of ["pr", "v1", "v2", "v3"]) ps2 = submitPassPlayNightAction(ps2, id, {}).state;
  assert.equal(ps2.players.find((p) => p.id === "pr").alive, false);
  assert.equal(ps2.nightResults.infectionOccurred, false);

  // 2. Wild Child eligibleFathers MUST include Werewolves (no Night 1 leak!)
  let wc = createInitialGameState({
    assignments: [
      { playerId: "wc", playerName: "WC", roleId: "wildChild", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  wc = startNight(wc, { handoffQueue: ["wc", "w1", "v1"] });
  const wcView = getScopedPlayerView(wc, "wc");
  assert.ok(wcView.eligibleFathers.some((f) => f.id === "w1"));

  // 3. Option 2 Mayor infection in Pass & Play does NOT leak Mayor identity via error
  let my = createInitialGameState({
    assignments: [
      { playerId: "m1", playerName: "Mayor", roleId: "mayor", alive: true },
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "role" },
  });
  my = startNight(my, { handoffQueue: ["fw", "m1", "v1"] });
  const myRes = submitPassPlayNightAction(my, "fw", { fatherWolfAction: "infect", infectTargetId: "m1" });
  assert.equal(myRes.success, true);

  // 4. Raven after_votes does NOT expose MARKED status mid-vote
  let rv = createInitialGameState({
    assignments: [
      { playerId: "r1", playerName: "Raven", roleId: "raven", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { ravenNapTiming: "after_votes" } },
  });
  rv = { ...rv, phase: GAME_PHASES.VOTING, passPlay: { handoffQueue: ["r1", "w1", "v1", "v2"], handoffIndex: 0, handoffStage: HANDOFF_STAGES.ACTIVE } };
  rv = submitPassPlayVote(rv, "r1", "v1", { ravenTargetId: "v1" }).state;
  const v2Row = getScopedPlayerView(rv, "v2").livingTargets.find((t) => t.id === "v1");
  assert.equal(v2Row.statuses.includes("marked"), false);

  // 5. voteTiePolicy: revote (once) and random
  const makeTieState = (policy) => ({
    ...createInitialGameState({
      assignments: [
        { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
        { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
        { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
        { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
      ],
      setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { voteTiePolicy: policy } },
    }),
    phase: GAME_PHASES.VOTING,
    votes: { w1: "v1", v1: "v2", v2: "v1", v3: "v2" },
  });
  const revoted = resolveVoting(makeTieState("revote"));
  assert.equal(revoted.phase, GAME_PHASES.VOTING);
  assert.equal(revoted.voteRevoteUsed, true);
  assert.deepEqual(revoted.voteRevoteCandidates.sort(), ["v1", "v2"]);
  const randomRes = resolveVoting(makeTieState("random"), { randomFn: () => 0 });
  assert.ok(randomRes.dayResults.eliminatedPlayerId);

  // 6. parityAllow1v2Win: true (default) ends at 1v2, false continues playing
  const oneVTwo = [
    { id: "w1", roleId: "werewolf", team: TEAMS.WEREWOLF, alive: true },
    { id: "v1", roleId: "villager", team: TEAMS.VILLAGE, alive: true },
    { id: "v2", roleId: "villager", team: TEAMS.VILLAGE, alive: true },
  ];
  assert.equal(checkWinCondition({ players: oneVTwo, settings: { wolfWinCondition: "parity", parityAllow1v2Win: true } }).ended, true);
  assert.equal(checkWinCondition({ players: oneVTwo, settings: { wolfWinCondition: "parity", parityAllow1v2Win: false } }).ended, false);
});

test("TEST 58: Deep audit fixes — Doctor blocks infection, Bear sees Lycan, dead-target guard, revote cap, infected Witch, Mayor succession", () => {
  // 1. Doctor protection BLOCKS Father Wolf infection
  let doc = createInitialGameState({
    assignments: [
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "d1", playerName: "Doc", roleId: "doctor", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  doc = startNight(doc, { handoffQueue: ["fw", "d1", "v1", "v2", "v3"] });
  doc = submitPassPlayNightAction(doc, "fw", { fatherWolfAction: "infect", infectTargetId: "v1" }).state;
  doc = submitPassPlayNightAction(doc, "d1", { targetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3"]) doc = submitPassPlayNightAction(doc, id, {}).state;
  assert.equal(doc.players.find((p) => p.id === "v1").infected, false);
  assert.equal(doc.players.find((p) => p.id === "v1").alive, true);
  assert.equal(doc.nightResults.infectionOccurred, false);
  assert.equal(doc.roleState.fatherWolf.infectionUsed, true);

  // 2. Infected + poisoned same night -> target dies, infectionOccurred is FALSE
  let ip = createInitialGameState({
    assignments: [
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "wt", playerName: "Witch", roleId: "witch", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  ip = startNight(ip, { handoffQueue: ["fw", "wt", "v1", "v2", "v3"] });
  ip = submitPassPlayNightAction(ip, "fw", { fatherWolfAction: "infect", infectTargetId: "v1" }).state;
  ip = submitPassPlayNightAction(ip, "wt", { poisonTargetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3"]) ip = submitPassPlayNightAction(ip, id, {}).state;
  assert.equal(ip.players.find((p) => p.id === "v1").alive, false);
  assert.equal(ip.nightResults.infectionOccurred, false);

  // 3. Bear sees Lycan as danger
  let br = createInitialGameState({
    assignments: [
      { playerId: "b1", playerName: "Bear", roleId: "bear", alive: true },
      { playerId: "l1", playerName: "Lycan", roleId: "lycan", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  br = startNight(br, { handoffQueue: ["b1", "l1", "w1", "v1"] });
  assert.equal(getScopedPlayerView(br, "b1").bearResult, "danger");

  // 4. Dead targets rejected by engine
  let dt = createInitialGameState({
    assignments: [
      { playerId: "d1", playerName: "Doc", roleId: "doctor", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: false },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  dt = startNight(dt, { handoffQueue: ["d1", "w1", "v2"] });
  assert.equal(submitPassPlayNightAction(dt, "d1", { targetId: "v1" }).success, false);

  // 5. Mayor revote cap resolves after round 3
  let mr = createInitialGameState({
    assignments: [
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "elected" },
  });
  mr = startMayorElection(mr, { awaitingCandidates: true });
  mr = setMayorElectionCandidates(mr, ["v1", "v2"]).state;
  for (let r = 0; r < 4 && !mr.mayorElection.resolved; r++) {
    for (const id of mr.passPlay.handoffQueue) {
      mr = submitPassPlayMayorVote(mr, id, "abstain", { randomFn: () => 0 }).state;
    }
  }
  assert.equal(mr.mayorElection.resolved, true);
  assert.ok(mr.mayorPlayerId);

  // 6. Elected Mayor succession transfers badge; Role-card Mayor has NO succession
  let ms = createInitialGameState({
    assignments: [
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "Mayor", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "Heir", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
      { playerId: "v4", playerName: "V4", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "elected" },
  });
  ms.mayorPlayerId = "v1";
  ms.mayorId = "v1";
  ms = startNight(ms, { handoffQueue: ["w1", "v1", "v2", "v3", "v4"] });
  ms = submitPassPlayNightAction(ms, "w1", { targetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3", "v4"]) ms = submitPassPlayNightAction(ms, id, {}).state;
  assert.equal(ms.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(ms.activeDeathTrigger.type, "mayor_succession");
  const sucRes = submitDeathTrigger(ms, { targetId: "v2" });
  assert.equal(sucRes.success, true);
  assert.equal(sucRes.state.mayorPlayerId, "v2");

  // Role-card Mayor has NO succession trigger
  let mr2 = createInitialGameState({
    assignments: [
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "m1", playerName: "Mayor", roleId: "mayor", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "role" },
  });
  mr2 = startNight(mr2, { handoffQueue: ["w1", "m1", "v1", "v2", "v3"] });
  mr2 = submitPassPlayNightAction(mr2, "w1", { targetId: "m1" }).state;
  for (const id of ["m1", "v1", "v2", "v3"]) mr2 = submitPassPlayNightAction(mr2, id, {}).state;
  assert.equal(mr2.phase, GAME_PHASES.DAYBREAK);

  // 7. Infected Witch keeps Witch poison alongside wolf pack vote
  let iw = createInitialGameState({
    assignments: [
      { playerId: "fw", playerName: "Alpha", roleId: "fatherWolf", alive: true },
      { playerId: "wt", playerName: "Witch", roleId: "witch", alive: true, infected: true, team: TEAMS.WEREWOLF },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  iw = startNight(iw, { handoffQueue: ["wt", "fw", "v1", "v2", "v3"] });
  iw = submitPassPlayNightAction(iw, "wt", { targetId: "v1", poisonTargetId: "v2" }).state;
  assert.equal(iw.pendingNightActions.witchPoisonTarget, "v2");
  assert.equal(iw.roleState.witch.poisonPotions, 0);
});

test("TEST 59: Niche audit fixes — no succession after game over, double poison, multi-copy roles, Day 1 skip & forced Day 2+ vote", () => {
  // 1. Elected Mayor dying at 1v2 parity skips mayor_succession -> straight to GAME_OVER
  let go = createInitialGameState({
    assignments: [
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "Mayor", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, mayorOption: "elected" },
  });
  go.mayorPlayerId = "v1";
  go.mayorId = "v1";
  go = startNight(go, { handoffQueue: ["w1", "v1", "v2", "v3"] });
  go = submitPassPlayNightAction(go, "w1", { targetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3"]) go = submitPassPlayNightAction(go, id, {}).state;
  assert.equal(go.phase, GAME_PHASES.GAME_OVER);
  assert.equal(go.winner, WINNERS.WEREWOLF);

  // 2. Witch + Three-Faced (N3) double poison kills BOTH victims
  let dp = createInitialGameState({
    assignments: [
      { playerId: "wt", playerName: "Witch", roleId: "witch", alive: true },
      { playerId: "tf", playerName: "TF", roleId: "threeFaced", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  dp.nightNumber = 2;
  dp = startNight(dp, { handoffQueue: ["wt", "tf", "w1", "v1", "v2", "v3"] });
  dp = submitPassPlayNightAction(dp, "wt", { poisonTargetId: "v1" }).state;
  dp = submitPassPlayNightAction(dp, "tf", { poisonTargetId: "v2" }).state;
  for (const id of ["w1", "v1", "v2", "v3"]) dp = submitPassPlayNightAction(dp, id, {}).state;
  assert.equal(dp.players.find((p) => p.id === "v1").alive, false);
  assert.equal(dp.players.find((p) => p.id === "v2").alive, false);

  // 3. Duplicate role isolation (2 Priests, 2 Wild Children, 2 Doctors)
  let mp = createInitialGameState({
    assignments: [
      { playerId: "pr1", playerName: "P1", roleId: "priest", alive: true },
      { playerId: "pr2", playerName: "P2", roleId: "priest", alive: true },
      { playerId: "wc1", playerName: "WC1", roleId: "wildChild", alive: true },
      { playerId: "wc2", playerName: "WC2", roleId: "wildChild", alive: true },
      { playerId: "d1", playerName: "D1", roleId: "doctor", alive: true },
      { playerId: "d2", playerName: "D2", roleId: "doctor", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  mp = startNight(mp, { handoffQueue: ["pr1", "pr2", "wc1", "wc2", "d1", "d2", "w1", "v1"] });
  mp = submitPassPlayNightAction(mp, "pr1", { targetId: "v1" }).state;
  assert.equal(getScopedPlayerView(mp, "pr2").hasPriestAction, true);
  mp = submitPassPlayNightAction(mp, "pr2", {}).state;
  mp = submitPassPlayNightAction(mp, "wc1", { fatherId: "v1" }).state;
  assert.equal(getScopedPlayerView(mp, "wc2").hasWildChildAction, true);
  mp = submitPassPlayNightAction(mp, "wc2", { fatherId: "d1" }).state;
  mp = submitPassPlayNightAction(mp, "d1", { targetId: "v1" }).state;
  assert.equal(submitPassPlayNightAction(mp, "d2", { targetId: "v1" }).success, true);

  // 4. Day 1 Mayor skip cancels Raven & goes to Night 2; Day 2+ forbids abstain
  let ds = createInitialGameState({
    assignments: [
      { playerId: "r1", playerName: "Raven", roleId: "raven", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { ravenNapTiming: "before_votes" } },
  });
  ds = startNight(ds, { handoffQueue: ["r1", "w1", "v1", "v2"] });
  ds = submitPassPlayNightAction(ds, "r1", { ravenTargetId: "v1" }).state;
  for (const id of ["w1", "v1", "v2"]) ds = submitPassPlayNightAction(ds, id, {}).state;
  ds = proceedToDiscussion(ds);
  assert.equal(ds.ravenTargetId, "v1");
  ds = skipDay1Vote(ds);
  assert.equal(ds.nightNumber, 2);
  assert.equal(ds.ravenTargetId, null);
  assert.equal(ds.phase, GAME_PHASES.NIGHT_ACTION);

  // Day 2+ forbids abstaining
  for (const id of ds.passPlay.handoffQueue) ds = submitPassPlayNightAction(ds, id, {}).state;
  ds = proceedToVoting(proceedToDiscussion(ds));
  const abstainRes = submitPassPlayVote(ds, ds.passPlay.handoffQueue[0], "abstain");
  assert.equal(abstainRes.success, false);
});

test("TEST 60: Wave 1 — all 9 new roles across Narrator and Pass & Play modes", () => {
  // 1. Wolf tiebreak order: Alpha > Mystic > Fallen Angel > Black > WW > White > Infected
  assert.ok(getWolfTiebreakRank({ roleId: "fatherWolf" }) > getWolfTiebreakRank({ roleId: "mysticWolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "mysticWolf" }) > getWolfTiebreakRank({ roleId: "fallenAngel" }));
  assert.ok(getWolfTiebreakRank({ roleId: "fallenAngel" }) > getWolfTiebreakRank({ roleId: "blackWolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "blackWolf" }) > getWolfTiebreakRank({ roleId: "werewolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "werewolf" }) > getWolfTiebreakRank({ roleId: "whiteWolf" }));
  assert.ok(getWolfTiebreakRank({ roleId: "whiteWolf" }) > getWolfTiebreakRank({ roleId: "villager", infected: true }));

  // 2. Thief: Narrator-only lock + max 1 + victim becomes Villager & notified
  assert.equal(isRoleLockedInGameMode("thief", GAME_MODES.PASS_AND_PLAY), true);
  assert.equal(isRoleLockedInGameMode("thief", GAME_MODES.NARRATOR), false);
  assert.equal(clampRoleQuantity("thief", 3, "elected", GAME_MODES.NARRATOR), 1);

  let thiefState = createInitialGameState({
    assignments: [
      { playerId: "t1", playerName: "Thief", roleId: "thief", alive: true },
      { playerId: "s1", playerName: "Seer", roleId: "seer", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.NARRATOR },
  });
  thiefState = proceedFromNightIntro(startNight(thiefState));
  assert.equal(thiefState.currentNightActions[0].roleId, "thief");
  const stealRes = submitNightAction(thiefState, {
    actionType: ACTION_TYPES.THIEF_STEAL,
    targetId: "s1",
  });
  assert.equal(stealRes.success, true);
  thiefState = stealRes.state;
  assert.equal(thiefState.players.find((p) => p.id === "t1").roleId, "seer");
  assert.equal(thiefState.players.find((p) => p.id === "s1").roleId, "villager");
  assert.equal(thiefState.players.find((p) => p.id === "s1").roleStolen, true);
  assert.equal(thiefState.roleState.thief.victimId, "s1");

  // 3. Detective: Lycan/infected count as wolf, neutral rules, Pass & Play lock
  const detPlayers = [
    { id: "d1", name: "Det", roleId: "detective", alive: true },
    { id: "ly1", name: "Lycan", roleId: "lycan", alive: true },
    { id: "w1", name: "Wolf", roleId: "werewolf", alive: true },
    { id: "j1", name: "Jester", roleId: "jester", team: TEAMS.NEUTRAL, alive: true },
    { id: "th1", name: "Thief", roleId: "thief", team: TEAMS.NEUTRAL, alive: true },
    { id: "v1", name: "V1", roleId: "villager", alive: true },
  ];
  assert.equal(getDetectiveVisibleFaction(detPlayers[1]), TEAMS.WEREWOLF); // Lycan
  assert.equal(getDetectiveVisibleFaction(detPlayers[3], "with_village"), getDetectiveVisibleFaction(detPlayers[5], "with_village"));
  assert.notEqual(getDetectiveVisibleFaction(detPlayers[3], "shared_neutral"), getDetectiveVisibleFaction(detPlayers[5], "shared_neutral"));
  assert.equal(getDetectiveVisibleFaction(detPlayers[3], "shared_neutral"), getDetectiveVisibleFaction(detPlayers[4], "shared_neutral"));
  assert.notEqual(getDetectiveVisibleFaction(detPlayers[3], "solo_neutral"), getDetectiveVisibleFaction(detPlayers[4], "solo_neutral"));

  let detPP = createInitialGameState({
    assignments: detPlayers.map((p) => ({ playerId: p.id, playerName: p.name, roleId: p.roleId, team: p.team, alive: true })),
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { detectiveResultAnnouncement: "only_detective" } },
  });
  detPP = startNight(detPP, { handoffQueue: ["d1", "ly1", "w1", "j1", "th1", "v1"] });
  const cmp1 = compareDetectivePassPlayTargets(detPP, "d1", "ly1", "w1");
  assert.equal(cmp1.success, true);
  assert.equal(cmp1.detectiveResult.sameTeam, true);
  detPP = cmp1.state;
  const cmp2 = compareDetectivePassPlayTargets(detPP, "d1", "j1", "v1");
  assert.equal(cmp2.success, false, "Detective locked once per night");
  assert.equal(getVisibleDaybreakAnnouncements(detPP).showDetectiveResult, false);

  // 4. Fool: survives lynch, loses vote (skipped in PP queue), foolCanDieToOtherKills
  let foolState = createInitialGameState({
    assignments: [
      { playerId: "f1", playerName: "Fool", roleId: "fool", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { foolCanDieToOtherKills: false } },
  });
  foolState = startNight(foolState, { handoffQueue: ["w1", "f1", "v1", "v2"] });
  for (const id of ["w1", "f1", "v1", "v2"]) foolState = submitPassPlayNightAction(foolState, id, {}).state;
  foolState = proceedToVoting(proceedToDiscussion(foolState));
  foolState = submitVote(foolState, { voterId: "v1", targetId: "f1" }).state;
  foolState = submitVote(foolState, { voterId: "v2", targetId: "f1" }).state;
  foolState = resolveVoting(foolState);
  assert.equal(foolState.dayResults.foolRevealed, true);
  assert.equal(foolState.players.find((p) => p.id === "f1").alive, true);
  assert.equal(foolState.players.find((p) => p.id === "f1").revealedFool, true);
  // Voting queue skips revealed Fool
  foolState = proceedToNextNight(foolState);
  for (const id of foolState.passPlay.handoffQueue) {
    foolState = submitPassPlayNightAction(foolState, id, id === "w1" ? { targetId: "f1" } : {}).state;
  }
  // Because foolCanDieToOtherKills === false, wolf kill fails on revealed Fool!
  assert.equal(foolState.players.find((p) => p.id === "f1").alive, true);
  foolState = proceedToVoting(proceedToDiscussion(foolState));
  assert.equal(foolState.passPlay.handoffQueue.includes("f1"), false);

  // 5. Jester: innocent to Seer, wins immediately on lynch, NOT on night kill
  let jestState = createInitialGameState({
    assignments: [
      { playerId: "j1", playerName: "Jester", roleId: "jester", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.NARRATOR },
  });
  assert.equal(getSeerVisibleTeam(jestState.players.find((p) => p.id === "j1")), TEAMS.VILLAGE);
  jestState.phase = GAME_PHASES.VOTING;
  jestState.dayNumber = 1;
  jestState = submitVote(jestState, { voterId: "v1", targetId: "j1" }).state;
  jestState = submitVote(jestState, { voterId: "v2", targetId: "j1" }).state;
  jestState = resolveVoting(jestState);
  assert.equal(jestState.gameOver, true);
  assert.equal(jestState.winner, WINNERS.JESTER);

  // 6. Guardian Angel + Fallen Angel:
  //    a) GA shields Lycan -> does NOT fall
  //    b) GA shields real wolf -> falls into fallenAngel at Dawn
  //    c) GA shields villager against wolf kill & next-day lynch
  //    d) Fallen Angel curse pierces GA shield & Doctor
  let gaState = createInitialGameState({
    assignments: [
      { playerId: "ga1", playerName: "GA", roleId: "guardianAngel", alive: true },
      { playerId: "ly1", playerName: "Lycan", roleId: "lycan", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  gaState = startNight(gaState, { handoffQueue: ["ga1", "w1", "ly1", "v1", "v2"] });
  gaState = submitPassPlayNightAction(gaState, "ga1", { guardianAngelTargetId: "ly1" }).state;
  gaState = submitPassPlayNightAction(gaState, "w1", { targetId: "ly1" }).state;
  for (const id of ["ly1", "v1", "v2"]) gaState = submitPassPlayNightAction(gaState, id, {}).state;
  assert.equal(gaState.players.find((p) => p.id === "ly1").alive, true, "GA shield blocks wolf kill");
  assert.equal(gaState.players.find((p) => p.id === "ga1").roleId, "guardianAngel", "Shielding Lycan does NOT trigger fall");
  // Next day lynch on ly1 is blocked by carried GA shield!
  gaState = proceedToVoting(proceedToDiscussion(gaState));
  gaState = submitVote(gaState, { voterId: "v1", targetId: "ly1" }).state;
  gaState = submitVote(gaState, { voterId: "v2", targetId: "ly1" }).state;
  gaState = resolveVoting(gaState);
  assert.equal(gaState.dayResults.lynchPreventedBy, "guardianAngel");
  assert.equal(gaState.players.find((p) => p.id === "ly1").alive, true);
  // Night 2: GA shields real wolf w1 -> transforms into fallenAngel at Dawn!
  gaState = proceedToNextNight(gaState);
  for (const id of gaState.passPlay.handoffQueue) {
    gaState = submitPassPlayNightAction(
      gaState,
      id,
      id === "ga1" ? { guardianAngelTargetId: "w1" } : {},
    ).state;
  }
  assert.equal(gaState.players.find((p) => p.id === "ga1").roleId, "fallenAngel");
  assert.equal(gaState.players.find((p) => p.id === "ga1").team, TEAMS.WEREWOLF);

  // Fallen Angel curse pierces Guardian Angel shield
  let curseState = createInitialGameState({
    assignments: [
      { playerId: "ga1", playerName: "GA", roleId: "guardianAngel", alive: true },
      { playerId: "fa1", playerName: "FA", roleId: "fallenAngel", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  curseState = startNight(curseState, { handoffQueue: ["ga1", "fa1", "v1", "v2", "v3"] });
  curseState = submitPassPlayNightAction(curseState, "ga1", { guardianAngelTargetId: "v1" }).state;
  curseState = submitPassPlayNightAction(curseState, "fa1", { targetId: "v1", fallenAngelTargetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3"]) curseState = submitPassPlayNightAction(curseState, id, {}).state;
  assert.equal(curseState.players.find((p) => p.id === "v1").alive, false, "Fallen Angel curse pierces GA shield");

  // 7. White Wolf: 1-shot kills fellow wolf, wins solo as last wolf standing
  let wwState = createInitialGameState({
    assignments: [
      { playerId: "ww1", playerName: "WW", roleId: "whiteWolf", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY },
  });
  assert.equal(getSeerVisibleTeam(wwState.players.find((p) => p.id === "ww1")), TEAMS.WEREWOLF);
  wwState = startNight(wwState, { handoffQueue: ["ww1", "w1", "v1", "v2", "v3"] });
  wwState = submitPassPlayNightAction(wwState, "ww1", { targetId: "v1", whiteWolfTargetId: "w1" }).state;
  wwState = submitPassPlayNightAction(wwState, "w1", { targetId: "v1" }).state;
  for (const id of ["v1", "v2", "v3"]) wwState = submitPassPlayNightAction(wwState, id, {}).state;
  assert.equal(wwState.players.find((p) => p.id === "w1").alive, false, "White Wolf eliminated fellow wolf");
  assert.equal(wwState.players.find((p) => p.id === "v1").alive, false);
  // 1 White Wolf vs 2 Villagers in parity -> WHITE_WOLF solo win!
  assert.equal(wwState.gameOver, true);
  assert.equal(wwState.winner, WINNERS.WHITE_WOLF);

  // 8. Hangman: lynching a wolf grants bonus vote; Raven carries in Narrator mode only
  let hmState = createInitialGameState({
    assignments: [
      { playerId: "hm1", playerName: "Hangman", roleId: "hangman", alive: true },
      { playerId: "w1", playerName: "W1", roleId: "werewolf", alive: true },
      { playerId: "w2", playerName: "W2", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
      { playerId: "v3", playerName: "V3", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.NARRATOR },
  });
  hmState.phase = GAME_PHASES.VOTING;
  hmState.dayNumber = 1;
  hmState.ravenTargetId = "v1";
  hmState = submitVote(hmState, { voterId: "v2", targetId: "w1" }).state;
  hmState = submitVote(hmState, { voterId: "v3", targetId: "w1" }).state;
  hmState = submitVote(hmState, { voterId: "hm1", targetId: "w1" }).state;
  hmState = resolveVoting(hmState);
  assert.equal(hmState.hangmanExtraVotePending, true);
  assert.equal(hmState.ravenTargetId, "v1", "Raven +2 carries into Hangman bonus vote in Narrator mode");
  hmState = proceedToHangmanBonusVote(hmState);
  assert.equal(hmState.phase, GAME_PHASES.DISCUSSION);

  // 9. Noble: night death skips next day AND cancels Raven curse
  let nbState = createInitialGameState({
    assignments: [
      { playerId: "n1", playerName: "Noble", roleId: "noble", alive: true },
      { playerId: "r1", playerName: "Raven", roleId: "raven", alive: true },
      { playerId: "w1", playerName: "Wolf", roleId: "werewolf", alive: true },
      { playerId: "v1", playerName: "V1", roleId: "villager", alive: true },
      { playerId: "v2", playerName: "V2", roleId: "villager", alive: true },
    ],
    setup: { gameMode: GAME_MODES.PASS_AND_PLAY, settings: { ravenNapTiming: "before_votes" } },
  });
  nbState = startNight(nbState, { handoffQueue: ["w1", "r1", "n1", "v1", "v2"] });
  nbState = submitPassPlayNightAction(nbState, "w1", { targetId: "n1" }).state;
  nbState = submitPassPlayNightAction(nbState, "r1", { ravenTargetId: "v1" }).state;
  for (const id of ["n1", "v1", "v2"]) nbState = submitPassPlayNightAction(nbState, id, {}).state;
  assert.equal(nbState.nightResults.nobleSkipDay, true);
  assert.equal(nbState.ravenTargetId, null, "Noble day skip cancels Raven curse");
  nbState = proceedToDiscussion(nbState);
  assert.equal(nbState.nightNumber, 2, "Noble skipped Day 1 straight to Night 2");
  assert.equal(nbState.phase, GAME_PHASES.NIGHT_ACTION);
});
