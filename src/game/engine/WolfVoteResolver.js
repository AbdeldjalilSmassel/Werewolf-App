import { getRoleDefinition } from "./roleRegistry.js";

/**
 * Tallies wolf votes taking into account living wolves and role-based vote weights (Father Wolf = 2).
 *
 * @param {Array} wolfVotes - Array of { wolfId, targetId, message, voteWeight }
 * @param {Array} livingWolves - Array of living wolf player objects
 * @returns {Record<string, number>} Map of targetId to total weighted votes
 */
export function tallyWolfVotes(wolfVotes = [], livingWolves = []) {
  const livingMap = new Map((livingWolves || []).map((w) => [w.id, w]));
  const tallies = {};

  for (const vote of wolfVotes || []) {
    if (!vote || !vote.wolfId || !vote.targetId) continue;
    const livingWolf = livingMap.get(vote.wolfId);
    if (!livingWolf) {
      // Dead or non-existent wolf votes are excluded
      continue;
    }

    const roleDef = getRoleDefinition(livingWolf.roleId);
    const weight =
      typeof vote.voteWeight === "number"
        ? vote.voteWeight
        : roleDef.voteWeight || 1;

    tallies[vote.targetId] = (tallies[vote.targetId] || 0) + weight;
  }

  return tallies;
}

/**
 * Deterministic tiebreak priority rank for werewolf pack votes:
 * Father Wolf (Alpha) > Mystic Wolf > Fallen Angel > Black Wolf > normal Werewolf > White Wolf > Infected.
 *
 * @param {Object} wolf - Living wolf player object
 * @returns {number} Priority rank (higher wins ties)
 */
export function getWolfTiebreakRank(wolf) {
  if (!wolf) return 0;
  switch (wolf.roleId) {
    case "fatherWolf":
      return 6;
    case "mysticWolf":
      return 5;
    case "fallenAngel":
      return 4;
    case "blackWolf":
      return 3;
    case "werewolf":
      return 2;
    case "whiteWolf":
      return 1;
    default:
      return wolf.infected ? 0 : 2;
  }
}

/**
 * Resolves the final wolf kill target using:
 * 1. Majority weighted voting (Father Wolf = 2x weight)
 * 2. Alpha priority tiebreak (fatherWolf > mysticWolf > fallenAngel > blackWolf > werewolf > whiteWolf > infected)
 * 3. Latest vote fallback among equal-rank tied targets (fully deterministic)
 *
 * @param {Array} wolfVotes - Array of { wolfId, targetId, message, voteWeight }
 * @param {Array} livingWolves - Array of living wolf player objects
 * @param {Function} _randomFn - Retained for API compatibility (no longer used for ties)
 * @returns {string|null} Resolved target player ID, or null if no votes
 */
export function resolveWolfKillTarget(
  wolfVotes = [],
  livingWolves = [],
  _randomFn = Math.random,
) {
  const livingMap = new Map((livingWolves || []).map((w) => [w.id, w]));
  const tallies = tallyWolfVotes(wolfVotes, livingWolves);
  const targetIds = Object.keys(tallies);

  if (targetIds.length === 0) {
    return null;
  }

  let maxWeight = -1;
  for (const id of targetIds) {
    if (tallies[id] > maxWeight) {
      maxWeight = tallies[id];
    }
  }

  const topTargets = targetIds.filter((id) => tallies[id] === maxWeight);

  if (topTargets.length === 1) {
    return topTargets[0];
  }

  const topTargetSet = new Set(topTargets);
  const targetTieStats = new Map();

  for (let i = 0; i < (wolfVotes || []).length; i++) {
    const vote = wolfVotes[i];
    if (!vote || !vote.wolfId || !topTargetSet.has(vote.targetId)) continue;
    const livingWolf = livingMap.get(vote.wolfId);
    if (!livingWolf) continue;

    const rank = getWolfTiebreakRank(livingWolf);
    const prev = targetTieStats.get(vote.targetId);
    if (
      !prev ||
      rank > prev.maxRank ||
      (rank === prev.maxRank && i > prev.latestVoteIndex)
    ) {
      targetTieStats.set(vote.targetId, {
        maxRank: rank,
        latestVoteIndex: prev && rank === prev.maxRank ? Math.max(prev.latestVoteIndex, i) : i,
      });
    }
  }

  let winner = topTargets[0];
  let bestStats = targetTieStats.get(winner) || { maxRank: -1, latestVoteIndex: -1 };

  for (let i = 1; i < topTargets.length; i++) {
    const candidateId = topTargets[i];
    const stats = targetTieStats.get(candidateId) || { maxRank: -1, latestVoteIndex: -1 };
    if (
      stats.maxRank > bestStats.maxRank ||
      (stats.maxRank === bestStats.maxRank && stats.latestVoteIndex > bestStats.latestVoteIndex)
    ) {
      winner = candidateId;
      bestStats = stats;
    }
  }

  return winner;
}
