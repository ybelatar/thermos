import { loadEnv } from "vite";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
if (
  !loadEnv("development", process.cwd()).VITE_API_BASE_URL &&
  !existsSync("public/snapshot.bin")
)
  execFileSync("npm", ["run", "snapshot"], { stdio: "inherit" });
