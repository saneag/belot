import { useNavigate } from "react-router-dom";

import { useLocalization } from "@belot/localizations";

import { Button } from "@/components/ui/button";

import { ArrowLeft } from "lucide-react";

export const BackButton = () => {
  const navigate = useNavigate();
  const backLabel = useLocalization("back.button");

  return (
    <Button
      size="icon"
      variant="ghost"
      aria-label={backLabel}
      onClick={() => void navigate(-1)}
      className="absolute top-6.5 left-6.5 z-10"
    >
      <ArrowLeft className="size-6" />
    </Button>
  );
};
