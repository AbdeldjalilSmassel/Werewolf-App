/**
 * Pure Player Status & Visibility System (zero UI/React imports).
 * Canonical structured status records live on each player's `statusRecords`
 * array alongside its string-key projection `statuses` (for compact queries),
 * synchronized cleanly with authoritative engine transitions and legacy snapshots.
 */

export const STATUS_SCOPE = Object.freeze({
  PERMANENT: "permanent",
  NIGHT: "night",
  DAY: "day",
});

export const STATUS_EXPIRATION = Object.freeze({
  DEATH: "death",
  NIGHT_TO_DAY: "night_to_day",
  DAY_TO_NIGHT: "day_to_night",
});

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

export const STATUS_DEFINITIONS = Object.freeze({
  [PLAYER_STATUS.INFECTED]: Object.freeze({
    type: PLAYER_STATUS.INFECTED,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: false,
    selfVisible: false,
  }),
  [PLAYER_STATUS.TRANSFORMED]: Object.freeze({
    type: PLAYER_STATUS.TRANSFORMED,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: false,
    selfVisible: false,
  }),
  [PLAYER_STATUS.LOVER]: Object.freeze({
    type: PLAYER_STATUS.LOVER,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: false,
    selfVisible: true,
  }),
  [PLAYER_STATUS.ELECTED_MAYOR]: Object.freeze({
    type: PLAYER_STATUS.ELECTED_MAYOR,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: true,
    selfVisible: true,
  }),
  [PLAYER_STATUS.REVEALED_MAYOR]: Object.freeze({
    type: PLAYER_STATUS.REVEALED_MAYOR,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: true,
    selfVisible: true,
  }),
  [PLAYER_STATUS.MAYOR]: Object.freeze({
    type: PLAYER_STATUS.MAYOR,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: false,
    selfVisible: false,
  }),
  [PLAYER_STATUS.ROLE_MODEL]: Object.freeze({
    type: PLAYER_STATUS.ROLE_MODEL,
    scope: STATUS_SCOPE.PERMANENT,
    expiresAt: STATUS_EXPIRATION.DEATH,
    publicVisible: false,
    selfVisible: false,
  }),
  [PLAYER_STATUS.PROTECTED]: Object.freeze({
    type: PLAYER_STATUS.PROTECTED,
    scope: STATUS_SCOPE.NIGHT,
    expiresAt: STATUS_EXPIRATION.NIGHT_TO_DAY,
    publicVisible: false,
    selfVisible: false,
  }),
  [PLAYER_STATUS.SILENCED]: Object.freeze({
    type: PLAYER_STATUS.SILENCED,
    scope: STATUS_SCOPE.DAY,
    expiresAt: STATUS_EXPIRATION.DAY_TO_NIGHT,
    publicVisible: true,
    selfVisible: true,
  }),
  [PLAYER_STATUS.MARKED]: Object.freeze({
    type: PLAYER_STATUS.MARKED,
    scope: STATUS_SCOPE.DAY,
    expiresAt: STATUS_EXPIRATION.DAY_TO_NIGHT,
    publicVisible: true,
    selfVisible: true,
  }),
});

export const PUBLIC_STATUSES = Object.freeze(
  new Set([
    PLAYER_STATUS.ELECTED_MAYOR,
    PLAYER_STATUS.REVEALED_MAYOR,
    PLAYER_STATUS.SILENCED,
    PLAYER_STATUS.MARKED,
  ]),
);

export function getStatusDefinition(statusType) {
  return (
    STATUS_DEFINITIONS[statusType] || {
      type: statusType,
      scope: STATUS_SCOPE.PERMANENT,
      expiresAt: STATUS_EXPIRATION.DEATH,
      publicVisible: false,
      selfVisible: false,
    }
  );
}

export function getStatusScope(statusType) {
  return getStatusDefinition(statusType).scope;
}

export function isTemporaryStatus(statusType) {
  const scope = getStatusScope(statusType);
  return scope === STATUS_SCOPE.NIGHT || scope === STATUS_SCOPE.DAY;
}

function buildAppliedAt(gameState, override = null) {
  if (override && typeof override === "object") {
    return {
      phase: override.phase ?? gameState?.phase ?? "setup",
      nightNumber: override.nightNumber ?? gameState?.nightNumber ?? 0,
      dayNumber: override.dayNumber ?? gameState?.dayNumber ?? 0,
    };
  }
  return {
    phase: gameState?.phase ?? "setup",
    nightNumber: gameState?.nightNumber ?? 0,
    dayNumber: gameState?.dayNumber ?? 0,
  };
}

