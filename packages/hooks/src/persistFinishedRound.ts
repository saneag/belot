import { StorageKeys } from "@belot/constants";
import type { GameMode, Player, RoundScore, Team } from "@belot/types";
import { prepareEmptyRoundScoreRow, setNextDealer } from "@belot/utils";

interface PersistFinishedRoundProps {
  calculatedRoundScore: RoundScore;
  roundsScores: RoundScore[];
  players: Player[];
  teams: Team[];
  mode: GameMode;
  pointsType: string;
  dealer: Player | null;
  setToLocalStorage: (key: StorageKeys, value: string) => void;
}

/**
 * Saves the finished round, a new empty round row and the next dealer to storage.
 * Does nothing when the round is not found in `roundsScores`.
 */
export const persistFinishedRound = ({
  calculatedRoundScore,
  roundsScores,
  players,
  teams,
  mode,
  pointsType,
  dealer,
  setToLocalStorage,
}: PersistFinishedRoundProps) => {
  const { id: roundScoreId, ...restCalculatedRoundScore } = calculatedRoundScore;

  const roundToUpdateIndex = roundsScores.findIndex((rs) => rs.id === roundScoreId);

  if (roundToUpdateIndex === -1) return;

  const updatedRoundsScores = [...roundsScores];

  updatedRoundsScores[roundToUpdateIndex] = {
    ...updatedRoundsScores[roundToUpdateIndex],
    ...restCalculatedRoundScore,
  };

  const newEmptyRow = prepareEmptyRoundScoreRow({
    players,
    teams,
    mode,
    pointsType,
    roundsScores: updatedRoundsScores,
  });
  const nextRoundsScores = [...updatedRoundsScores, newEmptyRow];

  setToLocalStorage(StorageKeys.roundsScores, JSON.stringify(nextRoundsScores));

  const { dealer: nextDealer } = setNextDealer({ players, roundsScores: nextRoundsScores, dealer });

  setToLocalStorage(StorageKeys.dealer, JSON.stringify(nextDealer));
};
