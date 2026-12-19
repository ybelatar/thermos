import { prepare, end } from "./model";
const base = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
export const online = Boolean(import.meta.env.VITE_API_BASE_URL);
export let remoteState = false;
const localKey = online ? "thermos.readonly.v1" : "thermos.workspace.v1";
const required = {
  customers: "name site",
  invoices: "site issued due paid amount net reminders hold",
  planning: "date slot client tech priority status slots",
  equipment: "client kind",
  contracts: "client date amount",
  team: "name kind site",
  alerts: "client kind billed amount",
  quotes: "client date amount status",
  warranty: "client due amount status",
  messages: "name box sender date note files",
};
const collections = Object.keys(required);
const numeric = new Set(["amount", "net", "billed", "reminders", "slots"]);
function validField(row, k) {
  if (numeric.has(k)) return Number.isFinite(row[k]);
  if (k === "hold") return typeof row[k] === "boolean";
  if (typeof row[k] !== "string") return false;
  if (k === "paid" && !row[k]) return true;
  if (["issued", "due", "date", "paid"].includes(k))
    return (
      /^\d{4}-\d{2}-\d{2}$/.test(row[k]) && Number.isFinite(Date.parse(row[k]))
    );
  return true;
}
async function request(path, options) {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(30000),
    ...options,
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response;
}
export async function loadWorkspace() {
  let payload;
  if (online) payload = await (await request("/workspace")).json();
  else {
    const response = await request("/snapshot.bin");
    const data = await new Response(
      response.body.pipeThrough(new DecompressionStream("gzip")),
    ).json();
    payload = {
      asOf: end,
      data,
      state: JSON.parse(localStorage.getItem(localKey) || "{}"),
    };
  }
  remoteState = online && payload.localState !== true;
  if (online && !remoteState)
    payload.state = JSON.parse(localStorage.getItem(localKey) || "{}");
  const { data, state, asOf } = payload;
  if (
    asOf !== end ||
    !state ||
    typeof state !== "object" ||
    Array.isArray(state) ||
    Object.entries(state).some(([k, v]) =>
      k.startsWith("approved:")
        ? v !== false && typeof v !== "string"
        : typeof v !==
          (k.startsWith("review:") || k.startsWith("routine:")
            ? "boolean"
            : "string"),
    )
  )
    throw Error("Invalid workspace");
  for (const name of collections) {
    const rows = data[name];
    const fields = required[name].split(" ");
    if (
      !Array.isArray(rows) ||
      rows.some(
        (r) =>
          typeof r.id !== "string" ||
          !r.id ||
          !fields.every((k) => validField(r, k)),
      ) ||
      new Set(rows.map((r) => r.id)).size !== rows.length
    )
      throw Error("Invalid " + name);
  }
  return {
    data: prepare(Object.fromEntries(collections.map((k) => [k, data[k]]))),
    state,
  };
}
export async function writeValue(key, value) {
  if (remoteState) {
    await request("/state/" + encodeURIComponent(key), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
  } else {
    const current = JSON.parse(localStorage.getItem(localKey) || "{}");
    localStorage.setItem(
      localKey,
      JSON.stringify({ ...current, [key]: value }),
    );
  }
}