function normalizeStatusRecord(entry, gameState) {
  if (!entry) return null;
  if (typeof entry === "string") {
    const def = getStatusDefinition(entry);
    return {
      type: entry,
      scope: def.scope,
      expiresAt: def.expiresAt,
      sourceRole: null,
      sourcePlayerId: null,
      appliedAt: buildAppliedAt(gameState),
      metadata: {},
    };
  }
  if (!entry.type) return null;
  const def = getStatusDefinition(entry.type);
  return {
    type: entry.type,
    scope: entry.scope || def.scope,
    expiresAt: entry.expiresAt || def.expiresAt,
    sourceRole: entry.sourceRole ?? null,
    sourcePlayerId: entry.sourcePlayerId ?? null,
    appliedAt: buildAppliedAt(gameState, entry.appliedAt),
    metadata: entry.metadata && typeof entry.metadata === "object" ? { ...entry.metadata } : {},
  };
}

function mergeRecordList(existingList, newEntry) {
  const idx = existingList.findIndex((r) => r.type === newEntry.type);
  if (idx === -1) {
    return [...existingList, newEntry];
  }
  const existing = existingList[idx];
  const mergedMetadata = { ...existing.metadata, ...newEntry.metadata };

  // Merge multi-source arrays without duplicating identical entries
  if (newEntry.type === PLAYER_STATUS.PROTECTED) {
    const prevSources = Array.isArray(existing.metadata?.sources) ? existing.metadata.sources : [];
    const nextSources = Array.isArray(newEntry.metadata?.sources) ? newEntry.metadata.sources : [];
    const incomingSource =
      newEntry.sourceRole || newEntry.sourcePlayerId
        ? [{ roleId: newEntry.sourceRole, playerId: newEntry.sourcePlayerId }]
        : [];
    const combined = [...prevSources, ...nextSources, ...incomingSource];
    const deduped = [];
    for (const s of combined) {
      if (
        !deduped.some(
          (d) => d.roleId === s.roleId && (d.playerId || null) === (s.playerId || null),
        )
      ) {
        deduped.push(s);
      }
    }
    mergedMetadata.sources = deduped;
  }

  if (newEntry.type === PLAYER_STATUS.ROLE_MODEL) {
    const prevWc = Array.isArray(existing.metadata?.wildChildIds)
      ? existing.metadata.wildChildIds
      : existing.sourcePlayerId
      ? [existing.sourcePlayerId]
      : [];
    const nextWc = Array.isArray(newEntry.metadata?.wildChildIds)
      ? newEntry.metadata.wildChildIds
      : newEntry.sourcePlayerId
      ? [newEntry.sourcePlayerId]
      : [];
    mergedMetadata.wildChildIds = Array.from(new Set([...prevWc, ...nextWc]));
  }

  const nextList = existingList.slice();
  nextList[idx] = {
    ...existing,
    ...newEntry,
    sourceRole: newEntry.sourceRole ?? existing.sourceRole,
    sourcePlayerId: newEntry.sourcePlayerId ?? existing.sourcePlayerId,
    appliedAt: existing.appliedAt || newEntry.appliedAt,
    metadata: mergedMetadata,
  };
  return nextList;
}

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
 * Computes canonical structured status records for a single player from authoritative game state.
 */
