import React, { useState, useEffect, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  PanelLeft,
  Wallet,
  Users,
  BriefcaseBusiness,
  Inbox,
  Van,
  ScanLine,
  ShieldCheck,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  Mail,
  TriangleAlert,
  Clock3,
  SlidersHorizontal,
  Boxes,
  FileText,
  Download,
  X,
  Check,
  ArrowUpDown,
  Menu,
  Undo2,
  ArrowLeft,
  MapPin,
} from "lucide-react";
import {
  day,
  count,
  sum,
  euros,
  fold,
  columns,
  fields,
  titles,
  end,
} from "./model";
import Chart from "./Chart";
import Overview from "./Overview";
import Fleet from "./Fleet";
import "./style.css";
import "./calme.css";
import { loadWorkspace, writeValue, remoteState } from "./api";
import { Work, actions, suggestion, draftKey } from "./Work";
const modules = [
  [
    "Finance",
    Wallet,
    "Octave",
    ["overview", "invoices", "late", "alerts", "warranty"],
  ],
  ["Clients", Users, "Lise", ["customers", "contracts", "quotes"]],
  ["Interventions", Van, "Gaspard", ["planning", "map", "equipment"]],
  ["Équipes", BriefcaseBusiness, "Maud", ["team", "techs"]],
  ["Messages", Inbox, "Elie", ["messages", "sav", "billing"]],
];
const text = (r, k) => {
  const v = r[k];
  if (v == null || v === "") return "—";
  if (["issued", "due", "paid", "date"].includes(k)) return day(v);
  if (["amount", "billed", "net", "expected"].includes(k)) return euros(v);
  return String(v);
};
function Avatar({ name }) {
  const abbr = name
    .split(/ +/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={
        "avatar a" +
        (name.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % 6)
      }
    >
      {abbr}
    </span>
  );
}
function Pick({ label, values, value, set, children }) {
  return (
    <label className="select">
      {children}
      {value}
      <ChevronDown />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function download(rows, keys, key) {
  const file = [
    keys.map((k) => fields[k]),
    ...rows.map((r) => keys.map((k) => r[k] ?? "")),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", file], { type: "text/csv" }),
  );
  a.download = key + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Records({ tab, rows, show, go, review }) {
  const main = tab === "overview",
    base = main ? "invoices" : tab;
  const keys =
    columns[base] ||
    columns[rows[0]?.key] ||
    columns[{ techs: "team", sav: "messages", billing: "messages" }[base]];
  const [query, search] = useState(""),
    [choice, choose] = useState("Tous les statuts"),
    [sort, order] = useState([]),
    [page, move] = useState(0);
  const options = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))),
    [rows],
  );
  const filtered = useMemo(() => {
    const needle = fold(query);
    let a = rows.filter(
      (r) =>
        (choice === "Tous les statuts" || choice === r.status) &&
        (!query || r.search.includes(needle)),
    );
    const [k, dir] = sort;
    if (k)
      a.sort(
        (x, y) =>
          dir *
          (typeof x[k] === "number"
            ? x[k] - y[k]
            : String(x[k]).localeCompare(String(y[k]), "fr")),
      );
    return a;
  }, [rows, choice, query, sort]);
  const limit = main ? 6 : 15;
  return (
    <section className="card records">
      <div className="tools">
        <h2>
          {main ? "Factures récentes" : titles[tab]}
          {!main && <small> {count(filtered.length)}</small>}
        </h2>
        <label className="input">
          <Search />
          <input
            aria-label="Rechercher dans la liste"
            placeholder="Rechercher…"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              move(0);
            }}
          />
        </label>
        {options.length > 0 && (
          <Pick
            label="Filtrer par statut"
            value={choice}
            values={["Tous les statuts", ...options]}
            set={(v) => {
              choose(v);
              move(0);
            }}
          >
            <SlidersHorizontal />
          </Pick>
        )}
        {main ? (
          <button className="all" onClick={() => go("invoices")}>
            Tout voir <ArrowUpRight />
          </button>
        ) : (
          <button
            className="round"
            title="Exporter en CSV"
            onClick={() => download(filtered, keys, tab)}
          >
            <Download />
          </button>
        )}
      </div>
      {!main &&
        ["invoices", "late", "warranty", "quotes", "contracts"].includes(
          tab,
        ) && (
          <div className="subtotal">
            {tab === "warranty"
              ? "Valeur théorique"
              : tab === "contracts"
                ? "Valeur annuelle"
                : "Total"}{" "}
            {["invoices", "late"].includes(tab) ? "TTC" : "HT"}{" "}
            <b>{euros(sum(filtered))}</b>
          </div>
        )}
      <div
        className="data"
        style={{
          "--cols":
            keys
              .map((k) =>
                k === "name"
                  ? "minmax(0,2fr)"
                  : k === "site"
                    ? ".66fr"
                    : k === "amount"
                      ? "1fr"
                      : k === "kind"
                        ? "1.25fr"
                        : "1fr",
              )
              .join(" ") + " 18px",
        }}
      >
        <div className="row headings">
          {keys.map((k) => (
            <button
              key={k}
              onClick={() => {
                move(0);
                order([k, sort[0] === k ? -sort[1] : 1]);
              }}
            >
              {k === "name"
                ? ["messages", "sav", "billing"].includes(tab)
                  ? "Objet"
                  : base === "team" || base === "techs"
                    ? "Collaborateur"
                    : "Client"
                : k === "id" && base === "invoices"
                  ? "N° facture"
                  : k === "amount"
                    ? tab === "alerts"
                      ? "Écart HT"
                      : ["invoices", "late"].includes(base)
                        ? "Montant TTC"
                        : "Montant HT"
                    : fields[k]}{" "}
              {sort[0] === k ? (
                sort[1] === 1 ? (
                  "↑"
                ) : (
                  "↓"
                )
              ) : k === "amount" || k === "due" ? (
                <ArrowUpDown />
              ) : null}
            </button>
          ))}
        </div>
        {filtered.slice(page * limit, (page + 1) * limit).map((r) => (
          <button key={r.id} className="row item" onClick={() => show({ r })}>
            {keys.map((k) => (
              <span className={"cell " + k} key={k}>
                {k === "name" && <Avatar name={r.name || r.id} />}
                <span
                  className={
                    k === "status"
                      ? "tag " +
                        ({
                          Payée: "good",
                          "En retard": "bad",
                          "En attente": "wait",
                          "Attente pièce": "wait",
                          "À vérifier": "bad",
                          Planifiée: "good",
                        }[r.status] || "")
                      : ""
                  }
                >
                  {text(r, k)}
                </span>
                {k === "name" && review[r.key + ":" + r.id] && <Check />}
              </span>
            ))}
            <ChevronRight />
          </button>
        ))}
        {!filtered.length && (
          <p className="empty">Aucun résultat pour cette sélection.</p>
        )}
      </div>
      {filtered.length > limit && (
        <div className="pages">
          {count(page * limit + 1)} –{" "}
          {count(Math.min(filtered.length, (page + 1) * limit))} sur{" "}
          {count(filtered.length)}{" "}
          <button
            aria-label="Page précédente"
            disabled={!page}
            onClick={() => move(page - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Page suivante"
            disabled={(page + 1) * limit >= filtered.length}
            onClick={() => move(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
function App({ data, state: initial }) {
  const [collapsed, collapse] = useState(false),
    [tab, setTab] = useState("overview"),
    [page, setPage] = useState(0),
    [site, setSite] = useState("Tous les sites"),
    [stack, open] = useState([]),
    [state, setState] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const review = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(state)
          .filter(([k]) => k.startsWith("review:"))
          .map(([k, v]) => [k.slice(7), v]),
      ),
    [state],
  );
  async function save(key, value) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await writeValue(key, value);
      setState((old) => ({ ...old, [key]: value }));
      return true;
    } catch {
      setError("Échec de l’enregistrement. Veuillez réessayer.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  const index = modules.findIndex((m) => m[3].includes(tab)),
    [mod, , name, tabs] = modules[index];
  const show = (obj) => open((prev) => [...prev, obj]),
    close = () => open([]),
    back = () => open((s) => s.slice(0, -1));
  function go(next, view = null) {
    setPage(view);
    setTab(next);
    close();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open([{ mode: "search" }]);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    document
      .querySelector(".tabs [aria-current]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab, page]);
  const local = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(data).map(([k, a]) => [
          k,
          site === "Tous les sites"
            ? a
            : a.filter((r) => r.site === site || !r.site),
        ]),
      ),
    [data, site],
  );
  const tasks = useMemo(() => {
    const task = (title, rows, icon) => ({
      title,
      rows: rows.filter((r) => !review[r.key + ":" + r.id]),
      icon,
    });
    return [
      [
        task(
          "Factures à relancer",
          local.late.filter((r) => r.late > 30 && !r.reminders && !r.hold),
          Clock3,
        ),
        task("Anomalies à vérifier", local.alerts, ScanLine),
        task(
          "Garanties à étudier",
          local.warranty.filter((r) => r.status === "À vérifier"),
          ShieldCheck,
        ),
      ],
      [
        task(
          "Devis à envoyer",
          local.quotes.filter((r) => r.status === "À envoyer"),
          Mail,
        ),
        task(
          "Devis en attente",
          local.quotes.filter((r) => r.status === "En attente"),
          Clock3,
        ),
        task(
          "SIRET manquants",
          local.customers.filter((r) => !r.siret),
          TriangleAlert,
        ),
      ],
      [
        task(
          "Pièces attendues",
          local.planning.filter((r) => r.status === "Attente pièce"),
          Boxes,
        ),
        task(
          "Créneaux partagés",
          local.planning.filter((r) => r.slots > 1),
          Clock3,
        ),
        task(
          "Urgences P1",
          local.planning.filter((r) => r.priority === "P1"),
          TriangleAlert,
        ),
      ],
      [
        task(
          "Interventions P1",
          local.planning.filter((r) => r.priority === "P1"),
          Van,
        ),
        task(
          "Créneaux partagés",
          local.planning.filter((r) => r.slots > 1),
          Clock3,
        ),
        task("Techniciens", local.techs, Users),
      ],
      [
        task("Service client", local.sav, Mail),
        task("Comptabilité", local.billing, Wallet),
        task(
          "Avec pièce jointe",
          local.messages.filter((r) => r.files),
          Inbox,
        ),
      ],
    ][index];
  }, [index, local, review]);
  const rows = useMemo(
    () =>
      tab === "overview"
        ? local.invoices
            .filter((r) => r.issued <= end)
            .sort(
              (a, b) =>
                (b.paid || b.issued).localeCompare(a.paid || a.issued) ||
                b.amount - a.amount,
            )
        : local[tab],
    [tab, local],
  );
  const toggle = (r) =>
    save("review:" + r.key + ":" + r.id, !review[r.key + ":" + r.id]);
  const routineKey = (i) => "routine:" + index + ":" + i;
  const active = tasks.filter((t, i) => state[routineKey(i)]);
  const queue = active.length ? active : tasks;
  const seen = new Set(),
    decisions = [];
  for (let n = 0; n < 5; n++)
    for (const t of queue) {
      const r = t.rows[n];
      if (r && !seen.has(r)) {
        seen.add(r);
        decisions.push({ title: t.title, r });
      }
    }
  decisions.splice(5);
  const drafts = tasks[[0, 1, 1, 0, 0][index]].rows
    .filter((r) => !state["approved:" + draftKey(index, r)])
    .slice(0, 5);
  const dialog = useRef();
  useEffect(() => {
    if (stack.length && !dialog.current.open) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
      dialog.current.querySelector("input")?.focus();
    }
    if (!stack.length) dialog.current.close();
  }, [stack]);
  return (
    <>
      <div className={"shell " + (collapsed ? "compact" : "")}>
        <div className="rail">
          <div className="brand">
            <button
              className="mobile"
              title="Menu"
              onClick={() => show({ mode: "nav" })}
            >
              <Menu />
            </button>
            <button onClick={() => go("overview", 0)}>
              <img width="22" src="/favicon.svg" alt="" />
              <span>Thermos</span>
            </button>
            <button
              className="shrink"
              title={collapsed ? "Déployer le menu" : "Réduire le menu"}
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
            </button>
          </div>
          <button
            className="lookup"
            title="Rechercher"
            onClick={() => show({ mode: "search" })}
          >
            <Search />
            <span>Rechercher</span>
            <kbd>⌘ K</kbd>
          </button>
          <nav>
            {modules.map(([label, I, , links], i) => (
              <button
                key={label}
                title={label}
                aria-label={label}
                aria-current={index === i ? "page" : undefined}
                onClick={() => go(links[0], 0)}
              >
                <i className={"shape s" + i} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <button
            className="history"
            aria-label="Dossiers examinés"
            title="Dossiers examinés"
            onClick={() => show({ mode: "profile" })}
          >
            <Check />
            <span>Dossiers examinés</span>
          </button>
          <small>
            Sage · EBP · Sellsy · appli terrain
            <br />
            Données au 01/12/2026
          </small>
        </div>
        <div className="top">
          <label className="viewPicker">
            {mod}
            <select
              aria-label="Vue"
              value={page === null ? tab : String(page)}
              onChange={(e) =>
                tabs.includes(e.target.value)
                  ? go(e.target.value)
                  : go(tab, Number(e.target.value))
              }
            >
              {actions.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
              {tabs.map((k) => (
                <option key={k} value={k}>
                  {titles[k]}
                </option>
              ))}
            </select>
          </label>
          <div className="tabs">
            {actions.map((x, i) => (
              <button
                key={x}
                aria-current={page === i ? "page" : undefined}
                onClick={() => go(tab, i)}
              >
                {x}
                <b>
                  {
                    [
                      decisions.length,
                      drafts.length,
                      active.length + "/" + tasks.length,
                    ][i]
                  }
                </b>
              </button>
            ))}
            <i />
            {tabs.map((k) => (
              <button
                key={k}
                className="dataTab"
                aria-current={page === null && tab === k ? "page" : undefined}
                onClick={() => go(k)}
              >
                {titles[k]}
              </button>
            ))}
          </div>
          {index !== 4 ? (
            <div className="scope">
              {["Tous les sites", "Paris", "Lyon"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={site === x}
                  onClick={() => setSite(x)}
                >
                  {i ? x : "Consolidé"}
                </button>
              ))}
            </div>
          ) : (
            <small>
              {count(data.messages.length)} courriels · Deux agences
            </small>
          )}
        </div>
        {error && !stack.length && <p role="alert">{error}</p>}
        <main>
          {page !== null ? (
            <Work
              {...{
                index,
                name,
                page,
                site,
                tasks,
                show,
                state,
                save,
                busy,
                drafts,
                decisions,
                routineKey,
              }}
            />
          ) : (
            <div className="inner">
              {tab === "overview" && (
                <>
                  <Chart rows={local.invoices} show={show} />
                  <Overview rows={local.invoices} show={show} />
                </>
              )}
              {tab === "map" ? (
                <Fleet
                  rows={local.planning}
                  team={data.team}
                  site={site}
                  show={show}
                />
              ) : (
                <Records key={tab + site} {...{ tab, rows, show, go, review }} />
              )}
            </div>
          )}
        </main>
        <dialog
          className={stack.at(-1)?.mode === "nav" ? "mobileNav" : ""}
          ref={dialog}
          onCancel={close}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          {stack.length > 0 && (
            <Panel
              key={stack.length}
              {...{ save, state, error, busy }}
              item={stack.at(-1)}
              {...{
                back,
                show,
                close,
                go,
                local,
                data,
                index,
                tasks,
                review,
                toggle,
              }}
              nested={stack.length > 1}
            />
          )}
        </dialog>
      </div>
    </>
  );
}
function Panel({
  save,
  state,
  error,
  busy,
  item,
  back,
  close,
  nested,
  local,
  data,
  index,
  tasks,
  review,
  toggle,
  show,
  go,
}) {
  const { mode, r, title } = item;
  const [q, set] = useState(""),
    [limit, more] = useState(25);
  const noteKey = r
    ? item.compose || r.key === "invoices"
      ? draftKey(r.key === "invoices" ? 0 : index, r)
      : "note:" + r.key + ":" + r.id
    : "";
  const [draft, edit] = useState(
    () => state[noteKey] ?? (item.compose ? suggestion(r, index) : ""),
  );
  const [saved, mark] = useState(false);
  const term = fold(q.trim());
  const rows =
    mode === "search"
      ? term
        ? Object.keys(columns).flatMap((k) =>
            local[k].filter((row) => row.search.includes(term)),
          )
        : []
      : item.rows;
  const name = modules[index][2];
  useEffect(() => {
    const panel = document.querySelector("dialog article");
    panel.parentNode.scrollTop = 0;
    (panel.querySelector("input") || panel.querySelector("button")).focus({
      preventScroll: true,
    });
  }, []);
  const customer = r?.client && data.customers.find((x) => x.id === r.client);
  const prompt = r?.key === "invoices" && r.late && !r.hold;
  return (
    <article>
      {error && <p role="alert">{error}</p>}
      <div className="dialogHead">
        {nested && (
          <button title="Retour" onClick={back}>
            <ArrowLeft />
          </button>
        )}
        {r
          ? titles[r.key]
          : title ||
            {
              search: "Recherche globale",
              assistant: "Compagnon " + modules[index][0],
              nav: "Espaces",
              profile: "Mon profil",
            }[mode]}
        <button title="Fermer" onClick={close}>
          <X />
        </button>
      </div>
      {mode === "nav" && (
        <>
          {modules.map(([t, I, , links]) => (
            <button className="link" key={t} onClick={() => go(links[0], 0)}>
              <I />
              <span>{t}</span>
              <ChevronRight />
            </button>
          ))}
          <h2>Accès directs</h2>
          {[
            ["invoices", FileText, "Finance"],
            ["quotes", Mail, "Clients"],
            ["map", MapPin, "Interventions"],
          ].map(([k, I, from]) => (
            <button className="link" key={k} onClick={() => go(k)}>
              <I />
              <span>
                {titles[k]}
                <small>
                  {from} · {count((local[k] || local.planning).length)}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
      {mode === "profile" && (
        <>
          <h2>Historique</h2>
          <p>
            {remoteState
              ? "Espace connecté"
              : "Enregistrement sur cet appareil"}
          </p>
          {Object.entries(state)
            .filter(([k, v]) => k.startsWith("approved:") && v)
            .map(([k, v]) => (
              <details key={k}>
                <summary>Brouillon validé · {k.split(":").at(-1)}</summary>
                <p>{v}</p>
                <button disabled={busy} onClick={() => save(k, false)}>
                  Annuler la validation
                </button>
              </details>
            ))}
          <button
            className="link"
            onClick={() =>
              show({
                title: "Dossiers examinés",
                rows: Object.keys(columns).flatMap((k) =>
                  data[k].filter((x) => review[x.key + ":" + x.id]),
                ),
              })
            }
          >
            Dossiers examinés
            <ChevronRight />
          </button>
        </>
      )}
      {mode === "assistant" && (
        <>
          <CompanionPanel {...{ tasks, index, name, show, local }} />
          <p>
            Suggestions basées sur les données du 1er décembre 2026. Aucune
            action automatique.
          </p>
        </>
      )}
      {mode === "search" && (
        <label className="input">
          <Search />
          <input
            placeholder="Client, facture, pièce, technicien…"
            aria-label="Recherche globale"
            value={q}
            onChange={(e) => {
              set(e.target.value);
              more(25);
            }}
          />
        </label>
      )}
      {item.summary && <p>{item.summary}</p>}
      {rows && (
        <>
          <p>
            {!q && mode === "search"
              ? "Saisissez un nom ou une référence."
              : count(rows.length) + " résultat(s)"}{" "}
            {rows.length > 0 &&
              rows.every((a) => a.key === "invoices") &&
              " · " + euros(sum(rows)) + " TTC"}
          </p>
          {rows.slice(0, limit).map((a) => (
            <button
              key={a.key + ":" + a.id}
              className="link"
              onClick={() => show({ r: a })}
            >
              <span>
                {a.name || a.id}
                <small>
                  {titles[a.key]} · {a.id}
                  {review[a.key + ":" + a.id] ? " · Examiné" : ""}
                </small>
              </span>
              {a.amount != null && euros(a.amount)}
              <ChevronRight />
            </button>
          ))}
          {rows.length > limit && (
            <button className="all" onClick={() => more(limit + 25)}>
              Voir plus
            </button>
          )}
        </>
      )}
      {r && (
        <>
          <h2>{r.name || r.id}</h2>
          {r.amount != null && (
            <div className="big">
              {euros(r.amount)}{" "}
              <small>
                {r.key === "invoices"
                  ? "TTC"
                  : r.key === "alerts"
                    ? "écart HT"
                    : "HT"}
              </small>
            </div>
          )}
          {r.hold && (
            <p className="warning">
              Litige potentiel. Vérifiez le contrat avant toute relance.
            </p>
          )}
          {r.key === "alerts" && (
            <p className="warning">
              {r.part
                ? "Vérifier si la pièce du rapport a été facturée séparément."
                : "Vérifier la couverture du contrat avant correction."}
            </p>
          )}
          {r.key === "alerts" && (
            <div className="pair">
              <div>
                Facturé HT<strong>{euros(r.billed)}</strong>
              </div>
              <div>
                Attendu HT estimé
                <strong>{euros(r.expected ?? r.billed + r.amount)}</strong>
              </div>
            </div>
          )}
          <dl>
            {Object.keys(r)
              .filter(
                (k) =>
                  fields[k] &&
                  !["name", "amount", "billed", "expected"].includes(k) &&
                  r[k] !== "" &&
                  r[k] != null,
              )
              .map((k) => (
                <div key={k}>
                  <dt>{fields[k]}</dt>
                  <dd>{text(r, k)}</dd>
                </div>
              ))}
          </dl>
          {customer && (
            <button className="link" onClick={() => show({ r: customer })}>
              Fiche client
              <ChevronRight />
            </button>
          )}
          {r.key === "customers" &&
            ["invoices", "quotes", "contracts", "equipment", "planning"].map(
              (k) => {
                const a = data[k].filter((x) => x.client === r.id);
                return a.length ? (
                  <button
                    key={k}
                    className="link"
                    onClick={() => show({ rows: a, title: titles[k] })}
                  >
                    {titles[k]} ({a.length})<ChevronRight />
                  </button>
                ) : null;
              },
            )}
          {r.key === "alerts" && data.invoices.some((x) => x.id === r.id) && (
            <button
              className="link"
              onClick={() =>
                show({ r: data.invoices.find((x) => x.id === r.id) })
              }
            >
              Facture d’origine
              <ChevronRight />
            </button>
          )}
          {r.tech && data.team.some((x) => x.id === r.tech) && (
            <button
              className="link"
              onClick={() =>
                show({ r: data.team.find((x) => x.id === r.tech) })
              }
            >
              Voir le technicien
              <ChevronRight />
            </button>
          )}
          {r.key === "team" && (
            <button
              className="link"
              onClick={() =>
                show({
                  title: "Interventions prévues",
                  rows: data.planning.filter((x) => x.tech === r.id),
                })
              }
            >
              Interventions prévues
              <ChevronRight />
            </button>
          )}
          <label className="note">
            {item.compose
              ? "Brouillon"
              : prompt
                ? "Brouillon de relance"
                : "Note interne"}
            <textarea
              disabled={busy}
              value={draft}
              onChange={(e) => {
                edit(e.target.value);
                mark(false);
              }}
            />
          </label>
          {prompt && !draft && (
            <button
              className="link"
              onClick={() =>
                edit(
                  "Bonjour,\n\nSauf erreur, la facture " +
                    r.id +
                    " de " +
                    euros(r.amount) +
                    " TTC, arrivée à échéance le " +
                    day(r.due) +
                    ", reste à régler. Pourriez-vous nous confirmer la date de règlement prévue ?\n\nMerci,\nBrévane Froid & Cuisine",
                )
              }
            >
              Préparer une relance
              <FileText />
            </button>
          )}
          <button
            className="link"
            disabled={busy}
            onClick={async () => mark(await save(noteKey, draft))}
          >
            {saved
              ? "Enregistré"
              : remoteState
                ? "Enregistrer"
                : "Enregistrer localement"}
            <Check />
          </button>
          {item.compose && (
            <button
              className="ask"
              disabled={busy || !draft.trim()}
              onClick={async () => {
                if (await save("approved:" + noteKey, draft)) close();
              }}
            >
              Valider sans envoyer
            </button>
          )}
          <button className="ask" disabled={busy} onClick={() => toggle(r)}>
            {review[r.key + ":" + r.id] ? (
              <>
                <Undo2 />
                Annuler la revue
              </>
            ) : (
              <>
                <Check />
                Marquer comme examiné
              </>
            )}
          </button>
        </>
      )}
    </article>
  );
}
function CompanionPanel({ tasks, index, name, show, local }) {
  return (
    <>
      <h2>{name}</h2>
      {index === 0 && (
        <p>
          Je repère les retards de plus de 30 jours sans relance ni litige
          identifié, les écarts de facturation et les garanties encore ouvertes.
        </p>
      )}
      {index === 0 && (
        <div className="suggest">
          <button
            className="link"
            onClick={() =>
              show({
                title: "Relances prioritaires",
                rows: tasks[0].rows.slice(0, 5),
                summary:
                  "Les cinq plus gros montants TTC sans relance enregistrée. Vérifiez la réception du chantier avant toute demande.",
              })
            }
          >
            Quels clients relancer en premier ?<ChevronRight />
          </button>
          <button
            className="link"
            onClick={() =>
              show({
                title: "Garanties du 1 au 7 décembre",
                rows: tasks[2].rows.filter((r) => r.due <= "2026-12-07"),
                summary:
                  "Échéances de dépôt dans les sept prochains jours. Vérifiez le numéro de série et la preuve de remplacement.",
              })
            }
          >
            Quelles garanties expirent cette semaine ?<ChevronRight />
          </button>
          <button
            className="link"
            onClick={() =>
              show({
                title: "Retards à contrôler",
                rows: local.late.filter((r) => r.hold),
                summary:
                  "Ces factures correspondent à une réclamation ou à un écart de prix potentiel. Vérifiez le contrat avant de relancer.",
              })
            }
          >
            Quelles relances suspendre ?<ChevronRight />
          </button>
        </div>
      )}
      {tasks.map((t) => (
        <button key={t.title} className="link" onClick={() => show(t)}>
          {t.title} ({count(t.rows.length)})<ChevronRight />
        </button>
      ))}
    </>
  );
}
const root = createRoot(document.getElementById("root"));
root.render(<div className="loading">Chargement de Thermos…</div>);
loadWorkspace()
  .then((props) => root.render(<App {...props} />))
  .catch((e) => {
    console.error(e);
    root.render(
      <div className="loading">
        Données indisponibles.{" "}
        <button onClick={() => location.reload()}>Réessayer</button>
      </div>,
    );
  });
