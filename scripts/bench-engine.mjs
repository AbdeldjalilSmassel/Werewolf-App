/**
 * Engine, Status Sync, Scoped View, Serialization & State-Growth Benchmark
 *
 * Simulates a 24-player game across 10 full rounds (Night + Day + Discussion + Voting)
 * and measures:
 *   1. Full 10-round simulation wall time & per-action timings
 *   2. syncGamePlayerStatuses latency (24 players)
 *   3. getScopedPlayerView latency (24 players)
 *   4. Saved snapshot JSON byte size & JSON.stringify/parse time from Round 1 -> Round 10
 *
 * Usage:
 *   node scripts/bench-engine.mjs
 */

import { performance } from "node:perf_hooks";
import {
  createInitialGameState,
  startNight,
  proceedFromNightIntro,
  submitNightAction,
  resolveNight,
  proceedToDiscussion,
  proceedToVoting,
  submitVote,
  resolveVoting,
  submitDeathTrigger,
  proceedToNextNight,
} from "../src/game/engine/GameEngine.js";
import { syncGamePlayerStatuses } from "../src/game/engine/PlayerStatusSystem.js";
import { getScopedPlayerView } from "../src/game/engine/PlayerViewFilter.js";
import { ACTION_TYPES, GAME_PHASES } from "../src/game/engine/constants.js";

export function build24PlayerAssignments() {
  const roles = [
    { roleId: "werewolf", team: "werewolf" },
    { roleId: "werewolf", team: "werewolf" },
    { roleId: "werewolf", team: "werewolf" },
    { roleId: "fatherWolf", team: "werewolf" },
    { roleId: "blackWolf", team: "werewolf" },
    { roleId: "seer", team: "village" },
    { roleId: "mysticWolf", team: "werewolf" },
    { roleId: "doctor", team: "village" },
    { roleId: "witch", team: "village" },
    { roleId: "cupid", team: "village" },
    { roleId: "hunter", team: "village" },
    { roleId: "wildChild", team: "village" },
    { roleId: "fox", team: "village" },
    { roleId: "bear", team: "village" },
    { roleId: "priest", team: "village" },
    { roleId: "raven", team: "village" },
    { roleId: "elder", team: "village" },
    { roleId: "lycan", team: "village" },
    { roleId: "mayor", team: "village" },
    { roleId: "villager", team: "village" },
    { roleId: "villager", team: "village" },
    { roleId: "villager", team: "village" },
    { roleId: "villager", team: "village" },
    { roleId: "villager", team: "village" },
  ];

  return roles.map((r, idx) => ({
    playerId: `player-${idx + 1}`,
    playerName: `Villager_${String(idx + 1).padStart(2, "0")}`,
    roleId: r.roleId,
    team: r.team,
    alive: true,
  }));
}

function buildPayloadForAction(state, currentAction) {
  const living = state.players.filter((p) => p.alive);
  const wolves = living.filter((p) => p.team === "werewolf");
  const villagers = living.filter((p) => p.team !== "werewolf");
  const actorId = currentAction.playerIds?.[0] || null;
  const nonActors = living.filter((p) => p.id !== actorId);
  const targetVillager =
    villagers.find((p) => p.id !== actorId && p.roleId === "villager") ||
    villagers.find((p) => p.id !== actorId) ||
    nonActors[0] ||
    living[0];
  const targetWolf = wolves[0] || nonActors[0] || living[0];

  switch (currentAction.actionType) {
    case ACTION_TYPES.CUPID_LINK:
      if (nonActors.length >= 2) {
        return {
          actionType: ACTION_TYPES.CUPID_LINK,
          lovers: [nonActors[0].id, nonActors[1].id],
        };
      }
      return { actionType: ACTION_TYPES.PASS, skip: true };

    case ACTION_TYPES.WILD_CHILD_CHOOSE:
      return {
        actionType: ACTION_TYPES.WILD_CHILD_CHOOSE,
        fatherId: targetVillager?.id,
      };

    case ACTION_TYPES.DOCTOR_PROTECT:
      return {
        actionType: ACTION_TYPES.DOCTOR_PROTECT,
        targetId: targetVillager?.id,
      };

    case ACTION_TYPES.WEREWOLF_KILL:
      return {
        actionType: ACTION_TYPES.WEREWOLF_KILL,
        targetId: targetVillager?.id,
      };

    case ACTION_TYPES.FATHER_WOLF_INFECT:
      return { actionType: ACTION_TYPES.PASS, skip: true };

    case ACTION_TYPES.BLACK_WOLF_SILENCE:
      return {
        actionType: ACTION_TYPES.BLACK_WOLF_SILENCE,
        targetId: targetVillager?.id,
      };

    case ACTION_TYPES.MYSTIC_INVESTIGATE:
      return {
        actionType: ACTION_TYPES.MYSTIC_INVESTIGATE,
        targetId: targetVillager?.id,
      };

    case ACTION_TYPES.SEER_INVESTIGATE:
      return {
        actionType: ACTION_TYPES.SEER_INVESTIGATE,
        targetId: targetWolf?.id,
      };

    case ACTION_TYPES.WITCH_ACT:
      return { actionType: ACTION_TYPES.WITCH_ACT, heal: false, poisonTargetId: null };

    case ACTION_TYPES.FOX_INVESTIGATE:
      if (nonActors.length >= 3) {
        return {
          actionType: ACTION_TYPES.FOX_INVESTIGATE,
          targets: [nonActors[0].id, nonActors[1].id, nonActors[2].id],
        };
      }
      return { actionType: ACTION_TYPES.PASS, skip: true };

    case ACTION_TYPES.BEAR_CHECK:
      return { actionType: ACTION_TYPES.BEAR_CHECK };

    case ACTION_TYPES.RAVEN_CURSE:
      return {
        actionType: ACTION_TYPES.RAVEN_CURSE,
        targetId: targetWolf?.id,
      };

    case ACTION_TYPES.PRIEST_HOLY_WATER:
      return { actionType: ACTION_TYPES.PASS, skip: true };

    default:
      return { actionType: ACTION_TYPES.PASS, skip: true };
  }
}

