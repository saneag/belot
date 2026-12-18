import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "../services/client";

interface FeatureToggle {
  name: string;
  enabled: boolean;
}

function isFeatureToggle(value: unknown): value is FeatureToggle {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "enabled" in value &&
    typeof value.enabled === "boolean"
  );
}

export function useFeatureToggleSnapshot(baseUrl: string) {
  return useQuery({
    queryKey: ["feature-toggles", baseUrl],
    queryFn: async ({ signal }) => {
      const flags = await apiFetch<unknown>(`${baseUrl.replace(/\/$/, "")}/feature-toggles`, {
        signal,
      });
      return Array.isArray(flags) ? flags.filter(isFeatureToggle) : [];
    },
    enabled: Boolean(baseUrl),
    retry: false,
    networkMode: "always",
    refetchInterval: 30_000,
  });
}
