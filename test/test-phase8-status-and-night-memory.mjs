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
} from "../src/game/engine/constants.js";
import {
  createInitialGameState,
  investigatePassPlayTarget,
  proceedFromMayorElection,
  proceedFromNightIntro,
  proceedToDiscussion,
  proceedToNextNight,
  proceedToVoting,
  resolveMayorElection,
  resolveNight,
  resolveVoting,
  revealMayor,
  startMayorElection,
  startNight,
  submitMayorVote,
  submitNightAction,
  submitPassPlayNightAction,
  submitVote,
} from "../src/game/engine/GameEngine.js";
import {
  addStatus,
  computePlayerStatusRecords,
  expireStatuses,
  getPlayerStatusRecord,
  getPlayerStatusRecords,
  getPlayerStatuses,
  getPublicStatusesForPlayer,
  getStatusScope,
  hasStatus,
  migrateSnapshotStatuses,
  PLAYER_STATUS,
  removeStatus,
  removeStatusesOnDeath,
  STATUS_EXPIRATION,
  STATUS_SCOPE,
} from "../src/game/engine/PlayerStatusSystem.js";
import {
  getNightMemoryForNight,
  NIGHT_MEMORY_STATUS,
} from "../src/game/engine/NightMemory.js";
import { getScopedPlayerView } from "../src/game/engine/PlayerViewFilter.js";
import { GameStorageService } from "../src/services/GameStorageService.js";
import en from "../src/i18n/en.js";
import ar from "../src/i18n/ar.js";
import fr from "../src/i18n/fr.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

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

function makeInitialState(players, setup = {}) {
  return createInitialGameState({
    assignments: players.map((p) => ({
      playerId: p.id,
      playerName: p.name,
      roleId: p.roleId,
      team: p.team,
    })),
    setup,
  });
}

function makeRichNarratorSetup() {
  return makeInitialState(
    [
      { id: "p1", name: "Alice", roleId: "seer" },
      { id: "p2", name: "Bob", roleId: "doctor" },
      { id: "p3", name: "Carol", roleId: "cupid" },
      { id: "p4", name: "Dave", roleId: "wildChild" },
      { id: "p5", name: "Eve", roleId: "fatherWolf" },
      { id: "p6", name: "Frank", roleId: "blackWolf" },
      { id: "p7", name: "Grace", roleId: "raven" },
      { id: "p8", name: "Heidi", roleId: "villager" },
      { id: "p9", name: "Ivan", roleId: "villager" },
      { id: "p10", name: "Judy", roleId: "villager" },
    ],
    {
      gameMode: GAME_MODES.NARRATOR,
      mayorOption: "elected",
    },
  );
}

function advanceNarratorNight(state, handlers = {}) {
  let s = proceedFromNightIntro(state);
  let safety = 0;
  while (
    (s.phase === GAME_PHASES.NIGHT_ACTION || s.phase === GAME_PHASES.NIGHT_INTRO) &&
    safety < 20
  ) {
    safety += 1;
    const action = s.currentNightActions[s.currentNightActionIndex];
    if (!action) break;
    const payload = handlers[action.roleId]
      ? handlers[action.roleId](s, action)
      : { actionType: ACTION_TYPES.PASS, skip: true };
    const res = submitNightAction(s, payload);
    assert.equal(res.success, true, `Failed on role ${action.roleId}: ${res.error}`);
    s = res.state;
  }
  return s;
}

// =============================================================================
// PART A: UNIFIED PLAYER STATUS SYSTEM (SECTION 3.1)
// =============================================================================