export function computePlayerStatusRecords(player, gameState) {
  if (!player || !gameState) return [];
  if (player.alive === false) return [];

  const mayorOption = gameState.mayorOption || "elected";
  const playerId = player.id || player.playerId;

  const isRevealedMayor =
    mayorOption === "role" &&
    (gameState.revealedMayorId === playerId ||
      Boolean(gameState.roleState?.mayor?.revealed && gameState.mayorPlayerId === playerId) ||
      (Array.isArray(player.statusRecords) &&
        player.statusRecords.some((r) => r.type === PLAYER_STATUS.REVEALED_MAYOR)));

  const isElectedMayor =
    mayorOption !== "role" &&
    (gameState.mayorPlayerId === playerId ||
      gameState.mayorId === playerId ||
      (Array.isArray(player.statusRecords) &&
        player.statusRecords.some((r) => r.type === PLAYER_STATUS.ELECTED_MAYOR)));

  const isHiddenMayorRole =
    mayorOption === "role" &&
    !isRevealedMayor &&
    (player.roleId === "mayor" || player.originalRoleId === "mayor");

  let records = [];
  const existingMap = new Map();
  if (Array.isArray(player.statusRecords)) {
    for (const raw of player.statusRecords) {
      const rec = normalizeStatusRecord(raw, gameState);
      if (rec) existingMap.set(rec.type, rec);
    }
  }

  const pushType = (type, fallbackFields = {}) => {
    const existing = existingMap.get(type);
    const merged = normalizeStatusRecord(
      {
        type,
        sourceRole: existing?.sourceRole ?? fallbackFields.sourceRole ?? null,
        sourcePlayerId: existing?.sourcePlayerId ?? fallbackFields.sourcePlayerId ?? null,
        appliedAt: existing?.appliedAt ?? fallbackFields.appliedAt,
        metadata: {
          ...(fallbackFields.metadata || {}),
          ...(existing?.metadata || {}),
        },
      },
      gameState,
    );
    records = mergeRecordList(records, merged);
  };

  if (isRevealedMayor) {
    pushType(PLAYER_STATUS.REVEALED_MAYOR, {
      sourceRole: "mayor",
      sourcePlayerId: playerId,
      metadata: { option: "role", revealed: true },
    });
  } else if (isElectedMayor) {
    pushType(PLAYER_STATUS.ELECTED_MAYOR, {
      sourceRole: "mayor",
      sourcePlayerId: playerId,
      metadata: { option: "elected" },
    });
  } else if (isHiddenMayorRole) {
    pushType(PLAYER_STATUS.MAYOR, {
      sourceRole: "mayor",
      sourcePlayerId: playerId,
      metadata: { option: "role", revealed: false },
    });
  }

  const hasInfectedRecord = existingMap.has(PLAYER_STATUS.INFECTED);
  if (
    hasInfectedRecord ||
    player.infected ||
    gameState.roleState?.fatherWolf?.infectedPlayerId === playerId
  ) {
    const fatherWolf = (gameState.players || []).find((p) => p.roleId === "fatherWolf");
    pushType(PLAYER_STATUS.INFECTED, {
      sourceRole: "fatherWolf",
      sourcePlayerId: fatherWolf?.id || null,
    });
  }

  const wildChildTransformed =
    existingMap.has(PLAYER_STATUS.TRANSFORMED) ||
    Boolean(player.transformed) ||
    (player.roleId === "wildChild" && Boolean(gameState.roleState?.wildChild?.transformed));
  if (wildChildTransformed) {
    pushType(PLAYER_STATUS.TRANSFORMED, {
      sourceRole: "wildChild",
      sourcePlayerId: playerId,
    });
  }

  const inLoversArray = Array.isArray(gameState.lovers) && gameState.lovers.includes(playerId);
  if (existingMap.has(PLAYER_STATUS.LOVER) || inLoversArray) {
    const partnerId = inLoversArray
      ? gameState.lovers.find((id) => id !== playerId) || null
      : existingMap.get(PLAYER_STATUS.LOVER)?.metadata?.partnerId || null;
    const cupid = (gameState.players || []).find((p) => p.roleId === "cupid");
    pushType(PLAYER_STATUS.LOVER, {
      sourceRole: "cupid",
      sourcePlayerId: cupid?.id || null,
      metadata: { partnerId },
    });
  }

  const isLegacyRoleModel = gameState.roleState?.wildChild?.fatherId === playerId;
  if (existingMap.has(PLAYER_STATUS.ROLE_MODEL) || isLegacyRoleModel) {
    const wildChild = (gameState.players || []).find((p) => p.roleId === "wildChild");
    pushType(PLAYER_STATUS.ROLE_MODEL, {
      sourceRole: "wildChild",
      sourcePlayerId: wildChild?.id || null,
      metadata: wildChild?.id ? { wildChildIds: [wildChild.id] } : {},
    });
  }

  const nightProtections = gameState.pendingNightActions?.doctorProtections || [];
  const matchingProtections = nightProtections.filter((p) => p.targetId === playerId);
  const isProtectedTonight =
    !gameState.nightResolved &&
    (existingMap.has(PLAYER_STATUS.PROTECTED) ||
      gameState.pendingNightActions?.doctorTarget === playerId ||
      matchingProtections.length > 0 ||
      Boolean(gameState.pendingNightActions?.playerNightStatus?.[playerId]?.protected));
  if (isProtectedTonight) {
    const sources = [];
    for (const p of matchingProtections) {
      const actor = p.doctorId
        ? (gameState.players || []).find((pl) => pl.id === p.doctorId)
        : null;
      sources.push({
        roleId: p.sourceRole || actor?.roleId || "doctor",
        playerId: p.doctorId || null,
      });
    }
    const existingProt = existingMap.get(PLAYER_STATUS.PROTECTED);
    pushType(PLAYER_STATUS.PROTECTED, {
      sourceRole:
        existingProt?.sourceRole || sources[0]?.roleId || "doctor",
      sourcePlayerId: existingProt?.sourcePlayerId || sources[0]?.playerId || null,
      metadata: sources.length > 0 ? { sources } : {},
    });
  }

  if (existingMap.has(PLAYER_STATUS.SILENCED) || gameState.silencedPlayerId === playerId) {
    const blackWolf = (gameState.players || []).find((p) => p.roleId === "blackWolf");
    pushType(PLAYER_STATUS.SILENCED, {
      sourceRole: "blackWolf",
      sourcePlayerId: blackWolf?.id || null,
    });
  }

  if (existingMap.has(PLAYER_STATUS.MARKED) || gameState.ravenTargetId === playerId) {
    const raven = (gameState.players || []).find((p) => p.roleId === "raven");
    pushType(PLAYER_STATUS.MARKED, {
      sourceRole: "raven",
      sourcePlayerId: raven?.id || null,
      metadata: { bonusVotes: 2 },
    });
  }

  return records;
}

