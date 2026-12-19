from pathlib import Path
import csv, json, re, statistics as st
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta

out = Path(__file__).resolve().parent
data = out.parent / "data"


def read(p):
    with p.open(encoding="utf-8-sig", newline="") as f:
        if p.suffix == ".jsonl":
            return list(map(json.loads, f))
        return list(csv.DictReader(f, delimiter=";" if "_lyon" in p.name else ","))


tables = {
    p.stem: read(p)
    for p in sorted(data.glob("*/*.*"))
    if p.suffix in [".csv", ".jsonl"]
}
assert len(tables) == 20
# The names here follow the schema in alphabetical file order. Fail closed if a file changes.
assert (
    list(tables)
    == "devis contrats_maintenance clients_idf_sellsy clients_lyon_ebp factures_idf_sage factures_lyon_ebp interventions_idf interventions_lyon interventions_planifiees pieces_utilisees courriels teams parc_equipements planning_techniciens salaries catalogue_pieces garanties_constructeur stock_magasins stock_vehicules appels_aircall".split()
)
Q, C, X, Y, F, G, I, L, S, P, M, T, E, H, R, K, W, B, V, A = tables.values()


def hist(t, *fields):
    for k in fields:
        print(k, Counter(i[k] for i in t).most_common(15))


from functools import lru_cache


@lru_cache(None)
def d(s):
    if not s:
        return None
    s = s.split()[0][:10]
    if "/" in s:
        a, b, c = map(int, s.split("/"))
        return date(c + 2000 if c < 100 else c, b, a)
    return date.fromisoformat(s)


def n(s):
    return float("".join(s.split()).replace(",", ".")) if s else 0


end = d("2026-11-30")
year = d("2025-12-01")


def write(name, rows):
    with (out / (name + ".csv")).open("w", newline="") as f:
        csv.writer(f).writerows(rows)


def summary(rows):
    return len(rows), round(sum(rows), 2)


def idx(t, key):
    return {x[key]: x for x in t}


for meta in json.load(open(data / "SCHEMA.json"))["files"]:
    rows = tables[Path(meta["path"]).stem]
    assert len(rows) == meta["rows"]
    print(meta["path"], len(rows), set(rows[0]) - set(meta.get("columns_fr_to_en", {})))
ct = idx(C, "contrat_id")
eq = idx(E, "equipement_id")
cat = idx(K, "ref")


def active(c, t):
    return (
        c and d(c["date_debut"]) <= t and (not c["date_fin"] or d(c["date_fin"]) >= t)
    )


crm = {x["id_client"]: x["siret"].replace(" ", "") for x in X} | {
    x["Code"]: x["Siret"].replace(" ", "") for x in Y
}
print(
    "CRM",
    len(crm),
    Counter(Counter(filter(bool, crm.values())).values()),
    Counter(map(len, crm.values())),
)
# As-of reconstruction. Keep due dates separate from settlement dates.
inv = []
linked = {}
loose = defaultdict(list)
for i in F + G:
    if "numero" in i:
        id, t, c, _, kind, j, _, ht, _, gross, due, pay, r = i.values()
    else:
        id, t, c, kind, j, ht, gross, due, pay, r = i.values()
    t, due, pay = map(d, [t, due, pay])
    inv.append((id, t, c, kind.lower(), j, n(ht), n(gross), due, pay, int(r or 0)))
    if kind.lower() == "intervention":
        if j:
            linked[j] = (t, n(ht), id, c)
        else:
            loose[c].append((t, n(ht)))
print(
    "invoices",
    len(linked),
    sum(map(len, loose.values())),
    max(x[1] for x in inv),
    max(x[8] for x in inv if x[8]),
)
ar = [
    [
        "invoice",
        "issued",
        "client",
        "type",
        "job",
        "net",
        "gross",
        "due",
        "days_overdue",
        "reminders",
    ]
]
for id, t, c, k, j, h, g, u, p, r in inv:
    if t <= end and (not p or p > end):
        ar.append([id, t, c, k, j, h, g, u, (end - u).days, r])
