import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./App.css";
import { initApiBase } from "./utils/api";

// Render immediately so the login page shows right away. Backend detection
// keeps polling in the background, so a slow-starting Flask/MySQL never
// leaves the dashboard blank. Pages retry their fetches automatically.
initApiBase();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);