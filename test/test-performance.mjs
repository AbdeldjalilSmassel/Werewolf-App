import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import { GameStorageService, STORAGE_KEY } from "../src/services/GameStorageService.js";
import { createInitialGameState } from "../src/game/engine/GameEngine.js";
import { syncGamePlayerStatuses } from "../src/game/engine/PlayerStatusSystem.js";
import {
  build24PlayerAssignments,
  runSimulationBenchmark,
} from "../scripts/bench-engine.mjs";

test("PERFORMANCE: Storage write coalescing reduces redundant disk I/O under rapid burst updates", async () => {
  let setItemCallCount = 0;
  const store = new Map();

  const slowStorageAdapter = {
    async getItem(key) {
      return store.get(key) || null;
    },
    async setItem(key, value) {
      setItemCallCount++;
      // Simulate real async disk/SQLite write delay
      await new Promise((r) => setTimeout(r, 20));
      store.set(key, String(value));
    },
    async removeItem(key) {
      store.delete(key);
    },
  };

  const service = new GameStorageService(slowStorageAdapter);

  // Issue 5 rapid snapshot updates for session "perf-burst-game"
  const promises = [];
  for (let i = 1; i <= 5; i++) {
    promises.push(
      service.saveGameSnapshot({
        id: "perf-burst-game",
        status: "in_progress",
        currentPlayerIndex: i,
        gameState: { round: i },
      }),
    );
  }

  const results = await Promise.all(promises);

  // Coalescence guarantee: intermediate rapid calls coalesce into 1 subsequent save
  // Call 1 initiates immediately; calls 2, 3, 4, 5 queue and coalesce into a single final write.
  assert.equal(
    setItemCallCount,
    2,
    `Expected exactly 2 disk writes for 5 rapid bursts due to coalescing, got ${setItemCallCount}`,
  );

  // All 5 promises should resolve cleanly
  assert.equal(results.length, 5);
  // The final stored snapshot must contain the latest state (round 5)
  const saved = await service.getGameById("perf-burst-game");
  assert.equal(saved.gameState.round, 5);
  assert.equal(saved.currentPlayerIndex, 5);
});

test("PERFORMANCE: Static inspection guarantees memoization of heavy UI components", () => {
  // Check GothicIcon
  const iconCode = fs.readFileSync("src/components/GothicIcon.js", "utf8");
  assert.ok(
    iconCode.includes("export default memo(GothicIcon)") || iconCode.includes("React.memo(GothicIcon)"),
    "GothicIcon must be memoized",
  );

  // Check GothicCard
  const cardCode = fs.readFileSync("src/components/GothicCard.js", "utf8");
  assert.ok(
    cardCode.includes("export default memo(GothicCard)") || cardCode.includes("React.memo(GothicCard)"),
    "GothicCard must be memoized",
  );

  // Check ScreenContainer
  const containerCode = fs.readFileSync("src/components/ScreenContainer.js", "utf8");
  assert.ok(
    containerCode.includes("export default memo(ScreenContainer)") || containerCode.includes("React.memo(ScreenContainer)"),
    "ScreenContainer must be memoized",
  );

  // Check ConfirmDialog
  const dialogCode = fs.readFileSync("src/components/ConfirmDialog.js", "utf8");
  assert.ok(
    dialogCode.includes("export default memo(ConfirmDialog)") || dialogCode.includes("React.memo(ConfirmDialog)"),
    "ConfirmDialog must be memoized",
  );

  // Check PlayerRosterCard in CompletionScreen
  const completionCode = fs.readFileSync("src/screens/CompletionScreen.js", "utf8");
  assert.ok(
    completionCode.includes("const PlayerRosterCard = memo("),
    "PlayerRosterCard in CompletionScreen must be memoized",
  );

  // Check SelectablePlayerRow in NightActionView
  const nightCode = fs.readFileSync("src/screens/gameplay/NightActionView.js", "utf8");
  assert.ok(
    nightCode.includes("const SelectablePlayerRow = memo("),
    "SelectablePlayerRow in NightActionView must be memoized",
  );
});

test("PERFORMANCE: RoleQuantity handlers in GameSetupScreen have stable dependencies", () => {
  const setupCode = fs.readFileSync("src/screens/GameSetupScreen.js", "utf8");
  // handleIncrementRole must not depend on setup.roleQuantities
  const incMatch = setupCode.match(/const handleIncrementRole = useCallback\([\s\S]*?\[(.*?)\]\);/);
  assert.ok(incMatch, "handleIncrementRole must be a useCallback");
  assert.ok(
    !incMatch[1].includes("setup.roleQuantities"),
    "handleIncrementRole must NOT depend on setup.roleQuantities to avoid cascade re-renders",
  );

  // handleDecrementRole must not depend on setup.roleQuantities
  const decMatch = setupCode.match(/const handleDecrementRole = useCallback\([\s\S]*?\[(.*?)\]\);/);
  assert.ok(decMatch, "handleDecrementRole must be a useCallback");
  assert.ok(
    !decMatch[1].includes("setup.roleQuantities"),
    "handleDecrementRole must NOT depend on setup.roleQuantities to avoid cascade re-renders",
  );
});