ar[1:] = sorted(ar[1:], key=lambda x: -x[6])
for z in [
    ar[1:],
    [x for x in ar[1:] if x[8] > 0],
    [x for x in ar[1:] if x[8] > 30],
    [x for x in ar[1:] if x[8] > 90],
]:
    print(
        "AR",
        summary([x[6] for x in z]),
        "zero",
        summary([x[6] for x in z if not x[9]]),
        Counter(x[3] for x in z),
    )
print(
    "sales",
    summary([x[5] for x in inv if year <= x[1] <= end]),
    summary([x[5] for x in inv if x[1].year == 2026]),
)
for a in [30, 45]:
    z = [
        (x[8] - x[1]).days
        for x in inv
        if (x[7] - x[1]).days == a and x[8] and x[1] < d("2026-06-01")
    ]
    print(a, len(z), st.median(z) if z else "-", sum(i > 90 for i in z))
# Normalize job types, dates and durations across branches.
jobs = {}
parts = idx(P, "intervention_id")
print("parts", len(parts), sum(k.startswith("LY") for k in parts))
for x in I + L:
    if "intervention_id" in x:
        (
            j,
            r,
            _,
            c,
            e,
            k,
            p,
            _,
            tech,
            t,
            tr,
            m,
            s,
            v,
            _,
            note,
            report,
            contract,
            orig,
            _,
        ) = x.values()
    else:
        j, r, _, c, _, e, k, p, _, tech, t, m, s, v, note, _ = x.values()
        k = dict(
            zip(
                ["DEP", "RETOUR", "CTRL FLUIDE", "PREV", "INSTAL", "VISITE"],
                [
                    "depannage",
                    "revisite",
                    "controle_etancheite",
                    "preventive",
                    "installation",
                    "visite_devis",
                ],
            )
        )[k]
        tr = contract = orig = ""
        report = "Lyon"
        if "h" in m:
            h, b = m.split("h")
            m = int(h) * 60 + int(b or 0)
    s = s.lower().replace(" ", "_")
    v = v.replace(" ", "_")
    jobs[j] = (
        d(t),
        d(r),
        c,
        e,
        k,
        p,
        tech,
        int(tr or 0),
        int(m or 0),
        s,
        v,
        note,
        report,
        contract,
        orig,
    )
print(
    "jobs",
    len(jobs),
    len(set(linked) - jobs.keys()),
    sum(not x[0] for x in jobs.values()),
)
for site in ["app", "papier", "Lyon"]:
    z = [(j, x) for j, x in jobs.items() if x[12] == site]
    lag = [(linked[j][0] - x[0]).days for j, x in z if j in linked and x[0]]
    print(
        site,
        "lag",
        len(lag),
        st.median(lag),
        min(lag),
        max(lag),
        "ids",
        sum(x[3] in eq for j, x in z),
        "blank customer",
        sum(not x[2] for j, x in z),
    )
    print(Counter((x[4], x[10]) for j, x in z if x[9] == "terminee"))
