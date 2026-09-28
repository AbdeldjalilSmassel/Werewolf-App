import {
  GAME_PHASES,
  ACTION_TYPES,
  TIE_BREAKERS,
  WINNERS,
} from "./constants.js";
import { getPlayerTeam, getInvestigativeTeam } from "./roleRegistry.js";
import { getEligibleNightActions } from "./NightOrder.js";
import {
  validateNightAction,
  validateVote,
  validateDeathTrigger,
} from "./ActionValidator.js";
import {
  resolveNightDeaths,
  resolveElimination,
  resolveDeathTriggerElimination,
} from "./DeathSystem.js";
import { resolveVoteResult } from "./VotingSystem.js";
import { checkWinCondition } from "./WinCondition.js";

/**
 * Pure Game Engine State Machine for Werewolf.
 * Encapsulates all gameplay rules, phases, validations, and resolutions.
 */

export function createInitialGameState({ assignments = [], setup = {} }) {
  const players = assignments.map((a, idx) => ({
    id: a.playerId || `player-${idx + 1}`,
    name: a.playerName || `Player ${idx + 1}`,
    roleId: a.roleId,
    team: getPlayerTeam(a),
    alive: a.alive !== false,
    deathReason: null,
    deathPhase: null,
    deathRound: null,
  }));

  return {
    phase: GAME_PHASES.SETUP,
    nightNumber: 0,
    dayNumber: 0,
    players,
    lovers: null,
    mayorPlayerId: null,
    roleState: {
      witch: {
        healingPotions: setup.witchHealingPotions ?? 1,
        poisonPotions: setup.witchPoisonPotions ?? 1,
      },
      doctor: {
        lastProtectedId: null,
      },
      seer: {
        history: [],
      },
      hunter: {
        shotUsed: false,
      },
    },
    currentNightActions: [],
    currentNightActionIndex: 0,
    pendingNightActions: {
      werewolfTarget: null,
      doctorTarget: null,
      witchHeal: false,
      witchPoisonTarget: null,
      seerTarget: null,
      cupidTargets: null,
    },
    nightResults: {
      deaths: [],
      investigation: null,
    },
    dayResults: {
      eliminatedPlayerId: null,
      tally: {},
      deaths: [],
      message: null,
    },
    pendingDeathTriggers: [],
    activeDeathTrigger: null,
    phaseReturnAfterDeathTrigger: null,
    votes: {},
    tieBreaker: setup.tieBreaker || TIE_BREAKERS.NO_ELIMINATION,
    winner: null,
    gameOver: false,
    winReason: null,
  };
}

export function startNight(state) {
  const nextNightNumber = state.nightNumber + 1;
  const nextState = {
    ...state,
    nightNumber: nextNightNumber,
    votes: {},
    dayResults: { eliminatedPlayerId: null, tally: {}, deaths: [], message: null },
    nightResults: { deaths: [], investigation: null },
    pendingNightActions: {
      werewolfTarget: null,
      doctorTarget: null,
      witchHeal: false,
      witchPoisonTarget: null,
      seerTarget: null,
      cupidTargets: null,
    },
  };

  const eligibleActions = getEligibleNightActions(nextState);
  nextState.currentNightActions = eligibleActions;
  nextState.currentNightActionIndex = 0;

  if (eligibleActions.length === 0) {
    return resolveNight(nextState);
  }

  nextState.phase = GAME_PHASES.NIGHT_INTRO;
  return nextState;
}

export function proceedFromNightIntro(state) {
  if (state.phase !== GAME_PHASES.NIGHT_INTRO) return state;

  return {
    ...state,
    phase: GAME_PHASES.NIGHT_ACTION,
    currentNightActionIndex: 0,
  };
}

