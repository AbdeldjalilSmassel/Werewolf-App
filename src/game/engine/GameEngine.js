import {
  GAME_PHASES,
  ACTION_TYPES,
  TIE_BREAKERS,
  WINNERS,
  GAME_MODES,
  HANDOFF_STAGES,
  TEAMS,
  NIGHT_ACTION_STATUS,
} from "./constants.js";
function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}
import {
  getPlayerTeam,
  getActualTeam,
  getSeerVisibleTeam,
  getFoxVisibleTeam,
  getDetectiveVisibleFaction,
  getMysticVisibleRole,
  getInvestigativeTeam,
  getRoleDefinition,
  isPlayerWolfTeam,
  getPendingWerewolfAttack,
} from "./roleRegistry.js";
import { normalizeGameSettings } from "../settings.js";
import {
  PLAYER_STATUS,
  STATUS_EXPIRATION,
  addStatus,
  removeStatus,
  hasStatus,
  expireStatuses,
  syncGamePlayerStatuses,
  isOption2MayorImmune,
} from "./PlayerStatusSystem.js";
import {
  createInitialNightMemory,
  ensureNightMemoryRound,
  NIGHT_MEMORY_STATUS,
  recordNightMemoryAction,
} from "./NightMemory.js";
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
import { checkWinCondition, computeInitialWolfCount } from "./WinCondition.js";
import { tallyWolfVotes, resolveWolfKillTarget } from "./WolfVoteResolver.js";

export { tallyWolfVotes, resolveWolfKillTarget };

/**
 * Pure Game Engine State Machine for Werewolf.
 * Encapsulates all gameplay rules, phases, validations, and resolutions.
 */