print(
    "contract",
    Counter(
        (bool(x[13]), bool(eq.get(x[3], {}).get("contrat_id")))
        for x in jobs.values()
        if x[12] != "Lyon"
    ),
)
print("claims", Counter(x["ref_piece"].split("-")[0] for x in W))
print("contracts", Counter((x["reconduction"], x["statut"]) for x in C))
print("samples", [(x["objet"]) for x in M if x["boite"].startswith("compta@")][:12])
assert len(I) - len(set(tuple(x.values()) for x in I)) == len(I) + len(L) - len(jobs)
print(
    "exact duplicate",
    len(I) - len(set(tuple(x.values()) for x in I)),
    len(inv) - len(set(x[0] for x in inv)),
)
print(
    "bad times",
    sum(x[8] < 0 for x in jobs.values()),
    sum(x[7] < 0 for x in jobs.values()),
    sum(
        x["debut_intervention"] < x["date_demande"]
        for x in idx(I, "intervention_id").values()
    ),
)
print(
    "loose",
    Counter(c[:2] for c in loose for i in loose[c]),
    "orphan",
    sorted(set(linked) - jobs.keys())[:5],
)
print(
    "parts missing",
    len(parts.keys() - jobs.keys()),
    Counter(x["quantite"] for x in P),
    Counter(x["marque"] for x in K),
)
print("missing crm", sum(x[2] not in crm for x in jobs.values()))
print("disputes", Counter(x["objet"][:12] for x in M if "erreur" in x["objet"]))
print("expiry", Counter(x["date_fin"][:4] for x in C))
print("multi", Counter(Counter(x["client_ref"] for x in C).values()))
print(
    "Lyon initials",
    Counter(
        x["initiales"] for x in R if x["site"] == "Vénissieux" and x["niveau_technique"]
    ),
)
for site in [False, True]:
    z = [
        x for j, x in jobs.items() if j.startswith("LY") == site and year <= x[0] <= end
    ]
    b = [x for x in z if x[4] == "depannage" and x[9] == "terminee"]
    print(
        "TTM Lyon?",
        site,
        Counter(x[9] for x in z),
        Counter(x[10] for x in b),
        Counter(x[4] for x in z if x[9] == "terminee"),
    )
    for month in [(6, 7, 8), (1, 2, 3, 4, 5, 9, 10, 11, 12)]:
        print(
            "season",
            Counter(x[4] for x in z if x[0].month in month),
            Counter(x[9] for x in z if x[0].month in month and x[4] == "preventive"),
            Counter(x[0] > x[1] for x in b if x[5] == "P1" and x[0].month in month),
        )
    print(
        "return time",
        sum(x[7] for x in z if x[4] == "revisite" and x[9] == "terminee" and x[7] >= 0)
        / 60,
        sum(x[8] for x in z if x[4] == "revisite" and x[9] == "terminee" and x[8] > 0)
        / 60,
    )
print("van", sum(int(x["quantite"]) < int(x["quantite_cible_kit"]) for x in V))
kit = set(x["ref"] for x in V)
print(
    "stock",
    len(kit),
    sum(int(x["stock_gennevilliers"]) == 0 for x in B),
    sum(int(x["stock_venissieux"]) == 0 for x in B),
)
print(
    "returns",
    Counter(
        (a["ref_piece"] in kit, a["origine"])
        for j, a in parts.items()
        if j in jobs and jobs[j][4] == "revisite"
    ),
    Counter(
        a["ref_piece"]
        for j, a in parts.items()
        if j in jobs and jobs[j][4] == "revisite" and a["ref_piece"] not in kit
    ).most_common(10),
)
# Compare the five-day schedule to the roster and warehouse snapshot.
planner = {(x["date"], x["matricule"]): x["statut"] for x in H}
stock = idx(B, "ref")
print(
    "plan",
    Counter(planner.get((x["date_prevue"], x["technicien"])) for x in S),
    Counter(
        Counter(
            (x["date_prevue"], x["technicien"], x["creneau_prevu"]) for x in S
        ).values()
    ),
)
for x in S:
    x["local_qty"] = stock.get(x["piece_attendue"], {}).get(
        "stock_"
        + ("gennevilliers" if x["agence"] == "Gennevilliers" else "venissieux"),
        "",
    )
print(
    "waiting",
    Counter(
        (x["priorite"], bool(n(x["local_qty"])))
        for x in S
        if x["statut"] == "en_attente_piece"
    ),
)

for z in [
    A,
    [
        x
        for x in A
        if d(x["date_heure"]).weekday() == 0 and 8 <= int(x["date_heure"][11:13]) < 10
    ],
    [x for x in A if d(x["date_heure"]).month in (7, 8)],
]:
    print(
        "calls",
        len(z),
        Counter(x["decroche"] for x in z),
        Counter(x["motif"] for x in z if x["decroche"] == "oui"),
        sum(n(x["duree_s"]) for x in z if x["motif"] == "suivi_intervention") / 3600,
    )
