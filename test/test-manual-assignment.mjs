import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  ASSIGNMENT_MODES,
  deriveRoleQuantitiesFromManualIds,
  reconcileManualAssignments,
  validateManualAssignments,
} from "../src/game/validation.js";
import { createInitialGameState, startNight } from "../src/game/engine/GameEngine.js";

test("MANUAL ASSIGNMENT: blocks confirmation when any player is unassigned", () => {
  const res = validateManualAssignments({
    playerCount: 5,
    playerNames: ["Alice", "Bob", "Charlie", "Diana", "Eve"],
    manualRoleIds: ["werewolf", "seer", null, "doctor", "villager"],
  });

  assert.equal(res.valid, false);
  assert.equal(res.assignedCount, 4);
  assert.equal(res.unassignedCount, 1);
  assert.ok(res.errors.some((e) => e.code === "UNASSIGNED_PLAYERS"));
});

test("MANUAL ASSIGNMENT: requires unique non-empty player names", () => {
  const missingName = validateManualAssignments({
    playerCount: 4,
    playerNames: ["Alice", "", "Charlie", "Diana"],
    manualRoleIds: ["werewolf", "seer", "doctor", "villager"],
  });
  assert.equal(missingName.valid, false);
  assert.ok(missingName.errors.some((e) => e.code === "PLAYER_NAMES_REQUIRED"));

  const dupName = validateManualAssignments({
    playerCount: 4,
    playerNames: ["Alice", "alice", "Charlie", "Diana"],
    manualRoleIds: ["werewolf", "seer", "doctor", "villager"],
  });
  assert.equal(dupName.valid, false);
  assert.ok(dupName.errors.some((e) => e.code === "PLAYER_NAMES_DUPLICATE"));
});

test("MANUAL ASSIGNMENT: enforces existing werewolf/village composition rules", () => {
  const noWolf = validateManualAssignments({
    playerCount: 4,
    playerNames: ["Alice", "Bob", "Charlie", "Diana"],
    manualRoleIds: ["seer", "doctor", "witch", "villager"],
  });
  assert.equal(noWolf.valid, false);
  assert.ok(noWolf.errors.some((e) => e.code === "NO_WEREWOLF"));

  const wolvesWin = validateManualAssignments({
    playerCount: 4,
    playerNames: ["Alice", "Bob", "Charlie", "Diana"],
    manualRoleIds: ["werewolf", "fatherWolf", "seer", "villager"],
  });
  assert.equal(wolvesWin.valid, false);
  assert.ok(wolvesWin.errors.some((e) => e.code === "WOLVES_ALREADY_WIN"));
});

test("MANUAL ASSIGNMENT: valid narrator assignment preserves exact player-to-role mapping into GameEngine", () => {
  const playerNames = ["Alice", "Bob", "Charlie", "Diana", "Eve"];
  const manualRoleIds = ["seer", "werewolf", "doctor", "witch", "villager"];

  const validation = validateManualAssignments({
    playerCount: 5,
    playerNames,
    manualRoleIds,
  });

  assert.equal(validation.valid, true);
  assert.equal(validation.werewolfCount, 1);
  assert.equal(validation.villagerCount, 4);
  assert.deepEqual(
    deriveRoleQuantitiesFromManualIds(manualRoleIds, 5),
    { seer: 1, werewolf: 1, doctor: 1, witch: 1 },
  );

  // Build exact assignments without random shuffle
  const assignments = manualRoleIds.map((roleId, index) => ({
    playerId: `player-${index + 1}`,
    roleId,
    playerName: playerNames[index],
    revealed: true,
    alive: true,
  }));

  const state = createInitialGameState({
    assignments,
    setup: {
      assignmentMode: ASSIGNMENT_MODES.MANUAL,
      roleQuantities: validation.roleQuantities,
      witchHealingPotions: 1,
      witchPoisonPotions: 1,
    },
  });

  assert.equal(state.players.length, 5);
  assert.equal(state.players[0].name, "Alice");
  assert.equal(state.players[0].roleId, "seer");
  assert.equal(state.players[1].name, "Bob");
  assert.equal(state.players[1].roleId, "werewolf");
  assert.equal(state.players[2].name, "Charlie");
  assert.equal(state.players[2].roleId, "doctor");
  assert.equal(state.players[3].name, "Diana");
  assert.equal(state.players[3].roleId, "witch");
  assert.equal(state.players[4].name, "Eve");
  assert.equal(state.players[4].roleId, "villager");

  const night1 = startNight(state);
  assert.equal(night1.nightNumber, 1);
});

test("MANUAL ASSIGNMENT: reconcileManualAssignments prunes stale and excess role assignments when setup changes", () => {
  // 1. Setup had 2 werewolves, 1 seer, 2 villagers (5 players total)
  const setup5 = {
    playerCount: 5,
    roleQuantities: { werewolf: 2, seer: 1 },
  };
  const initialManual = ["werewolf", "werewolf", "seer", "villager", "villager"];
  const res1 = reconcileManualAssignments(initialManual, setup5);
  assert.deepEqual(res1, ["werewolf", "werewolf", "seer", "villager", "villager"]);

  // 2. Narrator changes setup: reduces werewolves to 1
  const setupReducedWolf = {
    playerCount: 5,
    roleQuantities: { werewolf: 1, seer: 1 }, // 3 villagers fallback
  };
  const res2 = reconcileManualAssignments(initialManual, setupReducedWolf);
  // Second werewolf was excess, so it must be pruned to null
  assert.equal(res2[0], "werewolf");
  assert.equal(res2[1], null); // pruned
  assert.equal(res2[2], "seer");

  // 3. Narrator reduces player count to 4
  const setup4 = {
    playerCount: 4,
    roleQuantities: { werewolf: 1, seer: 1 },
  };
  const res3 = reconcileManualAssignments(initialManual, setup4);
  assert.equal(res3.length, 4);
});

test("MANUAL ASSIGNMENT: prevents assigning more copies than configured in the setup pool", () => {
  const setup = {
    playerCount: 4,
    roleQuantities: { werewolf: 1, seer: 1 }, // 2 villagers
  };
  // Attempting to assign 2 werewolves when only 1 is configured in setup
  const invalidAssignments = ["werewolf", "werewolf", "seer", "villager"];
  const reconciled = reconcileManualAssignments(invalidAssignments, setup);
  assert.equal(reconciled.filter((r) => r === "werewolf").length, 1);
  assert.equal(reconciled[1], null); // second werewolf was blocked
});
