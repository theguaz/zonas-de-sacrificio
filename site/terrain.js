// Paper-map terrain shared by the timeline (app.js) and the gallery (gallery.js).
// The look follows Paper Terrain by Alexander Chen (MIT, see vendor/LICENSE-paper-terrain.txt).
import * as THREE from './vendor/three.module.min.js';
import { palette } from './palette.js';

export const SW = 10, BASE = -.3;
export const SERIF = '"Fraunces", "Iowan Old Style", Georgia, serif';
const NAME_PX = [0, 42, 52, 86]; // by place size, on a 4096 px sheet
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
// Web Mercator, same as the elevation tiles
const merc = (lon, lat) => [(lon + 180) / 360, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2];

/** The elevation data has radar specks in the sea: sink small, low land that floats on its own. */
function sinkSpecks(heights, width, height, maxPixels) {
  const seen = new Uint8Array(heights.length), stack = [];
  for (let start = 0; start < heights.length; start++) {
    if (seen[start] || heights[start] < .5) continue;
    const patch = [start];
    let top = 0, atEdge = false;
    seen[start] = 1; stack.push(start);
    while (stack.length) {
      const k = stack.pop(), x = k % width, y = (k - x) / width;
      if (heights[k] > top) top = heights[k];
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) atEdge = true;
      for (const n of [x > 0 ? k - 1 : -1, x < width - 1 ? k + 1 : -1, y > 0 ? k - width : -1, y < height - 1 ? k + width : -1]) {
        if (n < 0 || seen[n] || heights[n] < .5) continue;
        seen[n] = 1; stack.push(n); patch.push(n);
      }
    }
    if (!atEdge && patch.length < maxPixels && top < 30) for (const k of patch) heights[k] = 0;
  }
}

/** fetch that retries: a small local server can drop a connection when many tiles are asked for at once. */
async function steadily(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout?.(20000) });
      if (response.ok) return response;
      throw new Error(`${response.status} ${url}`);
    } catch (error) {
      if (i >= tries) throw error;
      await new Promise(done => setTimeout(done, 300 * i));
    }
  }
}

const kept = new Map(); // files the loading screen fetched ahead
const contents = url => steadily(url).then(r => r.blob());
/** Fetch a file now and hand it to whoever asks for it later. */
export function keep(url) { if (!kept.has(url)) kept.set(url, contents(url)); return kept.get(url); }
export const take = url => kept.get(url) ?? contents(url);
export function tileFiles(map, tileDir) {
  const { x0, x1, y0, y1 } = map.tiles, files = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) files.push({ x, y, url: `${tileDir}/${x}_${y}.png` });
  return files;
}