print("schedule", Counter(x["date_prevue"] for x in S))
# Service pricing and manufacturer credit screens. No automatic postings.
unpriced = [
    [
        "invoice",
        "job",
        "client",
        "part",
        "note",
        "catalog_HT",
        "invoiced_HT",
        "plan",
        "service_date",
    ]
]
byclient = idx(C, "client_ref")
checks = [
    [
        "job",
        "date",
        "client",
        "branch",
        "type",
        "plan",
        "base_estimate_HT",
        "days_old",
        "possible_unlinked_invoice",
        "entry_date",
    ]
]
errors = {
    x["objet"].split()[1]
    for x in M
    if x["objet"].startswith("Facture LY-F") and x["objet"].endswith("— erreur")
}
excess = [
    [
        "invoice",
        "job",
        "client",
        "plan",
        "expected_HT",
        "invoiced_HT",
        "difference",
        "complaint",
    ]
]
matched = defaultdict(list)
ly = idx(L, "N° bon")
claims = idx(W, "intervention_id")
war = [
    [
        "job",
        "date",
        "equipment",
        "brand",
        "part",
        "potential_HT",
        "deadline",
        "filed_status",
    ]
]
for j, (
    t,
    r,
    c,
    e,
    k,
    p,
    tech,
    tr,
    m,
    s,
    v,
    note,
    report,
    contract,
    orig,
) in jobs.items():
    lyon = j.startswith("LY")
    a = eq.get(e)
    u = byclient.get(c)
    if a and a["client_ref"] == c and j in parts:
        part = cat[parts[j]["ref_piece"]]
        brand = a["marque"]
        start = d(a["date_mise_en_service"])
        if (
            start
            and start <= t
            and part["marque"] == brand
            and (t - start).days
            <= (730 if brand in ("Polarys", "Glacéo", "Vulcane") else 365)
            and s == "terminee"
        ):
            war.append(
                [
                    j,
                    t,
                    e,
                    brand,
                    part["ref"],
                    round(n(part["prix_achat_ht"]) + 65, 2),
                    t + timedelta(days=60),
                    claims.get(j, {}).get("statut", ""),
                ]
            )
    if s == "annulee" or k in ["installation", "visite_devis", "preventive"]:
        continue
    if lyon and active(u, t) and (not a or a["client_ref"] != c):
        continue
    if not lyon and active(u, t) and not contract and (not a or a["contrat_id"]):
        continue
    plan = (
        u["formule"]
        if active(u, t) and (a["contrat_id"] if lyon else contract)
        else "none"
    )
    flat, rate, fee = (69, 86, 135) if lyon else (79, 92, 145)
    price = 0
    if s == "client_absent":
        price = flat if plan == "none" and k != "revisite" else 0
    elif k == "controle_etancheite":
        price = fee if plan == "none" else 0
    else:
        if k == "depannage" and plan == "none":
            price += flat
        if plan == "none" or (plan == "Essentiel" and k == "depannage"):
            if m <= 0 or m > 480:
                continue
            price += max(2, (m + 29) // 30) * rate / 2
        # A single explicit catalogue code in a resolved Lyon report is secondary evidence.
        inferred = (
            set(re.findall(r"[A-Z]+-[A-Z]{3}-[0-9]{3}", note.upper())) & cat.keys()
        )
        inferred_price = 0
        if (
            lyon
            and plan != "Premium"
            and v == "resolu"
            and j not in parts
            and len(inferred) == 1
        ):
            ref = next(iter(inferred))
            if not ref.startswith("FLUID"):
                inferred_price = n(cat[ref]["prix_vente_ht"])
                price += inferred_price
        if j in parts and plan != "Premium":
            price += n(cat[parts[j]["ref_piece"]]["prix_vente_ht"]) * n(
                parts[j]["quantite"]
            )
    price = round(price, 2)
    if j in linked:
        if (
            lyon
            and s == "terminee"
            and inferred_price
            and round(price - linked[j][1], 2) == inferred_price
        ):
            unpriced.append(
                [linked[j][2], j, c, ref, note, inferred_price, linked[j][1], plan, t]
            )
        if lyon and plan != "none" and linked[j][1] > price:
            excess.append(
                [
                    linked[j][2],
                    j,
                    c,
                    plan,
                    price,
                    linked[j][1],
                    round(linked[j][1] - price, 2),
                    linked[j][2] in errors,
                ]
            )
        matched[report, plan].append(round(linked[j][1] - price, 2))
    elif price and t <= end:
        possible = any(t <= dt <= t + timedelta(days=90) for dt, h in loose[c])
        checks.append(
            [
                j,
                t,
                c,
                report,
                k,
                plan,
                price,
                (end - t).days,
                possible,
                ly[j]["Saisi le"] if lyon else "",
            ]
        )
write("billing_review", checks)
write("warranty_review", war)
for k, z in matched.items():
    print(k, len(z), Counter(z).most_common(3))
for site in ["app", "papier", "Lyon"]:
    for a, b in [(0, 6), (7, 42), (43, 364), (365, 999)]:
        z = [x for x in checks[1:] if x[3] == site and a <= x[7] <= b]
        print(
            site,
            a,
            summary([x[6] for x in z]),
            summary([x[6] for x in z if not x[8]]),
            Counter(x[4] for x in z if not x[8]),
        )
print(
    "warranty",
    len(war) - 1,
    Counter(x[-1] for x in war[1:]),
    summary([x[5] for x in war[1:] if not x[-1] and x[6] > end]),
    summary([x[5] for x in war[1:] if not x[-1] and x[1] >= year]),
)
print(
    "actual",
    sum(n(x["avoir_ht"]) for x in W),
    sum(n(x["montant_reclame_ht"]) for x in W if x["statut"] == "en attente"),
)
print("kit targets", Counter(x["quantite_cible_kit"] for x in V))
print(
    "same slots confirmed",
    Counter(
        Counter(
            (x["date_prevue"], x["technicien"], x["creneau_prevu"])
            for x in S
            if x["statut"] != "en_attente_piece"
        ).values()
    ),
)
for x in ["a_envoyer", "en_attente", "sans_reponse"]:
    print(x, summary([n(q["montant_ht"]) for q in Q if q["statut"] == x]))
for a, b in [(0, 2), (3, 6), (7, 999)]:
    z = [
        q
        for q in Q
        if q["date_envoi"]
        and d(q["date_demande"]) <= end - timedelta(days=60)
        and a <= (d(q["date_envoi"]) - d(q["date_demande"])).days <= b
    ]
    print(
        "quotes",
        a,
        summary([n(q["montant_ht"]) for q in z]),
        Counter(q["statut"] for q in z),
        Counter(q["statut"] for q in z if q["objet"] == "Remplacement équipement"),
        Counter(q["origine"] for q in z),
    )
for y in [2025, 2026]:
    z = [q for q in Q if q["date_envoi"] and d(q["date_demande"]).year == y]
    print(y, st.median((d(q["date_envoi"]) - d(q["date_demande"])).days for q in z))
ql = idx(Q, "intervention_liee")
print(
    "linked",
    len(ql),
    Counter(j in ql for j, x in jobs.items() if x[10] == "devis_a_faire"),
)
print("active", summary([n(x["prix_annuel_ht"]) for x in C if x["statut"] == "actif"]))
# Renewals are month-based in these files, including mid-month sales.
letters = defaultdict(list)
for x in M:
    match = re.search(r"CT-(?:IDF|LY)-\d+", x["objet"])
    if match and x["de"].startswith("contrats@"):
        letters[match[0]].append(d(x["date"]))
renew = [
    [
        "contract",
        "client",
        "anniversary",
        "annual_HT",
        "status",
        "outbound_in_prior_60d",
    ]
]
for x in C:
    if x["reconduction"] != "expresse":
        continue
    start = d(x["date_debut"])
    for y in [2024, 2025, 2026, 2027]:
        t = start.replace(year=y, day=1)
        if (
            year.replace(year=2024) <= t
            and y > start.year
            and t <= d("2027-02-01")
            and active(x, t - timedelta(days=1))
        ):
            sent = [i for i in letters[x["contrat_id"]] if 0 < (t - i).days <= 60]
            renew.append(
                [
                    x["contrat_id"],
                    x["client_ref"],
                    t,
                    n(x["prix_annuel_ht"]),
                    "upcoming"
                    if t > end
                    else "lapsed"
                    if x["date_fin"] and t > d(x["date_fin"])
                    else "continued",
                    min(sent) if sent else "",
                ]
            )
write("renewals", renew)
for k in ["lapsed", "continued", "upcoming"]:
    for a in [True, False]:
        z = [x for x in renew[1:] if x[4] == k and bool(x[5]) == a]
        print(
            k,
            a,
            summary([x[3] for x in z]),
            summary([x[3] for x in z if year <= x[2] <= end]),
            Counter(x[2].month for x in z) if k == "upcoming" else "",
        )
pm = Counter(
    x[2]
    for x in jobs.values()
    if x[4] == "preventive" and x[9] == "terminee" and year <= x[0] <= end
)
gap = [
    (1 + (x["formule"] != "Essentiel")) - pm[x["client_ref"]]
    for x in C
    if active(x, year) and active(x, end)
]
print("pm", Counter(gap))
pros = Counter(
    x[2]
    for x in jobs.values()
    if x[4] == "depannage"
    and x[9] == "terminee"
    and year <= x[0] <= end
    and not active(byclient.get(x[2]), end)
)
print("leads", sum(i >= 3 for i in pros.values()))
# Use the case memo and take the latest available dated inspection.
gwp = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397}
leaks = [
    [
        "equipment",
        "client",
        "site",
        "tonnes",
        "months",
        "last_check",
        "commissioned",
        "covered",
        "price_if_uncovered",
    ]
]
done = defaultdict(list)
for x in jobs.values():
    if x[4] == "controle_etancheite" and x[9] == "terminee" and x[3] in eq:
        done[x[3]].append(x[0])
