import { chromium } from "playwright";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { preview } from "vite";
const out = mkdtempSync(join(tmpdir(), "thermos-test-"));
const data = JSON.parse(gunzipSync(readFileSync("public/snapshot.bin")));
for (const [key, rows] of Object.entries(data)) data[key] = rows.slice(0, 4);
const state = {};
let browser, server;
try {
  execFileSync(process.execPath, ["build.mjs"], {
    env: { ...process.env, VITE_API_BASE_URL: "/api/v1", THERMOS_OUT: out },
  });
  assert.ok(existsSync(join(out, "index.html")));
  assert.ok(!existsSync(join(out, "snapshot.bin")));
  server = await preview({ build: { outDir: out }, preview: { port: 0 } });
  browser = await chromium.launch({
    ...(process.env.CHROME
      ? { executablePath: process.env.CHROME }
      : { channel: "chrome" }),
    args: ["--no-sandbox"],
  });
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  let failRead = true,
    failWrite = true;
  await p.route("**/api/v1/workspace", (route) =>
    failRead
      ? route.fulfill({ status: 503 })
      : route.fulfill({ json: { asOf: "2026-12-01", data, state } }),
  );
  await p.route("**/api/v1/state/*", (route) => {
    const r = route.request();
    assert.equal(r.method(), "PUT");
    if (failWrite) return route.fulfill({ status: 503 });
    state[decodeURIComponent(r.url().split("/").pop())] =
      r.postDataJSON().value;
    return route.fulfill({ status: 204 });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.getByText("Réessayer").waitFor();
  failRead = false;
  await p.getByText("Réessayer").click();
  await p.locator(".tabs button").nth(2).click();
  const toggle = p.getByRole("switch").first();
  await toggle.click();
  await p.getByRole("alert").waitFor();
  assert.equal(await toggle.getAttribute("aria-checked"), "false");
  failWrite = false;
  await toggle.click();
  await p.locator('[aria-checked="true"]').waitFor();
  await p.reload();
  await p.locator(".tabs button").nth(2).click();
  assert.equal(await toggle.getAttribute("aria-checked"), "true");
  await p.locator(".dataTab").nth(1).click();
  await p.locator(".item").first().click();
  await p.locator("textarea").fill("Test de sauvegarde");
  await p.getByText("Enregistrer", { exact: true }).click();
  await p.getByText("Enregistré", { exact: true }).waitFor();
  await p.getByText("Marquer comme examiné").click();
  await p.getByText("Annuler la revue").waitFor();
  assert.ok(Object.values(state).includes("Test de sauvegarde"));
  assert.ok(Object.keys(state).some((k) => k.startsWith("review:")));
  console.log("API build, retry, persistence and save errors passed");
} finally {
  await browser?.close();
  await server?.close();
  rmSync(out, { recursive: true, force: true });
}
