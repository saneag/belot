import { lazy } from "react";

import { Navigate } from "react-router-dom";

import { useFeatureToggles } from "@belot/hooks";

const SettingsPage = lazy(() => import("@/pages/settings"));

export function SettingsRoute() {
  const { isLoading, toggles } = useFeatureToggles();
  if (isLoading) return null;
  return toggles["settings-screen"] ? <SettingsPage /> : <Navigate to="/" replace />;
}
