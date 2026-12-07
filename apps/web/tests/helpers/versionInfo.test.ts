import {
  fetchAndroidBuildInfo,
  fetchApiBuildInfo,
  formatLocalDateTime,
  getWebBuildInfo,
  shortSha,
} from "@/helpers/versionInfo";

import { afterEach, describe, expect, it, vi } from "vitest";

describe("versionInfo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("formats UTC ISO values in the local timezone without ISO artifacts", () => {
    const text = formatLocalDateTime("2026-01-02T03:04:05Z");
    expect(text).not.toMatch(/Z|T03/);
    expect(text).toBe(
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
        new Date("2026-01-02T03:04:05Z"),
      ),
    );
  });

  it("handles missing or invalid dates", () => {
    expect(formatLocalDateTime(null)).toBe("Unknown");
    expect(formatLocalDateTime("nope")).toBe("Unknown");
  });

  it("shortens commit hashes", () => {
    expect(shortSha("0123456789abcdef")).toBe("0123456");
    expect(shortSha(undefined)).toBe("unknown");
  });

  it("maps the latest successful Android run", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            workflow_runs: [{ head_sha: "abcdef1234", updated_at: "2026-02-03T04:05:06Z" }],
          }),
      }),
    );
    await expect(fetchAndroidBuildInfo()).resolves.toEqual({
      commit: "abcdef1234",
      builtAt: "2026-02-03T04:05:06Z",
    });
  });

  it("rejects on non-ok responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 403 }));
    await expect(fetchApiBuildInfo()).rejects.toThrow();
  });

  it("reads web build info with fallbacks", () => {
    vi.stubEnv("VITE_APP_COMMIT", "");
    vi.stubEnv("VITE_APP_BUILT_AT", "");
    expect(getWebBuildInfo()).toEqual({ commit: "unknown", builtAt: null });

    vi.stubEnv("VITE_APP_COMMIT", "abc");
    vi.stubEnv("VITE_APP_BUILT_AT", "2026-01-01T00:00:00Z");
    expect(getWebBuildInfo()).toEqual({ commit: "abc", builtAt: "2026-01-01T00:00:00Z" });
    vi.unstubAllEnvs();
  });

  it("falls back for missing API fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) }),
    );
    await expect(fetchApiBuildInfo()).resolves.toEqual({ commit: "unknown", builtAt: null });
  });

  it("handles Android runs without a sha and with no runs", async () => {
    const respond = (body: unknown) =>
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) }),
      );

    respond({ workflow_runs: [{ updated_at: "2026-02-03T04:05:06Z" }] });
    await expect(fetchAndroidBuildInfo()).resolves.toEqual({
      commit: "unknown",
      builtAt: "2026-02-03T04:05:06Z",
    });

    respond({});
    await expect(fetchAndroidBuildInfo()).rejects.toThrow("No successful Android build found");
  });
});
