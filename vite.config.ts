import { skybridge } from "@skybridge/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [skybridge({ viewsDir: "src/frontend/views" })],
  server: {
    forwardConsole: {
      unhandledErrors: true,
      logLevels: ["error"],
    },
  },
});
