import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  GAME_PHASES,
  ACTION_TYPES,
  TEAMS,
  WINNERS,
  GAME_MODES,
  NIGHT_ACTION_STATUS,
} from "../src/game/engine/constants.js";
import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  startMayorElection,
  revealMayor,
  proceedToDiscussion,
  proceedToVoting,
  submitVote,
  resolveVoting,
  submitDeathTrigger,
  proceedToNextNight,
  submitPassPlayNightAction,
  getRoleRemainingAbilities,
  adjustRoleStateAbility,
} from "../src/game/engine/GameEngine.js";
import {
  PLAYER_STATUS,
  getPlayerStatuses,
  getPublicStatusesForPlayer,
  isOption2MayorImmune,
  migrateSnapshotStatuses,
} from "../src/game/engine/PlayerStatusSystem.js";
import { getPlayerVoteWeight } from "../src/game/engine/VotingSystem.js";
import { validateNightAction } from "../src/game/engine/ActionValidator.js";
import { getScopedPlayerView } from "../src/game/engine/PlayerViewFilter.js";
import {
  getSeerVisibleTeam,
  getFoxVisibleTeam,
  getPendingWerewolfAttack,
} from "../src/game/engine/roleRegistry.js";
import { prepareReplayConfig } from "../src/game/replay.js";
import { ASSIGNMENT_MODES } from "../src/game/validation.js";
import { MAYOR_OPTIONS, normalizeGameSettings } from "../src/game/settings.js";
import { GameStorageService } from "../src/services/GameStorageService.js";
import en from "../src/i18n/en.js";
import fr from "../src/i18n/fr.js";
import ar from "../src/i18n/ar.js";

function makePlayers(roleIds) {
  return roleIds.map((roleId, idx) => ({
    playerId: `p${idx + 1}`,
    playerName: `Player${idx + 1}`,
    roleId,
  }));
}