export async function loadTerrain(map, tileDir, { exag = 2.2, grid = 400, sea = false } = {}) {
  const { w, s, e, n } = map.bbox;
  const [mx0, my0] = merc(w, n), [mx1, my1] = merc(e, s);
  const SD = SW * (my1 - my0) / (mx1 - mx0);
  const widthKm = (e - w) * 111.32 * Math.cos((s + n) / 2 * Math.PI / 180);
  const toUV = (lon, lat) => { const [x, y] = merc(lon, lat); return [(x - mx0) / (mx1 - mx0), (y - my0) / (my1 - my0)]; };
  const toXZ = (lon, lat) => { const [u, v] = toUV(lon, lat); return [(u - .5) * SW, (v - .5) * SD]; };

  const GW = grid, GD = Math.round(GW * SD / SW);
  const { zoom, x0, x1, y0, y1 } = map.tiles;
  const cw = (x1 - x0 + 1) * 256, ch = (y1 - y0 + 1) * 256;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d', { willReadFrequently: true });
  const jobs = tileFiles(map, tileDir).map(({ x, y, url }) => take(url)
    .then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
    .then(im => g.drawImage(im, (x - x0) * 256, (y - y0) * 256)));
  await Promise.all(jobs);
  const px = g.getImageData(0, 0, cw, ch).data;
  const metres = new Float32Array(cw * ch);
  for (let k = 0; k < metres.length; k++) metres[k] = Math.max(0, px[k * 4] * 256 + px[k * 4 + 1] + px[k * 4 + 2] / 256 - 32768);
  if (sea) sinkSpecks(metres, cw, ch, 500);
  const at = (x, y) => metres[clamp(y, 0, ch - 1) * cw + clamp(x, 0, cw - 1)];
  const scale = 2 ** zoom * 256;
  const dem = new Float32Array(GW * GD);
  for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) {
    const x = (mx0 + (mx1 - mx0) * i / (GW - 1)) * scale - x0 * 256;
    const y = (my0 + (my1 - my0) * j / (GD - 1)) * scale - y0 * 256;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    dem[j * GW + i] = lerp(lerp(at(ix, iy), at(ix + 1, iy), fx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy);
  }
  let min = Infinity;
  for (const h of dem) if (h < min) min = h;
  const metresAt = (u, v) => {
    const x = clamp(u, 0, 1) * (GW - 1), y = clamp(v, 0, 1) * (GD - 1);
    const i = Math.min(GW - 2, Math.floor(x)), j = Math.min(GD - 2, Math.floor(y)), fx = x - i, fy = y - j, k = j * GW + i;
    return lerp(lerp(dem[k], dem[k + 1], fx), lerp(dem[k + GW], dem[k + GW + 1], fx), fy);
  };
  const toY = m => (m - min) / 1000 * (SW / widthKm) * exag;
  const yAtXZ = (x, z) => toY(metresAt(x / SW + .5, z / SD + .5));
  // full-resolution heights for the printed sheet, so contour lines stay smooth up close
  const fineAt = (u, v) => {
    const x = (mx0 + (mx1 - mx0) * u) * scale - x0 * 256, y = (my0 + (my1 - my0) * v) * scale - y0 * 256;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    return lerp(lerp(at(ix, iy), at(ix + 1, iy), fx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy);
  };
  return { SD, widthKm, GW, GD, dem, toUV, toXZ, metresAt, fineAt, toY, yAtXZ };
}

/** The printed paper map, drawn on a canvas. */
export function paintMap(T, map, {
  width = 4096, tints = null, sea = false, contour = 200, index = 1000, contourFrom = 650,
  ink = 1, type = 1, // heavier lines and larger names for small areas
  names = true, // false where the names stand up as sprites instead (nameSprites)
} = {}) {
  const { SD, widthKm, toUV, fineAt } = T;
  const paint = palette().map, ramp = tints ?? paint.land, [darkest, lightest, gain] = paint.shade;
  const TW = width, TH = Math.round(TW * SD / SW);
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const g = c.getContext('2d');

  const lw = TW / 2, lh = Math.round(lw * SD / SW);
  const low = document.createElement('canvas'); low.width = lw; low.height = lh;
  const lg = low.getContext('2d');
  const img = lg.createImageData(lw, lh);
  const heights = new Float32Array(lw * lh);
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) heights[j * lw + i] = fineAt(i / (lw - 1), j / (lh - 1));
  const tint = h => {
    let k = 1; while (k < ramp.length - 1 && ramp[k][0] < h) k++;
    const [h0, a] = ramp[k - 1], [h1, b] = ramp[k], t = clamp((h - h0) / (h1 - h0), 0, 1);
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  };
  // hillshade strength follows the ground size of a pixel, so every map shades alike
  const shadeK = .0022 * 44.5 / (widthKm * 1000 / lw);
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const k = j * lw + i, h = heights[k];
    const hr = heights[i < lw - 1 ? k + 1 : k], hd = heights[j < lh - 1 ? k + lw : k];
    if (sea && h < .5) {
      const shore = (i > 2 && heights[k - 3] >= .5) || (i < lw - 3 && heights[k + 3] >= .5)
        || (j > 2 && heights[k - 3 * lw] >= .5) || (j < lh - 3 && heights[k + 3 * lw] >= .5);
      img.data.set([...(shore ? paint.shore : paint.sea), 255], k * 4);
      continue;
    }
    const shade = clamp(1 + ((hr - h) + (hd - h)) * shadeK * gain, darkest, lightest);
    let [r, gg, b] = tint(h);
    r *= shade; gg *= shade; b *= shade;
    const step = v => Math.floor(v / contour);
    if (h > contourFrom && (step(h) !== step(hr) || step(h) !== step(hd))) {
      const major = Math.floor(h / index) !== Math.floor(hr / index) || Math.floor(h / index) !== Math.floor(hd / index);
      const a = major ? paint.contourMajor : paint.contourMinor, [cr, cg, cb] = paint.contour;
      r = lerp(r, cr, a); gg = lerp(gg, cg, a); b = lerp(b, cb, a);
    }
    img.data.set([r, gg, b, 255], k * 4);
  }
  lg.putImageData(img, 0, 0);
  g.drawImage(low, 0, 0, TW, TH);

  const px = TW / 4096; // line widths and type are designed for a 4096 px sheet
  const path = pts => {
    g.beginPath();
    pts.forEach(([lon, lat], i) => { const [u, v] = toUV(lon, lat); i ? g.lineTo(u * TW, v * TH) : g.moveTo(u * TW, v * TH); });
  };
  const line = (pts, w, colour) => { path(pts); g.lineWidth = w * px * ink; g.strokeStyle = colour; g.stroke(); };
  g.lineJoin = g.lineCap = 'round';
  for (const area of map.industry || []) {
    path(area.pts); g.closePath();
    g.fillStyle = paint.industry; g.fill();
    g.lineWidth = 3 * px * ink; g.strokeStyle = paint.industryLine; g.stroke();
  }
  for (const r of map.roads || []) line(r.pts, r.major ? 4 : 2, r.major ? paint.road : paint.roadMinor);
  for (const st of map.streams || []) line(st.pts, st.major ? 6 : 2.5, paint.stream);
  for (const shore of map.coast || []) line(shore, 5, paint.coast);
  if (map.river) line(map.river, 10, paint.river);

  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = paint.label;
  g.strokeStyle = paint.labelHalo; g.lineWidth = 9 * px * type;
  for (const l of (names && map.labels) || []) {
    const [u, v] = toUV(l.lon, l.lat);
    g.font = `${l.size > 2 ? 600 : 500} ${NAME_PX[l.size] * px * type}px ${SERIF}`;
    g.letterSpacing = `${(l.size > 2 ? 18 : 3) * px * type}px`;
    g.strokeText(l.text, u * TW, v * TH); g.fillText(l.text, u * TW, v * TH);
  }

  for (let i = 0; i < 26000 * px * px; i++) {
    g.fillStyle = Math.random() < .5 ? paint.grainDark : paint.grainLight;
    g.fillRect(Math.random() * TW, Math.random() * TH, 2.5 * px, 2.5 * px);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  return tex;
}