for x in E:
    if x["fluide"] not in gwp:
        continue
    val = n(x["charge_kg"]) * gwp[x["fluide"]] / 1000
    if val <= 5:
        continue
    z = d(x["dernier_controle_etancheite"]) or d(x["date_mise_en_service"])
    if done[x["equipement_id"]]:
        z = max(done[x["equipement_id"]] + ([z] if z else []))
    months = 6 if val > 50 else 12
    if z and z < d("2026-05-30" if months == 6 else "2025-11-30"):
        covered = bool(active(ct.get(x["contrat_id"]), end))
        leaks.append(
            [
                x["equipement_id"],
                x["client_ref"],
                x["agence"],
                round(val, 3),
                months,
                x["dernier_controle_etancheite"],
                x["date_mise_en_service"],
                covered,
                0 if covered else (145 if x["agence"] == "Gennevilliers" else 135),
            ]
        )
write("inspection_review", leaks)
print(
    "inspection",
    Counter((x[7], bool(x[5])) for x in leaks[1:]),
    sum(x[8] for x in leaks[1:]),
)
print(
    "charge",
    Counter((x["agence"], bool(x["charge_kg"])) for x in E if x["fluide"] in gwp),
)
print(
    "premium P1",
    Counter(
        "negative"
        if x["debut_intervention"] < x["date_demande"]
        else (
            datetime.fromisoformat(x["debut_intervention"])
            - datetime.fromisoformat(x["date_demande"])
        ).total_seconds()
        > 14400
        for x in idx(I, "intervention_id").values()
        if x["priorite"] == "P1"
        and x["type"] == "depannage"
        and x["statut"] == "terminee"
        and ct.get(x["contrat_id"], {}).get("formule") == "Premium"
        and d(x["debut_intervention"]) >= year
    ),
)
print(
    "overage",
    [
        (k, summary([i for i in z if i > 0]))
        for k, z in matched.items()
        if k[0] == "Lyon"
    ],
)
print(
    "age",
    [
        (a, summary([x[6] for x in checks[1:] if not x[8] and a <= x[7] <= 42]))
        for a in (15, 21, 28, 35)
    ],
)
print(
    "adj", sum(x[1] > end for x in inv), sum(x[8] != None and x[8] > end for x in inv)
)
print(
    "duplicates",
    len(
        set(
            x["objet"]
            for x in M
            if x["objet"].endswith("— erreur") and x["objet"].startswith("Facture")
        )
    ),
)
write("overbilling_review", excess)
hold = errors | {x[0] for x in excess[1:]}
write(
    "open_invoices",
    [ar[0] + ["possible_dispute"]] + [x + [x[0] in hold] for x in ar[1:]],
)
print(
    "dispute overlap",
    sum(x[-1] for x in excess[1:]),
    summary([x[6] for x in ar[1:] if x[0] in hold and x[8] > 0]),
)
slots = Counter((x["date_prevue"], x["technicien"], x["creneau_prevu"]) for x in S)
for x in S:
    x["slot_count"] = slots[x["date_prevue"], x["technicien"], x["creneau_prevu"]]