/**
 * Computes canonical status IDs for a single player from authoritative game state.
 */
export function computePlayerStatuses(player, gameState) {
  return computePlayerStatusRecords(player, gameState).map((r) => r.type);
}

/**
 * Adds (or updates/merges) a status on a living player in an immutable copy of `gameState`.
 * Safely no-ops on invalid/missing/dead player IDs or invalid status types.
 */
export function addStatus(gameState, playerId, statusInput) {
  if (!gameState || !Array.isArray(gameState.players) || !playerId || !statusInput) {
    return gameState;
  }

  const normalizedInput =
    typeof statusInput === "string"
      ? normalizeStatusRecord({ type: statusInput }, gameState)
      : normalizeStatusRecord(statusInput, gameState);

  if (!normalizedInput) return gameState;

  const targetIndex = gameState.players.findIndex(
    (p) => (p.id || p.playerId) === playerId,
  );
  if (targetIndex === -1) return gameState;

  const target = gameState.players[targetIndex];
  if (target.alive === false) return gameState;

  const existingRecords = Array.isArray(target.statusRecords)
    ? target.statusRecords
        .map((r) => normalizeStatusRecord(r, gameState))
        .filter(Boolean)
    : computePlayerStatusRecords(target, gameState);

  const nextRecords = mergeRecordList(existingRecords, normalizedInput);
  const nextStatuses = nextRecords.map((r) => r.type);

  const updatedPlayers = gameState.players.slice();
  updatedPlayers[targetIndex] = {
    ...target,
    statusRecords: nextRecords,
    statuses: nextStatuses,
  };

  return {
    ...gameState,
    players: updatedPlayers,
  };
}

/**
 * Removes a single status type from a player in an immutable copy of `gameState`,
 * preserving all unrelated statuses and handling invalid player IDs safely.
 */
export function removeStatus(gameState, playerId, statusType) {
  if (!gameState || !Array.isArray(gameState.players) || !playerId || !statusType) {
    return gameState;
  }

  const targetIndex = gameState.players.findIndex(
    (p) => (p.id || p.playerId) === playerId,
  );
  if (targetIndex === -1) return gameState;

  const target = gameState.players[targetIndex];
  const currentRecords = Array.isArray(target.statusRecords)
    ? target.statusRecords
    : (Array.isArray(target.statuses) ? target.statuses : [])
        .map((s) => normalizeStatusRecord(s, gameState))
        .filter(Boolean);

  if (!currentRecords.some((r) => r.type === statusType)) {
    return gameState;
  }

  const nextRecords = currentRecords.filter((r) => r.type !== statusType);
  const nextStatuses = nextRecords.map((r) => r.type);

  const updatedPlayers = gameState.players.slice();
  updatedPlayers[targetIndex] = {
    ...target,
    statusRecords: nextRecords,
    statuses: nextStatuses,
  };

  return {
    ...gameState,
    players: updatedPlayers,
  };
}

/**
 * Checks whether a player currently holds an active status.
 */
export function hasStatus(player, statusType, gameState = null) {
  if (!player || !statusType) return false;
  if (player.alive === false) return false;
  const statuses = gameState
    ? getPlayerStatuses(player, gameState)
    : Array.isArray(player.statuses)
    ? player.statuses
    : [];
  return statuses.includes(statusType);
}

/**
 * Returns rich active status records for a player.
 */
export function getPlayerStatusRecords(player, gameState = null) {
  if (!player) return [];
  if (player.alive === false) return [];
  if (gameState) {
    return computePlayerStatusRecords(player, gameState);
  }
  if (Array.isArray(player.statusRecords)) {
    return player.statusRecords.map((r) => ({ ...r, metadata: { ...(r.metadata || {}) } }));
  }
  if (Array.isArray(player.statuses)) {
    return player.statuses
      .map((s) => normalizeStatusRecord(s, null))
      .filter(Boolean);
  }
  return [];
}

