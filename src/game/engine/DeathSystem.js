import { TEAMS } from "./constants.js";
import { isPlayerWolfTeam } from "./roleRegistry.js";
import { checkWinCondition } from "./WinCondition.js";
import {
  PLAYER_STATUS,
  addStatus,
  getPlayerStatusRecord,
  hasStatus,
  removeStatusesOnDeath,
} from "./PlayerStatusSystem.js";

function isRevealedFoolPlayer(player, gameState) {
  if (!player) return false;
  return Boolean(
    player.revealedFool ||
    hasStatus(player, PLAYER_STATUS.REVEALED_FOOL, gameState) ||
    gameState?.roleState?.fool?.revealedIds?.includes(player.id),
  );
}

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
    noble: { ...(gameState.roleState?.noble || {}) },
  };
  let nobleTriggeredSkipDay = false;
  const blockedFoolDeaths = [];

  while (queue.length > 0) {
    const { playerId, reason } = queue.shift();
    if (!playerId || visited.has(playerId)) continue;

    const player = playersMap.get(playerId);
    if (!player || !player.alive) continue;

    // Fool immunity to non-lynch kills when `foolCanDieToOtherKills` is false
    if (
      reason !== "village_lynch" &&
      gameState.settings?.foolCanDieToOtherKills === false &&
      isRevealedFoolPlayer(player, gameState)
    ) {
      blockedFoolDeaths.push(playerId);
      continue;
    }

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

    // 0. Noble one-time passive: triggers on any night death EXCEPT day lynch
    if (
      player.roleId === "noble" &&
      reason !== "village_lynch" &&
      gameState.phase !== "vote_resolution" &&
      gameState.phase !== "voting" &&
      !nextRoleState.noble.triggered
    ) {
      const isNightDeath =
        gameState.phase === "night_action" ||
        gameState.phase === "night_resolution" ||
        reason === "werewolf" ||
        reason === "white_wolf" ||
        reason === "witch_poison" ||
        reason === "priest_holy_water" ||
        reason === "priest_backlash" ||
        (reason === "heartbreak" && gameState.phase !== "vote_resolution") ||
        (reason === "hunter_shot" && gameState.phase === "night_resolution");
      if (isNightDeath) {
        nextRoleState.noble.triggered = true;
        nextRoleState.noble.skipNextDay = true;
        nobleTriggeredSkipDay = true;
      }
    }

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
    nobleTriggeredSkipDay,
    blockedFoolDeaths,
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
  const guardianAngelTargets = pendingNightActions?.guardianAngelTargets || [];
  const fallenAngelCurseTargets = pendingNightActions?.fallenAngelCurseTargets || [];
  const witchRevivals = pendingNightActions?.witchRevivals || [];
  const playerNightStatus = pendingNightActions?.playerNightStatus || {};

  const isTargetCursed = (targetId) => {
    const victim = gameState.players?.find((p) => p.id === targetId) || null;
    return Boolean(
      fallenAngelCurseTargets.includes(targetId) ||
      playerNightStatus[targetId]?.cursed ||
      hasStatus(victim, PLAYER_STATUS.CURSED, gameState),
    );
  };

  const isTargetShieldedByGA = (targetId) => {
    const victim = gameState.players?.find((p) => p.id === targetId) || null;
    return Boolean(
      guardianAngelTargets.includes(targetId) ||
      playerNightStatus[targetId]?.shielded ||
      hasStatus(victim, PLAYER_STATUS.SHIELDED, gameState),
    );
  };

  // Werewolf attack resolution (skip if wolves chose infection)
  if (wolfTarget && pendingNightActions?.fatherWolfChoice !== "infect" && !pendingNightActions?.fatherWolfInfectionTarget) {
    const wolfVictim = gameState.players?.find((p) => p.id === wolfTarget) || null;
    const isCursed = isTargetCursed(wolfTarget);
    const isProtected =
      !isCursed &&
      ((doctorTarget && doctorTarget === wolfTarget) ||
        doctorProtections.some((p) => p.targetId === wolfTarget) ||
        isTargetShieldedByGA(wolfTarget) ||
        playerNightStatus[wolfTarget]?.protected ||
        hasStatus(wolfVictim, PLAYER_STATUS.PROTECTED, gameState));

    const isRevived =
      !isCursed &&
      (witchHealed ||
        witchRevivals.some((r) => r.targetId === wolfTarget) ||
        playerNightStatus[wolfTarget]?.revived);

    if (!isProtected && !isRevived) {
      initialKills.push({ playerId: wolfTarget, reason: "werewolf" });
    }
  }

  // White Wolf one-time solo strike (blocked by uncursed Guardian Angel shield)
  const whiteWolfTargets = new Set();
  if (pendingNightActions?.whiteWolfTarget) {
    whiteWolfTargets.add(pendingNightActions.whiteWolfTarget);
  }
  for (const tid of pendingNightActions?.whiteWolfTargets || []) {
    if (tid) whiteWolfTargets.add(tid);
  }
  for (const wwid of whiteWolfTargets) {
    const isCursed = isTargetCursed(wwid);
    const isShielded = !isCursed && isTargetShieldedByGA(wwid);
    if (!isShielded && !initialKills.some((k) => k.playerId === wwid)) {
      initialKills.push({ playerId: wwid, reason: "white_wolf" });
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
 * Handles Guardian Angel lynch shield, Fool survival/reveal, Jester solo win,
 * and Hangman extra vote trigger on Werewolf lynch.
 */
export function resolveElimination(gameState, targetId) {
  if (!targetId || targetId === "abstain") {
    return {
      updatedPlayers: gameState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
    };
  }

  const target = gameState.players?.find((p) => p.id === targetId);
  if (!target || !target.alive) {
    return {
      updatedPlayers: gameState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
    };
  }

  // 1. Guardian Angel shield blocks day lynching (carried from last night)
  const activeLynchShields = gameState.roleState?.guardianAngel?.activeLynchShieldIds || [];
  if (activeLynchShields.includes(targetId)) {
    return {
      updatedPlayers: gameState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
      updatedRoleState: gameState.roleState,
      lynchPreventedBy: "guardianAngel",
      protectedPlayerId: targetId,
    };
  }

  // 2. Fool survives village lynch, reveals card, and loses voting rights permanently
  if (target.roleId === "fool" && !isRevealedFoolPlayer(target, gameState)) {
    const prevFoolState = gameState.roleState?.fool || {};
    const nextRevealedIds = Array.from(new Set([...(prevFoolState.revealedIds || []), targetId]));
    const updatedRoleState = {
      ...(gameState.roleState || {}),
      fool: { ...prevFoolState, revealedIds: nextRevealedIds },
    };
    let foolState = {
      ...gameState,
      players: gameState.players.map((p) =>
        p.id === targetId ? { ...p, revealedFool: true } : p,
      ),
      roleState: updatedRoleState,
    };
    foolState = addStatus(foolState, targetId, {
      type: PLAYER_STATUS.REVEALED_FOOL,
      sourceRole: "fool",
      sourcePlayerId: targetId,
    });
    return {
      updatedPlayers: foolState.players,
      confirmedDeaths: [],
      pendingDeathTriggers: gameState.pendingDeathTriggers || [],
      updatedRoleState,
      foolRevealed: true,
      foolPlayerId: targetId,
    };
  }

  // 3. Normal cascade elimination
  const result = processDeathCascade(
    [{ playerId: targetId, reason: "village_lynch" }],
    gameState,
  );

  // 4. Jester immediate solo win if uninfected Jester was lynched
  const jesterWonId =
    target.roleId === "jester" &&
    !target.infected &&
    !hasStatus(target, PLAYER_STATUS.INFECTED, gameState) &&
    result.confirmedDeaths.some((d) => d.playerId === targetId && d.reason === "village_lynch")
      ? targetId
      : null;

  // 5. Hangman bonus vote if a living Hangman is present and a Werewolf was lynched
  const hasLivingHangman = (gameState.players || []).some(
    (p) => p.alive && p.roleId === "hangman" && p.id !== targetId,
  );
  const lynchedWasWolf =
    isPlayerWolfTeam(target) &&
    result.confirmedDeaths.some((d) => d.playerId === targetId && d.reason === "village_lynch");
  const hangmanExtraVoteTriggered = Boolean(hasLivingHangman && lynchedWasWolf && !jesterWonId);

  return {
    ...result,
    jesterWonId,
    hangmanExtraVoteTriggered,
  };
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
