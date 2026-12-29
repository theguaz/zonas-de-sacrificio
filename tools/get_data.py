"""Descarga la data publicada del sitio para correrlo en tu equipo.
Downloads the site's published data so that you can run it locally.

    python3 -I tools/get_data.py              # baja lo que falte / fetch what is missing
    python3 -I tools/get_data.py --force      # baja todo de nuevo y pisa site/assets
    python3 -I tools/get_data.py --from URL   # desde otra copia publicada / from another copy

Solo escribe en site/assets. Después aplica contrib/ y genera las guías.
Writes only to site/assets, then applies contrib/ and builds the guide pages.
Python 3.9+, sin dependencias / no dependencies.
"""
import argparse
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://theguaz.com/zonas-de-sacrificio/"
AGENT = {"User-Agent": "zonas-de-sacrificio-get-data/1.0"}
CAP = 30_000_000  # bytes; la data pesa unos 5 MB


def checked(path):
    """A server must not choose where files land: only plain paths under assets/."""
    if not re.fullmatch(r"assets(/[A-Za-z0-9_-]+)+(\.(json|png))?", path):
        sys.exit(f"ruta rechazada / refused path: {path!r}")
    return path


def main():
    parser = argparse.ArgumentParser(description="Get the site's data")
    parser.add_argument("--from", dest="base", default=BASE)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    base = args.base.rstrip("/") + "/"
    fetched, total = 0, 0

    def get(path):
        nonlocal fetched, total
        target = ROOT / "site" / checked(path)
        if target.exists() and not args.force:
            return target.read_bytes()
        request = urllib.request.Request(base + path, headers=AGENT)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                body = response.read(CAP + 1)
        except OSError as error:
            sys.exit(f"no pude bajar / could not fetch {base + path}: {error}")
        total += len(body)
        if total > CAP:
            sys.exit(f"detenido: más de / stopped at more than {CAP // 1_000_000} MB")
        if path.endswith(".json"):
            json.loads(body)  # an error page must not be saved as data
        elif not body.startswith(b"\x89PNG"):
            sys.exit(f"no es una imagen PNG / not a PNG: {base + path}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(body)
        fetched += 1
        return body

    zones = json.loads(get("assets/zones.json"))
    for name in ("why", "events", "history"):
        get(f"assets/{name}.json")
    for place in zones["places"]:
        ident = place["id"]
        shape = json.loads(get(place.get("map") or f"assets/zones/{ident}/map.json"))
        folder = place.get("tiles") or f"assets/zones/{ident}/tiles"
        grid = shape["tiles"]
        for x in range(int(grid["x0"]), int(grid["x1"]) + 1):
            for y in range(int(grid["y0"]), int(grid["y1"]) + 1):
                get(f"{folder}/{x}_{y}.png")
        print(f"  {ident}: ok", flush=True)
    print(f"{fetched} archivos bajados / files fetched ({total / 1e6:.1f} MB)")

    sys.path.insert(0, str(ROOT / "tools"))
    import apply_contrib
    import build_guide
    build_guide.main(ROOT)
    if apply_contrib.run(ROOT):
        sys.exit(1)
    print("\nListo / ready:  python3 -m http.server 8821 --directory site\n"
          "                http://localhost:8821/")


if __name__ == "__main__":
    main()
