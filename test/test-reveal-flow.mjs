import test from "node:test";
import assert from "node:assert/strict";
import {
  REVEAL_DESTINATIONS,
  getRevealDestination,
  canAccessNarratorHall,
  getSanitizedHandoffSummary,
} from "../src/game/revealFlow.js";
import { GAME_MODES } from "../src/game/engine/constants.js";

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