test("IMPROVEMENTS 1: Option 2 Mayor skips election, has 1 vote before reveal, 3 votes after reveal, and is immune to infection from Night 1", () => {
  const state0 = createInitialGameState({
    assignments: makePlayers([
      "mayor",
      "fatherWolf",
      "villager",
      "villager",
      "seer",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      mayorOption: MAYOR_OPTIONS.ROLE,
      settings: { seerResultAnnouncement: "only_seer" },
    },
  });

  const mayorPlayer = state0.players.find((p) => p.roleId === "mayor");
  const fatherWolf = state0.players.find((p) => p.roleId === "fatherWolf");

  // Option 2 hidden mayor starts with "mayor" status and 1 vote
  assert.equal(isOption2MayorImmune(mayorPlayer, state0), true);
  assert.ok(getPlayerStatuses(mayorPlayer, state0).includes(PLAYER_STATUS.MAYOR));
  assert.equal(getPlayerVoteWeight(mayorPlayer.id, state0), 1);

  // Night 1: Seer acts before wolves; then Father Wolf CANNOT infect Option 2 Mayor even before reveal
  let state = proceedFromNightIntro(startNight(state0));
  state = submitNightAction(state, {
    actionType: ACTION_TYPES.SEER_INVESTIGATE,
    targetId: "p3",
  }).state;
  const wolfDef = state.currentNightActions[state.currentNightActionIndex];
  assert.equal(wolfDef.roleId, "werewolf");
  const infectMayorAttempt = validateNightAction(state, wolfDef, {
    actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
    targetId: mayorPlayer.id,
  });
  assert.equal(infectMayorAttempt.valid, false);
  assert.match(infectMayorAttempt.error, /immune/i);

  // Pass & Play Father Wolf infect attempt against Option 2 Mayor also rejected
  const ppState = {
    ...state0,
    gameMode: GAME_MODES.PASS_AND_PLAY,
    nightNumber: 1,
    phase: GAME_PHASES.NIGHT_ACTION,
  };
  const ppAttempt = submitPassPlayNightAction(ppState, fatherWolf.id, {
    fatherWolfAction: "infect",
    infectTargetId: mayorPlayer.id,
  });
  assert.equal(ppAttempt.success, true);
  assert.equal(ppAttempt.state.roleState.fatherWolf.infectionUsed, false);
  assert.equal(
    ppAttempt.state.players.find((p) => p.id === mayorPlayer.id).infected,
    false,
  );

  // Option 2 skips Day 1 Mayor Election
  const skippedElection = startMayorElection({
    ...state,
    phase: GAME_PHASES.DAYBREAK,
    nightNumber: 1,
    dayNumber: 1,
  });
  assert.equal(skippedElection.phase, GAME_PHASES.DISCUSSION);
  assert.equal(skippedElection.mayorElection, null);

  // Reveal Mayor -> grants REVEALED_MAYOR status and 3 votes (vs 2 in Option 1)
  const revealedRes = revealMayor(skippedElection, mayorPlayer.id);
  assert.equal(revealedRes.success, true);
  const revealedState = revealedRes.state;
  const revealedMayor = revealedState.players.find((p) => p.id === mayorPlayer.id);
  assert.ok(getPlayerStatuses(revealedMayor, revealedState).includes(PLAYER_STATUS.REVEALED_MAYOR));
  assert.equal(getPlayerVoteWeight(mayorPlayer.id, revealedState), 3);

  // Option 1 comparison: Elected Mayor grants 2 votes
  const electedState = {
    ...state0,
    mayorOption: MAYOR_OPTIONS.ELECTED,
    mayorPlayerId: "p3",
  };
  assert.equal(getPlayerVoteWeight("p3", electedState), 2);
});

test("IMPROVEMENTS 2: Unified statuses public/private filtering hides private statuses and shares self-only lover badge without partner ID", () => {
  const rawState = createInitialGameState({
    assignments: makePlayers([
      "mayor",
      "fatherWolf",
      "blackWolf",
      "raven",
      "doctor",
      "cupid",
      "villager",
      "villager",
    ]),
    setup: {
      gameMode: GAME_MODES.PASS_AND_PLAY,
      mayorOption: MAYOR_OPTIONS.ROLE,
    },
  });

  // Setup: p7 infected & silenced & lover with p8; p5 protected & marked
  const enriched = {
    ...rawState,
    nightNumber: 2,
    nightResolved: false,
    lovers: ["p7", "p8"],
    silencedPlayerId: "p7",
    ravenTargetId: "p5",
    pendingNightActions: {
      ...rawState.pendingNightActions,
      doctorTarget: "p5",
      doctorProtections: [{ targetId: "p5" }],
    },
    players: rawState.players.map((p) =>
      p.id === "p7" ? { ...p, infected: true, team: TEAMS.WEREWOLF } : p,
    ),
  };

  // Narrator status view contains full private + public statuses
  const p1All = getPlayerStatuses(enriched.players[0], enriched); // unrevealed Option 2 Mayor
  const p5All = getPlayerStatuses(enriched.players[4], enriched); // protected + marked
  const p7All = getPlayerStatuses(enriched.players[6], enriched); // infected + lover + silenced
  assert.ok(p1All.includes(PLAYER_STATUS.MAYOR));
  assert.ok(p5All.includes(PLAYER_STATUS.PROTECTED));
  assert.ok(p5All.includes(PLAYER_STATUS.MARKED));
  assert.ok(p7All.includes(PLAYER_STATUS.INFECTED));
  assert.ok(p7All.includes(PLAYER_STATUS.LOVER));
  assert.ok(p7All.includes(PLAYER_STATUS.SILENCED));

  // Public view for another viewer (p8): NEVER sees unrevealed mayor, protected, or infected; sees silenced & marked
  const p7ViewedByP8 = getPublicStatusesForPlayer(enriched.players[6], enriched, "p8");
  assert.equal(p7ViewedByP8.includes(PLAYER_STATUS.INFECTED), false);
  assert.equal(p7ViewedByP8.includes(PLAYER_STATUS.LOVER), false);
  assert.equal(p7ViewedByP8.includes(PLAYER_STATUS.SILENCED), true);

  const p1ViewedByP8 = getPublicStatusesForPlayer(enriched.players[0], enriched, "p8");
  assert.equal(p1ViewedByP8.includes(PLAYER_STATUS.MAYOR), false);

  // Scoped view for p7: sees self LOVER + SILENCED, never exposes partner ID ("p8")
  const scopedP7 = getScopedPlayerView(enriched, "p7");
  assert.equal(scopedP7.isLover, true);
  assert.equal(scopedP7.loverPartner, null);
  assert.ok(scopedP7.statuses.includes(PLAYER_STATUS.LOVER));
  assert.ok(scopedP7.statuses.includes(PLAYER_STATUS.SILENCED));
  assert.equal(scopedP7.statuses.includes(PLAYER_STATUS.INFECTED), false);

  // Save migration upgrades legacy snapshot without statuses array
  const legacySnapshot = {
    id: "legacy_1",
    setup: { mayorOption: MAYOR_OPTIONS.ELECTED },
    assignments: [{ playerId: "p7", roleId: "villager", infected: true }],
    gameState: {
      players: [{ id: "p7", roleId: "villager", infected: true, alive: true }],
      lovers: ["p7", "p8"],
      silencedPlayerId: "p7",
    },
  };
  const migrated = migrateSnapshotStatuses(legacySnapshot);
  assert.ok(migrated.gameState.players[0].statuses.includes(PLAYER_STATUS.INFECTED));
  assert.ok(migrated.gameState.players[0].statuses.includes(PLAYER_STATUS.LOVER));
  assert.ok(migrated.assignments[0].statuses.includes(PLAYER_STATUS.SILENCED));
});

test("IMPROVEMENTS 3: Witch sees no pending death when Doctor protects target, and Three-Faced potions remain separate from Witch", () => {
  const initial = createInitialGameState({
    assignments: makePlayers(["doctor", "werewolf", "witch", "threeFaced", "villager", "villager"]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      settings: {
        witchHealingPotions: 1,
        witchPoisonPotions: 1,
        threeFacedHealingPotions: 2,
        threeFacedPoisonPotions: 2,
      },
    },
  });

  // Check separate ability counts via single source of truth helpers
  assert.deepEqual(getRoleRemainingAbilities(initial, "witch"), {
    witchHeal: 1,
    witchPoison: 1,
  });
  assert.deepEqual(getRoleRemainingAbilities(initial, "threeFaced"), {
    threeFacedHeal: 2,
    threeFacedPoison: 2,
  });

  // Night 1: Doctor protects p5 -> Werewolf attacks p5 -> Witch has NO pending victim!
  let state = proceedFromNightIntro(startNight(initial));
  while (
    state.phase === GAME_PHASES.NIGHT_ACTION &&
    state.currentNightActionIndex < state.currentNightActions.length
  ) {
    const def = state.currentNightActions[state.currentNightActionIndex];
    if (def.actionType === ACTION_TYPES.DOCTOR_PROTECT) {
      const r = submitNightAction(state, { actionType: ACTION_TYPES.DOCTOR_PROTECT, targetId: "p5" });
      assert.equal(r.success, true);
      state = r.state;
    } else if (def.actionType === ACTION_TYPES.THREE_FACED_CYCLE) {
      const r = submitNightAction(state, { actionType: ACTION_TYPES.THREE_FACED_CYCLE, targetId: "p6" });
      assert.equal(r.success, true);
      state = r.state;
    } else if (def.actionType === ACTION_TYPES.WEREWOLF_KILL) {
      const r = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p5" });
      assert.equal(r.success, true);
      state = r.state;
    } else if (def.actionType === ACTION_TYPES.WITCH_ACT) {
      const pending = getPendingWerewolfAttack(state);
      assert.equal(pending.wasAttacked, true);
      assert.equal(pending.isProtected, true);
      assert.equal(pending.hasPendingDeath, false);

      // Heal must fail cleanly
      const invalidHeal = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT, heal: true });
      assert.equal(invalidHeal.success, false);

      // Witch passes -> night resolves -> Night 1 ends with everyone alive and all night statuses completed/skipped
      const passRes = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT });
      assert.equal(passRes.success, true);
      state = passRes.state;
    }
  }

  assert.equal(state.nightResolved, true);
  assert.equal(state.currentNightActionIndex, state.currentNightActions.length);
  assert.ok(
    state.currentNightActions.every(
      (a) => a.status === NIGHT_ACTION_STATUS.COMPLETED || a.status === NIGHT_ACTION_STATUS.SKIPPED,
    ),
  );
  assert.equal(state.roleState.witch.healingPotions, 1);
  assert.equal(state.roleState.threeFaced.healingPotions, 2);

  // Adjusting Witch poison never mutates Three-Faced poison
  const adjusted = adjustRoleStateAbility(state, "witch", "witchPoison", -1);
  assert.equal(adjusted.roleState.witch.poisonPotions, 0);
  assert.equal(adjusted.roleState.threeFaced.poisonPotions, 2);
});

