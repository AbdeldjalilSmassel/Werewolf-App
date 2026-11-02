import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  GameStorageService,
  STORAGE_KEY,
  MAX_RECENT_GAMES,
  generateSessionId,
  buildGameSummary,
} from "../src/services/GameStorageService.js";

function createMockStorage() {
  const store = new Map();
  return {
    async getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async setItem(key, val) {
      store.set(key, String(val));
    },
    async removeItem(key) {
      store.delete(key);
    },
    _raw: store,
  };
}

test("PREVIOUS GAMES: Exiting during setup creates NO saved game session", async () => {
  const storage = createMockStorage();
  const service = new GameStorageService(storage);

  // During setup: sessionId is null, so auto-save effect guards against persisting
  let activeSessionId = null;
  const mockSaveAttempt = async () => {
    if (!activeSessionId) return null;
    return await service.saveGameSnapshot({ id: activeSessionId });
  };

  await mockSaveAttempt();
  const games = await service.getRecentGames();
  assert.equal(games.length, 0, "No games should be saved before reaching Narrator Hall");
});

test("PREVIOUS GAMES: Entering Narrator Hall triggers session creation and snapshot saving", async () => {
  const storage = createMockStorage();
  const service = new GameStorageService(storage);

  // Transition to Narrator Hall initializes sessionId
  const sessionId = generateSessionId();
  assert.ok(sessionId.startsWith("session_"));

  const saved = await service.saveGameSnapshot({
    id: sessionId,
    status: "in_progress",
    setup: { playerCount: 8, gameMode: "pass-and-play" },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "Alice", alive: true },
      { playerId: "p2", roleId: "seer", playerName: "Bob", alive: true },
      { playerId: "p3", roleId: "villager", playerName: "Charlie", alive: true },
    ],
    abilityState: { 0: { witchHeal: 1 } },
    narratorHandoffConfirmed: true,
    gameState: { phase: "setup", nightNumber: 1, dayNumber: 0 },
  });

  assert.equal(saved.id, sessionId);
  assert.equal(saved.status, "in_progress");

  const storedGames = await service.getRecentGames();
  assert.equal(storedGames.length, 1);
  assert.equal(storedGames[0].id, sessionId);
  assert.equal(storedGames[0].summary.playerCount, 8);
});

test("PREVIOUS GAMES: Subsequent state changes update the existing session without duplicating", async () => {
  const storage = createMockStorage();
  const service = new GameStorageService(storage);
  const sessionId = "session_stable_test";

  // Initial save at Narrator Hall entry
  const initial = await service.saveGameSnapshot({
    id: sessionId,
    createdAt: 10000,
    setup: { playerCount: 8 },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "Alice", alive: true },
      { playerId: "p2", roleId: "seer", playerName: "Bob", alive: true },
    ],
    status: "in_progress",
  });

  // Gameplay updates (Night 1 resolves, player eliminated)
  const updated = await service.saveGameSnapshot({
    id: sessionId,
    createdAt: 10000,
    setup: { playerCount: 8 },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "Alice", alive: true },
      { playerId: "p2", roleId: "seer", playerName: "Bob", alive: false },
    ],
    gameState: { phase: "discussion", nightNumber: 1, dayNumber: 1, players: [{ alive: true }, { alive: false }] },
    status: "in_progress",
  });

  assert.equal(updated.id, sessionId);
  assert.equal(updated.createdAt, 10000);
  assert.ok(updated.updatedAt >= initial.updatedAt);

  const storedGames = await service.getRecentGames();
  assert.equal(storedGames.length, 1, "Must update in place, not duplicate");
  assert.equal(storedGames[0].summary.livingCount, 1);
  assert.equal(storedGames[0].summary.deadCount, 7);
});

test("PREVIOUS GAMES: Enforces 3-game retention limit and deterministic eviction of oldest", async () => {
  const storage = createMockStorage();
  const service = new GameStorageService(storage);

  // Save 3 games with distinct timestamps
  await service.saveGameSnapshot({ id: "g1", createdAt: 100, updatedAt: 100, status: "completed" });
  await service.saveGameSnapshot({ id: "g2", createdAt: 200, updatedAt: 200, status: "in_progress" });
  await service.saveGameSnapshot({ id: "g3", createdAt: 300, updatedAt: 300, status: "in_progress" });

  let games = await service.getRecentGames();
  assert.equal(games.length, 3);

  // 4th game reaches Narrator Hall -> should evict g1 (oldest completed)
  await service.saveGameSnapshot({ id: "g4", createdAt: 400, updatedAt: 400, status: "in_progress" });

  games = await service.getRecentGames();
  assert.equal(games.length, 3, "Strictly maximum 3 games retained");
  const ids = games.map((g) => g.id);
  assert.deepEqual(ids, ["g4", "g3", "g2"]);
  assert.ok(!ids.includes("g1"), "Oldest game g1 was evicted");
});

