/**
 * Pure Player Status & Visibility System (zero UI/React imports).
 * Canonical status tags live on each player's `statuses` array and stay
 * synchronized with top-level engine fields (`mayorPlayerId`, `revealedMayorId`,
 * `lovers`, `silencedPlayerId`, `ravenTargetId`, `roleState`, `pendingNightActions`).
 */

export const PLAYER_STATUS = Object.freeze({
  ELECTED_MAYOR: "elected_mayor",
  REVEALED_MAYOR: "revealed_mayor",
  MAYOR: "mayor",
  INFECTED: "infected",
  TRANSFORMED: "transformed",
  LOVER: "lover",
  ROLE_MODEL: "role_model",
  PROTECTED: "protected",
  SILENCED: "silenced",
  MARKED: "marked",
});

export const PUBLIC_STATUSES = Object.freeze(
  new Set([
    PLAYER_STATUS.ELECTED_MAYOR,
    PLAYER_STATUS.REVEALED_MAYOR,
    PLAYER_STATUS.SILENCED,
    PLAYER_STATUS.MARKED,
  ]),
);

/**
 * Option 2 Mayor is immune to Alpha Wolf infection from the start of the game
 * (both before and after reveal).
 */
export function isOption2MayorImmune(player, gameState) {
  if (!player) return false;
  if ((gameState?.mayorOption || "elected") !== "role") return false;
  if (player.roleId === "mayor" || player.originalRoleId === "mayor") {
    return true;
  }
  return Array.isArray(player.statuses) && player.statuses.includes(PLAYER_STATUS.MAYOR);
}

/**
 * Computes canonical status tags for a single player from authoritative game state.
 */
export function computePlayerStatuses(player, gameState) {
  if (!player || !gameState) return [];

  const statuses = [];
  const mayorOption = gameState.mayorOption || "elected";
  const playerId = player.id || player.playerId;

  const isRevealedMayor =
    mayorOption === "role" &&
    (gameState.revealedMayorId === playerId ||
      Boolean(gameState.roleState?.mayor?.revealed && gameState.mayorPlayerId === playerId));

  const isElectedMayor =
    mayorOption !== "role" &&
    (gameState.mayorPlayerId === playerId || gameState.mayorId === playerId);

  const isHiddenMayorRole =
    mayorOption === "role" &&
    !isRevealedMayor &&
    (player.roleId === "mayor" || player.originalRoleId === "mayor");

  if (isRevealedMayor) {
    statuses.push(PLAYER_STATUS.REVEALED_MAYOR);
  } else if (isElectedMayor) {
    statuses.push(PLAYER_STATUS.ELECTED_MAYOR);
  } else if (isHiddenMayorRole) {
    statuses.push(PLAYER_STATUS.MAYOR);
  }

  if (player.infected || gameState.roleState?.fatherWolf?.infectedPlayerId === playerId) {
    statuses.push(PLAYER_STATUS.INFECTED);
  }

  const wildChildTransformed =
    Boolean(player.transformed) ||
    (player.roleId === "wildChild" && Boolean(gameState.roleState?.wildChild?.transformed));
  if (wildChildTransformed) {
    statuses.push(PLAYER_STATUS.TRANSFORMED);
  }

  if (Array.isArray(gameState.lovers) && gameState.lovers.includes(playerId)) {
    statuses.push(PLAYER_STATUS.LOVER);
  }

  if (gameState.roleState?.wildChild?.fatherId === playerId) {
    statuses.push(PLAYER_STATUS.ROLE_MODEL);
  }

  const nightProtections = gameState.pendingNightActions?.doctorProtections || [];
  const isProtectedTonight =
    !gameState.nightResolved &&
    (gameState.pendingNightActions?.doctorTarget === playerId ||
      nightProtections.some((p) => p.targetId === playerId));
  if (isProtectedTonight) {
    statuses.push(PLAYER_STATUS.PROTECTED);
  }

  if (gameState.silencedPlayerId === playerId) {
    statuses.push(PLAYER_STATUS.SILENCED);
  }

  if (gameState.ravenTargetId === playerId) {
    statuses.push(PLAYER_STATUS.MARKED);
  }

  return statuses;
}

/**
 * Returns a copy of `gameState` with every player's `statuses` array synchronized
 * and normalized (`mayorOption`, `revealedMayorId`).
 */
export function syncGamePlayerStatuses(gameState) {
  if (!gameState || !Array.isArray(gameState.players)) return gameState;

  const mayorOption = gameState.mayorOption || "elected";
  let revealedMayorId = gameState.revealedMayorId || null;
  if (
    !revealedMayorId &&
    mayorOption === "role" &&
    gameState.roleState?.mayor?.revealed &&
    gameState.mayorPlayerId
  ) {
    revealedMayorId = gameState.mayorPlayerId;
  }

  const normalizedState = {
    ...gameState,
    mayorOption,
    revealedMayorId,
  };

  return {
    ...normalizedState,
    players: normalizedState.players.map((p) => ({
      ...p,
      statuses: computePlayerStatuses(p, normalizedState),
    })),
  };
}

/**
 * Returns the full status list for a player (for Narrator Mode only).
 */
export function getPlayerStatuses(player, gameState) {
  if (!player) return [];
  if (gameState) {
    return computePlayerStatuses(player, gameState);
  }
  return Array.isArray(player.statuses) ? [...player.statuses] : [];
}

/**
 * Filters player statuses for player-facing screens (Pass & Play / Day / Voting).
 * Public statuses: silenced, marked, elected_mayor, revealed_mayor.
 * Self-only private status: lover (only visible when viewerPlayerId === player.id, partner stays hidden).
 * Narrator-only statuses (NEVER leaked): unrevealed mayor, infected, transformed, protected, role_model.
 */
export function getPublicStatusesForPlayer(player, gameState, viewerPlayerId = null) {
  const playerId = player?.id || player?.playerId;
  const all = getPlayerStatuses(player, gameState);
  return all.filter((status) => {
    if (PUBLIC_STATUSES.has(status)) return true;
    if (status === PLAYER_STATUS.LOVER && viewerPlayerId && viewerPlayerId === playerId) {
      return true;
    }
    return false;
  });
}

/**
 * Upgrades legacy saved snapshots so `gameState.players[*].statuses` and
 * `assignments[*].statuses` reflect canonical status rules cleanly.
 */
export function migrateSnapshotStatuses(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return snapshot;

  let nextGameState = snapshot.gameState;
  if (nextGameState && Array.isArray(nextGameState.players)) {
    const legacyMayorOption =
      nextGameState.mayorOption || snapshot.setup?.mayorOption || "elected";
    nextGameState = syncGamePlayerStatuses({
      ...nextGameState,
      mayorOption: legacyMayorOption,
    });
  }

  let nextAssignments = snapshot.assignments;
  if (Array.isArray(nextAssignments) && nextGameState?.players) {
    const byId = new Map(nextGameState.players.map((p) => [p.id, p]));
    nextAssignments = nextAssignments.map((a) => {
      const player = byId.get(a.playerId);
      if (!player) return a;
      return {
        ...a,
        infected: Boolean(player.infected || a.infected),
        statuses: player.statuses || [],
      };
    });
  }

  return {
    ...snapshot,
    gameState: nextGameState,
    assignments: nextAssignments,
  };
}
