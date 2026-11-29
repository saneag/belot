import { useEffect } from "react";

import { useThemeContext } from "@belot/hooks";

import { applyTheme, readThemeFromMessage } from "@/helpers/themeHelpers";

// Lets a host page that embeds the app in an iframe switch its theme live.
export const ThemeMessageListener = () => {
  const { setTheme } = useThemeContext();

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const theme = readThemeFromMessage(event);
      if (!theme) return;
      applyTheme(theme);
      setTheme(theme);
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [setTheme]);

  return null;
};