export function createInitialGameState({ assignments = [], setup = {} }) {
  const players = assignments.map((a, idx) => ({
    id: a.playerId || `player-${idx + 1}`,
    name: a.playerName || `Player ${idx + 1}`,
    roleId: a.roleId,
    team: a.team || getPlayerTeam(a),
    alive: a.alive !== false,
    deathReason: a.deathReason || null,
    deathPhase: a.deathPhase || null,
    deathRound: a.deathRound || null,
    infected: Boolean(a.infected),
    secondaryRoleId: a.secondaryRoleId || (a.infected ? "werewolf" : null),
    roles: a.roles || (a.infected ? [a.roleId, "werewolf"] : [a.roleId]),
  }));

  return syncGamePlayerStatuses({
    phase: GAME_PHASES.SETUP,
    mayorOption: setup?.mayorOption || "elected",
    settings: normalizeGameSettings(setup?.settings || {}),
    nightNumber: 0,
    dayNumber: 0,
    nightResolved: false,
    nightCompleted: false,
    initialWolfCount: computeInitialWolfCount(players),
    players,
    lovers: null,
    mayorPlayerId: null,
    mayorId: null,
    revealedMayorId: null,
    mayorElection: null,
    silencedPlayerId: null,
    ravenTargetId: null,
    roleState: {
      witch: {
        healingPotions:
          setup?.witchHealingPotions ??
          setup?.settings?.witchHealingPotions ??
          1,
        poisonPotions:
          setup?.witchPoisonPotions ??
          setup?.settings?.witchPoisonPotions ??
          1,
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
      fatherWolf: {
        infectionUsed: false,
        infectedPlayerId: null,
      },
      blackWolf: {
        lastSilencedId: null,
      },
      mysticWolf: {
        history: [],
      },
      fox: {
        usesRemaining: 2,
        powerLost: false,
        history: [],
      },
      bear: {
        checked: false,
        result: null,
      },
      wildChild: {
        fatherId: null,
        transformed: false,
      },
      mayor: {
        revealed: false,
      },
      raven: {
        targetId: null,
      },
      threeFaced: {
        lastProtectedId: null,
        healingPotions:
          setup?.threeFacedHealingPotions ??
          setup?.settings?.threeFacedHealingPotions ??
          1,
        poisonPotions:
          setup?.threeFacedPoisonPotions ??
          setup?.settings?.threeFacedPoisonPotions ??
          1,
      },
      priest: {
        holyWaterUsed: false,
      },
      detective: {
        history: [],
      },
      thief: {
        stolenRoleId: null,
        victimId: null,
        victimName: null,
        notified: false,
      },
      fool: {
        revealedIds: [],
      },
      guardianAngel: {
        lastShieldedId: null,
        lastShieldedByPlayer: {},
        activeLynchShieldIds: [],
        fellPlayers: [],
        shieldedTonightByPlayer: {},
      },
      fallenAngel: {
        lastCursedId: null,
        lastCursedByPlayer: {},
      },
      whiteWolf: {
        shotUsed: false,
        shotUsedByPlayer: {},
      },
      hangman: {
        extraVoteActive: false,
        bonusVotesTriggered: 0,
      },
      noble: {
        triggered: false,
        skipNextDay: false,
      },
    },
    currentNightActions: [],
    currentNightActionIndex: 0,
    pendingNightActions: {
      werewolfTarget: null,
      wolfVotes: [],
      doctorTarget: null,
      witchHeal: false,
      witchPoisonTarget: null,
      witchPoisonTargets: [],
      seerTarget: null,
      cupidTargets: null,
      guardianAngelTargets: [],
      fallenAngelCurseTargets: [],
      whiteWolfTarget: null,
      whiteWolfTargets: [],
      detectiveTargets: null,
      thiefTargetId: null,
      originalDeaths: [],
      witchRevivals: [],
      doctorProtections: [],
      playerNightStatus: {},
    },
    nightResults: {
      deaths: [],
      investigation: null,
    },
    nightMemory: createInitialNightMemory(),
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
    tieBreaker:
      setup.tieBreaker ||
      setup.settings?.voteTiePolicy ||
      TIE_BREAKERS.NO_ELIMINATION,
    gameMode: setup.gameMode || GAME_MODES.NARRATOR,
    passPlay: {
      handoffQueue: [],
      handoffIndex: 0,
      handoffStage: HANDOFF_STAGES.HANDOFF,
    },
    winner: null,
    gameOver: false,
    winReason: null,
    jesterWonId: null,
    hangmanExtraVotePending: false,
  });
}

/**
 * Generates a randomized turn order for Pass & Play night phase.
 * Preserves role-specific sequences (Cupid night 1 -> Wolves -> other living roles).
 */
export function generateNightHandoffQueue(gameState, shuffleFn = shuffle) {
  const livingPlayers = gameState.players.filter((p) => p.alive);
  const isNight1 = (gameState.nightNumber || 1) === 1;

  const cupidPlayers = isNight1
    ? livingPlayers.filter((p) => p.roleId === "cupid")
    : [];
  const nonCupidLiving = livingPlayers.filter(
    (p) => !isNight1 || p.roleId !== "cupid",
  );

  const livingWolves = nonCupidLiving.filter(
    (p) => getActualTeam(p) === TEAMS.WEREWOLF,
  );
  const otherLiving = nonCupidLiving.filter(
    (p) => getActualTeam(p) !== TEAMS.WEREWOLF,
  );

  const canFatherInfect =
    (gameState.nightNumber || 1) <= 2 &&
    !gameState.roleState?.fatherWolf?.infectionUsed;

  let wolfHandoff = [];
  if (canFatherInfect) {
    const fatherWolf = livingWolves.find((p) => p.roleId === "fatherWolf");
    const restWolves = livingWolves.filter((p) => p.roleId !== "fatherWolf");
    wolfHandoff = [
      ...(fatherWolf ? [fatherWolf.id] : []),
      ...shuffleFn(restWolves.map((p) => p.id)),
    ];
  } else {
    wolfHandoff = shuffleFn(livingWolves.map((p) => p.id));
  }

  return [
    ...shuffleFn(cupidPlayers.map((p) => p.id)),
    ...wolfHandoff,
    ...shuffleFn(otherLiving.map((p) => p.id)),
  ];
}

export function generateVotingHandoffQueue(gameState, shuffleFn = shuffle) {
  const revealedFools = new Set(gameState.roleState?.fool?.revealedIds || []);
  const livingPlayers = gameState.players.filter(
    (p) => p.alive && !p.revealedFool && !revealedFools.has(p.id),
  );
  return shuffleFn(livingPlayers.map((p) => p.id));
}

export function generateMayorHandoffQueue(gameState, shuffleFn = shuffle) {
  const livingPlayers = gameState.players.filter((p) => p.alive);
  return shuffleFn(livingPlayers.map((p) => p.id));
}

export function isNightInProgress(state) {
  if (!state) return false;
  return (
    (state.phase === GAME_PHASES.NIGHT_INTRO || state.phase === GAME_PHASES.NIGHT_ACTION) &&
    !state.nightResolved &&
    !state.gameOver
  );
}

export function isNightResolved(state) {
  if (!state) return false;
  return Boolean(
    state.nightResolved ||
    state.nightCompleted ||
    state.phase === GAME_PHASES.DAYBREAK
  );
}

export function startNight(state, options = {}) {
  // If the current night is already in progress and not resolved, do NOT increment nightNumber
  if (
    (state.phase === GAME_PHASES.NIGHT_ACTION || state.phase === GAME_PHASES.NIGHT_INTRO) &&
    !state.nightResolved &&
    state.nightNumber > 0
  ) {
    return state;
  }

  const nextNightNumber = state.nightNumber + 1;
  let nextState = {
    ...state,
    nightNumber: nextNightNumber,
    nightResolved: false,
    nightCompleted: false,
    silencedPlayerId: null,
    votes: {},
    voteRevoteUsed: false,
    voteRevoteCandidates: null,
    dayResults: { eliminatedPlayerId: null, tally: {}, deaths: [], message: null },
    nightResults: { deaths: [], investigation: null, detectiveResult: null, infectionOccurred: false, nobleSkipDay: false },
    hangmanExtraVotePending: false,
    roleState: {
      ...state.roleState,
      guardianAngel: {
        ...(state.roleState?.guardianAngel || {}),
        activeLynchShieldIds: [],
        shieldedTonightByPlayer: {},
      },
      hangman: {
        ...(state.roleState?.hangman || {}),
        extraVoteActive: false,
      },
      noble: {
        ...(state.roleState?.noble || {}),
        skipNextDay: false,
      },
    },
    pendingNightActions: {
      werewolfTarget: null,
      fatherWolfChoice: null,
      fatherWolfDeferredInfect: false,
      fatherWolfDeferredTargetId: null,
      fatherWolfInfectionTarget: null,
      wolfVotes: [],
      doctorTarget: null,
      witchHeal: false,
      witchHealActor: null,
      witchPoisonTarget: null,
      witchPoisonTargets: [],
      seerTarget: null,
      cupidTargets: null,
      blackWolfTarget: null,
      mysticWolfTarget: null,
      foxTargets: null,
      wildChildFatherId: null,
      ravenTarget: null,
      guardianAngelTargets: [],
      fallenAngelCurseTargets: [],
      whiteWolfTarget: null,
      whiteWolfTargets: [],
      detectiveTargets: null,
      thiefTargetId: null,
      originalDeaths: [],
      witchRevivals: [],
      doctorProtections: [],
      playerNightStatus: {},
    },
  };

  nextState = expireStatuses(nextState, STATUS_EXPIRATION.DAY_TO_NIGHT);
  nextState = ensureNightMemoryRound(nextState, nextNightNumber);

  // If Pass & Play mode: queue all living players in randomized order for the night
  if (state.gameMode === GAME_MODES.PASS_AND_PLAY) {
    const queue =
      options.handoffQueue ||
      generateNightHandoffQueue(nextState, options.shuffleFn || shuffle);
    nextState.passPlay = {
      handoffQueue: queue,
      handoffIndex: 0,
      handoffStage: HANDOFF_STAGES.HANDOFF,
    };
    nextState.phase = GAME_PHASES.NIGHT_ACTION;
    return syncGamePlayerStatuses(nextState);
  }

  const eligibleActions = getEligibleNightActions(nextState).map((action) => ({
    ...action,
    status: NIGHT_ACTION_STATUS.NOT_STARTED,
  }));
  nextState.currentNightActions = eligibleActions;
  nextState.currentNightActionIndex = 0;
  nextState.nightPhase = eligibleActions[0]?.phaseKey || (nextState.nightNumber === 1 ? "phase_1" : "phase_2");

  if (eligibleActions.length === 0) {
    return resolveNight(nextState);
  }

  nextState.phase = GAME_PHASES.NIGHT_INTRO;
  return syncGamePlayerStatuses(nextState);
}

export function proceedFromNightIntro(state) {
  if (state.phase !== GAME_PHASES.NIGHT_INTRO) return state;

  const updatedActions = (state.currentNightActions || []).map((action, idx) =>
    idx === 0 && (!action.status || action.status === NIGHT_ACTION_STATUS.NOT_STARTED)
      ? { ...action, status: NIGHT_ACTION_STATUS.IN_PROGRESS }
      : action,
  );

  return {
    ...state,
    phase: GAME_PHASES.NIGHT_ACTION,
    currentNightActionIndex: 0,
    currentNightActions: updatedActions,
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
    players: state.players.map((p) => ({ ...p })),
    roleState: {
      ...state.roleState,
      witch: { ...state.roleState?.witch },
      doctor: { ...state.roleState?.doctor },
      seer: { ...state.roleState?.seer, history: [...(state.roleState?.seer?.history || [])] },
      hunter: { ...state.roleState?.hunter },
      fatherWolf: { ...state.roleState?.fatherWolf },
      blackWolf: { ...state.roleState?.blackWolf },
      mysticWolf: { ...state.roleState?.mysticWolf, history: [...(state.roleState?.mysticWolf?.history || [])] },
      fox: { ...state.roleState?.fox, history: [...(state.roleState?.fox?.history || [])] },
      bear: { ...state.roleState?.bear },
      wildChild: { ...state.roleState?.wildChild },
      raven: { ...state.roleState?.raven },
      threeFaced: { ...state.roleState?.threeFaced },
      priest: { ...(state.roleState?.priest || { holyWaterUsed: false }) },
      detective: { ...(state.roleState?.detective || {}), history: [...(state.roleState?.detective?.history || [])] },
      thief: { ...(state.roleState?.thief || {}) },
      fool: { ...(state.roleState?.fool || {}), revealedIds: [...(state.roleState?.fool?.revealedIds || [])] },
      guardianAngel: {
        ...(state.roleState?.guardianAngel || {}),
        lastShieldedByPlayer: { ...(state.roleState?.guardianAngel?.lastShieldedByPlayer || {}) },
        activeLynchShieldIds: [...(state.roleState?.guardianAngel?.activeLynchShieldIds || [])],
        fellPlayers: [...(state.roleState?.guardianAngel?.fellPlayers || [])],
        shieldedTonightByPlayer: { ...(state.roleState?.guardianAngel?.shieldedTonightByPlayer || {}) },
      },
      fallenAngel: {
        ...(state.roleState?.fallenAngel || {}),
        lastCursedByPlayer: { ...(state.roleState?.fallenAngel?.lastCursedByPlayer || {}) },
      },
      whiteWolf: {
        ...(state.roleState?.whiteWolf || {}),
        shotUsedByPlayer: { ...(state.roleState?.whiteWolf?.shotUsedByPlayer || {}) },
      },
      hangman: { ...(state.roleState?.hangman || {}) },
      noble: { ...(state.roleState?.noble || {}) },
    },
    pendingNightActions: {
      ...state.pendingNightActions,
      wolfVotes: [...(state.pendingNightActions?.wolfVotes || [])],
      originalDeaths: [...(state.pendingNightActions?.originalDeaths || [])],
      witchRevivals: [...(state.pendingNightActions?.witchRevivals || [])],
      witchPoisonTargets: [...(state.pendingNightActions?.witchPoisonTargets || [])],
      doctorProtections: [...(state.pendingNightActions?.doctorProtections || [])],
      guardianAngelTargets: [...(state.pendingNightActions?.guardianAngelTargets || [])],
      fallenAngelCurseTargets: [...(state.pendingNightActions?.fallenAngelCurseTargets || [])],
      whiteWolfTargets: [...(state.pendingNightActions?.whiteWolfTargets || [])],
      playerNightStatus: { ...(state.pendingNightActions?.playerNightStatus || {}) },
    },
    nightResults: { ...state.nightResults },
  };

  const effectiveActionType = payload.actionType || currentAction.actionType;
  if (payload.actionType !== ACTION_TYPES.PASS) {
    switch (effectiveActionType) {
      case ACTION_TYPES.WEREWOLF_KILL: {
        nextState.pendingNightActions.werewolfTarget = payload.targetId;
        nextState.pendingNightActions.fatherWolfChoice = "kill";
        nextState.pendingNightActions.fatherWolfInfectionTarget = null;
        if (payload.wolfVotes) {
          nextState.pendingNightActions.wolfVotes = [...payload.wolfVotes];
        } else if (payload.targetId) {
          nextState.pendingNightActions.wolfVotes = [
            {
              wolfId: payload.wolfId || "wolf",
              wolfName: payload.wolfName || "Werewolf",
              targetId: payload.targetId,
              targetName:
                nextState.players.find((p) => p.id === payload.targetId)?.name || "",
              message: payload.message || "",
              voteWeight: payload.voteWeight ?? 1,
            },
          ];
        }
        nextState.pendingNightActions.originalDeaths = [
          ...nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf"),
          { playerId: payload.targetId, reason: "werewolf" },
        ];
        const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
        nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
          ...prevStatus,
          attacked: true,
          attackReason: "werewolf",
          isAlive: !!prevStatus.revived || !!prevStatus.protected,
        };
        break;
      }

      case ACTION_TYPES.DOCTOR_PROTECT: {
        nextState.pendingNightActions.doctorTarget = payload.targetId;
        nextState.roleState.doctor.lastProtectedId = payload.targetId;
        if (!nextState.pendingNightActions.doctorProtections.some((p) => p.targetId === payload.targetId)) {
          nextState.pendingNightActions.doctorProtections.push({ targetId: payload.targetId });
        }
        const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
        nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
          ...prevStatus,
          protected: true,
          isAlive: true,
        };
        nextState = addStatus(nextState, payload.targetId, {
          type: PLAYER_STATUS.PROTECTED,
          sourceRole: "doctor",
          sourcePlayerId: currentAction?.playerIds?.[0] || null,
        });
        break;
      }

      case ACTION_TYPES.SEER_INVESTIGATE: {
        const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
        const resultTeam = targetPlayer
          ? getSeerVisibleTeam(targetPlayer)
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

      case ACTION_TYPES.WITCH_ACT: {
        if (payload.heal && payload.poisonTargetId) {
          return { success: false, error: "Witch cannot heal and poison in the same night.", state };
        }
        if (payload.heal) {
          nextState.pendingNightActions.witchPoisonTarget = null;
          const targetId = nextState.pendingNightActions.werewolfTarget;
          nextState.pendingNightActions.witchHeal = true;
          if (!nextState.pendingNightActions.witchRevivals.some((r) => r.targetId === targetId)) {
            nextState.pendingNightActions.witchRevivals.push({ targetId });
            nextState.roleState.witch.healingPotions = Math.max(
              0,
              nextState.roleState.witch.healingPotions - 1,
            );
          }
          if (targetId) {
            const prevStatus = nextState.pendingNightActions.playerNightStatus[targetId] || {};
            nextState.pendingNightActions.playerNightStatus[targetId] = {
              ...prevStatus,
              revived: true,
              isAlive: true,
            };
          }
        }
        else if (payload.poisonTargetId) {
          nextState.pendingNightActions.witchHeal = false;
          nextState.pendingNightActions.witchPoisonTarget = payload.poisonTargetId;
          if (!nextState.pendingNightActions.witchPoisonTargets.includes(payload.poisonTargetId)) {
            nextState.pendingNightActions.witchPoisonTargets.push(payload.poisonTargetId);
          }
          nextState.roleState.witch.poisonPotions = Math.max(
            0,
            nextState.roleState.witch.poisonPotions - 1,
          );
          const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] || {};
          nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] = {
            ...prevStatus,
            poisoned: true,
            isAlive: false,
          };
        }
        break;
      }

      case ACTION_TYPES.CUPID_LINK: {
        const targetA = payload.targetA || payload.targets?.[0];
        const targetB = payload.targetB || payload.targets?.[1];
        nextState.lovers = [targetA, targetB];
        nextState.pendingNightActions.cupidTargets = [targetA, targetB];
        const cupidId = currentAction?.playerIds?.[0] || null;
        if (targetA && targetB) {
          nextState = addStatus(nextState, targetA, {
            type: PLAYER_STATUS.LOVER,
            sourceRole: "cupid",
            sourcePlayerId: cupidId,
            metadata: { partnerId: targetB },
          });
          nextState = addStatus(nextState, targetB, {
            type: PLAYER_STATUS.LOVER,
            sourceRole: "cupid",
            sourcePlayerId: cupidId,
            metadata: { partnerId: targetA },
          });
        }
        break;
      }

      case ACTION_TYPES.FATHER_WOLF_INFECT: {
        const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
        if (targetPlayer && !isOption2MayorImmune(targetPlayer, nextState)) {
          const isCursed =
            nextState.pendingNightActions.fallenAngelCurseTargets.includes(payload.targetId) ||
            Boolean(nextState.pendingNightActions.playerNightStatus[payload.targetId]?.cursed) ||
            hasStatus(targetPlayer, PLAYER_STATUS.CURSED, nextState);
          const isProtected =
            !isCursed &&
            (nextState.pendingNightActions.doctorTarget === payload.targetId ||
              nextState.pendingNightActions.doctorProtections.some(
                (p) => p.targetId === payload.targetId,
              ) ||
              nextState.pendingNightActions.guardianAngelTargets.includes(payload.targetId) ||
              Boolean(nextState.pendingNightActions.playerNightStatus[payload.targetId]?.protected) ||
              Boolean(nextState.pendingNightActions.playerNightStatus[payload.targetId]?.shielded) ||
              hasStatus(targetPlayer, PLAYER_STATUS.PROTECTED, nextState) ||
              hasStatus(targetPlayer, PLAYER_STATUS.SHIELDED, nextState));

          nextState.roleState.fatherWolf.infectionUsed = true;
          nextState.pendingNightActions.wolfVotes = [];

          if (isProtected) {
            // Doctor / Guardian Angel protection BLOCKS Alpha Wolf infection (ability still consumed)
            nextState.pendingNightActions.fatherWolfChoice = "infect";
            nextState.pendingNightActions.fatherWolfInfectionTarget = null;
            nextState.pendingNightActions.werewolfTarget = null;
            nextState.pendingNightActions.originalDeaths =
              nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf");
          } else if (
            targetPlayer.roleId === "priest" &&
            (nextState.settings?.priestAlphaInteraction || "target_dies") === "target_dies"
          ) {
            // Priest dies instead of turning into a Werewolf
            nextState.pendingNightActions.fatherWolfChoice = "kill";
            nextState.pendingNightActions.fatherWolfInfectionTarget = null;
            nextState.pendingNightActions.werewolfTarget = targetPlayer.id;
            nextState.pendingNightActions.originalDeaths = [
              ...nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf"),
              { playerId: targetPlayer.id, reason: "werewolf" },
            ];
          } else {
            targetPlayer.infected = true;
            targetPlayer.team = TEAMS.WEREWOLF;
            targetPlayer.secondaryRoleId = "werewolf";
            targetPlayer.roles = Array.from(new Set([targetPlayer.roleId, "werewolf"]));
            nextState = addStatus(nextState, payload.targetId, {
              type: PLAYER_STATUS.INFECTED,
              sourceRole: "fatherWolf",
              sourcePlayerId: currentAction?.playerIds?.[0] || null,
            });
            nextState.roleState.fatherWolf.infectedPlayerId = payload.targetId;
            nextState.pendingNightActions.fatherWolfChoice = "infect";
            nextState.pendingNightActions.fatherWolfInfectionTarget = payload.targetId;
            nextState.pendingNightActions.werewolfTarget = null;
            nextState.pendingNightActions.originalDeaths =
              nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf");
          }
        }
        break;
      }

      case ACTION_TYPES.BLACK_WOLF_SILENCE: {
        if (payload.targetId) {
          nextState.silencedPlayerId = payload.targetId;
          nextState.roleState.blackWolf.lastSilencedId = payload.targetId;
          nextState.pendingNightActions.blackWolfTarget = payload.targetId;
          nextState = addStatus(nextState, payload.targetId, {
            type: PLAYER_STATUS.SILENCED,
            sourceRole: "blackWolf",
            sourcePlayerId: currentAction?.playerIds?.[0] || null,
          });
        }
        break;
      }

      case ACTION_TYPES.MYSTIC_INVESTIGATE: {
        const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
        if (targetPlayer) {
          const visibleRole = getMysticVisibleRole(targetPlayer);
          const investigation = {
            targetId: payload.targetId,
            targetName: targetPlayer.name,
            targetRole: visibleRole,
            resultRole: visibleRole,
          };
          nextState.nightResults.mysticInvestigation = investigation;
          nextState.roleState.mysticWolf.history.push(investigation);
          nextState.pendingNightActions.mysticWolfTarget = payload.targetId;
        }
        break;
      }

      case ACTION_TYPES.FOX_INVESTIGATE: {
        if (payload.targets && payload.targets.length === 3) {
          const foxUses = nextState.roleState.fox?.usesRemaining ?? 2;
          if (foxUses > 0) {
            const hasWolf = payload.targets.some((tid) => {
              const p = nextState.players.find((pl) => pl.id === tid);
              return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
            });
            const result = hasWolf ? "wolf_detected" : "all_innocent";
            const usesRemaining = hasWolf ? 0 : Math.max(0, foxUses - 1);
            const investigation = { targets: payload.targets, result };
            nextState.roleState.fox = {
              usesRemaining,
              powerLost: Boolean(nextState.roleState.fox?.powerLost || hasWolf),
              history: [...(nextState.roleState.fox.history || []), investigation],
            };
            nextState.nightResults.foxResult = investigation;
          }
        }
        break;
      }

      case ACTION_TYPES.BEAR_CHECK: {
        if (nextState.nightNumber === 1) {
          const bearPlayer = nextState.players.find((p) => p.roleId === "bear");
          if (bearPlayer) {
            const bearIndex = nextState.players.findIndex((p) => p.id === bearPlayer.id);
            const N = nextState.players.length;
            const left = nextState.players[(bearIndex - 1 + N) % N];
            const right = nextState.players[(bearIndex + 1) % N];
            const isDanger =
              getSeerVisibleTeam(left) === TEAMS.WEREWOLF ||
              getSeerVisibleTeam(right) === TEAMS.WEREWOLF;
            const result = isDanger ? "danger" : "safe";
            nextState.roleState.bear = { checked: true, result };
            nextState.nightResults.bearResult = result;
          }
        }
        break;
      }

      case ACTION_TYPES.WILD_CHILD_CHOOSE: {
        if (payload.fatherId) {
          nextState.roleState.wildChild.fatherId = payload.fatherId;
          nextState.pendingNightActions.wildChildFatherId = payload.fatherId;
          nextState = addStatus(nextState, payload.fatherId, {
            type: PLAYER_STATUS.ROLE_MODEL,
            sourceRole: "wildChild",
            sourcePlayerId: currentAction?.playerIds?.[0] || null,
          });
        }
        break;
      }

      case ACTION_TYPES.RAVEN_CURSE: {
        if (payload.targetId) {
          nextState.ravenTargetId = payload.targetId;
          nextState.roleState.raven.targetId = payload.targetId;
          nextState.pendingNightActions.ravenTarget = payload.targetId;
          nextState = addStatus(nextState, payload.targetId, {
            type: PLAYER_STATUS.MARKED,
            sourceRole: "raven",
            sourcePlayerId: currentAction?.playerIds?.[0] || null,
          });
        }
        break;
      }

      case ACTION_TYPES.PRIEST_HOLY_WATER: {
        if (payload.targetId) {
          nextState.pendingNightActions.priestTarget = payload.targetId;
          nextState.roleState.priest.holyWaterUsed = true;
          const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
          const priestId = payload.actorId || currentAction?.playerIds?.[0];
          const priestPlayer =
            nextState.players.find((p) => p.id === priestId && p.alive) ||
            nextState.players.find((p) => p.roleId === "priest" && p.alive);
          if (targetPlayer) {
            const priestInfected = Boolean(
              priestPlayer &&
                (priestPlayer.infected ||
                  hasStatus(priestPlayer, PLAYER_STATUS.INFECTED, nextState)),
            );
            const infectedTonight =
              nextState.pendingNightActions.fatherWolfInfectionTarget === targetPlayer.id;
            let targetDies = false;
            if (priestInfected) {
              // Infected Priest's Holy Water flips: kills uninfected important roles
              const importantRoles =
                nextState.settings?.infectedPriestImportantRoles || ["doctor", "witch", "seer"];
              const targetInfected = Boolean(
                targetPlayer.infected ||
                  hasStatus(targetPlayer, PLAYER_STATUS.INFECTED, nextState),
              );
              targetDies = importantRoles.includes(targetPlayer.roleId) && !targetInfected;
            } else if (
              infectedTonight &&
              (nextState.settings?.priestAlphaInteraction || "target_dies") === "target_wolf"
            ) {
              targetDies = false;
            } else {
              targetDies = isPlayerWolfTeam(targetPlayer);
            }

            if (targetDies) {
              if (!nextState.pendingNightActions.originalDeaths.some((d) => d.playerId === targetPlayer.id)) {
                nextState.pendingNightActions.originalDeaths.push({
                  playerId: targetPlayer.id,
                  reason: "priest_holy_water",
                });
              }
            } else if (priestPlayer) {
              if (!nextState.pendingNightActions.originalDeaths.some((d) => d.playerId === priestPlayer.id)) {
                nextState.pendingNightActions.originalDeaths.push({
                  playerId: priestPlayer.id,
                  reason: "priest_backlash",
                });
              }
            }
          }
        }
        break;
      }

      case ACTION_TYPES.THREE_FACED_CYCLE: {
        const cycleIndex = (nextState.nightNumber - 1) % 3;
        if (cycleIndex === 0 && payload.targetId) {
          // Doctor
          nextState.pendingNightActions.doctorTarget = payload.targetId;
          nextState.roleState.threeFaced.lastProtectedId = payload.targetId;
          if (!nextState.pendingNightActions.doctorProtections.some((p) => p.targetId === payload.targetId)) {
            nextState.pendingNightActions.doctorProtections.push({ targetId: payload.targetId });
          }
          const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
          nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
            ...prevStatus,
            protected: true,
            isAlive: true,
          };
          nextState = addStatus(nextState, payload.targetId, {
            type: PLAYER_STATUS.PROTECTED,
            sourceRole: "threeFaced",
            sourcePlayerId: currentAction?.playerIds?.[0] || null,
          });
        } else if (cycleIndex === 1 && payload.targetId) {
          // Seer
          const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
          const resultTeam = targetPlayer ? getSeerVisibleTeam(targetPlayer) : null;
          const investigation = {
            targetId: payload.targetId,
            targetName: targetPlayer?.name || "",
            targetRole: targetPlayer?.roleId || "",
            resultTeam,
          };
          nextState.nightResults.investigation = investigation;
          nextState.pendingNightActions.seerTarget = payload.targetId;
        } else if (cycleIndex === 2) {
          // Witch
          if (payload.heal && payload.poisonTargetId) {
            return { success: false, error: "Cannot heal and poison in the same night.", state };
          }
          if (payload.heal && (nextState.roleState.threeFaced.healingPotions ?? 1) > 0) {
            nextState.pendingNightActions.witchPoisonTarget = null;
            const targetId = nextState.pendingNightActions.werewolfTarget;
            nextState.pendingNightActions.witchHeal = true;
            if (!nextState.pendingNightActions.witchRevivals.some((r) => r.targetId === targetId)) {
              nextState.pendingNightActions.witchRevivals.push({ targetId });
              nextState.roleState.threeFaced.healingPotions = Math.max(
                0,
                nextState.roleState.threeFaced.healingPotions - 1,
              );
            }
            if (targetId) {
              const prevStatus = nextState.pendingNightActions.playerNightStatus[targetId] || {};
              nextState.pendingNightActions.playerNightStatus[targetId] = {
                ...prevStatus,
                revived: true,
                isAlive: true,
              };
            }
          }
          else if (payload.poisonTargetId && (nextState.roleState.threeFaced.poisonPotions ?? 1) > 0) {
            nextState.pendingNightActions.witchHeal = false;
            nextState.pendingNightActions.witchPoisonTarget = payload.poisonTargetId;
            if (!nextState.pendingNightActions.witchPoisonTargets.includes(payload.poisonTargetId)) {
              nextState.pendingNightActions.witchPoisonTargets.push(payload.poisonTargetId);
            }
            nextState.roleState.threeFaced.poisonPotions = Math.max(
              0,
              nextState.roleState.threeFaced.poisonPotions - 1,
            );
            const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] || {};
            nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] = {
              ...prevStatus,
              poisoned: true,
              isAlive: false,
            };
          }
        }
        break;
      }

      case ACTION_TYPES.THIEF_STEAL: {
        const thiefId = currentAction?.playerIds?.[0];
        const victimId = payload.targetId;
        const thiefPlayer = nextState.players.find((p) => p.id === thiefId);
        const victimPlayer = nextState.players.find((p) => p.id === victimId);
        if (thiefPlayer && victimPlayer) {
          const stolenRoleId = victimPlayer.roleId;
          const stolenTeam = getActualTeam(victimPlayer);
          thiefPlayer.originalRoleId = thiefPlayer.originalRoleId || "thief";
          thiefPlayer.roleId = stolenRoleId;
          thiefPlayer.team = stolenTeam;
          thiefPlayer.roles = [stolenRoleId];
          victimPlayer.roleId = "villager";
          victimPlayer.team = TEAMS.VILLAGE;
          victimPlayer.roles = ["villager"];
          victimPlayer.roleStolen = true;
          nextState = addStatus(nextState, victimId, {
            type: PLAYER_STATUS.STOLEN_ROLE,
            sourceRole: "thief",
            sourcePlayerId: thiefId,
          });
          nextState.roleState.thief = {
            thiefId,
            stolenRoleId,
            victimId,
            victimName: victimPlayer.name,
            notified: true,
          };
          nextState.pendingNightActions.thiefTargetId = victimId;
          nextState.nightResults.thiefNotification = {
            victimId,
            victimName: victimPlayer.name,
            stolenRoleId,
          };
          // Rebuild remaining Night 1 actions so the Thief acts as their stolen role starting now
          const completedActions = nextState.currentNightActions.slice(
            0,
            state.currentNightActionIndex + 1,
          );
          const completedRoleIds = new Set(completedActions.map((a) => a.roleId));
          const refreshed = getEligibleNightActions(nextState)
            .filter((a) => !completedRoleIds.has(a.roleId))
            .map((a) => ({ ...a, status: NIGHT_ACTION_STATUS.NOT_STARTED }));
          nextState.currentNightActions = [...completedActions, ...refreshed];
        }
        break;
      }

      case ACTION_TYPES.DETECTIVE_COMPARE: {
        const targets = Array.isArray(payload.targets) ? payload.targets : [];
        if (targets.length === 2) {
          const pA = nextState.players.find((p) => p.id === targets[0]);
          const pB = nextState.players.find((p) => p.id === targets[1]);
          if (pA && pB) {
            const rule = nextState.settings?.detectiveNeutralTeamRule || "with_village";
            const sameTeam =
              getDetectiveVisibleFaction(pA, rule) ===
              getDetectiveVisibleFaction(pB, rule);
            const result = {
              targetAId: pA.id,
              targetAName: pA.name,
              targetBId: pB.id,
              targetBName: pB.name,
              sameTeam,
            };
            nextState.nightResults.detectiveResult = result;
            nextState.roleState.detective.history = [
              ...(nextState.roleState.detective?.history || []),
              result,
            ];
            nextState.pendingNightActions.detectiveTargets = [pA.id, pB.id];
          }
        }
        break;
      }

      case ACTION_TYPES.GUARDIAN_ANGEL_SHIELD: {
        const actorId = payload.actorId || currentAction?.playerIds?.[0];
        if (payload.targetId) {
          nextState.roleState.guardianAngel.lastShieldedId = payload.targetId;
          if (actorId) {
            nextState.roleState.guardianAngel.lastShieldedByPlayer[actorId] = payload.targetId;
            nextState.roleState.guardianAngel.shieldedTonightByPlayer[actorId] = payload.targetId;
          }
          if (!nextState.pendingNightActions.guardianAngelTargets.includes(payload.targetId)) {
            nextState.pendingNightActions.guardianAngelTargets.push(payload.targetId);
          }
          const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
          nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
            ...prevStatus,
            shielded: true,
            isAlive: true,
          };
          nextState = addStatus(nextState, payload.targetId, {
            type: PLAYER_STATUS.SHIELDED,
            sourceRole: "guardianAngel",
            sourcePlayerId: actorId || null,
          });
        }
        break;
      }

      case ACTION_TYPES.FALLEN_ANGEL_CURSE: {
        const actorId = payload.actorId || currentAction?.playerIds?.[0];
        if (payload.targetId) {
          nextState.roleState.fallenAngel.lastCursedId = payload.targetId;
          if (actorId) {
            nextState.roleState.fallenAngel.lastCursedByPlayer[actorId] = payload.targetId;
          }
          if (!nextState.pendingNightActions.fallenAngelCurseTargets.includes(payload.targetId)) {
            nextState.pendingNightActions.fallenAngelCurseTargets.push(payload.targetId);
          }
          const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
          nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
            ...prevStatus,
            cursed: true,
          };
          nextState = addStatus(nextState, payload.targetId, {
            type: PLAYER_STATUS.CURSED,
            sourceRole: "fallenAngel",
            sourcePlayerId: actorId || null,
          });
        }
        break;
      }

      case ACTION_TYPES.WHITE_WOLF_KILL: {
        const actorId = payload.actorId || currentAction?.playerIds?.[0];
        if (payload.targetId) {
          nextState.roleState.whiteWolf.shotUsed = true;
          if (actorId) {
            nextState.roleState.whiteWolf.shotUsedByPlayer[actorId] = true;
          }
          nextState.pendingNightActions.whiteWolfTarget = payload.targetId;
          if (!nextState.pendingNightActions.whiteWolfTargets.includes(payload.targetId)) {
            nextState.pendingNightActions.whiteWolfTargets.push(payload.targetId);
          }
        }
        break;
      }
    }
  }

  const isSkippedNightAction =
    payload.actionType === ACTION_TYPES.PASS || Boolean(payload.skip);
  const trackedRole = currentAction?.roleId;
  if (trackedRole === "doctor" || trackedRole === "seer") {
    nextState = recordNightMemoryAction(nextState, {
      nightNumber: nextState.nightNumber || 1,
      roleId: trackedRole,
      abilityRole: trackedRole,
      actorPlayerIds: currentAction?.playerIds || [],
      status: isSkippedNightAction
        ? NIGHT_MEMORY_STATUS.SKIPPED
        : payload.targetId
          ? NIGHT_MEMORY_STATUS.COMPLETED
          : NIGHT_MEMORY_STATUS.COMPLETED_NO_TARGET,
      targetPlayerId: payload.targetId || null,
      resultTeam:
        trackedRole === "seer"
          ? nextState.nightResults?.investigation?.resultTeam || null
          : null,
      actionIndex: state.currentNightActionIndex,
    });
  } else if (trackedRole === "threeFaced") {
    const tfCycleIndex = (nextState.nightNumber - 1) % 3;
    if (tfCycleIndex === 0 || tfCycleIndex === 1) {
      const abilityRole = tfCycleIndex === 0 ? "doctor" : "seer";
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "threeFaced",
        abilityRole,
        actorPlayerIds: currentAction?.playerIds || [],
        status: isSkippedNightAction
          ? NIGHT_MEMORY_STATUS.SKIPPED
          : payload.targetId
            ? NIGHT_MEMORY_STATUS.COMPLETED
            : NIGHT_MEMORY_STATUS.COMPLETED_NO_TARGET,
        targetPlayerId: payload.targetId || null,
        resultTeam:
          abilityRole === "seer"
            ? nextState.nightResults?.investigation?.resultTeam || null
            : null,
        actionIndex: state.currentNightActionIndex,
      });
    }
  }

  const updatedActions = (nextState.currentNightActions || []).map((action, idx) => {
    if (idx === state.currentNightActionIndex) {
      return {
        ...action,
        status:
          payload.actionType === ACTION_TYPES.PASS || payload.skip
            ? NIGHT_ACTION_STATUS.SKIPPED
            : NIGHT_ACTION_STATUS.COMPLETED,
      };
    }
    return action;
  });

  const nextIndex = state.currentNightActionIndex + 1;
  nextState.currentNightActionIndex = nextIndex;
  if (nextIndex >= updatedActions.length) {
    nextState.currentNightActions = updatedActions;
    // All night actions collected -> resolve night
    return { success: true, state: resolveNight(nextState) };
  }

  if (updatedActions[nextIndex]) {
    updatedActions[nextIndex] = {
      ...updatedActions[nextIndex],
      status: NIGHT_ACTION_STATUS.IN_PROGRESS,
    };
  }
  nextState.currentNightActions = updatedActions;
  const nextAction = nextState.currentNightActions[nextIndex];
  nextState.nightPhase = nextAction?.phaseKey || (nextState.nightNumber === 1 ? "phase_1" : "phase_2");
  return { success: true, state: syncGamePlayerStatuses(nextState) };
}

