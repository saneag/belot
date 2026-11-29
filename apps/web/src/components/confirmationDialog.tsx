import React, { type Dispatch, type ReactNode, type SetStateAction, useMemo } from "react";

import { useHandleConfirmationDialog } from "@belot/hooks";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmationModalProps {
  title: ReactNode;
  content: ReactNode;
  renderShowDialog: (showDialog: () => void) => ReactNode;
  confirmationCallback?: () => Promise<void> | void;
  cancelCallback?: () => Promise<void> | void;
  primaryButton?: "confirm" | "cancel";
  visible?: boolean;
  setVisible?: Dispatch<SetStateAction<boolean>>;
  asChild?: boolean;
  isConfirmButtonDisabled?: boolean;
  isConfirmationButtonVisible?: boolean;
}

export default function ConfirmationDialog({
  title,
  content,
  renderShowDialog,
  primaryButton = "cancel",
  asChild = false,
  isConfirmButtonDisabled = false,
  isConfirmationButtonVisible = true,
  ...rest
}: ConfirmationModalProps) {
  const {
    isVisible,
    messages,
    showDialog,
    handleDialogCancel,
    handleDialogConfirmation,
    setIsVisible,
  } = useHandleConfirmationDialog(rest);

  const Container = useMemo<React.ElementType>(() => (asChild ? React.Fragment : "div"), [asChild]);
  const containerProps = asChild ? {} : { className: "relative z-10" };

  return (
    <Container {...containerProps}>
      <Dialog open={isVisible} onOpenChange={(isOpen) => setIsVisible(isOpen)}>
        {renderShowDialog(() => showDialog())}
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogDescription asChild className="text-[length:inherit] text-inherit">
            <div>{content}</div>
          </DialogDescription>
          <DialogFooter>
            {isConfirmationButtonVisible && (
              <Button
                variant={primaryButton === "confirm" ? "default" : "secondary"}
                onClick={() => void handleDialogConfirmation()}
                disabled={isConfirmButtonDisabled}
                data-testid="confirmation-dialog-confirm-button"
              >
                {messages.confirmationDialogConfirmButton}
              </Button>
            )}
            <Button
              variant={primaryButton === "cancel" ? "default" : "secondary"}
              onClick={() => void handleDialogCancel()}
              className="px-4"
              data-testid="confirmation-dialog-cancel-button"
            >
              {messages.confirmationDialogCancelButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Container>
  );
}
