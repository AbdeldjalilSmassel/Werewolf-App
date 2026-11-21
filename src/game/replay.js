import { generateDistribution } from "./distribution.js";
import { ASSIGNMENT_MODES } from "./validation.js";
import { MAYOR_OPTIONS, normalizeGameSettings } from "./settings.js";
import { getPlayerTeam } from "./engine/roleRegistry.js";

/**
 * Pure helper preparing a fresh replay configuration and (when randomizing)
 * fresh shuffled assignments, preserving player names, role quantities,
 * Mayor option, game mode, and settings from the finished game.
 */
export function prepareReplayConfig({
  setup = {},
  assignments = null,
  assignmentMode = ASSIGNMENT_MODES.RANDOM,
  shuffleFn = null,
}) {
  const playerCount = Number(setup.playerCount) || (assignments ? assignments.length : 8);
  const preservedNames = Array.from({ length: playerCount }, (_, idx) => {
    const setupName = typeof setup.playerNames?.[idx] === "string" ? setup.playerNames[idx].trim() : "";
    const assignName = typeof assignments?.[idx]?.playerName === "string" ? assignments[idx].playerName.trim() : "";
    return setupName || assignName || "";
  });
  const hasAnyNames = preservedNames.some((n) => n.length > 0);

  const nextSetup = {
    ...setup,
    playerCount,
    assignmentMode,
    collectPlayerNames: assignmentMode === ASSIGNMENT_MODES.MANUAL ? true : hasAnyNames || Boolean(setup.collectPlayerNames),
    playerNames: preservedNames,
    manualRoleIds: [],
    mayorOption: setup.mayorOption || MAYOR_OPTIONS.ELECTED,
    settings: normalizeGameSettings(setup.settings),
  };

  if (assignmentMode === ASSIGNMENT_MODES.MANUAL) {
    return {
      setup: nextSetup,
      assignments: null,
    };
  }

  const pool = generateDistribution(nextSetup.roleQuantities || {}, playerCount);
  const finalPool = typeof shuffleFn === "function" ? shuffleFn(pool) : pool;

  const freshAssignments = finalPool.map((roleId, idx) => ({
    playerId: `player-${idx + 1}`,
    roleId,
    playerName: nextSetup.collectPlayerNames ? preservedNames[idx] : "",
    revealed: false,
    alive: true,
    infected: false,
    transformed: false,
    statuses: [],
    team: getPlayerTeam({ roleId }),
    secondaryRoleId: null,
    roles: [roleId],
    deathReason: null,
  }));

  return {
    setup: nextSetup,
    assignments: freshAssignments,
  };
}