test("IMPROVEMENTS 4: Play Again Randomize and Manual modes preserve setup without mutating completed history", async () => {
  const memoryMap = new Map();
  const mockStorage = {
    getItem: async (k) => (memoryMap.has(k) ? memoryMap.get(k) : null),
    setItem: async (k, v) => memoryMap.set(k, v),
  };
  const service = new GameStorageService(mockStorage);

  const completedSetup = {
    playerCount: 6,
    gameMode: GAME_MODES.NARRATOR,
    mayorOption: MAYOR_OPTIONS.ROLE,
    collectPlayerNames: true,
    playerNames: ["Alice", "Bob", "Cara", "Dan", "Eve", "Fay"],
    roleQuantities: { werewolf: 2, mayor: 1, seer: 1, doctor: 1, villager: 1 },
    settings: normalizeGameSettings({ witchVictimInfo: "partial", seerResultAnnouncement: "only_seer" }),
  };
  const oldAssignments = makePlayers(["werewolf", "werewolf", "mayor", "seer", "doctor", "villager"]).map(
    (p, i) => ({ ...p, playerName: completedSetup.playerNames[i] }),
  );
  await service.saveGameSnapshot({
    id: "completed_session_1",
    status: "completed",
    setup: completedSetup,
    assignments: oldAssignments,
    gameState: { phase: GAME_PHASES.GAME_OVER, gameOver: true, winner: WINNERS.VILLAGE },
  });

  // 1. Randomize Again preserves roster names, counts, mayorOption, settings
  const randomReplay = prepareReplayConfig({
    setup: completedSetup,
    assignments: oldAssignments,
    assignmentMode: ASSIGNMENT_MODES.RANDOM,
  });
  assert.equal(randomReplay.setup.mayorOption, MAYOR_OPTIONS.ROLE);
  assert.equal(randomReplay.setup.settings.witchVictimInfo, "partial");
  assert.deepEqual(randomReplay.setup.playerNames, completedSetup.playerNames);
  assert.equal(randomReplay.assignments.length, 6);
  assert.deepEqual(
    randomReplay.assignments.map((a) => a.playerName),
    completedSetup.playerNames,
  );

  // Saving new replay with fresh session ID keeps completed_session_1 untouched
  await service.saveGameSnapshot({
    id: "replay_session_2",
    status: "in_progress",
    setup: randomReplay.setup,
    assignments: randomReplay.assignments,
  });
  const savedGames = await service.getRecentGames();
  assert.equal(savedGames.length, 2);
  const completedRecord = savedGames.find((g) => g.id === "completed_session_1");
  assert.equal(completedRecord.status, "completed");
  assert.equal(completedRecord.summary.winner, WINNERS.VILLAGE);

  // 2. Manual Assign Again preserves roster names/composition and clears old manual assignments
  const manualReplay = prepareReplayConfig({
    setup: completedSetup,
    assignments: oldAssignments,
    assignmentMode: ASSIGNMENT_MODES.MANUAL,
  });
  assert.equal(manualReplay.setup.assignmentMode, ASSIGNMENT_MODES.MANUAL);
  assert.deepEqual(manualReplay.setup.playerNames, completedSetup.playerNames);
  assert.deepEqual(manualReplay.setup.roleQuantities, completedSetup.roleQuantities);
  assert.deepEqual(manualReplay.setup.manualRoleIds, []);
  assert.equal(manualReplay.assignments, null);
});

