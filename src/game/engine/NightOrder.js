import { ACTION_TYPES, NIGHT_AVAILABILITY } from "./constants.js";
import { getRoleDefinition, isPlayerWolfTeam } from "./roleRegistry.js";

export const PHASE_1_NIGHT_ONE_ORDER = ["thief", "cupid", "wildChild", "bear"];

export const PHASE_2_EVERY_NIGHT_ORDER = [
  "guardianAngel",
  "doctor",
  "fox",
  "seer",
  "detective",
  "werewolf",
  "fallenAngel",
  "blackWolf",
  "mysticWolf",
  "whiteWolf",
  "witch",
  "priest",
  "raven",
];

export const NIGHT_ONE_ORDER = [
  ...PHASE_1_NIGHT_ONE_ORDER,
  ...PHASE_2_EVERY_NIGHT_ORDER,
];

export const DEFAULT_NIGHT_ORDER = NIGHT_ONE_ORDER;

export function getEligibleNightActions(gameState, customNightOrder = null) {
  const { nightNumber = 1, players = [], roleState = {} } = gameState;
  const livingPlayers = players.filter((p) => p.alive);

  const baseOrder =
    customNightOrder ||
    (nightNumber === 1 ? NIGHT_ONE_ORDER : PHASE_2_EVERY_NIGHT_ORDER);

  const eligibleActions = [];

  // Check if living Three-Faced exists
  const livingThreeFaced = livingPlayers.filter((p) => p.roleId === "threeFaced");
  const cycleIndex = (nightNumber - 1) % 3; // 0: Doctor, 1: Seer, 2: Witch

  for (const roleId of baseOrder) {
    const roleDef = getRoleDefinition(roleId);
    const nightAction = roleDef.nightAction;
    if (!nightAction) continue;

    // 1. Availability by night number
    if (
      nightAction.availability === NIGHT_AVAILABILITY.FIRST_NIGHT_ONLY &&
      nightNumber !== 1
    ) {
      continue;
    }
    if (
      nightAction.availability === NIGHT_AVAILABILITY.SUBSEQUENT_NIGHTS_ONLY &&
      nightNumber <= 1
    ) {
      continue;
    }

    // 2. Living players with this role (or for werewolf team, any living wolf)
    let livingWithRole = livingPlayers.filter(
      (p) => p.roleId === roleId || (Array.isArray(p.roles) && p.roles.includes(roleId)),
    );
    if (roleId === "werewolf") {
      livingWithRole = livingPlayers.filter((p) => isPlayerWolfTeam(p));
    }

    const isPhase1 = PHASE_1_NIGHT_ONE_ORDER.includes(roleId);
    const phaseNumber = isPhase1 ? 1 : 2;
    const phaseKey = isPhase1 ? "phase_1" : "phase_2";
    const phaseName = isPhase1
      ? "Phase I — First Night Only"
      : "Phase II — Every Night";

    // Three-Faced slot check:
    const tfActiveHere =
      livingThreeFaced.length > 0 &&
      ((roleId === "doctor" && cycleIndex === 0) ||
        (roleId === "seer" && cycleIndex === 1) ||
        (roleId === "witch" && cycleIndex === 2));

    // If role has living players, add primary action:
    if (livingWithRole.length > 0) {
      // Role-specific ability availability checks:
      if (roleId === "witch") {
        const witchState = roleState?.witch;
        const hasHealing = (witchState?.healingPotions ?? 1) > 0;
        const hasPoison = (witchState?.poisonPotions ?? 1) > 0;
        if (!hasHealing && !hasPoison) {
          livingWithRole = [];
        }
      }

      if (roleId === "fox") {
        const foxState = roleState?.fox;
        const uses = foxState?.usesRemaining ?? 2;
        if (uses <= 0 || foxState?.powerLost) {
          livingWithRole = [];
        }
      }

      if (roleId === "priest") {
        const priestState = roleState?.priest;
        if (priestState?.holyWaterUsed) {
          livingWithRole = [];
        }
      }

      if (roleId === "whiteWolf") {
        const wwState = roleState?.whiteWolf;
        if (wwState?.shotUsedByPlayer && typeof wwState.shotUsedByPlayer === "object") {
          livingWithRole = livingWithRole.filter((p) => !wwState.shotUsedByPlayer[p.id]);
        } else if (wwState?.shotUsed) {
          livingWithRole = [];
        }
      }

      const PER_PLAYER_MULTI_ROLES = new Set([
        "guardianAngel",
        "fallenAngel",
        "whiteWolf",
        "doctor",
        "priest",
      ]);

      if (livingWithRole.length > 0) {
        if (
          livingWithRole.length > 1 &&
          PER_PLAYER_MULTI_ROLES.has(roleId) &&
          gameState.gameMode !== "pass_and_play"
        ) {
          for (const actor of livingWithRole) {
            eligibleActions.push({
              roleId,
              actionType: nightAction.actionType,
              isTeamAction: Boolean(nightAction.isTeamAction),
              playerIds: [actor.id],
              actorId: actor.id,
              actorName: actor.name,
              order: nightAction.order ?? 99,
              phase: phaseNumber,
              phaseKey,
              phaseName,
            });
          }
        } else {
          eligibleActions.push({
            roleId,
            actionType: nightAction.actionType,
            isTeamAction: Boolean(nightAction.isTeamAction),
            playerIds: livingWithRole.map((p) => p.id),
            order: nightAction.order ?? 99,
            phase: phaseNumber,
            phaseKey,
            phaseName,
          });
        }
      }
    }

    // If Three-Faced is active in this slot (Doctor on N1, Seer on N2, Witch on N3):
    if (tfActiveHere) {
      let tfCanAct = true;
      if (cycleIndex === 2) {
        const tfState = roleState?.threeFaced;
        const hasHealing = (tfState?.healingPotions ?? 1) > 0;
        const hasPoison = (tfState?.poisonPotions ?? 1) > 0;
        if (!hasHealing && !hasPoison) {
          tfCanAct = false;
        }
      }

      if (tfCanAct) {
        eligibleActions.push({
          roleId: "threeFaced",
          actionType: ACTION_TYPES.THREE_FACED_CYCLE,
          isTeamAction: false,
          playerIds: livingThreeFaced.map((p) => p.id),
          order: nightAction.order ?? 99,
          phase: 2,
          phaseKey: "phase_2",
          phaseName: "Phase II — Every Night",
          persona: cycleIndex === 0 ? "doctor" : cycleIndex === 1 ? "seer" : "witch",
        });
      }
    }
  }

  return eligibleActions;
}