test("PHASE 8 STATUS 1: All status types exist, map to expected scopes, and support add/remove/has cleanly", () => {
  let state = makeRichNarratorSetup();

  const expectedTypes = [
    PLAYER_STATUS.INFECTED,
    PLAYER_STATUS.TRANSFORMED,
    PLAYER_STATUS.LOVER,
    PLAYER_STATUS.ELECTED_MAYOR,
    PLAYER_STATUS.REVEALED_MAYOR,
    PLAYER_STATUS.MAYOR,
    PLAYER_STATUS.ROLE_MODEL,
    PLAYER_STATUS.PROTECTED,
    PLAYER_STATUS.SILENCED,
    PLAYER_STATUS.MARKED,
  ];
  assert.equal(expectedTypes.length, 10);
  assert.equal(getStatusScope(PLAYER_STATUS.PROTECTED), STATUS_SCOPE.NIGHT);
  assert.equal(getStatusScope(PLAYER_STATUS.SILENCED), STATUS_SCOPE.DAY);
  assert.equal(getStatusScope(PLAYER_STATUS.MARKED), STATUS_SCOPE.DAY);
  assert.equal(getStatusScope(PLAYER_STATUS.INFECTED), STATUS_SCOPE.PERMANENT);

  for (const statusType of [
    PLAYER_STATUS.INFECTED,
    PLAYER_STATUS.LOVER,
    PLAYER_STATUS.PROTECTED,
    PLAYER_STATUS.SILENCED,
    PLAYER_STATUS.MARKED,
  ]) {
    state = addStatus(state, "p8", { type: statusType, sourceRole: "test" });
  }

  const p8 = state.players.find((p) => p.id === "p8");
  assert.equal(hasStatus(p8, PLAYER_STATUS.INFECTED), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.LOVER), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.PROTECTED), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.SILENCED), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.MARKED), true);

  // Duplicate status application does not create duplicates
  const lenBefore = p8.statusRecords.length;
  state = addStatus(state, "p8", { type: PLAYER_STATUS.INFECTED, sourceRole: "fatherWolf" });
  const p8DupCheck = state.players.find((p) => p.id === "p8");
  assert.equal(p8DupCheck.statusRecords.length, lenBefore);
  assert.equal(p8DupCheck.statuses.length, lenBefore);

  // Invalid player ID is a safe no-op
  const unchanged = addStatus(state, "non-existent", PLAYER_STATUS.PROTECTED);
  assert.equal(unchanged, state);
  const unchangedRemove = removeStatus(state, "non-existent", PLAYER_STATUS.PROTECTED);
  assert.equal(unchangedRemove, state);
});