test("PERFORMANCE: Context callbacks in ThemeContext and I18nContext are memoized", () => {
  const themeCode = fs.readFileSync("src/theme/ThemeContext.js", "utf8");
  assert.ok(
    themeCode.includes("const setTheme = useCallback("),
    "setTheme in ThemeContext must be wrapped in useCallback",
  );
  assert.ok(
    themeCode.includes("const toggleTheme = useCallback("),
    "toggleTheme in ThemeContext must be wrapped in useCallback",
  );

  const i18nCode = fs.readFileSync("src/i18n/I18nContext.js", "utf8");
  assert.ok(
    i18nCode.includes("const setLanguage = useCallback("),
    "setLanguage in I18nContext must be wrapped in useCallback",
  );
  assert.ok(
    i18nCode.includes("PARAM_TOKEN_REGEX"),
    "I18nContext.interpolate must use a precompiled token regex instead of per-key RegExp allocation",
  );
});

test("PERFORMANCE: 24-player 10-round game simulation runs fast with bounded state growth", () => {
  const result = runSimulationBenchmark({ rounds: 10, iterations: 2 });
  assert.equal(result.roundSnapshots.length, 10, "Benchmark must complete all 10 rounds");

  const r1 = result.roundSnapshots[0];
  const r10 = result.roundSnapshots[9];
  const avgGrowthPerRoundBytes = (r10.bytes - r1.bytes) / 9;

  assert.ok(
    result.avg10RoundGameMs < 250,
    `Expected 24-player 10-round simulation < 250ms, got ${result.avg10RoundGameMs}ms`,
  );
  assert.ok(
    r10.bytes < 32 * 1024,
    `Expected Round 10 snapshot < 32KB (bounded state growth), got ${r10.bytes} bytes`,
  );
  assert.ok(
    avgGrowthPerRoundBytes < 2048,
    `Expected average per-round snapshot growth < 2KB/round, got ${avgGrowthPerRoundBytes.toFixed(1)} bytes/round`,
  );
});

test("PERFORMANCE: syncGamePlayerStatuses preserves references when statuses are unchanged", () => {
  const assignments = build24PlayerAssignments();
  const initial = createInitialGameState({
    assignments,
    setup: { playerCount: 24, gameMode: "narrator", mayorOption: "role" },
  });

  const synced1 = syncGamePlayerStatuses(initial);
  const synced2 = syncGamePlayerStatuses(synced1);

  assert.strictEqual(
    synced2,
    synced1,
    "syncGamePlayerStatuses must return the exact same gameState reference when no player statuses changed",
  );
  for (let i = 0; i < synced1.players.length; i++) {
    assert.strictEqual(
      synced2.players[i],
      synced1.players[i],
      `Unchanged player[${i}] reference must be preserved across sync calls`,
    );
  }
});

test("PERFORMANCE: UI hot-path memoization and scroll-render guards remain intact", () => {
  const setupPlayersCode = fs.readFileSync("src/screens/GameSetupPlayersScreen.js", "utf8");
  assert.ok(
    setupPlayersCode.includes("const PlayerNameInputRow = memo("),
    "GameSetupPlayersScreen must memoize PlayerNameInputRow to avoid 24-row re-renders per keystroke",
  );
  assert.ok(
    setupPlayersCode.includes("const ManualPlayerAssignmentRow = memo("),
    "GameSetupPlayersScreen must memoize ManualPlayerAssignmentRow",
  );

  const roleCardCode = fs.readFileSync("src/components/RoleCard.js", "utf8");
  assert.ok(
    roleCardCode.includes("const scrollYRef = useRef(0)"),
    "RoleCard must track scrollY in a ref instead of triggering 60Hz setState re-renders during lore scrolling",
  );
  assert.ok(
    roleCardCode.includes("const formattedRoleMechanics = useMemo("),
    "RoleCard must memoize formatted role mechanics elements",
  );

  const completionCode = fs.readFileSync("src/screens/CompletionScreen.js", "utf8");
  assert.ok(
    completionCode.includes("const playersById = useMemo("),
    "CompletionScreen must memoize playersById lookup map outside per-card render loop",
  );
  assert.ok(
    completionCode.includes("const rosterStatusByPlayerId = useMemo("),
    "CompletionScreen must memoize rosterStatusByPlayerId so React.memo(PlayerRosterCard) receives stable status arrays",
  );

  const passPlayCode = fs.readFileSync("src/screens/gameplay/PassPlayNightView.js", "utf8");
  assert.ok(
    passPlayCode.includes("const scopedView = useMemo("),
    "PassPlayNightView must memoize getScopedPlayerView so local target taps do not recompute scoped views",
  );
});
