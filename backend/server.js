import express from "express";
import compression from "compression";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";

const sql = readFileSync(new URL("./workspace.sql", import.meta.url), "utf8");
const { alerts, warranty, holds } = JSON.parse(
  readFileSync(new URL("./audit.json", import.meta.url)),
);
const flagged = new Set(holds);
const frontend = fileURLToPath(new URL("../app/dist", import.meta.url));

export function createApp(pool) {
  const app = express();
  app.disable("x-powered-by");
  app.use(compression());
  let pending,
    expires = 0;
  async function read() {
    const {
      rows: [{ data }],
    } = await pool.query(sql);
    for (const invoice of data.invoices) invoice.hold = flagged.has(invoice.id);
    return JSON.stringify({
      asOf: "2026-12-01",
      state: {},
      localState: true,
      data: { ...data, alerts, warranty },
    });
  }
  app.get("/api/v1/workspace", async (req, res) => {
    if (!pending || Date.now() >= expires) {
      expires = Date.now() + 60000;
      pending = read().catch((e) => {
        pending = null;
        throw e;
      });
    }
    res
      .set("Cache-Control", "no-store")
      .type("json")
      .send(await pending);
  });
  app.get("/healthz", async (req, res) => {
    await pool.query("select invoice_id from thermos.invoices limit 1");
    res.json({ ok: true });
  });
  app.use("/api", (_, res) => res.sendStatus(404));
  app.use(express.static(frontend));
  app.use((err, req, res, next) => {
    console.error("Request failed", err.code || err.name);
    res.status(503).json({ error: "Service indisponible" });
  });
  return app;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.DATABASE_URL) throw Error("DATABASE_URL required");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    connectionTimeoutMillis: 8000,
    query_timeout: 22000,
  });
  pool.on("error", (err) => console.error("Database unavailable", err.code));
  const server = createApp(pool).listen(Number(process.env.PORT || 3000));
  process.on("SIGTERM", () => server.close(() => pool.end()));
}
