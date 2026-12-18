import express from "express";
import request from "supertest";
import { describe, it, vi } from "vitest";

import featureToggleRouter from "../../routes/feature-toggle-router";

vi.mock("../../services/feature-toggle-service", () => ({
  FeatureToggleService: {
    getAllFeatureToggles: () => Promise.resolve([{ name: "settings-screen", enabled: true }]),
    isFeatureEnabled: (name: string) => Promise.resolve(name === "settings-screen"),
  },
}));

const app = express();
app.use("/feature-toggles", featureToggleRouter);

describe("feature toggle routes", () => {
  it("returns a read-only, uncacheable flag snapshot", async () => {
    await request(app)
      .get("/feature-toggles")
      .expect("Cache-Control", "no-store")
      .expect(200, [{ name: "settings-screen", enabled: true }]);
    await request(app).post("/feature-toggles").expect(404);
    await request(app).post("/feature-toggles/toggle").expect(404);
  });

  it("reports unknown flags as disabled and rejects missing names", async () => {
    await request(app)
      .get("/feature-toggles/isEnabled")
      .query({ name: "missing" })
      .expect(200, { feature: "missing", enabled: false });
    await request(app).get("/feature-toggles/isEnabled").expect(400);
  });
});
