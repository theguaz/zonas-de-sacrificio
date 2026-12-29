"""Turn data/zones/<id>/ into site/assets/zones/<id>/ (map.json and tiles) for the gallery.

    python3 -I tools/build_zones.py "$PWD"
"""
import json
import pathlib
import shutil
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from fetch_zones import ZOOM, bbox_of, tile_range  # noqa: E402


def simplify(points, tolerance=0.00012):
    """Douglas-Peucker, without recursion."""
    if len(points) < 3:
        return points
    keep = {0, len(points) - 1}
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        dx, dy = bx - ax, by - ay
        length = (dx * dx + dy * dy) ** 0.5
        best, at = 0.0, None
        for i in range(a + 1, b):
            px, py = points[i]
            distance = abs(dx * (ay - py) - dy * (ax - px)) / length if length else ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
            if distance > best:
                best, at = distance, i
        if best > tolerance:
            keep.add(at)
            stack += [(a, at), (at, b)]
    return [points[i] for i in sorted(keep)]


def build(root, place):
    source = root / "data/zones" / place["id"]
    if not (source / "osm.json").exists():
        print(f"{place['id']}: no data yet")
        return
    box = bbox_of(place)
    x0, x1, y0, y1 = tile_range(box)
    out = root / "site/assets/zones" / place["id"]
    (out / "tiles").mkdir(parents=True, exist_ok=True)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            shutil.copy(source / "tiles" / f"{x}_{y}.png", out / "tiles" / f"{x}_{y}.png")

    coast, streams, roads, industry, labels = [], [], [], [], []
    w, s, e, n = box
    for item in json.loads((source / "osm.json").read_text())["elements"]:
        tags = item.get("tags", {})
        if item["type"] == "node":
            inside = w < item["lon"] < e and s < item["lat"] < n
            if inside and tags.get("name"):
                size = {"city": 3, "town": 2}.get(tags.get("place"), 1)
                labels.append({"text": tags["name"], "lat": item["lat"], "lon": item["lon"], "size": size})
            continue
        waste = tags.get("landuse") in ("landfill", "quarry") or tags.get("man_made") in ("tailings_pond", "wastewater_plant")
        if item["type"] == "relation":
            for member in item.get("members", []):
                ring = simplify([[round(p["lon"], 5), round(p["lat"], 5)] for p in member.get("geometry", []) if p])
                if waste and member.get("role") != "inner" and len(ring) > 2:
                    industry.append({"pts": ring})
            continue
        points = simplify([[round(p["lon"], 5), round(p["lat"], 5)] for p in item.get("geometry", [])])
        if len(points) < 2:
            continue
        if tags.get("natural") == "coastline":
            coast.append(points)
        elif "waterway" in tags:
            streams.append({"pts": points, "major": tags["waterway"] == "river"})
        elif "highway" in tags:
            roads.append({"pts": points, "major": tags["highway"] in ("motorway", "trunk", "primary")})
        elif waste or tags.get("landuse") == "industrial" or tags.get("power") == "plant":
            industry.append({"pts": points})
    labels += place.get("labels", [])
    data = {"bbox": dict(zip("wsen", box)), "tiles": {"zoom": ZOOM, "x0": x0, "x1": x1, "y0": y0, "y1": y1},
            "coast": coast, "streams": streams, "roads": roads, "industry": industry, "labels": labels}
    (out / "map.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"{place['id']}: {len(coast)} coast, {len(streams)} streams, {len(roads)} roads, "
          f"{len(industry)} industrial areas, {len(labels)} labels")


if __name__ == "__main__":
    base = pathlib.Path(sys.argv[1])
    for entry in json.loads((base / "site/assets/zones.json").read_text())["places"]:
        if "center" in entry:
            build(base, entry)
