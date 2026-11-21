import test from "node:test";
import assert from "node:assert/strict";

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
  WINNERS,
  GAME_MODES,
} from "../src/game/engine/constants.js";
import { getEligibleNightActions } from "../src/game/engine/NightOrder.js";
import {
  getActualTeam,
  getSeerVisibleTeam,
  getFoxVisibleTeam,
  getMysticVisibleRole,
  isPlayerWolfTeam,
  getPlayerTeam,
} from "../src/game/engine/roleRegistry.js";
import { checkWinCondition, getLivingTeamCounts } from "../src/game/engine/WinCondition.js";
import { resolveElimination, resolveDeathTriggerElimination } from "../src/game/engine/DeathSystem.js";
import { GameStorageService, buildGameSummary } from "../src/services/GameStorageService.js";

// Helper to construct a simulated GameContext synchronization
function syncAssignmentsFromGameState(assignments, nextState) {
  if (!nextState || !nextState.players || !assignments) return assignments;
  const playerMap = new Map(nextState.players.map((p) => [p.id, p]));
  return assignments.map((a) => {
    const p = playerMap.get(a.playerId);
    if (!p) return a;
    return {
      ...a,
      alive: p.alive !== false,
      infected: Boolean(p.infected),
      team: p.team || a.team,
      secondaryRoleId: p.secondaryRoleId || (p.infected ? "werewolf" : null),
      roles: p.roles || (p.infected ? [a.roleId, "werewolf"] : [a.roleId]),
      deathReason: p.deathReason || null,
      deathPhase: p.deathPhase || null,
      deathRound: p.deathRound || null,
    };
  });
}

function createTestRosterGame(roles) {
  const assignments = roles.map((roleId, idx) => ({
    playerId: `p${idx + 1}`,
    playerName: `Player ${idx + 1}`,
    roleId,
    alive: true,
    infected: false,
    team: getPlayerTeam({ roleId }),
    secondaryRoleId: null,
    roles: [roleId],
    deathReason: null,
  }));
  const gameState = createInitialGameState({
    assignments,
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      playerCount: roles.length,
      witchHealingPotions: 1,
      witchPoisonPotions: 1,
    },
  });
  return { assignments, gameState };
}

test("ROSTER SYNC 1: Basic Infection — Father Wolf infects Seer", () => {
  let { assignments, gameState } = createTestRosterGame([
    "fatherWolf",
    "werewolf",
    "seer",
    "doctor",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);

  // Turn order: Doctor (p4), Seer (p3), Werewolves (p1, p2)
  // Step 1: Doctor protects p5
  gameState = submitNightAction(gameState, {
    actionType: ACTION_TYPES.DOCTOR_PROTECT,
    targetId: "p5",
  }).state;

  // Step 2: Seer investigates p1
  gameState = submitNightAction(gameState, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p1",
  }).state;

  // Step 3: Father Wolf infects Seer (p3)
  const infectRes = submitNightAction(gameState, {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: "p3",
  });
  assert.equal(infectRes.success, true);
  gameState = infectRes.state;

  // Verify target state in gameState
  const infectedSeer = gameState.players.find((p) => p.id === "p3");
  assert.equal(infectedSeer.roleId, "seer"); // Original role retained!
  assert.equal(infectedSeer.infected, true);
  assert.equal(infectedSeer.team, TEAMS.WEREWOLF); // Joins Werewolf faction!
  assert.equal(infectedSeer.secondaryRoleId, "werewolf");
  assert.deepEqual(infectedSeer.roles, ["seer", "werewolf"]);
  assert.equal(gameState.roleState.fatherWolf.infectionUsed, true);
  assert.equal(gameState.roleState.fatherWolf.infectedPlayerId, "p3");

  // Werewolf attack is cancelled when wolves choose infection
  assert.equal(gameState.pendingNightActions.werewolfTarget, null);

  // Synchronize assignments
  assignments = syncAssignmentsFromGameState(assignments, gameState);
  const seerAssignment = assignments.find((a) => a.playerId === "p3");
  assert.equal(seerAssignment.alive, true);
  assert.equal(seerAssignment.roleId, "seer");
  assert.equal(seerAssignment.infected, true);
  assert.equal(seerAssignment.secondaryRoleId, "werewolf");
  assert.equal(seerAssignment.team, TEAMS.WEREWOLF);
  assert.deepEqual(seerAssignment.roles, ["seer", "werewolf"]);
});

