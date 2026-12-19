export const end = "2026-12-01";
export const euros = (n, p = 2) =>
  n.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: p,
    maximumFractionDigits: p,
  });
export const count = (n) => n.toLocaleString("fr-FR");
export const sum = (rows) => rows.reduce((s, r) => s + r.amount, 0);
export const day = (s) =>
  new Date(s).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const fold = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export const titles = {
  overview: "Tableau de bord",
  invoices: "Factures",
  late: "Créances",
  alerts: "Anomalies",
  warranty: "Garanties",
  customers: "Clients",
  contracts: "Contrats",
  quotes: "Devis ouverts",
  planning: "Planning",
  map: "Carte",
  equipment: "Équipements",
  team: "Annuaire",
  techs: "Techniciens",
  messages: "Réception",
  sav: "Service client",
  billing: "Comptabilité",
};
export const fields = {
  name: "Nom",
  id: "Référence",
  site: "Site",
  issued: "Émission",
  due: "Échéance",
  amount: "Montant",
  status: "Statut",
  client: "Compte client",
  paid: "Règlement",
  reminders: "Relances",
  job: "Intervention",
  kind: "Type",
  net: "Montant HT",
  note: "Note",
  asset: "Équipement",
  date: "Date",
  slot: "Créneau",
  priority: "Priorité",
  tech: "Technicien",
  part: "Pièce",
  stock: "Stock local",
  slots: "RDV sur ce créneau",
  brand: "Marque",
  model: "Modèle",
  serial: "N° de série",
  contract: "Contrat",
  department: "Service",
  email: "E-mail",
  phone: "Téléphone",
  address: "Adresse",
  city: "Ville",
  segment: "Activité",
  siret: "SIRET",
  plan: "Formule",
  expected: "Attendu HT",
  billed: "Facturé HT",
  sender: "De",
  files: "Noms des pièces jointes",
  box: "Boîte",
  late: "Jours de retard",
};
export const columns = {
  invoices: ["name", "id", "site", "due", "status", "amount"],
  late: ["name", "id", "site", "due", "reminders", "amount"],
  alerts: ["name", "id", "kind", "billed", "amount"],
  warranty: ["name", "part", "due", "status", "amount"],
  customers: ["name", "id", "site", "city", "phone"],
  contracts: ["name", "kind", "date", "status", "amount"],
  quotes: ["name", "kind", "date", "status", "amount"],
  planning: ["name", "date", "slot", "tech", "priority", "status"],
  equipment: ["name", "id", "kind", "brand", "model"],
  team: ["name", "id", "site", "department", "kind"],
  messages: ["name", "sender", "box", "date"],
};
const terms = {
  en_attente: "En attente",
  a_envoyer: "À envoyer",
  en_attente_piece: "Attente pièce",
  planifiee: "Planifiée",
  en_cours: "En cours",
  depannage: "Dépannage",
  revisite: "Revisite",
  preventive: "Préventive",
  vente_materiel: "Vente de matériel",
  reparation: "Réparation",
};
export function prepare(data) {
  const clients = new Map(data.customers.map((r) => [r.id, r]));
  for (const [key, rows] of Object.entries(data))
    for (const r of rows) {
      const c = clients.get(r.client);
      if (c) {
        r.name = c.name;
        r.site = c.site;
      }
      r.key = key;
      if (r.kind) r.kind = terms[r.kind] || r.kind;
      if (r.status) r.status = terms[r.status] || r.status;
      if (key === "invoices") {
        r.late = r.paid
          ? 0
          : Math.max(0, (Date.parse(end) - Date.parse(r.due)) / 86400000);
        r.status =
          r.issued > end
            ? "Émission future"
            : r.paid
              ? "Payée"
              : r.hold
                ? "À vérifier"
                : r.late
                  ? "En retard"
                  : "En attente";
      }
      r.search = fold(
        [
          r.name,
          r.id,
          r.client,
          r.part,
          r.kind,
          r.brand,
          r.model,
          r.job,
          r.tech,
          r.email,
          r.sender,
          r.city,
          r.siret,
          r.department,
          r.status,
          r.asset,
          r.serial,
          r.phone,
        ].join(" "),
      );
    }
  data.invoices.sort(
    (a, b) => b.issued.localeCompare(a.issued) || b.amount - a.amount,
  );
  data.late = data.invoices
    .filter((r) => r.late)
    .sort((a, b) => b.amount - a.amount);
  data.warranty.sort(
    (a, b) =>
      Number(b.status === "À vérifier") - Number(a.status === "À vérifier") ||
      a.due.localeCompare(b.due),
  );
  data.alerts.sort((a, b) => b.amount - a.amount);
  data.techs = data.team.filter((r) =>
    r.kind.toLowerCase().includes("technicien"),
  );
  data.sav = data.messages.filter((r) => r.box.startsWith("sav"));
  data.billing = data.messages.filter((r) => r.box.startsWith("compta"));
  return data;
}
