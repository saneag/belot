import {
  type CalculateRoundScoreProps,
  GameMode,
  type PlayerScore,
  type RoundScore,
  type TeamScore,
} from "@belot/types";

import { sumOpponentPlayersScores } from "./playersScoreCalculationHelpers";

const handlePlayersScoreChange = ({
  newScoreValue,
  prevRoundScore,
  opponent,
  roundPlayer,
}: Omit<CalculateRoundScoreProps<PlayerScore>, "gameMode">): RoundScore => {
  const { playersScores } = prevRoundScore;

  const opponentsCalculatedRoundScore = {
    ...prevRoundScore,
    playersScores: playersScores.map((playerScore) => ({
      ...playerScore,
      score: playerScore.playerId === opponent.playerId ? newScoreValue : playerScore.score,
    })),
  };

  const roundPlayerScore = sumOpponentPlayersScores({
    roundScore: opponentsCalculatedRoundScore,
    roundPlayer,
  });

  return {
    ...opponentsCalculatedRoundScore,
    playersScores: opponentsCalculatedRoundScore.playersScores.map((playerScore) => ({
      ...playerScore,
      score: playerScore.playerId === roundPlayer?.id ? roundPlayerScore : playerScore.score,
    })),
  };
};

const handleTeamsScoreChange = ({
  newScoreValue,
  prevRoundScore,
  opponent,
}: Omit<CalculateRoundScoreProps<TeamScore>, "gameMode">): RoundScore => {
  const { totalRoundScore, teamsScores } = prevRoundScore;

  const scoreDifference = totalRoundScore - newScoreValue;

  return {
    ...prevRoundScore,
    teamsScores: teamsScores.map((teamScore) => ({
      ...teamScore,
      score: teamScore.teamId === opponent.teamId ? newScoreValue : scoreDifference,
    })),
  };
};

/** Clamps a typed score between 0 and the maximum the opponent (or team) can still receive. */
const clampScore = (value: number, max: number) => Math.max(0, Math.min(value, max));

/**
 * Applies a new score for one opponent and rebalances the rest of the round
 * (classic: the round player gets the remainder; teams: the other team gets the difference).
 */
export const handleRoundScoreChange = <T extends PlayerScore | TeamScore>({
  gameMode,
  newScoreValue,
  prevRoundScore,
  opponent,
  roundPlayer,
}: CalculateRoundScoreProps<T>): RoundScore => {
  if (gameMode === GameMode.teams) {
    return handleTeamsScoreChange({
      newScoreValue: clampScore(newScoreValue, prevRoundScore.totalRoundScore),
      prevRoundScore,
      opponent: opponent as TeamScore,
    });
  }

  const opponentsScores = sumOpponentPlayersScores({
    roundScore: prevRoundScore,
    roundPlayer,
    currentOpponent: opponent,
  });

  return handlePlayersScoreChange({
    newScoreValue: clampScore(newScoreValue, opponentsScores),
    prevRoundScore,
    opponent: opponent as PlayerScore,
    roundPlayer,
  });
};
