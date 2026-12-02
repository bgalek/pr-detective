import "@primer/css/dist/primitives.css";
import "@primer/css/dist/color-modes.css";
import "@primer/css/dist/base.css";
import "@primer/css/dist/buttons.css";
import "@primer/css/dist/branch-name.css";
import "./styles/base.css";
import "./features/game/game.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { init } from "@plausible-analytics/tracker";
import App from "./app/App.tsx";

if (import.meta.env.PROD) init({ domain: "pr.ananasy.it" });

function supportsFlexGap() {
  const flex = document.createElement("div");
  flex.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute;";
  const first = document.createElement("div");
  const second = document.createElement("div");
  first.style.height = "1px";
  second.style.height = "1px";
  flex.append(first, second);
  document.body.append(flex);
  const supported = flex.scrollHeight === 3;
  flex.remove();
  return supported;
}

if (!supportsFlexGap()) document.documentElement.classList.add("no-flex-gap");

const rootElement = document.querySelector<HTMLDivElement>("#app");
if (!rootElement) throw new Error("App root element is missing.");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
