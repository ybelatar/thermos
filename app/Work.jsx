import React from "react";
import { euros, count, day } from "./model";
import { online } from "./api";
export const actions = ["À décider", "À valider", "Confié aux agents"];
const messages = [
  "Vérifiez les écarts de facturation avant de relancer les clients. Les factures en litige potentiel sont écartées des relances.",
  "Suivez les devis ouverts et complétez les fiches clients avant de préparer une offre.",
  "Comparez les créneaux occupés et les pièces attendues avant de modifier une tournée.",
  "Vérifiez les affectations du planning et retrouvez les techniciens disponibles dans l’annuaire.",
  "Consultez les derniers courriels des deux agences. Seuls les noms des pièces jointes sont disponibles.",
];
const labels = [
  "Relance",
  "Suivi commercial",
  "Planification",
  "Affectation",
  "Réponse",
];
export function suggestion(r, index) {
  return [
    () =>
      "Bonjour,\n\nSauf erreur, la facture " +
      r.id +
      " de " +
      euros(r.amount) +
      " TTC, arrivée à échéance le " +
      day(r.due) +
      ", reste à régler. Pourriez-vous nous confirmer la date de règlement prévue ?\n\nBrévane Froid & Cuisine",
    () =>
      "Bonjour,\n\nJe reviens vers vous au sujet du devis " +
      r.id +
      " du " +
      day(r.date) +
      " pour un montant de " +
      euros(r.amount) +
      " HT. Avez-vous besoin de précisions ?",
    () =>
      "Vérifier la disponibilité de " +
      r.tech +
      " le " +
      day(r.date) +
      " de " +
      r.slot +
      " pour " +
      r.name +
      " avant de confirmer l’intervention " +
      r.id +
      ".",
    () =>
      "Confirmer avec " +
      r.tech +
      " le créneau du " +
      day(r.date) +
      " à " +
      r.slot +
      " pour " +
      r.name +
      " (" +
      r.id +
      ").",
    () =>
      "Bonjour,\n\nNous avons bien reçu votre message « " +
      r.name +
      " ». Pouvez-vous confirmer la référence du dossier concerné ?\n\nBrévane Froid & Cuisine",
  ][index]();
}
export const draftKey = (index, r) =>
  "draft:" + index + ":" + r.key + ":" + r.id;
function context(r) {
  switch (r.key) {
    case "invoices":
      return (
        "Échéance du " +
        day(r.due) +
        " · " +
        r.late +
        " jours de retard · Aucune relance enregistrée"
      );
    case "alerts":
      return (
        r.kind +
        " · " +
        euros(r.billed) +
        " HT facturés. Vérifiez le rapport et le contrat avant correction."
      );
    case "warranty":
      return (
        r.brand + " · " + r.part + " · Date limite de dépôt le " + day(r.due)
      );
    case "planning":
      return (
        day(r.date) +
        " · " +
        r.slot +
        " · " +
        r.tech +
        " · " +
        r.slots +
        " rendez-vous sur ce créneau"
      );
    case "messages":
      return r.sender + " · " + day(r.date);
    case "quotes":
      return r.kind + " · " + day(r.date);
    default:
      return [r.kind, r.city, r.site].filter(Boolean).join(" · ");
  }
}
export function Work({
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
}) {
  const scope =
    index === 4
      ? "Paris et Lyon"
      : site === "Tous les sites"
        ? "Paris et Lyon"
        : site;
  const heads = [
    "Ces dossiers demandent votre avis.",
    "Vérifiez les brouillons avant validation.",
    "Choisissez les contrôles à suivre.",
  ];
  return (
    <div className="work">
      <section>
        <div className="kicker">
          {actions[page]} · {scope}
        </div>
        <h1>{heads[page]}</h1>
        {page === 0 &&
          decisions.map(({ r, title }) => (
            <div className="decision" key={r.key + r.id}>
              <div className="subject">
                <i />
                {r.name || r.id}
                <b>
                  {r.amount != null ? euros(r.amount) : r.priority || r.site}
                </b>
              </div>
              <p>
                {title} · {context(r)}
              </p>
              <div className="refs">
                <button onClick={() => show({ r })}>Examiner</button>
                <code>{r.id}</code>
              </div>
            </div>
          ))}
        {page === 1 &&
          drafts.map((r) => (
            <div className="decision validation" key={r.key + r.id}>
              <div className="subject">
                {labels[index]} · {r.name || r.id}
              </div>
              <p>{state[draftKey(index, r)] ?? suggestion(r, index)}</p>
              <div className="refs">
                <button onClick={() => show({ r, compose: true })}>
                  Relire et valider
                </button>
                <code>{r.id}</code>
              </div>
            </div>
          ))}
        {((page === 0 && !decisions.length) ||
          (page === 1 && !drafts.length)) && (
          <p>Aucun dossier en attente pour ce périmètre.</p>
        )}
        {page === 2 && (
          <>
            <p>
              Les contrôles sélectionnés apparaissent en priorité dans « À
              décider ». Aucun envoi automatique.
            </p>
            {tasks.map((t, i) => (
              <div className="routine" key={t.title}>
                <button onClick={() => show(t)}>
                  {t.title} · {count(t.rows.length)}
                </button>
                <button
                  role="switch"
                  aria-label={t.title}
                  aria-checked={!!state[routineKey(i)]}
                  disabled={busy}
                  onClick={() => save(routineKey(i), !state[routineKey(i)])}
                >
                  <i />
                </button>
              </div>
            ))}
          </>
        )}
      </section>
      <aside>
        <h2>
          <i />
          {name}
        </h2>
        <p>{messages[index]}</p>
        {tasks.map((t) => (
          <button key={t.title} onClick={() => show(t)}>
            {t.title}
            <b>{count(t.rows.length)}</b>
          </button>
        ))}
        <button className="consult" onClick={() => show({ mode: "assistant" })}>
          Consulter {name}
        </button>
        <small>
          {online ? "Espace connecté" : "Démonstration locale"} · Aucun envoi
        </small>
      </aside>
    </div>
  );
}
