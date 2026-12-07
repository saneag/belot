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

  it("accepts valid messages from an embedding parent and rejects invalid ones", () => {
    const parent = {} as Window;
    const original = Object.getOwnPropertyDescriptor(window, "parent");
    Object.defineProperty(window, "parent", { value: parent, configurable: true });
    const message = (data: unknown) => new MessageEvent("message", { data, source: parent });

    try {
      expect(readThemeFromMessage(message({ type: THEME_MESSAGE_TYPE, theme: "dark" }))).toBe(
        THEMES.dark,
      );
      expect(readThemeFromMessage(message({ type: "other", theme: "dark" }))).toBeNull();
      expect(readThemeFromMessage(message({ type: THEME_MESSAGE_TYPE, theme: "blue" }))).toBeNull();
      expect(readThemeFromMessage(message(null))).toBeNull();
    } finally {
      if (original) Object.defineProperty(window, "parent", original);
    }
  });

  it("ignores an invalid theme query parameter and falls back to storage", () => {
    localStorage.setItem(StorageKeys.theme, THEMES.dark);
    window.history.pushState({}, "", "/?theme=blue");

    expect(readInitialTheme()).toBe(THEMES.dark);
    window.history.pushState({}, "", "/");
  });

  it("uses light when a light theme is saved even if the system prefers dark", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    localStorage.setItem(StorageKeys.theme, THEMES.light);

    expect(readInitialTheme()).toBe(THEMES.light);
  });
});
