import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Play, Pause, Route } from "lucide-react";
import geo from "./geo.json";
import { day, end } from "./model";

// Client addresses geocoded once with the Base Adresse Nationale
// (scripts/geocode_planning.py). The export has no GPS: a technician's
// position is the client site of the job the schedule gives them.
const slots = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"];
const depots = {
  Paris: { name: "Agence de Gennevilliers", at: [48.9333, 2.3036] },
  Lyon: { name: "Agence de Vénissieux", at: [45.6975, 4.8867] },
};
const tone = { "En cours": "live", Planifiée: "plan", "Attente pièce": "wait" };
const initials = (name) => {
  const [first = "", ...rest] = name.split(" ");
  return (first[0] + rest.join(" ").slice(0, 2)).toUpperCase();
};
function pin(className, label) {
  const el = document.createElement("span");
  el.className = "pin " + className;
  el.textContent = label;
  return L.divIcon({ className: "", html: el, iconSize: [30, 30], iconAnchor: [15, 15] });
}
function tip(lines) {
  const el = document.createElement("div");
  for (const [i, s] of lines.entries()) {
    const line = document.createElement(i ? "span" : "b");
    line.textContent = s;
    el.append(line);
  }
  return el;
}

function Pane({ place, week, jobs, slot, focus, setFocus, people, show }) {
  const box = useRef(),
    layer = useRef(),
    map = useRef();
  useEffect(() => {
    const m = L.map(box.current, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    const points = week.map((r) => geo[r.client]).filter(Boolean);
    const bounds = L.latLngBounds([
      ...points.map((p) => [p[0], p[1]]),
      depots[place].at,
    ]).pad(0.04);
    m.fitBounds(bounds);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    let fitted = false;
    const watch = new ResizeObserver(() => {
      m.invalidateSize();
      if (!fitted && box.current.clientHeight) {
        fitted = true;
        m.fitBounds(bounds);
      }
    });
    watch.observe(box.current);
    return () => {
      watch.disconnect();
      m.remove();
    };
  }, [place, week]);
  useEffect(() => {
    const g = layer.current;
    g.clearLayers();
    const depot = depots[place];
    L.marker(depot.at, {
      icon: pin("depot", "⌂"),
      title: depot.name,
      zIndexOffset: -100,
    })
      .bindTooltip(tip([depot.name, "Position de la commune, adresse absente de l’export"]))
      .addTo(g);
    if (focus) {
      const path = jobs
        .filter((r) => r.tech === focus && geo[r.client])
        .sort((a, b) => a.slot.localeCompare(b.slot))
        .map((r) => geo[r.client].slice(0, 2));
      if (path.length)
        L.polyline([depot.at, ...path], { className: "route" }).addTo(g);
    }
    for (const r of jobs) {
      const p = geo[r.client];
      if (!p) continue;
      const now = !slot || r.slot === slot;
      const who = people.get(r.tech) || r.tech;
      L.marker([p[0], p[1]], {
        icon: pin(
          [tone[r.status], now ? "" : "dim", focus === r.tech ? "focus" : ""].join(" "),
          initials(who),
        ),
        title: r.name + " · " + who,
        zIndexOffset: now ? 1000 : 0,
        keyboard: true,
      })
        .bindTooltip(
          tip([
            r.name,
            r.slot + " · " + r.status + " · " + r.priority,
            who + " · " + r.kind,
            p[2] < 0.5 ? "Adresse localisée approximativement" : "",
          ].filter(Boolean)),
        )
        .on("click", () => show({ r }))
        .addTo(g);
    }
  }, [place, jobs, slot, focus, people, show]);
  const current = jobs.filter((r) => !slot || r.slot === slot);
  const crews = [...new Set(current.map((r) => r.tech))]
    .map((id) => ({
      id,
      name: people.get(id) || id,
      jobs: jobs
        .filter((r) => r.tech === id)
        .sort((a, b) => a.slot.localeCompare(b.slot)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const lost = current.filter((r) => !geo[r.client]).length;
  return (
    <section className="pane">
      <header>
        <h2>{place === "Paris" ? "Paris · Gennevilliers" : "Lyon · Vénissieux"}</h2>
        <small>
          {current.length} intervention{current.length > 1 ? "s" : ""} ·{" "}
          {current.filter((r) => r.status === "En cours").length} en cours ·{" "}
          {crews.length} technicien{crews.length > 1 ? "s" : ""}
          {lost ? " · " + lost + " adresse non localisée" : ""}
        </small>
      </header>
      <div className="mapBox" ref={box} />
      <ul className="crew">
        {crews.length ? (
          crews.map((c) => {
            const here = c.jobs.find((r) => !slot || r.slot === slot);
            return (
              <li key={c.id} aria-current={focus === c.id || undefined}>
                <button
                  className="who"
                  title="Afficher la tournée du jour"
                  onClick={() => setFocus(focus === c.id ? null : c.id)}
                >
                  <span className={"pin " + tone[here.status]}>{initials(c.name)}</span>
                  <span>
                    {c.name}
                    <small>
                      {here.status === "En cours" ? "En intervention" : here.status} ·{" "}
                      {c.jobs.length} RDV ce jour
                    </small>
                  </span>
                  <Route />
                </button>
                <button className="job" onClick={() => show({ r: here })}>
                  {here.slot} · {here.name}
                </button>
              </li>
            );
          })
        ) : (
          <li className="none">Aucun technicien planifié sur ce créneau.</li>
        )}
      </ul>
    </section>
  );
}

export default function Fleet({ rows, team, site, show }) {
  const days = useMemo(() => [...new Set(rows.map((r) => r.date))].sort(), [rows]);
  const [step, setStep] = useState({ date: days.includes(end) ? end : days[0], slot: null });
  const [playing, play] = useState(false);
  const [focus, setFocus] = useState(null);
  const people = useMemo(() => new Map(team.map((t) => [t.id, t.name])), [team]);
  const places = site === "Tous les sites" ? ["Paris", "Lyon"] : [site];
  const weeks = useMemo(
    () => Object.fromEntries(["Paris", "Lyon"].map((p) => [p, rows.filter((r) => r.site === p)])),
    [rows],
  );
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setStep((s) => {
          const i = slots.indexOf(s.slot);
          if (i < slots.length - 1) return { ...s, slot: slots[i + 1] };
          const d = days.indexOf(s.date);
          if (d < days.length - 1) return { date: days[d + 1], slot: slots[0] };
          play(false);
          return s;
        }),
      1800,
    );
    return () => clearInterval(timer);
  }, [playing, days]);
  const pick = (next) => {
    play(false);
    setStep((s) => ({ ...s, ...next }));
  };
  return (
    <div className="fleet">
      <div className="fleetBar">
        <div className="scope" role="group" aria-label="Jour">
          {days.map((d) => (
            <button key={d} aria-pressed={step.date === d} onClick={() => pick({ date: d })}>
              {day(d).replace(/ 2026$/, "")}
            </button>
          ))}
        </div>
        <div className="scope" role="group" aria-label="Créneau">
          <button aria-pressed={!step.slot} onClick={() => pick({ slot: null })}>
            Journée
          </button>
          {slots.map((s) => (
            <button key={s} aria-pressed={step.slot === s} onClick={() => pick({ slot: s })}>
              {s.replace("-", "–")}
            </button>
          ))}
        </div>
        <button
          className="play"
          onClick={() => {
            if (!playing && !step.slot) setStep((s) => ({ ...s, slot: slots[0] }));
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Rejouer les tournées"}
        </button>
        <p className="legend">
          <span className="pin live" /> En cours
          <span className="pin plan" /> Planifiée
          <span className="pin wait" /> Attente pièce
          <span className="pin depot">⌂</span> Agence
        </p>
      </div>
      <div className={"panes n" + places.length}>
        {places.map((p) => (
          <Pane
            key={p}
            place={p}
            week={weeks[p]}
            jobs={weeks[p].filter((r) => r.date === step.date)}
            slot={step.slot}
            {...{ focus, setFocus, people, show }}
          />
        ))}
      </div>
      <p className="note">
        L’export ne contient aucune position GPS. Chaque technicien est placé chez le client de
        son rendez-vous au planning du 1er au 5 décembre 2026 (statuts au 1er décembre). Adresses
        clients géocodées avec la Base Adresse Nationale.
      </p>
    </div>
  );
}
