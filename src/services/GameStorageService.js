import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeGameSettings } from "../game/settings.js";
import { migrateSnapshotStatuses } from "../game/engine/PlayerStatusSystem.js";
import { computeInitialWolfCount } from "../game/engine/WinCondition.js";

export const STORAGE_KEY = "@werewolf_app/recent_games_v1";
export const MAX_RECENT_GAMES = 3;

export function generateSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function buildGameSummary({ setup, assignments, gameState, status }) {
  const playerCount =
    setup?.playerCount || (assignments ? assignments.length : 0);
  const livingCount = gameState?.players
    ? gameState.players.filter((p) => p.alive).length
    : assignments
    ? assignments.filter((a) => a.alive).length
    : playerCount;

  const isGameOver = Boolean(
    gameState?.gameOver || gameState?.phase === "game-over",
  );
  const resolvedStatus = isGameOver ? "completed" : status || "in_progress";

  return {
    playerCount,
    livingCount,
    deadCount: Math.max(0, playerCount - livingCount),
    phase: gameState?.phase || (assignments ? "reveal" : "setup"),
    nightNumber: gameState?.nightNumber || 1,
    dayNumber: gameState?.dayNumber || 0,
    winner: gameState?.winner || null,
    winReason: gameState?.winReason || null,
    gameMode: setup?.gameMode || gameState?.gameMode || "pass-and-play",
    status: resolvedStatus,
  };
}

export class GameStorageService {
  constructor(storageAdapter = null) {
    this.storage = storageAdapter || AsyncStorage;
    this._isSaving = false;
    this._pendingSnapshots = new Map();
  }

  async getRecentGames() {
    try {
      if (!this.storage || typeof this.storage.getItem !== "function") {
        return [];
      }
      const raw = await this.storage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      // Sort by updatedAt descending (newest first) and normalize legacy setup
      return parsed
        .filter((g) => g && typeof g === "object" && g.id)
        .map((g) => {
          const normalizedSetup = g.setup
            ? {
                ...g.setup,
                mayorOption: g.setup.mayorOption || "elected",
                settings: normalizeGameSettings(g.setup.settings),
              }
            : g.setup;
          const normalizedGameState = g.gameState
            ? {
                ...g.gameState,
                settings: normalizeGameSettings(
                  g.gameState.settings || normalizedSetup?.settings,
                ),
                initialWolfCount:
                  typeof g.gameState.initialWolfCount === "number" &&
                  Number.isFinite(g.gameState.initialWolfCount)
                    ? g.gameState.initialWolfCount
                    : computeInitialWolfCount(g.gameState.players),
              }
            : g.gameState;
          return migrateSnapshotStatuses({
            ...g,
            setup: normalizedSetup,
            gameState: normalizedGameState,
          });
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        .slice(0, MAX_RECENT_GAMES);
    } catch {
      return [];
    }
  }

  async getGameById(id) {
    if (!id) return null;
    const games = await this.getRecentGames();
    return games.find((g) => g.id === id) || null;
  }

  saveGameSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object") {
      return Promise.reject(new Error("Invalid snapshot payload"));
    }

    const id = snapshot.id || generateSessionId();
    const payload = { ...snapshot, id };

    if (this._isSaving) {
      return new Promise((resolve, reject) => {
        const existing = this._pendingSnapshots.get(id);
        const resolvers = existing?.resolvers || [];
        resolvers.push({ resolve, reject });
        this._pendingSnapshots.set(id, { snapshot: payload, resolvers });
      });
    }

    this._isSaving = true;
    const savePromise = this._processSaveQueue(payload);
    this._savePromise = savePromise;
    return savePromise;
  }

  async _processSaveQueue(initialPayload) {
    let result = null;

    try {
      result = await this._executeSaveSnapshot(initialPayload);
    } catch (err) {
      this._isSaving = false;
      this._drainPendingErrors(err);
      throw err;
    }

    while (this._pendingSnapshots.size > 0) {
      const nextId = this._pendingSnapshots.keys().next().value;
      const { snapshot, resolvers } = this._pendingSnapshots.get(nextId);
      this._pendingSnapshots.delete(nextId);

      try {
        result = await this._executeSaveSnapshot(snapshot);
        for (const r of resolvers) {
          r.resolve(result);
        }
      } catch (err) {
        for (const r of resolvers) {
          r.reject(err);
        }
      }
    }

    this._isSaving = false;
    return result;
  }

  _drainPendingErrors(err) {
    for (const [, entry] of this._pendingSnapshots) {
      for (const r of entry.resolvers) {
        r.reject(err);
      }
    }
    this._pendingSnapshots.clear();
  }

