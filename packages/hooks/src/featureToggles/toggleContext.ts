import { createContext } from "react";

import { FEATURE_TOGGLES, type FeatureToggleName } from "@belot/constants";

interface FeatureToggleContextValue {
  isLoading: boolean;
  toggles: Record<FeatureToggleName, boolean>;
}

export const FeatureToggleContext = createContext<FeatureToggleContextValue>({
  isLoading: false,
  toggles: FEATURE_TOGGLES,
});
