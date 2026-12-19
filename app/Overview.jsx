import React, { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { euros, count, sum } from "./model";
const ranges = [
  ["Non échu", 0, "#a8c3da"],
  ["1 à 30 jours", 30, "#cfd6d8"],
  ["31 à 60 jours", 60, "#e7c48e"],
  ["61 à 90 jours", 90, "#dc9a52"],
  ["91 à 180 jours", 180, "#c86f36"],
  ["Plus de 180 jours", Infinity, "#a8401f"],
];
const byAmount = (a, b) => b.amount - a.amount;
const percent = (part, total) =>
  (total ? (part / total) * 100 : 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  }) + " %";
export default function Overview({ rows, show }) {
  const { open, buckets, silent, debtors } = useMemo(() => {
    const open = rows.filter((r) => !r.paid);
    const buckets = ranges.map(([label, max, color]) => ({
      label,
      color,
      rows: [],
      max,
    }));
    for (const r of open) buckets.find((b) => r.late <= b.max).rows.push(r);
    for (const b of buckets) {
      b.rows.sort(byAmount);
      b.value = sum(b.rows);
    }
    const silent = open
      .filter((r) => r.late > 30 && !r.reminders)
      .sort(byAmount);
    const groups = new Map();
    for (const r of open)
      if (r.late > 0) {
        const k = r.client || r.name;
        const d = groups.get(k) || { name: r.name, rows: [], late: 0 };
        d.rows.push(r);
        d.late = Math.max(d.late, r.late);
        groups.set(k, d);
      }
    const debtors = [...groups.values()]
      .map((d) => ({ ...d, amount: sum(d.rows), rows: d.rows.sort(byAmount) }))
      .sort(byAmount)
      .slice(0, 5);
    return { open, buckets, silent, debtors };
  }, [rows]);
  const total = sum(open);
  return (
    <div className="ledger">
      <section className="card aging">
        <h2>
          Créances par ancienneté <span>TTC au 01/12/2026</span>
        </h2>
        <div className="spread" aria-hidden="true">
          {buckets.map(
            (b) =>
              b.value > 0 && (
                <i
                  key={b.label}
                  style={{ flexGrow: b.value, background: b.color }}
                />
              ),
          )}
        </div>
        {buckets.map((b) => (
          <button
            key={b.label}
            className="link"
            disabled={!b.rows.length}
            onClick={() =>
              show({
                title: "Créances · " + b.label,
                rows: b.rows,
                summary:
                  "Factures non réglées au 1er décembre 2026, classées par montant TTC.",
              })
            }
          >
            <i className="swatch" style={{ background: b.color }} />
            <span>
              {b.label}
              <small>
                {count(b.rows.length)} factures · {percent(b.value, total)} de
                l’encours
              </small>
            </span>
            <strong>{euros(b.value, 0)}</strong>
            <ChevronRight />
          </button>
        ))}
        {silent.length > 0 && (
          <button
            className="notice"
            onClick={() =>
              show({
                title: "Échues sans relance",
                rows: silent,
                summary:
                  "Factures échues depuis plus de 30 jours sans relance enregistrée. Vérifiez les litiges potentiels avant de relancer.",
              })
            }
          >
            {count(silent.length)} factures échues depuis plus de 30 jours, pour{" "}
            {euros(sum(silent), 0)}, n’ont reçu aucune relance.
            <ChevronRight />
          </button>
        )}
      </section>
      <section className="card debtors">
        <h2>
          Débiteurs les plus exposés <span>Échu TTC</span>
        </h2>
        {debtors.map((d) => (
          <button
            key={d.name + d.rows[0].id}
            className="link"
            onClick={() =>
              show({
                title: d.name,
                rows: d.rows,
                summary:
                  "Factures échues de ce client. Ouvrez une facture pour préparer une relance ou consulter la fiche client.",
              })
            }
          >
            <span>
              {d.name}
              <small>
                {count(d.rows.length)}{" "}
                {d.rows.length > 1 ? "factures échues" : "facture échue"} ·
                jusqu’à {count(d.late)} j de retard
              </small>
            </span>
            <strong>{euros(d.amount, 0)}</strong>
            <ChevronRight />
          </button>
        ))}
        {!debtors.length && (
          <p className="empty">Aucune facture échue pour ce périmètre.</p>
        )}
      </section>
    </div>
  );
}
