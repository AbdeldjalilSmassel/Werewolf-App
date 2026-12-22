import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ACTION_TYPES,
  GAME_MODES,
  GAME_PHASES,
  TEAMS,
  WINNERS,
} from "../src/game/engine/constants.js";
import {
  WOLF_WIN_CONDITIONS,
  DEFAULT_WOLF_WIN_CONDITION,
  WOLF_WIN_CONDITION_OPTIONS,
  normalizeWolfWinCondition,
} from "../src/game/engine/winConditionConfig.js";
import {
  checkWinCondition,
  checkInitialComposition,
  checkParityWin,
  checkTotalEliminationWin,
  checkInitialCountWin,
  computeInitialWolfCount,
  getLivingTeamCounts,
} from "../src/game/engine/WinCondition.js";
import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  proceedToDiscussion,
  proceedToVoting,
  submitVote,
  resolveVoting,
  proceedToNextNight,
} from "../src/game/engine/GameEngine.js";
import {
  DEFAULT_GAME_SETTINGS,
  normalizeGameSettings,
  validateGameSettings,
  isSettingsDefault,
  isSettingVisible,
} from "../src/game/settings.js";
import { validateSetup } from "../src/game/validation.js";
import { GameStorageService } from "../src/services/GameStorageService.js";
import en from "../src/i18n/en.js";
import ar from "../src/i18n/ar.js";
import fr from "../src/i18n/fr.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function makePlayers(wolfCount, villagerCount, extras = {}) {
  const players = [];
  for (let i = 1; i <= wolfCount; i += 1) {
    players.push({
      id: `w${i}`,
      name: `Wolf ${i}`,
      roleId: i === 1 && extras.alphaWolf ? "fatherWolf" : "werewolf",
      team: TEAMS.WEREWOLF,
      alive: true,
    });
  }
  for (let i = 1; i <= villagerCount; i += 1) {
    players.push({
      id: `v${i}`,
      name: `Villager ${i}`,
      roleId: "villager",
      team: TEAMS.VILLAGE,
      alive: true,
    });
  }
  return players;
}

function makeEngineAssignments(roles) {
  return roles.map((roleId, idx) => ({
    playerId: `p${idx + 1}`,
    playerName: `Player ${idx + 1}`,
    roleId,
    alive: true,
  }));
}

function createMemoryStorage() {
  const store = new Map();
  return {
    async getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async setItem(key, value) {
      store.set(key, String(value));
    },
    async removeItem(key) {
      store.delete(key);
    },
  };
}

// =============================================================================
// OPTION 1 (DEFAULT): PARITY
// =============================================================================

test("WOLF WIN OPTION 1 (Parity): matches all count scenarios and 0W priority", () => {
  const stateWith = (w, v) => ({
    settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
    players: makePlayers(w, v),
  });

  // 3 W vs 3 V: Wolves win
  assert.equal(checkWinCondition(stateWith(3, 3)).winner, WINNERS.WEREWOLF);
  // 4 W vs 3 V: Wolves win
  assert.equal(checkWinCondition(stateWith(4, 3)).winner, WINNERS.WEREWOLF);
  // 2 W vs 3 V: continues
  assert.equal(checkWinCondition(stateWith(2, 3)).ended, false);
  // 1 W vs 2 V: Wolves win
  assert.equal(checkWinCondition(stateWith(1, 2)).winner, WINNERS.WEREWOLF);
  // 1 W vs 3 V: continues
  assert.equal(checkWinCondition(stateWith(1, 3)).ended, false);
  // 2 W vs 4 V: continues
  assert.equal(checkWinCondition(stateWith(2, 4)).ended, false);
  // 0 W: Village wins (priority)
  assert.equal(checkWinCondition(stateWith(0, 2)).winner, WINNERS.VILLAGE);
  assert.equal(checkWinCondition(stateWith(0, 3)).winner, WINNERS.VILLAGE);
  // Pure helper direct checks
  assert.equal(checkParityWin({ werewolfCount: 1, villagerCount: 2 }), true);
  assert.equal(checkParityWin({ werewolfCount: 0, villagerCount: 2 }), false);
});

// =============================================================================
// OPTION 2: TOTAL ELIMINATION
// =============================================================================

