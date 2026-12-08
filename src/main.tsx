import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Admin from "./Admin";
import Home from "./Home";
import Leaderboard from "./Leaderboard";
import Quiz from "./Quiz";
import Rewards from "./Rewards";
import "./styles/index.css";

import { createBrowserRouter, RouterProvider } from "react-router";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Home /> }, // home: name, points, streak, CTA
      { path: "quiz", element: <Quiz /> }, // the daily quiz
      { path: "leaderboard", element: <Leaderboard /> }, // rankings + top-3 podium
      { path: "rewards", element: <Rewards /> }, // rewards shop (simulation)
      { path: "admin", element: <Admin /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
