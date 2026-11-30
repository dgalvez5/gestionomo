import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  server: {
    port: 5173,
    // En desarrollo, las llamadas a /api van al servidor de Node.
    proxy: { "/api": "http://127.0.0.1:3210" },
  },
});
