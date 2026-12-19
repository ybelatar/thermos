import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./server.js";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { prepare, sum } from "../app/model.js";
test("read-only workspace loads after an outage, reconciles and caches the export", async (t) => {
  const data = JSON.parse(
    gunzipSync(
      readFileSync(new URL("../app/public/snapshot.bin", import.meta.url)),
    ),
  );
  delete data.warranty;
  delete data.alerts;
  const held = data.invoices.filter((i) => i.hold).length;
  data.invoices.forEach((i) => delete i.hold);
  let calls = 0;
  const server = createApp({
    async query(sql) {
      if (sql.startsWith("select invoice_id")) return {};
      assert.match(sql, /thermos\.invoices/);
      if (!calls++) throw Error("private diagnostic");
      return { rows: [{ data }] };
    },
  }).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const get = (path, options) =>
    fetch(
      "http://" + server.address().address + ":" + server.address().port + path,
      options,
    );
  assert.equal((await get("/healthz")).status, 200);
  const path = "/api/v1/workspace";
  const error = await get(path);
  assert.equal(error.status, 503);
  assert.doesNotMatch(await error.text(), /private diagnostic/);
  const result = await (await get(path)).json();
  assert.ok(result.localState);
  const d = prepare(result.data);
  assert.equal(d.invoices.filter((r) => r.hold).length, held);
  assert.equal(d.invoices.length, 41324);
  assert.equal(sum(d.late).toFixed(2), "1935921.89");
  assert.equal(d.alerts.length, 890);
  assert.equal(d.warranty.length, 223);
  await (await get(path)).arrayBuffer();
  assert.equal(calls, 2);
  assert.equal((await get("/api/v1/state/foo", { method: "PUT" })).status, 404);
});
