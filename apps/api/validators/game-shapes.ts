export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function toArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function validatePlayer(value: unknown, path: string): void {
  if (!isPlainObject(value)) {
    throw new Error(`${path} must be an object`);
  }
  if (typeof value.id !== "number") {
    throw new Error(`${path}.id must be a number`);
  }
  if (typeof value.name !== "string") {
    throw new Error(`${path}.name must be a string`);
  }
  if (value.teamId !== undefined && typeof value.teamId !== "number") {
    throw new Error(`${path}.teamId must be a number when provided`);
  }
}

export function validateTeam(value: unknown, path: string): void {
  if (!isPlainObject(value)) {
    throw new Error(`${path} must be an object`);
  }
  if (typeof value.id !== "number") {
    throw new Error(`${path}.id must be a number`);
  }
  if (typeof value.name !== "string") {
    throw new Error(`${path}.name must be a string`);
  }
  if (!Array.isArray(value.playersIds)) {
    throw new Error(`${path}.playersIds must be an array`);
  }
  if (!value.playersIds.every((id: unknown) => typeof id === "number")) {
    throw new Error(`${path}.playersIds must contain only numbers`);
  }
}

function validateBaseScore(value: unknown, path: string): void {
  if (!isPlainObject(value)) {
    throw new Error(`${path} must be an object`);
  }
  for (const key of ["id", "score", "boltCount", "totalScore"] as const) {
    if (typeof value[key] !== "number") {
      throw new Error(`${path}.${key} must be a number`);
    }
  }
}

function validatePlayerScore(value: unknown, path: string): void {
  validateBaseScore(value, path);
  const o = value as Record<string, unknown>;
  if (typeof o.playerId !== "number") {
    throw new Error(`${path}.playerId must be a number`);
  }
}

function validateTeamScore(value: unknown, path: string): void {
  validateBaseScore(value, path);
  const o = value as Record<string, unknown>;
  if (typeof o.teamId !== "number") {
    throw new Error(`${path}.teamId must be a number`);
  }
}

export function validateRoundScore(value: unknown, path: string): void {
  if (!isPlainObject(value)) {
    throw new Error(`${path} must be an object`);
  }
  if (typeof value.id !== "number") {
    throw new Error(`${path}.id must be a number`);
  }
  if (typeof value.totalRoundScore !== "number") {
    throw new Error(`${path}.totalRoundScore must be a number`);
  }
  if (!Array.isArray(value.playersScores)) {
    throw new Error(`${path}.playersScores must be an array`);
  }
  value.playersScores.forEach((row, i) => validatePlayerScore(row, `${path}.playersScores[${i}]`));
  if (!Array.isArray(value.teamsScores)) {
    throw new Error(`${path}.teamsScores must be an array`);
  }
  value.teamsScores.forEach((row, i) => validateTeamScore(row, `${path}.teamsScores[${i}]`));
  if (value.roundPlayer !== undefined && value.roundPlayer !== null) {
    validatePlayer(value.roundPlayer, `${path}.roundPlayer`);
  }
}

/** Express-validator custom check: every item of the field must be a valid round score. */
export const validateRoundScoresField = (field: string) => (rounds: unknown) => {
  toArray<unknown>(rounds).forEach((r, i) => validateRoundScore(r, `${field}[${i}]`));
  return true;
};

/** Express-validator custom check: the field must be a valid player. */
export const validatePlayerField = (field: string) => (value: unknown) => {
  validatePlayer(value, field);
  return true;
};
