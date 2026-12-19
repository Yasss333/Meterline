import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./landing.css";
import App from "./App";
import { Toasts } from "./components/Toasts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Toasts />
  </StrictMode>,
);
