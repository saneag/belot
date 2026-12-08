import { GameMode, type Player, type RoundScore } from "@belot/types";
import { applyDefaultTotalRoundScore, repairRoundScoreScores } from "@belot/utils";

/**
 * Repairs the last stored round (missing scores, default total) so a saved game can be resumed.
 * Earlier rounds are returned untouched.
 */
export const restoreRoundsScores = (
  roundsScores: RoundScore[],
  players: Player[],
  pointsType: string,
): RoundScore[] => {
  if (roundsScores.length === 0) {
    return roundsScores;
  }

  const lastRound = roundsScores[roundsScores.length - 1];
  const mode = players.length === 4 ? GameMode.teams : GameMode.classic;
  const repairedLastRound = repairRoundScoreScores(lastRound, {
    players,
    mode,
    pointsType,
    roundsScores,
  });

  return [...roundsScores.slice(0, -1), applyDefaultTotalRoundScore(repairedLastRound, pointsType)];
};
