import { Router } from "express";

import { HttpStatus } from "../constants/http-status.js";

const router = Router();

router.get("/", (_req, res) => {
  res.status(HttpStatus.OK).json({
    commit: process.env.GIT_COMMIT || "unknown",
    builtAt: process.env.BUILT_AT || null,
    environment: process.env.NODE_ENV || "development",
  });
});

export default router;