test("WOLF WIN OPTION 2 (Total elimination): only wins at 0 Villagers with >=1 Wolf alive", () => {
  const stateWith = (w, v) => ({
    settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION },
    players: makePlayers(w, v),
  });

  // 3 W vs 3 V: continues
  assert.equal(checkWinCondition(stateWith(3, 3)).ended, false);
  // 5 W vs 1 V: continues
  assert.equal(checkWinCondition(stateWith(5, 1)).ended, false);
  // 2 W vs 0 V: Wolves win
  assert.equal(checkWinCondition(stateWith(2, 0)).winner, WINNERS.WEREWOLF);
  // 0 W vs 1 V: Village wins
  assert.equal(checkWinCondition(stateWith(0, 1)).winner, WINNERS.VILLAGE);
  assert.equal(checkTotalEliminationWin({ werewolfCount: 0, villagerCount: 0 }), false);
});

// =============================================================================
// OPTION 3: INITIAL COUNT
// =============================================================================

test("WOLF WIN OPTION 3 (Initial count): uses starting wolf count (Alpha=1) and requires >=1 living Wolf", () => {
  // Start 3 Wolves -> initialWolfCount = 3
  const base3 = (w, v) => ({
    settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    initialWolfCount: 3,
    players: makePlayers(w, v),
  });

  // 1 W vs 3 V: Wolves win (3 <= 3 && 1 > 0)
  assert.equal(checkWinCondition(base3(1, 3)).winner, WINNERS.WEREWOLF);
  // 1 W vs 4 V: continues (4 > 3)
  assert.equal(checkWinCondition(base3(1, 4)).ended, false);
  // 2 W vs 3 V: Wolves win (3 <= 3 && 2 > 0)
  assert.equal(checkWinCondition(base3(2, 3)).winner, WINNERS.WEREWOLF);
  // 0 W vs 2 V: Village wins even though 2 <= 3! Never a Wolf win with 0 Wolves alive
  assert.equal(checkWinCondition(base3(0, 2)).winner, WINNERS.VILLAGE);
  assert.equal(checkInitialCountWin({ werewolfCount: 0, villagerCount: 2, initialWolfCount: 3 }), false);

  // Start 1 Alpha Wolf + 1 Werewolf -> initialWolfCount MUST be 2 (no +1 bonus!)
  const alphaGame = createInitialGameState({
    assignments: makeEngineAssignments([
      "fatherWolf",
      "werewolf",
      "villager",
      "villager",
      "villager",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    },
  });
  assert.equal(alphaGame.initialWolfCount, 2);

  // 1 W vs 2 V with initialWolfCount=2 -> Wolves win
  assert.equal(
    checkWinCondition({
      ...alphaGame,
      players: makePlayers(1, 2, { alphaWolf: true }),
    }).winner,
    WINNERS.WEREWOLF,
  );
  // 1 W vs 3 V with initialWolfCount=2 -> continues
  assert.equal(
    checkWinCondition({
      ...alphaGame,
      players: makePlayers(1, 3, { alphaWolf: true }),
    }).ended,
    false,
  );
});

test("WOLF WIN OPTION 3: infection and Wild Child transformation do NOT increase initialWolfCount", () => {
  // 1. Infection: Start 2 Wolves (fatherWolf + werewolf) + 6 Villagers -> initialWolfCount = 2
  let infectState = createInitialGameState({
    assignments: makeEngineAssignments([
      "fatherWolf",
      "werewolf",
      "villager",
      "villager",
      "villager",
      "villager",
      "villager",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    },
  });
  assert.equal(infectState.initialWolfCount, 2);

  infectState = startNight(infectState);
  infectState = proceedFromNightIntro(infectState);
  // Father Wolf infects p3 -> now 3 Wolves vs 5 Villagers; initialWolfCount stays 2
  infectState = submitNightAction(infectState, {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: "p3",
  }).state;
  assert.equal(infectState.initialWolfCount, 2);
  assert.equal(infectState.ended || infectState.gameOver, false);

  // Simulate 3 living Wolves vs 3 living Villagers -> 3 > initialWolfCount(2) -> continues!
  const threeVsThreeAfterInfection = {
    ...infectState,
    players: infectState.players.map((p) =>
      p.id === "p7" || p.id === "p8" ? { ...p, alive: false } : p,
    ),
  };
  const counts3v3 = getLivingTeamCounts(threeVsThreeAfterInfection.players, threeVsThreeAfterInfection);
  assert.equal(counts3v3.werewolfCount, 3);
  assert.equal(counts3v3.villagerCount, 3);
  assert.equal(checkWinCondition(threeVsThreeAfterInfection).ended, false);

  // Drop 1 more Villager -> 3 living Wolves vs 2 living Villagers (<= initialWolfCount 2) -> Wolves win!
  const threeVsTwoAfterInfection = {
    ...threeVsThreeAfterInfection,
    players: threeVsThreeAfterInfection.players.map((p) =>
      p.id === "p6" ? { ...p, alive: false } : p,
    ),
  };
  assert.equal(checkWinCondition(threeVsTwoAfterInfection).winner, WINNERS.WEREWOLF);

  // 2. Wild Child transformation: Start 2 Wolves + 1 Wild Child + 5 Villagers -> initialWolfCount = 2
  let wcState = createInitialGameState({
    assignments: makeEngineAssignments([
      "werewolf",
      "werewolf",
      "wildChild",
      "villager",
      "villager",
      "villager",
      "villager",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    },
  });
  assert.equal(wcState.initialWolfCount, 2);
  wcState = startNight(wcState);
  wcState = proceedFromNightIntro(wcState);
  // Night 1: Wild Child chooses p4, Wolves kill p4 -> Wild Child transforms into Wolf!
  wcState = submitNightAction(wcState, { fatherId: "p4" }).state;
  wcState = submitNightAction(wcState, { targetId: "p4" }).state;
  assert.equal(wcState.initialWolfCount, 2);
  assert.equal(wcState.players.find((p) => p.id === "p3").transformed, true);

  // Simulate 3 living Wolves (p1, p2, transformed p3) vs 3 living Villagers -> continues (3 > 2)
  const wc3v3 = {
    ...wcState,
    players: wcState.players.map((p) =>
      p.id === "p5" ? { ...p, alive: false } : p,
    ),
  };
  assert.equal(getLivingTeamCounts(wc3v3.players, wc3v3).werewolfCount, 3);
  assert.equal(getLivingTeamCounts(wc3v3.players, wc3v3).villagerCount, 3);
  assert.equal(checkWinCondition(wc3v3).ended, false);

  // Simulate 3 living Wolves vs 2 living Villagers -> Wolves win (2 <= 2)
  const wc3v2 = {
    ...wc3v3,
    players: wc3v3.players.map((p) =>
      p.id === "p6" ? { ...p, alive: false } : p,
    ),
  };
  assert.equal(checkWinCondition(wc3v2).winner, WINNERS.WEREWOLF);
});

// =============================================================================
// TEAM COUNTING, DEFAULTS, MIGRATION, VALIDATION, AND END-TO-END SIMULATIONS
// =============================================================================

test("WOLF WIN GENERAL: infected/transformed count as Wolves; Neutrals count as Villagers", () => {
  const players = [
    { id: "p1", roleId: "werewolf", team: TEAMS.WEREWOLF, alive: true },
    { id: "p2", roleId: "cupid", team: TEAMS.WEREWOLF, infected: true, alive: true },
    { id: "p3", roleId: "wildChild", team: TEAMS.WEREWOLF, transformed: true, alive: true },
    { id: "p4", roleId: "villager", team: TEAMS.VILLAGE, alive: true },
    { id: "p5", roleId: "villager", team: "neutral", alive: true },
    { id: "p6", roleId: "villager", team: "neutral", alive: true },
  ];

  const counts = getLivingTeamCounts(players);
  assert.equal(counts.werewolfCount, 3);
  assert.equal(counts.villagerCount, 3); // 1 villager + 2 neutrals
  assert.equal(computeInitialWolfCount(players), 1); // Only base werewolf counted at game start

  // Under Option 1 (Parity): 3 Wolves vs 3 Non-Wolves (1 Village + 2 Neutrals) -> Wolves win!
  assert.equal(
    checkWinCondition({
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
      players,
    }).winner,
    WINNERS.WEREWOLF,
  );

  // Adding 1 more Neutral (3 Wolves vs 4 Non-Wolves) -> continues
  players.push({ id: "p7", roleId: "villager", team: "neutral", alive: true });
  assert.equal(
    checkWinCondition({
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
      players,
    }).ended,
    false,
  );
});

test("WOLF WIN DEFAULTS & LEGACY MIGRATION: defaults to Option 1, resets to Option 1, and restores old saves safely", async () => {
  assert.equal(DEFAULT_WOLF_WIN_CONDITION, WOLF_WIN_CONDITIONS.PARITY);
  assert.equal(DEFAULT_GAME_SETTINGS.wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY);
  assert.equal(normalizeGameSettings({}).wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY);
  assert.equal(isSettingsDefault(DEFAULT_GAME_SETTINGS, {}), true);
  assert.equal(validateGameSettings({}, { werewolf: 2, villager: 6 }).valid, true);
  assert.equal(isSettingVisible("wolfWinCondition", { werewolf: 2 }), true);

  // New engine game defaults to Option 1 (parity)
  const freshEngine = createInitialGameState({
    assignments: makeEngineAssignments(["werewolf", "villager", "villager", "villager"]),
    setup: { gameMode: GAME_MODES.NARRATOR },
  });
  assert.equal(freshEngine.settings.wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY);
  assert.equal(freshEngine.initialWolfCount, 1);

  // Legacy saved game WITHOUT settings.wolfWinCondition and WITHOUT initialWolfCount (and after an infection!)
  const storage = new GameStorageService(createMemoryStorage());
  await storage.saveGameSnapshot({
    id: "legacy-win-cond-test",
    status: "in_progress",
    setup: {
      playerCount: 5,
      roleQuantities: { fatherWolf: 1, seer: 1 },
      settings: { witchVictimInfo: "full" },
    },
    gameState: {
      phase: GAME_PHASES.DAYBREAK,
      nightNumber: 1,
      players: [
        { id: "p1", name: "Alpha", roleId: "fatherWolf", alive: true, team: TEAMS.WEREWOLF },
        { id: "p2", name: "Vera", roleId: "villager", alive: true, infected: true, team: TEAMS.WEREWOLF },
        { id: "p3", name: "Seer", roleId: "seer", alive: true, team: TEAMS.VILLAGE },
        { id: "p4", name: "Bob", roleId: "villager", alive: true, team: TEAMS.VILLAGE },
        { id: "p5", name: "Dan", roleId: "villager", alive: true, team: TEAMS.VILLAGE },
      ],
    },
  });

  const restored = await storage.getGameById("legacy-win-cond-test");
  assert.equal(restored.gameState.settings.wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY);
  // Computed initialWolfCount counts fatherWolf (1), excludes post-start infected villager -> 1!
  assert.equal(restored.gameState.initialWolfCount, 1);

  // Also test legacy option_2 upgrade preserves saved Total Elimination choice
  assert.equal(
    normalizeWolfWinCondition({ werewolfWinCondition: "option_2" }),
    WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION,
  );
  assert.equal(
    normalizeWolfWinCondition({ werewolfWinCondition: "option_1" }),
    WOLF_WIN_CONDITIONS.PARITY,
  );
});

test("WOLF WIN SETUP VALIDATION: blocks instant-win compositions per option and allows valid ones", () => {
  // Option 1 (Parity)
  assert.equal(
    checkInitialComposition({ werewolfCount: 3, villagerCount: 3, wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 2, wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 3, wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY }).valid,
    true,
  );

  // Option 2 (Total elimination): only blocked when 0 Villagers (or 0 Werewolves)
  assert.equal(
    checkInitialComposition({ werewolfCount: 3, villagerCount: 0, wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 3, villagerCount: 3, wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION }).valid,
    true,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 5, villagerCount: 1, wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION }).valid,
    true,
  );

  // Option 3 (Initial count): blocked when Villagers <= Wolves
  assert.equal(
    checkInitialComposition({ werewolfCount: 3, villagerCount: 3, wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 1, wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT }).valid,
    false,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 3, villagerCount: 4, wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT }).valid,
    true,
  );
  assert.equal(
    checkInitialComposition({ werewolfCount: 1, villagerCount: 2, wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT }).valid,
    true,
  );

  // validateSetup integration respects selected option
  assert.equal(
    validateSetup({
      playerCount: 6,
      roleQuantities: { werewolf: 3 },
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
    }).valid,
    false,
  );
  assert.equal(
    validateSetup({
      playerCount: 6,
      roleQuantities: { werewolf: 3 },
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION },
    }).valid,
    true,
  );
  assert.equal(
    validateSetup({
      playerCount: 6,
      roleQuantities: { werewolf: 3 },
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    }).valid,
    false,
  );
});

