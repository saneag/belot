import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.resetModules();
});

describe("Toggle Ctrl flags", () => {
  it("uses the configured server key, coalesces refreshes, and closes on failure", async () => {
    vi.stubEnv("TOGGLE_CTRL_API_URL", "http://toggle-ctrl.test/api");
    vi.stubEnv("TOGGLE_CTRL_SERVER_KEY", "tc_server_test");
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ flags: { "settings-screen": true, malformed: "true" } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);

    const { FeatureToggleService } = await import("../../services/feature-toggle-service");
    await expect(
      Promise.all([
        FeatureToggleService.isFeatureEnabled("settings-screen"),
        FeatureToggleService.getAllFeatureToggles(),
      ]),
    ).resolves.toEqual([true, [{ name: "settings-screen", enabled: true }]]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      "http://toggle-ctrl.test/api/sdk/v1/flags",
      expect.objectContaining({
        headers: { Authorization: "Bearer tc_server_test", "Content-Type": "application/json" },
        redirect: "error",
      }),
    );
    await expect(FeatureToggleService.isFeatureEnabled("malformed")).resolves.toBe(false);

    vi.setSystemTime(Date.now() + 90_001);
    await expect(FeatureToggleService.isFeatureEnabled("settings-screen")).resolves.toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("keeps flags off without a server key", async () => {
    vi.stubEnv("TOGGLE_CTRL_API_URL", "http://toggle-ctrl.test/api");
    vi.stubEnv("TOGGLE_CTRL_SERVER_KEY", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    const { FeatureToggleService } = await import("../../services/feature-toggle-service");
    await expect(FeatureToggleService.isFeatureEnabled("settings-screen")).resolves.toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