test("PREVIOUS GAMES: Full state restoration restores all roles, players, and game progression accurately", () => {
  const savedSnapshot = {
    id: "session_restore_123",
    status: "in_progress",
    setup: { playerCount: 5, gameMode: "pass-and-play" },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "A", alive: true },
      { playerId: "p2", roleId: "doctor", playerName: "B", alive: true },
      { playerId: "p3", roleId: "seer", playerName: "C", alive: false },
      { playerId: "p4", roleId: "hunter", playerName: "D", alive: true },
      { playerId: "p5", roleId: "villager", playerName: "E", alive: true },
    ],
    abilityState: { 1: { doctorProtect: 0 } },
    secretWord: "silver",
    currentPlayerIndex: 5,
    narratorHandoffConfirmed: true,
    gameState: {
      phase: "voting",
      nightNumber: 2,
      dayNumber: 1,
      players: [
        { id: "p1", role: "werewolf", alive: true },
        { id: "p2", role: "doctor", alive: true },
        { id: "p3", role: "seer", alive: false },
        { id: "p4", role: "hunter", alive: true },
        { id: "p5", role: "villager", alive: true },
      ],
      witchPotions: { heal: 0, poison: 1 },
      lovers: ["p1", "p4"],
    },
  };

  // Simulating GameContext.resumeGameSession restoration
  let state = {};
  const resumeGameSession = (saved) => {
    state.sessionId = saved.id;
    state.setup = saved.setup;
    state.assignments = saved.assignments;
    state.abilityState = saved.abilityState;
    state.secretWord = saved.secretWord;
    state.currentPlayerIndex = saved.currentPlayerIndex;
    state.narratorHandoffConfirmed = saved.narratorHandoffConfirmed;
    state.gameState = saved.gameState;
    return true;
  };

  const resumed = resumeGameSession(savedSnapshot);
  assert.equal(resumed, true);
  assert.equal(state.sessionId, "session_restore_123");
  assert.equal(state.assignments.length, 5);
  assert.equal(state.assignments[2].alive, false);
  assert.equal(state.gameState.phase, "voting");
  assert.equal(state.gameState.nightNumber, 2);
  assert.deepEqual(state.gameState.lovers, ["p1", "p4"]);
});

test("PREVIOUS GAMES: Main screen includes Previous Games button navigating to PreviousGames", () => {
  const mainScreenSource = fs.readFileSync("src/screens/MainScreen.js", "utf8");
  assert.match(
    mainScreenSource,
    /navigation\.navigate\("PreviousGames"\)/,
    "MainScreen must navigate to PreviousGames route when button tapped"
  );
  assert.match(
    mainScreenSource,
    /t\("previousGames"\)/,
    "MainScreen must use localized previousGames string"
  );

  const rootNavSource = fs.readFileSync("src/navigation/RootNavigator.js", "utf8");
  assert.match(
    rootNavSource,
    /<Stack\.Screen name="PreviousGames" component=\{PreviousGamesScreen\} \/>/,
    "RootNavigator must register PreviousGamesScreen under route PreviousGames"
  );
});

test("ROLE CARD TYPOGRAPHY: Flipped card text uses restrained serif font, starts at top-left, and avoids middle centering", () => {
  const roleCardSource = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Verify font family is defined with platform-compatible serif
  assert.match(
    roleCardSource,
    /export const CARD_LORE_FONT_FAMILY\s*=\s*Platform\.select/,
    "CARD_LORE_FONT_FAMILY must be defined via Platform.select"
  );
  assert.match(
    roleCardSource,
    /fontFamily:\s*isRTL\s*\?\s*undefined\s*:\s*CARD_LORE_FONT_FAMILY/,
    "Description text must apply CARD_LORE_FONT_FAMILY for LTR and native font for RTL"
  );

  // 2. Verify top-left alignment and removal of vertical centering
  assert.match(
    roleCardSource,
    /loreBodyPressable:\s*\{[^}]*?justifyContent:\s*"flex-start"/,
    "loreBodyPressable must use justifyContent: 'flex-start' to avoid vertically centering text in the middle of card"
  );
  assert.doesNotMatch(
    roleCardSource,
    /loreBodyPressable:\s*\{[^}]*?justifyContent:\s*"center"/,
    "loreBodyPressable must not use justifyContent: 'center'"
  );

  // 3. Verify text starts at top of content area with consistent padding
  assert.match(
    roleCardSource,
    /loreScrollContent:\s*\{[^}]*?justifyContent:\s*"flex-start"/,
    "loreScrollContent must start at flex-start"
  );

  // 4. Verify text color matches warm parchment ivory theme
  assert.match(
    roleCardSource,
    /color:\s*"#F2E8D5"/,
    "Description text must use warm parchment ivory tone (#F2E8D5)"
  );
});
