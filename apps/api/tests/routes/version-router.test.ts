import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";

import versionRouter from "../../routes/version-router";

const app = express();
app.use("/version", versionRouter);

describe("version router", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns build info from the environment", async () => {
    vi.stubEnv("GIT_COMMIT", "abc1234");
    vi.stubEnv("BUILT_AT", "2026-01-02T03:04:05Z");
    vi.stubEnv("NODE_ENV", "production");

    const response = await request(app).get("/version");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      commit: "abc1234",
      builtAt: "2026-01-02T03:04:05Z",
      environment: "production",
    });
  });

  it("falls back when build info is missing", async () => {
    vi.stubEnv("GIT_COMMIT", "");
    vi.stubEnv("BUILT_AT", "");
    vi.stubEnv("NODE_ENV", "");

    const response = await request(app).get("/version");

    expect(response.body).toMatchObject({
      commit: "unknown",
      builtAt: null,
      environment: "development",
    });
  });
});