export function submitNightAction(state, payload = {}) {
  const currentAction = state.currentNightActions[state.currentNightActionIndex];
  const validation = validateNightAction(state, currentAction, payload);

  if (!validation.valid) {
    return { success: false, error: validation.error, state };
  }

  let nextState = {
    ...state,
    roleState: {
      ...state.roleState,
      witch: { ...state.roleState.witch },
      doctor: { ...state.roleState.doctor },
      seer: { ...state.roleState.seer, history: [...state.roleState.seer.history] },
      hunter: { ...state.roleState.hunter },
    },
    pendingNightActions: { ...state.pendingNightActions },
    nightResults: { ...state.nightResults },
  };

  if (payload.actionType !== ACTION_TYPES.PASS) {
    switch (currentAction.actionType) {
      case ACTION_TYPES.WEREWOLF_KILL:
        nextState.pendingNightActions.werewolfTarget = payload.targetId;
        break;

      case ACTION_TYPES.DOCTOR_PROTECT:
        nextState.pendingNightActions.doctorTarget = payload.targetId;
        nextState.roleState.doctor.lastProtectedId = payload.targetId;
        break;

      case ACTION_TYPES.SEER_INVESTIGATE: {
        const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
        const resultTeam = targetPlayer
          ? getInvestigativeTeam(targetPlayer)
          : null;
        const investigation = {
          targetId: payload.targetId,
          targetName: targetPlayer?.name || "",
          targetRole: targetPlayer?.roleId || "",
          resultTeam,
        };
        nextState.nightResults.investigation = investigation;
        nextState.roleState.seer.history.push(investigation);
        nextState.pendingNightActions.seerTarget = payload.targetId;
        break;
      }

      case ACTION_TYPES.WITCH_ACT:
        if (payload.heal) {
          nextState.pendingNightActions.witchHeal = true;
          nextState.roleState.witch.healingPotions = Math.max(
            0,
            nextState.roleState.witch.healingPotions - 1,
          );
        }
        if (payload.poisonTargetId) {
          nextState.pendingNightActions.witchPoisonTarget = payload.poisonTargetId;
          nextState.roleState.witch.poisonPotions = Math.max(
            0,
            nextState.roleState.witch.poisonPotions - 1,
          );
        }
        break;

      case ACTION_TYPES.CUPID_LINK:
        nextState.lovers = [payload.targetA, payload.targetB];
        nextState.pendingNightActions.cupidTargets = [payload.targetA, payload.targetB];
        break;
    }
  }

  const nextIndex = state.currentNightActionIndex + 1;
  if (nextIndex >= state.currentNightActions.length) {
    // All night actions collected -> resolve night
    return { success: true, state: resolveNight(nextState) };
  }

  nextState.currentNightActionIndex = nextIndex;
  return { success: true, state: nextState };
}

export function resolveNight(state) {
  const resolution = resolveNightDeaths(state);
  let nextState = {
    ...state,
    players: resolution.updatedPlayers,
    nightResults: {
      ...state.nightResults,
      deaths: resolution.confirmedDeaths,
    },
    pendingDeathTriggers: resolution.pendingDeathTriggers,
  };

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return {
      ...nextState,
      phase: GAME_PHASES.GAME_OVER,
      gameOver: true,
      winner: win.winner,
      winReason: win.reason,
    };
  }

  if (nextState.pendingDeathTriggers.length > 0) {
    const nextTriggers = [...nextState.pendingDeathTriggers];
    const activeTrigger = nextTriggers.shift();
    return {
      ...nextState,
      phase: GAME_PHASES.DEATH_TRIGGER,
      pendingDeathTriggers: nextTriggers,
      activeDeathTrigger: activeTrigger,
      phaseReturnAfterDeathTrigger: GAME_PHASES.DAYBREAK,
    };
  }

  return {
    ...nextState,
    phase: GAME_PHASES.DAYBREAK,
  };
}

export function proceedToDiscussion(state) {
  if (state.phase !== GAME_PHASES.DAYBREAK) return state;

  return {
    ...state,
    phase: GAME_PHASES.DISCUSSION,
    dayNumber: state.nightNumber,
  };
}

export function proceedToVoting(state) {
  if (state.phase !== GAME_PHASES.DISCUSSION) return state;

  return {
    ...state,
    phase: GAME_PHASES.VOTING,
    votes: {},
  };
}

