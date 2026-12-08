import { useEffectivePointsType } from "@belot/hooks";
import { GameMode, type RoundScore } from "@belot/types";
import {
  formatTotalRoundScoreForDisplay,
  getCurrentScore,
  getCurrentScoreColor,
  getScore,
} from "@belot/utils/src";

import { TableCell } from "@/components/ui/table";

interface PointCellsProps {
  roundScore: RoundScore;
  gameMode: GameMode;
}

/** Tailwind text color for a score cell: green/red when the shared rule says so, else none. */
const getScoreTextClass = (
  score: Parameters<typeof getCurrentScoreColor>[0],
  pointsType: string,
) => {
  const color = getCurrentScoreColor(score, false, pointsType);

  if (color === "text-success") return "text-success";
  if (color === "text-destructive") return "text-destructive";

  return "";
};

export default function PointCells({ roundScore, gameMode }: PointCellsProps) {
  const pointsType = useEffectivePointsType();
  const scoreArray =
    gameMode === GameMode.classic ? roundScore.playersScores : roundScore.teamsScores;

  return (
    <>
      {scoreArray.map((score, index) => (
        <TableCell
          key={index}
          className={`${index !== 0 ? "border-primary border-l" : ""} relative flex flex-1 p-0`}
        >
          <div className="flex size-full items-center justify-center">
            <span className="text-xl" data-testid={`round-score-${score.id}`}>
              {getScore(score)}
            </span>
          </div>
          {score.score ? (
            <span
              className={`absolute top-0 right-0.5 text-xs ${getScoreTextClass(score, pointsType)}`}
              data-testid={`current-round-score-${score.id}`}
            >
              {getCurrentScore(score, pointsType)}
            </span>
          ) : null}
        </TableCell>
      ))}
      <TableCell className="border-primary flex flex-1 border-l p-0">
        <div className="flex size-full items-center justify-center p-0">
          <span className="text-xl font-bold" data-testid={`total-round-score-${roundScore.id}`}>
            {formatTotalRoundScoreForDisplay(roundScore.totalRoundScore, pointsType)}
          </span>
        </div>
      </TableCell>
    </>
  );
}
