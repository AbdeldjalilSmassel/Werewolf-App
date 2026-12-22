import { GAME_PHASES, GAME_MODES, ACTION_TYPES, TEAMS } from "./constants.js";
import { getPlayerTeam, getPendingWerewolfAttack } from "./roleRegistry.js";
import { isOption2MayorImmune } from "./PlayerStatusSystem.js";

export function validateNightAction(gameState, currentActionDef, payload = {}) {
  if (gameState.phase !== GAME_PHASES.NIGHT_ACTION) {
    return { valid: false, error: "Action rejected: Not in night action phase." };
  }

  if (!currentActionDef) {
    return { valid: false, error: "Action rejected: No active night role." };
  }

  const { roleId, actionType, playerIds } = currentActionDef;
  const livingPlayersMap = new Map(
    gameState.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  // Ensure actors are alive
  const aliveActors = playerIds.filter((id) => livingPlayersMap.has(id));
  if (aliveActors.length === 0) {
    return { valid: false, error: `Action rejected: All players for role ${roleId} are dead.` };
  }

  const isFatherWolfInfectionTurn =
    roleId === "werewolf" && payload.actionType === ACTION_TYPES.FATHER_WOLF_INFECT;

  // Ensure actionType matches current active action
  if (
    payload.actionType &&
    payload.actionType !== ACTION_TYPES.PASS &&
    payload.actionType !== actionType &&
    !isFatherWolfInfectionTurn
  ) {
    return {
      valid: false,
      error: `Action rejected: Expected ${actionType} but got ${payload.actionType}.`,
    };
  }

  // Handle pass
  if (payload.actionType === ACTION_TYPES.PASS) {
    return { valid: true };
  }

  const effectiveActionType = payload.actionType || actionType;

  switch (effectiveActionType) {
    case ACTION_TYPES.WEREWOLF_KILL: {
      const { targetId } = payload;
      if (
        gameState.pendingNightActions?.fatherWolfChoice === "infect" ||
        gameState.pendingNightActions?.fatherWolfInfectionTarget
      ) {
        return { valid: false, error: "Werewolves cannot kill and infect in the same night." };
      }
      if (!targetId) {
        return { valid: false, error: "Werewolves must choose a target or pass." };
      }
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Werewolf target must be a living player." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.SEER_INVESTIGATE: {
      const { targetId } = payload;
      if (!targetId) {
        return { valid: false, error: "Seer must choose a player to investigate." };
      }
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Seer can only investigate living players." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.DOCTOR_PROTECT: {
      const { targetId } = payload;
      if (!targetId) {
        return { valid: false, error: "Doctor must choose a player to protect." };
      }
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Doctor can only protect living players." };
      }
      // Cannot protect same player on consecutive nights
      const lastProtected = gameState.roleState?.doctor?.lastProtectedId;
      if (lastProtected && lastProtected === targetId) {
        return {
          valid: false,
          error: "Doctor cannot protect the same player two nights in a row.",
        };
      }
      return { valid: true };
    }

    case ACTION_TYPES.WITCH_ACT: {
      const { heal, poisonTargetId } = payload;
      if (heal && poisonTargetId) {
        return { valid: false, error: "Witch cannot heal and poison in the same night." };
      }
      const witchState = gameState.roleState?.witch || {};
      const healingRemaining = witchState.healingPotions ?? 1;
      const poisonRemaining = witchState.poisonPotions ?? 1;

      if (heal) {
        if (healingRemaining <= 0) {
          return { valid: false, error: "Witch has no healing potions remaining." };
        }
        if (gameState.gameMode !== GAME_MODES.PASS_AND_PLAY) {
          const { wolfTargetId, hasPendingDeath } = getPendingWerewolfAttack(gameState);
          if (!wolfTargetId || !hasPendingDeath) {
            return { valid: false, error: "No successful werewolf kill exists to heal." };
          }
        }
      }

      if (poisonTargetId) {
        if (poisonRemaining <= 0) {
          return { valid: false, error: "Witch has no poison potions remaining." };
        }
        if (!livingPlayersMap.has(poisonTargetId)) {
          return { valid: false, error: "Witch can only poison living players." };
        }
      }

      return { valid: true };
    }

    case ACTION_TYPES.CUPID_LINK: {
      const targetA = payload.targetA || payload.targets?.[0];
      const targetB = payload.targetB || payload.targets?.[1];
      if (gameState.nightNumber !== 1) {
        return { valid: false, error: "Cupid can only act on Night 1." };
      }
      if (!targetA || !targetB || targetA === targetB) {
        return { valid: false, error: "Cupid must choose two distinct players." };
      }
      if (!livingPlayersMap.has(targetA) || !livingPlayersMap.has(targetB)) {
        return { valid: false, error: "Cupid can only link living players." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.FATHER_WOLF_INFECT: {
      const { targetId } = payload;
      if (
        gameState.pendingNightActions?.werewolfTarget &&
        gameState.pendingNightActions?.fatherWolfChoice !== "infect"
      ) {
        return { valid: false, error: "Werewolves cannot kill and infect in the same night." };
      }
      if (gameState.nightNumber > 2) {
        return { valid: false, error: "Alpha Wolf can only infect on Night 1 or Night 2." };
      }
      if (gameState.roleState?.fatherWolf?.infectionUsed) {
        return { valid: false, error: "Alpha Wolf infection has already been used." };
      }
      if (!targetId || !livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Infection target must be a living player." };
      }
      const targetPlayer = livingPlayersMap.get(targetId);
      if (getPlayerTeam(targetPlayer) === TEAMS.WEREWOLF) {
        return { valid: false, error: "Cannot infect a player who is already a Werewolf." };
      }
      if (isOption2MayorImmune(targetPlayer, gameState)) {
        return { valid: false, error: "The Mayor is immune to infection." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.BLACK_WOLF_SILENCE: {
      const { targetId } = payload;
      if (targetId && !livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Silence target must be a living player." };
      }
      const lastSilenced = gameState.roleState?.blackWolf?.lastSilencedId;
      if (targetId && lastSilenced && targetId === lastSilenced) {
        return { valid: false, error: "Black Wolf cannot silence the same player two nights in a row." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.MYSTIC_INVESTIGATE: {
      const { targetId } = payload;
      if (!targetId || !livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Mystic Wolf must choose a living player to investigate." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.FOX_INVESTIGATE: {
      const foxState = gameState.roleState?.fox || {};
      const uses = foxState.usesRemaining ?? 2;
      if (uses <= 0) {
        return { valid: false, error: "Fox has no investigation uses remaining." };
      }
      const { targets } = payload;
      if (!targets || targets.length !== 3) {
        return { valid: false, error: "Fox must choose three consecutive players." };
      }
      for (const tid of targets) {
        if (!livingPlayersMap.has(tid)) {
          return { valid: false, error: "All three investigated players must be living." };
        }
      }
      const N = gameState.players.length;
      let isConsecutive = false;
      for (let i = 0; i < N; i++) {
        const triple = new Set([
          gameState.players[i].id,
          gameState.players[(i + 1) % N].id,
          gameState.players[(i + 2) % N].id,
        ]);
        if (targets.every((t) => triple.has(t))) {
          isConsecutive = true;
          break;
        }
      }
      if (!isConsecutive) {
        return { valid: false, error: "Fox must choose three consecutive players in seating order." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.BEAR_CHECK: {
      if (gameState.nightNumber !== 1) {
        return { valid: false, error: "Bear danger warning occurs on Night 1 only." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.WILD_CHILD_CHOOSE: {
      const { fatherId } = payload;
      if (gameState.nightNumber !== 1) {
        return { valid: false, error: "Wild Child can only choose a father on Night 1." };
      }
      if (!fatherId || !livingPlayersMap.has(fatherId)) {
        return { valid: false, error: "Wild Child must choose a living player as father." };
      }
      const fatherPlayer = livingPlayersMap.get(fatherId);
      if (getPlayerTeam(fatherPlayer) === TEAMS.WEREWOLF) {
        return { valid: false, error: "Wild Child father cannot be a Werewolf." };
      }
      if (currentActionDef?.playerIds?.includes(fatherId)) {
        return { valid: false, error: "Wild Child cannot choose themselves as father." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.RAVEN_CURSE: {
      const { targetId } = payload;
      if (!targetId || !livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Raven must choose a living player." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.PRIEST_HOLY_WATER: {
      const priestState = gameState.roleState?.priest || {};
      if (priestState.holyWaterUsed) {
        return { valid: false, error: "Priest Holy Water has already been used." };
      }
      const { targetId } = payload;
      if (targetId) {
        if (!livingPlayersMap.has(targetId)) {
          return { valid: false, error: "Priest can only use Holy Water on living players." };
        }
        if (currentActionDef?.playerIds?.includes(targetId)) {
          return { valid: false, error: "Priest cannot use Holy Water on themselves." };
        }
      }
      return { valid: true };
    }

    case ACTION_TYPES.THIEF_STEAL: {
      if (gameState.nightNumber !== 1) {
        return { valid: false, error: "Thief can only steal a role on Night 1." };
      }
      const { targetId } = payload;
      if (!targetId || !livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Thief must choose a living player." };
      }
      if (currentActionDef?.playerIds?.includes(targetId)) {
        return { valid: false, error: "Thief cannot steal their own role." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.DETECTIVE_COMPARE: {
      const targets = Array.isArray(payload.targets) ? payload.targets : [];
      if (targets.length !== 2 || !targets[0] || !targets[1] || targets[0] === targets[1]) {
        return { valid: false, error: "Detective must choose two distinct players." };
      }
      if (!livingPlayersMap.has(targets[0]) || !livingPlayersMap.has(targets[1])) {
        return { valid: false, error: "Detective can only investigate living players." };
      }
      if (currentActionDef?.playerIds?.some((id) => targets.includes(id))) {
        return { valid: false, error: "Detective cannot investigate themselves." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.GUARDIAN_ANGEL_SHIELD: {
      const { targetId } = payload;
      if (!targetId) return { valid: true };
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Guardian Angel can only shield living players." };
      }
      const actorId = payload.actorId || currentActionDef?.playerIds?.[0];
      const gaState = gameState.roleState?.guardianAngel || {};
      const lastShielded =
        (actorId && gaState.lastShieldedByPlayer?.[actorId]) || gaState.lastShieldedId;
      if (lastShielded && lastShielded === targetId) {
        return {
          valid: false,
          error: "Guardian Angel cannot shield the same player two nights in a row.",
        };
      }
      return { valid: true };
    }

    case ACTION_TYPES.FALLEN_ANGEL_CURSE: {
      const { targetId } = payload;
      if (!targetId) return { valid: true };
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "Fallen Angel can only curse living players." };
      }
      const actorId = payload.actorId || currentActionDef?.playerIds?.[0];
      const faState = gameState.roleState?.fallenAngel || {};
      const lastCursed =
        (actorId && faState.lastCursedByPlayer?.[actorId]) || faState.lastCursedId;
      if (lastCursed && lastCursed === targetId) {
        return {
          valid: false,
          error: "Fallen Angel cannot curse the same player two nights in a row.",
        };
      }
      return { valid: true };
    }

    case ACTION_TYPES.WHITE_WOLF_KILL: {
      const { targetId } = payload;
      if (!targetId) return { valid: true };
      const actorId = payload.actorId || currentActionDef?.playerIds?.[0];
      const wwState = gameState.roleState?.whiteWolf || {};
      const used = actorId && wwState.shotUsedByPlayer
        ? Boolean(wwState.shotUsedByPlayer[actorId])
        : Boolean(wwState.shotUsed);
      if (used) {
        return { valid: false, error: "White Wolf has already used their solo strike." };
      }
      if (!livingPlayersMap.has(targetId)) {
        return { valid: false, error: "White Wolf target must be a living player." };
      }
      return { valid: true };
    }

    case ACTION_TYPES.THREE_FACED_CYCLE: {
      const cycleIndex = (gameState.nightNumber - 1) % 3;
      if (cycleIndex === 0) {
        // Doctor
        const { targetId } = payload;
        if (!targetId || !livingPlayersMap.has(targetId)) {
          return { valid: false, error: "Doctor must choose a living player to protect." };
        }
        if (gameState.roleState?.threeFaced?.lastProtectedId === targetId) {
          return { valid: false, error: "Cannot protect the same player two nights in a row." };
        }
      } else if (cycleIndex === 1) {
        // Seer
        const { targetId } = payload;
        if (!targetId || !livingPlayersMap.has(targetId)) {
          return { valid: false, error: "Seer must choose a living player to investigate." };
        }
      } else if (cycleIndex === 2) {
        // Witch
        const { heal, poisonTargetId } = payload;
        if (heal && poisonTargetId) {
          return { valid: false, error: "Cannot heal and poison in the same night." };
        }
        const tfState = gameState.roleState?.threeFaced || {};
        if (heal) {
          if ((tfState.healingPotions ?? 1) <= 0) {
            return { valid: false, error: "No healing potions remaining." };
          }
          if (gameState.gameMode !== GAME_MODES.PASS_AND_PLAY) {
            const { wolfTargetId, hasPendingDeath } = getPendingWerewolfAttack(gameState);
            if (!wolfTargetId || !hasPendingDeath) {
              return { valid: false, error: "No successful werewolf kill exists to heal." };
            }
          }
        }
        if (poisonTargetId) {
          if ((tfState.poisonPotions ?? 1) <= 0) {
            return { valid: false, error: "No poison potions remaining." };
          }
          if (!livingPlayersMap.has(poisonTargetId)) {
            return { valid: false, error: "Can only poison living players." };
          }
        }
      }
      return { valid: true };
    }

    default:
      return { valid: true };
  }
}

export function validateVote(gameState, { voterId, targetId }) {
  if (gameState.phase !== GAME_PHASES.VOTING) {
    return { valid: false, error: "Action rejected: Not in voting phase." };
  }

  const livingPlayersMap = new Map(
    gameState.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  if (!livingPlayersMap.has(voterId)) {
    return { valid: false, error: "Dead players cannot vote." };
  }

  const voter = livingPlayersMap.get(voterId);
  if (
    voter?.revealedFool ||
    gameState.roleState?.fool?.revealedIds?.includes(voterId)
  ) {
    return { valid: false, error: "The revealed Fool has lost the right to vote." };
  }

  const dayNum = gameState.dayNumber || gameState.nightNumber || 1;
  if (dayNum > 1 && (!targetId || targetId === "abstain")) {
    return { valid: false, error: "Abstaining is only allowed on Day 1. Everyone must vote." };
  }

  if (targetId && !livingPlayersMap.has(targetId) && targetId !== "abstain") {
    return { valid: false, error: "Vote target must be a living player." };
  }

  return { valid: true };
}

export function validateDeathTrigger(gameState, activeTrigger, payload = {}) {
  if (gameState.phase !== GAME_PHASES.DEATH_TRIGGER) {
    return { valid: false, error: "Action rejected: Not in death trigger phase." };
  }

  if (!activeTrigger) {
    return { valid: false, error: "No active death trigger." };
  }

  const livingPlayersMap = new Map(
    gameState.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  if (activeTrigger.type === "hunter") {
    const { targetId } = payload;
    if (!targetId) {
      return { valid: false, error: "Hunter must choose a living player to eliminate." };
    }
    if (activeTrigger.hunterId && targetId === activeTrigger.hunterId) {
      return { valid: false, error: "Hunter cannot choose themselves." };
    }
    if (!livingPlayersMap.has(targetId)) {
      return { valid: false, error: "Hunter must choose a living player to eliminate." };
    }
    return { valid: true };
  }

  if (activeTrigger.type === "mayor_succession") {
    const { targetId } = payload;
    if (!targetId) {
      return { valid: false, error: "Please choose a living successor for Mayor." };
    }
    if (activeTrigger.mayorId && targetId === activeTrigger.mayorId) {
      return { valid: false, error: "The dying Mayor cannot choose themselves." };
    }
    if (!livingPlayersMap.has(targetId)) {
      return { valid: false, error: "Successor must be a living player." };
    }
    return { valid: true };
  }

  return { valid: true };
}