write("dispatch", [list(S[0])] + [list(x.values()) for x in S])
print("upcoming", Counter((x[2], x[4]) for x in renew[1:] if x[2] >= end))
print(
    "lapse check",
    summary([n(x["prix_annuel_ht"]) for x in C if x["statut"].startswith("échu")]),
)
print(
    "AR clean",
    summary([x[6] for x in ar[1:] if x[0] not in hold and x[8] > 30 and x[9] == 0]),
    summary(
        [
            x[6]
            for x in ar[1:]
            if x[8] > 0 and x[3] in ("installation", "acompte", "vente_materiel")
        ]
    ),
)
print(
    "inspection unknown",
    sum(
        not x["date_mise_en_service"]
        and not x["dernier_controle_etancheite"]
        and x["fluide"] in gwp
        and n(x["charge_kg"]) * gwp[x["fluide"]] > 5000
        for x in E
    ),
)
print(
    "TTM quote",
    summary(
        [
            n(x["montant_ht"])
            for x in Q
            if year <= d(x["date_demande"]) <= end
            and x["date_envoi"]
            and (d(x["date_envoi"]) - d(x["date_demande"])).days >= 7
        ]
    ),
)
print(
    "stock kit",
    len({x["ref"] for x in V if n(x["quantite_cible_kit"])}),
    sum(not n(x["quantite"]) and n(x["quantite_cible_kit"]) > 0 for x in V),
)
print("lyon not entered", sum(not x["Saisi le"] for x in L))
print("SLA missing", sum(x["Type"] == "DEP" and not x["Prio"] for x in L))
print("time by site", Counter((x[12], x[9]) for x in jobs.values() if x[8] < 0))
print(
    "gaps",
    Counter(
        (x[12], x[4])
        for j, x in jobs.items()
        if x[9] == "terminee"
        and re.search(r"[A-Z]+-[A-Z]{3}-\d{3}", x[11].upper())
        and x[10] == "resolu"
        and j not in parts
    ),
)
print("unpaid as of", summary([x[6] for x in inv if not x[8]]))
print(
    "sale totals",
    [
        (k, round(sum(x[5] for x in inv if x[3] == k and year <= x[1] <= end)))
        for k in sorted(set(x[3] for x in inv))
    ],
)
print(
    "anniversary",
    Counter(x["dernier_renouvellement"][-2:] for x in C if x["dernier_renouvellement"]),
)
print(
    "AR bridge",
    summary([x[6] for x in inv if x[1] > end]),
    summary([x[6] for x in inv if x[8] and x[8] > end]),
)
print(
    "AR top10",
    sum(
        x[6] for x in sorted([x for x in ar[1:] if x[8] > 0], key=lambda x: -x[6])[:10]
    ),
)