export function resolveNight(state) {
  let workingState = {
    ...state,
    players: (state.players || []).map((p) => ({ ...p })),
    roleState: {
      ...state.roleState,
      witch: { ...state.roleState?.witch },
      fatherWolf: { ...state.roleState?.fatherWolf },
      threeFaced: { ...state.roleState?.threeFaced },
      priest: { ...(state.roleState?.priest || { holyWaterUsed: false }) },
      detective: { ...(state.roleState?.detective || {}), history: [...(state.roleState?.detective?.history || [])] },
      thief: { ...(state.roleState?.thief || {}) },
      fool: { ...(state.roleState?.fool || {}), revealedIds: [...(state.roleState?.fool?.revealedIds || [])] },
      guardianAngel: {
        ...(state.roleState?.guardianAngel || {}),
        lastShieldedByPlayer: { ...(state.roleState?.guardianAngel?.lastShieldedByPlayer || {}) },
        activeLynchShieldIds: [...(state.roleState?.guardianAngel?.activeLynchShieldIds || [])],
        fellPlayers: [...(state.roleState?.guardianAngel?.fellPlayers || [])],
        shieldedTonightByPlayer: { ...(state.roleState?.guardianAngel?.shieldedTonightByPlayer || {}) },
      },
      fallenAngel: {
        ...(state.roleState?.fallenAngel || {}),
        lastCursedByPlayer: { ...(state.roleState?.fallenAngel?.lastCursedByPlayer || {}) },
      },
      whiteWolf: {
        ...(state.roleState?.whiteWolf || {}),
        shotUsedByPlayer: { ...(state.roleState?.whiteWolf?.shotUsedByPlayer || {}) },
      },
      hangman: { ...(state.roleState?.hangman || {}) },
      noble: { ...(state.roleState?.noble || {}) },
    },
    pendingNightActions: {
      ...state.pendingNightActions,
      wolfVotes: [...(state.pendingNightActions?.wolfVotes || [])],
      originalDeaths: [...(state.pendingNightActions?.originalDeaths || [])],
      witchRevivals: [...(state.pendingNightActions?.witchRevivals || [])],
      witchPoisonTargets: [...(state.pendingNightActions?.witchPoisonTargets || [])],
      doctorProtections: [...(state.pendingNightActions?.doctorProtections || [])],
      guardianAngelTargets: [...(state.pendingNightActions?.guardianAngelTargets || [])],
      fallenAngelCurseTargets: [...(state.pendingNightActions?.fallenAngelCurseTargets || [])],
      whiteWolfTargets: [...(state.pendingNightActions?.whiteWolfTargets || [])],
      playerNightStatus: { ...(state.pendingNightActions?.playerNightStatus || {}) },
    },
  };

  if (workingState.gameMode === GAME_MODES.PASS_AND_PLAY) {
    // 1. Apply deferred Father Wolf infection at Dawn (zero mid-night order leaks!)
    if (
      workingState.pendingNightActions.fatherWolfDeferredInfect &&
      !workingState.pendingNightActions.fatherWolfInfectionTarget &&
      !workingState.roleState.fatherWolf?.infectionUsed
    ) {
      const livingWolves = workingState.players.filter(
        (p) => p.alive && getActualTeam(p) === TEAMS.WEREWOLF,
      );
      const infectTargetId =
        workingState.pendingNightActions.fatherWolfDeferredTargetId ||
        workingState.pendingNightActions.werewolfTarget ||
        resolveWolfKillTarget(workingState.pendingNightActions.wolfVotes, livingWolves);
      const targetPlayer = workingState.players.find((p) => p.id === infectTargetId);
      const isCursedInfectTarget =
        Boolean(infectTargetId) &&
        (workingState.pendingNightActions.fallenAngelCurseTargets.includes(infectTargetId) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[infectTargetId]?.cursed) ||
          hasStatus(targetPlayer, PLAYER_STATUS.CURSED, workingState));
      const isProtectedByDoctor =
        Boolean(infectTargetId) &&
        !isCursedInfectTarget &&
        ((workingState.pendingNightActions.doctorTarget &&
          workingState.pendingNightActions.doctorTarget === infectTargetId) ||
          workingState.pendingNightActions.doctorProtections.some(
            (p) => p.targetId === infectTargetId,
          ) ||
          workingState.pendingNightActions.guardianAngelTargets.includes(infectTargetId) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[infectTargetId]?.protected) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[infectTargetId]?.shielded) ||
          hasStatus(targetPlayer, PLAYER_STATUS.PROTECTED, workingState) ||
          hasStatus(targetPlayer, PLAYER_STATUS.SHIELDED, workingState));
      const canInfectTarget =
        targetPlayer &&
        targetPlayer.alive &&
        getActualTeam(targetPlayer) !== TEAMS.WEREWOLF &&
        !isOption2MayorImmune(targetPlayer, workingState);

      if (canInfectTarget && isProtectedByDoctor) {
        // Doctor protection BLOCKS Father Wolf infection!
        workingState.roleState.fatherWolf.infectionUsed = true;
        workingState.pendingNightActions.fatherWolfChoice = "infect";
        workingState.pendingNightActions.fatherWolfDeferredInfect = false;
        workingState.pendingNightActions.fatherWolfDeferredTargetId = null;
        workingState.pendingNightActions.fatherWolfInfectionTarget = null;
        workingState.pendingNightActions.werewolfTarget = null;
        workingState.pendingNightActions.originalDeaths =
          workingState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf");
      } else if (canInfectTarget) {
        const fatherWolfPlayer = workingState.players.find((p) => p.roleId === "fatherWolf");
        const isPriestDies =
          targetPlayer.roleId === "priest" &&
          (workingState.settings?.priestAlphaInteraction || "target_dies") === "target_dies";
        if (isPriestDies) {
          workingState.roleState.fatherWolf.infectionUsed = true;
          workingState.pendingNightActions.fatherWolfChoice = "kill";
          workingState.pendingNightActions.fatherWolfInfectionTarget = null;
          // Priest dies instead of turning into a Werewolf
          workingState.pendingNightActions.werewolfTarget = targetPlayer.id;
          workingState.pendingNightActions.originalDeaths = [
            ...workingState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf"),
            { playerId: targetPlayer.id, reason: "werewolf" },
          ];
        } else {
          targetPlayer.infected = true;
          targetPlayer.team = TEAMS.WEREWOLF;
          targetPlayer.secondaryRoleId = "werewolf";
          targetPlayer.roles = Array.from(new Set([targetPlayer.roleId, "werewolf"]));
          workingState = addStatus(workingState, targetPlayer.id, {
            type: PLAYER_STATUS.INFECTED,
            sourceRole: "fatherWolf",
            sourcePlayerId: fatherWolfPlayer?.id || null,
          });
          workingState.roleState.fatherWolf.infectionUsed = true;
          workingState.roleState.fatherWolf.infectedPlayerId = targetPlayer.id;
          workingState.pendingNightActions.fatherWolfChoice = "infect";
          workingState.pendingNightActions.fatherWolfInfectionTarget = targetPlayer.id;
          workingState.pendingNightActions.werewolfTarget = null;
          workingState.pendingNightActions.originalDeaths =
            workingState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf");
        }
      } else {
        // Invalid or immune target (e.g. unrevealed Option 2 Mayor): cancel without leaking or consuming
        workingState.pendingNightActions.fatherWolfDeferredInfect = false;
        workingState.pendingNightActions.fatherWolfDeferredTargetId = null;
        workingState.pendingNightActions.fatherWolfChoice = "kill";
      }
    }

    // 2. Resolve conditional Witch / Three-Faced healing potion at Dawn (order-independent)
    const healActor = workingState.pendingNightActions.witchHealActor;
    if (workingState.pendingNightActions.witchHeal && healActor) {
      const wolfTargetId = workingState.pendingNightActions.werewolfTarget;
      const isInfectedNight =
        workingState.pendingNightActions.fatherWolfChoice === "infect" ||
        Boolean(workingState.pendingNightActions.fatherWolfInfectionTarget);
      const wolfTargetPlayer = wolfTargetId
        ? workingState.players.find((p) => p.id === wolfTargetId)
        : null;
      const isCursedWolfTarget =
        Boolean(wolfTargetId) &&
        (workingState.pendingNightActions.fallenAngelCurseTargets.includes(wolfTargetId) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[wolfTargetId]?.cursed) ||
          hasStatus(wolfTargetPlayer, PLAYER_STATUS.CURSED, workingState));
      const isProtectedByDoctor =
        Boolean(wolfTargetId) &&
        !isCursedWolfTarget &&
        ((workingState.pendingNightActions.doctorTarget &&
          workingState.pendingNightActions.doctorTarget === wolfTargetId) ||
          workingState.pendingNightActions.doctorProtections.some(
            (p) => p.targetId === wolfTargetId,
          ) ||
          workingState.pendingNightActions.guardianAngelTargets.includes(wolfTargetId) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[wolfTargetId]?.protected) ||
          Boolean(workingState.pendingNightActions.playerNightStatus[wolfTargetId]?.shielded) ||
          hasStatus(wolfTargetPlayer, PLAYER_STATUS.PROTECTED, workingState) ||
          hasStatus(wolfTargetPlayer, PLAYER_STATUS.SHIELDED, workingState));

      const needsHeal = Boolean(wolfTargetId) && !isInfectedNight && !isProtectedByDoctor && !isCursedWolfTarget;
      const roleKey = healActor.roleId === "threeFaced" ? "threeFaced" : "witch";
      const remaining = workingState.roleState[roleKey]?.healingPotions ?? 0;

      if (needsHeal && remaining > 0) {
        workingState.roleState[roleKey].healingPotions = Math.max(0, remaining - 1);
        if (
          !workingState.pendingNightActions.witchRevivals.some(
            (r) => r.targetId === wolfTargetId,
          )
        ) {
          workingState.pendingNightActions.witchRevivals.push({
            targetId: wolfTargetId,
            witchId: healActor.playerId,
          });
        }
        const prevStatus =
          workingState.pendingNightActions.playerNightStatus[wolfTargetId] || {};
        workingState.pendingNightActions.playerNightStatus[wolfTargetId] = {
          ...prevStatus,
          revived: true,
          isAlive: true,
        };
      } else {
        // Auto-refund: no wolf kill happened, or Doctor/infection already prevented it
        workingState.pendingNightActions.witchHeal = false;
        workingState.pendingNightActions.witchRevivals =
          workingState.pendingNightActions.witchRevivals.filter((r) => r.targetId != null);
      }
      workingState.pendingNightActions.witchHealActor = null;
    }
  }

  const resolution = resolveNightDeaths(workingState);

  // Guardian Angel Dawn effects:
  // 1. Carry uncursed shields on living players into the following day to block lynching
  // 2. If a Guardian Angel shielded a real Werewolf (NOT Lycan), transform into Fallen Angel at Dawn
  const cursedSet = new Set(workingState.pendingNightActions?.fallenAngelCurseTargets || []);
  const gaTargets = workingState.pendingNightActions?.guardianAngelTargets || [];
  const nextPlayersAfterGA = resolution.updatedPlayers.map((p) => ({ ...p }));
  const nextRoleStateAfterGA = {
    ...(resolution.updatedRoleState || workingState.roleState),
    guardianAngel: {
      ...(resolution.updatedRoleState?.guardianAngel || workingState.roleState?.guardianAngel || {}),
      activeLynchShieldIds: gaTargets.filter((tid) => {
        if (cursedSet.has(tid)) return false;
        const p = nextPlayersAfterGA.find((pl) => pl.id === tid);
        return Boolean(p && p.alive);
      }),
      fellPlayers: [
        ...(resolution.updatedRoleState?.guardianAngel?.fellPlayers ||
          workingState.roleState?.guardianAngel?.fellPlayers ||
          []),
      ],
    },
  };
  const shieldedMap = workingState.roleState?.guardianAngel?.shieldedTonightByPlayer || {};
  const newlyFallenIds = [];
  for (const [gaId, targetId] of Object.entries(shieldedMap)) {
    const gaPlayer = nextPlayersAfterGA.find((p) => p.id === gaId);
    const targetPlayer = nextPlayersAfterGA.find((p) => p.id === targetId);
    if (
      gaPlayer &&
      gaPlayer.alive &&
      gaPlayer.roleId === "guardianAngel" &&
      targetPlayer &&
      getActualTeam(targetPlayer) === TEAMS.WEREWOLF
    ) {
      gaPlayer.originalRoleId = gaPlayer.originalRoleId || "guardianAngel";
      gaPlayer.roleId = "fallenAngel";
      gaPlayer.team = TEAMS.WEREWOLF;
      gaPlayer.transformed = true;
      gaPlayer.roles = ["fallenAngel"];
      if (!nextRoleStateAfterGA.guardianAngel.fellPlayers.includes(gaId)) {
        nextRoleStateAfterGA.guardianAngel.fellPlayers.push(gaId);
      }
      newlyFallenIds.push(gaId);
    }
  }

  // Noble Dawn effect: skip next day phase AND cancel any Raven curse
  const nobleSkipDay = Boolean(resolution.nobleTriggeredSkipDay);
  if (nobleSkipDay) {
    workingState.ravenTargetId = null;
    nextRoleStateAfterGA.raven = {
      ...(nextRoleStateAfterGA.raven || {}),
      targetId: null,
    };
  }

  const finalizedActions = (workingState.currentNightActions || []).map((action) => {
    if (
      action.status === NIGHT_ACTION_STATUS.COMPLETED ||
      action.status === NIGHT_ACTION_STATUS.SKIPPED
    ) {
      return action;
    }
    return { ...action, status: NIGHT_ACTION_STATUS.COMPLETED };
  });
  let nextState = {
    ...workingState,
    currentNightActions: finalizedActions,
    currentNightActionIndex: finalizedActions.length,
    players: nextPlayersAfterGA,
    roleState: nextRoleStateAfterGA,
    nightResults: {
      ...workingState.nightResults,
      deaths: resolution.confirmedDeaths,
      nobleSkipDay,
      infectionOccurred: Boolean(
        workingState.pendingNightActions?.fatherWolfInfectionTarget &&
        workingState.roleState?.fatherWolf?.infectedPlayerId ===
          workingState.pendingNightActions?.fatherWolfInfectionTarget &&
        nextPlayersAfterGA.find(
          (p) => p.id === workingState.pendingNightActions.fatherWolfInfectionTarget,
        )?.alive === true,
      ),
    },
    pendingDeathTriggers: resolution.pendingDeathTriggers,
    dayNumber: workingState.nightNumber,
    nightResolved: true,
    nightCompleted: true,
  };

  for (const fallenId of newlyFallenIds) {
    nextState = addStatus(nextState, fallenId, {
      type: PLAYER_STATUS.TRANSFORMED,
      sourceRole: "fallenAngel",
      sourcePlayerId: fallenId,
    });
  }
  if (nobleSkipDay) {
    for (const p of nextState.players) {
      if (hasStatus(p, PLAYER_STATUS.MARKED, nextState)) {
        nextState = removeStatus(nextState, p.id, PLAYER_STATUS.MARKED);
      }
    }
  }

  nextState = expireStatuses(nextState, STATUS_EXPIRATION.NIGHT_TO_DAY);

  const preTriggerWin = checkWinCondition(nextState);
  const eligibleTriggers = nextState.pendingDeathTriggers.filter((trig) =>
    trig.type === "mayor_succession"
      ? !preTriggerWin.ended && nextState.players.some((p) => p.alive && p.id !== trig.mayorId)
      : true,
  );
  if (eligibleTriggers.length > 0) {
    const nextTriggers = [...eligibleTriggers];
    const activeTrigger = nextTriggers.shift();
    const isPassPlay = nextState.gameMode === GAME_MODES.PASS_AND_PLAY;
    return syncGamePlayerStatuses({
      ...nextState,
      phase: GAME_PHASES.DEATH_TRIGGER,
      pendingDeathTriggers: nextTriggers,
      activeDeathTrigger: activeTrigger,
      phaseReturnAfterDeathTrigger: GAME_PHASES.DAYBREAK,
      passPlay: isPassPlay
        ? {
            handoffQueue: [activeTrigger.mayorId || activeTrigger.hunterId],
            handoffIndex: 0,
            handoffStage: HANDOFF_STAGES.HANDOFF,
          }
        : nextState.passPlay,
    });
  }

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return syncGamePlayerStatuses({
      ...nextState,
      phase: GAME_PHASES.GAME_OVER,
      gameOver: true,
      winner: win.winner,
      winReason: win.reason,
    });
  }

  return syncGamePlayerStatuses({
    ...nextState,
    phase: GAME_PHASES.DAYBREAK,
  });
}

