import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";

import { HttpStatus } from "../constants/http-status.js";
import { ApiError } from "../errors/api-error.js";
import { sendApiError } from "./error-handler.js";

function tokensMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Write endpoints stay disabled until ADMIN_TOKEN is set.
export const requireAdminToken: RequestHandler = (req, res, next) => {
  const expected = process.env.ADMIN_TOKEN;

  if (!expected) {
    sendApiError(new ApiError(HttpStatus.FORBIDDEN, "Admin access is disabled"), res);
    return;
  }

  const provided = req.header("Authorization")?.replace(/^Bearer /, "") ?? "";

  if (!tokensMatch(provided, expected)) {
    sendApiError(new ApiError(HttpStatus.UNAUTHORIZED, "Invalid admin token"), res);
    return;
  }

  next();
};
