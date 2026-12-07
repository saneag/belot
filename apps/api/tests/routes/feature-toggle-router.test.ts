import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotFoundError } from "../../errors/api-error";
import featureToggleRouter from "../../routes/feature-toggle-router";

const mocks = vi.hoisted(() => ({
  getAllFeatureToggles: vi.fn(),
  isFeatureEnabled: vi.fn(),
  createFeatureToggle: vi.fn(),
  getFeatureToggleByName: vi.fn(),
  toggleFeature: vi.fn(),
}));

vi.mock("../../services/feature-toggle-service", () => ({
  FeatureToggleService: {
    getAllFeatureToggles: mocks.getAllFeatureToggles,
    isFeatureEnabled: mocks.isFeatureEnabled,
    createFeatureToggle: mocks.createFeatureToggle,
    getFeatureToggleByName: mocks.getFeatureToggleByName,
    toggleFeature: mocks.toggleFeature,
  },
}));

const app = express();
app.use(express.json());
app.use((req, _res, next) => {
  if (req.header("x-skip-auth") !== "1") {
    req.headers.authorization = "Bearer test-admin-token";
  }
  next();
});
app.use("/feature-toggles", featureToggleRouter);

describe("feature toggle router", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_TOKEN = "test-admin-token";
    mocks.getAllFeatureToggles.mockResolvedValue([]);
    mocks.getFeatureToggleByName.mockResolvedValue(null);
    mocks.createFeatureToggle.mockResolvedValue(undefined);
    mocks.toggleFeature.mockResolvedValue(undefined);
  });

  it("rejects writes with a missing or wrong admin token", async () => {
    const missing = await request(app)
      .post("/feature-toggles")
      .set("x-skip-auth", "1")
      .send({ name: "a" });
    const wrong = await request(app)
      .post("/feature-toggles/toggle")
      .set("x-skip-auth", "1")
      .set("Authorization", "Bearer nope")
      .send({ name: "a", enabled: true });

    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(mocks.createFeatureToggle).not.toHaveBeenCalled();
    expect(mocks.toggleFeature).not.toHaveBeenCalled();
  });

  it("disables writes when ADMIN_TOKEN is not configured", async () => {
    delete process.env.ADMIN_TOKEN;

    const response = await request(app).post("/feature-toggles").send({ name: "a" });

    expect(response.status).toBe(403);
    expect(mocks.createFeatureToggle).not.toHaveBeenCalled();
  });

  it("returns all feature toggles", async () => {
    mocks.getAllFeatureToggles.mockResolvedValue([{ name: "score-preview", enabled: true }]);

    const response = await request(app).get("/feature-toggles");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ name: "score-preview", enabled: true }]);
  });

  it("returns whether a feature is enabled", async () => {
    mocks.isFeatureEnabled.mockResolvedValue(true);

    const response = await request(app)
      .get("/feature-toggles/isEnabled")
      .query({ name: "score-preview" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ feature: "score-preview", enabled: true });
    expect(mocks.isFeatureEnabled).toHaveBeenCalledWith("score-preview");
  });

  it("returns the not found status and message from isFeatureEnabled", async () => {
    const featureName = "missing-feature";
    mocks.isFeatureEnabled.mockRejectedValue(
      new NotFoundError(`Feature toggle '${featureName}' not found`),
    );

    const response = await request(app)
      .get("/feature-toggles/isEnabled")
      .query({ name: featureName });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: `Feature toggle '${featureName}' not found` });
  });

  it("returns 400 with a message when the feature name is missing", async () => {
    const response = await request(app).get("/feature-toggles/isEnabled");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature name is required" });
  });

  it("returns 400 when the feature name query is blank", async () => {
    const response = await request(app).get("/feature-toggles/isEnabled").query({ name: " " });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature name is required" });
  });

  it("returns a success message when a feature is created", async () => {
    const response = await request(app).post("/feature-toggles").send({ name: " new-feature " });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ message: "Feature 'new-feature' has been created" });
    expect(mocks.getFeatureToggleByName).toHaveBeenCalledWith("new-feature");
    expect(mocks.createFeatureToggle).toHaveBeenCalledWith("new-feature");
  });

  it("returns 400 when creating a feature without a name", async () => {
    const response = await request(app).post("/feature-toggles").send({ enabled: true });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature name is required" });
    expect(mocks.createFeatureToggle).not.toHaveBeenCalled();
  });

  it("returns 400 when creating a feature with a blank name", async () => {
    const response = await request(app).post("/feature-toggles").send({ name: " " });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature name must be a non-empty string" });
    expect(mocks.createFeatureToggle).not.toHaveBeenCalled();
  });

  it("returns 400 when creating a duplicate feature", async () => {
    mocks.getFeatureToggleByName.mockResolvedValue({ name: "existing-feature", enabled: false });

    const response = await request(app).post("/feature-toggles").send({ name: "existing-feature" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature toggle 'existing-feature' already exists" });
    expect(mocks.createFeatureToggle).not.toHaveBeenCalled();
  });

  it("returns 400 when creating a feature with an array body", async () => {
    const response = await request(app).post("/feature-toggles").send([]);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Request body must be a valid JSON object" });
  });

  it("toggles an existing feature", async () => {
    mocks.getFeatureToggleByName.mockResolvedValue({ name: "score-preview", enabled: false });

    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "score-preview", enabled: true });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Feature 'score-preview' has been enabled" });
    expect(mocks.toggleFeature).toHaveBeenCalledWith("score-preview", true);
  });

  it("does not update a feature that is already in the requested state", async () => {
    mocks.getFeatureToggleByName.mockResolvedValue({ name: "score-preview", enabled: true });

    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "score-preview", enabled: true });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Feature 'score-preview' is already enabled" });
    expect(mocks.toggleFeature).not.toHaveBeenCalled();
  });

  it("does not update a feature that is already disabled", async () => {
    mocks.getFeatureToggleByName.mockResolvedValue({ name: "score-preview", enabled: false });

    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "score-preview", enabled: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Feature 'score-preview' is already disabled" });
    expect(mocks.toggleFeature).not.toHaveBeenCalled();
  });

  it("disables an existing feature", async () => {
    mocks.getFeatureToggleByName.mockResolvedValue({ name: "score-preview", enabled: true });

    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "score-preview", enabled: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Feature 'score-preview' has been disabled" });
    expect(mocks.toggleFeature).toHaveBeenCalledWith("score-preview", false);
  });

  it("returns 400 when toggling a missing feature", async () => {
    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "missing-feature", enabled: true });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature toggle 'missing-feature' does not exist" });
    expect(mocks.toggleFeature).not.toHaveBeenCalled();
  });

  it("returns 400 when toggle enabled is not a boolean", async () => {
    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: "score-preview", enabled: "true" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Enabled must be a boolean value" });
  });

  it("returns 400 when toggling with an array body", async () => {
    const response = await request(app).post("/feature-toggles/toggle").send([]);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Request body must be a valid JSON object" });
  });

  it("returns 400 when toggling with a blank name", async () => {
    const response = await request(app)
      .post("/feature-toggles/toggle")
      .send({ name: " ", enabled: true });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Feature name must be a non-empty string" });
    expect(mocks.toggleFeature).not.toHaveBeenCalled();
  });

  it("continues to return 500 for unexpected service errors", async () => {
    mocks.getAllFeatureToggles.mockRejectedValue(new Error("db down"));

    const response = await request(app).get("/feature-toggles");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: "Internal server error" });
  });

  it("returns 400 when the request has no parsed body", async () => {
    const bare = express();
    bare.use((req, _res, next) => {
      req.headers.authorization = "Bearer test-admin-token";
      next();
    });
    bare.use("/feature-toggles", featureToggleRouter);

    const response = await request(bare).post("/feature-toggles").send({ name: "x" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Request body must be a valid JSON object" });
  });

  it("returns 400 when the body is a JSON array", async () => {
    const response = await request(app).post("/feature-toggles").send([1]);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Request body must be a valid JSON object" });
  });

  it("returns 400 when the body is a non-object value", async () => {
    const bare = express();
    bare.use((req, _res, next) => {
      req.headers.authorization = "Bearer test-admin-token";
      req.body = "text";
      next();
    });
    bare.use("/feature-toggles", featureToggleRouter);

    const response = await request(bare).post("/feature-toggles");

    expect(response.status).toBe(400);
  });
});
