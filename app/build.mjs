import { execFileSync } from "node:child_process";
import { build, loadEnv } from "vite";
import { copyFileSync } from "node:fs";
const outDir = process.env.THERMOS_OUT || "dist";
const connected = !!loadEnv("production", process.cwd()).VITE_API_BASE_URL;
if (!connected) execFileSync("npm", ["run", "snapshot"], { stdio: "inherit" });
await build({
  build: { outDir },
  publicDir: connected ? false : "public",
});
if (connected) copyFileSync("public/favicon.svg", outDir + "/favicon.svg");
else await import("./offline.mjs");
