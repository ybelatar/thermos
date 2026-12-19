import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => ({
  build: { assetsInlineLimit: 100000 },
  server: {
    fs: {
      strict: true,
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        ...(loadEnv(mode, process.cwd()).VITE_API_BASE_URL
          ? ["**/snapshot.bin"]
          : []),
      ],
    },
  },
}));
