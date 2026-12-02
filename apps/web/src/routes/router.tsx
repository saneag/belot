import { lazy } from "react";

import { Navigate, createBrowserRouter } from "react-router-dom";

import App from "@/App";

const GameTablePage = lazy(() => import("@/pages/game-table"));
const DevToolsPage = lazy(() => import("@/pages/dev-tools"));
const PlayersSelectionPage = lazy(() => import("@/pages/players-selection"));
const SettingsPage = lazy(() => import("@/pages/settings"));
const VersionPage = lazy(() => import("@/pages/version"));
const StartingPage = lazy(() => import("@/pages/starting-page"));

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <StartingPage />,
      },
      {
        path: "/players-selection",
        element: <PlayersSelectionPage />,
      },
      {
        path: "/game-table",
        element: <GameTablePage />,
      },
      {
        path: "/settings",
        element: <SettingsPage />,
      },
      {
        path: "/dev-tools",
        element: <DevToolsPage />,
      },
      {
        path: "/version",
        element: <VersionPage />,
      },
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
