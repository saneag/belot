import GameTablePage from "@/pages/game-table";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useLoadGameData: vi.fn<(options: { getFromStorage: (key: string) => unknown }) => void>(),
  useGameInitRetry: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));

vi.mock("@belot/hooks", () => ({
  useLoadGameData: (options: { getFromStorage: (key: string) => unknown }) => {
    mocks.useLoadGameData(options);
  },
  useGameInitRetry: mocks.useGameInitRetry,
}));

vi.mock("@/components/game-table", () => ({
  default: () => <div>Game table</div>,
}));

vi.mock("@/components/game-table/header", () => ({
  default: () => <div>Header</div>,
}));

vi.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));

describe("GameTablePage", () => {
  it("loads game data from storage and renders layout", () => {
    render(<GameTablePage />);

    expect(mocks.useLoadGameData).toHaveBeenCalledOnce();

    const options = mocks.useLoadGameData.mock.calls[0]?.[0];
    expect(typeof options?.getFromStorage).toBe("function");
    expect(options?.getFromStorage("dealer")).toBeNull();

    expect(screen.getByText("Header")).toBeTruthy();
    expect(screen.getByText("Game table")).toBeTruthy();
  });

  it("shows a toast when game initialisation fails", () => {
    render(<GameTablePage />);

    const options = mocks.useGameInitRetry.mock.calls.at(-1)?.[0] as {
      handleCatchError: () => void;
    };
    options.handleCatchError();

    expect(mocks.toastError).toHaveBeenCalled();
  });
});
