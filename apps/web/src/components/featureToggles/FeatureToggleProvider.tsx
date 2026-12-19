import type { ReactNode } from "react";

import { FeatureToggleProvider as SharedFeatureToggleProvider } from "@belot/hooks";

import { getApiBaseUrl } from "@/helpers/apiBaseUrl";

interface FeatureToggleProviderProps {
  children: ReactNode;
}

export const FeatureToggleProvider = ({ children }: FeatureToggleProviderProps) => (
  <SharedFeatureToggleProvider apiBaseUrl={getApiBaseUrl()} devtools>
    {children}
  </SharedFeatureToggleProvider>
);
