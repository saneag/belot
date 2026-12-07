import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@belot/hooks", () => ({
  useLoadGameData: vi.fn(),
  useGameInitRetry: vi.fn(),
}));

vi.mock("@/components/game-table", () => ({
  default: () => <div>GameTable</div>,
}));

vi.mock("@/components/game-table/header", () => ({
  default: () => <div>Header</div>,
}));

describe("GameTableScreen", () => {
  it("renders header and game table", async () => {
    const { default: GameTableScreen } = await import("@/app/game-table");
    render(<GameTableScreen />);

    expect(screen.getByText("Header")).toBeTruthy();
    expect(screen.getByText("GameTable")).toBeTruthy();
  });

  it("shows an Android toast when game initialisation fails", async () => {
    const { useGameInitRetry } = await import("@belot/hooks");
    const { ToastAndroid } = await import("react-native");
    const { default: GameTableScreen } = await import("@/app/game-table");
    render(<GameTableScreen />);

    const options = vi.mocked(useGameInitRetry).mock.calls.at(-1)![0];
    options.handleCatchError(new Error("offline"));

    expect(ToastAndroid.showWithGravity).toHaveBeenCalled();
  });
});
