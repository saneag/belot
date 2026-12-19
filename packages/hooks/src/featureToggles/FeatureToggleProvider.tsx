import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

export function FeatureToggleProvider({
  apiBaseUrl,
  children,
  storage,
  devtools = false,
}: FeatureToggleProviderProps) {
  const query = useFeatureToggleSnapshot(apiBaseUrl);
  const bootstrapKey = JSON.stringify({
    ...FEATURE_TOGGLES,
    ...Object.fromEntries(
      (query.isSuccess ? query.data : [])
        .filter(({ name }) => Object.hasOwn(FEATURE_TOGGLES, name))
        .map(({ name, enabled }) => [name, enabled]),
    ),
  });
  const bootstrap = useMemo(
    () => JSON.parse(bootstrapKey) as Record<FeatureToggleName, boolean>,
    [bootstrapKey],
  );
  const [client, setClient] = useState<ToggleCtrlClient>();
  const currentClient = useRef<ToggleCtrlClient | undefined>(undefined);
  useEffect(() => {
    const instance = createClient({ defaults: FEATURE_TOGGLES, bootstrap, storage, devtools });
    let active = true;
    let published = false;
    void instance.ready().then(() => {
      if (active) {
        // Carry edits made while the replacement client was hydrating into the new snapshot.
        const previous = currentClient.current;
        if (previous) {
          instance.overrides.clearAll();
          for (const name of Object.keys(previous.getAll())) {
            const detail = previous.getDetails(name);
            if (detail.source === "override") instance.overrides.set(name, detail.value);
          }
        }
        currentClient.current = instance;
        published = true;
        setClient(instance);
      }
    });
    return () => {
      active = false;
      if (!published) instance.destroy();
    };
  }, [bootstrap, storage, devtools]);
  useEffect(() => () => client?.destroy(), [client]);

  const subscribe = useMemo(
    () => (listener: () => void) => client?.subscribe(listener) ?? (() => undefined),
    [client],
  );
  const overrides = useSyncExternalStore(
    subscribe,
    () =>
      JSON.stringify(
        Object.fromEntries(
          (Object.keys(FEATURE_TOGGLES) as FeatureToggleName[]).flatMap((name) => {
            const detail = client?.getDetails(name);
            return detail?.source === "override" ? [[name, detail.value]] : [];
          }),
        ),
      ),
    () => "{}",
  );
  const toggles = useMemo(
    () => ({
      ...bootstrap,
      ...(JSON.parse(overrides) as Partial<Record<FeatureToggleName, boolean>>),
    }),
    [bootstrap, overrides],
  );
  const isLoading = !client || (Boolean(apiBaseUrl) && query.isPending);
  const value = useMemo(
    () => ({
      isLoading,
      toggles,
      setOverride: (name: FeatureToggleName, enabled: boolean) =>
        client?.overrides.set(name, enabled),
      clearOverride: (name: FeatureToggleName) => client?.overrides.clear(name),
      clearOverrides: () => client?.overrides.clearAll(),
    }),
    [isLoading, toggles, client],
  );
  return <FeatureToggleContext.Provider value={value}>{children}</FeatureToggleContext.Provider>;
}
