import { createContext } from "react";

import { FEATURE_TOGGLES, type FeatureToggleName } from "@belot/constants";

export interface FeatureToggleContextValue {
  isLoading: boolean;
  toggles: Record<FeatureToggleName, boolean>;
  setOverride(name: FeatureToggleName, enabled: boolean): void;
  clearOverride(name: FeatureToggleName): void;
  clearOverrides(): void;
}

export const FeatureToggleContext = createContext<FeatureToggleContextValue>({
  isLoading: false,
  toggles: FEATURE_TOGGLES,
  setOverride: () => undefined,
  clearOverride: () => undefined,
  clearOverrides: () => undefined,
});