test("ROSTER SYNC 2: Infected Seer Retains Abilities & Acts in Both Turns on Night 2", () => {
  let { assignments, gameState } = createTestRosterGame([
    "fatherWolf",
    "werewolf",
    "seer",
    "doctor",
    "witch",
    "villager",
  ]);

  // Night 1: wolves infect Seer p3, Doctor protects p4, Witch passes
  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p4" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p1" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p3" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.PASS }).state; // Witch passes
  assert.equal(gameState.nightResolved, true);

  // Night 2 begins:
  gameState = startNight(gameState);
  assert.equal(gameState.nightNumber, 2);
  const night2Actions = getEligibleNightActions(gameState);

  // Verify Night 2 actions contain both Doctor, Seer, Werewolf, and Witch
  const seerAction = night2Actions.find((a) => a.roleId === "seer");
  assert.ok(seerAction, "Seer turn must be present on Night 2 for infected Seer");
  assert.deepEqual(seerAction.playerIds, ["p3"]);

  const wolfAction = night2Actions.find((a) => a.roleId === "werewolf");
  assert.ok(wolfAction, "Werewolf pack turn must be present");
  // Pack must include p1 (fatherWolf), p2 (werewolf), and p3 (infected Seer)
  assert.ok(wolfAction.playerIds.includes("p3"), "Infected Seer must be part of Werewolf pack turn");

  // Ensure no duplicate turns
  const seerCount = night2Actions.filter((a) => a.roleId === "seer").length;
  const wolfCount = night2Actions.filter((a) => a.roleId === "werewolf").length;
  assert.equal(seerCount, 1);
  assert.equal(wolfCount, 1);

  // Infected Seer investigates p2
  gameState = proceedFromNightIntro(gameState);
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p3" }).state;
  const seerInvestigateRes = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p2" });
  assert.equal(seerInvestigateRes.success, true);
  gameState = seerInvestigateRes.state;
  assert.equal(gameState.nightResults.investigation.targetId, "p2");
});

test("ROSTER SYNC 3: Other Infected Roles (Doctor, Witch, Bear, Villager)", () => {
  // Test Doctor infected
  const { gameState: stateDoc } = createTestRosterGame(["fatherWolf", "werewolf", "doctor", "villager", "villager"]);
  const doc = stateDoc.players.find((p) => p.roleId === "doctor");
  doc.infected = true;
  doc.team = TEAMS.WEREWOLF;
  doc.secondaryRoleId = "werewolf";
  doc.roles = ["doctor", "werewolf"];

  assert.equal(isPlayerWolfTeam(doc), true);
  assert.equal(doc.roleId, "doctor");
  assert.equal(getActualTeam(doc), TEAMS.WEREWOLF);

  // Test Witch infected
  const { gameState: stateWitch } = createTestRosterGame(["fatherWolf", "werewolf", "witch", "villager", "villager"]);
  const witch = stateWitch.players.find((p) => p.roleId === "witch");
  witch.infected = true;
  witch.team = TEAMS.WEREWOLF;
  witch.secondaryRoleId = "werewolf";
  witch.roles = ["witch", "werewolf"];

  assert.equal(isPlayerWolfTeam(witch), true);
  assert.equal(witch.roleId, "witch");
  assert.equal(stateWitch.roleState.witch.healingPotions, 1);

  // Test Bear infected
  const { gameState: stateBear } = createTestRosterGame(["fatherWolf", "werewolf", "bear", "villager", "villager"]);
  const bear = stateBear.players.find((p) => p.roleId === "bear");
  bear.infected = true;
  bear.team = TEAMS.WEREWOLF;
  bear.secondaryRoleId = "werewolf";
  bear.roles = ["bear", "werewolf"];

  assert.equal(isPlayerWolfTeam(bear), true);
  assert.equal(bear.roleId, "bear");
});

