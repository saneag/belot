import { type IRouter, Router } from "express";

import { HttpStatus } from "../constants/http-status.js";
import { FeatureToggleService } from "../services/feature-toggle-service.js";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(await FeatureToggleService.getAllFeatureToggles());
});

router.get("/isEnabled", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const name = req.query.name;
  if (typeof name !== "string" || !name.trim()) {
    res.status(HttpStatus.BAD_REQUEST).json({ message: "Feature name is required" });
    return;
  }

  const feature = name.trim();
  res.json({ feature, enabled: await FeatureToggleService.isFeatureEnabled(feature) });
});

export default router;
