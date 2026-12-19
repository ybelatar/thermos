import { readFileSync, writeFileSync } from "node:fs";
const file = (p) => readFileSync("dist/" + p);
const uri = (p, type) =>
  "data:" + type + ";base64," + file(p).toString("base64");
const svg = (p) => uri(p, "image/svg+xml");
const html = file("index.html").toString();
const app = html.match(/src="\/(assets\/[^"]+.js)"/)[1];
const code = file(app)
  .toString()
  .replaceAll("/favicon.svg", svg("favicon.svg"))
  .replaceAll("/snapshot.bin", uri("snapshot.bin", "application/octet-stream"));
const built = html
  .replace("/favicon.svg", svg("favicon.svg"))
  .replace(
    /<link rel="stylesheet"[^>]+href="\/([^"]+)"[^>]*>/,
    (_, path) => "<style>" + file(path) + "</style>",
  )
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      code.replaceAll("</script", "<\\/script") +
      "</script>",
  );
writeFileSync("dist/Thermos.html", built);
