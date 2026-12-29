// What changes on a zone's map as time passes: which sources are running, the smoke over them,
// and a small dashboard of the moment (coal units, declarations, latest episode and ruling).
import * as THREE from './vendor/three.module.min.js';
import { stamp } from './timeline.js';

const unitsOf = (place, site) => (place.coal_units || []).filter(u => site == null || u.site === site);
const burning = (unit, now) => stamp(unit.from) <= now && (!unit.to || now < stamp(unit.to));
const restarted = (site, now) => !!site.restarts && now >= stamp(site.restarts);
const shut = (site, now) => !!site.closed && (!site.closes || now >= stamp(site.closes));

const unbuilt = (site, now) => !!site.opened && now < stamp(site.opened);

/** 'on', 'closed', 'future' (not yet built) or 'unknown' (no start date found). Coal plants follow their units. */
export function siteState(place, k, now) {
  const units = unitsOf(place, k);
  if (place.sites[k].undated) return 'unknown';
  if (unbuilt(place.sites[k], now)) return 'future';
  if (restarted(place.sites[k], now)) return 'on';
  if (units.length) {
    if (units.some(u => burning(u, now))) return 'on';
    return units.some(u => stamp(u.from) <= now) ? 'closed' : 'future';
  }
  return shut(place.sites[k], now) ? 'closed' : 'on';
}
/** The share of a source that is running, 0 to 1. */
export function running(place, k, now) {
  const units = unitsOf(place, k);
  if (place.sites[k].undated || unbuilt(place.sites[k], now)) return 0;
  if (units.length) return Math.max(units.filter(u => burning(u, now)).length, restarted(place.sites[k], now) ? 1 : 0) / units.length;
  return shut(place.sites[k], now) ? 0 : 1;
}
/** How much smoke to draw over a source: none unless it has a chimney. */
export function smokeAt(place, k, now) {
  const site = place.sites[k];
  if (!site.plume || (site.plumeUntil && now >= stamp(site.plumeUntil))) return 0;
  return running(place, k, now);
}

