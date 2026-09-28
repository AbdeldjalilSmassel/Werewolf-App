import { GAME_PHASES, ACTION_TYPES } from "./constants.js";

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

  // Ensure actionType matches current active action
  if (
    payload.actionType &&
    payload.actionType !== ACTION_TYPES.PASS &&
    payload.actionType !== actionType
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

  switch (actionType) {
    case ACTION_TYPES.WEREWOLF_KILL: {
      const { targetId } = payload;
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
      const witchState = gameState.roleState?.witch || {};
      const healingRemaining = witchState.healingPotions ?? 1;
      const poisonRemaining = witchState.poisonPotions ?? 1;

      if (heal) {
        if (healingRemaining <= 0) {
          return { valid: false, error: "Witch has no healing potions remaining." };
        }
        if (!gameState.pendingNightActions?.werewolfTarget) {
          return { valid: false, error: "No werewolf victim exists to heal." };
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
      const { targetA, targetB } = payload;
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
    if (!targetId || !livingPlayersMap.has(targetId)) {
      return { valid: false, error: "Hunter must choose a living player to eliminate." };
    }
    return { valid: true };
  }

  return { valid: true };
}
