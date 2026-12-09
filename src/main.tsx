import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { getPublicPageRedirect } from "../shared/site-seo.js";
import { applySiteMetadata } from "./components/seo/SiteMetadata";
import "./styles/global.css";
import "./components/admin/AdminWorkspace.css";
import "./styles/editorial-site.css";
import "./styles/editorial-guide.css";
import "./styles/editorial-events.css";
import "./components/home/editorial-nav.css";
import "./styles/editorial-academy-access.css";
import "./styles/editorial-academy-shell.css";
import "./styles/editorial-academy-workflows.css";

applySiteMetadata(document, window.location.pathname);
const root = document.getElementById("root")!;
const normalizePath = (path: string) => path === "/" ? path : path.replace(/\/$/, "");
const prerenderedPath = root.dataset.prerenderPath;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
const destination = getPublicPageRedirect(window.location.pathname);
if (destination) {
  window.location.replace(destination);
} else if (prerenderedPath && normalizePath(prerenderedPath) === normalizePath(window.location.pathname)) {
  hydrateRoot(root, app);
} else {
  // A fallback document must never hydrate content belonging to another URL.
  root.replaceChildren();
  createRoot(root).render(app);
}
