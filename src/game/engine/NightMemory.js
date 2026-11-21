import { GAME_MODES } from "./constants.js";

/**
 * Pure Night Memory Engine (zero React/UI imports).
 * Tracks Narrator-private memory of Seer investigations and Doctor / Three-Faced protections
 * per Night, supporting multiple role copies, idempotent updates, skips, and persistence.
 */

export const NIGHT_MEMORY_STATUS = Object.freeze({
  NOT_COMPLETED: "not_completed",
  COMPLETED: "completed",
  SKIPPED: "skipped",
  COMPLETED_NO_TARGET: "completed_no_target",
});

export const NIGHT_MEMORY_ROLES = Object.freeze(["seer", "doctor", "threeFaced"]);

export function createInitialNightMemory() {
  return { nights: {} };
}

function resolvePlayerNamesMap(gameState) {
  const map = new Map();
  for (const player of gameState?.players || []) {
    const id = player.id || player.playerId;
    if (id) map.set(id, player.name || player.playerName || id);
  }
  return map;
}

export function normalizeActorIds(actorPlayerIds = []) {
  return Array.from(new Set((Array.isArray(actorPlayerIds) ? actorPlayerIds : [actorPlayerIds]).filter(Boolean)));
}

export function buildNightMemoryKey(nightNumber, roleId, abilityRole, actorPlayerIds = []) {
  const actorIds = normalizeActorIds(actorPlayerIds);
  const actorPart = actorIds.length > 0 ? actorIds.join(",") : "group";
  return `${nightNumber}:${roleId}:${abilityRole}:${actorPart}`;
}

function resolveSeedActorsForRole(gameState, roleId) {
  const living = (gameState?.players || []).filter((p) => p.alive && p.roleId === roleId);
  if (living.length === 0) return [];
  if (gameState?.gameMode === GAME_MODES.PASS_AND_PLAY) {
    return living.map((p) => [p.id || p.playerId].filter(Boolean));
  }
  return [living.map((p) => p.id || p.playerId).filter(Boolean)];
}

/**
 * Ensures `gameState.nightMemory.nights[nightNumber]` exists and has initial
 * `not_completed` entries for eligible living Seer / Doctor / Three-Faced (Protector/Seer cycle)
 * without overwriting already completed or skipped entries.
 */
export function ensureNightMemoryRound(gameState, nightNumber = gameState?.nightNumber) {
  if (!gameState) return gameState;
  const roundNum = Number(nightNumber) || 0;
  const currentMemory = gameState.nightMemory && typeof gameState.nightMemory === "object"
    ? gameState.nightMemory
    : createInitialNightMemory();
  const currentNights = currentMemory.nights && typeof currentMemory.nights === "object"
    ? currentMemory.nights
    : {};

  if (roundNum <= 0) {
    return gameState.nightMemory?.nights
      ? gameState
      : { ...gameState, nightMemory: { nights: { ...currentNights } } };
  }

  const existingRound = currentNights[roundNum];
  const entries = Array.isArray(existingRound?.entries)
    ? existingRound.entries.map((e) => ({ ...e }))
    : [];

  const ensureSlot = (roleId, abilityRole, actorPlayerIds) => {
    const normalizedActors = normalizeActorIds(actorPlayerIds);
    const key = buildNightMemoryKey(roundNum, roleId, abilityRole, normalizedActors);
    const hasMatch = entries.some(
      (e) =>
        e.key === key ||
        (e.roleId === roleId &&
          e.abilityRole === abilityRole &&
          normalizedActors.some((id) => (e.actorPlayerIds || []).includes(id))),
    );
    if (!hasMatch) {
      entries.push({
        key,
        nightNumber: roundNum,
        roleId,
        abilityRole,
        actorPlayerIds: normalizedActors,
        status: NIGHT_MEMORY_STATUS.NOT_COMPLETED,
        targetPlayerId: null,
        targetPlayerName: null,
        resultTeam: null,
        actionIndex: null,
      });
    }
  };

  for (const actorGroup of resolveSeedActorsForRole(gameState, "seer")) {
    ensureSlot("seer", "seer", actorGroup);
  }
  for (const actorGroup of resolveSeedActorsForRole(gameState, "doctor")) {
    ensureSlot("doctor", "doctor", actorGroup);
  }
  const cycleIndex = (roundNum - 1) % 3;
  if (cycleIndex === 0) {
    for (const actorGroup of resolveSeedActorsForRole(gameState, "threeFaced")) {
      ensureSlot("threeFaced", "doctor", actorGroup);
    }
  } else if (cycleIndex === 1) {
    for (const actorGroup of resolveSeedActorsForRole(gameState, "threeFaced")) {
      ensureSlot("threeFaced", "seer", actorGroup);
    }
  }

  return {
    ...gameState,
    nightMemory: {
      ...currentMemory,
      nights: {
        ...currentNights,
        [roundNum]: {
          nightNumber: roundNum,
          entries,
        },
      },
    },
  };
}

/**
 * Records or updates a Seer, Doctor, or Three-Faced Night Memory action idempotently.
 * Returns a new gameState reference without mutating prior nights or existing entries.
 */
