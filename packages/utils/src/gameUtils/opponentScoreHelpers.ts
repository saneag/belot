import { POINTS_TYPE } from "@belot/constants";
import type { Player, PlayerScore, SumOpponentPlayersScoresProps } from "@belot/types";

import { roundScoreValue } from "../pointsTypeHelpers";

/**
 * Sums the scores of every opponent except the round player (and `currentOpponent`, if given).
 * When `totalRoundScore` is set, returns what is left of it instead of the plain sum.
 */
export const sumOpponentPlayersScores = ({
  roundScore,
  currentOpponent,
  roundPlayer,
  shouldRoundScore,
  pointsType = POINTS_TYPE[0].id,
}: SumOpponentPlayersScoresProps) => {
  const { playersScores, totalRoundScore } = roundScore;

  const sumScores = playersScores.reduce((acc, playerScore) => {
    if (playerScore.playerId === roundPlayer?.id) {
      return acc;
    }

    if (playerScore.id === currentOpponent?.id) {
      return acc;
    }

    return (
      acc + (shouldRoundScore ? roundScoreValue(playerScore.score, pointsType) : playerScore.score)
    );
  }, 0);

  if (totalRoundScore && shouldRoundScore) {
    return roundScoreValue(totalRoundScore, pointsType) - sumScores;
  }

  if (totalRoundScore) {
    return totalRoundScore - sumScores;
  }

  return sumScores;
};

/** Returns the non-round player with the highest score (first one wins ties), optionally rounded. */
export const getPlayerWithHighestScore = (
  playersScores: PlayerScore[],
  roundPlayer: Player | null,
  shouldRoundScore?: boolean,
  pointsType: string = POINTS_TYPE[0].id,
): PlayerScore | undefined => {
  const playerWithHighestScore = playersScores.reduce<PlayerScore | undefined>(
    (highest, playerScore) =>
      playerScore.playerId !== roundPlayer?.id && (!highest || playerScore.score > highest.score)
        ? playerScore
        : highest,
    undefined,
  );

  if (playerWithHighestScore && shouldRoundScore) {
    return {
      ...playerWithHighestScore,
      score: roundScoreValue(playerWithHighestScore.score, pointsType),
    };
  }

  return playerWithHighestScore;
};
