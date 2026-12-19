import { type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useFeatureToggleSnapshot } from "@belot/api-client";
import { FEATURE_TOGGLES, type FeatureToggleName } from "@belot/constants";

import { createClient } from "@toggle-ctrl/js";
import type { StorageAdapter, ToggleCtrlClient } from "@toggle-ctrl/js";

import { FeatureToggleContext } from "./toggleContext";

interface FeatureToggleProviderProps {
  apiBaseUrl: string;
  children: ReactNode;
  storage?: StorageAdapter;
  devtools?: boolean;
}

interface PersistedOverrideLayerProps {
  bootstrap: Record<FeatureToggleName, boolean>;
  children: ReactNode;
  devtools: boolean;
  isLoading: boolean;
  storage?: StorageAdapter;
}

export function FeatureToggleProvider({
  apiBaseUrl,
  children,
  storage,
  devtools = false,
}: FeatureToggleProviderProps) {
  const query = useFeatureToggleSnapshot(apiBaseUrl);
  const snapshot = query.isSuccess ? query.data : undefined;
  const isLoading = Boolean(apiBaseUrl) && query.isPending;
  const bootstrapKey =
    JSON.stringify({
      ...FEATURE_TOGGLES,
      ...Object.fromEntries(
        (snapshot ?? [])
          .filter(({ name }) => Object.hasOwn(FEATURE_TOGGLES, name))
          .map(({ name, enabled }) => [name, enabled]),
      ),
    }) ?? "{}";
  const bootstrap = useMemo(
    () => JSON.parse(bootstrapKey) as Record<FeatureToggleName, boolean>,
    [bootstrapKey],
  );

  return (
    <PersistedOverrideLayer
      key={bootstrapKey}
      bootstrap={bootstrap}
      storage={storage}
      devtools={devtools}
      isLoading={isLoading}
    >
      {children}
    </PersistedOverrideLayer>
  );
}

function PersistedOverrideLayer({
  bootstrap,
  children,
  devtools,
  isLoading,
  storage,
}: PersistedOverrideLayerProps) {
  const [client] = useState<ToggleCtrlClient>(() =>
    createClient({ defaults: FEATURE_TOGGLES, bootstrap, storage, devtools }),
  );

  useEffect(() => () => client.destroy(), [client]);

  const subscribe = useMemo(() => (listener: () => void) => client.subscribe(listener), [client]);
  const clientSnapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(client.getAll()) ?? "{}",
    () => JSON.stringify(bootstrap) ?? "{}",
  );
  const toggles = useMemo(() => {
    const values: Record<FeatureToggleName, boolean> = { ...bootstrap };
    for (const name of Object.keys(FEATURE_TOGGLES) as FeatureToggleName[]) {
      const detail = client.getDetails(name);
      if (detail.source === "override") values[name] = detail.value;
    }
    return values;
  }, [bootstrap, client, clientSnapshot]);

  const value = useMemo(
    () => ({
      isLoading,
      toggles,
      setOverride: (name: FeatureToggleName, enabled: boolean) =>
        client.overrides.set(name, enabled),
      clearOverride: (name: FeatureToggleName) => client.overrides.clear(name),
      clearOverrides: () => client.overrides.clearAll(),
    }),
    [isLoading, toggles, client],
  );

  return <FeatureToggleContext.Provider value={value}>{children}</FeatureToggleContext.Provider>;
}