export function startMayorElection(state, options = {}) {
  // Option 2 ("role") deals a Mayor role card; skip Mayor election cleanly
  if ((state.mayorOption || "elected") === "role") {
    if (state.nightNumber === 0 && state.dayNumber === 0) {
      return startNight(state, options);
    }
    return syncGamePlayerStatuses({
      ...state,
      phase: GAME_PHASES.DISCUSSION,
      dayNumber: state.dayNumber || state.nightNumber || 1,
      mayorElection: null,
    });
  }
  // Mayor election occurs before Night 1 (pre-night-1) OR on Day 1
  const isPreNight1 = state.nightNumber === 0 && state.dayNumber === 0;
  const isDay1 = state.nightNumber === 1 || state.dayNumber === 1;
  if (!isPreNight1 && !isDay1) {
    return state;
  }
  // If Mayor is already elected, do not restart
  if (state.mayorPlayerId) {
    return state;
  }

  const livingPlayers = state.players.filter((p) => p.alive);
  const awaitingCandidates = Boolean(options.awaitingCandidates && !options.candidates);
  const candidates = awaitingCandidates
    ? []
    : options.candidates || livingPlayers.map((p) => p.id);
  const isPassPlay = state.gameMode === GAME_MODES.PASS_AND_PLAY;
  const queue =
    options.handoffQueue ||
    generateMayorHandoffQueue(state, options.shuffleFn || shuffle);

  return {
    ...state,
    phase: GAME_PHASES.MAYOR_ELECTION,
    mayorElection: {
      round: 1,
      isPreNight1,
      nominationsConfirmed: !awaitingCandidates,
      candidates,
      votes: {},
      isTie: false,
      tiedCandidates: [],
      electedMayorId: null,
      resolved: false,
      tally: {},
      maxVotes: 0,
    },
    passPlay: isPassPlay
      ? {
          handoffQueue: queue,
          handoffIndex: 0,
          handoffStage: HANDOFF_STAGES.HANDOFF,
        }
      : state.passPlay,
  };
}

