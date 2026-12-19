import { type ReactNode, useEffect } from "react";

import { AppState } from "react-native";

import { FeatureToggleProvider as SharedFeatureToggleProvider } from "@belot/hooks";

import { getApiBaseUrl } from "@/helpers/apiBaseUrl";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { focusManager } from "@tanstack/react-query";

interface FeatureToggleProviderProps {
  children: ReactNode;
}

export function FeatureToggleProvider({ children }: FeatureToggleProviderProps) {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
    });
    return () => subscription.remove();
  }, []);

  return (
    <SharedFeatureToggleProvider
      apiBaseUrl={getApiBaseUrl()}
      storage={AsyncStorage}
      devtools={false}
    >
      {children}
    </SharedFeatureToggleProvider>
  );
}