test("IMPROVEMENTS 5: Simulated full Narrator Mode walkthrough (Option 2 Mayor + Seer + Witch + Voting -> Village Victory)", () => {
  // 6 players: 1 Werewolf + 1 Father Wolf vs Option 2 Mayor + Seer + Witch + Villager
  let state = createInitialGameState({
    assignments: makePlayers(["werewolf", "fatherWolf", "mayor", "seer", "witch", "villager"]),
    setup: {
      gameMode: GAME_MODES.NARRATOR,
      mayorOption: MAYOR_OPTIONS.ROLE,
      settings: { seerResultAnnouncement: "only_seer", witchVictimInfo: "partial" },
    },
  });

  // Night 1 (Phase II order: seer -> werewolf -> witch)
  state = proceedFromNightIntro(startNight(state));
  assert.equal(state.phase, GAME_PHASES.NIGHT_ACTION);

  // 1) Seer inspects Father Wolf (p2) -> sees WEREWOLF
  assert.equal(getSeerVisibleTeam(state.players[1]), TEAMS.WEREWOLF);
  let r = submitNightAction(state, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p2" });
  assert.equal(r.success, true);
  state = r.state;

  // 2) Wolves choose kill on p6 (Villager)
  r = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p6" });
  assert.equal(r.success, true);
  state = r.state;

  // 3) Witch sees pending death and heals -> resolves Night 1 into Daybreak
  assert.equal(getPendingWerewolfAttack(state).hasPendingDeath, true);
  r = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT, heal: true });
  assert.equal(r.success, true);
  state = r.state;

  assert.equal(state.phase, GAME_PHASES.DAYBREAK);
  assert.equal(state.nightResults.deaths.length, 0);
  assert.equal(state.roleState.witch.healingPotions, 0);

  // Daybreak -> skip Mayor Election -> Discussion
  state = startMayorElection(state);
  assert.equal(state.phase, GAME_PHASES.DISCUSSION);

  // Option 2 Mayor reveals before voting (now 3 votes!)
  r = revealMayor(state, "p3");
  assert.equal(r.success, true);
  state = r.state;
  assert.equal(getPlayerVoteWeight("p3", state), 3);

  // Discussion -> Voting: Wolves + Villager vote Villager p6 (3 votes), Mayor p3 votes Werewolf p1 (3 votes -> tie if 1 more village vote, or 4 votes wins!)
  state = proceedToVoting(state);
  state = submitVote(state, { voterId: "p1", targetId: "p6" }).state;
  state = submitVote(state, { voterId: "p2", targetId: "p6" }).state;
  state = submitVote(state, { voterId: "p3", targetId: "p1" }).state; // 3 votes!
  state = submitVote(state, { voterId: "p4", targetId: "p1" }).state; // 4th vote on p1
  state = submitVote(state, { voterId: "p5", targetId: "abstain" }).state;
  state = submitVote(state, { voterId: "p6", targetId: "abstain" }).state;
  state = resolveVoting(state);
  assert.equal(state.phase, GAME_PHASES.VOTE_RESOLUTION);
  assert.equal(state.dayResults.eliminatedPlayerId, "p1");

  // Night 2 -> Seer investigates p3, Father Wolf attacks Villager p6, Witch poisons Father Wolf p2 -> Village Victory!
  state = proceedFromNightIntro(proceedToNextNight(state));
  state = submitNightAction(state, { actionType: ACTION_TYPES.SEER_INVESTIGATE, targetId: "p3" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WEREWOLF_KILL, targetId: "p6" }).state;
  state = submitNightAction(state, { actionType: ACTION_TYPES.WITCH_ACT, poisonTargetId: "p2" }).state;

  assert.equal(state.phase, GAME_PHASES.GAME_OVER);
  assert.equal(state.gameOver, true);
  assert.equal(state.winner, WINNERS.VILLAGE);
});