test("WOLF WIN SIMULATIONS: full engine playthroughs reach Village & Wolf wins under Options 1, 2, and 3", () => {
  // Simulation A (Option 2 - Total elimination): 1 Wolf + 3 Villagers survives 1W vs 2V and 1W vs 1V, wins only at 0V!
  let sim2 = createInitialGameState({
    assignments: makeEngineAssignments(["werewolf", "villager", "villager", "villager"]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION },
    },
  });
  sim2 = startNight(sim2);
  sim2 = proceedFromNightIntro(sim2);
  sim2 = submitNightAction(sim2, { targetId: "p2" }).state; // 1W vs 2V
  assert.equal(sim2.phase, GAME_PHASES.DAYBREAK);

  sim2 = proceedToDiscussion(sim2);
  sim2 = proceedToVoting(sim2);
  sim2 = submitVote(sim2, { voterId: "p1", targetId: "p3" }).state; // eliminates p3 -> 1W vs 1V!
  sim2 = resolveVoting(sim2);
  assert.equal(sim2.phase, GAME_PHASES.VOTE_RESOLUTION); // Still NOT over under Option 2!

  sim2 = proceedToNextNight(sim2);
  sim2 = proceedFromNightIntro(sim2);
  sim2 = submitNightAction(sim2, { targetId: "p4" }).state; // last villager p4 dies -> 1W vs 0V -> Wolf win!
  assert.equal(sim2.phase, GAME_PHASES.GAME_OVER);
  assert.equal(sim2.winner, WINNERS.WEREWOLF);

  // Simulation B (Option 3 - Initial count): Start 2 Wolves (alpha + wolf) + 4 Villagers -> Night 1 kills 1 (2W vs 3V -> continues), Day 1 votes 1 Villager (2W vs 2V <= initialWolfCount 2 -> Wolves win!)
  let sim3 = createInitialGameState({
    assignments: makeEngineAssignments([
      "fatherWolf",
      "werewolf",
      "villager",
      "villager",
      "villager",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT },
    },
  });
  assert.equal(sim3.initialWolfCount, 2);
  sim3 = startNight(sim3);
  sim3 = proceedFromNightIntro(sim3);
  sim3 = submitNightAction(sim3, { targetId: "p3" }).state; // 2W vs 3V
  assert.equal(sim3.phase, GAME_PHASES.DAYBREAK);

  sim3 = proceedToDiscussion(sim3);
  sim3 = proceedToVoting(sim3);
  sim3 = submitVote(sim3, { voterId: "p1", targetId: "p4" }).state;
  sim3 = submitVote(sim3, { voterId: "p2", targetId: "p4" }).state;
  sim3 = resolveVoting(sim3); // 2W vs 2V <= 2 -> Wolves win!
  assert.equal(sim3.phase, GAME_PHASES.GAME_OVER);
  assert.equal(sim3.winner, WINNERS.WEREWOLF);

  // Simulation C (Option 1 - Parity): 1W + 3V -> Night 1 kills 1 -> 1W vs 2V -> immediate Werewolf Victory!
  let sim1 = createInitialGameState({
    assignments: makeEngineAssignments(["werewolf", "villager", "villager", "villager"]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
    },
  });
  sim1 = startNight(sim1);
  sim1 = proceedFromNightIntro(sim1);
  sim1 = submitNightAction(sim1, { targetId: "p2" }).state; // leaves 1W vs 2V
  assert.equal(sim1.phase, GAME_PHASES.GAME_OVER);
  assert.equal(sim1.winner, WINNERS.WEREWOLF);
});

