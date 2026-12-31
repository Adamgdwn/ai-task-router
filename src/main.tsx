import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { registerPwaServiceWorker } from "./pwa/registerServiceWorker";
import "./styles.css";
import "./router.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

registerPwaServiceWorker();