def kitcheck():
    standard = {x["ref"] for x in V if n(x["quantite_cible_kit"])}
    print(
        "kit exact",
        Counter(
            a["ref_piece"] in standard
            for j, a in parts.items()
            if j in jobs and jobs[j][4] == "revisite"
        ),
    )


kitcheck()
print(
    "months",
    Counter(
        (x[0].month, x[4])
        for x in jobs.values()
        if year <= x[0] <= end and x[4] in ["depannage", "preventive"]
    ),
)
print(
    "billing age",
    [
        (
            site,
            summary(
                [
                    x[6]
                    for x in checks[1:]
                    if x[3] == site
                    and not x[8]
                    and 43 <= x[7] < 365
                    and x[5] == "none"
                    and x[1] >= d("2026-01-01")
                ]
            ),
        )
        for site in ("Lyon", "app")
    ],
)
print(
    "pending warrants",
    summary([x[5] for x in war[1:] if not x[-1] and x[6] > end and x[3] != "Inoxa"]),
)
print("miscode", Counter(x["famille"] for x in K if not x["marque"]))
print(
    "quote funnel",
    [
        (
            y,
            summary(
                [
                    n(x["montant_ht"])
                    for x in Q
                    if year <= d(x["date_demande"]) <= end and x["statut"] == y
                ]
            ),
        )
        for y in ["accepte", "sans_reponse"]
    ],
)
print(
    "dispatch example",
    [
        (x["planif_id"], x["piece_attendue"], x["local_qty"], x["slot_count"])
        for x in S
        if x["statut"] == "en_attente_piece"
        and x["priorite"] == "P1"
        and n(x["local_qty"])
    ],
)
print(
    "AR terms",
    [
        (a, summary([x[6] for x in ar[1:] if (x[7] - x[1]).days == a and x[8] > 0]))
        for a in (30, 45)
    ],
)
print("case disputes", excess[1:3])
print(
    "warranty missing",
    Counter(
        (jobs[j][3] in eq) if j in jobs else "missing"
        for j in claims
        if j not in {x[0] for x in war[1:]}
    ),
)
print(
    "Lyon work",
    Counter(
        (x["Etat"], x["Type"])
        for x in L
        if not x["Saisi le"] and d(x["Date interv"]) < end - timedelta(days=42)
    ),
)
print(
    "lyon lost",
    summary(
        [
            x[6]
            for x in checks[1:]
            if x[3] == "Lyon" and not x[8] and x[7] > 42 and not x[9]
        ]
    ),
)
print("future job", sum(x[0] > end for x in jobs.values()))
print(
    "parts in text",
    Counter(
        (j in linked, x[3] in eq)
        for j, x in jobs.items()
        if x[12] == "Lyon"
        and x[9] == "terminee"
        and re.search(r"[A-Z]+-[A-Z]{3}-\d{3}", x[11].upper())
        and x[10] == "resolu"
        and j not in parts
    ),
)
for q in Q:
    q["age_days"] = (end - d(q["date_demande"])).days
