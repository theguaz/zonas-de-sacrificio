"""Put the Mapocho chronology into site/assets/zones.json.

Two inputs, both in site/assets:
  history.json  milestones before the 2026 spill, each with its source
  events.json   the spill day by day, with water status, manganese readings and river phases

Run:  python3 -I tools/build_chronology.py <project folder>
"""
import json, pathlib, sys

assets = pathlib.Path(sys.argv[1]) / "site/assets"
load = lambda name: json.loads((assets / name).read_text())
spill, zones = load("events.json"), load("zones.json")
history = load("history.json") if (assets / "history.json").exists() else []
anchors = load("map.json")["anchors"]
MONTH = {"Nov": "11", "Dec": "12"}


def source(key):
    name, url = spill["sources"][key]
    # "Meganoticias, 22 Dec" reads the same in both languages as "Meganoticias 22/12"
    for month, number in MONTH.items():
        if name.endswith(" " + month):
            head, day_of_month = name[: -len(month) - 1].rsplit(", ", 1)
            return [f"{head} {day_of_month}/{number}", url]
    return [name, url]

KIND = {"spill": "incident", "water": "health", "official": "official", "legal": "legal", "company": "industry", "public": "community"}
ES = {
    "Company reported": "Informado por la empresa", "Cited by the State": "Citado por el Estado", "Reported": "Informado",
    "Allegation": "Acusación", "Measured": "Medido", "Filed": "Ingresado", "Charges, not yet decided": "Cargos sin resolución",
    "Confirmed": "Confirmado", "Company claim": "Afirmación de la empresa", "Disputed": "En disputa",
    "Filed, untested": "Presentado, sin fallo", "Admitted": "Admitido", "Government reading": "Medición del gobierno",
    "Mine": "Mina", "Discharge to river": "Descarga al río", "River water intakes": "Captaciones de agua del río",
    "Health alert": "Alerta sanitaria", "Operating": "En operación", "Halted": "Detenida",
    "Halted until at least 15 Jan": "Detenida al menos hasta el 15 de enero", "None reported": "Ninguna informada",
    "Acid solution escaping": "Escapa solución ácida", "Continuing": "Continúa", "Untreated acid": "Ácido sin tratar",
    "Disputed: company says stopped": "En disputa: la empresa dice que paró",
    "Disputed: leak in company report": "En disputa: filtración en informe de la empresa", "Normal": "Normales",
    "Paused as a precaution": "Suspendidas por precaución",
    "6 of 8 Aguas Cordillera plants off the river": "6 de 8 plantas de Aguas Cordillera fuera del río",
    "None": "Ninguna", "In force; tap water reported safe": "Vigente; agua potable informada como segura",
}
PLACE = {"mine": "Los Bronces", "san_enrique": "San Enrique", "arrayan": "El Arrayán", "lo_barnechea": "Lo Barnechea",
         "las_condes": "Las Condes", "santiago": "Santiago", "quinta_normal": "Quinta Normal", "intakes": "Bocatomas de riego",
         "talagante": "Talagante", "el_monte": "El Monte"}
PLACE_EN = {**PLACE, "intakes": "Irrigation intakes"}
both = lambda text: {"es": ES[text], "en": text}


def day(event):
    out = {"date": event["t"], "title": {"es": event["title_es"], "en": event["title"]}, "es": event["text_es"],
           "en": event["text"], "kind": KIND[event["kind"]], "status": both(event["status"]), "src": source(event["src"])}
    if event.get("at"):
        out["at"] = anchors[event["at"]]
        out["place"] = {"es": PLACE[event["at"]], "en": PLACE_EN[event["at"]]}
    return out


events = sorted(history + [day(e) for e in spill["events"]], key=lambda e: e["date"])
assert all(e["src"][1].startswith("http") and e["es"] and e["en"] and e["title"]["es"] for e in events), "incomplete event"

mapocho = next(p for p in zones["places"] if p["id"] == "mapocho")
for gone in ("link", "linkLabel"):
    mapocho.pop(gone, None)
mapocho["spillGuide"] = True
mapocho["events"] = events
mapocho["status"] = [{"key": both(row["key"]), "steps": [[t, both(value), level] for t, value, level in row["steps"]]} for row in spill["status"]]
mapocho["river"], mapocho["front"] = spill["river"], spill["front"]
readings = [e for e in spill["events"] if e["kind"] == "water" or (e["kind"] == "spill" and e["status"] == "Measured")]
mapocho["series"] = [{
    "title": {"es": "Manganeso en el agua", "en": "Manganese in the water"}, "unit": {"es": "mg/L", "en": "mg/L"},
    "norm": 0.2, "log": True, "since": "2026-11-24",
    "legend": {"es": "● oficial  ○ empresa  - - - riego 0,2", "en": "● official  ○ company  - - - irrigation 0.2"},
    "points": [{"date": m["t"], "value": m["v"], "company": m["by"] == "company"} for m in spill["manganese"]],
    "srcs": [source(e["src"]) for e in readings],
}]
(assets / "zones.json").write_text(json.dumps(zones, ensure_ascii=False, indent=1) + "\n")
print(len(history), "milestones before the spill +", len(spill["events"]), "spill events =", len(events))
