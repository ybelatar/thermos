"""Geocode the client addresses of the 1-5 December schedule with the
French national address base (api-adresse.data.gouv.fr). Output is
committed so builds need no network: app/geo.json maps client id to
[lat, lon, score]. Depots are geocoded from their own addresses."""
import csv, io, json, urllib.request, uuid
from pathlib import Path

root = Path(__file__).resolve().parent.parent
plan = list(csv.DictReader((root / "data/interventions/interventions_planifiees.csv").open(encoding="utf-8-sig")))
wanted = {r["client_ref"] for r in plan}
rows = []
with (root / "data/crm/clients_idf_sellsy.csv").open(encoding="utf-8-sig") as f:
    for a in csv.DictReader(f):
        if a["id_client"] in wanted:
            rows.append((a["id_client"], a["adresse"], a["code_postal"], a["ville"]))
with (root / "data/crm/clients_lyon_ebp.csv").open(encoding="utf-8-sig") as f:
    for a in csv.DictReader(f, delimiter=";"):
        if a["Code"] in wanted:
            rows.append((a["Code"], a["Adresse 1"], a["CP"], a["Ville"]))
missing = wanted - {r[0] for r in rows}
assert not missing, missing
buf = io.StringIO()
w = csv.writer(buf)
w.writerow(["id", "adresse", "postcode", "city"])
w.writerows(rows)
boundary = uuid.uuid4().hex
body = (
    f"--{boundary}\r\nContent-Disposition: form-data; name=\"data\"; filename=\"a.csv\"\r\nContent-Type: text/csv\r\n\r\n{buf.getvalue()}\r\n"
    f"--{boundary}\r\nContent-Disposition: form-data; name=\"columns\"\r\n\r\nadresse\r\n"
    f"--{boundary}\r\nContent-Disposition: form-data; name=\"columns\"\r\n\r\ncity\r\n"
    f"--{boundary}\r\nContent-Disposition: form-data; name=\"postcode\"\r\n\r\npostcode\r\n"
    f"--{boundary}--\r\n"
).encode()
req = urllib.request.Request(
    "https://api-adresse.data.gouv.fr/search/csv/", data=body,
    headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
out = urllib.request.urlopen(req, timeout=60).read().decode("utf-8-sig")
geo = {}
for a in csv.DictReader(io.StringIO(out)):
    if a["latitude"]:
        geo[a["id"]] = [round(float(a["latitude"]), 5), round(float(a["longitude"]), 5), round(float(a["result_score"] or 0), 2)]
print(len(rows), "addresses,", len(geo), "geocoded")
(root / "app/geo.json").write_text(json.dumps(geo, separators=(",", ":"), sort_keys=True) + "\n")
