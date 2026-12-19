// Run only against an empty, isolated PostgreSQL test database.
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";
import assert from "node:assert/strict";
import { createApp } from "./server.js";
import { prepare, sum } from "../app/model.js";
const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
if (!process.env.TEST_DATABASE_URL || !process.argv[2])
  throw Error("Set TEST_DATABASE_URL and pass the batch directory");
await db.connect();
let server;
try {
  const read = (path) => readFileSync(path, "utf8");
  const model = (name) =>
    read(new URL("../app/database/" + name, import.meta.url));
  await db.query("begin");
  await db.query("create role anon; create role authenticated");
  await db.query(model("source.sql"));
  for (const f of readdirSync(process.argv[2])
    .filter((s) => /^\d+\.sql$/.test(s))
    .sort())
    await db.query(read(process.argv[2] + "/" + f));
  for (let i = 1; i <= 6; i++) await db.query(model(i + "_model.sql"));
  server = createApp(db).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const origin =
    "http://" + server.address().address + ":" + server.address().port;
  const response = await fetch(origin + "/api/v1/workspace");
  assert.ok(response.ok);
  const payload = await response.json();
  const data = prepare(payload.data);
  assert.equal(sum(data.late).toFixed(2), "1935921.89");
  assert.equal(data.planning.length, 190);
  assert.equal(data.messages.length, 500);
  assert.equal(data.customers.length, 5381);
  assert.equal(data.team.length, 150);
  console.log("PostgreSQL export and HTTP totals verified");
  if (process.env.TEST_BROWSER) {
    const { chromium } =
      await import("../app/node_modules/playwright/index.mjs");
    const browser = await chromium.launch({
      channel: "chrome",
      args: ["--no-sandbox"],
    });
    try {
      const page = await browser.newPage();
      await page.goto(origin);
      await page.locator(".decision").first().waitFor({ timeout: 20000 });
      await page.getByText("Examiner", { exact: true }).first().click();
      await page.getByText("Marquer comme examiné").click();
      await page.getByText("Annuler la revue").waitFor();
      console.log(
        "Connected frontend, record details and local reviews verified",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server?.close();
  await db.query("rollback");
  await db.end();
}
