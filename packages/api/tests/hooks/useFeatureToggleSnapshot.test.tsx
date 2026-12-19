import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFeatureToggleSnapshot } from "../../src/hooks/useFeatureToggleSnapshot";
import { apiFetch } from "../../src/services/client";

vi.mock("../../src/services/client", () => ({ apiFetch: vi.fn() }));

const fetchMock = vi.mocked(apiFetch);
const clients: QueryClient[] = [];

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, Wrapper };
}

beforeEach(() => {
  fetchMock.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
});

describe("useFeatureToggleSnapshot", () => {
  it("does not fetch without an API URL", () => {
    const { Wrapper } = createWrapper();
    renderHook(() => useFeatureToggleSnapshot(""), { wrapper: Wrapper });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("normalizes the URL, forwards cancellation, and filters malformed entries", async () => {
    const flags = [
      { name: "settings-screen", enabled: true },
      { name: "points-type", enabled: false },
    ];
    fetchMock.mockResolvedValue([
      ...flags,
      null,
      false,
      "flag",
      {},
      { name: 1, enabled: true },
      { name: "missing-value" },
      { name: "wrong-value", enabled: "true" },
    ]);
    const { Wrapper, client } = createWrapper();
    const { result } = renderHook(() => useFeatureToggleSnapshot("https://api.example/"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(flags);
    expect(fetchMock).toHaveBeenCalledWith("https://api.example/feature-toggles", {
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    const query = client
      .getQueryCache()
      .find({ queryKey: ["feature-toggles", "https://api.example/"] });
    expect(query?.options).toMatchObject({
      retry: false,
      networkMode: "always",
      refetchInterval: 30_000,
    });
  });

  it("treats a non-array response as an empty snapshot", async () => {
    fetchMock.mockResolvedValue({ flags: [] });
    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useFeatureToggleSnapshot("https://api.example"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });

  it("reports request failures without retrying", async () => {
    fetchMock.mockRejectedValue(new Error("unavailable"));
    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useFeatureToggleSnapshot("https://api.example"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("unavailable");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps snapshots separate when the API URL changes", async () => {
    fetchMock
      .mockResolvedValueOnce([{ name: "settings-screen", enabled: true }])
      .mockResolvedValueOnce([{ name: "settings-screen", enabled: false }]);
    const { Wrapper } = createWrapper();
    const { result, rerender } = renderHook(({ url }) => useFeatureToggleSnapshot(url), {
      wrapper: Wrapper,
      initialProps: { url: "https://first.example" },
    });
    await waitFor(() => expect(result.current.data?.[0]?.enabled).toBe(true));
    rerender({ url: "https://second.example" });
    await waitFor(() => expect(result.current.data?.[0]?.enabled).toBe(false));
    expect(fetchMock).toHaveBeenLastCalledWith("https://second.example/feature-toggles", {
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });
});
