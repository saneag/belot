import { type ReactNode, useMemo } from "react";

import { useFeatureToggleSnapshot } from "@belot/api-client";
import { FEATURE_TOGGLES } from "@belot/constants";

import { FeatureToggleContext } from "./toggleContext";

interface FeatureToggleProviderProps {
  apiBaseUrl: string;
  children: ReactNode;
}

export function FeatureToggleProvider({ apiBaseUrl, children }: FeatureToggleProviderProps) {
  const query = useFeatureToggleSnapshot(apiBaseUrl);
  const snapshot = query.isSuccess ? query.data : undefined;
  const isLoading = Boolean(apiBaseUrl) && query.isPending;
  const value = useMemo(
    () => ({
      isLoading,
      toggles: {
        ...FEATURE_TOGGLES,
        ...Object.fromEntries(
          (snapshot ?? [])
            .filter(({ name, enabled }) => Object.hasOwn(FEATURE_TOGGLES, name) && enabled === true)
            .map(({ name }) => [name, true]),
        ),
      },
    }),
    [isLoading, snapshot],
  );

  return <FeatureToggleContext.Provider value={value}>{children}</FeatureToggleContext.Provider>;
}
