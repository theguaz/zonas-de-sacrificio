"""Valida los aportes de contrib/*.json y los suma a site/assets/zones.json.
Validates contrib/*.json and merges it into site/assets/zones.json.

    python3 -I tools/apply_contrib.py           # valida y aplica / validate and apply
    python3 -I tools/apply_contrib.py --check   # solo valida / validate only

Se puede correr las veces que quieras. Los archivos que empiezan con "_" se ignoran.
Safe to run again and again. Files starting with "_" are skipped.
"""
import json
import pathlib
import re
import sys
from datetime import datetime

KINDS = ("industry", "incident", "health", "official", "legal", "closure", "community")
FIELDS = ("date", "title", "es", "en", "kind", "status", "src", "at", "place", "replaces")
REQUIRED = ("date", "title", "es", "en", "kind", "status", "src")
BOTH = ("title", "status", "place")


def date_ok(value):
    for shape, form in ((r"\d{4}", "%Y"), (r"\d{4}-\d\d", "%Y-%m"), (r"\d{4}-\d\d-\d\d", "%Y-%m-%d"),
                        (r"\d{4}-\d\d-\d\dT\d\d:\d\d", "%Y-%m-%dT%H:%M")):
        if isinstance(value, str) and re.fullmatch(shape, value):
            try:
                datetime.strptime(value, form)
                return True
            except ValueError:
                return False
    return False


def plain(value):
    """Text goes into a web page: no markup."""
    return isinstance(value, str) and value.strip() != "" and "<" not in value and ">" not in value


def box_of(root, place):
    """[west, south, east, north] of a place's map, if its data is here."""
    path = root / "site" / (place.get("map") or f"assets/zones/{place['id']}/map.json")
    if not path.exists():
        return None
    box = json.loads(path.read_text())["bbox"]
    return box["w"], box["s"], box["e"], box["n"]


def problems(event, box):
    out = []
    if not isinstance(event, dict):
        return ["cada hito debe ser un objeto / each milestone must be an object"]
    out += [f"campo desconocido / unknown field: {key}" for key in event if key not in FIELDS]
    if "replaces" in event:
        old = event["replaces"]
        if not (isinstance(old, dict) and date_ok(old.get("date")) and plain(old.get("title"))):
            out.append('"replaces" necesita / needs {"date": …, "title": "título en español"}')
    else:
        out += [f"falta / missing: {key}" for key in REQUIRED if key not in event]
    if "date" in event and not date_ok(event["date"]):
        out.append("date: AAAA, AAAA-MM, AAAA-MM-DD o AAAA-MM-DDTHH:MM")
    for key in BOTH:
        value = event.get(key)
        if key in event and not (isinstance(value, dict) and plain(value.get("es")) and plain(value.get("en"))):
            out.append(f'{key}: {{"es": …, "en": …}}, sin etiquetas / no markup')
    out += [f"{key}: texto sin etiquetas / plain text" for key in ("es", "en") if key in event and not plain(event[key])]
    if "kind" in event and event["kind"] not in KINDS:
        out.append("kind: " + ", ".join(KINDS))
    if "src" in event:
        src = event["src"]
        if not (isinstance(src, list) and len(src) == 2 and plain(src[0]) and isinstance(src[1], str)
                and re.fullmatch(r"https?://[^\s\"'<>]+", src[1])):
            out.append('src: ["nombre / name", "https://…"]')
    if "at" in event:
        at = event["at"]
        if not (isinstance(at, list) and len(at) == 2 and all(isinstance(n, (int, float)) for n in at)):
            out.append("at: [longitud, latitud]")
        elif box and not (box[0] <= at[0] <= box[2] and box[1] <= at[1] <= box[3]):
            out.append(f"at: fuera del mapa de este lugar / outside this place's map {list(box)} [longitud, latitud]")
    return out


def run(root, check=False):
    """Return the list of problems; write zones.json only when there are none."""
    target = root / "site/assets/zones.json"
    zones = json.loads(target.read_text()) if target.exists() else None
    if zones is None and not check:
        sys.exit("falta la data / no data yet: python3 -I tools/get_data.py")
    places = {p["id"]: p for p in zones["places"]} if zones else {}
    before = json.dumps(zones, sort_keys=True)
    errors, added, fixed = [], 0, 0

    files = [f for f in sorted((root / "contrib").glob("*.json")) if not f.name.startswith("_")]
    for file in files:
        try:
            body = json.loads(file.read_text())
            ident, events = body["place"], body["events"]
            assert isinstance(events, list)
        except (ValueError, KeyError, TypeError, AssertionError):
            errors.append(f'{file.name}: se espera / expected {{"place": "…", "events": [ … ]}}')
            continue
        if zones and ident not in places:
            errors.append(f"{file.name}: lugar desconocido / unknown place {ident!r} ({', '.join(places)})")
            continue
        box = box_of(root, places[ident]) if zones else None
        for number, event in enumerate(events, 1):
            bad = problems(event, box)
            if bad:
                errors += [f"{file.name} #{number}: {text}" for text in bad]
                continue
            if not zones:
                continue
            listed = places[ident].setdefault("events", [])
            new = {key: value for key, value in event.items() if key != "replaces"}
            old = event.get("replaces")
            find = lambda date, title: next((i for i, e in enumerate(listed)
                                             if e["date"] == date and e["title"]["es"] == title), None)
            at = find(old["date"], old["title"]) if old else None
            if at is None:  # a new milestone, or one that an earlier run already changed
                date = new.get("date", old and old["date"])
                title = new.get("title", {}).get("es", old and old["title"])
                at = find(date, title)
            if at is not None:
                merged = {**listed[at], **new}
                fixed += merged != listed[at]
                listed[at] = merged
            elif old:
                errors.append(f"{file.name} #{number}: no hay un hito que corregir / nothing to replace: {old}")
            else:
                listed.append(new)
                added += 1
        if zones:
            places[ident].get("events", []).sort(key=lambda e: e["date"])

    for text in errors:
        print("✗", text)
    if not errors and not check and json.dumps(zones, sort_keys=True) != before:
        target.write_text(json.dumps(zones, ensure_ascii=False, indent=1) + "\n")
    if not errors:
        print(f"contrib: {len(files)} archivo(s) ok" + ("" if check else f", {added} hito(s) nuevos, {fixed} corregidos"))
    return errors


if __name__ == "__main__":
    sys.exit(1 if run(pathlib.Path(__file__).resolve().parent.parent, "--check" in sys.argv) else 0)
