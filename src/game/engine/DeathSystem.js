import { TEAMS } from "./constants.js";
import { checkWinCondition } from "./WinCondition.js";

/**
 * Resolves a list of pending kills through lover links, wild child transformations, and death triggers.
 */
function processDeathCascade(initialKills, gameState) {
  const confirmedDeaths = [];
  const visited = new Set();
  const queue = [...initialKills];
  const pendingDeathTriggers = [...(gameState.pendingDeathTriggers || [])];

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

    // 1. Lover chain reaction
    if (gameState.lovers && gameState.lovers.length === 2) {
      const [loverA, loverB] = gameState.lovers;
      if (playerId === loverA || playerId === loverB) {
        const partnerId = playerId === loverA ? loverB : loverA;
        const partner = playersMap.get(partnerId);
        if (partner && partner.alive && !visited.has(partnerId)) {
          queue.push({
            playerId: partnerId,
            reason: "heartbreak",
          });
        }
      }
    }

    // 2. Hunter death trigger
    if (player.roleId === "hunter") {
      const hunterState = gameState.roleState?.hunter || {};
      if (!hunterState.shotUsed) {
        pendingDeathTriggers.push({
          type: "hunter",
          hunterId: playerId,
          hunterName: player.name,
        });
      }
    }

    // 3. Wild Child transformation trigger
    if (nextRoleState.wildChild?.fatherId === playerId) {
      for (const p of playersMap.values()) {
        if (p.roleId === "wildChild" && p.alive && !p.transformed) {
          p.team = TEAMS.WEREWOLF;
          p.transformed = true;
          nextRoleState.wildChild.transformed = true;
        }
      }
    }
  }

  const updatedPlayers = gameState.players.map((p) =>
    playersMap.has(p.id) ? playersMap.get(p.id) : p,
  );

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
    const isProtected =
      (doctorTarget && doctorTarget === wolfTarget) ||
      doctorProtections.some((p) => p.targetId === wolfTarget) ||
      playerNightStatus[wolfTarget]?.protected;

    const isRevived =
      witchHealed ||
      witchRevivals.some((r) => r.targetId === wolfTarget) ||
      playerNightStatus[wolfTarget]?.revived;

    if (!isProtected && !isRevived) {
      initialKills.push({ playerId: wolfTarget, reason: "werewolf" });
    }
  }

  // Witch poison resolution
  if (witchPoisonTarget) {
    initialKills.push({ playerId: witchPoisonTarget, reason: "witch_poison" });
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