  async _executeSaveSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object") {
      throw new Error("Invalid snapshot payload");
    }

    const now = Date.now();
    const id = snapshot.id || generateSessionId();
    const createdAt = snapshot.createdAt || now;
    const updatedAt = snapshot.updatedAt || now;

    const isGameOver = Boolean(
      snapshot.gameState?.gameOver || snapshot.gameState?.phase === "game-over",
    );
    const status = isGameOver ? "completed" : snapshot.status || "in_progress";

    const summary =
      snapshot.summary ||
      buildGameSummary({
        setup: snapshot.setup,
        assignments: snapshot.assignments,
        gameState: snapshot.gameState,
        status,
      });

    const normalizedSnapshot = {
      version: 1,
      id,
      createdAt,
      updatedAt,
      status,
      setup: snapshot.setup
        ? {
            ...snapshot.setup,
            mayorOption: snapshot.setup.mayorOption || "elected",
            settings: normalizeGameSettings(snapshot.setup.settings),
          }
        : null,
      assignments: snapshot.assignments
        ? snapshot.assignments.map((a) => ({
            ...a,
            alive: a.alive !== false,
            infected: Boolean(a.infected || a.secondaryRoleId === "werewolf"),
            team: a.team || (a.infected ? "werewolf" : a.team),
            secondaryRoleId: a.secondaryRoleId || (a.infected ? "werewolf" : null),
            roles: a.roles || (a.infected ? [a.roleId, "werewolf"] : [a.roleId]),
            deathReason: a.deathReason || null,
            deathPhase: a.deathPhase || null,
            deathRound: a.deathRound || null,
          }))
        : null,
      abilityState: snapshot.abilityState || null,
      secretWord: snapshot.secretWord || "",
      currentPlayerIndex:
        typeof snapshot.currentPlayerIndex === "number"
          ? snapshot.currentPlayerIndex
          : 0,
      narratorHandoffConfirmed: Boolean(snapshot.narratorHandoffConfirmed),
      gameState: snapshot.gameState
        ? {
            ...snapshot.gameState,
            settings: normalizeGameSettings(
              snapshot.gameState.settings || snapshot.setup?.settings,
            ),
            initialWolfCount:
              typeof snapshot.gameState.initialWolfCount === "number" &&
              Number.isFinite(snapshot.gameState.initialWolfCount)
                ? snapshot.gameState.initialWolfCount
                : computeInitialWolfCount(snapshot.gameState.players),
            players: (snapshot.gameState.players || []).map((p) => ({
              ...p,
              alive: p.alive !== false,
              infected: Boolean(p.infected || p.secondaryRoleId === "werewolf"),
              team: p.team || (p.infected ? "werewolf" : p.team),
              secondaryRoleId: p.secondaryRoleId || (p.infected ? "werewolf" : null),
              roles: p.roles || (p.infected ? [p.roleId, "werewolf"] : [p.roleId]),
              deathReason: p.deathReason || null,
              deathPhase: p.deathPhase || null,
              deathRound: p.deathRound || null,
            })),
          }
        : null,
      summary,
    };

    let games = await this.getRecentGames();
    const existingIndex = games.findIndex((g) => g.id === id);

    if (existingIndex >= 0) {
      // Preserve original createdAt
      normalizedSnapshot.createdAt = games[existingIndex].createdAt || createdAt;
      games[existingIndex] = normalizedSnapshot;
    } else {
      // New game entry: enforce MAX_RECENT_GAMES limit (3)
      if (games.length >= MAX_RECENT_GAMES) {
        // Evict oldest completed game first; if none completed, evict oldest in_progress game
        const completedGames = games.filter((g) => g.status === "completed");
        let toRemoveId = null;

        if (completedGames.length > 0) {
          // Oldest completed (smallest updatedAt)
          const oldestCompleted = completedGames.reduce((prev, curr) =>
            (curr.updatedAt || 0) < (prev.updatedAt || 0) ? curr : prev,
          );
          toRemoveId = oldestCompleted.id;
        } else {
          // All games are in progress: evict oldest updated game
          const oldestGame = games.reduce((prev, curr) =>
            (curr.updatedAt || 0) < (prev.updatedAt || 0) ? curr : prev,
          );
          toRemoveId = oldestGame.id;
        }

        games = games.filter((g) => g.id !== toRemoveId);
      }
      games.push(normalizedSnapshot);
    }

    // Sort by updatedAt descending and clamp to MAX_RECENT_GAMES
    games.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    games = games.slice(0, MAX_RECENT_GAMES);

    if (this.storage && typeof this.storage.setItem === "function") {
      await this.storage.setItem(STORAGE_KEY, JSON.stringify(games));
    }

    return normalizedSnapshot;
  }

  deleteGame(id) {
    if (!id) return Promise.resolve(false);
    if (this._pendingSnapshots && this._pendingSnapshots.has(id)) {
      const { resolvers } = this._pendingSnapshots.get(id);
      this._pendingSnapshots.delete(id);
      for (const r of resolvers) {
        r.resolve(null);
      }
    }
    const runDelete = () => this._executeDeleteGame(id);
    if (this._isSaving) {
      this._savePromise = (this._savePromise || Promise.resolve()).then(runDelete);
      return this._savePromise;
    }
    return runDelete();
  }

  async _executeDeleteGame(id) {
    if (!id) return false;
    let games = await this.getRecentGames();
    const filtered = games.filter((g) => g.id !== id);
    if (this.storage && typeof this.storage.setItem === "function") {
      await this.storage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    }
    return true;
  }

  async clearAllGames() {
    if (this.storage && typeof this.storage.removeItem === "function") {
      await this.storage.removeItem(STORAGE_KEY);
    }
  }
}

export const gameStorageService = new GameStorageService();
export default gameStorageService;