write(
    "quotes",
    [list(Q[0])]
    + [list(x.values()) for x in Q if x["statut"] in ("a_envoyer", "en_attente")],
)
write(
    "maintenance",
    [["contract", "client", "plan", "expected", "completed"]]
    + [
        [
            x["contrat_id"],
            x["client_ref"],
            x["formule"],
            1 + (x["formule"] != "Essentiel"),
            pm[x["client_ref"]],
        ]
        for x in C
        if active(x, year)
        and active(x, end)
        and pm[x["client_ref"]] < 1 + (x["formule"] != "Essentiel")
    ],
)
print(
    "new total",
    summary([x[6] for x in excess[1:]]),
    summary([x[6] for x in checks[1:] if not x[8] and 43 <= x[7] <= 364]),
)
print("war example", next(x for x in war[1:] if not x[-1] and x[6] > end))
print(
    "quote age",
    [
        (
            k,
            st.median(x["age_days"] for x in Q if x["statut"] == k),
            max(x["age_days"] for x in Q if x["statut"] == k),
        )
        for k in ("a_envoyer", "en_attente")
    ],
)
print(
    "duplicates-CRM",
    len(set(crm[x["id_client"]] for x in X) & set(crm[x["Code"]] for x in Y) - {""}),
)
print(
    "AR clean example",
    next(x for x in ar[1:] if x[0] not in hold and x[8] > 30 and x[9] == 0),
)
print("overdue terms", Counter((x[7] - x[1]).days for x in ar[1:] if x[8] > 0))
print(
    "yearly balance",
    [
        (a, summary([x[5] for x in inv if a <= x[1] < a.replace(year=a.year + 1)]))
        for a in [d("2024-12-01"), year]
    ],
)
write("parts_review", unpriced)
print(
    "unpriced",
    summary([x[5] for x in unpriced[1:]]),
    summary([x[5] for x in unpriced[1:] if x[-1] >= year]),
    Counter(x[7] for x in unpriced[1:]),
)
print(
    "cutoff",
    summary(
        [x[6] for x in checks[1:] if not x[8] and 43 <= x[7] <= 364 and x[3] == "Lyon"]
    ),
)
print("war", Counter(x[3] for x in war[1:] if not x[-1] and x[6] > end))
print(
    "invoice age",
    Counter(
        (
            a,
            sum(
                1
                for x in inv
                if x[8]
                and x[1] < d("2026-06-01")
                and (x[7] - x[1]).days == a
                and (x[8] - x[1]).days > 90
            ),
        )
        for a in [30, 45]
    ),
)
