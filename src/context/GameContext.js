import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { countAssignedRoles, generateDistribution } from "../game/distribution";
import { prepareReplayConfig } from "../game/replay";
import {
  ASSIGNMENT_MODES,
  applyMayorOptionToSetup,
  clampRoleQuantity,
  deriveRoleQuantitiesFromManualIds,
  isRoleLockedInGameMode,
  reconcileManualAssignments,
  stripNarratorOnlyRoles,
  fillRemainingWithVillagers,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "../game/validation";
import { FALLBACK_ROLE, getRoleById } from "../data/roles";
import { applyPresetToSetup } from "../game/presets";
import {
  createInitialGameState,
  startNight,
  isNightInProgress,
  isNightResolved,
  proceedFromNightIntro,
  submitNightAction,
  proceedToDiscussion,
  proceedToHangmanBonusVote,
  proceedToVoting,
  submitVote,
  resolveVoting,
  submitDeathTrigger,
  proceedToNextNight,
  setPassPlayHandoffStage,
  submitPassPlayNightAction,
  submitPassPlayVote,
  skipDay1Vote,
  investigatePassPlayTarget,
  compareDetectivePassPlayTargets,
  startMayorElection,
  setMayorElectionCandidates,
  submitMayorVote,
  submitPassPlayMayorVote,
  resolveMayorElection,
  revealMayor,
  proceedFromMayorElection,
  getRoleRemainingAbilities,
  adjustRoleStateAbility,
} from "../game/engine/GameEngine.js";
import {
  migrateSnapshotStatuses,
  removeStatusesOnDeath,
  syncGamePlayerStatuses,
} from "../game/engine/PlayerStatusSystem.js";
import { GAME_MODES, GAME_PHASES, TEAMS } from "../game/engine/constants.js";
import { getPlayerTeam } from "../game/engine/roleRegistry.js";
import { checkWinCondition, computeInitialWolfCount } from "../game/engine/WinCondition.js";
import gameStorageService, { generateSessionId } from "../services/GameStorageService.js";
import customPresetService from "../services/CustomPresetService.js";
import { DEFAULT_GAME_SETTINGS, MAYOR_OPTIONS, normalizeGameSettings } from "../game/settings.js";

const DEFAULT_PLAYER_COUNT = 8;

const initialSetup = {
  selectedPresetId: "custom",
  playerCount: DEFAULT_PLAYER_COUNT,
  gameMode: GAME_MODES.PASS_AND_PLAY,
  assignmentMode: ASSIGNMENT_MODES.RANDOM,
  mayorOption: MAYOR_OPTIONS.ELECTED,
  // roleId -> quantity. Any role missing here is treated as 0.
  // This is the single source of truth for "how many of each role"
  // and is what makes multiple instances of the same role a simple
  // configuration value rather than a distinct role definition.
  roleQuantities: { werewolf: 2 },
  witchHealingPotions: 1,
  witchPoisonPotions: 1,
  collectPlayerNames: false,
  playerNames: [],
  manualRoleIds: [],
  settings: { ...DEFAULT_GAME_SETTINGS },
};

function clampPlayerCount(count) {
  const normalized = Math.floor(Number(count));
  if (!Number.isFinite(normalized)) return MIN_PLAYERS;
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, normalized));
}

function limitRoleQuantities(roleQuantities, maxTotal, lockedRoleId = null) {
  const next = { ...roleQuantities };
  let excess = Math.max(0, countAssignedRoles(next) - maxTotal);

  Object.keys(next)
    .reverse()
    .forEach((roleId) => {
      if (!excess) return;
      if (lockedRoleId && roleId === lockedRoleId) return;
      const quantity = Math.max(0, Math.floor(Number(next[roleId]) || 0));
      const reduction = Math.min(quantity, excess);
      next[roleId] = quantity - reduction;
      excess -= reduction;
    });

  if (excess > 0 && lockedRoleId && next[lockedRoleId]) {
    const quantity = Math.max(0, Math.floor(Number(next[lockedRoleId]) || 0));
    const reduction = Math.min(quantity, excess);
    next[lockedRoleId] = quantity - reduction;
  }

  return next;
}

function createAbilityState(roleId, setup) {
  const role = getRoleById(roleId);
  return (role?.abilities || []).reduce((state, ability) => {
    if (!ability.limited) return state;
    const setupVal = ability.setupKey
      ? setup?.[ability.setupKey] ?? setup?.settings?.[ability.setupKey]
      : ability.maxUses;
    const remaining = setupVal !== undefined ? setupVal : ability.maxUses;
    state[ability.id] = Math.max(0, Number(remaining) || 0);
    return state;
  }, {});
}

function areArraysEqual(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areDraftsEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    const va = a[key];
    const vb = b[key];
    if (Array.isArray(va) || Array.isArray(vb)) {
      if (!areArraysEqual(va, vb)) return false;
    } else if (va !== vb) {
      return false;
    }
  }
  return true;
}

const GameContext = createContext(null);
const GameActionsContext = createContext(null);

