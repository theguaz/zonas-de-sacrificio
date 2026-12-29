"""Download elevation tiles and OpenStreetMap lines for every zone in site/assets/zones.json.

    python3 -I tools/fetch_zones.py "$PWD" --plan    # list what would be downloaded, fetch nothing
    python3 -I tools/fetch_zones.py "$PWD"           # fetch into data/zones/, stopping at the size cap
"""
import json
import math
import pathlib
import sys
import time
import urllib.parse
import urllib.request

ZOOM = 11
CAP_MB = 12
TILE_URL = "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"
AGENT = {"User-Agent": "paper-terrain-map/1.0"}


def bbox_of(place):
    lon, lat = place["center"]
    half = place["halfKm"]
    dlat = half / 110.95
    dlon = half / (111.32 * math.cos(math.radians(lat)))
    return [round(lon - dlon, 5), round(lat - dlat, 5), round(lon + dlon, 5), round(lat + dlat, 5)]


def tile_of(lon, lat):
    n = 2 ** ZOOM
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return x, y


def tile_range(box):
    w, s, e, n = box
    x0, y0 = tile_of(w, n)
    x1, y1 = tile_of(e, s)
    return x0, x1, y0, y1


def query(box):
    w, s, e, n = box
    b = f"{s},{w},{n},{e}"
    return (
        "[out:json][timeout:90];("
        f'way["natural"="coastline"]({b});'
        f'way["waterway"~"^(river|stream)$"]({b});'
        f'way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]({b});'
        f'way["landuse"="industrial"]({b});'
        f'way["power"="plant"]({b});'
        f'nwr["landuse"~"^(landfill|quarry)$"]({b});'
        f'nwr["man_made"~"^(tailings_pond|wastewater_plant)$"]({b});'
        f'node["place"~"^(city|town|village)$"]({b});'
        ");out geom qt;"
    )


def get(url, data=None):
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, data=data, headers=AGENT)
            with urllib.request.urlopen(request, timeout=120) as response:
                return response.read(CAP_MB * 1_000_000 + 1)
        except OSError as error:
            if attempt == 2:
                raise
            print(f"  retrying after: {error}")
            time.sleep(20)


def main():
    root = pathlib.Path(sys.argv[1])
    plan = "--plan" in sys.argv
    places = json.loads((root / "site/assets/zones.json").read_text())["places"]
    total = 0

    def save(path, body):
        nonlocal total
        total += len(body)
        if total > CAP_MB * 1_000_000:
            sys.exit(f"stopped: more than {CAP_MB} MB would be downloaded")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)

    for place in places:
        if "center" not in place:
            continue
        box = bbox_of(place)
        x0, x1, y0, y1 = tile_range(box)
        tiles = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
        print(f"{place['id']}: bbox {box}, {len(tiles)} tiles + 1 OpenStreetMap extract")
        if plan:
            continue
        folder = root / "data/zones" / place["id"]
        for x, y in tiles:
            target = folder / "tiles" / f"{x}_{y}.png"
            if not target.exists():
                save(target, get(TILE_URL.format(z=ZOOM, x=x, y=y)))
        target = folder / "osm.json"
        if not target.exists():
            body = get(OVERPASS_URL, urllib.parse.urlencode({"data": query(box)}).encode())
            json.loads(body)  # refuse to keep an error page
            save(target, body)
            print(f"  map lines: {len(body) / 1e6:.2f} MB")
            time.sleep(5)
    print(f"downloaded {total / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
