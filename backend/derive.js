// These audit results are derived from the same immutable December export.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const { alerts, warranty, invoices } = JSON.parse(
  gunzipSync(
    readFileSync(new URL("../app/public/snapshot.bin", import.meta.url)),
  ),
);
const holds = invoices.filter((r) => r.hold).map((r) => r.id);
writeFileSync(
  new URL("audit.json", import.meta.url),
  JSON.stringify({ alerts, warranty, holds }),
);