export function GameProvider({ children }) {
  const [setup, setSetup] = useState(initialSetup);
  // assignments: array of { playerId, roleId, playerName, revealed, alive },
  // one entry per player, in final (already shuffled or manually assigned) order.
  // null until the user starts distribution.
  const [assignments, setAssignments] = useState(null);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [abilityState, setAbilityState] = useState(null);
  const [secretWord, setSecretWordState] = useState("");
  const [gameState, setGameState] = useState(null);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const setupRef = useRef(setup);
  setupRef.current = setup;
  const assignmentsRef = useRef(assignments);
  assignmentsRef.current = assignments;
  const abilityStateRef = useRef(abilityState);
  abilityStateRef.current = abilityState;
  const prevResolvedAbilityStateRef = useRef(null);
  const [narratorHandoffConfirmed, setNarratorHandoffConfirmed] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [customPresets, setCustomPresets] = useState([]);
  const [draftSelections, setDraftSelections] = useState({});

  const updateDraftSelection = useCallback((actionKey, draft) => {
    if (!actionKey) return;
    setDraftSelections((prev) => {
      if (areDraftsEqual(prev[actionKey], draft)) return prev;
      return {
        ...prev,
        [actionKey]: draft,
      };
    });
  }, []);

  const clearDraftSelection = useCallback((actionKey) => {
    if (!actionKey) return;
    setDraftSelections((prev) => {
      if (!prev[actionKey]) return prev;
      const next = { ...prev };
      delete next[actionKey];
      return next;
    });
  }, []);

  const clearAllDraftSelections = useCallback(() => {
    setDraftSelections({});
  }, []);

  const refreshCustomPresets = useCallback(async () => {
    try {
      const list = await customPresetService.getCustomPresets();
      setCustomPresets(list || []);
      return list || [];
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    refreshCustomPresets();
  }, [refreshCustomPresets]);

  const saveCustomPreset = useCallback(
    async (presetData) => {
      const saved = await customPresetService.saveCustomPreset(presetData);
      await refreshCustomPresets();
      return saved;
    },
    [refreshCustomPresets]
  );

  const deleteCustomPreset = useCallback(
    async (id) => {
      const result = await customPresetService.deleteCustomPreset(id);
      await refreshCustomPresets();
      return result;
    },
    [refreshCustomPresets]
  );

  const ensureSessionId = useCallback(() => {
    setSessionId((existing) => existing || generateSessionId());
  }, []);

  const resolvedAbilityState = useMemo(() => {
    if (!assignments) return abilityState;
    const roleState = gameState?.roleState;
    if (!roleState) return abilityState;
    const prev = prevResolvedAbilityStateRef.current;
    let changed = !prev || prev.length !== assignments.length;
    const stateWithRole = { roleState };
    const next = assignments.map((a, idx) => {
      const engineAbilities = getRoleRemainingAbilities(stateWithRole, a.roleId);
      const base = abilityState?.[idx] || createAbilityState(a.roleId, setup);
      const merged = engineAbilities ? { ...base, ...engineAbilities } : base;
      const prevEntry = prev?.[idx];
      if (prevEntry && areDraftsEqual(prevEntry, merged)) {
        return prevEntry;
      }
      changed = true;
      return merged;
    });
    if (!changed && prev) {
      return prev;
    }
    prevResolvedAbilityStateRef.current = next;
    return next;
  }, [assignments, abilityState, gameState?.roleState, setup]);

  // Automatically persist game state changes when an active session exists.
  // Debounce non-terminal writes slightly so rapid taps don't serialize snapshots
  // synchronously on every frame; terminal game-over saves flush immediately.
  useEffect(() => {
    if (!assignments || !sessionId) return undefined;
    const isGameOver = Boolean(
      gameState?.gameOver || gameState?.phase === GAME_PHASES.GAME_OVER,
    );
    const status = isGameOver ? "completed" : "in_progress";

    const flushSave = () => {
      const snapshot = {
        id: sessionId,
        status,
        setup,
        assignments,
        abilityState: resolvedAbilityState,
        secretWord,
        currentPlayerIndex,
        narratorHandoffConfirmed,
        gameState,
      };
      gameStorageService.saveGameSnapshot(snapshot).catch(() => {});
    };

    if (isGameOver) {
      flushSave();
      return undefined;
    }

    const timer = setTimeout(flushSave, 150);
    return () => clearTimeout(timer);
  }, [
    sessionId,
    setup,
    assignments,
    resolvedAbilityState,
    secretWord,
    currentPlayerIndex,
    narratorHandoffConfirmed,
    gameState,
  ]);

  const resumeGameSession = useCallback((rawSession) => {
    if (!rawSession || !rawSession.id) return false;
    const savedSession = migrateSnapshotStatuses(rawSession);
    setSessionId(savedSession.id);
    if (savedSession.setup) {
      setSetup({
        ...initialSetup,
        ...savedSession.setup,
        mayorOption: savedSession.setup.mayorOption || MAYOR_OPTIONS.ELECTED,
        settings: normalizeGameSettings(savedSession.setup.settings),
      });
    }
    const normalizedAssignments = savedSession.assignments
      ? savedSession.assignments.map((a) => {
          const infected = Boolean(a.infected || a.secondaryRoleId === "werewolf");
          return {
            ...a,
            alive: a.alive !== false,
            infected,
            team: a.team || (infected ? TEAMS.WEREWOLF : getPlayerTeam({ roleId: a.roleId })),
            secondaryRoleId: a.secondaryRoleId || (infected ? "werewolf" : null),
            roles: a.roles || (infected ? [a.roleId, "werewolf"] : [a.roleId]),
            deathReason: a.deathReason || null,
            deathPhase: a.deathPhase || null,
            deathRound: a.deathRound || null,
          };
        })
      : null;
    setAssignments(normalizedAssignments);
    setAbilityState(savedSession.abilityState || null);
    setSecretWordState(savedSession.secretWord || "");
    setCurrentPlayerIndex(
      typeof savedSession.currentPlayerIndex === "number"
        ? savedSession.currentPlayerIndex
        : 0,
    );
    setNarratorHandoffConfirmed(
      savedSession.narratorHandoffConfirmed !== undefined
        ? savedSession.narratorHandoffConfirmed
        : true,
    );
    if (savedSession.gameState) {
      const restoredPlayers = (savedSession.gameState.players || []).map((p) => {
        const infected = Boolean(p.infected || p.secondaryRoleId === "werewolf");
        return {
          ...p,
          alive: p.alive !== false,
          infected,
          team: p.team || (infected ? TEAMS.WEREWOLF : getPlayerTeam(p)),
          secondaryRoleId: p.secondaryRoleId || (infected ? "werewolf" : null),
          roles: p.roles || (infected ? [p.roleId, "werewolf"] : [p.roleId]),
          deathReason: p.deathReason || null,
          deathPhase: p.deathPhase || null,
          deathRound: p.deathRound || null,
        };
      });
      const normalizedGameState = syncGamePlayerStatuses({
        ...savedSession.gameState,
        mayorOption:
          savedSession.gameState.mayorOption ||
          savedSession.setup?.mayorOption ||
          MAYOR_OPTIONS.ELECTED,
        settings: normalizeGameSettings(
          savedSession.gameState.settings || savedSession.setup?.settings,
        ),
        initialWolfCount:
          typeof savedSession.gameState.initialWolfCount === "number" &&
          Number.isFinite(savedSession.gameState.initialWolfCount)
            ? savedSession.gameState.initialWolfCount
            : computeInitialWolfCount(restoredPlayers),
        players: restoredPlayers,
      });
      gameStateRef.current = normalizedGameState;
      setGameState(normalizedGameState);
    } else {
      gameStateRef.current = null;
      setGameState(null);
    }
    return true;
  }, []);

  const deleteGameSession = useCallback(async (id) => {
    return await gameStorageService.deleteGame(id);
  }, []);

  const getRecentGameSessions = useCallback(async () => {
    return await gameStorageService.getRecentGames();
  }, []);

  const syncAssignmentsFromGameState = useCallback((nextState) => {
    if (!nextState || !nextState.players) return;
    setAssignments((prev) => {
      if (!prev) return prev;
      const playerMap = new Map(nextState.players.map((p) => [p.id, p]));
      let changed = false;
      const next = prev.map((a) => {
        const p = playerMap.get(a.playerId);
        if (!p) return a;
        const nextAlive = p.alive !== false;
        const nextInfected = Boolean(p.infected);
        const nextTeam = p.team || a.team;
        const nextSecondaryRoleId = p.secondaryRoleId || (p.infected ? "werewolf" : null);
        const nextRoles = p.roles || (p.infected ? [a.roleId, "werewolf"] : [a.roleId]);
        const nextTransformed = Boolean(p.transformed);
        const nextStatuses = p.statuses || a.statuses || [];
        const nextDeathReason = p.deathReason || null;
        const nextDeathPhase = p.deathPhase || null;
        const nextDeathRound = p.deathRound || null;

        if (
          a.alive === nextAlive &&
          Boolean(a.infected) === nextInfected &&
          a.team === nextTeam &&
          (a.secondaryRoleId || null) === nextSecondaryRoleId &&
          areArraysEqual(a.roles, nextRoles) &&
          Boolean(a.transformed) === nextTransformed &&
          areArraysEqual(a.statuses || [], nextStatuses) &&
          (a.deathReason || null) === nextDeathReason &&
          (a.deathPhase || null) === nextDeathPhase &&
          (a.deathRound || null) === nextDeathRound
        ) {
          return a;
        }

        changed = true;
        return {
          ...a,
          alive: nextAlive,
          infected: nextInfected,
          team: nextTeam,
          secondaryRoleId: nextSecondaryRoleId,
          roles: nextRoles,
          transformed: nextTransformed,
          statuses: nextStatuses,
          deathReason: nextDeathReason,
          deathPhase: nextDeathPhase,
          deathRound: nextDeathRound,
        };
      });
      return changed ? next : prev;
    });
  }, []);

  const buildEffectiveSetupForEngine = useCallback(() => {
    const currentAssignments = assignmentsRef.current;
    const currentAbilityState = abilityStateRef.current;
    const currentSetup = setupRef.current;
    if (!currentAssignments || !currentAbilityState) return currentSetup;
    const overrides = {};
    currentAssignments.forEach((a, idx) => {
      const ab = currentAbilityState[idx];
      if (!ab) return;
      if (a.roleId === "witch") {
        if (typeof ab.witchHeal === "number") overrides.witchHealingPotions = ab.witchHeal;
        if (typeof ab.witchPoison === "number") overrides.witchPoisonPotions = ab.witchPoison;
      } else if (a.roleId === "threeFaced") {
        if (typeof ab.threeFacedHeal === "number") overrides.threeFacedHealingPotions = ab.threeFacedHeal;
        if (typeof ab.threeFacedPoison === "number") overrides.threeFacedPoisonPotions = ab.threeFacedPoison;
      }
    });
    return { ...currentSetup, ...overrides };
  }, []);

  const initGameplay = useCallback(() => {
    const currentAssignments = assignmentsRef.current;
    if (!currentAssignments) return null;
    const initial = createInitialGameState({
      assignments: currentAssignments,
      setup: buildEffectiveSetupForEngine(),
    });
    gameStateRef.current = initial;
    setGameState(initial);
    return initial;
  }, [buildEffectiveSetupForEngine]);

  const engineStartNight = useCallback(() => {
    const currentAssignments = assignmentsRef.current;
    const current =
      gameStateRef.current ||
      createInitialGameState({
        assignments: currentAssignments,
        setup: buildEffectiveSetupForEngine(),
      });
    if (
      (current.phase === GAME_PHASES.NIGHT_INTRO || current.phase === GAME_PHASES.NIGHT_ACTION) &&
      !current.nightResolved &&
      current.nightNumber > 0
    ) {
      return current;
    }
    const next = startNight(current);
    gameStateRef.current = next;
    setGameState(next);
    syncAssignmentsFromGameState(next);
    return next;
  }, [buildEffectiveSetupForEngine, syncAssignmentsFromGameState]);

  const engineProceedFromNightIntro = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedFromNightIntro(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineSubmitNightAction = useCallback(
    (payload) => {
      const current = gameStateRef.current;
      if (!current) return { success: false, error: "No active game" };
      const result = submitNightAction(current, payload);
      if (result.success) {
        gameStateRef.current = result.state;
        setGameState(result.state);
        syncAssignmentsFromGameState(result.state);
      }
      return result;
    },
    [syncAssignmentsFromGameState],
  );

  const engineProceedToDiscussion = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedToDiscussion(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineProceedToHangmanBonusVote = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedToHangmanBonusVote(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineProceedToVoting = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedToVoting(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineSubmitVote = useCallback((vote) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = submitVote(current, vote);
    if (result.success) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const engineResolveVoting = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = resolveVoting(current);
    gameStateRef.current = next;
    setGameState(next);
    syncAssignmentsFromGameState(next);
    return next;
  }, [syncAssignmentsFromGameState]);

  const engineSubmitDeathTrigger = useCallback(
    (payload) => {
      const current = gameStateRef.current;
      if (!current) return { success: false, error: "No active game" };
      const result = submitDeathTrigger(current, payload);
      if (result.success) {
        gameStateRef.current = result.state;
        setGameState(result.state);
        syncAssignmentsFromGameState(result.state);
      }
      return result;
    },
    [syncAssignmentsFromGameState],
  );

  const engineProceedToNextNight = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedToNextNight(current);
    gameStateRef.current = next;
    setGameState(next);
    syncAssignmentsFromGameState(next);
    return next;
  }, [syncAssignmentsFromGameState]);

  const engineSetPassPlayHandoffStage = useCallback((stage) => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = setPassPlayHandoffStage(current, stage);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineInvestigatePassPlayTarget = useCallback((seerId, targetId) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = investigatePassPlayTarget(current, seerId, targetId);
    if (result.success) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const engineCompareDetectivePassPlayTargets = useCallback(
    (detectiveId, targetAId, targetBId) => {
      const current = gameStateRef.current;
      if (!current) return { success: false, error: "No active game" };
      const result = compareDetectivePassPlayTargets(
        current,
        detectiveId,
        targetAId,
        targetBId,
      );
      if (result.success) {
        gameStateRef.current = result.state;
        setGameState(result.state);
      }
      return result;
    },
    [],
  );

  const engineSubmitPassPlayNightAction = useCallback(
    (playerId, payload) => {
      const current = gameStateRef.current;
      if (!current) return { success: false, error: "No active game" };
      const result = submitPassPlayNightAction(current, playerId, payload);
      if (result.success) {
        gameStateRef.current = result.state;
        setGameState(result.state);
        syncAssignmentsFromGameState(result.state);
      }
      return result;
    },
    [syncAssignmentsFromGameState],
  );

  const engineSubmitPassPlayVote = useCallback(
    (voterId, targetId, options) => {
      const current = gameStateRef.current;
      if (!current) return { success: false, error: "No active game" };
      const result = submitPassPlayVote(current, voterId, targetId, options);
      if (result.success) {
        gameStateRef.current = result.state;
        setGameState(result.state);
        syncAssignmentsFromGameState(result.state);
      }
      return result;
    },
    [syncAssignmentsFromGameState],
  );

  const engineSkipDay1Vote = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = skipDay1Vote(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineStartMayorElection = useCallback((options = {}) => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = startMayorElection(current, options);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineSetMayorElectionCandidates = useCallback((candidateIds, options = {}) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = setMayorElectionCandidates(current, candidateIds, options);
    if (result.success) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const engineSubmitMayorVote = useCallback((voterId, targetId) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = submitMayorVote(current, voterId, targetId);
    if (result.success) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const engineSubmitPassPlayMayorVote = useCallback((voterId, targetId, options = {}) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = submitPassPlayMayorVote(current, voterId, targetId, options);
    if (result.success) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const engineResolveMayorElection = useCallback((options = {}) => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = resolveMayorElection(current, options);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineProceedFromMayorElection = useCallback(() => {
    const current = gameStateRef.current;
    if (!current) return null;
    const next = proceedFromMayorElection(current);
    gameStateRef.current = next;
    setGameState(next);
    return next;
  }, []);

  const engineRevealMayor = useCallback((targetPlayerId = null) => {
    const current = gameStateRef.current;
    if (!current) return { success: false, error: "No active game" };
    const result = revealMayor(current, targetPlayerId);
    if (result.success && result.state) {
      gameStateRef.current = result.state;
      setGameState(result.state);
    }
    return result;
  }, []);

  const applyPreset = useCallback((presetId) => {
    if (!presetId || presetId === "custom") {
      setSetup((prev) => ({
        ...prev,
        selectedPresetId: "custom",
      }));
      return;
    }
    setSetup((prev) => {
      const applied = applyPresetToSetup(prev, presetId, customPresets);
      const next =
        applied.gameMode === GAME_MODES.PASS_AND_PLAY
          ? stripNarratorOnlyRoles(applied).setup
          : applied;
      return {
        ...next,
        manualRoleIds: reconcileManualAssignments(prev.manualRoleIds, next),
      };
    });
  }, [customPresets]);

  const setPlayerCount = useCallback((count) => {
    const nextPlayerCount = clampPlayerCount(count);
    setSetup((prev) => {
      if (prev.playerCount === nextPlayerCount) return prev;
      const nextRoles = limitRoleQuantities(prev.roleQuantities, nextPlayerCount);
      const intermediate = {
        ...prev,
        playerCount: nextPlayerCount,
        roleQuantities: nextRoles,
      };
      return {
        ...intermediate,
        selectedPresetId: "custom",
        playerNames: prev.playerNames.slice(0, nextPlayerCount),
        manualRoleIds: reconcileManualAssignments(prev.manualRoleIds, intermediate),
      };
    });
  }, []);

  const setMayorOption = useCallback((option) => {
    setSetup((prev) => applyMayorOptionToSetup(prev, option).setup);
  }, []);

  const updateGameSettings = useCallback((partial) => {
    if (!partial || typeof partial !== "object") return;
    setSetup((prev) => {
      const currentSettings = prev.settings || DEFAULT_GAME_SETTINGS;
      const entries = Object.entries(partial);
      const hasChange = entries.some(([k, v]) => currentSettings[k] !== v);
      if (!hasChange) return prev;
      const updatedSettings = {
        ...currentSettings,
        ...partial,
      };
      return {
        ...prev,
        settings: updatedSettings,
        witchHealingPotions:
          typeof updatedSettings.witchHealingPotions === "number"
            ? updatedSettings.witchHealingPotions
            : prev.witchHealingPotions,
        witchPoisonPotions:
          typeof updatedSettings.witchPoisonPotions === "number"
            ? updatedSettings.witchPoisonPotions
            : prev.witchPoisonPotions,
      };
    });
  }, []);

  const resetGameSettings = useCallback(() => {
    setSetup((prev) => ({
      ...prev,
      witchHealingPotions: 1,
      witchPoisonPotions: 1,
      settings: { ...DEFAULT_GAME_SETTINGS },
    }));
  }, []);

  const setGameMode = useCallback((gameMode) => {
    setSetup((prev) => {
      if (prev.gameMode === gameMode) return prev;
      const next = { ...prev, gameMode };
      if (gameMode === GAME_MODES.PASS_AND_PLAY) {
        return stripNarratorOnlyRoles(next).setup;
      }
      return next;
    });
  }, []);

  const setAssignmentMode = useCallback((assignmentMode) => {
    setSetup((prev) => {
      const nextCollect =
        assignmentMode === ASSIGNMENT_MODES.MANUAL ? true : prev.collectPlayerNames;
      if (prev.assignmentMode === assignmentMode && prev.collectPlayerNames === nextCollect) {
        return prev;
      }
      return {
        ...prev,
        assignmentMode,
        collectPlayerNames: nextCollect,
      };
    });
  }, []);

  const applyRoleQuantityUpdate = useCallback((prev, roleId, computeTarget, skipIfUnchanged = false) => {
    if (roleId === "mayor" && prev.mayorOption !== MAYOR_OPTIONS.ROLE) {
      return prev;
    }
    if (isRoleLockedInGameMode(roleId, prev.gameMode)) {
      return prev;
    }
    const currentQuantity = Math.max(
      0,
      Math.floor(Number(prev.roleQuantities[roleId]) || 0),
    );
    const otherRolesTotal =
      countAssignedRoles(prev.roleQuantities) - currentQuantity;
    const availableSlots = Math.max(0, prev.playerCount - otherRolesTotal);
    const clamped = clampRoleQuantity(
      roleId,
      computeTarget(currentQuantity),
      prev.mayorOption,
      prev.gameMode,
    );
    const nextQuantity = Math.min(availableSlots, clamped);

    if (skipIfUnchanged && nextQuantity === currentQuantity) return prev;

    const nextSetup = {
      ...prev,
      selectedPresetId: "custom",
      roleQuantities: {
        ...prev.roleQuantities,
        [roleId]: nextQuantity,
      },
    };
    return {
      ...nextSetup,
      manualRoleIds: reconcileManualAssignments(prev.manualRoleIds, nextSetup),
    };
  }, []);

  const setRoleQuantity = useCallback((roleId, quantity) => {
    setSetup((prev) => applyRoleQuantityUpdate(prev, roleId, () => quantity, false));
  }, [applyRoleQuantityUpdate]);

  const adjustRoleQuantity = useCallback((roleId, delta) => {
    setSetup((prev) => applyRoleQuantityUpdate(prev, roleId, (curr) => curr + delta, true));
  }, [applyRoleQuantityUpdate]);

  const setWitchPotionQuantity = useCallback((key, quantity) => {
    setSetup((prev) => ({
      ...prev,
      selectedPresetId: "custom",
      [key]: Math.max(0, Math.floor(Number(quantity) || 0)),
    }));
  }, []);

  const setCollectPlayerNames = useCallback((value) => {
    setSetup((prev) => {
      const nextCollect =
        prev.assignmentMode === ASSIGNMENT_MODES.MANUAL ? true : value;
      if (prev.collectPlayerNames === nextCollect) return prev;
      return {
        ...prev,
        collectPlayerNames: nextCollect,
      };
    });
  }, []);

  const setPlayerNameAt = useCallback((index, name) => {
    setSetup((prev) => {
      if (prev.playerNames[index] === name) return prev;
      const playerNames = prev.playerNames.slice();
      playerNames[index] = name;
      return { ...prev, playerNames };
    });
  }, []);

  const setManualRoleAt = useCallback((index, roleId) => {
    setSetup((prev) => {
      const nextRoleId = roleId || null;
      if ((prev.manualRoleIds?.[index] || null) === nextRoleId && Array.isArray(prev.manualRoleIds) && prev.manualRoleIds.length === prev.playerCount) {
        return prev;
      }
      const manualRoleIds = Array.from(
        { length: prev.playerCount },
        (_, idx) => prev.manualRoleIds?.[idx] || null,
      );
      manualRoleIds[index] = nextRoleId;
      return {
        ...prev,
        manualRoleIds,
      };
    });
  }, []);

  const clearManualRoles = useCallback(() => {
    setSetup((prev) => ({
      ...prev,
      manualRoleIds: [],
    }));
  }, []);

  const fillRemainingManualRolesWithVillager = useCallback(() => {
    const result = fillRemainingWithVillagers(setup.manualRoleIds, setup);
    setSetup((prev) => ({
      ...prev,
      manualRoleIds: result.manualRoleIds,
    }));
    return result;
  }, [setup]);

  const startDistribution = useCallback(() => {
    const pool = generateDistribution(setup.roleQuantities, setup.playerCount);
    setAssignments(
      pool.map((roleId, index) => ({
        playerId: `player-${index + 1}`,
        roleId,
        playerName: setup.collectPlayerNames
          ? (setup.playerNames[index] || "").trim()
          : "",
        revealed: false,
        alive: true,
        infected: false,
        team: getPlayerTeam({ roleId }),
        secondaryRoleId: null,
        roles: [roleId],
        deathReason: null,
      })),
    );
    setAbilityState(pool.map((roleId) => createAbilityState(roleId, setup)));
    setCurrentPlayerIndex(0);
    setNarratorHandoffConfirmed(false);
  }, [setup]);

  // Starts a game using exact narrator-assigned roles without shuffling.
  const startManualDistribution = useCallback(
    (overrideRoleIds) => {
      const roleIds = Array.from(
        { length: setup.playerCount },
        (_, index) =>
          (overrideRoleIds ? overrideRoleIds[index] : setup.manualRoleIds?.[index]) ||
          FALLBACK_ROLE?.id ||
          "villager",
      );
      const derivedQuantities = deriveRoleQuantitiesFromManualIds(
        roleIds,
        setup.playerCount,
      );
      const updatedSetup = {
        ...setup,
        assignmentMode: ASSIGNMENT_MODES.MANUAL,
        collectPlayerNames: true,
        manualRoleIds: roleIds,
        roleQuantities: derivedQuantities,
      };
      setSetup(updatedSetup);
      setAssignments(
        roleIds.map((roleId, index) => ({
          playerId: `player-${index + 1}`,
          roleId,
          playerName: (setup.playerNames[index] || `Player ${index + 1}`).trim(),
          revealed: false,
          alive: true,
          infected: false,
          team: getPlayerTeam({ roleId }),
          secondaryRoleId: null,
          roles: [roleId],
          deathReason: null,
        })),
      );
      setAbilityState(
        roleIds.map((roleId) => createAbilityState(roleId, updatedSetup)),
      );
      setCurrentPlayerIndex(0);
      setNarratorHandoffConfirmed(false);
    },
    [setup],
  );

  const adjustAbilityRemaining = useCallback(
    (assignmentIndex, abilityId, delta) => {
      setAbilityState((prev) => {
        if (!prev || !prev[assignmentIndex]) return prev;
        const next = prev.slice();
        const current = prev[assignmentIndex][abilityId] || 0;
        next[assignmentIndex] = {
          ...next[assignmentIndex],
          [abilityId]: Math.max(0, current + delta),
        };
        return next;
      });
      const roleId = assignments?.[assignmentIndex]?.roleId;
      if (roleId) {
        setGameState((prev) =>
          prev ? adjustRoleStateAbility(prev, roleId, abilityId, delta) : prev,
        );
      }
    },
    [assignments],
  );

  const setSecretWord = useCallback((value) => setSecretWordState(value), []);

  const isPlayerNameTaken = useCallback(
    (name, excludeIndex = currentPlayerIndex) => {
      const normalizedName = String(name || "")
        .trim()
        .toLocaleLowerCase();
      if (!normalizedName || !assignments) return false;
      return assignments.some(
        (assignment, index) =>
          index !== excludeIndex &&
          assignment.playerName.trim().toLocaleLowerCase() === normalizedName,
      );
    },
    [assignments, currentPlayerIndex],
  );

  const recordCurrentPlayerName = useCallback(
    (name) => {
      setAssignments((prev) => {
        if (!prev) return prev;
        const next = prev.slice();
        next[currentPlayerIndex] = {
          ...next[currentPlayerIndex],
          playerName: name,
        };
        return next;
      });
    },
    [currentPlayerIndex],
  );

  const markCurrentPlayerRevealed = useCallback(() => {
    setAssignments((prev) => {
      if (!prev) return prev;
      const next = prev.slice();
      next[currentPlayerIndex] = {
        ...next[currentPlayerIndex],
        revealed: true,
      };
      return next;
    });
  }, [currentPlayerIndex]);

  const setPlayerAlive = useCallback((playerId, alive) => {
    setAssignments((prev) => {
      if (!prev) return prev;
      return prev.map((assignment) =>
        assignment.playerId === playerId
          ? {
              ...assignment,
              alive,
              deathReason: alive ? null : (assignment.deathReason || "narrator_mark"),
              deathPhase: alive ? null : assignment.deathPhase,
              deathRound: alive ? null : assignment.deathRound,
            }
          : assignment,
      );
    });
    setGameState((prev) => {
      if (!prev) return prev;
      let next = {
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                alive,
                deathReason: alive ? null : (p.deathReason || "narrator_mark"),
                deathPhase: alive ? null : p.deathPhase,
                deathRound: alive ? null : p.deathRound,
              }
            : p,
        ),
      };
      if (!alive) {
        next = removeStatusesOnDeath(next, playerId);
      }
      const win = checkWinCondition(next);
      if (win.ended) {
        return syncGamePlayerStatuses({
          ...next,
          phase: GAME_PHASES.GAME_OVER,
          gameOver: true,
          winner: win.winner,
          winReason: win.reason,
        });
      } else if (prev.gameOver) {
        return syncGamePlayerStatuses({
          ...next,
          phase: prev.nightNumber > 0 ? GAME_PHASES.DAYBREAK : GAME_PHASES.SETUP,
          gameOver: false,
          winner: null,
          winReason: null,
        });
      }
      return syncGamePlayerStatuses(next);
    });
  }, []);

  const confirmNarratorHandoff = useCallback(() => {
    setNarratorHandoffConfirmed(true);
    setSessionId((existing) => existing || generateSessionId());
  }, []);

  const advanceToNextPlayer = useCallback(() => {
    setCurrentPlayerIndex((idx) => idx + 1);
  }, []);

  // Discards the current distribution (used by "Restart Game") but
  // keeps the setup configuration so the user lands back on
  // confirmation with the same role counts or manual assignments.
  const resetGame = useCallback(() => {
    setSessionId(null);
    setAssignments(null);
    setAbilityState(null);
    setCurrentPlayerIndex(0);
    setNarratorHandoffConfirmed(false);
    setSecretWordState("");
    gameStateRef.current = null;
    setGameState(null);
    setDraftSelections({});
  }, []);

  const playAgainRandomize = useCallback(() => {
    const replay = prepareReplayConfig({
      setup,
      assignments,
      assignmentMode: ASSIGNMENT_MODES.RANDOM,
    });
    setSessionId(generateSessionId());
    setSetup(replay.setup);
    setAssignments(replay.assignments);
    setAbilityState(
      (replay.assignments || []).map((a) => createAbilityState(a.roleId, replay.setup)),
    );
    setCurrentPlayerIndex(0);
    setNarratorHandoffConfirmed(false);
    setSecretWordState("");
    gameStateRef.current = null;
    setGameState(null);
    setDraftSelections({});
  }, [setup, assignments]);

  const playAgainManual = useCallback(() => {
    const replay = prepareReplayConfig({
      setup,
      assignments,
      assignmentMode: ASSIGNMENT_MODES.MANUAL,
    });
    setSessionId(null);
    setSetup(replay.setup);
    setAssignments(null);
    setAbilityState(null);
    setCurrentPlayerIndex(0);
    setNarratorHandoffConfirmed(false);
    setSecretWordState("");
    gameStateRef.current = null;
    setGameState(null);
    setDraftSelections({});
  }, [setup, assignments]);

  // Full reset back to defaults (used by "Return to Main Screen").
  const resetSetup = useCallback(() => {
    setSessionId((prev) => (prev === null ? prev : null));
    setSetup((prev) => (prev === initialSetup ? prev : initialSetup));
    setAssignments((prev) => (prev === null ? prev : null));
    setAbilityState((prev) => (prev === null ? prev : null));
    setCurrentPlayerIndex((prev) => (prev === 0 ? prev : 0));
    setNarratorHandoffConfirmed((prev) => (prev === false ? prev : false));
    setSecretWordState((prev) => (prev === "" ? prev : ""));
    gameStateRef.current = null;
    setGameState((prev) => (prev === null ? prev : null));
    setDraftSelections((prev) => (Object.keys(prev).length === 0 ? prev : {}));
  }, []);

  const totalPlayers = setup.playerCount;
  const isComplete = assignments
    ? currentPlayerIndex >= assignments.length
    : false;
  const currentAssignment =
    assignments && !isComplete ? assignments[currentPlayerIndex] : null;

  const value = useMemo(
    () => ({
      setup,
      applyPreset,
      setGameMode,
      setAssignmentMode,
      setMayorOption,
      updateGameSettings,
      resetGameSettings,
      setPlayerCount,
      setRoleQuantity,
      adjustRoleQuantity,
      setWitchPotionQuantity,
      setCollectPlayerNames,
      setPlayerNameAt,
      setManualRoleAt,
      clearManualRoles,
      fillRemainingManualRolesWithVillager,
      assignments,
      abilityState: resolvedAbilityState,
      secretWord,
      gameState,
      initGameplay,
      engineStartNight,
      engineProceedFromNightIntro,
      engineSubmitNightAction,
      engineProceedToDiscussion,
      engineProceedToHangmanBonusVote,
      engineProceedToVoting,
      engineSubmitVote,
      engineResolveVoting,
      engineSubmitDeathTrigger,
      engineProceedToNextNight,
      engineSetPassPlayHandoffStage,
      engineInvestigatePassPlayTarget,
      engineCompareDetectivePassPlayTargets,
      engineSubmitPassPlayNightAction,
      engineSubmitPassPlayVote,
      engineSkipDay1Vote,
      engineStartMayorElection,
      engineSetMayorElectionCandidates,
      engineSubmitMayorVote,
      engineSubmitPassPlayMayorVote,
      engineResolveMayorElection,
      engineRevealMayor,
      engineProceedFromMayorElection,
      startDistribution,
      startManualDistribution,
      adjustAbilityRemaining,
      setSecretWord,
      isPlayerNameTaken,
      currentPlayerIndex,
      currentAssignment,
      totalPlayers,
      isComplete,
      narratorHandoffConfirmed,
      confirmNarratorHandoff,
      recordCurrentPlayerName,
      markCurrentPlayerRevealed,
      setPlayerAlive,
      advanceToNextPlayer,
      resetGame,
      playAgainRandomize,
      playAgainManual,
      resetSetup,
      sessionId,
      ensureSessionId,
      resumeGameSession,
      deleteGameSession,
      getRecentGameSessions,
      customPresets,
      refreshCustomPresets,
      saveCustomPreset,
      deleteCustomPreset,
      draftSelections,
      updateDraftSelection,
      clearDraftSelection,
      clearAllDraftSelections,
    }),
    [
      setup,
      assignments,
      resolvedAbilityState,
      secretWord,
      gameState,
      initGameplay,
      engineStartNight,
      engineProceedFromNightIntro,
      engineSubmitNightAction,
      engineProceedToDiscussion,
      engineProceedToHangmanBonusVote,
      engineProceedToVoting,
      engineSubmitVote,
      engineResolveVoting,
      engineSubmitDeathTrigger,
      engineProceedToNextNight,
      engineSetPassPlayHandoffStage,
      engineInvestigatePassPlayTarget,
      engineCompareDetectivePassPlayTargets,
      engineSubmitPassPlayNightAction,
      engineSubmitPassPlayVote,
      engineSkipDay1Vote,
      engineStartMayorElection,
      engineSetMayorElectionCandidates,
      engineSubmitMayorVote,
      engineSubmitPassPlayMayorVote,
      engineResolveMayorElection,
      engineRevealMayor,
      engineProceedFromMayorElection,
      currentPlayerIndex,
      currentAssignment,
      totalPlayers,
      isComplete,
      narratorHandoffConfirmed,
      confirmNarratorHandoff,
      setGameMode,
      setAssignmentMode,
      setMayorOption,
      updateGameSettings,
      resetGameSettings,
      applyPreset,
      setPlayerCount,
      setRoleQuantity,
      adjustRoleQuantity,
      setWitchPotionQuantity,
      setCollectPlayerNames,
      setPlayerNameAt,
      setManualRoleAt,
      clearManualRoles,
      fillRemainingManualRolesWithVillager,
      startDistribution,
      startManualDistribution,
      adjustAbilityRemaining,
      setSecretWord,
      isPlayerNameTaken,
      recordCurrentPlayerName,
      markCurrentPlayerRevealed,
      setPlayerAlive,
      advanceToNextPlayer,
      confirmNarratorHandoff,
      resetGame,
      playAgainRandomize,
      playAgainManual,
      resetSetup,
      sessionId,
      ensureSessionId,
      resumeGameSession,
      deleteGameSession,
      getRecentGameSessions,
      customPresets,
      refreshCustomPresets,
      saveCustomPreset,
      deleteCustomPreset,
      draftSelections,
      updateDraftSelection,
      clearDraftSelection,
      clearAllDraftSelections,
    ],
  );

  const actionsValue = useMemo(
    () => ({
      resetSetup,
      resetGame,
      resumeGameSession,
    }),
    [resetSetup, resetGame, resumeGameSession],
  );

  return (
    <GameActionsContext.Provider value={actionsValue}>
      <GameContext.Provider value={value}>{children}</GameContext.Provider>
    </GameActionsContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within a GameProvider");
  return ctx;
}

export function useGameActions() {
  const ctx = useContext(GameActionsContext);
  if (!ctx) throw new Error("useGameActions must be used within a GameProvider");
  return ctx;
}
