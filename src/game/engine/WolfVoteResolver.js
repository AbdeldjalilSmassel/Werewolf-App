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
 * Resolves the final wolf kill target using majority voting, Father Wolf weight,
 * and random tie-breaking.
 *
 * @param {Array} wolfVotes - Array of { wolfId, targetId, message, voteWeight }
 * @param {Array} livingWolves - Array of living wolf player objects
 * @param {Function} randomFn - Random number generator, defaults to Math.random
 * @returns {string|null} Resolved target player ID, or null if no votes
 */
export function resolveWolfKillTarget(
  wolfVotes = [],
  livingWolves = [],
  randomFn = Math.random,
) {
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

  // Ties: choose randomly among the tied targets
  const randomIndex = Math.floor(randomFn() * topTargets.length);
  return topTargets[randomIndex];
}
