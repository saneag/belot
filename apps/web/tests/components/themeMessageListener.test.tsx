import { ThemeMessageListener } from "@/components/themeMessageListener";

import { fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setTheme: vi.fn(),
  applyTheme: vi.fn(),
  readThemeFromMessage: vi.fn(),
}));

vi.mock("@belot/hooks", () => ({ useThemeContext: () => ({ setTheme: mocks.setTheme }) }));
vi.mock("@/helpers/themeHelpers", () => ({
  applyTheme: mocks.applyTheme,
  readThemeFromMessage: mocks.readThemeFromMessage,
}));

describe("ThemeMessageListener", () => {
  beforeEach(() => vi.clearAllMocks());

  it("applies themes from valid messages and ignores others", () => {
    const { unmount } = render(<ThemeMessageListener />);

    mocks.readThemeFromMessage.mockReturnValueOnce(null);
    fireEvent(window, new MessageEvent("message"));
    expect(mocks.setTheme).not.toHaveBeenCalled();

    mocks.readThemeFromMessage.mockReturnValueOnce("dark");
    fireEvent(window, new MessageEvent("message"));
    expect(mocks.applyTheme).toHaveBeenCalledWith("dark");
    expect(mocks.setTheme).toHaveBeenCalledWith("dark");

    unmount();
    fireEvent(window, new MessageEvent("message"));
    expect(mocks.setTheme).toHaveBeenCalledOnce();
  });
});
