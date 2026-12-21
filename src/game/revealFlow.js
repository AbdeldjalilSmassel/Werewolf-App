// Pure state-transition helpers for the player-by-player role reveal
// sequence and the mandatory privacy handoff before the Narrator Hall.
import { GAME_MODES } from "./engine/constants.js";

export const REVEAL_DESTINATIONS = {
  GAME_SETUP: "GameSetup",
  ROLE_REVEAL: "RoleReveal",
  NARRATOR_HANDOFF: "NarratorHandoff",
  COMPLETION: "Completion",
  GAMEPLAY: "Gameplay",
};

/**
 * Determines which screen should be active given the current role-reveal
 * progress, game mode, and whether the narrator has explicitly confirmed
 * the handoff. Pass & Play never enters Narrator Handoff or Narrator Hall.
 */
export function getRevealDestination({
  assignments,
  currentPlayerIndex = 0,
  narratorHandoffConfirmed = false,
  gameMode = null,
} = {}) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return REVEAL_DESTINATIONS.GAME_SETUP;
  }
  if (currentPlayerIndex < assignments.length) {
    return REVEAL_DESTINATIONS.ROLE_REVEAL;
  }
  if (gameMode === GAME_MODES.PASS_AND_PLAY) {
    return REVEAL_DESTINATIONS.GAMEPLAY;
  }
  if (!narratorHandoffConfirmed) {
    return REVEAL_DESTINATIONS.NARRATOR_HANDOFF;
  }
  return REVEAL_DESTINATIONS.COMPLETION;
}

/**
 * Returns true ONLY in Narrator mode when all players have finished
 * revealing their roles AND the narrator has explicitly confirmed taking
 * back the phone.
 */
export function canAccessNarratorHall({
  assignments,
  currentPlayerIndex = 0,
  narratorHandoffConfirmed = false,
  gameMode = null,
} = {}) {
  if (gameMode === GAME_MODES.PASS_AND_PLAY) {
    return false;
  }
  return (
    getRevealDestination({
      assignments,
      currentPlayerIndex,
      narratorHandoffConfirmed,
      gameMode,
    }) === REVEAL_DESTINATIONS.COMPLETION
  );
}

/**
 * Returns a strictly non-confidential summary for the Narrator Handoff screen,
 * stripping all role IDs, player names, and role assignments.
 */
export function getSanitizedHandoffSummary({ assignments } = {}) {
  if (!Array.isArray(assignments)) {
    return { totalPlayers: 0, allRevealed: false };
  }
  return {
    totalPlayers: assignments.length,
    allRevealed:
      assignments.length > 0 && assignments.every((item) => Boolean(item?.revealed)),
  };
}
