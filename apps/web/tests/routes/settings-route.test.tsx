import { Suspense } from "react";

import { MemoryRouter, Route, Routes } from "react-router-dom";

import { SettingsRoute } from "@/routes/settings-route";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const flag = vi.hoisted(() => ({ enabled: false, loading: false }));

vi.mock("@belot/hooks", () => ({
  useFeatureToggles: () => ({
    isLoading: flag.loading,
    toggles: { "settings-screen": flag.enabled },
  }),
}));
vi.mock("@/pages/settings", () => ({ default: () => <div>Settings content</div> }));

function renderSettingsUrl() {
  return render(
    <MemoryRouter initialEntries={["/settings"]}>
      <Suspense>
        <Routes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/settings" element={<SettingsRoute />} />
        </Routes>
      </Suspense>
    </MemoryRouter>,
  );
}

describe("Settings route", () => {
  it("blocks direct access while the flag is loading", () => {
    flag.loading = true;
    renderSettingsUrl();
    expect(screen.queryByText("Settings content")).toBeNull();
    expect(screen.queryByText("Home")).toBeNull();
  });

  it("redirects direct access when the flag is disabled", () => {
    flag.loading = false;
    flag.enabled = false;
    renderSettingsUrl();
    expect(screen.getByText("Home")).toBeTruthy();
    expect(screen.queryByText("Settings content")).toBeNull();
  });

  it("allows direct access when the flag is enabled", async () => {
    flag.loading = false;
    flag.enabled = true;
    renderSettingsUrl();
    expect(await screen.findByText("Settings content")).toBeTruthy();
  });
});
