"""Turn the raw OpenStreetMap extracts and elevation tiles into the site's compact assets.

Usage: python3 -I tools/build.py <project-dir>
"""
import heapq
import json
import math
import shutil
import sys
from pathlib import Path

ROOT = Path(sys.argv[1])
OUT = ROOT / "site" / "assets"
BBOX = {"w": -71.16, "s": -33.75, "e": -70.18, "n": -33.05}
ZOOM, TX0, TX1, TY0, TY1 = 11, 619, 624, 1223, 1228


def load(name):
    return json.loads((ROOT / "data" / "osm" / f"{name}.json").read_text())["elements"]


def km(a, b):
    dy = (a[0] - b[0]) * 110.95
    dx = (a[1] - b[1]) * 111.32 * math.cos(math.radians((a[0] + b[0]) / 2))
    return math.hypot(dx, dy)


def geom(way):
    return [(round(p["lat"], 6), round(p["lon"], 6)) for p in way.get("geometry", [])]


def simplify(points, tol_km):
    """Douglas-Peucker on (lat, lon) points."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    k = math.cos(math.radians(points[0][0]))
    xy = [(p[1] * 111.32 * k, p[0] * 110.95) for p in points]
    while stack:
        a, b = stack.pop()
        ax, ay = xy[a]
        bx, by = xy[b]
        length = math.hypot(bx - ax, by - ay)
        best, at = 0.0, None
        for i in range(a + 1, b):
            px, py = xy[i]
            if length < 1e-9:
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length
            if d > best:
                best, at = d, i
        if at is not None and best > tol_km:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k_ in zip(points, keep) if k_]


def lonlat(points):
    return [[round(p[1], 5), round(p[0], 5)] for p in points]


def main_river(rivers):
    """Ordered path from the top of the Rio San Francisco to the end of the Mapocho."""
    graph, names = {}, {}
    for way in rivers:
        name = way.get("tags", {}).get("name")
        if name not in ("Río Mapocho", "Río San Francisco"):
            continue
        g = geom(way)
        for p in g:
            names.setdefault(p, name)
        for a, b in zip(g, g[1:]):
            d = km(a, b)
            graph.setdefault(a, {})[b] = d
            graph.setdefault(b, {})[a] = d

    def components():
        seen, comps = set(), []
        for start in graph:
            if start in seen:
                continue
            comp, todo = [], [start]
            seen.add(start)
            while todo:
                node = todo.pop()
                comp.append(node)
                for nxt in graph[node]:
                    if nxt not in seen:
                        seen.add(nxt)
                        todo.append(nxt)
            comps.append(comp)
        return sorted(comps, key=len, reverse=True)

    gaps = []
    comps = components()
    while len(comps) > 1:
        base = comps[0]
        best = None
        for other in comps[1:]:
            for a in (other[0], other[-1], max(other), min(other)):
                b = min(base, key=lambda n: km(a, n))
                if best is None or km(a, b) < best[0]:
                    best = (km(a, b), a, b)
        if best[0] > 1.5:
            break
        d, a, b = best
        graph[a][b] = graph[b][a] = d * 3
        gaps.append(round(d, 3))
        comps = components()

    main = set(comps[0])
    start = max((n for n in main if names[n] == "Río San Francisco"), key=lambda n: n[0])
    end = min((n for n in main if names[n] == "Río Mapocho"), key=lambda n: n[0])
    dist, prev, queue = {start: 0.0}, {}, [(0.0, start)]
    while queue:
        d, node = heapq.heappop(queue)
        if node == end:
            break
        if d > dist[node]:
            continue
        for nxt, w in graph[node].items():
            if d + w < dist.get(nxt, math.inf):
                dist[nxt], prev[nxt] = d + w, node
                heapq.heappush(queue, (d + w, nxt))
    path = [end]
    while path[-1] != start:
        path.append(prev[path[-1]])
    path.reverse()
    print("main river: points", len(path), "km", round(sum(km(a, b) for a, b in zip(path, path[1:])), 1),
          "from", start, "to", end, "bridged gaps km", gaps)
    return path


def main():
    rivers, roads = load("rivers"), load("roads")
    main_path = simplify(main_river(rivers), 0.04)

    others = []
    for way in rivers:
        name = way.get("tags", {}).get("name", "")
        if name in ("Río Mapocho", "Río San Francisco"):
            continue
        g = geom(way)
        if sum(km(a, b) for a, b in zip(g, g[1:])) < 1.0:
            continue
        others.append({"name": name, "major": way["tags"].get("waterway") == "river", "pts": lonlat(simplify(g, 0.08))})

    road_lines = []
    for way in roads:
        g = geom(way)
        if len(g) < 2:
            continue
        s = simplify(g, 0.12)
        if sum(km(a, b) for a, b in zip(s, s[1:])) < 0.25:
            continue
        road_lines.append({"major": way["tags"].get("highway") == "motorway", "pts": lonlat(s)})

    def on_river(lat, lon):
        return min(main_path, key=lambda p: km(p, (lat, lon)))

    arrayan = [p for w in rivers if w.get("tags", {}).get("name") == "Estero El Arrayán" for p in geom(w)]
    arrayan_pt = min(((km(p, q), q) for p in arrayan for q in main_path), default=(0, on_river(-33.355, -70.47)))[1]

    anchors = {
        "mine": (-33.1463, -70.2874),
        "san_enrique": on_river(-33.3636, -70.4945),
        "arrayan": arrayan_pt,
        "lo_barnechea": (-33.3616, -70.5052),
        "las_condes": (-33.4085, -70.5671),
        "santiago": (-33.4377, -70.6511),
        "quinta_normal": on_river(-33.4226, -70.6945),
        "intakes": on_river(-33.6059, -70.8785),
        "talagante": (-33.6644, -70.9303),
        "el_monte": (-33.6783, -70.9782),
    }

    labels = [
        ("SANTIAGO", -33.4560, -70.6511, 3), ("Las Condes", -33.4085, -70.5450, 1),
        ("Providencia", -33.4322, -70.6095, 1), ("Lo Barnechea", -33.3420, -70.5152, 1),
        ("Maipú", -33.5094, -70.7562, 2), ("Quinta Normal", -33.4080, -70.6945, 1),
        ("Padre Hurtado", -33.5673, -70.8020, 1), ("Peñaflor", -33.6059, -70.8785, 1),
        ("Talagante", -33.6500, -70.9303, 2), ("El Monte", -33.6950, -70.9900, 2),
        ("Colina", -33.2025, -70.6749, 2), ("Farellones", -33.3508, -70.2900, 1),
        ("María Pinto", -33.5160, -71.1100, 1), ("Los Bronces", -33.1250, -70.2874, 2),
    ]

    data = {
        "bbox": BBOX,
        "tiles": {"zoom": ZOOM, "x0": TX0, "x1": TX1, "y0": TY0, "y1": TY1},
        "river": lonlat(main_path),
        "streams": others,
        "roads": road_lines,
        "anchors": {k: [v[1], v[0]] for k, v in anchors.items()},
        "labels": [{"text": t, "lat": la, "lon": lo, "size": s} for t, la, lo, s in labels],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "map.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))

    (OUT / "tiles").mkdir(exist_ok=True)
    for tile in (ROOT / "data" / "tiles").glob("*.png"):
        shutil.copy(tile, OUT / "tiles" / tile.name)
    vendor = ROOT / "site" / "vendor"
    vendor.mkdir(parents=True, exist_ok=True)
    if (ROOT / "vendor-src").exists():  # only where the reference sources were kept
        shutil.copy(ROOT / "vendor-src" / "three.module.min.js", vendor / "three.module.min.js")
        shutil.copy(ROOT / "vendor-src" / "LICENSE", vendor / "LICENSE-paper-terrain.txt")
    print("map.json KB", (OUT / "map.json").stat().st_size // 1024, "streams", len(others), "roads", len(road_lines))
    print("anchors", data["anchors"])


main()