/**
 * Locks in the self-nominated Mayor candidates selected by the village before ballots begin.
 * If only 1 player nominated themselves, they win unopposed immediately.
 */
export function setMayorElectionCandidates(state, candidateIds = [], options = {}) {
  if (state.phase !== GAME_PHASES.MAYOR_ELECTION || !state.mayorElection) {
    return { success: false, error: "Not in mayor election phase.", state };
  }
  const livingIds = new Set(state.players.filter((p) => p.alive).map((p) => p.id));
  const validCandidates = Array.from(
    new Set((candidateIds || []).filter((id) => livingIds.has(id))),
  );
  if (validCandidates.length === 0) {
    return {
      success: false,
      error: "Please select at least one candidate to run for Mayor.",
      state,
    };
  }

  // Single unopposed nominee wins immediately
  if (validCandidates.length === 1) {
    const winnerId = validCandidates[0];
    let nextState = {
      ...state,
      mayorPlayerId: winnerId,
      mayorId: winnerId,
      mayorElection: {
        ...state.mayorElection,
        nominationsConfirmed: true,
        candidates: validCandidates,
        votes: {},
        isTie: false,
        tiedCandidates: [],
        electedMayorId: winnerId,
        resolved: true,
        tally: { [winnerId]: 0 },
        maxVotes: 0,
      },
    };
    nextState = addStatus(nextState, winnerId, {
      type: PLAYER_STATUS.ELECTED_MAYOR,
      sourceRole: "mayor",
      sourcePlayerId: winnerId,
    });
    return { success: true, state: syncGamePlayerStatuses(nextState) };
  }

  const isPassPlay = state.gameMode === GAME_MODES.PASS_AND_PLAY;
  const queue =
    options.handoffQueue ||
    generateMayorHandoffQueue(state, options.shuffleFn || shuffle);

  return {
    success: true,
    state: {
      ...state,
      mayorElection: {
        ...state.mayorElection,
        nominationsConfirmed: true,
        candidates: validCandidates,
        votes: {},
        isTie: false,
        tiedCandidates: [],
        electedMayorId: null,
        resolved: false,
      },
      passPlay: isPassPlay
        ? {
            handoffQueue: queue,
            handoffIndex: 0,
            handoffStage: HANDOFF_STAGES.HANDOFF,
          }
        : state.passPlay,
    },
  };
}

