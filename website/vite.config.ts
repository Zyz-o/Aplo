import { existsSync, createReadStream } from "node:fs";
import { extname, resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

/** Serves ../docs/assets/* during local dev/preview without duplicating image files. */
function serveDocsAssets(): Plugin {
  const assetsRoot = resolve(__dirname, "../docs/assets");
  const handler = (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: () => void }, next: () => void) => {
    const rawUrl = (req.url ?? "").split("?")[0];
    if (!rawUrl.startsWith("/assets/")) return next();
    const rel = rawUrl.slice("/assets/".length);
    if (!rel || rel.includes("..") || rel.includes("\\")) return next();
    const target = resolve(assetsRoot, rel);
    if (!target.startsWith(assetsRoot + "/") || !existsSync(target)) return next();
    const mime = MIME_BY_EXT[extname(target).toLowerCase()];
    if (mime) res.setHeader("Content-Type", mime);
    createReadStream(target).pipe(res as unknown as NodeJS.WritableStream);
  };
  return {
    name: "serve-docs-assets",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), serveDocsAssets()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: resolve(__dirname, "../docs"),
    emptyOutDir: false,
    assetsDir: "dist-assets",
    cssCodeSplit: false,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
        },
        entryFileNames: "dist-assets/aplo-site.js",
        chunkFileNames: "dist-assets/aplo-[name].js",
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith(".css")) {
            return "dist-assets/aplo-site.css";
          }
          return "dist-assets/[name][extname]";
        },
      },
    },
  },
});
