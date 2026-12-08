import type { GameMode } from "@belot/types";

import { NextFunction, Request, Response } from "express";
import { body, param, query, validationResult } from "express-validator";

import { HttpStatus } from "../constants/http-status.js";
import {
  isPlainObject,
  toArray,
  validatePlayer,
  validatePlayerField,
  validateRoundScoresField,
  validateTeam,
} from "./game-shapes.js";

/** Type-only link to `GameMode`: the compiler fails here if the shared enum values change. */
const GAME_MODES = ["classic", "teams"] as const satisfies readonly `${GameMode}`[];

function sendValidationErrors(req: Request, res: Response, next: NextFunction): Response | void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(HttpStatus.BAD_REQUEST).json({ errors: errors.array() });
  }
  next();
}

export const GameValidators = {
  initGame: [
    body("players")
      .isArray({ min: 2, max: 4 })
      .withMessage("players must be an array of 2 to 4 players"),
    body("players").custom((players: unknown) => {
      const playerList = toArray<Record<string, unknown>>(players);
      playerList.forEach((p, i) => validatePlayer(p, `players[${i}]`));
      if (playerList.length === 4) {
        const allHaveTeam = playerList.every((player) => typeof player.teamId === "number");
        if (!allHaveTeam) {
          throw new Error("Each player must have teamId when there are 4 players");
        }
      }
      return true;
    }),
    body("mode")
      .isString()
      .isIn(GAME_MODES)
      .withMessage("mode must be either 'classic' or 'teams'"),
    body("dealer").optional({ values: "null" }).custom(validatePlayerField("dealer")),
    body("teams")
      .isArray()
      .withMessage("teams must be an array")
      .custom((teams: unknown) => {
        toArray<unknown>(teams).forEach((t, i) => validateTeam(t, `teams[${i}]`));
        return true;
      }),
    body("roundsScores")
      .optional()
      .isArray()
      .withMessage("roundsScores must be an array")
      .custom(validateRoundScoresField("roundsScores")),
    body("undoneRoundsScores")
      .optional()
      .isArray()
      .custom(validateRoundScoresField("undoneRoundsScores")),
    body("isFinished").optional().isBoolean(),
    sendValidationErrors,
  ],

  updateGame: [
    param("id").isMongoId().withMessage("id must be a valid 24-character hexadecimal game ID"),
    body().custom((bodyValue: unknown) => {
      if (!isPlainObject(bodyValue)) {
        throw new Error("Request body must be an object");
      }

      const allowed = ["dealer", "roundsScores", "undoneRoundsScores", "isFinished"] as const;
      const keys = Object.keys(bodyValue);
      const unknown = keys.filter((k) => !allowed.includes(k as (typeof allowed)[number]));
      if (unknown.length > 0) {
        throw new Error(`Unknown fields: ${unknown.join(", ")}`);
      }
      if (keys.length === 0) {
        throw new Error("At least one field is required");
      }
      return true;
    }),
    body("dealer").optional({ values: "null" }).custom(validatePlayerField("dealer")),
    body("roundsScores").optional().isArray().custom(validateRoundScoresField("roundsScores")),
    body("undoneRoundsScores")
      .optional()
      .isArray()
      .custom(validateRoundScoresField("undoneRoundsScores")),
    body("isFinished").optional().isBoolean(),
    sendValidationErrors,
  ],

  listGames: [
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    sendValidationErrors,
  ],

  gameIdParam: [
    param("id").isMongoId().withMessage("id must be a valid 24-character hexadecimal game ID"),
    sendValidationErrors,
  ],
};