export function recordNightMemoryAction(
  gameState,
  {
    nightNumber = gameState?.nightNumber,
    roleId,
    abilityRole = roleId === "threeFaced" ? "doctor" : roleId,
    actorPlayerIds = [],
    status = NIGHT_MEMORY_STATUS.COMPLETED,
    targetPlayerId = null,
    targetPlayerName = null,
    resultTeam = null,
    actionIndex = null,
    preserveCompletedOnPass = false,
  } = {},
) {
  if (!gameState || !roleId || !NIGHT_MEMORY_ROLES.includes(roleId)) {
    return gameState;
  }
  const roundNum = Number(nightNumber) || 1;
  const seededState = ensureNightMemoryRound(gameState, roundNum);
  const currentNights = seededState.nightMemory.nights;
  const roundData = currentNights[roundNum] || { nightNumber: roundNum, entries: [] };
  const entries = roundData.entries.map((e) => ({ ...e }));

  const normalizedActors = normalizeActorIds(actorPlayerIds);
  const key = buildNightMemoryKey(roundNum, roleId, abilityRole, normalizedActors);
  const namesMap = resolvePlayerNamesMap(seededState);
  const resolvedTargetName = targetPlayerId
    ? targetPlayerName || namesMap.get(targetPlayerId) || null
    : null;

  let matchIndex = entries.findIndex((e) => e.key === key);
  if (matchIndex === -1 && normalizedActors.length === 1) {
    // Match an existing uncompleted group seed if transitioning from seeded group to individual copy
    matchIndex = entries.findIndex(
      (e) =>
        e.roleId === roleId &&
        e.abilityRole === abilityRole &&
        e.status === NIGHT_MEMORY_STATUS.NOT_COMPLETED &&
        (e.actorPlayerIds || []).includes(normalizedActors[0]),
    );
  }

  const nextEntry = {
    key,
    nightNumber: roundNum,
    roleId,
    abilityRole,
    actorPlayerIds: normalizedActors,
    status,
    targetPlayerId: status === NIGHT_MEMORY_STATUS.COMPLETED ? targetPlayerId || null : null,
    targetPlayerName: status === NIGHT_MEMORY_STATUS.COMPLETED ? resolvedTargetName : null,
    resultTeam: status === NIGHT_MEMORY_STATUS.COMPLETED ? resultTeam || null : null,
    actionIndex: actionIndex ?? null,
  };

  if (matchIndex >= 0) {
    const prevEntry = entries[matchIndex];
    if (
      preserveCompletedOnPass &&
      prevEntry.status === NIGHT_MEMORY_STATUS.COMPLETED &&
      status !== NIGHT_MEMORY_STATUS.COMPLETED
    ) {
      return seededState;
    }
    entries[matchIndex] = {
      ...prevEntry,
      ...nextEntry,
      actorPlayerIds:
        normalizedActors.length > 0 ? normalizedActors : prevEntry.actorPlayerIds || [],
      actionIndex: actionIndex ?? prevEntry.actionIndex ?? null,
    };
  } else {
    entries.push(nextEntry);
  }

  return {
    ...seededState,
    nightMemory: {
      ...seededState.nightMemory,
      nights: {
        ...currentNights,
        [roundNum]: {
          nightNumber: roundNum,
          entries,
        },
      },
    },
  };
}

/**
 * Returns structured Night Memory entries for a requested Night (default: current `nightNumber`),
 * cleanly separating Seer, Doctor, and Three-Faced (Protector / Seer) actions.
 */
export function getNightMemoryForNight(gameState, nightNumber = gameState?.nightNumber) {
  const roundNum = Number(nightNumber) || 0;
  const roundData = roundNum > 0 ? gameState?.nightMemory?.nights?.[roundNum] : null;
  const rawEntries = Array.isArray(roundData?.entries) ? roundData.entries : [];

  const namesMap = resolvePlayerNamesMap(gameState);
  const hydrateEntry = (entry) => ({
    ...entry,
    targetPlayerName: entry.targetPlayerId
      ? entry.targetPlayerName || namesMap.get(entry.targetPlayerId) || entry.targetPlayerId
      : null,
    actorNames: (entry.actorPlayerIds || []).map((id) => namesMap.get(id) || id),
  });

  const entries = rawEntries.map(hydrateEntry);
  const seerEntries = entries.filter((e) => e.roleId === "seer" && e.abilityRole === "seer");
  const doctorEntries = entries.filter((e) => e.roleId === "doctor" && e.abilityRole === "doctor");
  const threeFacedDoctorEntries = entries.filter(
    (e) => e.roleId === "threeFaced" && e.abilityRole === "doctor",
  );
  const threeFacedSeerEntries = entries.filter(
    (e) => e.roleId === "threeFaced" && e.abilityRole === "seer",
  );

  return {
    nightNumber: roundNum,
    entries,
    seerEntries,
    doctorEntries,
    threeFacedDoctorEntries,
    threeFacedSeerEntries,
    hasAnyEntries: entries.length > 0,
  };
}

/**
 * Normalizes/hydrates `nightMemory` safely on legacy or partially serialized snapshots.
 */
export function normalizeNightMemorySnapshot(gameState) {
  if (!gameState) return gameState;
  const existing = gameState.nightMemory;
  if (existing && typeof existing === "object" && existing.nights && typeof existing.nights === "object") {
    return gameState;
  }
  return {
    ...gameState,
    nightMemory: createInitialNightMemory(),
  };
}
