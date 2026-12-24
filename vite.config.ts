import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

/**
 * In dev, Nitro looks for a file whenever a request comes from an <img>, which would 404 the
 * photos served by /api/photo. Hiding that hint makes it run the route, as it does when deployed.
 */
const apiImagesInDev: Plugin = {
  name: "api-images-in-dev",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith("/api/")) delete req.headers["sec-fetch-dest"];
      next();
    });
  },
};

export default defineConfig(({ mode }) => {
  // Server code reads process.env; Vite only exposes .env files to the client.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));

  return {
    server: { port: 3000, watch: { ignored: ["**/android/**"] } },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      // src/server.ts wraps the default entry to render an error page on SSR failures.
      tanstackStart({ server: { entry: "server" } }),
      apiImagesInDev,
      nitro(),
      viteReact(),
    ],
  };
});
