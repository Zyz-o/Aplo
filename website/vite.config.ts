import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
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
          "base-ui": ["@base-ui/react"],
          icons: ["lucide-react"],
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
