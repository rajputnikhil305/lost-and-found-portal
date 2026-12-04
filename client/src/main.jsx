// ============================================================
// main.jsx — React Entry Point
// ============================================================
// PURPOSE:
//   This is the very first file React runs. It:
//     1. Finds the <div id="root"> in index.html
//     2. Renders our <App /> component inside it
//     3. Wraps everything in BrowserRouter for client-side routing
//
// WHAT IS BrowserRouter?
//   It enables React Router, which lets us navigate between
//   pages (like /login, /items, /dashboard) without the browser
//   reloading the entire page. It watches the URL and renders
//   the matching component.
// ============================================================

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./App.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