/** A rising, spreading puff of particles over a point. It shows that a source is running, not where its smoke goes. */
export function makeSmoke(terrain, lonlat, colour) {
  const [x, z] = terrain.toXZ(...lonlat), y = terrain.yAtXZ(x, z);
  const count = 110, position = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    position.set([x, y, z], i * 3);
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uScale: { value: 1000 }, uColour: { value: new THREE.Color(colour) } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uStrength, uScale; varying float vAlpha;
      void main() {
        float h = fract(uTime * .1 + seed.x);
        float turn = seed.y * 6.2832 + h * 3.;
        float spread = .02 + .3 * h * (.3 + .7 * seed.z);
        vec3 p = position + vec3(cos(turn) * spread, .05 + h * 1.25, sin(turn) * spread);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = (.1 + .34 * h) * uScale / -mv.z;
        vAlpha = step(seed.w, uStrength) * smoothstep(0., .08, h) * (1. - h);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uColour; varying float vAlpha;
      void main() {
        float a = smoothstep(1., .1, length(gl_PointCoord - .5) * 2.) * vAlpha * .6;
        if (a < .01) discard;
        gl_FragColor = vec4(uColour, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return points;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** A small line chart over time, with a marker at the moment being looked at. */
function chart({ points, step, from, to, max, now, label, norm, log, tick }) {
  const inside = step || (now >= from && now <= to + 366 * 864e5);
  const W = 250, H = 92, L = 22, R = 6, T = 8, B = 16;
  const x = t => L + (W - L - R) * Math.max(0, Math.min(1, (t - from) / (to - from || 1)));
  // a log scale runs from 0.1 to the next power of ten, so that small readings stay readable
  const floor = log ? .1 : 0, top = log ? 10 ** Math.ceil(Math.log10(max)) : max || 1;
  const y = v => H - B - (H - B - T) * (log ? Math.log10(Math.max(v, floor) / floor) / Math.log10(top / floor) : v / top);
  let path = '';
  points.forEach(([t, v], i) => { path += !i ? `M${x(t)} ${y(v)}` : step ? `H${x(t)}V${y(v)}` : `L${x(t)} ${y(v)}`; });
  if (step) path += `H${x(to)}`;
  const past = points.filter(([t]) => t <= now);
  const value = past.length ? past[past.length - 1][1] : step ? 0 : null;
  const year = t => (tick && to - from < 200 * 864e5 ? tick(t) : new Date(t).getUTCFullYear());
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <line class="grid" x1="${L}" x2="${W - R}" y1="${y(floor)}" y2="${y(floor)}"/><line class="grid" x1="${L}" x2="${W - R}" y1="${y(log ? top : max)}" y2="${y(log ? top : max)}"/>
    <text x="0" y="${y(log ? top : max) + 3}">${log ? top : Math.round(max * 10) / 10}</text><text x="0" y="${y(floor) + 3}">${floor.toLocaleString(document.documentElement.lang)}</text>
    <path class="line" d="${log ? '' : path}"/>${step ? '' : points.map(([t, v, hollow]) => `<circle class="${hollow ? 'pt hollow' : 'pt'}" cx="${x(t)}" cy="${y(v)}" r="2.6"/>`).join('')}
    ${norm == null ? '' : `<line class="norm" x1="${L}" x2="${W - R}" y1="${y(norm)}" y2="${y(norm)}"/>`}
    ${inside ? `<line class="cursor" x1="${x(now)}" x2="${x(now)}" y1="${T - 4}" y2="${H - B}"/>` : ''}
    ${value == null || !inside ? '' : `<circle class="now" cx="${x(step ? now : past[past.length - 1][0])}" cy="${y(value)}" r="3.6"/>`}
    <text x="${L}" y="${H - 3}">${year(from)}</text><text x="${W - R}" y="${H - 3}" text-anchor="end">${year(to)}</text>
  </svg>`;
}

const sources = list => [...new Map(list.filter(Boolean).map(s => [s[1], s])).values()]
  .map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`).join(' · ');

export function createMoment(box, { words, say, date, dayMonth, go }) {
  let place = null, until = 0, last = '';
  box.onclick = ev => { const row = ev.target.closest('[data-go]'); if (row) go(Number(row.dataset.go)); };
  function update(now) {
    if (!place) return;
    const events = place.events || [];
    const latest = test => { for (let i = events.length - 1; i >= 0; i--) if (stamp(events[i].date) <= now + 1 && test(events[i])) return i; return -1; };
    const row = (label, value, level = '', index = -1) =>
      `<dt>${esc(label)}</dt><dd class="${level}"${index >= 0 ? ` data-go="${index}" tabindex="0" role="button"` : ''}>${esc(value)}</dd>`;
    const eventRow = (label, index) => (index < 0 ? row(label, '—', 'none')
      : row(label, `${say(events[index].title) || say(events[index])} · ${date(events[index].date)}`, `k-${events[index].kind}`, index));
    let html = `<h3>${esc(words('moment'))}</h3><dl>`;
    if (place.status && now >= stamp(place.status[0].steps[0][0])) {
      for (const item of place.status) {
        const step = item.steps.filter(([t]) => stamp(t) <= now + 1).at(-1) || item.steps[0];
        html += row(say(item.key), say(step[1]), step[2]);
      }
    }
    const units = unitsOf(place);
    if (units.length) {
      const on = units.filter(u => burning(u, now)).length, started = units.some(u => stamp(u.from) <= now);
      html += row(words('coal'), started ? words('units')(on, units.length) : words('noUnits'), on ? 'bad' : started ? 'ok' : 'none');
    }
    if (events.some(e => e.set?.zone)) {
      const i = latest(e => e.set?.zone);
      html += i < 0 ? row(words('zoneStatus'), '—', 'none') : row(words('zoneStatus'), say(events[i].set.zone), 'warn', i);
    }
    html += eventRow(words('episode'), latest(e => e.kind === 'incident' || e.kind === 'health'));
    html += eventRow(words('courts'), latest(e => e.kind === 'legal'));
    html += '</dl>';
    if (units.length) {
      const from = Math.min(...units.map(u => stamp(u.from)));
      const turns = [...new Set(units.flatMap(u => [stamp(u.from), u.to ? stamp(u.to) : null]).filter(t => t != null && t <= until))].sort((a, b) => a - b);
      const points = turns.map(t => [t, units.filter(u => burning(u, t)).length]);
      const max = Math.max(1, ...points.map(p => p[1]));
      html += `<h3>${esc(words('coalChart'))}</h3>${chart({ points, step: true, from, to: until, max, now, label: words('coalChart') })}
        <p class="src">${sources(units.map(u => u.src))}</p>`;
    }
    const dated = (place.sites || []).filter(s => s.opened);
    if (!units.length && dated.length > 1) {
      const turns = dated.map(s => stamp(s.opened)).sort((a, b) => a - b);
      html += `<h3>${esc(words('builtChart'))}</h3>${chart({ points: turns.map((t, i) => [t, i + 1]), step: true, from: turns[0], to: until, max: dated.length, now, label: words('builtChart') })}
        <p class="src">${sources(dated.map(s => s.openedSrc))}</p>`;
    }
    for (const series of (place.series || []).slice(0, 2)) {
      if (series.since && now < stamp(series.since)) continue;
      const points = series.points.map(p => [stamp(String(p.date)), p.value, p.company]).sort((a, b) => a[0] - b[0]);
      const label = `${say(series.title)} (${say(series.unit)})`;
      html += `<h3>${esc(say(series.title))} <span class="unit">(${esc(say(series.unit))})</span></h3>${chart({ points, from: points[0][0], to: points[points.length - 1][0], max: Math.max(series.norm || 0, ...points.map(p => p[1])), now, label, norm: series.norm, log: series.log, tick: dayMonth })}
        ${series.legend ? `<p class="src">${esc(say(series.legend))}</p>` : ''}<p class="src">${sources(series.srcs || [series.src])}</p>`;
    }
    if (html !== last) { box.innerHTML = html; last = html; }
  }
  return {
    load(next, end) { place = next; until = stamp(end); last = ''; box.innerHTML = ''; },
    update,
  };
}
