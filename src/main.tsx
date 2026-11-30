import "@primer/css/dist/primitives.css";
import "@primer/css/dist/color-modes.css";
import "@primer/css/dist/base.css";
import "@primer/css/dist/buttons.css";
import "@primer/css/dist/branch-name.css";
import "./styles/base.css";
import "./features/game/game.css";
import "./features/leaderboard/leaderboard.css";
import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { init } from "@plausible-analytics/tracker";
import App from "./app/App.tsx";

if (import.meta.env.PROD) init({ domain: "pr.ananasy.it" });

const queryClient = new QueryClient();

const rootElement = document.querySelector<HTMLDivElement>("#app");
if (!rootElement) throw new Error("App root element is missing.");

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
