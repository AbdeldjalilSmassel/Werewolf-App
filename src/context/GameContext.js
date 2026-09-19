import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { countAssignedRoles, generateDistribution } from "../game/distribution";
import { MAX_PLAYERS, MIN_PLAYERS } from "../game/validation";
import { getRoleById } from "../data/roles";

const DEFAULT_PLAYER_COUNT = 8;

const initialSetup = {
  playerCount: DEFAULT_PLAYER_COUNT,
  // roleId -> quantity. Any role missing here is treated as 0.
  // This is the single source of truth for "how many of each role"
  // and is what makes multiple instances of the same role a simple
  // configuration value rather than a distinct role definition.
  roleQuantities: { werewolf: 2 },
  witchHealingPotions: 1,
  witchPoisonPotions: 1,
  collectPlayerNames: false,
  playerNames: [],
};

function clampPlayerCount(count) {
  const normalized = Math.floor(Number(count));
  if (!Number.isFinite(normalized)) return MIN_PLAYERS;
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, normalized));
}

function limitRoleQuantities(roleQuantities, maxTotal) {
  const next = { ...roleQuantities };
  let excess = Math.max(0, countAssignedRoles(next) - maxTotal);

  Object.keys(next)
    .reverse()
    .forEach((roleId) => {
      if (!excess) return;
      const quantity = Math.max(0, Math.floor(Number(next[roleId]) || 0));
      const reduction = Math.min(quantity, excess);
      next[roleId] = quantity - reduction;
      excess -= reduction;
    });

  return next;
}

function createAbilityState(roleId, setup) {
  const role = getRoleById(roleId);
  return (role?.abilities || []).reduce((state, ability) => {
    if (!ability.limited) return state;
    const remaining = ability.setupKey
      ? setup[ability.setupKey]
      : ability.maxUses;
    state[ability.id] = Math.max(0, Number(remaining) || 0);
    return state;
  }, {});
}

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [setup, setSetup] = useState(initialSetup);
  // assignments: array of { playerId, roleId, playerName, revealed, alive },
  // one entry per player, in final (already shuffled) order. null until the
  // user starts distribution.
  const [assignments, setAssignments] = useState(null);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [abilityState, setAbilityState] = useState(null);
  const [secretWord, setSecretWordState] = useState("");

  const setPlayerCount = useCallback((count) => {
    const nextPlayerCount = clampPlayerCount(count);
    setSetup((prev) => ({
      ...prev,
      playerCount: nextPlayerCount,
      roleQuantities: limitRoleQuantities(prev.roleQuantities, nextPlayerCount),
      playerNames: prev.playerNames.slice(0, nextPlayerCount),
    }));
  }, []);

  const setRoleQuantity = useCallback((roleId, quantity) => {
    setSetup((prev) => {
      const currentQuantity = Math.max(
        0,
        Math.floor(Number(prev.roleQuantities[roleId]) || 0),
      );
      const otherRolesTotal =
        countAssignedRoles(prev.roleQuantities) - currentQuantity;
      const availableSlots = Math.max(0, prev.playerCount - otherRolesTotal);
      const nextQuantity = Math.min(
        availableSlots,
        Math.max(0, Math.floor(Number(quantity) || 0)),
      );

      return {
        ...prev,
        roleQuantities: {
          ...prev.roleQuantities,
          [roleId]: nextQuantity,
        },
      };
    });
  }, []);

  const setWitchPotionQuantity = useCallback((key, quantity) => {
    setSetup((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.floor(Number(quantity) || 0)),
    }));
  }, []);

  const setCollectPlayerNames = useCallback((value) => {
    setSetup((prev) => ({ ...prev, collectPlayerNames: value }));
  }, []);

  const setPlayerNameAt = useCallback((index, name) => {
    setSetup((prev) => {
      const playerNames = prev.playerNames.slice();
      playerNames[index] = name;
      return { ...prev, playerNames };
    });
  }, []);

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
      })),
    );
    setAbilityState(pool.map((roleId) => createAbilityState(roleId, setup)));
    setCurrentPlayerIndex(0);
  }, [setup]);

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
    },
    [],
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
          ? { ...assignment, alive }
          : assignment,
      );
    });
  }, []);

  const advanceToNextPlayer = useCallback(() => {
    setCurrentPlayerIndex((idx) => idx + 1);
  }, []);

  // Discards the current distribution (used by "Restart Game") but
  // keeps the setup configuration so the user lands back on
  // confirmation with the same role counts.
  const resetGame = useCallback(() => {
    setAssignments(null);
    setAbilityState(null);
    setCurrentPlayerIndex(0);
    setSecretWordState("");
  }, []);

  // Full reset back to defaults (used by "Return to Main Screen").
  const resetSetup = useCallback(() => {
    setSetup(initialSetup);
    setAssignments(null);
    setAbilityState(null);
    setCurrentPlayerIndex(0);
    setSecretWordState("");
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
      setPlayerCount,
      setRoleQuantity,
      setWitchPotionQuantity,
      setCollectPlayerNames,
      setPlayerNameAt,
      assignments,
      abilityState,
      secretWord,
      startDistribution,
      adjustAbilityRemaining,
      setSecretWord,
      isPlayerNameTaken,
      currentPlayerIndex,
      currentAssignment,
      totalPlayers,
      isComplete,
      recordCurrentPlayerName,
      markCurrentPlayerRevealed,
      setPlayerAlive,
      advanceToNextPlayer,
      resetGame,
      resetSetup,
    }),
    [
      setup,
      assignments,
      abilityState,
      secretWord,
      currentPlayerIndex,
      currentAssignment,
      totalPlayers,
      isComplete,
      setPlayerCount,
      setRoleQuantity,
      setWitchPotionQuantity,
      setCollectPlayerNames,
      setPlayerNameAt,
      startDistribution,
      adjustAbilityRemaining,
      setSecretWord,
      isPlayerNameTaken,
      recordCurrentPlayerName,
      markCurrentPlayerRevealed,
      setPlayerAlive,
      advanceToNextPlayer,
      resetGame,
      resetSetup,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within a GameProvider");
  return ctx;
}
