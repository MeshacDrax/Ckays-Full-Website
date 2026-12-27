import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  base: "/Ckays-Full-Website/",
  plugins: [tailwind()],
  server: {
    fs: {
      deny: [
        "**/*.sqlite*",
        "**/.env*",
        "**/*.zip",
        "**/*.pem",
        "**/*.crt",
        "**/.git/**",
      ],
    },
    proxy: { "/api": "http://127.0.0.1:3001" },
  },
});