test("IMPROVEMENTS 6: English, French, and Arabic i18n dictionaries stay aligned for all new keys", () => {
  const newKeys = [
    "witchVictimPartialNotification",
    "saveVictimAnonymous",
    "savingVictimAnonymous",
    "seerResultWerewolfBadge",
    "seerResultVillageBadge",
    "statusElectedMayor",
    "statusRevealedMayor",
    "statusHiddenMayor",
    "statusTransformed",
    "statusRoleModel",
    "statusProtected",
    "statusMarked",
    "revealMayorAction",
    "mayorRevealedTitle",
    "mayorRevealedNotice",
    "mayorVoteWeightLabel",
    "mayorImmuneToInfection",
    "roleTrackLoversLinked",
    "roleTrackLastProtected",
    "roleTrackFoxPowerLost",
    "roleTrackHolyWaterUsed",
    "roleTrackInfectionUsed",
    "playAgainRandomize",
    "playAgainManual",
  ];
  for (const key of newKeys) {
    assert.ok(typeof en[key] === "string" && en[key].trim().length > 0, `Missing en.${key}`);
    assert.ok(typeof fr[key] === "string" && fr[key].trim().length > 0, `Missing fr.${key}`);
    assert.ok(typeof ar[key] === "string" && ar[key].trim().length > 0, `Missing ar.${key}`);
  }
});

