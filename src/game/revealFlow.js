// Pure state-transition helpers for the player-by-player role reveal
// sequence and the mandatory privacy handoff before the Narrator Hall.

export const REVEAL_DESTINATIONS = {
  GAME_SETUP: "GameSetup",
  ROLE_REVEAL: "RoleReveal",
  NARRATOR_HANDOFF: "NarratorHandoff",
  COMPLETION: "Completion",
};

/**
 * Determines which screen should be active given the current role-reveal
 * progress and whether the narrator has explicitly confirmed the handoff.
 */
export function getRevealDestination({
  assignments,
  currentPlayerIndex = 0,
  narratorHandoffConfirmed = false,
} = {}) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return REVEAL_DESTINATIONS.GAME_SETUP;
  }
  if (currentPlayerIndex < assignments.length) {
    return REVEAL_DESTINATIONS.ROLE_REVEAL;
  }
  if (!narratorHandoffConfirmed) {
    return REVEAL_DESTINATIONS.NARRATOR_HANDOFF;
  }
  return REVEAL_DESTINATIONS.COMPLETION;
}

/**
 * Returns true ONLY when all players have finished revealing their roles
 * AND the narrator has explicitly confirmed taking back the phone.
 */
export function canAccessNarratorHall({
  assignments,
  currentPlayerIndex = 0,
  narratorHandoffConfirmed = false,
} = {}) {
  return (
    getRevealDestination({
      assignments,
      currentPlayerIndex,
      narratorHandoffConfirmed,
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
