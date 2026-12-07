import VersionPage from "@/pages/version";

import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/backButton", () => ({ BackButton: () => null }));

describe("VersionPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows backend and android info and a fallback when a source fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        new URL(url).hostname === "github.com"
          ? Promise.resolve({ ok: false, status: 403 })
          : Promise.resolve({
              ok: true,
              json: () => Promise.resolve({ commit: "abc1234", builtAt: "2026-01-02T03:04:05Z" }),
            }),
      ),
    );

    render(<VersionPage />);

    expect(await screen.findByText("abc1234")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Could not load")).toBeTruthy());
    expect(screen.queryByText(/2026-01-02T/)).toBeNull();
  });

  it("does not update state after unmounting", async () => {
    const resolvers: ((value: unknown) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((r) => resolvers.push(r))),
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const { unmount, container } = render(<VersionPage />);
    unmount();
    resolvers.forEach((resolve) => resolve({ ok: false, status: 500 }));
    await new Promise((r) => setTimeout(r, 0));

    expect(container.textContent).toBe("");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