test("WOLF WIN I18N & SCREEN 3 WIRING: all keys exist in EN/AR/FR and Screen 3 removes required block", () => {
  const keys = [
    "setting_werewolfWinCondition",
    "setting_werewolfWinCondition_desc",
    "defaultBadge",
    "errorWolvesAlreadyWin",
    "errorWolvesAlreadyWinSimple",
    ...WOLF_WIN_CONDITION_OPTIONS.flatMap((opt) => [
      opt.titleKey,
      opt.descKey,
      opt.exampleKey,
    ]),
  ];

  for (const key of keys) {
    assert.ok(en[key] && en[key].trim().length > 0, `Missing EN key: ${key}`);
    assert.ok(ar[key] && ar[key].trim().length > 0, `Missing AR key: ${key}`);
    assert.ok(fr[key] && fr[key].trim().length > 0, `Missing FR key: ${key}`);
  }

  const screen3Src = fs.readFileSync(
    path.join(ROOT, "src/screens/GameSetupSettingsScreen.js"),
    "utf8",
  );
  assert.equal(screen3Src.includes("WOLF_WIN_CONDITION_OPTIONS"), true);
  assert.equal(screen3Src.includes("checkInitialComposition"), true);
  assert.equal(screen3Src.includes("errorWinConditionRequired"), false);
  assert.equal(screen3Src.includes("WIN_CONDITION_REQUIRED"), false);
});
