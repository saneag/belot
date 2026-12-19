// @vitest-environment jsdom
/// <reference lib="dom" />
import { StrictMode, useEffect, useState } from "react";

import { FEATURE_TOGGLES } from "@belot/constants";

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type StorageAdapter, memoryStorage } from "@toggle-ctrl/js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FeatureToggleProvider } from "../src/featureToggles/FeatureToggleProvider";
import { useFeatureToggles } from "../src/featureToggles/useFeatureToggle";

const mocks = vi.hoisted(() => ({
  query: { isSuccess: true, isPending: false, data: [] as { name: string; enabled: boolean }[] },
  mounts: 0,
}));
vi.mock("@belot/api-client", () => ({ useFeatureToggleSnapshot: () => mocks.query }));

function Reader() {
  const context = useFeatureToggles();
  const { toggles, isLoading } = context;
  const [count, setCount] = useState(0);
  useEffect(() => {
    mocks.mounts += 1;
  }, []);
  return (
    <>
      <output data-testid="flags">{JSON.stringify(toggles)}</output>
      <output data-testid="loading">{String(isLoading)}</output>
      <button onClick={() => context.setOverride("settings-screen", true)}>enable</button>
      <button onClick={() => context.setOverride("settings-screen", false)}>disable</button>
      <button onClick={() => context.clearOverride("settings-screen")}>clear</button>
      <button onClick={() => context.clearOverrides()}>clear all</button>
      <button onClick={() => setCount(count + 1)}>count {count}</button>
    </>
  );
}

function flags() {
  return JSON.parse(screen.getByTestId("flags").textContent ?? "{}") as typeof FEATURE_TOGGLES;
}
async function ready() {
  await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
}

beforeEach(() => {
  localStorage.clear();
  mocks.mounts = 0;
  mocks.query = { isSuccess: true, isPending: false, data: [] };
});
afterEach(cleanup);

describe("FeatureToggleProvider", () => {
  it("uses known remote flags and defaults, and waits for the remote snapshot", async () => {
    mocks.query = { isSuccess: false, isPending: true, data: [] };
    const view = render(
      <FeatureToggleProvider apiBaseUrl="https://api.example">
        <Reader />
      </FeatureToggleProvider>,
    );
    expect(screen.getByTestId("loading").textContent).toBe("true");
    expect(flags()).toEqual(FEATURE_TOGGLES);
    mocks.query = {
      isSuccess: true,
      isPending: false,
      data: [
        { name: "settings-screen", enabled: true },
        { name: "unknown", enabled: true },
      ],
    };
    view.rerender(
      <FeatureToggleProvider apiBaseUrl="https://api.example">
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    expect(flags()).toEqual({ ...FEATURE_TOGGLES, "settings-screen": true });
  });

  it("keeps overrides above newer remote values without remounting children", async () => {
    const storage = memoryStorage();
    const view = render(
      <FeatureToggleProvider apiBaseUrl="api" storage={storage}>
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    fireEvent.click(screen.getByText("count 0"));
    fireEvent.click(screen.getByText("disable"));
    mocks.query.data = [{ name: "settings-screen", enabled: true }];
    view.rerender(
      <FeatureToggleProvider apiBaseUrl="api" storage={storage}>
        <Reader />
      </FeatureToggleProvider>,
    );
    expect(flags()["settings-screen"]).toBe(false);
    expect(screen.getByText("count 1")).toBeTruthy();
    expect(mocks.mounts).toBe(1);
    fireEvent.click(screen.getByText("clear"));
    expect(flags()["settings-screen"]).toBe(true);
    fireEvent.click(screen.getByText("disable"));
    fireEvent.click(screen.getByText("clear all"));
    expect(flags()["settings-screen"]).toBe(true);
  });

  it("persists browser overrides across unmounts and clears them permanently", async () => {
    const view = render(
      <FeatureToggleProvider apiBaseUrl="">
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    fireEvent.click(screen.getByText("enable"));
    expect(flags()["settings-screen"]).toBe(true);
    view.unmount();
    const next = render(
      <FeatureToggleProvider apiBaseUrl="">
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    expect(flags()["settings-screen"]).toBe(true);
    fireEvent.click(screen.getByText("clear all"));
    next.unmount();
    render(
      <FeatureToggleProvider apiBaseUrl="">
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    expect(flags()).toEqual(FEATURE_TOGGLES);
  });

  it("hydrates asynchronous mobile storage under Strict Mode", async () => {
    const backing = memoryStorage();
    const storage: StorageAdapter = {
      getItem: async (key) => backing.getItem(key),
      setItem: async (key, value) => {
        await backing.setItem(key, value);
      },
      removeItem: async (key) => {
        await backing.removeItem(key);
      },
    };
    const view = render(
      <StrictMode>
        <FeatureToggleProvider apiBaseUrl="" storage={storage}>
          <Reader />
        </FeatureToggleProvider>
      </StrictMode>,
    );
    await ready();
    fireEvent.click(screen.getByText("enable"));
    await act(async () => {});
    view.unmount();
    render(
      <StrictMode>
        <FeatureToggleProvider apiBaseUrl="" storage={storage}>
          <Reader />
        </FeatureToggleProvider>
      </StrictMode>,
    );
    await ready();
    expect(flags()["settings-screen"]).toBe(true);
    fireEvent.click(screen.getByText("disable"));
    expect(flags()["settings-screen"]).toBe(false);
    fireEvent.click(screen.getByText("clear"));
    expect(flags()["settings-screen"]).toBe(false);
  });

  it("uses defaults after a failed remote request", async () => {
    mocks.query = { isSuccess: false, isPending: false, data: [] };
    render(
      <FeatureToggleProvider apiBaseUrl="api">
        <Reader />
      </FeatureToggleProvider>,
    );
    await ready();
    expect(flags()).toEqual(FEATURE_TOGGLES);
  });
});
