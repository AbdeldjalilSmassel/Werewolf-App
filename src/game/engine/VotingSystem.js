import { TIE_BREAKERS } from "./constants.js";
import { PLAYER_STATUS, hasStatus } from "./PlayerStatusSystem.js";

export function getPlayerVoteWeight(playerId, gameState) {
  const player = gameState.players.find((p) => p.id === playerId);
  if (!player || !player.alive) return 0;

  // Revealed Fool loses the right to vote for the rest of the game
  if (
    player.revealedFool ||
    hasStatus(player, PLAYER_STATUS.REVEALED_FOOL, gameState) ||
    gameState.roleState?.fool?.revealedIds?.includes(playerId)
  ) {
    return 0;
  }

  let weight = 1;
  const mayorOption = gameState.mayorOption || "elected";

  if (mayorOption === "role") {
    const isRevealedMayor =
      hasStatus(player, PLAYER_STATUS.REVEALED_MAYOR, gameState) ||
      gameState.revealedMayorId === playerId ||
      (Boolean(gameState.roleState?.mayor?.revealed) && gameState.mayorPlayerId === playerId);
    if (isRevealedMayor) {
      weight += 2;
    }
  } else if (
    hasStatus(player, PLAYER_STATUS.ELECTED_MAYOR, gameState) ||
    (gameState.mayorPlayerId && gameState.mayorPlayerId === playerId)
  ) {
    weight += 1;
  }

  return weight;
}

export function tallyVotes(gameState, votes = {}) {
  const livingPlayersMap = new Map(
    gameState.players.filter((p) => p.alive).map((p) => [p.id, p]),
  );

  const tally = {};
  const voterList = [];

  for (const [voterId, targetId] of Object.entries(votes)) {
    // Only living players count
    if (!livingPlayersMap.has(voterId)) continue;
    if (!targetId || targetId === "abstain") continue;
    if (!livingPlayersMap.has(targetId)) continue;

    const weight = getPlayerVoteWeight(voterId, gameState);
    tally[targetId] = (tally[targetId] || 0) + weight;
    voterList.push({ voterId, targetId, weight });
  }

  // Also include Raven Marked bonus if present via gameState or unified status
  const markedTargets = new Set();
  if (gameState.ravenTargetId && livingPlayersMap.has(gameState.ravenTargetId)) {
    markedTargets.add(gameState.ravenTargetId);
  }
  for (const [id, p] of livingPlayersMap.entries()) {
    if (hasStatus(p, PLAYER_STATUS.MARKED, gameState)) {
      markedTargets.add(id);
    }
  }
  for (const markedId of markedTargets) {
    tally[markedId] = (tally[markedId] || 0) + 2;
  }

  let maxVotes = 0;
  let tiedPlayerIds = [];

  for (const [targetId, total] of Object.entries(tally)) {
    if (total > maxVotes) {
      maxVotes = total;
      tiedPlayerIds = [targetId];
    } else if (total === maxVotes && total > 0) {
      tiedPlayerIds.push(targetId);
    }
  }

  const isTie = tiedPlayerIds.length > 1;
  const eliminatedPlayerId = isTie || tiedPlayerIds.length === 0 ? null : tiedPlayerIds[0];

  return {
    tally,
    maxVotes,
    isTie,
    tiedPlayerIds,
    eliminatedPlayerId,
    voters: voterList,
  };
}

export function resolveVoteResult(
  gameState,
  votes = {},
  tieBreaker = TIE_BREAKERS.NO_ELIMINATION,
  options = {},
) {
  const result = tallyVotes(gameState, votes);

  if (result.isTie) {
    if (tieBreaker === "random" || tieBreaker === TIE_BREAKERS.RANDOM) {
      const randomFn = options.randomFn || Math.random;
      const idx = Math.floor(randomFn() * result.tiedPlayerIds.length);
      const chosenId = result.tiedPlayerIds[idx];
      return {
        ...result,
        eliminatedPlayerId: chosenId,
        message: "Vote ended in a tie. One tied player was chosen randomly.",
      };
    }

    if (tieBreaker === "revote" && !gameState?.voteRevoteUsed) {
      return {
        ...result,
        eliminatedPlayerId: null,
        needsRevote: true,
        message: "Vote ended in a tie. A revote is required between tied players.",
      };
    }

    return {
      ...result,
      eliminatedPlayerId: null,
      message: "Vote ended in a tie. No player was eliminated.",
    };
  }

  if (!result.eliminatedPlayerId) {
    return {
      ...result,
      eliminatedPlayerId: null,
      message: "No votes were cast. No player was eliminated.",
    };
  }

  return {
    ...result,
    message: null,
  };
}