/** Place names that stand on the map and face the camera, so they read upright from any side. */
export function nameSprites(T, map, { type = 1 } = {}) {
  const paint = palette().map, group = new THREE.Group(), high = 96;
  for (const l of map.labels || []) {
    const [x, z] = T.toXZ(l.lon, l.lat);
    if (Math.abs(x) > SW / 2 || Math.abs(z) > T.SD / 2) continue;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const style = () => { g.font = `${l.size > 2 ? 600 : 500} ${high}px ${SERIF}`; g.letterSpacing = `${l.size > 2 ? 14 : 3}px`; };
    style();
    c.width = Math.ceil(g.measureText(l.text).width) + 40; c.height = high * 1.5;
    style(); // resizing a canvas clears its settings
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 16; g.strokeStyle = paint.labelHalo; g.fillStyle = paint.label;
    g.strokeText(l.text, c.width / 2, c.height / 2); g.fillText(l.text, c.width / 2, c.height / 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const tall = NAME_PX[l.size] * type * SW / 4096 * (c.height / high);
    sprite.userData.size = [tall * c.width / c.height, tall];
    sprite.scale.set(...sprite.userData.size, 1);
    sprite.center.set(.5, 0);
    sprite.position.set(x, T.yAtXZ(x, z) + .08, z);
    group.add(sprite);
  }
  return group;
}

/** Free the GPU memory of a slab that is being replaced. */
export function dispose(group) {
  group.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); }
  });
}

/** The terrain surface plus its stacked-paper sides, as one group centred on the origin. */
export function slab(T, texture) {
  const { SD, GW, GD, dem, toY } = T;
  const group = new THREE.Group();
  const bands = palette().sides.map(hex => new THREE.Color(hex).toArray());
  const top = new THREE.PlaneGeometry(SW, SD, GW - 1, GD - 1);
  top.rotateX(-Math.PI / 2);
  const pos = top.attributes.position;
  for (let k = 0; k < GW * GD; k++) pos.setY(k, toY(dem[k]));
  top.computeVertexNormals();
  const surface = new THREE.Mesh(top, new THREE.MeshStandardMaterial({ map: texture, roughness: .95 }));
  surface.castShadow = surface.receiveShadow = true;
  group.add(surface);

  const verts = [], colours = [];
  const edge = ids => {
    for (let k = 0; k < ids.length - 1; k++) {
      const a = ids[k], b = ids[k + 1];
      const A = [pos.getX(a), pos.getY(a), pos.getZ(a)], B = [pos.getX(b), pos.getY(b), pos.getZ(b)];
      const layers = 14;
      for (let l = 0; l < layers; l++) {
        const f0 = l / layers, f1 = (l + 1) / layers, c = bands[l % 2 ? 0 : 1];
        const P = (p, f) => [p[0], lerp(BASE, p[1], f), p[2]];
        verts.push(...P(A, f1), ...P(A, f0), ...P(B, f1), ...P(B, f1), ...P(A, f0), ...P(B, f0));
        for (let q = 0; q < 6; q++) colours.push(...c);
      }
    }
  };
  const south = [], north = [], east = [], west = [];
  for (let i = 0; i < GW; i++) { south.push((GD - 1) * GW + i); north.push(GW - 1 - i); }
  for (let j = 0; j < GD; j++) { east.push((GD - 1 - j) * GW + GW - 1); west.push(j * GW); }
  [south, east, north, west].forEach(edge);
  const sides = new THREE.BufferGeometry();
  sides.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  sides.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  sides.computeVertexNormals();
  group.add(new THREE.Mesh(sides, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })));
  return group;
}
