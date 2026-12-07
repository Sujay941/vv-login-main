import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    strictPort: false,
    allowedHosts: true,
    proxy: {
      "/api": {
        target: "http://vv-login-main1.duckdns.org:3000",
        changeOrigin: true,
      },
    },
  },
});