export function submitMayorVote(state, voterId, targetId) {
  if (state.phase !== GAME_PHASES.MAYOR_ELECTION) {
    return { success: false, error: "Not in mayor election phase", state };
  }

  const livingPlayersMap = new Map(
    state.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  if (!livingPlayersMap.has(voterId)) {
    return { success: false, error: "Dead players cannot vote", state };
  }

  const candidates = state.mayorElection?.candidates || [];
  if (targetId && !candidates.includes(targetId) && targetId !== "abstain") {
    return {
      success: false,
      error: "Target is not an eligible mayor candidate",
      state,
    };
  }

  const nextVotes = {
    ...(state.mayorElection?.votes || {}),
    [voterId]: targetId,
  };

  const nextState = {
    ...state,
    mayorElection: {
      ...state.mayorElection,
      votes: nextVotes,
    },
  };

  return { success: true, state: nextState };
}

export function resolveMayorElection(state, options = {}) {
  const livingPlayersMap = new Map(
    state.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  const votes = state.mayorElection?.votes || {};
  const candidates =
    state.mayorElection?.candidates ||
    state.players.filter((p) => p.alive).map((p) => p.id);
  const candidatesSet = new Set(candidates);

  const tally = {};
  for (const cid of candidates) {
    tally[cid] = 0;
  }

  for (const [voterId, targetId] of Object.entries(votes)) {
    if (!livingPlayersMap.has(voterId)) continue;
    if (!targetId || targetId === "abstain") continue;
    if (!candidatesSet.has(targetId)) continue;

    tally[targetId] = (tally[targetId] || 0) + 1;
  }

  let maxVotes = 0;
  let tiedCandidateIds = [];

  for (const [cid, count] of Object.entries(tally)) {
    if (count > maxVotes) {
      maxVotes = count;
      tiedCandidateIds = [cid];
    } else if (count === maxVotes && count > 0) {
      tiedCandidateIds.push(cid);
    }
  }

  // If no votes were cast at all, all current candidates are tied
  if (maxVotes === 0 && tiedCandidateIds.length === 0) {
    tiedCandidateIds = [...candidates];
  }

  // Single candidate with max votes -> Winner elected!
  if (tiedCandidateIds.length === 1) {
    const winnerId = tiedCandidateIds[0];
    let nextState = {
      ...state,
      mayorPlayerId: winnerId,
      mayorId: winnerId,
      mayorElection: {
        ...state.mayorElection,
        tally,
        maxVotes,
        isTie: false,
        tiedCandidates: [],
        electedMayorId: winnerId,
        resolved: true,
      },
    };
    nextState = addStatus(nextState, winnerId, {
      type: PLAYER_STATUS.ELECTED_MAYOR,
      sourceRole: "mayor",
      sourcePlayerId: winnerId,
    });
    return syncGamePlayerStatuses(nextState);
  }

  // Cap Mayor revotes at 2 revotes (round >= 3) so abstains/ties never loop forever
  const currentRound = state.mayorElection?.round || 1;
  if (currentRound >= 3 && tiedCandidateIds.length > 0) {
    const randomFn = options.randomFn || Math.random;
    const winnerId = tiedCandidateIds[Math.floor(randomFn() * tiedCandidateIds.length)];
    let nextState = {
      ...state,
      mayorPlayerId: winnerId,
      mayorId: winnerId,
      mayorElection: {
        ...state.mayorElection,
        tally,
        maxVotes,
        isTie: false,
        tiedCandidates: [],
        electedMayorId: winnerId,
        resolved: true,
      },
    };
    nextState = addStatus(nextState, winnerId, {
      type: PLAYER_STATUS.ELECTED_MAYOR,
      sourceRole: "mayor",
      sourcePlayerId: winnerId,
    });
    return syncGamePlayerStatuses(nextState);
  }

  // Tie! Start revote between tied candidates
  const isPassPlay = state.gameMode === GAME_MODES.PASS_AND_PLAY;
  const queue =
    options.handoffQueue ||
    generateMayorHandoffQueue(state, options.shuffleFn || shuffle);
  const nextRound = currentRound + 1;

  return {
    ...state,
    mayorPlayerId: null,
    mayorId: null,
    mayorElection: {
      round: nextRound,
      candidates: tiedCandidateIds,
      votes: {},
      isTie: true,
      tiedCandidates: tiedCandidateIds,
      electedMayorId: null,
      resolved: false,
      tally,
      maxVotes,
    },
    passPlay: isPassPlay
      ? {
          handoffQueue: queue,
          handoffIndex: 0,
          handoffStage: HANDOFF_STAGES.HANDOFF,
        }
      : state.passPlay,
  };
}

export function submitPassPlayMayorVote(state, voterId, targetId, options = {}) {
  const res = submitMayorVote(state, voterId, targetId);
  if (!res.success) return res;

  let nextState = res.state;
  const queue = nextState.passPlay?.handoffQueue || [];
  const currentIndex = nextState.passPlay?.handoffIndex || 0;
  const nextIndex = currentIndex + 1;

  if (nextIndex < queue.length) {
    nextState = {
      ...nextState,
      passPlay: {
        ...nextState.passPlay,
        handoffIndex: nextIndex,
        handoffStage: HANDOFF_STAGES.HANDOFF,
      },
    };
    return { success: true, state: nextState };
  }

  // All living voters have voted! Auto-resolve mayor election
  const resolved = resolveMayorElection(nextState, options);
  return { success: true, state: resolved };
}

export function revealMayor(state, targetPlayerId = null) {
  if (!state || (state.mayorOption || "elected") !== "role") {
    return { success: false, error: "Reveal Mayor is only available under Mayor Role Option 2.", state };
  }
  const mayorPlayer = targetPlayerId
    ? state.players.find((p) => p.id === targetPlayerId && p.alive && p.roleId === "mayor")
    : state.players.find((p) => p.alive && p.roleId === "mayor");
  if (!mayorPlayer) {
    return { success: false, error: "No living Option 2 Mayor player found to reveal.", state };
  }
  let nextState = {
    ...state,
    revealedMayorId: mayorPlayer.id,
    mayorPlayerId: mayorPlayer.id,
    mayorId: mayorPlayer.id,
    roleState: {
      ...state.roleState,
      mayor: { ...(state.roleState?.mayor || {}), revealed: true },
    },
  };
  nextState = removeStatus(nextState, mayorPlayer.id, PLAYER_STATUS.MAYOR);
  nextState = addStatus(nextState, mayorPlayer.id, {
    type: PLAYER_STATUS.REVEALED_MAYOR,
    sourceRole: "mayor",
    sourcePlayerId: mayorPlayer.id,
    metadata: { option: "role", revealed: true },
  });
  return { success: true, state: syncGamePlayerStatuses(nextState) };
}

export function proceedFromMayorElection(state) {
  if (state.phase !== GAME_PHASES.MAYOR_ELECTION) return state;

  // Pre-Night-1 Mayor election flows directly into Night 1!
  if (
    state.mayorElection?.isPreNight1 ||
    (state.nightNumber === 0 && state.dayNumber === 0)
  ) {
    return startNight(state);
  }

  return {
    ...state,
    phase: GAME_PHASES.DISCUSSION,
    dayNumber: state.nightNumber || 1,
  };
}

export function proceedToDiscussion(state) {
  if (state.phase !== GAME_PHASES.DAYBREAK) return state;

  // Noble passive: if triggered during the night, skip the entire next day phase (and Raven curse)
  if (state.nightResults?.nobleSkipDay) {
    let cleared = {
      ...state,
      ravenTargetId: null,
      roleState: {
        ...state.roleState,
        raven: { ...(state.roleState?.raven || {}), targetId: null },
        noble: { ...(state.roleState?.noble || {}), skipNextDay: false },
      },
    };
    for (const p of cleared.players || []) {
      cleared = removeStatus(cleared, p.id, PLAYER_STATUS.MARKED);
    }
    return startNight(cleared);
  }

  return {
    ...state,
    phase: GAME_PHASES.DISCUSSION,
    dayNumber: state.nightNumber,
  };
}

/**
 * Transitions from Vote Resolution back into Discussion for a Hangman bonus vote
 * (preserves Raven's +2 curse in Narrator mode only).
 */
export function proceedToHangmanBonusVote(state) {
  if (state.phase !== GAME_PHASES.VOTE_RESOLUTION || !state.hangmanExtraVotePending) {
    return state;
  }
  return syncGamePlayerStatuses({
    ...state,
    phase: GAME_PHASES.DISCUSSION,
    votes: {},
    voteRevoteUsed: false,
    voteRevoteCandidates: null,
    hangmanExtraVotePending: false,
    roleState: {
      ...state.roleState,
      hangman: {
        ...(state.roleState?.hangman || {}),
        extraVoteActive: true,
      },
    },
  });
}

export function proceedToVoting(state, options = {}) {
  if (state.phase !== GAME_PHASES.DISCUSSION) return state;

  if (state.gameMode === GAME_MODES.PASS_AND_PLAY) {
    const queue =
      options.handoffQueue ||
      generateVotingHandoffQueue(state, options.shuffleFn || shuffle);
    return {
      ...state,
      phase: GAME_PHASES.VOTING,
      votes: {},
      passPlay: {
        handoffQueue: queue,
        handoffIndex: 0,
        handoffStage: HANDOFF_STAGES.HANDOFF,
      },
    };
  }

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

export function resolveVoting(state, options = {}) {
  const policy =
    state.tieBreaker ||
    state.settings?.voteTiePolicy ||
    TIE_BREAKERS.NO_ELIMINATION;
  const result = resolveVoteResult(state, state.votes, policy, options);

  // If tie policy requires a revote (once per day), loop back to VOTING restricted to tied candidates
  if (result.needsRevote && !state.voteRevoteUsed) {
    const isPassPlay = state.gameMode === GAME_MODES.PASS_AND_PLAY;
    const queue = isPassPlay
      ? options.handoffQueue || generateVotingHandoffQueue(state, options.shuffleFn || shuffle)
      : state.passPlay?.handoffQueue;
    return syncGamePlayerStatuses({
      ...state,
      phase: GAME_PHASES.VOTING,
      votes: {},
      voteRevoteUsed: true,
      voteRevoteCandidates: result.tiedPlayerIds,
      dayResults: {
        ...state.dayResults,
        eliminatedPlayerId: null,
        tally: result.tally,
        message: result.message,
      },
      passPlay: isPassPlay
        ? {
            handoffQueue: queue,
            handoffIndex: 0,
            handoffStage: HANDOFF_STAGES.HANDOFF,
          }
        : state.passPlay,
    });
  }

  let resolution = {
    updatedPlayers: state.players,
    confirmedDeaths: [],
    pendingDeathTriggers: state.pendingDeathTriggers || [],
    updatedRoleState: state.roleState,
  };

  if (result.eliminatedPlayerId) {
    resolution = resolveElimination(state, result.eliminatedPlayerId);
  }

  const ravenBonusTargetId = state.ravenTargetId || null;
  const ravenBonusTarget = ravenBonusTargetId
    ? state.players.find((p) => p.id === ravenBonusTargetId)
    : null;

  const ravenTargetStillAlive = Boolean(
    ravenBonusTargetId &&
      resolution.updatedPlayers.some((p) => p.id === ravenBonusTargetId && p.alive),
  );
  const keepRavenForHangman =
    Boolean(resolution.hangmanExtraVoteTriggered) &&
    state.gameMode !== GAME_MODES.PASS_AND_PLAY &&
    ravenTargetStillAlive;

  let nextState = {
    ...state,
    players: resolution.updatedPlayers,
    jesterWonId: resolution.jesterWonId || state.jesterWonId || null,
    hangmanExtraVotePending: Boolean(resolution.hangmanExtraVoteTriggered),
    roleState: {
      ...(resolution.updatedRoleState || state.roleState),
      raven: {
        ...(resolution.updatedRoleState?.raven || state.roleState?.raven || {}),
        targetId: keepRavenForHangman ? ravenBonusTargetId : null,
      },
      hangman: {
        ...(resolution.updatedRoleState?.hangman || state.roleState?.hangman || {}),
        extraVoteActive: Boolean(resolution.hangmanExtraVoteTriggered),
        bonusVotesTriggered:
          (state.roleState?.hangman?.bonusVotesTriggered || 0) +
          (resolution.hangmanExtraVoteTriggered ? 1 : 0),
      },
    },
    ravenTargetId: keepRavenForHangman ? ravenBonusTargetId : null,
    voteRevoteUsed: false,
    voteRevoteCandidates: null,
    dayResults: {
      eliminatedPlayerId: result.eliminatedPlayerId,
      tally: result.tally,
      deaths: resolution.confirmedDeaths,
      message: result.message,
      ravenBonusTargetId: ravenBonusTarget ? ravenBonusTarget.id : null,
      ravenBonusTargetName: ravenBonusTarget ? ravenBonusTarget.name : null,
      lynchPreventedBy: resolution.lynchPreventedBy || null,
      protectedPlayerId: resolution.protectedPlayerId || null,
      foolRevealed: Boolean(resolution.foolRevealed),
      foolPlayerId: resolution.foolPlayerId || null,
      jesterWonId: resolution.jesterWonId || null,
      hangmanExtraVoteTriggered: Boolean(resolution.hangmanExtraVoteTriggered),
    },
    pendingDeathTriggers: resolution.pendingDeathTriggers,
  };

  if (!keepRavenForHangman) {
    for (const p of nextState.players) {
      if (hasStatus(p, PLAYER_STATUS.MARKED, nextState)) {
        nextState = removeStatus(nextState, p.id, PLAYER_STATUS.MARKED);
      }
    }
  }

  const preVoteTriggerWin = checkWinCondition(nextState);
  const eligibleVoteTriggers = nextState.pendingDeathTriggers.filter((trig) =>
    trig.type === "mayor_succession"
      ? !preVoteTriggerWin.ended && nextState.players.some((p) => p.alive && p.id !== trig.mayorId)
      : true,
  );
  if (eligibleVoteTriggers.length > 0) {
    const nextTriggers = [...eligibleVoteTriggers];
    const activeTrigger = nextTriggers.shift();
    const isPassPlay = nextState.gameMode === GAME_MODES.PASS_AND_PLAY;
    return syncGamePlayerStatuses({
      ...nextState,
      phase: GAME_PHASES.DEATH_TRIGGER,
      pendingDeathTriggers: nextTriggers,
      activeDeathTrigger: activeTrigger,
      phaseReturnAfterDeathTrigger: GAME_PHASES.VOTE_RESOLUTION,
      passPlay: isPassPlay
        ? {
            handoffQueue: [activeTrigger.mayorId || activeTrigger.hunterId],
            handoffIndex: 0,
            handoffStage: HANDOFF_STAGES.HANDOFF,
          }
        : nextState.passPlay,
    });
  }

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return syncGamePlayerStatuses({
      ...nextState,
      phase: GAME_PHASES.GAME_OVER,
      gameOver: true,
      winner: win.winner,
      winReason: win.reason,
    });
  }

  return syncGamePlayerStatuses({
    ...nextState,
    phase: GAME_PHASES.VOTE_RESOLUTION,
  });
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
      ...(resolution.updatedRoleState || nextState.roleState),
      hunter: {
        ...(resolution.updatedRoleState?.hunter || nextState.roleState.hunter),
        shotUsed: true,
        shotUsedByPlayer: {
          ...(resolution.updatedRoleState?.hunter?.shotUsedByPlayer || nextState.roleState.hunter?.shotUsedByPlayer || {}),
          [activeDeathTrigger.hunterId]: true,
        },
      },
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
  } else if (activeDeathTrigger.type === "mayor_succession") {
    const oldMayorId = activeDeathTrigger.mayorId;
    const newMayorId = payload.targetId;
    if (oldMayorId) {
      nextState = removeStatus(nextState, oldMayorId, PLAYER_STATUS.ELECTED_MAYOR);
    }
    nextState.mayorPlayerId = newMayorId;
    nextState.mayorId = newMayorId;
    nextState = addStatus(nextState, newMayorId, {
      type: PLAYER_STATUS.ELECTED_MAYOR,
      sourceRole: "mayor",
      sourcePlayerId: oldMayorId || newMayorId,
    });
  }

  const win = checkWinCondition(nextState);
  if (win.ended) {
    return {
      success: true,
      state: syncGamePlayerStatuses({
        ...nextState,
        activeDeathTrigger: null,
        phase: GAME_PHASES.GAME_OVER,
        gameOver: true,
        winner: win.winner,
        winReason: win.reason,
      }),
    };
  }

  // If more triggers are pending
  if (nextState.pendingDeathTriggers.length > 0) {
    const nextTriggers = [...nextState.pendingDeathTriggers];
    const nextActive = nextTriggers.shift();
    const isPassPlay = nextState.gameMode === GAME_MODES.PASS_AND_PLAY;
    return {
      success: true,
      state: syncGamePlayerStatuses({
        ...nextState,
        pendingDeathTriggers: nextTriggers,
        activeDeathTrigger: nextActive,
        passPlay: isPassPlay
          ? {
              handoffQueue: [nextActive.mayorId || nextActive.hunterId],
              handoffIndex: 0,
              handoffStage: HANDOFF_STAGES.HANDOFF,
            }
          : nextState.passPlay,
      }),
    };
  }

  return {
    success: true,
    state: syncGamePlayerStatuses({
      ...nextState,
      activeDeathTrigger: null,
      phase: state.phaseReturnAfterDeathTrigger,
    }),
  };
}

export function proceedToNextNight(state) {
  if (state.phase !== GAME_PHASES.VOTE_RESOLUTION) return state;
  return startNight(state);
}

// ---------------------------------------------------------------------------
// Pass & Play Mode Specialized Dispatchers
// ---------------------------------------------------------------------------

export function setPassPlayHandoffStage(state, stage) {
  return {
    ...state,
    passPlay: {
      ...state.passPlay,
      handoffStage: stage,
    },
  };
}

export function investigatePassPlayTarget(state, seerId, targetId) {
  const player = state.players.find((p) => p.id === seerId);
  if (!player || !player.alive || player.roleId !== "seer") {
    return { success: false, error: "Only a living Seer can investigate.", state };
  }
  if (state.pendingNightActions?.seerTarget) {
    return { success: false, error: "Seer has already investigated a player tonight.", state };
  }
  const targetPlayer = state.players.find((p) => p.id === targetId);
  if (!targetPlayer || !targetPlayer.alive) {
    return { success: false, error: "Must choose a living target.", state };
  }
  const resultTeam = getInvestigativeTeam(targetPlayer);
  const investigation = {
    targetId,
    targetName: targetPlayer.name,
    targetRole: targetPlayer.roleId,
    resultTeam,
  };
  let nextState = {
    ...state,
    nightResults: {
      ...state.nightResults,
      investigation,
    },
    pendingNightActions: {
      ...state.pendingNightActions,
      seerTarget: targetId,
    },
    roleState: {
      ...state.roleState,
      seer: {
        ...state.roleState.seer,
        history: [...state.roleState.seer.history, investigation],
      },
    },
  };
  nextState = recordNightMemoryAction(nextState, {
    nightNumber: nextState.nightNumber || 1,
    roleId: "seer",
    abilityRole: "seer",
    actorPlayerIds: [seerId],
    status: NIGHT_MEMORY_STATUS.COMPLETED,
    targetPlayerId: targetId,
    resultTeam,
  });
  return { success: true, state: nextState, investigation };
}

export function compareDetectivePassPlayTargets(state, detectiveId, targetAId, targetBId) {
  const player = state.players.find((p) => p.id === detectiveId);
  if (!player || !player.alive || player.roleId !== "detective") {
    return { success: false, error: "Only a living Detective can investigate.", state };
  }
  if (state.pendingNightActions?.detectiveTargets) {
    return { success: false, error: "Detective has already investigated tonight.", state };
  }
  if (!targetAId || !targetBId || targetAId === targetBId) {
    return { success: false, error: "Must choose two distinct targets.", state };
  }
  if (targetAId === detectiveId || targetBId === detectiveId) {
    return { success: false, error: "Detective cannot investigate themselves.", state };
  }
  const pA = state.players.find((p) => p.id === targetAId && p.alive);
  const pB = state.players.find((p) => p.id === targetBId && p.alive);
  if (!pA || !pB) {
    return { success: false, error: "Targets must be living players.", state };
  }
  const rule = state.settings?.detectiveNeutralTeamRule || "with_village";
  const sameTeam =
    getDetectiveVisibleFaction(pA, rule) === getDetectiveVisibleFaction(pB, rule);
  const detectiveResult = {
    targetAId: pA.id,
    targetAName: pA.name,
    targetBId: pB.id,
    targetBName: pB.name,
    sameTeam,
  };
  const nextState = {
    ...state,
    nightResults: {
      ...state.nightResults,
      detectiveResult,
    },
    pendingNightActions: {
      ...state.pendingNightActions,
      detectiveTargets: [pA.id, pB.id],
    },
    roleState: {
      ...state.roleState,
      detective: {
        ...(state.roleState?.detective || {}),
        history: [...(state.roleState?.detective?.history || []), detectiveResult],
      },
    },
  };
  return { success: true, state: nextState, detectiveResult };
}

export function submitPassPlayNightAction(state, playerId, payload = {}, options = {}) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.alive) {
    return { success: false, error: "Player is not eligible to act.", state };
  }

  let nextState = {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    roleState: {
      ...state.roleState,
      witch: { ...state.roleState?.witch },
      doctor: { ...state.roleState?.doctor },
      seer: { ...state.roleState?.seer, history: [...(state.roleState?.seer?.history || [])] },
      hunter: { ...state.roleState?.hunter },
      fatherWolf: { ...state.roleState?.fatherWolf },
      blackWolf: { ...state.roleState?.blackWolf },
      mysticWolf: { ...state.roleState?.mysticWolf, history: [...(state.roleState?.mysticWolf?.history || [])] },
      fox: { ...state.roleState?.fox, history: [...(state.roleState?.fox?.history || [])] },
      bear: { ...state.roleState?.bear },
      wildChild: { ...state.roleState?.wildChild },
      raven: { ...state.roleState?.raven },
      threeFaced: { ...state.roleState?.threeFaced },
      priest: { ...(state.roleState?.priest || { holyWaterUsed: false }) },
      detective: { ...(state.roleState?.detective || {}), history: [...(state.roleState?.detective?.history || [])] },
      thief: { ...(state.roleState?.thief || {}) },
      fool: { ...(state.roleState?.fool || {}), revealedIds: [...(state.roleState?.fool?.revealedIds || [])] },
      guardianAngel: {
        ...(state.roleState?.guardianAngel || {}),
        lastShieldedByPlayer: { ...(state.roleState?.guardianAngel?.lastShieldedByPlayer || {}) },
        activeLynchShieldIds: [...(state.roleState?.guardianAngel?.activeLynchShieldIds || [])],
        fellPlayers: [...(state.roleState?.guardianAngel?.fellPlayers || [])],
        shieldedTonightByPlayer: { ...(state.roleState?.guardianAngel?.shieldedTonightByPlayer || {}) },
      },
      fallenAngel: {
        ...(state.roleState?.fallenAngel || {}),
        lastCursedByPlayer: { ...(state.roleState?.fallenAngel?.lastCursedByPlayer || {}) },
      },
      whiteWolf: {
        ...(state.roleState?.whiteWolf || {}),
        shotUsedByPlayer: { ...(state.roleState?.whiteWolf?.shotUsedByPlayer || {}) },
      },
      hangman: { ...(state.roleState?.hangman || {}) },
      noble: { ...(state.roleState?.noble || {}) },
    },
    pendingNightActions: {
      ...state.pendingNightActions,
      wolfVotes: [...(state.pendingNightActions?.wolfVotes || [])],
      originalDeaths: [...(state.pendingNightActions?.originalDeaths || [])],
      witchRevivals: [...(state.pendingNightActions?.witchRevivals || [])],
      witchPoisonTargets: [...(state.pendingNightActions?.witchPoisonTargets || [])],
      doctorProtections: [...(state.pendingNightActions?.doctorProtections || [])],
      guardianAngelTargets: [...(state.pendingNightActions?.guardianAngelTargets || [])],
      fallenAngelCurseTargets: [...(state.pendingNightActions?.fallenAngelCurseTargets || [])],
      whiteWolfTargets: [...(state.pendingNightActions?.whiteWolfTargets || [])],
      playerNightStatus: { ...(state.pendingNightActions?.playerNightStatus || {}) },
    },
    nightResults: { ...state.nightResults },
    passPlay: { ...state.passPlay },
  };

  const isWolf = getActualTeam(player) === TEAMS.WEREWOLF;

  // Reject dead player IDs passed to any Pass & Play target slot
  const isAliveTarget = (id) =>
    !id || nextState.players.some((p) => p.id === id && p.alive);
  if (
    !isAliveTarget(payload.targetId) ||
    !isAliveTarget(payload.doctorTargetId) ||
    !isAliveTarget(payload.seerTargetId) ||
    !isAliveTarget(payload.priestTargetId) ||
    !isAliveTarget(payload.poisonTargetId) ||
    !isAliveTarget(payload.silenceTargetId) ||
    !isAliveTarget(payload.mysticTargetId) ||
    !isAliveTarget(payload.ravenTargetId) ||
    !isAliveTarget(payload.infectTargetId) ||
    !isAliveTarget(payload.fatherId) ||
    !isAliveTarget(payload.guardianAngelTargetId) ||
    !isAliveTarget(payload.fallenAngelTargetId) ||
    !isAliveTarget(payload.whiteWolfTargetId) ||
    !isAliveTarget(payload.targetA) ||
    !isAliveTarget(payload.targetB)
  ) {
    return { success: false, error: "Target must be a living player.", state };
  }

  // 1. Father Wolf choice & infection — ALL infections in Pass & Play are deferred to Dawn
  // so Bear, Seer, Fox, Doctor, and the victim never suffer shuffled-order paradoxes!
  if (player.roleId === "fatherWolf") {
    if (payload.fatherWolfAction === "infect" && payload.infectTargetId) {
      nextState.pendingNightActions.fatherWolfChoice = "infect";
      nextState.pendingNightActions.fatherWolfDeferredInfect = true;
      nextState.pendingNightActions.fatherWolfDeferredTargetId = payload.infectTargetId;
      nextState.pendingNightActions.werewolfTarget = null;
      nextState.pendingNightActions.originalDeaths =
        nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf");
    } else if (payload.fatherWolfAction === "infect") {
      // Deferred pack-target infection: applied at Dawn to the resolved wolf pack target
      nextState.pendingNightActions.fatherWolfChoice = "infect";
      nextState.pendingNightActions.fatherWolfDeferredInfect = true;
      nextState.pendingNightActions.fatherWolfDeferredTargetId = null;
    } else if (payload.fatherWolfAction === "kill") {
      nextState.pendingNightActions.fatherWolfChoice = "kill";
      nextState.pendingNightActions.fatherWolfDeferredInfect = false;
      nextState.pendingNightActions.fatherWolfDeferredTargetId = null;
    }
  }

  // 2. Black Wolf silence action (optional, separate from kill)
  if (player.roleId === "blackWolf" && payload.silenceTargetId) {
    nextState.silencedPlayerId = payload.silenceTargetId;
    nextState.roleState.blackWolf.lastSilencedId = payload.silenceTargetId;
    nextState.pendingNightActions.blackWolfTarget = payload.silenceTargetId;
    nextState = addStatus(nextState, payload.silenceTargetId, {
      type: PLAYER_STATUS.SILENCED,
      sourceRole: "blackWolf",
      sourcePlayerId: player.id,
    });
  }

  // 3. Mystic Wolf investigation
  if (player.roleId === "mysticWolf" && payload.mysticTargetId) {
    const targetPlayer = nextState.players.find((p) => p.id === payload.mysticTargetId);
    if (targetPlayer) {
      const visibleRole = getMysticVisibleRole(targetPlayer);
      const investigation = {
        targetId: payload.mysticTargetId,
        targetName: targetPlayer.name,
        targetRole: visibleRole,
        resultRole: visibleRole,
      };
      nextState.nightResults.mysticInvestigation = investigation;
      nextState.roleState.mysticWolf.history = [
        ...(nextState.roleState.mysticWolf.history || []),
        investigation,
      ];
      nextState.pendingNightActions.mysticWolfTarget = payload.mysticTargetId;
    }
  }

  // 3b. Fallen Angel curse action (optional, separate from pack kill vote)
  if (player.roleId === "fallenAngel" && payload.fallenAngelTargetId) {
    const lastByMe = nextState.roleState.fallenAngel.lastCursedByPlayer
      ? nextState.roleState.fallenAngel.lastCursedByPlayer[playerId]
      : nextState.roleState.fallenAngel.lastCursedId;
    if (lastByMe === payload.fallenAngelTargetId) {
      return {
        success: false,
        error: "Fallen Angel cannot curse the same player two nights in a row.",
        state,
      };
    }
    nextState.roleState.fallenAngel.lastCursedId = payload.fallenAngelTargetId;
    nextState.roleState.fallenAngel.lastCursedByPlayer = {
      ...(nextState.roleState.fallenAngel.lastCursedByPlayer || {}),
      [playerId]: payload.fallenAngelTargetId,
    };
    if (!nextState.pendingNightActions.fallenAngelCurseTargets.includes(payload.fallenAngelTargetId)) {
      nextState.pendingNightActions.fallenAngelCurseTargets.push(payload.fallenAngelTargetId);
    }
    const prevStatus =
      nextState.pendingNightActions.playerNightStatus[payload.fallenAngelTargetId] || {};
    nextState.pendingNightActions.playerNightStatus[payload.fallenAngelTargetId] = {
      ...prevStatus,
      cursed: true,
    };
    nextState = addStatus(nextState, payload.fallenAngelTargetId, {
      type: PLAYER_STATUS.CURSED,
      sourceRole: "fallenAngel",
      sourcePlayerId: playerId,
    });
  }

  // 3c. White Wolf one-time solo strike (optional, separate from pack kill vote)
  if (player.roleId === "whiteWolf" && payload.whiteWolfTargetId) {
    const wwState = nextState.roleState.whiteWolf;
    const alreadyUsed = Boolean(
      wwState.shotUsedByPlayer && Object.prototype.hasOwnProperty.call(wwState.shotUsedByPlayer, playerId)
        ? wwState.shotUsedByPlayer[playerId]
        : wwState.shotUsedByPlayer && Object.keys(wwState.shotUsedByPlayer).length > 0
        ? false
        : wwState.shotUsed,
    );
    if (!alreadyUsed) {
      nextState.roleState.whiteWolf.shotUsed = true;
      nextState.roleState.whiteWolf.shotUsedByPlayer = {
        ...(nextState.roleState.whiteWolf.shotUsedByPlayer || {}),
        [playerId]: true,
      };
      nextState.pendingNightActions.whiteWolfTarget = payload.whiteWolfTargetId;
      if (!nextState.pendingNightActions.whiteWolfTargets.includes(payload.whiteWolfTargetId)) {
        nextState.pendingNightActions.whiteWolfTargets.push(payload.whiteWolfTargetId);
      }
    }
  }

  // 4. Werewolf pack kill vote (skip if explicit infection target already locked)
  const immediateInfectLocked =
    nextState.pendingNightActions.fatherWolfChoice === "infect" &&
    (!nextState.pendingNightActions.fatherWolfDeferredInfect ||
      Boolean(nextState.pendingNightActions.fatherWolfDeferredTargetId));
  if (isWolf && payload.targetId && !immediateInfectLocked) {
    const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
    const roleDef = getRoleDefinition(player.roleId);
    const voteWeight =
      typeof payload.voteWeight === "number"
        ? payload.voteWeight
        : roleDef.voteWeight || 1;

    const wolfVote = {
      wolfId: player.id,
      wolfName: player.name,
      targetId: payload.targetId,
      targetName: targetPlayer?.name || "",
      message: (payload.message || "").trim(),
      intentChip: payload.intentChip || null,
      voteWeight,
    };

    const existingIndex = nextState.pendingNightActions.wolfVotes.findIndex(
      (v) => v.wolfId === player.id,
    );
    if (existingIndex >= 0) {
      nextState.pendingNightActions.wolfVotes[existingIndex] = wolfVote;
    } else {
      nextState.pendingNightActions.wolfVotes.push(wolfVote);
    }

    const livingWolves = nextState.players.filter(
      (p) => p.alive && getActualTeam(p) === TEAMS.WEREWOLF,
    );

    const resolvedTarget = resolveWolfKillTarget(
      nextState.pendingNightActions.wolfVotes,
      livingWolves,
      options.randomFn || Math.random,
    );

      if (resolvedTarget) {
      nextState.pendingNightActions.werewolfTarget = resolvedTarget;
      nextState.pendingNightActions.originalDeaths = [
        ...nextState.pendingNightActions.originalDeaths.filter((d) => d.reason !== "werewolf"),
        { playerId: resolvedTarget, reason: "werewolf" },
      ];
      const prevStatus = nextState.pendingNightActions.playerNightStatus[resolvedTarget] || {};
      nextState.pendingNightActions.playerNightStatus[resolvedTarget] = {
        ...prevStatus,
        attacked: true,
        attackReason: "werewolf",
        isAlive: !!prevStatus.revived || !!prevStatus.protected,
      };
    }
  }

  // 5. Original role abilities — run independently even if the player was infected (isWolf === true)!
  if (player.roleId === "doctor") {
    const doctorTargetId = payload.doctorTargetId || (!isWolf ? payload.targetId : null);
    if (doctorTargetId) {
      const lastByMe = nextState.roleState.doctor.lastProtectedByPlayer
        ? nextState.roleState.doctor.lastProtectedByPlayer[playerId]
        : nextState.roleState.doctor.lastProtectedId;
      if (lastByMe === doctorTargetId) {
        return {
          success: false,
          error: "Cannot protect the same player two nights in a row.",
          state,
        };
      }
      nextState.pendingNightActions.doctorTarget = doctorTargetId;
      nextState.roleState.doctor.lastProtectedId = doctorTargetId;
      nextState.roleState.doctor.lastProtectedByPlayer = {
        ...(nextState.roleState.doctor.lastProtectedByPlayer || {}),
        [playerId]: doctorTargetId,
      };
      if (!nextState.pendingNightActions.doctorProtections.some((p) => p.targetId === doctorTargetId)) {
        nextState.pendingNightActions.doctorProtections.push({
          targetId: doctorTargetId,
          doctorId: playerId,
        });
      }
      const prevStatus = nextState.pendingNightActions.playerNightStatus[doctorTargetId] || {};
      nextState.pendingNightActions.playerNightStatus[doctorTargetId] = {
        ...prevStatus,
        protected: true,
        isAlive: true,
      };
      nextState = addStatus(nextState, doctorTargetId, {
        type: PLAYER_STATUS.PROTECTED,
        sourceRole: "doctor",
        sourcePlayerId: playerId,
      });
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "doctor",
        abilityRole: "doctor",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.COMPLETED,
        targetPlayerId: doctorTargetId,
      });
    } else {
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "doctor",
        abilityRole: "doctor",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.SKIPPED,
        preserveCompletedOnPass: true,
      });
    }
  } else if (player.roleId === "seer") {
    const seerTargetId = payload.seerTargetId || (!isWolf ? payload.targetId : null);
    if (seerTargetId) {
      let resultTeam = null;
      const targetPlayer = nextState.players.find((p) => p.id === seerTargetId);
      resultTeam = targetPlayer ? getSeerVisibleTeam(targetPlayer) : null;
      if (nextState.pendingNightActions.seerTarget !== seerTargetId) {
        const investigation = {
          targetId: seerTargetId,
          targetName: targetPlayer?.name || "",
          targetRole: targetPlayer?.roleId || "",
          resultTeam,
        };
        nextState.nightResults.investigation = investigation;
        nextState.roleState.seer.history.push(investigation);
        nextState.pendingNightActions.seerTarget = seerTargetId;
      }
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "seer",
        abilityRole: "seer",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.COMPLETED,
        targetPlayerId: seerTargetId,
        resultTeam,
      });
    } else {
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "seer",
        abilityRole: "seer",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.SKIPPED,
        preserveCompletedOnPass: true,
      });
    }
  } else if (player.roleId === "witch") {
    if (payload.heal && payload.poisonTargetId) {
      return { success: false, error: "Witch cannot heal and poison in the same night.", state };
    }
    if (payload.heal && (nextState.roleState.witch.healingPotions ?? 1) > 0) {
      // Conditional save: potion consumption and refund are resolved at Dawn in resolveNight()
      nextState.pendingNightActions.witchHeal = true;
      nextState.pendingNightActions.witchHealActor = { roleId: "witch", playerId };
    }
    if (payload.poisonTargetId && (nextState.roleState.witch.poisonPotions ?? 1) > 0) {
      nextState.pendingNightActions.witchPoisonTarget = payload.poisonTargetId;
      if (!nextState.pendingNightActions.witchPoisonTargets.includes(payload.poisonTargetId)) {
        nextState.pendingNightActions.witchPoisonTargets.push(payload.poisonTargetId);
      }
      nextState.roleState.witch.poisonPotions = Math.max(
        0,
        nextState.roleState.witch.poisonPotions - 1,
      );
      const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] || {};
      nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] = {
        ...prevStatus,
        poisoned: true,
        isAlive: false,
      };
    }
  } else if (player.roleId === "cupid" && payload.targetA && payload.targetB) {
    nextState.lovers = [payload.targetA, payload.targetB];
    nextState = addStatus(nextState, payload.targetA, {
      type: PLAYER_STATUS.LOVER,
      sourceRole: "cupid",
      sourcePlayerId: player.id,
      metadata: { partnerId: payload.targetB },
    });
    nextState = addStatus(nextState, payload.targetB, {
      type: PLAYER_STATUS.LOVER,
      sourceRole: "cupid",
      sourcePlayerId: player.id,
      metadata: { partnerId: payload.targetA },
    });
  } else if (player.roleId === "bear" && state.nightNumber === 1) {
    const bearIndex = nextState.players.findIndex((p) => p.id === player.id);
    if (bearIndex >= 0) {
      const N = nextState.players.length;
      const left = nextState.players[(bearIndex - 1 + N) % N];
      const right = nextState.players[(bearIndex + 1) % N];
      const isDanger =
        getSeerVisibleTeam(left) === TEAMS.WEREWOLF ||
        getSeerVisibleTeam(right) === TEAMS.WEREWOLF;
      const result = isDanger ? "danger" : "safe";
      nextState.roleState.bear = { checked: true, result };
      nextState.nightResults.bearResult = result;
    }
  } else if (player.roleId === "wildChild" && state.nightNumber === 1 && payload.fatherId) {
    nextState.roleState.wildChild.fatherId = payload.fatherId;
    nextState.roleState.wildChild.fatherByPlayer = {
      ...(nextState.roleState.wildChild.fatherByPlayer || {}),
      [player.id]: payload.fatherId,
    };
    nextState.pendingNightActions.wildChildFatherId = payload.fatherId;
    nextState = addStatus(nextState, payload.fatherId, {
      type: PLAYER_STATUS.ROLE_MODEL,
      sourceRole: "wildChild",
      sourcePlayerId: player.id,
    });
  } else if (player.roleId === "fox" && payload.foxTargets && payload.foxTargets.length === 3) {
    const foxUses = nextState.roleState.fox?.usesRemaining ?? 2;
    if (foxUses > 0) {
      const hasWolf = payload.foxTargets.some((tid) => {
        const p = nextState.players.find((pl) => pl.id === tid);
        return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
      });
      const result = hasWolf ? "wolf_detected" : "all_innocent";
      const usesRemaining = hasWolf ? 0 : Math.max(0, foxUses - 1);
      const investigation = { targets: payload.foxTargets, result };
      nextState.roleState.fox = {
        usesRemaining,
        powerLost: Boolean(nextState.roleState.fox?.powerLost || hasWolf),
        history: [...(nextState.roleState.fox.history || []), investigation],
      };
      nextState.nightResults.foxResult = investigation;
    }
  } else if (player.roleId === "raven" && payload.ravenTargetId) {
    nextState.ravenTargetId = payload.ravenTargetId;
    nextState.roleState.raven.targetId = payload.ravenTargetId;
    nextState.pendingNightActions.ravenTarget = payload.ravenTargetId;
    nextState = addStatus(nextState, payload.ravenTargetId, {
      type: PLAYER_STATUS.MARKED,
      sourceRole: "raven",
      sourcePlayerId: player.id,
    });
  } else if (player.roleId === "priest" && (payload.priestTargetId || (!isWolf && payload.targetId))) {
    const priestTargetId = payload.priestTargetId || payload.targetId;
    const priestState = nextState.roleState.priest;
    const alreadyUsedByMe = priestState?.usedByPlayer
      ? Boolean(priestState.usedByPlayer[player.id])
      : Boolean(priestState?.holyWaterUsed);
    if (!alreadyUsedByMe) {
      nextState.roleState.priest.holyWaterUsed = true;
      nextState.roleState.priest.usedByPlayer = {
        ...(nextState.roleState.priest.usedByPlayer || {}),
        [player.id]: true,
      };
      nextState.pendingNightActions.priestTarget = priestTargetId;
      const targetPlayer = nextState.players.find((p) => p.id === priestTargetId);
      if (targetPlayer) {
        const isWolfTarget = isPlayerWolfTeam(targetPlayer);
        if (isWolfTarget) {
          if (!nextState.pendingNightActions.originalDeaths.some((d) => d.playerId === targetPlayer.id)) {
            nextState.pendingNightActions.originalDeaths.push({
              playerId: targetPlayer.id,
              reason: "priest_holy_water",
            });
          }
        } else {
          if (!nextState.pendingNightActions.originalDeaths.some((d) => d.playerId === player.id)) {
            nextState.pendingNightActions.originalDeaths.push({
              playerId: player.id,
              reason: "priest_backlash",
            });
          }
        }
      }
    }
  } else if (player.roleId === "guardianAngel") {
    const shieldTargetId = payload.guardianAngelTargetId || (!isWolf ? payload.targetId : null);
    if (shieldTargetId) {
      const lastByMe = nextState.roleState.guardianAngel.lastShieldedByPlayer
        ? nextState.roleState.guardianAngel.lastShieldedByPlayer[playerId]
        : nextState.roleState.guardianAngel.lastShieldedId;
      if (lastByMe === shieldTargetId) {
        return {
          success: false,
          error: "Guardian Angel cannot shield the same player two nights in a row.",
          state,
        };
      }
      nextState.roleState.guardianAngel.lastShieldedId = shieldTargetId;
      nextState.roleState.guardianAngel.lastShieldedByPlayer[playerId] = shieldTargetId;
      nextState.roleState.guardianAngel.shieldedTonightByPlayer[playerId] = shieldTargetId;
      if (!nextState.pendingNightActions.guardianAngelTargets.includes(shieldTargetId)) {
        nextState.pendingNightActions.guardianAngelTargets.push(shieldTargetId);
      }
      const prevStatus = nextState.pendingNightActions.playerNightStatus[shieldTargetId] || {};
      nextState.pendingNightActions.playerNightStatus[shieldTargetId] = {
        ...prevStatus,
        shielded: true,
        isAlive: true,
      };
      nextState = addStatus(nextState, shieldTargetId, {
        type: PLAYER_STATUS.SHIELDED,
        sourceRole: "guardianAngel",
        sourcePlayerId: playerId,
      });
    }
  } else if (player.roleId === "detective") {
    const targets = Array.isArray(payload.detectiveTargets) ? payload.detectiveTargets : [];
    if (targets.length === 2 && targets[0] !== targets[1] && !targets.includes(playerId)) {
      const pA = nextState.players.find((p) => p.id === targets[0] && p.alive);
      const pB = nextState.players.find((p) => p.id === targets[1] && p.alive);
      if (pA && pB && !nextState.pendingNightActions.detectiveTargets) {
        const rule = nextState.settings?.detectiveNeutralTeamRule || "with_village";
        const sameTeam =
          getDetectiveVisibleFaction(pA, rule) === getDetectiveVisibleFaction(pB, rule);
        const detectiveResult = {
          targetAId: pA.id,
          targetAName: pA.name,
          targetBId: pB.id,
          targetBName: pB.name,
          sameTeam,
        };
        nextState.nightResults.detectiveResult = detectiveResult;
        nextState.pendingNightActions.detectiveTargets = [pA.id, pB.id];
        nextState.roleState.detective.history = [
          ...(nextState.roleState.detective?.history || []),
          detectiveResult,
        ];
      }
    }
  } else if (player.roleId === "threeFaced") {
    const cycleIndex = (state.nightNumber - 1) % 3;
    if (cycleIndex === 0 && payload.targetId) {
      // Doctor
      if (nextState.roleState.threeFaced.lastProtectedId === payload.targetId) {
        return {
          success: false,
          error: "Cannot protect the same player two nights in a row.",
          state,
        };
      }
      nextState.pendingNightActions.doctorTarget = payload.targetId;
      nextState.roleState.threeFaced.lastProtectedId = payload.targetId;
      if (!nextState.pendingNightActions.doctorProtections.some((p) => p.targetId === payload.targetId)) {
        nextState.pendingNightActions.doctorProtections.push({
          targetId: payload.targetId,
          doctorId: playerId,
        });
      }
      const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.targetId] || {};
      nextState.pendingNightActions.playerNightStatus[payload.targetId] = {
        ...prevStatus,
        protected: true,
        isAlive: true,
      };
      nextState = addStatus(nextState, payload.targetId, {
        type: PLAYER_STATUS.PROTECTED,
        sourceRole: "threeFaced",
        sourcePlayerId: playerId,
      });
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "threeFaced",
        abilityRole: "doctor",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.COMPLETED,
        targetPlayerId: payload.targetId,
      });
    } else if (cycleIndex === 0) {
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "threeFaced",
        abilityRole: "doctor",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.SKIPPED,
        preserveCompletedOnPass: true,
      });
    } else if (cycleIndex === 1 && payload.targetId) {
      // Seer
      const targetPlayer = nextState.players.find((p) => p.id === payload.targetId);
      const resultTeam = targetPlayer ? getSeerVisibleTeam(targetPlayer) : null;
      const investigation = {
        targetId: payload.targetId,
        targetName: targetPlayer?.name || "",
        targetRole: targetPlayer?.roleId || "",
        resultTeam,
      };
      nextState.nightResults.investigation = investigation;
      nextState.pendingNightActions.seerTarget = payload.targetId;
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "threeFaced",
        abilityRole: "seer",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.COMPLETED,
        targetPlayerId: payload.targetId,
        resultTeam,
      });
    } else if (cycleIndex === 1) {
      nextState = recordNightMemoryAction(nextState, {
        nightNumber: nextState.nightNumber || 1,
        roleId: "threeFaced",
        abilityRole: "seer",
        actorPlayerIds: [playerId],
        status: NIGHT_MEMORY_STATUS.SKIPPED,
        preserveCompletedOnPass: true,
      });
    } else if (cycleIndex === 2) {
      // Witch
      if (payload.heal && payload.poisonTargetId) {
        return { success: false, error: "Cannot heal and poison in the same night.", state };
      }
      if (payload.heal && (nextState.roleState.threeFaced.healingPotions ?? 1) > 0) {
        // Conditional save: potion consumption and refund are resolved at Dawn in resolveNight()
        nextState.pendingNightActions.witchHeal = true;
        nextState.pendingNightActions.witchHealActor = { roleId: "threeFaced", playerId };
      }
      if (payload.poisonTargetId && (nextState.roleState.threeFaced.poisonPotions ?? 1) > 0) {
        nextState.pendingNightActions.witchPoisonTarget = payload.poisonTargetId;
        if (!nextState.pendingNightActions.witchPoisonTargets.includes(payload.poisonTargetId)) {
          nextState.pendingNightActions.witchPoisonTargets.push(payload.poisonTargetId);
        }
        nextState.roleState.threeFaced.poisonPotions = Math.max(
          0,
          nextState.roleState.threeFaced.poisonPotions - 1,
        );
        const prevStatus = nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] || {};
        nextState.pendingNightActions.playerNightStatus[payload.poisonTargetId] = {
          ...prevStatus,
          poisoned: true,
          isAlive: false,
        };
      }
    }
  }

  // Advance handoff queue
  const nextIndex = state.passPlay.handoffIndex + 1;
  if (nextIndex < state.passPlay.handoffQueue.length) {
    nextState.passPlay.handoffIndex = nextIndex;
    nextState.passPlay.handoffStage = HANDOFF_STAGES.HANDOFF;
    return { success: true, state: syncGamePlayerStatuses(nextState) };
  }

  // All players done -> Automatically resolve night!
  const resolved = resolveNight(nextState);
  return { success: true, state: resolved };
}

