import { lazy } from "react";

import { Navigate, createBrowserRouter } from "react-router-dom";

import App from "@/App";

import { SettingsRoute } from "./settings-route";

const GameTablePage = lazy(() => import("@/pages/game-table"));
const PlayersSelectionPage = lazy(() => import("@/pages/players-selection"));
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
        element: <SettingsRoute />,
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