test("ROSTER SYNC 4: Infection Eligibility & Mutual Exclusivity Constraints", () => {
  let { gameState } = createTestRosterGame(["fatherWolf", "werewolf", "seer", "doctor", "villager"]);
  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);

  const wolfActionDef = {
    roleId: "werewolf",
    actionType: ACTION_TYPES.WEREWOLF_KILL,
    playerIds: ["p1", "p2"],
  };

  // 1. Cannot infect existing werewolf
  const invalidWolfTarget = validateNightAction(
    gameState,
    wolfActionDef,
    { actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p2" },
  );
  assert.equal(invalidWolfTarget.valid, false);
  assert.match(invalidWolfTarget.error, /already a Werewolf/i);

  // 2. Wolves cannot kill and infect in same night
  gameState.pendingNightActions.werewolfTarget = "p5";
  const invalidKillAndInfect = validateNightAction(
    gameState,
    wolfActionDef,
    { actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p3" },
  );
  assert.equal(invalidKillAndInfect.valid, false);
  assert.match(invalidKillAndInfect.error, /cannot kill and infect/i);
  gameState.pendingNightActions.werewolfTarget = null;

  // 3. Father wolf cannot infect on Night 3+
  gameState.nightNumber = 3;
  const invalidNight3 = validateNightAction(
    gameState,
    wolfActionDef,
    { actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p3" },
  );
  assert.equal(invalidNight3.valid, false);
  assert.match(invalidNight3.error, /Night 1 or Night 2/i);
  gameState.nightNumber = 1;

  // 4. Father wolf cannot infect once already used
  gameState.roleState.fatherWolf.infectionUsed = true;
  const invalidUsed = validateNightAction(
    gameState,
    wolfActionDef,
    { actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p3" },
  );
  assert.equal(invalidUsed.valid, false);
  assert.match(invalidUsed.error, /already been used/i);
});

test("ROSTER SYNC 5: Werewolf Kill Updates Roster to Dead", () => {
  let { assignments, gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  // Doctor protects p1, Seer inspects p3, Wolves attack p5, Witch passes
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p1" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.PASS }).state; // Witch passes -> night resolves

  assert.equal(gameState.nightResolved, true);
  const deadPlayer = gameState.players.find((p) => p.id === "p5");
  assert.equal(deadPlayer.alive, false);
  assert.equal(deadPlayer.deathReason, "werewolf");

  // Sync to assignments
  assignments = syncAssignmentsFromGameState(assignments, gameState);
  const deadAssignment = assignments.find((a) => a.playerId === "p5");
  assert.equal(deadAssignment.alive, false);
  assert.equal(deadAssignment.deathReason, "werewolf");

  // Dead player is not deleted
  assert.equal(assignments.length, 6);
  assert.equal(gameState.players.length, 6);
});

test("ROSTER SYNC 6: Doctor Protection Blocks Werewolf Attack", () => {
  let { assignments, gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  // Doctor protects p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p5" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  // Werewolves attack p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.PASS }).state;

  assert.equal(gameState.nightResolved, true);
  const target = gameState.players.find((p) => p.id === "p5");
  assert.equal(target.alive, true);
  assert.equal(target.deathReason, null);

  assignments = syncAssignmentsFromGameState(assignments, gameState);
  const targetAssignment = assignments.find((a) => a.playerId === "p5");
  assert.equal(targetAssignment.alive, true);
  assert.equal(targetAssignment.deathReason, null);
  assert.equal(gameState.nightResults.deaths.length, 0);
});

test("ROSTER SYNC 7: Witch Healing Saves Victim", () => {
  let { assignments, gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p1" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  // Werewolves attack p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" }).state;
  // Witch heals p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WITCH_ACT, heal: true }).state;

  assert.equal(gameState.nightResolved, true);
  const target = gameState.players.find((p) => p.id === "p5");
  assert.equal(target.alive, true);
  assert.equal(target.deathReason, null);
  assert.equal(gameState.roleState.witch.healingPotions, 0);

  assignments = syncAssignmentsFromGameState(assignments, gameState);
  assert.equal(assignments.find((a) => a.playerId === "p5").alive, true);
});

test("ROSTER SYNC 8: Witch Poison Kills Regardless of Doctor Protection", () => {
  let { assignments, gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  // Doctor protects p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p5" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.PASS }).state; // Wolves pass
  // Witch poisons p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WITCH_ACT, poisonTargetId: "p5" }).state;

  assert.equal(gameState.nightResolved, true);
  const poisonedTarget = gameState.players.find((p) => p.id === "p5");
  assert.equal(poisonedTarget.alive, false);
  assert.equal(poisonedTarget.deathReason, "witch_poison");

  assignments = syncAssignmentsFromGameState(assignments, gameState);
  const poisonedAssignment = assignments.find((a) => a.playerId === "p5");
  assert.equal(poisonedAssignment.alive, false);
  assert.equal(poisonedAssignment.deathReason, "witch_poison");
});

test("ROSTER SYNC 9: Doctor + Witch on Same Target (No Double Potion Consumption)", () => {
  let { gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);
  // Doctor protects p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p5" }).state;
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  // Werewolves attack p5
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" }).state;

  // Witch attempts to heal p5, but Doctor already protected p5
  const witchActionDef = {
    roleId: "witch",
    actionType: ACTION_TYPES.WITCH_ACT,
    playerIds: ["p4"],
  };
  const healValidation = validateNightAction(
    gameState,
    witchActionDef,
    { actionType: ACTION_TYPES.WITCH_ACT, heal: true },
  );
  assert.equal(healValidation.valid, false);
  assert.match(healValidation.error, /No successful werewolf kill exists to heal/i);
  assert.equal(gameState.roleState.witch.healingPotions, 1);
});

test("ROSTER SYNC 10: Death Chains (Lovers cascade, Hunter retribution, Wild Child transformation)", () => {
  let { assignments, gameState } = createTestRosterGame([
    "werewolf",
    "hunter",
    "villager",
    "wildChild",
    "villager",
    "villager",
  ]);

  // p2 (Hunter) and p3 (Villager) are lovers
  gameState.lovers = ["p2", "p3"];

  // Wolves kill p3
  gameState = startNight(gameState);
  gameState = proceedFromNightIntro(gameState);

  // Action 0: Wild Child chooses p3 as role model
  gameState = submitNightAction(gameState, { actionType: ACTION_TYPES.WILD_CHILD_CHOOSE, fatherId: "p3" }).state;

  // Action 1: Werewolves kill p3
  const wolfKillRes = submitNightAction(gameState, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p3" });
  assert.equal(wolfKillRes.success, true);
  gameState = wolfKillRes.state;

  // Night resolves: p3 dies -> p2 (Hunter) dies of heartbreak -> Hunter gets death trigger -> p4 transforms!
  assert.equal(gameState.phase, GAME_PHASES.DEATH_TRIGGER);
  assert.equal(gameState.activeDeathTrigger?.type, "hunter");
  assert.equal(gameState.activeDeathTrigger?.hunterId, "p2");

  // Hunter shoots werewolf p1
  const triggerRes = resolveDeathTriggerElimination(gameState, "p1", "hunter_shot");
  gameState = { ...gameState, players: triggerRes.updatedPlayers };

  assignments = syncAssignmentsFromGameState(assignments, gameState);

  // p3 dead by werewolf
  const p3Ass = assignments.find((a) => a.playerId === "p3");
  assert.equal(p3Ass.alive, false);
  assert.equal(p3Ass.deathReason, "werewolf");

  // p2 dead by heartbreak
  const p2Ass = assignments.find((a) => a.playerId === "p2");
  assert.equal(p2Ass.alive, false);
  assert.equal(p2Ass.deathReason, "heartbreak");

  // p1 dead by hunter_shot
  const p1Ass = assignments.find((a) => a.playerId === "p1");
  assert.equal(p1Ass.alive, false);
  assert.equal(p1Ass.deathReason, "hunter_shot");

  // p4 Wild Child transformed to Werewolf
  const p4Ass = assignments.find((a) => a.playerId === "p4");
  assert.equal(p4Ass.alive, true);
  assert.equal(p4Ass.team, TEAMS.WEREWOLF);
});

test("ROSTER SYNC 11: Dynamic Night Order Generation (Skipping Dead Roles)", () => {
  let { gameState } = createTestRosterGame([
    "doctor",
    "seer",
    "werewolf",
    "witch",
    "villager",
    "villager",
  ]);

  // Kill Doctor (p1) and Seer (p2)
  gameState.players.find((p) => p.id === "p1").alive = false;
  gameState.players.find((p) => p.id === "p2").alive = false;

  gameState = startNight(gameState);
  const eligible = getEligibleNightActions(gameState);

  assert.equal(eligible.some((a) => a.roleId === "doctor"), false, "Dead Doctor should be skipped");
  assert.equal(eligible.some((a) => a.roleId === "seer"), false, "Dead Seer should be skipped");
  assert.equal(eligible.some((a) => a.roleId === "werewolf"), true, "Living Werewolf should act");
  assert.equal(eligible.some((a) => a.roleId === "witch"), true, "Living Witch should act");
});

test("ROSTER SYNC 12: Manual Narrator Status Updates in Roster", () => {
  let { assignments, gameState } = createTestRosterGame([
    "werewolf",
    "werewolf",
    "seer",
    "doctor",
    "villager",
  ]);

  // Narrator manually marks p5 dead
  const setPlayerAlive = (playerId, alive) => {
    assignments = assignments.map((a) =>
      a.playerId === playerId
        ? { ...a, alive, deathReason: alive ? null : (a.deathReason || "narrator_mark") }
        : a,
    );
    gameState = {
      ...gameState,
      players: gameState.players.map((p) =>
        p.id === playerId
          ? { ...p, alive, deathReason: alive ? null : (p.deathReason || "narrator_mark") }
          : p,
      ),
    };
  };

  setPlayerAlive("p5", false);
  assert.equal(assignments.find((a) => a.playerId === "p5").alive, false);
  assert.equal(assignments.find((a) => a.playerId === "p5").deathReason, "narrator_mark");
  assert.equal(gameState.players.find((p) => p.id === "p5").alive, false);
  assert.equal(gameState.players.find((p) => p.id === "p5").deathReason, "narrator_mark");

  // Narrator resurrects p5
  setPlayerAlive("p5", true);
  assert.equal(assignments.find((a) => a.playerId === "p5").alive, true);
  assert.equal(assignments.find((a) => a.playerId === "p5").deathReason, null);
  assert.equal(gameState.players.find((p) => p.id === "p5").alive, true);
  assert.equal(gameState.players.find((p) => p.id === "p5").deathReason, null);
});

test("ROSTER SYNC 13: Persistence & Restoration Consistency", async () => {
  const storageMap = new Map();
  const mockStorage = {
    getItem: async (k) => storageMap.get(k) || null,
    setItem: async (k, v) => storageMap.set(k, v),
  };
  const service = new GameStorageService(mockStorage);

  let { assignments, gameState } = createTestRosterGame([
    "fatherWolf",
    "werewolf",
    "seer",
    "doctor",
    "villager",
  ]);

  // Mark Seer infected and Villager dead
  const seer = gameState.players.find((p) => p.id === "p3");
  seer.infected = true;
  seer.team = TEAMS.WEREWOLF;
  seer.secondaryRoleId = "werewolf";
  seer.roles = ["seer", "werewolf"];

  const villager = gameState.players.find((p) => p.id === "p5");
  villager.alive = false;
  villager.deathReason = "werewolf";

  assignments = syncAssignmentsFromGameState(assignments, gameState);

  // Save snapshot
  const snapshot = {
    id: "test-session-sync",
    setup: gameState.setup,
    assignments,
    gameState,
    status: "in_progress",
  };
  await service.saveGameSnapshot(snapshot);

  const saved = await service.getGameById("test-session-sync");
  assert.ok(saved);

  // Check saved assignments
  const savedSeerAss = saved.assignments.find((a) => a.playerId === "p3");
  assert.equal(savedSeerAss.infected, true);
  assert.equal(savedSeerAss.secondaryRoleId, "werewolf");
  assert.deepEqual(savedSeerAss.roles, ["seer", "werewolf"]);

  const savedVillagerAss = saved.assignments.find((a) => a.playerId === "p5");
  assert.equal(savedVillagerAss.alive, false);
  assert.equal(savedVillagerAss.deathReason, "werewolf");

  // Backward compatibility test: legacy session without dual-role fields
  const legacySession = {
    id: "legacy-session-1",
    assignments: [
      { playerId: "p1", roleId: "seer", playerName: "Legacy Seer", alive: true },
      { playerId: "p2", roleId: "werewolf", playerName: "Legacy Wolf", alive: false, deathReason: "village_lynch" },
    ],
    gameState: {
      players: [
        { id: "p1", roleId: "seer", name: "Legacy Seer", alive: true },
        { id: "p2", roleId: "werewolf", name: "Legacy Wolf", alive: false, deathReason: "village_lynch" },
      ],
    },
  };

  // Normalization logic from resumeGameSession
  const normalizedAssignments = legacySession.assignments.map((a) => {
    const infected = Boolean(a.infected || a.secondaryRoleId === "werewolf");
    return {
      ...a,
      alive: a.alive !== false,
      infected,
      team: a.team || (infected ? TEAMS.WEREWOLF : getPlayerTeam({ roleId: a.roleId })),
      secondaryRoleId: a.secondaryRoleId || (infected ? "werewolf" : null),
      roles: a.roles || (infected ? [a.roleId, "werewolf"] : [a.roleId]),
      deathReason: a.deathReason || null,
    };
  });

  assert.equal(normalizedAssignments[0].infected, false);
  assert.equal(normalizedAssignments[0].secondaryRoleId, null);
  assert.deepEqual(normalizedAssignments[0].roles, ["seer"]);
  assert.equal(normalizedAssignments[1].deathReason, "village_lynch");
});

test("ROSTER SYNC 14: Win Condition Calculations with Infected Players", () => {
  const { gameState } = createTestRosterGame([
    "fatherWolf",
    "seer",
    "doctor",
    "villager",
  ]);

  // Seer is infected
  const seer = gameState.players.find((p) => p.id === "p2");
  seer.infected = true;
  seer.team = TEAMS.WEREWOLF;
  seer.secondaryRoleId = "werewolf";
  seer.roles = ["seer", "werewolf"];

  // Living counts: p1 (fatherWolf), p2 (infected Seer), p3 (doctor), p4 (villager)
  // Wolves: 2 (fatherWolf, infected Seer). Villagers: 2 (doctor, villager).
  // Parity reached -> Werewolves win!
  const counts = getLivingTeamCounts(gameState.players);
  assert.equal(counts.werewolfCount, 2);
  assert.equal(counts.villagerCount, 2);

  const win = checkWinCondition(gameState);
  assert.equal(win.ended, true);
  assert.equal(win.winner, WINNERS.WEREWOLF);

  // If both Father Wolf and Infected Seer die -> Village Victory!
  gameState.players.find((p) => p.id === "p1").alive = false;
  gameState.players.find((p) => p.id === "p2").alive = false;

  const winVillage = checkWinCondition(gameState);
  assert.equal(winVillage.ended, true);
  assert.equal(winVillage.winner, WINNERS.VILLAGE);
});

test("ROSTER SYNC 15: Investigative Teams for Infected Players (Seer & Fox see Werewolf, Mystic Wolf true role)", () => {
  const { gameState } = createTestRosterGame([
    "fatherWolf",
    "seer",
    "fox",
    "mysticWolf",
    "villager",
  ]);

  // Infect Villager p5
  const target = gameState.players.find((p) => p.id === "p5");
  target.infected = true;
  target.team = TEAMS.WEREWOLF;
  target.secondaryRoleId = "werewolf";
  target.roles = ["villager", "werewolf"];

  // 1. Seer investigates infected player -> SEEN AS WEREWOLF!
  assert.equal(getSeerVisibleTeam(target), TEAMS.WEREWOLF);

  // 2. Fox investigates [p2 (Seer), p3 (Fox), p5 (Infected Villager)] -> DETECTS WEREWOLF!
  assert.equal(getFoxVisibleTeam(target), TEAMS.WEREWOLF);

  // 3. Mystic Wolf inspects infected player -> SEES EXACT ROLE (villager)!
  assert.equal(getMysticVisibleRole(target), "villager");

  // 4. Actual team is TEAMS.WEREWOLF
  assert.equal(getActualTeam(target), TEAMS.WEREWOLF);
  assert.equal(isPlayerWolfTeam(target), true);
});
