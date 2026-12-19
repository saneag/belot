import { useContext } from "react";

import { FEATURE_TOGGLES, type FeatureToggleName } from "@belot/constants";

import { FeatureToggleContext } from "./toggleContext";

export const useFeatureToggle = (name: string): boolean => {
  const { toggles } = useContext(FeatureToggleContext);

  if (!Object.hasOwn(FEATURE_TOGGLES, name)) {
    console.error(
      `[FeatureToggle] Unknown feature toggle "${name}". Add it to FEATURE_TOGGLES in @belot/constants. Feature will be hidden.`,
    );
    return false;
  }

  return toggles[name as FeatureToggleName] ?? false;
};

export const useFeatureToggles = () => useContext(FeatureToggleContext);
