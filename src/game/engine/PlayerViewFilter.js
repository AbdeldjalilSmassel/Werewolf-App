import { TEAMS, ACTION_TYPES, GAME_MODES } from "./constants.js";
import {
  getRoleDefinition,
  getPlayerTeam,
  getActualTeam,
  getActualRole,
  getSeerVisibleTeam,
  getPendingWerewolfAttack,
} from "./roleRegistry.js";
import {
  PLAYER_STATUS,
  getPublicStatusesForPlayer,
  hasStatus,
} from "./PlayerStatusSystem.js";

/**
 * Returns a strictly scoped, private view of the game state for a single player.
 * NEVER exposes other players' roles, teams, private actions, or previous votes.
 */
export function getScopedPlayerView(gameState, playerId) {
  const player = gameState.players.find((p) => p.id === playerId);
  if (!player) return null;

  const roleDef = getRoleDefinition(player.roleId);
  const actualTeam = getActualTeam(player);

  // Living players list contains ONLY public info: id, name, and filtered public statuses
  const livingTargets = gameState.players
    .filter((p) => p.alive)
    .map((p) => ({
      id: p.id,
      name: p.name,
      statuses: getPublicStatusesForPlayer(p, gameState, player.id),
    }));

  const mayorOption = gameState.mayorOption || "elected";
  const isMayorRevealed =
    mayorOption === "role"
      ? hasStatus(player, PLAYER_STATUS.REVEALED_MAYOR, gameState) ||
        gameState.revealedMayorId === player.id ||
        (Boolean(gameState.roleState?.mayor?.revealed) && gameState.mayorPlayerId === player.id)
      : hasStatus(player, PLAYER_STATUS.ELECTED_MAYOR, gameState) ||
        gameState.mayorPlayerId === player.id;

  const scoped = {
    id: player.id,
    name: player.name,
    roleId: player.roleId,
    team: actualTeam,
    alive: player.alive,
    livingTargets,
    nightNumber: gameState.nightNumber,
    dayNumber: gameState.dayNumber,
    isSilenced:
      hasStatus(player, PLAYER_STATUS.SILENCED, gameState) ||
      gameState.silencedPlayerId === player.id,
    isMayorRevealed,
    statuses: getPublicStatusesForPlayer(player, gameState, player.id),
  };

  // 1. Werewolf team information
  if (actualTeam === TEAMS.WEREWOLF) {
    const teammates = gameState.players
      .filter((p) => p.alive && p.id !== player.id && getActualTeam(p) === TEAMS.WEREWOLF)
      .map((p) => ({ id: p.id, name: p.name }));
    scoped.wolfTeammates = teammates;
    scoped.hasWolfAction = true;

    // Check if Father Wolf chose infection tonight
    const fatherWolfChoice = gameState.pendingNightActions?.fatherWolfChoice;
    scoped.fatherWolfChoice = fatherWolfChoice || null;
    scoped.fatherWolfDeferredInfect = Boolean(
      gameState.pendingNightActions?.fatherWolfDeferredInfect,
    );
    scoped.fatherWolfInfected =
      fatherWolfChoice === "infect" && !scoped.fatherWolfDeferredInfect;

    // Father Wolf specific options
    if (player.roleId === "fatherWolf") {
      scoped.isFatherWolf = true;
      scoped.canInfect =
        (gameState.nightNumber <= 2) &&
        !gameState.roleState?.fatherWolf?.infectionUsed;
      scoped.infectionUsed = Boolean(gameState.roleState?.fatherWolf?.infectionUsed);
    }

    // Black Wolf specific options
    if (player.roleId === "blackWolf") {
      scoped.hasBlackWolfAction = player.alive;
      scoped.lastSilencedId = gameState.roleState?.blackWolf?.lastSilencedId || null;
    }

    // Mystic Wolf specific options
    if (player.roleId === "mysticWolf") {
      scoped.hasMysticWolfAction = player.alive;
      scoped.mysticWolfHistory = gameState.roleState?.mysticWolf?.history || [];
    }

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
      intentChip: v.intentChip || null,
    }));

    scoped.currentWolfTarget =
      previousVotes.length > 0
        ? previousVotes[previousVotes.length - 1].targetId
        : null;
  }

  // 2. Seer private information
  if (player.roleId === "seer") {
    scoped.hasSeerAction = player.alive;
    scoped.investigationResult = gameState.nightResults?.investigation || null;
  }

  // 3. Doctor / Protector private information (per-player for multi-Doctor games)
  if (player.roleId === "doctor") {
    scoped.hasDoctorAction = player.alive;
    const docState = gameState.roleState?.doctor || {};
    const perPlayerLast = docState.lastProtectedByPlayer?.[player.id];
    scoped.lastProtectedId =
      perPlayerLast !== undefined
        ? perPlayerLast
        : docState.lastProtectedByPlayer
        ? null
        : docState.lastProtectedId || null;
  }

  // 4. Witch private information
  if (player.roleId === "witch") {
    const witchState = gameState.roleState?.witch || {};
    const healCount = witchState.healingPotions ?? 1;
    const poisonCount = witchState.poisonPotions ?? 1;
    scoped.hasWitchAction = player.alive && (healCount > 0 || poisonCount > 0);
    scoped.healingPotions = healCount;
    scoped.poisonPotions = poisonCount;

    // In Pass & Play, Witch healing is order-independent (conditional save resolved at Dawn)
    // so we NEVER leak whether wolves already acted or who they targeted.
    if (gameState.gameMode === GAME_MODES.PASS_AND_PLAY) {
      scoped.conditionalWitchHeal = true;
      scoped.hasSuccessfulWolfKill = false;
      scoped.werewolfVictim = null;
    } else {
      // The Witch is told WHETHER the wolves successfully killed someone.
      // The Witch is NOT told the identity of the victim!
      const { wolfTargetId, hasPendingDeath } = getPendingWerewolfAttack(gameState);
      scoped.conditionalWitchHeal = false;
      scoped.hasSuccessfulWolfKill = hasPendingDeath;
      // Do NOT expose victim name to the Witch!
      scoped.werewolfVictim = hasPendingDeath ? { id: wolfTargetId } : null;
    }
  }

  // 5. Cupid private information (Night 1 only)
  if (player.roleId === "cupid") {
    scoped.hasCupidAction = player.alive && gameState.nightNumber === 1 && !gameState.lovers;
  }

  // 6. Lover relationship (if linked)
  // Lovers are informed they are connected, but DO NOT learn each other's identities
  if (gameState.lovers && gameState.lovers.includes(player.id)) {
    scoped.isLover = true;
    scoped.loverPartner = null; // Identity remains hidden
  } else {
    scoped.isLover = false;
    scoped.loverPartner = null;
  }

  // 7. Bear warning (Night 1 only)
  if (player.roleId === "bear") {
    scoped.hasBearAction = player.alive && gameState.nightNumber === 1;
    if (gameState.nightNumber === 1) {
      const bearIndex = gameState.players.findIndex((p) => p.id === player.id);
      if (bearIndex >= 0) {
        const N = gameState.players.length;
        const left = gameState.players[(bearIndex - 1 + N) % N];
        const right = gameState.players[(bearIndex + 1) % N];
        const isDanger =
          getSeerVisibleTeam(left) === TEAMS.WEREWOLF ||
          getSeerVisibleTeam(right) === TEAMS.WEREWOLF;
        scoped.bearResult = isDanger ? "danger" : "safe";
      }
    }
  }

  // 8. Wild Child (Night 1 father selection, per-player for multi-Wild Child games)
  // NEVER filter out Werewolves here — doing so leaks every wolf on Night 1!
  if (player.roleId === "wildChild") {
    const wcState = gameState.roleState?.wildChild || {};
    const myFatherId =
      wcState.fatherByPlayer?.[player.id] ??
      (wcState.fatherByPlayer ? null : wcState.fatherId || null);
    scoped.hasWildChildAction = player.alive && gameState.nightNumber === 1 && !myFatherId;
    scoped.wildChildFatherId = myFatherId;
    scoped.isTransformed = Boolean(wcState.transformed || player.transformed);
    scoped.eligibleFathers = gameState.players
      .filter((p) => p.alive && p.id !== player.id)
      .map((p) => ({ id: p.id, name: p.name }));
  }

  // 9. Fox (up to 2 nights)
  if (player.roleId === "fox") {
    const foxState = gameState.roleState?.fox || {};
    const uses = foxState.usesRemaining ?? 2;
    scoped.hasFoxAction = player.alive && uses > 0;
    scoped.foxUsesRemaining = uses;
    scoped.foxHistory = foxState.history || [];
  }

  // 10. Raven (curse player with +2 votes)
  if (player.roleId === "raven") {
    const ravenNapTiming = gameState.settings?.ravenNapTiming || "before_votes";
    const isPassPlay = gameState.gameMode === GAME_MODES.PASS_AND_PLAY;
    scoped.ravenNapTiming = ravenNapTiming;
    // In Pass & Play "after_votes" ("While voting"), Raven acts on their voting ballot instead of at night
    scoped.hasRavenAction = player.alive && !(isPassPlay && ravenNapTiming === "after_votes");
    scoped.canUseRavenVoteCurse =
      player.alive && isPassPlay && ravenNapTiming === "after_votes";
    scoped.ravenTargetId = gameState.ravenTargetId || null;
  }

  // 11. Three-Faced (repeating cycle: Doctor -> Seer -> Witch)
  if (player.roleId === "threeFaced") {
    scoped.hasThreeFacedAction = player.alive;
    const cycle = (gameState.nightNumber - 1) % 3;
    const activePersona = cycle === 0 ? "doctor" : cycle === 1 ? "seer" : "witch";
    scoped.threeFacedPersona = activePersona;

    const tfState = gameState.roleState?.threeFaced || {};
    if (activePersona === "doctor") {
      scoped.lastProtectedId = tfState.lastProtectedId || null;
    } else if (activePersona === "seer") {
      scoped.investigationResult = gameState.nightResults?.investigation || null;
    } else if (activePersona === "witch") {
      scoped.healingPotions = tfState.healingPotions ?? 1;
      scoped.poisonPotions = tfState.poisonPotions ?? 1;
      if (gameState.gameMode === GAME_MODES.PASS_AND_PLAY) {
        scoped.conditionalWitchHeal = true;
        scoped.hasSuccessfulWolfKill = false;
        scoped.werewolfVictim = null;
      } else {
        const { wolfTargetId, hasPendingDeath } = getPendingWerewolfAttack(gameState);
        scoped.conditionalWitchHeal = false;
        scoped.hasSuccessfulWolfKill = hasPendingDeath;
        scoped.werewolfVictim = hasPendingDeath ? { id: wolfTargetId } : null;
      }
    }
  }

  // 12. Little Girl
  if (player.roleId === "littleGirl") {
    scoped.isLittleGirl = true;
  }

  // 13. Priest (one-time Holy Water, per-player for multi-Priest games)
  if (player.roleId === "priest") {
    const priestState = gameState.roleState?.priest || {};
    const used = Boolean(
      priestState.usedByPlayer
        ? priestState.usedByPlayer[player.id]
        : priestState.holyWaterUsed,
    );
    scoped.holyWaterUsed = used;
    scoped.hasPriestAction = player.alive && !used;
  }

  // 14. Detective (compare 2 other living players each night)
  if (player.roleId === "detective") {
    scoped.hasDetectiveAction = player.alive;
    scoped.detectiveResult = gameState.nightResults?.detectiveResult || null;
    scoped.detectiveHistory = gameState.roleState?.detective?.history || [];
    scoped.detectiveNeutralTeamRule =
      gameState.settings?.detectiveNeutralTeamRule || "with_village";
  }

  // 15. Guardian Angel (shield 1 player each night; not same twice in a row)
  if (player.roleId === "guardianAngel") {
    const gaState = gameState.roleState?.guardianAngel || {};
    const perPlayerLast = gaState.lastShieldedByPlayer?.[player.id];
    scoped.hasGuardianAngelAction = player.alive;
    scoped.lastShieldedId =
      perPlayerLast !== undefined
        ? perPlayerLast
        : gaState.lastShieldedByPlayer
        ? null
        : gaState.lastShieldedId || null;
  }

  // 16. Fallen Angel (curse 1 player each night; also in werewolf pack above)
  if (player.roleId === "fallenAngel") {
    const faState = gameState.roleState?.fallenAngel || {};
    const perPlayerLast = faState.lastCursedByPlayer?.[player.id];
    scoped.hasFallenAngelAction = player.alive;
    scoped.lastCursedId =
      perPlayerLast !== undefined
        ? perPlayerLast
        : faState.lastCursedByPlayer
        ? null
        : faState.lastCursedId || null;
    scoped.justFellToFallenAngel = Boolean(
      gameState.roleState?.guardianAngel?.fellPlayers?.includes(player.id),
    );
  }

  // 17. White Wolf (1-time solo kill; also in werewolf pack above)
  if (player.roleId === "whiteWolf") {
    const wwState = gameState.roleState?.whiteWolf || {};
    const used = Boolean(
      wwState.shotUsedByPlayer && Object.prototype.hasOwnProperty.call(wwState.shotUsedByPlayer, player.id)
        ? wwState.shotUsedByPlayer[player.id]
        : wwState.shotUsedByPlayer && Object.keys(wwState.shotUsedByPlayer).length > 0
        ? false
        : wwState.shotUsed,
    );
    scoped.whiteWolfShotUsed = used;
    scoped.hasWhiteWolfAction = player.alive && !used;
  }

  // 18. Fool (revealed status disables voting)
  if (player.roleId === "fool") {
    scoped.isRevealedFool = Boolean(
      player.revealedFool ||
      hasStatus(player, PLAYER_STATUS.REVEALED_FOOL, gameState) ||
      gameState.roleState?.fool?.revealedIds?.includes(player.id),
    );
  }

  // 19. Thief victim notification (Narrator mode mainly; safe flag)
  if (player.roleStolen || gameState.roleState?.thief?.victimId === player.id) {
    scoped.roleStolen = true;
  }

  return scoped;
}