/**
 * Allows the Mayor on Day 1 to skip the Day 1 vote completely.
 * Skips straight to Night 2 and nullifies any Raven curse for that day.
 */
export function skipDay1Vote(state) {
  const dayNum = state?.dayNumber || state?.nightNumber || 1;
  if (
    dayNum !== 1 ||
    (state.phase !== GAME_PHASES.DISCUSSION && state.phase !== GAME_PHASES.VOTING)
  ) {
    return state;
  }

  let cleared = {
    ...state,
    ravenTargetId: null,
    votes: {},
    roleState: {
      ...state.roleState,
      raven: { ...(state.roleState?.raven || {}), targetId: null },
    },
    dayResults: {
      eliminatedPlayerId: null,
      tally: {},
      deaths: [],
      message: "Day 1 vote was skipped by the Mayor. Raven curse did not trigger.",
    },
  };
  for (const p of cleared.players || []) {
    cleared = removeStatus(cleared, p.id, PLAYER_STATUS.MARKED);
  }
  return startNight(cleared);
}

export function submitPassPlayVote(state, voterId, targetId, options = {}) {
  const player = state.players.find((p) => p.id === voterId);
  if (!player || !player.alive) {
    return { success: false, error: "Dead players cannot vote.", state };
  }

  const dayNum = state.dayNumber || state.nightNumber || 1;
  if (dayNum > 1 && (!targetId || targetId === "abstain")) {
    return {
      success: false,
      error: "Abstaining is only allowed on Day 1. Everyone must vote.",
      state,
    };
  }

  let nextState = {
    ...state,
    votes: {
      ...state.votes,
      [voterId]: targetId,
    },
    roleState: {
      ...state.roleState,
      raven: { ...state.roleState?.raven },
    },
    passPlay: { ...state.passPlay },
  };

  // Option A (Pass & Play "While voting" / after_votes): Raven places their +2 curse during their ballot
  const ravenNapTiming = state.settings?.ravenNapTiming || "before_votes";
  if (
    player.roleId === "raven" &&
    ravenNapTiming === "after_votes" &&
    options?.ravenTargetId
  ) {
    const ravenTarget = nextState.players.find(
      (p) => p.id === options.ravenTargetId && p.alive,
    );
    if (ravenTarget) {
      nextState.ravenTargetId = ravenTarget.id;
      nextState.roleState.raven.targetId = ravenTarget.id;
      // Do NOT attach public MARKED status mid-vote — keep Raven's choice hidden until verdict!
    }
  }

  const nextIndex = state.passPlay.handoffIndex + 1;
  if (nextIndex < state.passPlay.handoffQueue.length) {
    nextState.passPlay.handoffIndex = nextIndex;
    nextState.passPlay.handoffStage = HANDOFF_STAGES.HANDOFF;
    return { success: true, state: nextState };
  }

  // All votes collected -> Automatically resolve voting!
  const resolved = resolveVoting(nextState);
  return { success: true, state: resolved };
}