test("IMPROVEMENTS 7: UI source wiring covers SeerResultCard, Option 2 Reveal Mayor, Daybreak Seer setting, and Replay buttons", () => {
  const seerCardSrc = fs.readFileSync(path.join(process.cwd(), "src/components/SeerResultCard.js"), "utf8");
  assert.match(seerCardSrc, /seerResultWerewolfBadge/);
  assert.match(seerCardSrc, /seerResultVillageBadge/);

  const daybreakSrc = fs.readFileSync(path.join(process.cwd(), "src/screens/gameplay/DaybreakView.js"), "utf8");
  assert.match(daybreakSrc, /getVisibleDaybreakAnnouncements/);

  const filterSrc = fs.readFileSync(path.join(process.cwd(), "src/game/engine/PlayerViewFilter.js"), "utf8");
  assert.match(filterSrc, /seerResultAnnouncement\s*!==\s*"only_seer"/);

  const discussionSrc = fs.readFileSync(path.join(process.cwd(), "src/screens/gameplay/DiscussionView.js"), "utf8");
  assert.match(discussionSrc, /getPublicStatusesForPlayer/);
  assert.match(discussionSrc, /onRevealMayor/);

  const votingSrc = fs.readFileSync(path.join(process.cwd(), "src/screens/gameplay/VotingView.js"), "utf8");
  assert.match(votingSrc, /getPublicStatusesForPlayer/);
  assert.match(votingSrc, /onRevealMayor/);

  const gameOverSrc = fs.readFileSync(path.join(process.cwd(), "src/screens/gameplay/GameOverView.js"), "utf8");
  assert.match(gameOverSrc, /onPlayAgainRandomize/);
  assert.match(gameOverSrc, /onPlayAgainManual/);
});
