import { statSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import publicVideoPaths from "./shared/public-video-paths.json" with { type: "json" };

const videoSizes = Object.fromEntries(publicVideoPaths.map(path => [
  path,
  statSync(new URL(`./public${path}`, import.meta.url)).size,
]));

export default defineConfig({
  define: { __LEVITATE_VIDEO_SIZES__: JSON.stringify(videoSizes) },
  plugins: [react(), cloudflare()],
});