/**
 * Computes remaining limited ability counts for a role strictly from `gameState.roleState`.
 */
export function getRoleRemainingAbilities(gameState, roleId) {
  if (!gameState?.roleState) return null;
  const rs = gameState.roleState;
  switch (roleId) {
    case "witch":
      return {
        witchHeal: Math.max(0, rs.witch?.healingPotions ?? 0),
        witchPoison: Math.max(0, rs.witch?.poisonPotions ?? 0),
      };
    case "threeFaced":
      return {
        threeFacedHeal: Math.max(0, rs.threeFaced?.healingPotions ?? 0),
        threeFacedPoison: Math.max(0, rs.threeFaced?.poisonPotions ?? 0),
      };
    case "fox":
      return {
        foxInvestigation: rs.fox?.powerLost
          ? 0
          : Math.max(0, rs.fox?.usesRemaining ?? 0),
      };
    case "priest":
      return {
        priestHolyWater: rs.priest?.holyWaterUsed ? 0 : 1,
      };
    case "fatherWolf":
      return {
        fatherWolfInfection: rs.fatherWolf?.infectionUsed ? 0 : 1,
      };
    case "bear":
      return {
        bearWarning: rs.bear?.checked ? 0 : 1,
      };
    case "whiteWolf":
      return {
        whiteWolfKill: rs.whiteWolf?.shotUsed ? 0 : 1,
      };
    default:
      return null;
  }
}

/**
 * Applies a manual Narrator adjustment (+1/-1) directly to `gameState.roleState`,
 * keeping engine state as the single source of truth for ability counts.
 */
export function adjustRoleStateAbility(gameState, roleId, abilityId, delta) {
  if (!gameState?.roleState || !delta) return gameState;
  const rs = { ...gameState.roleState };

  if (roleId === "witch" || abilityId === "witchHeal" || abilityId === "witchPoison") {
    const witch = { ...(rs.witch || {}) };
    if (abilityId === "witchHeal") {
      witch.healingPotions = Math.max(0, (witch.healingPotions ?? 0) + delta);
    } else if (abilityId === "witchPoison") {
      witch.poisonPotions = Math.max(0, (witch.poisonPotions ?? 0) + delta);
    }
    rs.witch = witch;
  } else if (
    roleId === "threeFaced" ||
    abilityId === "threeFacedHeal" ||
    abilityId === "threeFacedPoison"
  ) {
    const tf = { ...(rs.threeFaced || {}) };
    if (abilityId === "threeFacedHeal") {
      tf.healingPotions = Math.max(0, (tf.healingPotions ?? 0) + delta);
    } else if (abilityId === "threeFacedPoison") {
      tf.poisonPotions = Math.max(0, (tf.poisonPotions ?? 0) + delta);
    }
    rs.threeFaced = tf;
  } else if (abilityId === "foxInvestigation") {
    const current = rs.fox?.powerLost ? 0 : (rs.fox?.usesRemaining ?? 2);
    const nextUses = Math.max(0, current + delta);
    rs.fox = {
      ...(rs.fox || {}),
      usesRemaining: nextUses,
      powerLost: nextUses === 0,
    };
  } else if (abilityId === "priestHolyWater") {
    const current = rs.priest?.holyWaterUsed ? 0 : 1;
    const nextUses = Math.max(0, current + delta);
    rs.priest = {
      ...(rs.priest || {}),
      holyWaterUsed: nextUses === 0,
    };
  } else if (abilityId === "fatherWolfInfection") {
    const current = rs.fatherWolf?.infectionUsed ? 0 : 1;
    const nextUses = Math.max(0, current + delta);
    rs.fatherWolf = {
      ...(rs.fatherWolf || {}),
      infectionUsed: nextUses === 0,
    };
  } else if (abilityId === "bearWarning") {
    const current = rs.bear?.checked ? 0 : 1;
    const nextUses = Math.max(0, current + delta);
    rs.bear = {
      ...(rs.bear || {}),
      checked: nextUses === 0,
    };
  } else if (abilityId === "whiteWolfKill") {
    const current = rs.whiteWolf?.shotUsed ? 0 : 1;
    const nextUses = Math.max(0, current + delta);
    rs.whiteWolf = {
      ...(rs.whiteWolf || {}),
      shotUsed: nextUses === 0,
    };
  }

  return {
    ...gameState,
    roleState: rs,
  };
}
