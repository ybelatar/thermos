import React, { useState, useMemo, useEffect } from "react";
import {
  ChevronDown,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { sum, euros, day } from "./model";
const iso = (month) =>
  new Date(Date.UTC(2026, month, 1)).toISOString().slice(0, 10);
const monthName = (m) =>
  new Date(iso(m)).toLocaleDateString("fr-FR", {
    month: "short",
    timeZone: "UTC",
  });
const path = (pts) =>
  pts.reduce((s, [x, y], i) => {
    if (!i) return "M0 " + y;
    const [px, py] = pts[i - 1],
      mx = (px + x) / 2;
    return s + " C" + mx + " " + py + " " + mx + " " + y + " " + x + " " + y;
  }, "");
export default function Chart({ rows, show }) {
  const [length, setLength] = useState(6),
    [focus, set] = useState(null);
  const [compact, resize] = useState(innerWidth < 970);
  useEffect(() => {
    const onResize = () => {
      set(null);
      resize(innerWidth < 970);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const { points, prev, total, change, max } = useMemo(() => {
    const buckets = compact
      ? length === 12
        ? 1
        : length === 6
          ? 1
          : length === 1
            ? 5
            : 2
      : length === 12
        ? 2
        : length === 1
          ? 10
          : 4;
    function period(start) {
      const list = Array.from({ length: length * buckets }, (_, i) => {
        const m = start + Math.floor(i / buckets);
        const days = (Date.parse(iso(m + 1)) - Date.parse(iso(m))) / 86400000;
        const stamp = (j) =>
          new Date(
            Date.parse(iso(m)) + 86400000 * Math.floor((days * j) / buckets),
          )
            .toISOString()
            .slice(0, 10);
        return {
          start: stamp(i % buckets),
          end: stamp((i % buckets) + 1),
          rows: [],
          label: length === 1 ? stamp(i % buckets).slice(8) : monthName(m),
        };
      });
      for (const r of rows)
        if (r.paid >= iso(start) && r.paid < iso(start + length))
          list.find((b) => b.start <= r.paid && r.paid < b.end).rows.push(r);
      return list.map((b) => ({ ...b, value: sum(b.rows) }));
    }
    const points = period(11 - length),
      prev = period(11 - 2 * length);
    const total = points.reduce((s, b) => s + b.value, 0),
      past = prev.reduce((s, b) => s + b.value, 0);
    const peak = Math.max(...points.concat(prev).map((b) => b.value));
    const step = peak > 800000 ? 100000 : 25000;
    const max = Math.ceil(peak / (step * 4)) * step * 4 || 1000;
    return {
      points,
      prev,
      total,
      change: past ? (total / past - 1) * 100 : null,
      max,
    };
  }, [rows, length, compact]);
  const xy = points.map((b, i) => [
    (i * 800) / (points.length - 1),
    180 * (1 - b.value / max),
  ]);
  const line = path(xy);
  const i =
      focus === null || focus >= points.length ? points.length - 1 : focus,
    b = points[i],
    left = xy[i][0] / 8 + "%",
    top = xy[i][1] / 1.8 + "%";
  const select = (j) =>
    show({
      title:
        "Encaissements du " +
        day(points[j].start) +
        " au " +
        day(new Date(Date.parse(points[j].end) - 86400000)),
      rows: points[j].rows,
    });
  return (
    <section className="chart card">
      <div className="line">
        <h2>
          Encaissements <span>TTC</span>
        </h2>
        <label className="select">
          <CalendarDays />
          {length === 1 ? "Novembre 2026" : length + " derniers mois"}
          <ChevronDown />
          <select
            aria-label="Période"
            value={length}
            onChange={(e) => {
              setLength(+e.target.value);
              set(null);
            }}
          >
            {[1, 3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "Novembre 2026" : n + " derniers mois"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="figure">
        {euros(total, 0)}{" "}
        {change !== null && (
          <span
            className={change < 0 ? "negative" : ""}
            title="Variation par rapport à la période précédente"
          >
            {change < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
            {Math.abs(change).toFixed(1).replace(".", ",")} %
          </span>
        )}
      </div>
      <div className="legend">
        <span>
          {length === 1
            ? "Novembre 2026"
            : monthName(11 - length) +
              " " +
              iso(11 - length).slice(0, 4) +
              " – nov. 2026"}
        </span>
        <span>Période précédente</span>
      </div>
      <div className="plot">
        {[4, 3, 2, 1, 0].map((t) => (
          <div key={t} className="gridline" style={{ top: (4 - t) * 25 + "%" }}>
            <small>
              {t ? ((max * t) / 4000).toLocaleString("fr-FR") + " k€" : "0 €"}
            </small>
          </div>
        ))}
        <svg
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#468bff" stopOpacity=".4" />
              <stop offset="1" stopColor="#468bff" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path
            d={path(prev.map((b, j) => [xy[j][0], 180 * (1 - b.value / max)]))}
            fill="none"
            stroke="#a3b2cc"
            strokeDasharray="5 6"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path d={line + " L800 180 H0Z"} fill="url(#wash)" />
          <path
            d={line}
            stroke="#3478fa"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        {points.map((p, j) => (
          <React.Fragment key={j}>
            {j %
              (compact
                ? length === 12
                  ? 2
                  : 1
                : length === 1
                  ? 2
                  : length === 12
                    ? 4
                    : length === 3
                      ? 2
                      : 4) ===
              0 && (
              <small
                className="month"
                style={{
                  left:
                    ((compact || length === 1
                      ? j
                      : j + (length === 12 ? 1.5 : length === 3 ? 0.5 : 1.5)) *
                      100) /
                      (points.length - 1) +
                    "%",
                }}
              >
                {length === 1
                  ? p.label + " nov."
                  : length === 3
                    ? p.start.slice(8) + " " + p.label
                    : p.label}
              </small>
            )}
            <button
              aria-label={day(p.start) + " · " + euros(p.value)}
              className="point"
              style={{
                left:
                  ((j === 0 ? 0.25 : j === points.length - 1 ? j - 0.25 : j) *
                    100) /
                    (points.length - 1) +
                  "%",
                width:
                  (j === 0 || j === points.length - 1 ? 50 : 100) /
                    (points.length - 1) +
                  "%",
              }}
              onMouseEnter={() => set(j)}
              onMouseLeave={() => set(null)}
              onFocus={() => set(j)}
              onBlur={() => set(null)}
              onClick={() => select(j)}
            />
          </React.Fragment>
        ))}
        <i className="dot" style={{ left, top }} />
        {focus !== null && (
          <div
            className="tip"
            style={{ left: "clamp(55px," + left + ",100% - 55px)", top }}
          >
            {day(b.start)}
            <br />
            <strong>{euros(b.value)}</strong>
          </div>
        )}
      </div>
      <div className="balances">
        {[
          ["À encaisser", rows.filter((r) => !r.paid)],
          ["En retard", rows.filter((r) => r.late)],
          ["Litiges potentiels", rows.filter((r) => r.hold)],
        ].map(([title, list]) => (
          <button key={title} onClick={() => show({ title, rows: list })}>
            <span>
              {title}
              <ArrowUpRight />
            </span>
            <strong>{euros(sum(list), 0)}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
