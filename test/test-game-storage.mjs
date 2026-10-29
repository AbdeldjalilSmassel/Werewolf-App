import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GameStorageService,
  STORAGE_KEY,
  MAX_RECENT_GAMES,
  generateSessionId,
  buildGameSummary,
} from "../src/services/GameStorageService.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    async getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    async setItem(key, value) {
      map.set(key, String(value));
    },
    async removeItem(key) {
      map.delete(key);
    },
    _raw: map,
  };
}

test("GAME STORAGE: saves snapshot with version, id, timestamps and summary", async () => {
  const storage = createMemoryStorage();
  const service = new GameStorageService(storage);

  const snapshot = await service.saveGameSnapshot({
    id: "game-1",
    setup: { playerCount: 8, gameMode: "pass-and-play" },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "Alice", alive: true },
      { playerId: "p2", roleId: "villager", playerName: "Bob", alive: true },
    ],
    status: "in_progress",
  });

  assert.equal(snapshot.id, "game-1");
  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.status, "in_progress");
  assert.equal(snapshot.summary.playerCount, 8);
  assert.equal(snapshot.summary.livingCount, 2);

  const recent = await service.getRecentGames();
  assert.equal(recent.length, 1);
  assert.equal(recent[0].id, "game-1");
});

test("GAME STORAGE: updates existing session without duplicating and preserves original createdAt", async () => {
  const storage = createMemoryStorage();
  const service = new GameStorageService(storage);

  const firstSave = await service.saveGameSnapshot({
    id: "game-update-test",
    createdAt: 1000,
    setup: { playerCount: 8 },
    status: "in_progress",
  });

  assert.equal(firstSave.createdAt, 1000);

  // Update session later
  const updatedSave = await service.saveGameSnapshot({
    id: "game-update-test",
    setup: { playerCount: 8 },
    gameState: { phase: "night-actions", nightNumber: 2, players: [{ alive: true }] },
    status: "in_progress",
  });

  assert.equal(updatedSave.createdAt, 1000);
  assert.ok(updatedSave.updatedAt >= 1000);

  const recent = await service.getRecentGames();
  assert.equal(recent.length, 1);
  assert.equal(recent[0].gameState.phase, "night-actions");
});

test("GAME STORAGE: evicts oldest COMPLETED game first when reaching 3-game limit", async () => {
  const storage = createMemoryStorage();
  const service = new GameStorageService(storage);

  // Game 1: completed, oldest
  await service.saveGameSnapshot({
    id: "completed-1",
    createdAt: 1000,
    status: "completed",
    gameState: { gameOver: true, winner: "village" },
  });

  // Game 2: in_progress
  await service.saveGameSnapshot({
    id: "in-prog-2",
    createdAt: 2000,
    status: "in_progress",
  });

  // Game 3: completed, newer
  await service.saveGameSnapshot({
    id: "completed-3",
    createdAt: 3000,
    status: "completed",
    gameState: { gameOver: true, winner: "werewolf" },
  });

  let recent = await service.getRecentGames();
  assert.equal(recent.length, 3);

  // Now save Game 4: should evict oldest completed game ("completed-1")
  await service.saveGameSnapshot({
    id: "new-game-4",
    createdAt: 4000,
    status: "in_progress",
  });

  recent = await service.getRecentGames();
  assert.equal(recent.length, 3);
  const ids = recent.map((g) => g.id);
  assert.ok(!ids.includes("completed-1"), "Oldest completed game should have been evicted");
  assert.ok(ids.includes("in-prog-2"), "In-progress game should be preserved");
  assert.ok(ids.includes("completed-3"), "Newer completed game should be preserved");
  assert.ok(ids.includes("new-game-4"), "New game should be added");
});

test("GAME STORAGE: evicts oldest in-progress game when all 3 games are in-progress", async () => {
  const storage = createMemoryStorage();
  const service = new GameStorageService(storage);

  await service.saveGameSnapshot({ id: "prog-1", status: "in_progress" });
  await new Promise((r) => setTimeout(r, 10));
  await service.saveGameSnapshot({ id: "prog-2", status: "in_progress" });
  await new Promise((r) => setTimeout(r, 10));
  await service.saveGameSnapshot({ id: "prog-3", status: "in_progress" });

  let recent = await service.getRecentGames();
  assert.equal(recent.length, 3);

  // Add 4th in-progress game
  await new Promise((r) => setTimeout(r, 10));
  await service.saveGameSnapshot({ id: "prog-4", status: "in_progress" });

  recent = await service.getRecentGames();
  assert.equal(recent.length, 3);
  const ids = recent.map((g) => g.id);
  assert.ok(!ids.includes("prog-1"), "Oldest in-progress game should be evicted");
  assert.ok(ids.includes("prog-2"));
  assert.ok(ids.includes("prog-3"));
  assert.ok(ids.includes("prog-4"));
});

test("GAME STORAGE: deleteGame removes specific game by ID", async () => {
  const storage = createMemoryStorage();
  const service = new GameStorageService(storage);

  await service.saveGameSnapshot({ id: "del-1", status: "in_progress" });
  await service.saveGameSnapshot({ id: "del-2", status: "completed" });

  let recent = await service.getRecentGames();
  assert.equal(recent.length, 2);

  const deleted = await service.deleteGame("del-1");
  assert.equal(deleted, true);

  recent = await service.getRecentGames();
  assert.equal(recent.length, 1);
  assert.equal(recent[0].id, "del-2");
});

test("GAME STORAGE: handles corrupted storage JSON gracefully", async () => {
  const storage = createMemoryStorage();
  await storage.setItem(STORAGE_KEY, "invalid{{json--data");
  const service = new GameStorageService(storage);

  const games = await service.getRecentGames();
  assert.deepEqual(games, []);
});
