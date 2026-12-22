import { TEAMS } from "./constants.js";
import { checkWinCondition } from "./WinCondition.js";
import {
  PLAYER_STATUS,
  addStatus,
  getPlayerStatusRecord,
  hasStatus,
  removeStatusesOnDeath,
} from "./PlayerStatusSystem.js";

/**
 * Resolves a list of pending kills through lover links, wild child transformations, and death triggers.
 */
function processDeathCascade(initialKills, gameState) {
  const confirmedDeaths = [];
  const visited = new Set();
  const queue = [...initialKills];
  const pendingDeathTriggers = [...(gameState.pendingDeathTriggers || [])];
  const transformedTriggers = [];

  const playersMap = new Map(gameState.players.map((p) => [p.id, { ...p }]));
  const nextRoleState = {
    ...gameState.roleState,
    wildChild: { ...(gameState.roleState?.wildChild || {}) },
  };

  while (queue.length > 0) {
    const { playerId, reason } = queue.shift();
    if (!playerId || visited.has(playerId)) continue;

    const player = playersMap.get(playerId);
    if (!player || !player.alive) continue;

    visited.add(playerId);
    player.alive = false;
    player.deathReason = reason;
    player.deathPhase = gameState.phase;
    player.deathRound = gameState.nightNumber || 1;

    confirmedDeaths.push({
      playerId,
      playerName: player.name,
      roleId: player.roleId,
      reason,
    });

    // 1. Lover chain reaction (check both structured LOVER metadata and legacy lovers array)
    let partnerId = null;
    const loverRecord = getPlayerStatusRecord(player, PLAYER_STATUS.LOVER, gameState);
    if (loverRecord?.metadata?.partnerId) {
      partnerId = loverRecord.metadata.partnerId;
    } else if (gameState.lovers && gameState.lovers.length === 2) {
      const [loverA, loverB] = gameState.lovers;
      if (playerId === loverA || playerId === loverB) {
        partnerId = playerId === loverA ? loverB : loverA;
      }
    }
    if (partnerId) {
      const partner = playersMap.get(partnerId);
      if (partner && partner.alive && !visited.has(partnerId)) {
        queue.push({
          playerId: partnerId,
          reason: "heartbreak",
        });
      }
    }

    // 2. Hunter death trigger (per-player check supports multiple Hunters)
    if (player.roleId === "hunter") {
      const hunterState = gameState.roleState?.hunter || {};
      const myShotUsed = hunterState.shotUsedByPlayer
        ? Boolean(hunterState.shotUsedByPlayer[playerId])
        : Boolean(hunterState.shotUsed);
      if (!myShotUsed) {
        pendingDeathTriggers.push({
          type: "hunter",
          hunterId: playerId,
          hunterName: player.name,
        });
      }
    }

    // 2b. Elected Mayor succession trigger (ONLY for mayorOption === "elected", NOT role card!)
    const mayorOption = gameState.mayorOption || "elected";
    const isElectedMayor =
      mayorOption === "elected" &&
      (gameState.mayorPlayerId === playerId ||
        gameState.mayorId === playerId ||
        hasStatus(player, PLAYER_STATUS.ELECTED_MAYOR, gameState));
    if (isElectedMayor) {
      pendingDeathTriggers.push({
        type: "mayor_succession",
        mayorId: playerId,
        mayorName: player.name,
      });
    }

    // 3. Wild Child transformation trigger (supports multiple Wild Children)
    const isRoleModel =
      nextRoleState.wildChild?.fatherId === playerId ||
      Object.values(nextRoleState.wildChild?.fatherByPlayer || {}).includes(playerId) ||
      hasStatus(player, PLAYER_STATUS.ROLE_MODEL, gameState);
    if (isRoleModel) {
      for (const p of playersMap.values()) {
        if (p.roleId === "wildChild" && p.alive && !p.transformed) {
          const myFather =
            nextRoleState.wildChild?.fatherByPlayer?.[p.id] ??
            nextRoleState.wildChild?.fatherId;
          if (!myFather || myFather === playerId) {
            p.team = TEAMS.WEREWOLF;
            p.transformed = true;
            nextRoleState.wildChild.transformed = true;
            transformedTriggers.push({ wildChildId: p.id, roleModelId: playerId });
          }
        }
      }
    }
  }

  let updatedPlayers = gameState.players.map((p) =>
    playersMap.has(p.id) ? playersMap.get(p.id) : p,
  );

  let statusState = {
    ...gameState,
    players: updatedPlayers,
    roleState: nextRoleState,
  };

  for (const trig of transformedTriggers) {
    statusState = addStatus(statusState, trig.wildChildId, {
      type: PLAYER_STATUS.TRANSFORMED,
      sourceRole: "wildChild",
      sourcePlayerId: trig.roleModelId,
    });
  }

  for (const death of confirmedDeaths) {
    statusState = removeStatusesOnDeath(statusState, death.playerId);
  }

  updatedPlayers = statusState.players;

  return {
    updatedPlayers,
    confirmedDeaths,
    pendingDeathTriggers,
    updatedRoleState: nextRoleState,
  };
}