export function runSimulationBenchmark({ rounds = 10, iterations = 30 } = {}) {
  const assignments = build24PlayerAssignments();
  const setup = {
    playerCount: 24,
    gameMode: "narrator",
    mayorOption: "role",
    settings: {
      wolfWinCondition: "total_elimination",
      mayorSuccessionMode: "random",
      doctorCanSelfProtect: true,
      doctorConsecutiveSameTarget: true,
      elderExtraLife: true,
    },
  };

  const actionSamples = {
    createInitialGameState: [],
    startNight: [],
    submitNightAction: [],
    resolveNight: [],
    submitVote: [],
    resolveVoting: [],
  };

  const roundSnapshots = [];

  const simStart = performance.now();

  for (let iter = 0; iter < iterations; iter++) {
    const t0 = performance.now();
    let state = createInitialGameState({ assignments, setup });
    actionSamples.createInitialGameState.push(performance.now() - t0);

    for (let round = 1; round <= rounds; round++) {
      // Force gameOver=false so we can benchmark a full 10-round game even after casualties
      if (state.gameOver || state.phase === GAME_PHASES.GAME_OVER) {
        state = {
          ...state,
          gameOver: false,
          winner: null,
          winReason: null,
          phase: round === 1 ? GAME_PHASES.SETUP : GAME_PHASES.VOTE_RESOLUTION,
        };
      }

      const tStartNight = performance.now();
      state = round === 1 ? startNight(state) : proceedToNextNight(state);
      state = proceedFromNightIntro(state);
      actionSamples.startNight.push(performance.now() - tStartNight);

      // Step through all eligible night actions in order
      let safety = 0;
      while (
        state.phase === GAME_PHASES.NIGHT_ACTION &&
        Array.isArray(state.currentNightActions) &&
        state.currentNightActionIndex < state.currentNightActions.length &&
        safety < 30
      ) {
        safety++;
        const currentAction = state.currentNightActions[state.currentNightActionIndex];
        const isLastAction =
          state.currentNightActionIndex === state.currentNightActions.length - 1;
        const payload = buildPayloadForAction(state, currentAction);

        const tAct = performance.now();
        const res = submitNightAction(state, payload);
        const dt = performance.now() - tAct;

        if (isLastAction) {
          actionSamples.resolveNight.push(dt);
        } else {
          actionSamples.submitNightAction.push(dt);
        }

        if (res && res.state) {
          state = res.state;
        } else {
          break;
        }
      }

      if (state.phase === GAME_PHASES.NIGHT_ACTION) {
        const tRes = performance.now();
        state = resolveNight(state);
        actionSamples.resolveNight.push(performance.now() - tRes);
      }

      while (state.phase === GAME_PHASES.DEATH_TRIGGER) {
        const res = submitDeathTrigger(state, { skip: true });
        state = res?.state || { ...state, phase: GAME_PHASES.DAYBREAK, pendingDeathTriggers: [] };
      }

      if (state.gameOver || state.phase === GAME_PHASES.GAME_OVER) {
        state = {
          ...state,
          gameOver: false,
          winner: null,
          winReason: null,
          phase: GAME_PHASES.DAYBREAK,
        };
      }

      state = proceedToDiscussion(state);
      state = proceedToVoting(state);

      // Day voting: all living players cast a vote
      const livingDay = state.players.filter((p) => p.alive);
      const dayTarget =
        livingDay.find((p) => p.roleId === "villager") ||
        livingDay[livingDay.length - 1];
      if (dayTarget && livingDay.length > 2) {
        for (const voter of livingDay) {
          const tVote = performance.now();
          const vRes = submitVote(state, {
            voterId: voter.id,
            targetId: voter.id === dayTarget.id ? livingDay[0].id : dayTarget.id,
          });
          actionSamples.submitVote.push(performance.now() - tVote);
          if (vRes?.state) state = vRes.state;
        }
      }

      const tResolveVote = performance.now();
      state = resolveVoting(state);
      actionSamples.resolveVoting.push(performance.now() - tResolveVote);

      while (state.phase === GAME_PHASES.DEATH_TRIGGER) {
        const res = submitDeathTrigger(state, { skip: true });
        state =
          res?.state || { ...state, phase: GAME_PHASES.VOTE_RESOLUTION, pendingDeathTriggers: [] };
      }

      if (iter === 0) {
        const snapshot = {
          version: 1,
          id: "bench_session_24p",
          setup,
          assignments,
          gameState: state,
        };
        const tSer = performance.now();
        const json = JSON.stringify(snapshot);
        const serMs = performance.now() - tSer;
        const tParse = performance.now();
        JSON.parse(json);
        const parseMs = performance.now() - tParse;

        roundSnapshots.push({
          round,
          bytes: Buffer.byteLength(json, "utf8"),
          kb: +(Buffer.byteLength(json, "utf8") / 1024).toFixed(2),
          stringifyMs: +serMs.toFixed(4),
          parseMs: +parseMs.toFixed(4),
          actionLogCount: state.actionLog?.length || 0,
          livingCount: state.players.filter((p) => p.alive).length,
          state,
        });
      }
    }
  }

  const totalSimMs = performance.now() - simStart;

  // Benchmark syncGamePlayerStatuses (1,000 calls on 24-player mid-game state)
  const midGameState = roundSnapshots[2]?.state || roundSnapshots[0]?.state;
  const syncIter = 1000;
  const tSyncStart = performance.now();
  for (let i = 0; i < syncIter; i++) {
    syncGamePlayerStatuses(midGameState);
  }
  const syncTotalMs = performance.now() - tSyncStart;

  // Benchmark getScopedPlayerView (200 rounds x 24 players = 4,800 calls)
  const viewIter = 200;
  const tViewStart = performance.now();
  for (let i = 0; i < viewIter; i++) {
    for (const p of midGameState.players) {
      getScopedPlayerView(midGameState, p.id);
    }
  }
  const viewTotalMs = performance.now() - tViewStart;

  function summarize(arr) {
    if (!arr.length) return { count: 0, avgMs: 0, p95Ms: 0, maxMs: 0 };
    const sorted = [...arr].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    return {
      count: sorted.length,
      avgMs: +(sum / sorted.length).toFixed(4),
      p95Ms: +sorted[p95Idx].toFixed(4),
      maxMs: +sorted[sorted.length - 1].toFixed(4),
    };
  }

  return {
    iterations,
    rounds,
    avg10RoundGameMs: +(totalSimMs / iterations).toFixed(2),
    actions: Object.fromEntries(
      Object.entries(actionSamples).map(([k, v]) => [k, summarize(v)]),
    ),
    syncGamePlayerStatusesAvgMs: +(syncTotalMs / syncIter).toFixed(4),
    getScopedPlayerViewPerPlayerMs: +(viewTotalMs / (viewIter * 24)).toFixed(4),
    getScopedPlayerView24PlayersMs: +(viewTotalMs / viewIter).toFixed(4),
    roundSnapshots: roundSnapshots.map(({ state: _s, ...rest }) => rest),
  };
}

if (
  import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` ||
  process.argv[1]?.endsWith("bench-engine.mjs")
) {
  const result = runSimulationBenchmark({ rounds: 10, iterations: 30 });
  console.log("=== WEREWOLF ENGINE & SERIALIZATION BENCHMARK (24 Players, 10 Rounds) ===");
  console.log(`Average full 10-round 24-player game simulation: ${result.avg10RoundGameMs} ms`);
  console.log(
    `syncGamePlayerStatuses (24 players): ${result.syncGamePlayerStatusesAvgMs} ms/call`,
  );
  console.log(
    `getScopedPlayerView (single player): ${result.getScopedPlayerViewPerPlayerMs} ms/call (24 players: ${result.getScopedPlayerView24PlayersMs} ms)`,
  );
  console.log("\nAction Timings (ms):");
  console.table(result.actions);
  console.log("\nState Growth & Snapshot Serialization (Round 1 -> Round 10):");
  console.table(result.roundSnapshots);
}
