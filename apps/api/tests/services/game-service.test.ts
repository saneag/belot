import { beforeEach, describe, expect, it, vi } from "vitest";

import { GameService } from "../../services/game-service";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../../config/postgres.js", () => ({ pool: { query } }));
describe("PostgreSQL games", () => {
  beforeEach(() => query.mockReset());
  it("rejects invalid IDs without querying", async () => {
    expect(await GameService.getGameById("bad")).toBeNull();
    expect(await GameService.updateGameById("bad", {})).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
  it("returns null for a missing game", async () => {
    query.mockResolvedValue({ rows: [] });
    expect(await GameService.getGameById("507f1f77bcf86cd799439011")).toBeNull();
  });
  it("binds update values and ignores fields outside the patch contract", async () => {
    query.mockResolvedValue({ rows: [] });
    await GameService.updateGameById("507f1f77bcf86cd799439011", {
      isFinished: true,
      players: ["injected"],
    } as never);
    expect(query.mock.calls[0]![1]).toEqual(["507f1f77bcf86cd799439011", { isFinished: true }]);
  });
  it("maps dates and pagination without exposing storage columns", async () => {
    const date = new Date("2026-01-01");
    query.mockResolvedValueOnce({ rows: [{ total: "3" }] }).mockResolvedValueOnce({
      rows: [{ id: "a", data: { mode: "classic" }, created_at: date, updated_at: date }],
    });
    const result = await GameService.listGames(2, 1);
    expect(result.total).toBe(3);
    expect(result.games[0]).toEqual({
      id: "a",
      mode: "classic",
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    });
    expect(query.mock.calls[1]![1]).toEqual([1, 1]);
  });
  it("creates a game with defaults", async () => {
    const date = new Date("2026-01-01");
    query.mockResolvedValue({ rows: [{ id: "x", data: {}, created_at: date, updated_at: date }] });
    const game = await GameService.initGame({ players: [], mode: "classic", teams: [] } as never);
    const [sql, params] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("INSERT INTO games");
    expect(params[0]).toMatch(/^[a-f\d]{24}$/);
    expect(params[1]).toMatchObject({ dealer: null, roundsScores: [], isFinished: false });
    expect(game.id).toBe("x");
  });
  it("falls back to the stored game for an empty patch", async () => {
    query.mockResolvedValue({ rows: [] });
    expect(await GameService.updateGameById("507f1f77bcf86cd799439011", {})).toBeNull();
    expect(query.mock.calls[0]![0]).toContain("SELECT");
  });
  it("returns the mapped game when found or updated", async () => {
    const date = new Date("2026-01-01");
    query.mockResolvedValue({
      rows: [{ id: "x", data: { mode: "classic" }, created_at: date, updated_at: date }],
    });
    const id = "507F1F77BCF86CD799439011";
    expect(await GameService.getGameById(id)).toMatchObject({ mode: "classic" });
    expect(query.mock.calls[0]![1]).toEqual([id.toLowerCase()]);
    expect((await GameService.updateGameById(id, { isFinished: true }))?.id).toBe("x");
  });
});