/**
 * Returns the structured status record for a single status type on a player, or null.
 */
export function getPlayerStatusRecord(player, statusType, gameState = null) {
  if (!player || !statusType) return null;
  return (
    getPlayerStatusRecords(player, gameState).find((r) => r.type === statusType) || null
  );
}

/**
 * Expires temporary statuses belonging to the completed phase transition
 * (`"night_to_day"` or `"day_to_night"`), preserving permanent statuses and
 * unrelated temporary statuses. History fields (e.g. `lastProtectedId`,
 * `lastSilencedId`) remain untouched.
 */
export function expireStatuses(gameState, transition) {
  if (!gameState || !Array.isArray(gameState.players)) return gameState;

  const targetExpiration =
    transition === STATUS_EXPIRATION.NIGHT_TO_DAY
      ? STATUS_EXPIRATION.NIGHT_TO_DAY
      : transition === STATUS_EXPIRATION.DAY_TO_NIGHT
      ? STATUS_EXPIRATION.DAY_TO_NIGHT
      : null;

  if (!targetExpiration) return gameState;

  const nextPlayers = gameState.players.map((p) => {
    const records = Array.isArray(p.statusRecords)
      ? p.statusRecords
      : (Array.isArray(p.statuses) ? p.statuses : [])
          .map((s) => normalizeStatusRecord(s, gameState))
          .filter(Boolean);
    const filtered = records.filter(
      (r) => getStatusDefinition(r.type).expiresAt !== targetExpiration,
    );
    return {
      ...p,
      statusRecords: filtered,
      statuses: filtered.map((r) => r.type),
    };
  });

  if (targetExpiration === STATUS_EXPIRATION.DAY_TO_NIGHT) {
    return {
      ...gameState,
      silencedPlayerId: null,
      ravenTargetId: null,
      roleState: gameState.roleState
        ? {
            ...gameState.roleState,
            raven: { ...(gameState.roleState.raven || {}), targetId: null },
          }
        : gameState.roleState,
      players: nextPlayers,
    };
  }

  return {
    ...gameState,
    players: nextPlayers,
  };
}

/**
 * Ends the active status lifecycle for a player upon death, leaving
 * historical fields (`infected`, `transformed`, `lovers`, `wildChild.fatherId`,
 * `deathReason`) intact for victory & history tracking.
 */
export function removeStatusesOnDeath(gameState, playerId) {
  if (!gameState || !Array.isArray(gameState.players) || !playerId) {
    return gameState;
  }

  const idx = gameState.players.findIndex((p) => (p.id || p.playerId) === playerId);
  if (idx === -1) return gameState;

  const target = gameState.players[idx];
  const updatedPlayers = gameState.players.slice();
  updatedPlayers[idx] = {
    ...target,
    statusRecords: [],
    statuses: [],
  };

  return {
    ...gameState,
    players: updatedPlayers,
  };
}

/**
 * Returns a copy of `gameState` with every player's `statusRecords` and `statuses`
 * arrays synchronized and normalized (`mayorOption`, `revealedMayorId`).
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
    players: normalizedState.players.map((p) => {
      const statusRecords = computePlayerStatusRecords(p, normalizedState);
      return {
        ...p,
        statusRecords,
        statuses: statusRecords.map((r) => r.type),
      };
    }),
  };
}

/**
 * Returns the full status list for a player (for Narrator Mode only).
 */
export function getPlayerStatuses(player, gameState) {
  if (!player) return [];
  if (player.alive === false) return [];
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
 * Upgrades legacy saved snapshots so `gameState.players[*].statuses`,
 * `gameState.players[*].statusRecords`, `assignments[*].statuses`,
 * `assignments[*].statusRecords`, and `gameState.nightMemory` migrate cleanly
 * without duplicating statuses across repeated saves/loads.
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
      nightMemory:
        nextGameState.nightMemory && typeof nextGameState.nightMemory === "object"
          ? {
              nights:
                nextGameState.nightMemory.nights &&
                typeof nextGameState.nightMemory.nights === "object"
                  ? nextGameState.nightMemory.nights
                  : {},
            }
          : { nights: {} },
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
        transformed: Boolean(player.transformed || a.transformed),
        statuses: player.statuses || [],
        statusRecords: player.statusRecords || [],
      };
    });
  }

  return {
    ...snapshot,
    gameState: nextGameState,
    assignments: nextAssignments,
  };
}