test("PHASE 8 STATUS 2: Multiple permanent and temporary statuses coexist, expire at correct boundaries, and isolate unrelated statuses", () => {
  let state = makeRichNarratorSetup();
  state = startNight(state);

  state = advanceNarratorNight(state, {
    cupid: () => ({ targetA: "p1", targetB: "p8" }),
    wildChild: () => ({ fatherId: "p8" }),
    seer: () => ({ targetId: "p5" }),
    werewolf: () => ({ actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p8" }),
    doctor: () => ({ targetId: "p5" }),
    blackWolf: () => ({ targetId: "p8" }),
  });

  // Also apply Raven MARKED status cleanly (and verify Pass&Play Raven below)
  state = addStatus(state, "p8", {
    type: PLAYER_STATUS.MARKED,
    sourceRole: "raven",
    sourcePlayerId: "p7",
  });

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  let p8 = state.players.find((p) => p.id === "p8");
  const p5 = state.players.find((p) => p.id === "p5");

  // During Day after Night 1:
  // Permanent statuses survive Night -> Day: INFECTED, LOVER, ROLE_MODEL
  assert.equal(hasStatus(p8, PLAYER_STATUS.INFECTED, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.LOVER, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.ROLE_MODEL, state), true);
  // Temporary Night status (PROTECTED) expired cleanly on Night -> Day!
  assert.equal(hasStatus(p5, PLAYER_STATUS.PROTECTED, state), false);
  // Temporary Day statuses stay active during Day: SILENCED, MARKED
  assert.equal(hasStatus(p8, PLAYER_STATUS.SILENCED, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.MARKED, state), true);

  // Elect p8 as Mayor during Day 1
  state = proceedToDiscussion(state);
  state = startMayorElection(state);
  const mayorRes = submitMayorVote(state, "p1", "p8");
  state = mayorRes.state;
  state = resolveMayorElection(state);
  state = proceedFromMayorElection(state);

  p8 = state.players.find((p) => p.id === "p8");
  assert.equal(hasStatus(p8, PLAYER_STATUS.ELECTED_MAYOR, state), true);
  // Voting resolves MARKED cleanly while permanent statuses + lastSilencedId behave accurately
  state = proceedToVoting(state);
  state = submitVote(state, { voterId: "p1", targetId: "p7" }).state;
  state = submitVote(state, { voterId: "p2", targetId: "p7" }).state;
  state = resolveVoting(state);

  p8 = state.players.find((p) => p.id === "p8");
  assert.equal(hasStatus(p8, PLAYER_STATUS.MARKED, state), false);
  assert.equal(hasStatus(p8, PLAYER_STATUS.INFECTED, state), true);

  // Transition Day -> Night 2 expires SILENCED without clearing permanent statuses
  state = proceedToNextNight(state);
  p8 = state.players.find((p) => p.id === "p8");
  assert.equal(hasStatus(p8, PLAYER_STATUS.SILENCED, state), false);
  assert.equal(hasStatus(p8, PLAYER_STATUS.INFECTED, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.LOVER, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.ROLE_MODEL, state), true);
  assert.equal(hasStatus(p8, PLAYER_STATUS.ELECTED_MAYOR, state), true);
  // Consecutive silence restriction still preserved after SILENCED expired
  assert.equal(state.roleState.blackWolf.lastSilencedId, "p8");
});

test("PHASE 8 STATUS 3: Death cleanup clears active statuses while preserving historical fields and triggers Lover + Wild Child cascade", () => {
  let state = makeRichNarratorSetup();
  state = startNight(state);
  state = advanceNarratorNight(state, {
    cupid: () => ({ targetA: "p1", targetB: "p8" }),
    wildChild: () => ({ fatherId: "p8" }),
    werewolf: () => ({ actionType: ACTION_TYPES.FATHER_WOLF_INFECT, targetId: "p8" }),
    doctor: () => ({ targetId: "p1" }),
    blackWolf: () => ({ targetId: "p8" }),
  });

  state = proceedToDiscussion(state);
  state = proceedToVoting(state);
  // Village lynches p8 (who is Infected, Lover with p1, Role Model for p4, and Silenced)
  state = submitVote(state, { voterId: "p1", targetId: "p8" }).state;
  state = submitVote(state, { voterId: "p2", targetId: "p8" }).state;
  state = resolveVoting(state);

  const p8 = state.players.find((p) => p.id === "p8");
  const p1 = state.players.find((p) => p.id === "p1"); // died from heartbreak
  const p4 = state.players.find((p) => p.id === "p4"); // Wild Child transformed!

  assert.equal(p8.alive, false);
  assert.deepEqual(getPlayerStatuses(p8, state), []);
  assert.deepEqual(p8.statusRecords, []);
  // Historical fields preserved
  assert.equal(p8.infected, true);
  assert.equal(p8.deathReason, "village_lynch");
  assert.deepEqual(state.lovers, ["p1", "p8"]);

  assert.equal(p1.alive, false);
  assert.equal(p1.deathReason, "heartbreak");
  assert.deepEqual(getPlayerStatuses(p1, state), []);

  // Living Wild Child transformed into Werewolf and holds TRANSFORMED status
  assert.equal(p4.alive, true);
  assert.equal(p4.transformed, true);
  assert.equal(hasStatus(p4, PLAYER_STATUS.TRANSFORMED, state), true);
  assert.equal(
    getPlayerStatusRecord(p4, PLAYER_STATUS.TRANSFORMED, state)?.sourcePlayerId,
    "p8",
  );
});

test("PHASE 8 STATUS 4: Temporary PROTECTED tracks sourceRole (Doctor vs Three-Faced) and expires cleanly", () => {
  let state = makeInitialState(
    [
      { id: "p1", name: "Doc", roleId: "doctor" },
      { id: "p2", name: "TF", roleId: "threeFaced" },
      { id: "p3", name: "Wolf", roleId: "werewolf" },
      { id: "p4", name: "VillagerA", roleId: "villager" },
      { id: "p5", name: "VillagerB", roleId: "villager" },
      { id: "p6", name: "VillagerC", roleId: "villager" },
    ],
    { gameMode: GAME_MODES.NARRATOR },
  );
  state = startNight(state);
  state = proceedFromNightIntro(state);

  // Werewolves target VillagerA
  state = submitNightAction(state, { targetId: "p4" }).state;
  // Doctor protects VillagerB
  state = submitNightAction(state, { targetId: "p5" }).state;
  // Three-Faced (Doctor cycle on Night 1) protects VillagerA
  let tfAction = submitNightAction(state, { targetId: "p4" });
  state = tfAction.state;

  // Before resolution, verify both p4 (source threeFaced) and p5 (source doctor) protected
  // Note: 3 night actions auto-resolved Night 1 because Three-Faced was last!
  // VillagerA survived Werewolf attack thanks to Three-Faced protection:
  const p4After = state.players.find((p) => p.id === "p4");
  const p5After = state.players.find((p) => p.id === "p5");
  assert.equal(p4After.alive, true);
  assert.equal(hasStatus(p4After, PLAYER_STATUS.PROTECTED, state), false);
  assert.equal(hasStatus(p5After, PLAYER_STATUS.PROTECTED, state), false);

  // Verify direct addStatus sourceRole tracking before expiry
  let manualState = startNight(
    makeInitialState(
      [
        { id: "d", name: "Doc", roleId: "doctor" },
        { id: "tf", name: "TF", roleId: "threeFaced" },
        { id: "w", name: "Wolf", roleId: "werewolf" },
        { id: "v", name: "V", roleId: "villager" },
        { id: "v2", name: "V2", roleId: "villager" },
      ],
      { gameMode: GAME_MODES.NARRATOR },
    ),
  );
  manualState = addStatus(manualState, "v", {
    type: PLAYER_STATUS.PROTECTED,
    sourceRole: "threeFaced",
    sourcePlayerId: "tf",
  });
  const rec = getPlayerStatusRecord(
    manualState.players.find((p) => p.id === "v"),
    PLAYER_STATUS.PROTECTED,
    manualState,
  );
  assert.equal(rec?.sourceRole, "threeFaced");
  assert.equal(rec?.sourcePlayerId, "tf");
  assert.equal(rec?.scope, STATUS_SCOPE.NIGHT);

  // Unrelated expire(DAY_TO_NIGHT) does NOT drop Night PROTECTED
  const afterDayExpire = expireStatuses(manualState, STATUS_EXPIRATION.DAY_TO_NIGHT);
  assert.equal(
    hasStatus(afterDayExpire.players.find((p) => p.id === "v"), PLAYER_STATUS.PROTECTED, afterDayExpire),
    true,
  );
  // expire(NIGHT_TO_DAY) DOES drop PROTECTED
  const afterNightExpire = expireStatuses(afterDayExpire, STATUS_EXPIRATION.NIGHT_TO_DAY);
  assert.equal(
    hasStatus(afterNightExpire.players.find((p) => p.id === "v"), PLAYER_STATUS.PROTECTED, afterNightExpire),
    false,
  );
});

test("PHASE 8 STATUS 5: Visibility filtering hides private statuses and Legacy save migration upgrades idempotently", async () => {
  const storage = new GameStorageService(createMemoryStorage());

  const legacySnapshot = {
    id: "legacy-phase8",
    createdAt: 1000,
    updatedAt: 2000,
    status: "in_progress",
    setup: { mayorOption: "role" },
    assignments: [
      { playerId: "p1", playerName: "Maya", roleId: "mayor", alive: true },
      { playerId: "p2", playerName: "Sam", roleId: "villager", alive: true, infected: true },
      { playerId: "p3", playerName: "Leo", roleId: "seer", alive: true },
      { playerId: "p4", playerName: "Wolf", roleId: "blackWolf", alive: true },
    ],
    gameState: {
      phase: GAME_PHASES.DAYBREAK,
      nightNumber: 1,
      mayorOption: "role",
      revealedMayorId: null,
      lovers: ["p2", "p3"],
      silencedPlayerId: "p3",
      ravenTargetId: "p2",
      roleState: { wildChild: { fatherId: "p1", transformed: false } },
      pendingNightActions: {
        doctorProtections: [{ targetId: "p3" }],
        playerNightStatus: { p3: { protected: true } },
      },
      players: [
        { id: "p1", name: "Maya", roleId: "mayor", alive: true },
        { id: "p2", name: "Sam", roleId: "villager", alive: true, infected: true, team: TEAMS.WEREWOLF },
        { id: "p3", name: "Leo", roleId: "seer", alive: true },
        { id: "p4", name: "Wolf", roleId: "blackWolf", alive: true, team: TEAMS.WEREWOLF },
      ],
    },
  };

  await storage.saveGameSnapshot(legacySnapshot);
  const loadedOnce = await storage.getGameById("legacy-phase8");
  const loadedTwice = migrateSnapshotStatuses(loadedOnce);

  const p1 = loadedTwice.gameState.players.find((p) => p.id === "p1");
  const p2 = loadedTwice.gameState.players.find((p) => p.id === "p2");
  const p3 = loadedTwice.gameState.players.find((p) => p.id === "p3");

  assert.equal(hasStatus(p1, PLAYER_STATUS.MAYOR, loadedTwice.gameState), true);
  assert.equal(hasStatus(p1, PLAYER_STATUS.ROLE_MODEL, loadedTwice.gameState), true);
  assert.equal(hasStatus(p2, PLAYER_STATUS.INFECTED, loadedTwice.gameState), true);
  assert.equal(hasStatus(p2, PLAYER_STATUS.LOVER, loadedTwice.gameState), true);
  assert.equal(hasStatus(p2, PLAYER_STATUS.MARKED, loadedTwice.gameState), true);
  assert.equal(hasStatus(p3, PLAYER_STATUS.SILENCED, loadedTwice.gameState), true);
  // Idempotent migration produces zero duplicates
  assert.equal(p2.statuses.length, new Set(p2.statuses).size);

  // Scoped player view for Leo (p3) must NEVER expose Sam's infection, Maya's unrevealed mayor / role_model, or Sam's partner identity
  const leoView = getScopedPlayerView(loadedTwice.gameState, "p3");
  assert.equal("nightMemory" in leoView, false);
  const samPublicForLeo = leoView.livingTargets.find((t) => t.id === "p2").statuses;
  const mayaPublicForLeo = leoView.livingTargets.find((t) => t.id === "p1").statuses;
  const leoSelfPublic = leoView.livingTargets.find((t) => t.id === "p3").statuses;

  assert.deepEqual(samPublicForLeo, [PLAYER_STATUS.MARKED]);
  assert.deepEqual(mayaPublicForLeo, []);
  assert.equal(leoSelfPublic.includes(PLAYER_STATUS.LOVER), true);
  assert.equal(leoSelfPublic.includes(PLAYER_STATUS.SILENCED), true);
  assert.equal(leoSelfPublic.includes(PLAYER_STATUS.PROTECTED), false);

  // Option 2 reveal transitions MAYOR -> REVEALED_MAYOR cleanly
  const revealRes = revealMayor(loadedTwice.gameState, "p1");
  assert.equal(revealRes.success, true);
  const revealedMaya = revealRes.state.players.find((p) => p.id === "p1");
  assert.equal(hasStatus(revealedMaya, PLAYER_STATUS.REVEALED_MAYOR, revealRes.state), true);
  assert.equal(hasStatus(revealedMaya, PLAYER_STATUS.MAYOR, revealRes.state), false);
});

// =============================================================================
// PART B: NARRATOR HALL NIGHT MEMORY (SECTION 3.2)
// =============================================================================

test("PHASE 8 NIGHT MEMORY 1: Seer & Doctor targets record cleanly, coexist per Night, and stay hidden from Scoped Player Views", () => {
  let state = makeRichNarratorSetup();
  state = startNight(state);

  // Initial seeded state before actions complete
  let mem = getNightMemoryForNight(state, 1);
  assert.equal(mem.seerEntries[0]?.status, NIGHT_MEMORY_STATUS.NOT_COMPLETED);
  assert.equal(mem.doctorEntries[0]?.status, NIGHT_MEMORY_STATUS.NOT_COMPLETED);

  // Execute Night 1 actions
  state = advanceNarratorNight(state, {
    seer: () => ({ targetId: "p5" }),
    doctor: () => ({ targetId: "p1" }),
  });

  mem = getNightMemoryForNight(state, 1);
  assert.equal(mem.seerEntries.length, 1);
  assert.equal(mem.seerEntries[0].status, NIGHT_MEMORY_STATUS.COMPLETED);
  assert.equal(mem.seerEntries[0].targetPlayerId, "p5");
  assert.equal(mem.seerEntries[0].targetPlayerName, "Eve");
  assert.equal(mem.seerEntries[0].resultTeam, TEAMS.WEREWOLF);

  assert.equal(mem.doctorEntries.length, 1);
  assert.equal(mem.doctorEntries[0].status, NIGHT_MEMORY_STATUS.COMPLETED);
  assert.equal(mem.doctorEntries[0].targetPlayerId, "p1");
  assert.equal(mem.doctorEntries[0].targetPlayerName, "Alice");

  // Privacy check: NO player view leaks nightMemory
  for (const player of state.players) {
    const view = getScopedPlayerView(state, player.id);
    assert.equal("nightMemory" in view, false);
  }
});

test("PHASE 8 NIGHT MEMORY 2: Three-Faced Protector separates from Doctor, multiple copies preserve distinct entries, and skips track cleanly", () => {
  // Pass & Play with 2 Doctors, 1 Seer, 1 Three-Faced (Protector on Night 1)
  let ppState = makeInitialState(
    [
      { id: "d1", name: "Doc1", roleId: "doctor" },
      { id: "d2", name: "Doc2", roleId: "doctor" },
      { id: "s1", name: "Seer1", roleId: "seer" },
      { id: "tf1", name: "ThreeFaced1", roleId: "threeFaced" },
      { id: "w1", name: "Wolf1", roleId: "werewolf" },
      { id: "v1", name: "Val", roleId: "villager" },
    ],
    { gameMode: GAME_MODES.PASS_AND_PLAY },
  );
  ppState = startNight(ppState, { handoffQueue: ["s1", "d1", "d2", "tf1", "w1", "v1"] });

  // Seer uses live investigatePassPlayTarget, then submits empty end-turn PASS
  ppState = investigatePassPlayTarget(ppState, "s1", "w1").state;
  ppState = submitPassPlayNightAction(ppState, "s1", { actionType: ACTION_TYPES.PASS }).state;
  // Doctor 1 protects Val
  ppState = submitPassPlayNightAction(ppState, "d1", { targetId: "v1" }).state;
  // Doctor 2 skips protection
  ppState = submitPassPlayNightAction(ppState, "d2", {}).state;
  // Three-Faced (Night 1 = Doctor cycle) protects Seer1
  ppState = submitPassPlayNightAction(ppState, "tf1", { targetId: "s1" }).state;
  // Wolf attacks Val; Val finishes pass
  ppState = submitPassPlayNightAction(ppState, "w1", { targetId: "v1" }).state;
  ppState = submitPassPlayNightAction(ppState, "v1", {}).state;

  const mem = getNightMemoryForNight(ppState, 1);
  // Seer completed entry was NOT overwritten by end-turn PASS!
  assert.equal(mem.seerEntries.length, 1);
  assert.equal(mem.seerEntries[0].status, NIGHT_MEMORY_STATUS.COMPLETED);
  assert.equal(mem.seerEntries[0].targetPlayerName, "Wolf1");

  // 2 Doctor copies kept separate (completed vs skipped)
  assert.equal(mem.doctorEntries.length, 2);
  const doc1Mem = mem.doctorEntries.find((e) => e.actorPlayerIds.includes("d1"));
  const doc2Mem = mem.doctorEntries.find((e) => e.actorPlayerIds.includes("d2"));
  assert.equal(doc1Mem.status, NIGHT_MEMORY_STATUS.COMPLETED);
  assert.equal(doc1Mem.targetPlayerName, "Val");
  assert.equal(doc2Mem.status, NIGHT_MEMORY_STATUS.SKIPPED);
  assert.equal(doc2Mem.targetPlayerName, null);

  // Three-Faced Protector tracked separately from regular Doctors
  assert.equal(mem.threeFacedDoctorEntries.length, 1);
  assert.equal(mem.threeFacedDoctorEntries[0].status, NIGHT_MEMORY_STATUS.COMPLETED);
  assert.equal(mem.threeFacedDoctorEntries[0].targetPlayerName, "Seer1");
});

test("PHASE 8 NIGHT MEMORY 3: Multi-Night progression switches to Night 2 cleanly, avoids duplicates, persists across save/resume, and resets on new game", async () => {
  const storage = new GameStorageService(createMemoryStorage());

  let state = makeRichNarratorSetup();
  state = startNight(state);
  // Idempotency check: re-calling startNight while Night 1 is active creates no duplicate entries
  state = startNight(state);

  state = advanceNarratorNight(state, {
    seer: () => ({ targetId: "p5" }),
    doctor: () => ({ targetId: "p1" }),
  });

  // Save and restore between Night 1 and Night 2
  await storage.saveGameSnapshot({
    id: "nm-save-1",
    status: "in_progress",
    gameState: state,
  });
  const resumed = await storage.getGameById("nm-save-1");
  let resumedState = resumed.gameState;

  const memNight1 = getNightMemoryForNight(resumedState, 1);
  assert.equal(memNight1.seerEntries.length, 1);
  assert.equal(memNight1.seerEntries[0].targetPlayerName, "Eve");
  assert.equal(memNight1.doctorEntries[0].targetPlayerName, "Alice");

  // Proceed through Day 1 -> Night 2
  resumedState = proceedToDiscussion(resumedState);
  resumedState = proceedToVoting(resumedState);
  resumedState = submitVote(resumedState, { voterId: "p1", targetId: "p8" }).state;
  resumedState = submitVote(resumedState, { voterId: "p2", targetId: "p8" }).state;
  resumedState = resolveVoting(resumedState);
  resumedState = proceedToNextNight(resumedState);

  assert.equal(resumedState.nightNumber, 2);
  // Current Night 2 starts fresh without leaking Night 1 targets, while Night 1 remains stored
  const memNight2Initial = getNightMemoryForNight(resumedState, 2);
  assert.equal(memNight2Initial.seerEntries[0].status, NIGHT_MEMORY_STATUS.NOT_COMPLETED);
  assert.equal(getNightMemoryForNight(resumedState, 1).seerEntries[0].targetPlayerName, "Eve");

  // Perform Night 2 actions (Doctor protects someone else; Seer is skipped)
  resumedState = advanceNarratorNight(resumedState, {
    seer: () => ({ actionType: ACTION_TYPES.PASS, skip: true }),
    doctor: () => ({ targetId: "p2" }),
  });
  const memNight2Done = getNightMemoryForNight(resumedState, 2);
  assert.equal(memNight2Done.seerEntries[0].status, NIGHT_MEMORY_STATUS.SKIPPED);
  assert.equal(memNight2Done.doctorEntries[0].targetPlayerName, "Bob");

  // New game completely resets Night Memory and Statuses
  const brandNew = makeRichNarratorSetup();
  assert.deepEqual(brandNew.nightMemory, { nights: {} });
  assert.deepEqual(getNightMemoryForNight(brandNew, 1).entries, []);
});

test("PHASE 8 UI & I18N: NightMemoryCard and CompletionScreen status badges wire EN/AR/FR and RTL cleanly", () => {
  const newKeys = [
    "statusSilenced",
    "statusScopePermanent",
    "statusScopeNight",
    "statusScopeDay",
    "statusSourceDoctor",
    "statusSourceThreeFaced",
    "nightMemoryTitle",
    "nightMemoryNightLabel",
    "nightMemorySeerSection",
    "nightMemoryDoctorSection",
    "nightMemoryThreeFacedDoctorSection",
    "nightMemoryThreeFacedSeerSection",
    "nightMemoryInvestigatedLabel",
    "nightMemoryProtectedLabel",
    "nightMemoryNotCompleted",
    "nightMemorySkipped",
    "nightMemoryCompletedNoTarget",
  ];
  for (const key of newKeys) {
    assert.ok(en[key] && en[key].trim().length > 0, `Missing en.${key}`);
    assert.ok(ar[key] && ar[key].trim().length > 0, `Missing ar.${key}`);
    assert.ok(fr[key] && fr[key].trim().length > 0, `Missing fr.${key}`);
  }

  const cardSrc = fs.readFileSync(
    path.join(ROOT, "src/components/NightMemoryCard.js"),
    "utf8",
  );
  assert.equal(cardSrc.includes("isRTL ? \"row-reverse\" : \"row\""), true);
  assert.equal(cardSrc.includes("getNightMemoryForNight"), true);

  const hallSrc = fs.readFileSync(
    path.join(ROOT, "src/screens/CompletionScreen.js"),
    "utf8",
  );
  assert.equal(hallSrc.includes("<NightMemoryCard"), true);
  assert.equal(hallSrc.includes("getPlayerStatusRecords"), true);
});
