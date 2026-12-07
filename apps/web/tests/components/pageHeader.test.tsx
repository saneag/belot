import { PageHeader } from "@/components/pageHeader";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("PageHeader", () => {
  it("renders the title", () => {
    render(<PageHeader title="Settings" />);

    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
  });

  it("sets the document title and restores it on unmount", () => {
    const { unmount } = render(<PageHeader title="Settings" />);

    expect(document.title).toBe("Settings | Belot score");
    unmount();
    expect(document.title).toBe("Belot score");
  });
});