/**
 * Returns what public morning (Daybreak) announcements are visible
 * according to the pre-game configurable settings (`src/game/settings.js`).
 */
export function getVisibleDaybreakAnnouncements(gameState) {
  const settings = gameState?.settings || {};
  const nightResults = gameState?.nightResults || {};
  const deathRoleReveal = settings.deathRoleReveal || "role"; // "none" | "role" | "allegiance"

  const investigation = nightResults.investigation || null;
  const foxResult = nightResults.foxResult || null;
  const bearResult = nightResults.bearResult || null;
  const mysticInvestigation = nightResults.mysticInvestigation || null;

  const players = gameState?.players || [];
  const hasLivingRole = (roleId) =>
    players.some((p) => p.alive && p.roleId === roleId);
  const seerAlive =
    hasLivingRole("seer") ||
    players.some(
      (p) =>
        p.alive &&
        p.roleId === "threeFaced" &&
        ((gameState?.nightNumber || 1) - 1) % 3 === 1,
    );
  const foxAlive = hasLivingRole("fox");
  const detectiveAlive = hasLivingRole("detective");

  const showSeerResult =
    Boolean(investigation?.resultTeam) &&
    settings.seerResultAnnouncement !== "only_seer" &&
    seerAlive;
  const showFoxResult =
    Boolean(foxResult?.result) &&
    settings.foxResultAnnouncement !== "only_fox" &&
    foxAlive;
  const showBearWarning =
    Boolean(bearResult) &&
    settings.bearWarningAnnouncement !== "only_bear";
  const showMysticReveal =
    Boolean(mysticInvestigation?.resultRole) &&
    settings.mysticWolfRevealAnnouncement !== "only_mystic_wolf";

  const ravenTargetId = gameState?.ravenTargetId || null;
  const ravenMarkedPlayer =
    ravenTargetId && settings.ravenNapTiming !== "after_votes"
      ? players.find((p) => p.id === ravenTargetId && p.alive) || null
      : null;
  const showRavenMark = Boolean(ravenMarkedPlayer);
  const showInfectionOccurred = Boolean(nightResults.infectionOccurred);
  const detectiveResult = nightResults.detectiveResult || null;
  const showDetectiveResult =
    Boolean(detectiveResult && typeof detectiveResult.sameTeam === "boolean") &&
    settings.detectiveResultAnnouncement !== "only_detective" &&
    detectiveAlive;
  const showNobleSkipDay = Boolean(nightResults.nobleSkipDay);

  return {
    deathRoleReveal,
    showSeerResult,
    seerResult: showSeerResult ? investigation : null,
    showFoxResult,
    foxResult: showFoxResult ? foxResult : null,
    showBearWarning,
    bearResult: showBearWarning ? bearResult : null,
    showMysticReveal,
    mysticInvestigation: showMysticReveal ? mysticInvestigation : null,
    showDetectiveResult,
    detectiveResult: showDetectiveResult ? detectiveResult : null,
    showNobleSkipDay,
    showRavenMark,
    ravenMarkedPlayer,
    showInfectionOccurred,
  };
}