export function submitVote(state, { voterId, targetId }) {
  const validation = validateVote(state, { voterId, targetId });
  if (!validation.valid) {
    return { success: false, error: validation.error, state };
  }

  return {
    success: true,
    state: {
      ...state,
      votes: {
        ...state.votes,
        [voterId]: targetId,
      },
    },
  };
}

export function resolveVoting(state) {
  const result = resolveVoteResult(state, state.votes, state.tieBreaker);

  let resolution = {
    updatedPlayers: state.players,
    confirmedDeaths: [],
    pendingDeathTriggers: state.pendingDeathTriggers || [],
  };

  if (result.eliminatedPlayerId) {
    resolution = resolveElimination(state, result.eliminatedPlayerId);
  }

  let nextState = {
    ...state,
    players: resolution.updatedPlayers,
    dayResults: {
      eliminatedPlayerId: result.eliminatedPlayerId,
      tally: result.tally,
      deaths: resolution.confirmedDeaths,
      message: result.message,
    },
    pendingDeathTriggers: resolution.pendingDeathTriggers,
  };

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return {
      ...nextState,
      phase: GAME_PHASES.GAME_OVER,
      gameOver: true,
      winner: win.winner,
      winReason: win.reason,
    };
  }

  if (nextState.pendingDeathTriggers.length > 0) {
    const nextTriggers = [...nextState.pendingDeathTriggers];
    const activeTrigger = nextTriggers.shift();
    return {
      ...nextState,
      phase: GAME_PHASES.DEATH_TRIGGER,
      pendingDeathTriggers: nextTriggers,
      activeDeathTrigger: activeTrigger,
      phaseReturnAfterDeathTrigger: GAME_PHASES.VOTE_RESOLUTION,
    };
  }

  return {
    ...nextState,
    phase: GAME_PHASES.VOTE_RESOLUTION,
  };
}

export function submitDeathTrigger(state, payload = {}) {
  const validation = validateDeathTrigger(state, state.activeDeathTrigger, payload);
  if (!validation.valid) {
    return { success: false, error: validation.error, state };
  }

  const { activeDeathTrigger } = state;
  let nextState = { ...state };

  if (activeDeathTrigger.type === "hunter") {
    const resolution = resolveDeathTriggerElimination(
      nextState,
      payload.targetId,
      "hunter_shot",
    );

    nextState.players = resolution.updatedPlayers;
    nextState.roleState = {
      ...nextState.roleState,
      hunter: { ...nextState.roleState.hunter, shotUsed: true },
    };

    // Append deaths to corresponding phase result
    if (state.phaseReturnAfterDeathTrigger === GAME_PHASES.DAYBREAK) {
      nextState.nightResults = {
        ...nextState.nightResults,
        deaths: [...nextState.nightResults.deaths, ...resolution.confirmedDeaths],
      };
    } else {
      nextState.dayResults = {
        ...nextState.dayResults,
        deaths: [...nextState.dayResults.deaths, ...resolution.confirmedDeaths],
      };
    }

    nextState.pendingDeathTriggers = [
      ...nextState.pendingDeathTriggers,
      ...resolution.pendingDeathTriggers,
    ];
  }

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return {
      success: true,
      state: {
        ...nextState,
        activeDeathTrigger: null,
        phase: GAME_PHASES.GAME_OVER,
        gameOver: true,
        winner: win.winner,
        winReason: win.reason,
      },
    };
  }

  // If more triggers are pending
  if (nextState.pendingDeathTriggers.length > 0) {
    const nextTriggers = [...nextState.pendingDeathTriggers];
    const nextActive = nextTriggers.shift();
    return {
      success: true,
      state: {
        ...nextState,
        pendingDeathTriggers: nextTriggers,
        activeDeathTrigger: nextActive,
      },
    };
  }

  return {
    success: true,
    state: {
      ...nextState,
      activeDeathTrigger: null,
      phase: state.phaseReturnAfterDeathTrigger,
    },
  };
}

export function proceedToNextNight(state) {
  if (state.phase !== GAME_PHASES.VOTE_RESOLUTION) return state;
  return startNight(state);
}
