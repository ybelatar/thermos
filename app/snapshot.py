"""Static presentation snapshot only. No database or service."""

import gzip, csv, json, datetime as dt
from pathlib import Path

root = Path(__file__).resolve().parent


def read(name, sep=","):
    with (root.parent / (name + ".csv")).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f, delimiter=sep))[1:]


def date(s):
    if not s or "-" in s:
        return s
    d, m, y = s.split("/")
    return f"{int(y) % 100 + 2000}-{m}-{d}"


def num(s):
    return float("".join(s.split()).replace(",", "."))


def site(id):
    return "Lyon" if id.startswith("411") else "Paris"


D = {}
clients = {}
for a in read("data/crm/clients_idf_sellsy"):
    clients[a[0]] = dict(
        id=a[0],
        name=a[1],
        address=a[4],
        city=a[6],
        site="Paris",
        phone=a[9],
        email=a[10],
        segment=a[3],
        siret=a[7],
    )
for a in read("data/crm/clients_lyon_ebp", ";"):
    clients[a[0]] = dict(
        id=a[0],
        name=a[1],
        address=a[2],
        city=a[4],
        site="Lyon",
        phone=a[5],
        segment=a[7].capitalize(),
        siret=a[6].replace(" ", ""),
    )
D["customers"] = list(clients.values())
D["invoices"] = []
end = "2026-11-30"
holds = {a[0] for a in read("audit/open_invoices") if a[-1] == "True"}
for a in read("data/finance/factures_idf_sage") + read(
    "data/finance/factures_lyon_ebp", ";"
):
    label = a[3] if len(a) == 13 else ""
    if len(a) == 13:
        del a[8], a[6], a[3]
    i, t, c, k, j, h, g, u, p, r = a
    D["invoices"].append(
        dict(
            id=i,
            name=label or "Client à identifier",
            site="Lyon" if i.startswith("LY") else "Paris",
            client=c,
            issued=date(t),
            kind=k.lower(),
            job=j,
            net=num(h),
            amount=num(g),
            due=date(u),
            paid=date(p),
            reminders=int(r or 0),
            hold=i in holds,
        )
    )
D["planning"] = [
    dict(
        id=a[0],
        date=a[1],
        slot=a[2],
        client=a[4],
        asset=a[6],
        kind=a[7],
        priority=a[8],
        tech=a[9],
        status=a[10],
        part=a[11],
        job=a[12],
        note=a[13],
        stock=a[14],
        slots=int(a[15]),
    )
    for a in read("audit/dispatch")
]
D["equipment"] = [
    dict(
        id=a[0],
        client=a[1],
        kind=a[3],
        brand=a[4],
        model=a[5],
        serial=a[6],
        contract=a[11],
    )
    for a in read("data/parc/parc_equipements")
]
D["contracts"] = [
    dict(id=a[0], client=a[1], kind=a[2], date=a[3], amount=num(a[5]), status=a[8])
    for a in read("data/contrats/contrats_maintenance")
]
D["team"] = [
    dict(
        id=a[0],
        name=a[1] + " " + a[2],
        kind=a[4],
        department=a[5],
        site="Paris" if a[6] == "Gennevilliers" else "Lyon",
        email=a[-1],
    )
    for a in read("data/rh/salaries")
    if not a[9]
]
D["alerts"] = [
    dict(
        id=a[0],
        job=a[1],
        client=a[2],
        kind="Pièce non facturée ?",
        part=a[3],
        note=a[4],
        amount=num(a[5]),
        billed=num(a[6]),
        date=a[8],
    )
    for a in read("audit/parts_review")
] + [
    dict(
        id=a[0],
        job=a[1],
        client=a[2],
        kind="Couverture à vérifier",
        plan=a[3],
        expected=num(a[4]),
        billed=num(a[5]),
        amount=num(a[6]),
    )
    for a in read("audit/overbilling_review")
]
D["quotes"] = [
    dict(id=a[0], client=a[2], date=a[3], kind=a[6], amount=num(a[7]), status=a[8])
    for a in read("audit/quotes")
]
assets = {a["id"]: a["client"] for a in D["equipment"]}
D["warranty"] = [
    dict(
        id=a[0],
        asset=a[2],
        client=assets[a[2]],
        brand=a[3],
        part=a[4],
        amount=num(a[5]),
        due=a[6],
        status=a[7] or ("À vérifier" if a[6] > end else "Hors délai"),
    )
    for a in read("audit/warranty_review")
]
mail = [
    json.loads(line)
    for line in (root.parent / "data/messagerie/courriels.jsonl").open()
]
D["messages"] = [
    dict(
        id=m["id"],
        name=m["objet"],
        sender=m["de"],
        date=m["date"][:10],
        note=m["corps"],
        box=m["boite"],
        files=", ".join(m["pieces_jointes"]),
    )
    for m in sorted(mail, key=lambda m: m["date"], reverse=True)[:500]
]
for k, rows in D.items():
    print(k, len(rows))
    assert len({r["id"] for r in rows}) == len(rows), k
(root / "public/snapshot.bin").write_bytes(
    gzip.compress(
        json.dumps(D, ensure_ascii=False, separators=(",", ":")).encode(),
        compresslevel=5,
        mtime=0,
    )
)
