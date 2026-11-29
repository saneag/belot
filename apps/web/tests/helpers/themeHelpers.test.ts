import { StorageKeys, THEMES } from "@belot/constants";

import { THEME_MESSAGE_TYPE, readInitialTheme, readThemeFromMessage } from "@/helpers/themeHelpers";

import { beforeEach, describe, expect, it, vi } from "vitest";

describe("readInitialTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("returns saved dark theme from storage", () => {
    localStorage.setItem(StorageKeys.theme, THEMES.dark);

    expect(readInitialTheme()).toBe(THEMES.dark);
    expect(document.documentElement.classList.contains(THEMES.dark)).toBe(true);
  });

  it("returns saved light theme from storage", () => {
    localStorage.setItem(StorageKeys.theme, THEMES.light);

    expect(readInitialTheme()).toBe(THEMES.light);
    expect(document.documentElement.classList.contains(THEMES.light)).toBe(true);
  });

  it("uses system preference when no theme is saved", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));

    expect(readInitialTheme()).toBe(THEMES.dark);
  });

  it("defaults to light when system prefers light", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));

    expect(readInitialTheme()).toBe(THEMES.light);
  });
});

describe("embedded theme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
  });

  it("prefers the theme query parameter over storage", () => {
    localStorage.setItem(StorageKeys.theme, THEMES.light);
    window.history.pushState({}, "", "/?theme=dark");

    expect(readInitialTheme()).toBe(THEMES.dark);
    expect(document.documentElement.className).toBe(THEMES.dark);
    window.history.pushState({}, "", "/");
  });

  it("only reads theme messages sent by the parent window", () => {
    const data = { type: THEME_MESSAGE_TYPE, theme: THEMES.dark };
    const fromParent = new MessageEvent("message", { data, source: window.parent });

    expect(readThemeFromMessage(new MessageEvent("message", { data, source: window }))).toBeNull();
    expect(readThemeFromMessage(fromParent)).toBeNull(); // not embedded: parent === window
  });
});
