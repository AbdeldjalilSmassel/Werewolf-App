import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  REVEAL_DESTINATIONS,
  getRevealDestination,
  canAccessNarratorHall,
  getSanitizedHandoffSummary,
} from "../src/game/revealFlow.js";
import { GAME_MODES } from "../src/game/engine/constants.js";
import {
  clampRoleQuantity,
  isRoleLockedInGameMode,
  stripNarratorOnlyRoles,
} from "../src/game/validation.js";

const assignments = [
  { playerId: "p1", roleId: "werewolf", playerName: "A", revealed: true },
  { playerId: "p2", roleId: "seer", playerName: "B", revealed: true },
];

test("REVEAL FLOW: intermediate players stay on role reveal", () => {
  assert.equal(
    getRevealDestination({ assignments, currentPlayerIndex: 1 }),
    REVEAL_DESTINATIONS.ROLE_REVEAL,
  );
});

test("REVEAL FLOW: final player completion leads to handoff, not Narrator Hall", () => {
  assert.equal(
    getRevealDestination({ assignments, currentPlayerIndex: 2 }),
    REVEAL_DESTINATIONS.NARRATOR_HANDOFF,
  );
  assert.equal(canAccessNarratorHall({ assignments, currentPlayerIndex: 2 }), false);
});

test("REVEAL FLOW: Narrator Hall only after explicit confirmation", () => {
  assert.equal(
    canAccessNarratorHall({
      assignments,
      currentPlayerIndex: 2,
      narratorHandoffConfirmed: true,
    }),
    true,
  );
  assert.equal(
    canAccessNarratorHall({
      assignments,
      currentPlayerIndex: 1,
      narratorHandoffConfirmed: true,
    }),
    false,
  );
});

test("REVEAL FLOW: missing assignments never reach Narrator Hall", () => {
  assert.equal(
    getRevealDestination({ assignments: null, narratorHandoffConfirmed: true }),
    REVEAL_DESTINATIONS.GAME_SETUP,
  );
});

test("REVEAL FLOW: handoff summary leaks no roles or names", () => {
  const summary = getSanitizedHandoffSummary({ assignments });
  assert.deepEqual(summary, { totalPlayers: 2, allRevealed: true });
});

test("REVEAL FLOW: Pass & Play skips Narrator Handoff and Narrator Hall", () => {
  assert.equal(
    getRevealDestination({
      assignments,
      currentPlayerIndex: 1,
      gameMode: GAME_MODES.PASS_AND_PLAY,
    }),
    REVEAL_DESTINATIONS.ROLE_REVEAL,
  );
  assert.equal(
    getRevealDestination({
      assignments,
      currentPlayerIndex: 2,
      gameMode: GAME_MODES.PASS_AND_PLAY,
    }),
    REVEAL_DESTINATIONS.GAMEPLAY,
  );
  assert.equal(
    canAccessNarratorHall({
      assignments,
      currentPlayerIndex: 2,
      narratorHandoffConfirmed: true,
      gameMode: GAME_MODES.PASS_AND_PLAY,
    }),
    false,
  );
});

test("PASS & PLAY SETUP: narrator-only roles are locked and stripped", () => {
  assert.equal(isRoleLockedInGameMode("littleGirl", GAME_MODES.PASS_AND_PLAY), true);
  assert.equal(isRoleLockedInGameMode("littleGirl", GAME_MODES.NARRATOR), false);
  assert.equal(isRoleLockedInGameMode("seer", GAME_MODES.PASS_AND_PLAY), false);
  assert.equal(clampRoleQuantity("littleGirl", 1, "elected", GAME_MODES.PASS_AND_PLAY), 0);
  assert.equal(clampRoleQuantity("littleGirl", 1, "elected", GAME_MODES.NARRATOR), 1);

  const stripped = stripNarratorOnlyRoles({
    playerCount: 8,
    gameMode: GAME_MODES.PASS_AND_PLAY,
    roleQuantities: { werewolf: 2, seer: 1, littleGirl: 1 },
    manualRoleIds: ["werewolf", "werewolf", "seer", "littleGirl"],
  });
  assert.deepEqual(stripped.removedRoleIds, ["littleGirl"]);
  assert.equal(stripped.setup.roleQuantities.littleGirl, undefined);
  assert.equal(stripped.setup.roleQuantities.seer, 1);
  assert.equal(stripped.setup.manualRoleIds.includes("littleGirl"), false);
});
