import { StorageKeys, THEMES } from "@belot/constants";

import { getFromStorage } from "@/helpers/storageHelpers";

export const THEME_MESSAGE_TYPE = "belot:theme";

const isTheme = (value: unknown): value is THEMES =>
  value === THEMES.dark || value === THEMES.light;

export const applyTheme = (theme: THEMES) => {
  const { classList } = document.documentElement;
  classList.remove(THEMES.dark, THEMES.light);
  classList.add(theme);
};

export const readInitialTheme = (): THEMES => {
  const embeddedTheme = new URLSearchParams(window.location.search).get("theme");
  const savedTheme = getFromStorage(StorageKeys.theme) as THEMES | null;
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = isTheme(embeddedTheme)
    ? embeddedTheme === THEMES.dark
    : savedTheme === THEMES.dark || (!savedTheme && systemPrefersDark);
  const initial = dark ? THEMES.dark : THEMES.light;
  applyTheme(initial);
  return initial;
};

export const readThemeFromMessage = (event: MessageEvent): THEMES | null => {
  if (event.source !== window.parent || window.parent === window) return null;
  const { type, theme } = (event.data ?? {}) as { type?: unknown; theme?: unknown };
  return type === THEME_MESSAGE_TYPE && isTheme(theme) ? theme : null;
};
