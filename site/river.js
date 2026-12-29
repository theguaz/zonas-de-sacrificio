// The contaminated river: a ribbon along the Mapocho that lights up downstream as the spill advances.
// The colour and spread illustrate the reported phases; they are not a measured plume.
import * as THREE from './vendor/three.module.min.js';
import { stamp } from './timeline.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
/** Value at `now` of one column of [time, ...values] rows, linear between rows and flat outside them. */
function at(rows, now, column) {
  if (now <= rows[0][0]) return rows[0][column];
  for (let i = 1; i < rows.length; i++) if (now <= rows[i][0]) return lerp(rows[i - 1][column], rows[i][column], (now - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0] || 1));
  return rows[rows.length - 1][column];
}

/* ---------- contaminated river ribbon ---------- */
const hav = ([lo1, la1], [lo2, la2]) => Math.hypot((la2 - la1) * 110.95, (lo2 - lo1) * 111.32 * Math.cos(la1 * Math.PI / 180));
function resample(points, stepKm) {
  const out = []; let d = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = hav(points[i], points[i + 1]), parts = Math.max(1, Math.ceil(len / stepKm));
    for (let p = 0; p < parts; p++) {
      const t = p / parts;
      out.push({ lon: lerp(points[i][0], points[i + 1][0], t), lat: lerp(points[i][1], points[i + 1][1], t), km: d + len * t });
    }
    d += len;
  }
  const last = points.at(-1);
  out.push({ lon: last[0], lat: last[1], km: d });
  return out;
}
const ACROSS = 6; // vertices across the ribbon, so that it lies along slopes instead of cutting them
function ribbon({ toXZ, yAtXZ }, points, width, dashed) {
  const raw = resample(points, .12).map(p => ({ ...p, xz: toXZ(p.lon, p.lat) }));
  // soften hairpins, which would fold the ribbon over itself
  const pts = raw.map((p, i) => {
    const near = raw.slice(Math.max(0, i - 2), Math.min(raw.length, i + 3));
    return { km: p.km, xz: [0, 1].map(k => near.reduce((sum, q) => sum + q.xz[k], 0) / near.length) };
  });
  const P = [], D = [], S = [], I = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 3)].xz, b = pts[Math.min(pts.length - 1, i + 3)].xz;
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (let c = 0; c <= ACROSS; c++) {
      const side = c / ACROSS * 2 - 1;
      const x = p.xz[0] - dz * side * width, z = p.xz[1] + dx * side * width;
      P.push(x, yAtXZ(x, z) + .016, z); D.push(p.km); S.push(side);
    }
    if (i) for (let c = 0; c < ACROSS; c++) {
      const k = (i - 1) * (ACROSS + 1) + c, n = k + ACROSS + 1;
      I.push(k, k + 1, n, n, k + 1, n + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aKm', new THREE.Float32BufferAttribute(D, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 1));
  g.setIndex(I);
  const uniforms = { uFront: { value: 0 }, uAmt: { value: 0 }, uFlow: { value: 0 }, uTime: { value: 0 }, uDash: { value: dashed ? 1 : 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `attribute float aKm; attribute float aSide; varying float vKm; varying float vSide;
      void main(){ vKm=aKm; vSide=aSide; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uFront,uAmt,uFlow,uTime,uDash; varying float vKm; varying float vSide;
      void main(){
        if (vKm > uFront || uAmt < .01) discard;
        if (uDash > .5 && fract(vKm*1.4) > .55) discard;
        float edge = 1. - smoothstep(.55, 1., abs(vSide));
        float wave = .5 + .5*sin(vKm*4.2 - uTime*5.);
        vec3 acid = mix(vec3(.02,.42,.33), vec3(.16,.95,.66), wave*uFlow);
        float head = smoothstep(uFront-4., uFront, vKm) * step(uFront, 120.);
        gl_FragColor = vec4(mix(acid, vec3(.85,1.,.8), head*.7), edge*clamp(.25+uAmt*.8,0.,1.));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 2;
  mesh.visible = false;
  return mesh;
}
/** No channel is mapped between the mine and the river, so follow the lowest ground between them. */
function downhill({ GW, GD, dem, toUV }, bbox, from, to) {
  const cell = ([lon, lat]) => { const [u, v] = toUV(lon, lat); return Math.round(clamp(v, 0, 1) * (GD - 1)) * GW + Math.round(clamp(u, 0, 1) * (GW - 1)); };
  const start = cell(from), goal = cell(to), cost = new Map([[start, 0]]), back = new Map(), open = new Set([start]);
  const floor = Math.min(dem[start], dem[goal]);
  for (let guard = 0; open.size && guard < 20000; guard++) {
    let at; for (const k of open) if (at === undefined || cost.get(k) < cost.get(at)) at = k;
    if (at === goal) break;
    open.delete(at);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = at % GW + di, j = Math.floor(at / GW) + dj;
      if (i < 0 || j < 0 || i >= GW || j >= GD) continue;
      const next = j * GW + i;
      const price = cost.get(at) + Math.hypot(di, dj) * (1 + Math.max(0, dem[next] - dem[at]) / 6 + Math.max(0, dem[next] - floor) / 150);
      if (price < (cost.get(next) ?? Infinity)) { cost.set(next, price); back.set(next, at); open.add(next); }
    }
  }
  const { w, s, e, n } = bbox, mercY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;
  const my0 = mercY(n), my1 = mercY(s);
  const lonAt = u => w + (e - w) * u;
  const latAt = v => { const y = my0 + (my1 - my0) * v; return Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI; };
  const path = [to];
  for (let k = goal; back.has(k); k = back.get(k)) path.unshift([lonAt((k % GW) / (GW - 1)), latAt(Math.floor(k / GW) / (GD - 1))]);
  path[0] = from;
  return path;
}

/** The meshes for a card's terrain, and how to set them to a moment. `spill` holds [date, amount, flow] and [date, km] rows. */
export function makeRiver(terrain, map, spill) {
  const meshes = [ribbon(terrain, map.river, .03, false), ribbon(terrain, downhill(terrain, map.bbox, map.anchors.mine, map.river[0]), .018, true)]; // the dashed stretch is an approximate route
  const river = spill.river.map(([t, amount, flow]) => [stamp(t), amount, flow]), front = spill.front.map(([t, km]) => [stamp(t), km]);
  return {
    meshes,
    set(now) {
      const amount = at(river, now, 1), flow = at(river, now, 2), reach = now < front[0][0] ? -1 : at(front, now, 1);
      for (const mesh of meshes) {
        const u = mesh.material.uniforms;
        u.uAmt.value = amount; u.uFlow.value = flow;
        u.uFront.value = mesh !== meshes[1] ? reach : reach < 0 ? -1 : 1e3; // the stretch from the mine is lit whole
        mesh.visible = amount > .01 && reach >= 0;
      }
    },
    flow(seconds) { for (const mesh of meshes) mesh.material.uniforms.uTime.value = seconds; },
    dispose() { for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } },
  };
}
