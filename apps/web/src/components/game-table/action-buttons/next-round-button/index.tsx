import { type Dispatch, type SetStateAction } from "react";

import { useHandleNextRound } from "@belot/hooks";
import { useLocalizations } from "@belot/localizations";
import { type Player, type Team } from "@belot/types";

import ConfirmationDialog from "@/components/confirmationDialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { setToStorage } from "@/helpers/storageHelpers";

import { ArrowRight } from "lucide-react";

import ScoreDialogContent from "./scoreDialogContent";

interface NextRoundButtonProps {
  setWinner: Dispatch<SetStateAction<Player | Team | null>>;
}

export default function NextRoundButton({ setWinner }: NextRoundButtonProps) {
  const messages = useLocalizations([{ key: "next.round.title" }, { key: "next.round.button" }]);

  const { handleNextRound, handleCancel, handleDialogOpen, ...rest } = useHandleNextRound({
    setWinner,
    setToLocalStorage: setToStorage,
  });

  return (
    <ConfirmationDialog
      title={messages.nextRoundTitle}
      content={<ScoreDialogContent {...rest} />}
      renderShowDialog={(showDialog) => (
        <Tooltip>
          <TooltipTrigger
            onClick={() => handleDialogOpen(showDialog)}
            aria-label={messages.nextRoundTitle}
            className="rounded-lg px-4 py-1"
            data-testid="next-round-button"
          >
            <ArrowRight />
          </TooltipTrigger>
          <TooltipContent>
            <p>{messages.nextRoundTitle}</p>
          </TooltipContent>
        </Tooltip>
      )}
      isConfirmationButtonVisible={!!rest.roundPlayer}
      confirmationCallback={handleNextRound}
      cancelCallback={handleCancel}
      primaryButton={rest.roundPlayer ? "confirm" : "cancel"}
    />
  );
}
