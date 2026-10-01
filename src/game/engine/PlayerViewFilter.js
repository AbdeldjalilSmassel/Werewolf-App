import { TEAMS, ACTION_TYPES } from "./constants.js";
import { getRoleDefinition, getPlayerTeam } from "./roleRegistry.js";

/**
 * Returns a strictly scoped, private view of the game state for a single player.
 * NEVER exposes other players' roles, teams, private actions, or previous votes.
 */
export function getScopedPlayerView(gameState, playerId) {
  const player = gameState.players.find((p) => p.id === playerId);
  if (!player) return null;

  const roleDef = getRoleDefinition(player.roleId);

  // Living players list contains ONLY public info: id and name
  const livingTargets = gameState.players
    .filter((p) => p.alive)
    .map((p) => ({ id: p.id, name: p.name }));

  const scoped = {
    id: player.id,
    name: player.name,
    roleId: player.roleId,
    team: roleDef.team,
    alive: player.alive,
    livingTargets,
    nightNumber: gameState.nightNumber,
    dayNumber: gameState.dayNumber,
  };

  // 1. Werewolf team information
  if (roleDef.team === TEAMS.WEREWOLF) {
    const teammates = gameState.players
      .filter((p) => p.alive && p.id !== player.id && getPlayerTeam(p) === TEAMS.WEREWOLF)
      .map((p) => ({ id: p.id, name: p.name }));
    scoped.wolfTeammates = teammates;
    scoped.hasWolfAction = true;

    // Previous wolves' votes and messages (progressive disclosure)
    // ONLY include votes that occurred before this wolf's current turn
    const allWolfVotes = gameState.pendingNightActions?.wolfVotes || [];
    const queue = gameState.passPlay?.handoffQueue || [];
    const myIndex = queue.indexOf(player.id);
    let previousVotes = [];
    if (myIndex > -1) {
      const priorWolfIds = new Set(queue.slice(0, myIndex));
      previousVotes = allWolfVotes.filter((v) => priorWolfIds.has(v.wolfId));
    } else {
      previousVotes = allWolfVotes.filter((v) => v.wolfId !== player.id);
    }

    scoped.previousWolfVotes = previousVotes.map((v) => ({
      wolfId: v.wolfId,
      wolfName: v.wolfName,
      targetId: v.targetId,
      targetName: v.targetName,
      message: v.message,
    }));

    scoped.currentWolfTarget =
      previousVotes.length > 0
        ? previousVotes[previousVotes.length - 1].targetId
        : null;
  }

  // 2. Seer private information
  if (player.roleId === "seer") {
    scoped.hasSeerAction = player.alive;
    // Seer only sees their own investigation from tonight (if completed)
    scoped.investigationResult = gameState.nightResults?.investigation || null;
  }

  // 3. Doctor / Protector private information
  if (player.roleId === "doctor") {
    scoped.hasDoctorAction = player.alive;
    scoped.lastProtectedId = gameState.roleState?.doctor?.lastProtectedId || null;
  }

  // 4. Witch private information
  if (player.roleId === "witch") {
    const witchState = gameState.roleState?.witch || {};
    const healCount = witchState.healingPotions ?? 1;
    const poisonCount = witchState.poisonPotions ?? 1;
    scoped.hasWitchAction = player.alive && (healCount > 0 || poisonCount > 0);
    scoped.healingPotions = healCount;
    scoped.poisonPotions = poisonCount;

    // Witch only learns the werewolf victim if she has a healing potion
    if (healCount > 0 && gameState.pendingNightActions?.werewolfTarget) {
      const victim = gameState.players.find(
        (p) => p.id === gameState.pendingNightActions.werewolfTarget,
      );
      scoped.werewolfVictim = victim ? { id: victim.id, name: victim.name } : null;
    } else {
      scoped.werewolfVictim = null;
    }
  }

  // 5. Cupid private information (Night 1 only)
  if (player.roleId === "cupid") {
    scoped.hasCupidAction = player.alive && gameState.nightNumber === 1 && !gameState.lovers;
  }

  // 6. Lover relationship (if linked)
  if (gameState.lovers && gameState.lovers.includes(player.id)) {
    const partnerId = gameState.lovers[0] === player.id ? gameState.lovers[1] : gameState.lovers[0];
    const partner = gameState.players.find((p) => p.id === partnerId);
    scoped.loverPartner = partner ? { id: partner.id, name: partner.name } : null;
  } else {
    scoped.loverPartner = null;
  }

  return scoped;
}
