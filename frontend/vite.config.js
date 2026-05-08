import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "My React Chat App",
        short_name: "ChatApp",
        description: "Realtime Chat Application",
        theme_color: "#000000",
        background_color: "#000000",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/chat-logo.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/chat-logo.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],

  host: true,

  server: {
    proxy: {
      "/login": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
// J4S6nub0X95PkCrZQ73vHiLWIjUcAxeRaKDOwloyNMGVpstqfYHROheSYA4iGsUgXNcWwlEqK827Fa0t
