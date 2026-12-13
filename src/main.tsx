import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/index.css";
import "./styles/app.css";
import { BlotterProvider } from "./features/blotter/BlotterProvider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BlotterProvider warnOnDefaultScope={window.location.hostname === "localhost"}>
      <App/>
    </BlotterProvider>
  </React.StrictMode>
);