/**
 * Resolves all pending night actions (attacks, protections, heals, poisons).
 */
export function resolveNightDeaths(gameState) {
  const { pendingNightActions } = gameState;
  const initialKills = [];

  const wolfTarget = pendingNightActions?.werewolfTarget;
  const doctorTarget = pendingNightActions?.doctorTarget;
  const witchHealed = pendingNightActions?.witchHeal;
  const witchPoisonTarget = pendingNightActions?.witchPoisonTarget;
  const doctorProtections = pendingNightActions?.doctorProtections || [];
  const witchRevivals = pendingNightActions?.witchRevivals || [];
  const playerNightStatus = pendingNightActions?.playerNightStatus || {};

  // Werewolf attack resolution (skip if wolves chose infection)
  if (wolfTarget && pendingNightActions?.fatherWolfChoice !== "infect" && !pendingNightActions?.fatherWolfInfectionTarget) {
    const wolfVictim = gameState.players?.find((p) => p.id === wolfTarget) || null;
    const isProtected =
      (doctorTarget && doctorTarget === wolfTarget) ||
      doctorProtections.some((p) => p.targetId === wolfTarget) ||
      playerNightStatus[wolfTarget]?.protected ||
      hasStatus(wolfVictim, PLAYER_STATUS.PROTECTED, gameState);

    const isRevived =
      witchHealed ||
      witchRevivals.some((r) => r.targetId === wolfTarget) ||
      playerNightStatus[wolfTarget]?.revived;

    if (!isProtected && !isRevived) {
      initialKills.push({ playerId: wolfTarget, reason: "werewolf" });
    }
  }

  // Witch / Three-Faced poison resolution (supports multiple poisons in one night)
  const poisonTargets = new Set();
  if (witchPoisonTarget) poisonTargets.add(witchPoisonTarget);
  for (const tid of pendingNightActions?.witchPoisonTargets || []) {
    if (tid) poisonTargets.add(tid);
  }
  for (const pid of poisonTargets) {
    if (!initialKills.some((k) => k.playerId === pid)) {
      initialKills.push({ playerId: pid, reason: "witch_poison" });
    }
  }

  // Priest Holy Water / Backlash resolution
  const originalDeaths = pendingNightActions?.originalDeaths || [];
  for (const death of originalDeaths) {
    if (death.reason === "priest_holy_water" || death.reason === "priest_backlash") {
      if (!initialKills.some((k) => k.playerId === death.playerId)) {
        initialKills.push(death);
      }
    }
  }

  return processDeathCascade(initialKills, gameState);
}

/**
 * Resolves a day voting elimination.
 */
export function resolveElimination(gameState, targetId) {
  if (!targetId || targetId === "abstain") {
    return {
      updatedPlayers: gameState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
    };
  }

  return processDeathCascade(
    [{ playerId: targetId, reason: "village_lynch" }],
    gameState,
  );
}

/**
 * Resolves a death trigger elimination (e.g. Hunter shooting a player).
 */
export function resolveDeathTriggerElimination(gameState, targetId, shooterReason = "hunter_shot") {
  if (!targetId) {
    return {
      updatedPlayers: gameState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
    };
  }

  return processDeathCascade(
    [{ playerId: targetId, reason: shooterReason }],
    gameState,
  );
}
