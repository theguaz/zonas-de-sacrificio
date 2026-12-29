// Gallery of paper-terrain cards: the sacrifice zones, plus the Mapocho spill.
// Look and layout follow the gallery of Paper Terrain by Alexander Chen (MIT).
import * as THREE from './vendor/three.module.min.js';
import { SW, BASE, SERIF, loadTerrain, keep, take, tileFiles, paintMap, nameSprites, slab, dispose } from './terrain.js';
import { palette, onPalette, mountPicker } from './palette.js';
import { tiltShift } from './dof.js';
import { makeRiver } from './river.js';

const $ = id => document.getElementById(id);
import { createTimeline, stamp } from './timeline.js';
import { siteState, running, smokeAt, makeSmoke, createMoment } from './story.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

const UI = {
  es: {
    locale: 'es-CL', title: 'Chile — zonas de sacrificio', heading: 'ZONAS DE SACRIFICIO', places: n => `${n} lugares`,
    other: 'English', why: '¿Por qué desde Holanda?', back: '‹ Galería', close: 'Cerrar', row: 'Ver en fila', grid: 'Ver en cuadrícula', help: 'Qué es una zona de sacrificio',
    prev: 'Anterior', next: 'Siguiente', jump: 'Ir a un lugar', asOf: 'Datos al',
    sites: 'Fuentes de contaminación', events: 'Qué ha pasado', health: 'Salud y ambiente', today: 'Cómo está hoy', open: 'Lo que sigue en disputa', sources: 'Fuentes',
    noTerrain: 'relieve pendiente', moment: 'En esta fecha', chronography: 'Cronografía', riverNote: 'El color y el avance del río ilustran las fases informadas; no son una pluma medida.', builtChart: 'Instalaciones del mapa con fecha de inicio conocida', onCount: (c, n) => `${c} de ${n} fuentes con fecha conocida en operación`, coal: 'Carbón', units: (n, all) => `${n} de ${all} unidades en operación`, noUnits: 'Todavía no había unidades', zoneStatus: 'Declaración ambiental', episode: 'Último episodio o dato de salud', courts: 'Último paso legal', coalChart: 'Unidades a carbón en operación', smokeNote: 'Punteado: aún no operaba. El humo y el halo son ilustrativos: no miden contaminación ni su dirección.', kinds: { industry: 'Industria', incident: 'Episodio', health: 'Salud', official: 'Acto oficial', legal: 'Justicia y fiscalización', closure: 'Cierre', community: 'Comunidad' },
    loadTitle: 'Chile: zonas de sacrificio', loadStart: 'Cargando…', loadMaps: 'Bajando los mapas', loadTiles: 'Bajando el relieve', loadCut: 'Cortando el papel', loadDone: 'Listo', loadNoData: 'No se pudo cargar la data. En una copia local: python3 -I tools/get_data.py',
    play: 'Reproducir', pause: 'Pausar', earlier: 'Hecho anterior', later: 'Hecho siguiente', speed: 'Velocidad', scrub: 'Fecha', follow: 'Seguir', overview: 'Vista general',
    closedCount: (c, n) => `${c} de ${n} fuentes cerradas o sin carbón`,
    pinNote: 'Los pines son las fuentes de hoy, no dicen desde cuándo operan. Gris: cerrada o sin carbón, aunque queden residuos. El halo no mide contaminación.',
    haloNote: 'Los pines son las fuentes de hoy, no dicen desde cuándo operan. El halo es ilustrativo: no mide contaminación.', guide: 'Cómo reclamar: la guía ›', report: 'Cómo denunciar ›',
    credit: 'Relieve: AWS Terrain Tiles · mapa © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores de OpenStreetMap</a> · estética inspirada en <a href="https://github.com/alexanderchen/paper-terrain" target="_blank" rel="noopener">Paper Terrain</a> de Alexander Chen (MIT)',
  },
  en: {
    locale: 'en-GB', title: 'Chile — sacrifice zones', heading: 'SACRIFICE ZONES', places: n => `${n} places`,
    other: 'Español', why: 'Why from the Netherlands?', back: '‹ Gallery', close: 'Close', row: 'Show as a row', grid: 'Show as a grid', help: 'What a sacrifice zone is',
    prev: 'Previous', next: 'Next', jump: 'Go to a place', asOf: 'As of',
    sites: 'Sources of pollution', events: 'What has happened', health: 'Health and environment', today: 'Where it stands', open: 'Still contested', sources: 'Sources',
    noTerrain: 'terrain pending', moment: 'On this date', chronography: 'Chronology', riverNote: 'River colour and spread illustrate the reported phases; they are not a measured plume.', builtChart: 'Mapped installations with a known start date', onCount: (c, n) => `${c} of ${n} sources with a known date operating`, coal: 'Coal', units: (n, all) => `${n} of ${all} units operating`, noUnits: 'No units yet', zoneStatus: 'Environmental declaration', episode: 'Latest incident or health finding', courts: 'Latest legal step', coalChart: 'Coal units operating', smokeNote: 'Dashed: not yet operating. Smoke and halo are illustrations: they do not measure pollution or its direction.', kinds: { industry: 'Industry', incident: 'Incident', health: 'Health', official: 'Official act', legal: 'Courts and enforcement', closure: 'Closure', community: 'Community' },
    loadTitle: 'Chile: sacrifice zones', loadStart: 'Loading…', loadMaps: 'Downloading maps', loadTiles: 'Downloading terrain', loadCut: 'Cutting paper', loadDone: 'Ready', loadNoData: 'The data did not load. In a local copy: python3 -I tools/get_data.py',
    play: 'Play', pause: 'Pause', earlier: 'Previous event', later: 'Next event', speed: 'Speed', scrub: 'Date', follow: 'Follow', overview: 'Overview',
    closedCount: (c, n) => `${c} of ${n} sources closed or off coal`,
    pinNote: 'Pins are today’s sources, not when they started. Grey: closed, though waste may remain. The halo does not measure pollution.',
    haloNote: 'Pins are today’s sources, not when they started. The halo is an illustration: it does not measure pollution.', guide: 'How to complain: the guide ›', report: 'How to report ›',
    credit: 'Terrain: AWS Terrain Tiles · map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · look after <a href="https://github.com/alexanderchen/paper-terrain" target="_blank" rel="noopener">Paper Terrain</a> by Alexander Chen (MIT)',
  },
};

const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'en' ? 'en' : 'es';
const t = key => UI[lang][key];
const say = value => (value && typeof value === 'object' ? value[lang] : value) ?? '';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = ([label, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;

/** Move the loading bar. */
function progress(share, step) {
  const pct = Math.round(share * 100);
  $('load-bar').style.setProperty('--load', share);
  $('load-bar').setAttribute('aria-valuenow', pct);
  $('load-pct').textContent = `${pct}%`;
  if (step) $('load-step').textContent = step;
}
document.querySelector('.load-title').textContent = t('loadTitle');
progress(.04, t('loadStart'));
const json = url => fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); });
const [data, why] = await Promise.all([json('assets/zones.json'), json('assets/why.json')]).catch(error => {
  progress(.04, t('loadNoData'));
  $('load-retry').hidden = false;
  throw error;
});
// the featured place leads, and the grid draws it large
const places = [...data.places].sort((a, b) => !!b.featured - !!a.featured);
// zones keep their terrain in assets/zones/<id>/ and share the coastal style
for (const p of places) if (p.center) {
  p.map ??= `assets/zones/${p.id}/map.json`;
  p.tiles ??= `assets/zones/${p.id}/tiles`;
  p.paint = { sea: true, contour: 50, index: 250, contourFrom: 5, ink: 2.4, type: 2, ...p.paint };
}

/* ---------- scene ---------- */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, .1, 1000);
scene.add(new THREE.AmbientLight(0xfff8ee, 1));
const sun = new THREE.DirectionalLight(0xfff4e2, 1.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
sun.shadow.normalBias = .02;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: palette().shadow }));
ground.rotation.x = -Math.PI / 2; ground.position.y = BASE - .12; ground.receiveShadow = true;
scene.add(ground);

// white mount around the selected card
const frame = new THREE.Group();
const frameMaterial = new THREE.MeshBasicMaterial({ color: palette().frame });
{
  const size = SW + .9, thick = .09;
  for (const [w, d, x, z] of [[size, thick, 0, -size / 2], [size, thick, 0, size / 2], [thick, size, -size / 2, 0], [thick, size, size / 2, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, .04, d), frameMaterial);
    bar.position.set(x, BASE - .08, z); frame.add(bar);
  }
  scene.add(frame);
}

/* ---------- cards ---------- */
function blankSheet(name) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = palette().css.solid; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = palette().css.line;
  for (let i = 64; i < 1024; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  g.fillStyle = palette().css['panel-ink']; g.textAlign = 'center';
  g.font = `600 54px ${SERIF}`; g.fillText(name, 512, 512, 920);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({ color: palette().sides[0] });
  const box = new THREE.Mesh(new THREE.BoxGeometry(SW, -BASE, SW), [side, side, new THREE.MeshStandardMaterial({ map: tex, roughness: .95 }), side, side, side]);
  box.position.y = BASE / 2; box.castShadow = box.receiveShadow = true;
  group.add(box);
  return group;
}

const cards = places.map((place, i) => {
  const holder = new THREE.Group();
  scene.add(holder);
  const sheet = blankSheet(place.name);
  holder.add(sheet);
  const tag = document.createElement('button');
  tag.className = 'tag'; tag.onclick = () => (i === selected || view === 'grid' ? open(i) : select(i));
  $('tags').append(tag);
  return { place, holder, sheet, tag, terrain: null, scale: 1, size: 1, marks: [], halos: [], smoke: [], spots: [] };
});

/** Paint a card's relief in the current palette and put it in place of what was there. */
function dress(card) {
  const relief = slab(card.terrain, paintMap(card.terrain, card.map, { width: 3072, ...card.place.paint, names: false }));
  card.names = nameSprites(card.terrain, card.map, card.place.paint);
  relief.add(card.names);
  card.holder.remove(card.sheet);
  dispose(card.sheet);
  card.holder.add(relief);
  card.sheet = relief;
}

// terrain is cut one card at a time, behind the loading screen
async function cut(card) {
  const { place } = card;
  if (!place.map) return;
  try {
    const map = JSON.parse(await (await take(place.map)).text()); // missing data keeps the blank sheet
    const terrain = await loadTerrain(map, place.tiles, { exag: place.exag ?? 2.2, grid: 360, sea: !!place.paint?.sea });
    card.terrain = terrain; card.map = map;
    dress(card);
    card.scale = SW / Math.max(SW, terrain.SD);
    card.holder.scale.setScalar(card.scale * card.size);
    renderer.shadowMap.needsUpdate = true;
    if (opened === cards.indexOf(card)) { placeMarks(card); timeline.repaint(); aim(); }
  } catch (error) {
    console.error(`terrain for ${place.id}`, error);
  }
}

/* ---------- state and layout ---------- */
let selected = clamp(places.findIndex(p => p.id === params.get('place')), 0, places.length - 1);
let view = 'grid', opened = -1, activeSite = -1;
const GAP = 14.5;
// the author's note flanks the grid when there is room for it (same widths as .why in the CSS)
const wide = () => innerWidth >= 1100;
const gridSpace = () => [innerWidth - 40 - (wide() ? 2 * (clamp(innerWidth * .19, 230, 340) + 30) : 0), innerHeight - (innerWidth <= 820 ? 230 : 150)];
const CELL_W = 12.6, CELL_H = 13.6, HERO = 2.36; // the large map spans two cells and the gap between them
const sizeOf = i => (view === 'grid' && i === 0 && places[0].featured ? HERO : 1);
/** The grid, in cells: the featured map takes a large block, the others are thumbnails beside it (or below it on tall screens). */
function board() {
  const [freeW, freeH] = gridSpace(), rest = places.length - 1;
  const beside = (across, favour) => {
    const down = Math.ceil(rest / across), rows = Math.max(2, down);
    return { cols: 2 + across, rows, favour, hero: [1, rows / 2], thumb: k => [2.5 + (k % across), (rows - down) / 2 + Math.floor(k / across) + .5] };
  };
  const below = { cols: 3, rows: 2.3 + Math.ceil(rest / 3), favour: .9, hero: [1.5, 1], thumb: k => [(k % 3) + .5, 2.8 + Math.floor(k / 3)] };
  const scale = o => o.favour * Math.min(freeW / (o.cols * CELL_W), freeH / (o.rows * CELL_H));
  return [beside(2, 1), beside(3, 1), below].reduce((best, o) => (scale(o) > scale(best) ? o : best));
}
function home(i) {
  if (view === 'row') return [i * GAP, 0];
  const grid = board();
  const [col, row] = i === 0 ? grid.hero : grid.thumb(i - 1);
  return [(col - grid.cols / 2) * CELL_W, (row - grid.rows / 2) * CELL_H];
}
cards.forEach((card, i) => { const [x, z] = home(i); card.holder.position.set(x, 0, z); });

const cam = { x: 0, y: 0, z: 0, dist: 40, az: 0, el: 1.17, shiftX: 0, shiftY: 0 };
const goal = { ...cam };
const narrow = () => innerWidth <= 820;

// An opened place is seen from the water, close in, and the camera keeps swaying around that side.
// Compass bearing from the map to the camera; inland places are seen from the west, the side of the sea.
const FROM = { quintero: 290, huasco: 295, coronel: 270, tocopilla: 285, mejillones: 350 };
const SWAY = .5, PERIOD = 56; // radians to each side, seconds for a full swing there and back
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
let heading = 0, turned = 0, whole = false;
const seaSide = place => wrap(Math.PI - (place.viewFrom ?? FROM[place.id] ?? 270) * Math.PI / 180);
/** What is worth being close to on a card: its sources, and where its first event happened. */
function subject(card) {
  const pts = [...(card.place.sites || []), card.place.events?.[0] || {}].filter(p => p.at).map(p => card.terrain.toXZ(...p.at))
    .filter(([x, z]) => Math.abs(x) <= SW / 2 && Math.abs(z) <= card.terrain.SD / 2);
  if (!pts.length || card.place.river) return { x: 0, z: 0, wide: SW * .68 }; // the spill runs across the whole map
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const across = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  return { x, z, wide: clamp(across * 1.35, SW * .48, SW * .85) };
}

/** Camera distance at which a w × d rectangle fills the free part of the window. */
function fit(w, d, freeW, freeH) {
  const half = Math.tan(camera.fov * Math.PI / 360);
  return Math.max(w * innerHeight / (2 * half * freeW), d * innerHeight / (2 * half * freeH));
}
function aim() {
  if (opened >= 0) {
    const [x, z] = home(opened);
    const panel = narrow() ? 0 : $('panel').offsetWidth + 14, sheet = narrow() ? innerHeight * .34 : 0;
    const bar = $('timeline').hidden ? 0 : $('timeline').offsetHeight + 8 + (narrow() ? $('tl-card').offsetHeight + 6 : 0);
    const card = cards[opened], T = card.terrain;
    const freeW = innerWidth - panel - side() * .7, freeH = innerHeight - sheet - bar - (narrow() ? 60 : 70);
    const look = (lx, lz) => ({ x: x + lx * card.scale, y: T ? T.yAtXZ(lx, lz) * card.scale : 0, z: z + lz * card.scale });
    const sub = T ? subject(card) : { x: 0, z: 0, wide: SW };
    const close = fit(sub.wide, sub.wide * .5, freeW, freeH);
    Object.assign(goal, look(sub.x, sub.z), { el: .5, dist: close, shiftX: (panel - side()) / 2, shiftY: (sheet + bar) / 2 });
    // "overview" steps back to the whole map
    if (whole) Object.assign(goal, { x, y: 0, z, el: .9, dist: fit(SW * 1.22, SW * 1.06, freeW, freeH) });
    // once the timeline moves, the camera goes to where each event happened
    const spot = !whole && follow && engaged && whereOf(places[opened], places[opened].events?.[timeline.index]);
    if (spot && T) Object.assign(goal, look(...T.toXZ(...spot)), { el: .48, dist: close * .75 });
  } else if (view === 'grid') {
    const grid = board();
    Object.assign(goal, { x: 0, y: 0, z: .8, el: 1.3, az: 0, shiftX: 0, shiftY: 0, dist: fit(grid.cols * CELL_W, grid.rows * CELL_H, ...gridSpace()) });
  } else {
    const [x] = home(selected);
    Object.assign(goal, { x, y: 0, z: .5, el: 1.13, az: 0, shiftX: 0, shiftY: 0, dist: fit(SW + 2, SW + 2.5, innerWidth * (narrow() ? .98 : .7), innerHeight - 150) });
  }
}

function chrome() {
  const inGallery = opened < 0;
  document.body.classList.toggle('open', !inGallery);
  $('panel').hidden = inGallery; $('back').hidden = inGallery; $('count').hidden = !inGallery || view === 'grid';
  $('views').hidden = !inGallery;
  const timed = !inGallery && !!places[opened].events?.length;
  $('timeline').hidden = $('tl-card').hidden = $('follow').hidden = $('overview').hidden = !timed;
  $('moment').hidden = !timed || !!places[opened].link;
  $('tl-stem').style.display = timed ? '' : 'none';
  const flanked = inGallery && view === 'grid' && wide();
  $('why-left').hidden = $('why-right').hidden = !flanked;
  $('why-open').hidden = !inGallery || flanked;
  $('prev').hidden = $('next').hidden = !inGallery || view === 'grid';
  $('prev').disabled = selected === 0; $('next').disabled = selected === places.length - 1;
  $('count').textContent = `${String(selected + 1).padStart(2, '0')} / ${String(places.length).padStart(2, '0')}`;
  $('as-row').setAttribute('aria-pressed', view === 'row'); $('as-grid').setAttribute('aria-pressed', view === 'grid');
  $('jump').value = String(selected);
  const url = new URL(location.href);
  opened >= 0 ? url.searchParams.set('place', places[opened].id) : url.searchParams.delete('place');
  lang === 'en' ? url.searchParams.set('lang', 'en') : url.searchParams.delete('lang');
  history.replaceState(null, '', url);
}

function select(i) { selected = clamp(i, 0, places.length - 1); chrome(); aim(); }
function open(i) {
  clearMarks();
  opened = selected = i; activeSite = -1; engaged = false; setFollow(true);
  // turn to the sea side the short way round, and start the sway from there
  heading = goal.az = cam.az + wrap(seaSide(places[i]) - cam.az); turned = 0;
  writePanel(places[i]);
  chrome(); placeMarks(cards[i]);
  moment.load(places[i], data.until);
  timeline.load(places[i].events || [], { until: data.until, caveat: caveat(places[i]) });
  aim();
  $('panel').scrollTop = 0;
}
function shut() { timeline.pause(); clearMarks(); opened = -1; cam.az = wrap(cam.az); chrome(); aim(); }
function setView(v) { view = v; chrome(); aim(); renderer.shadowMap.needsUpdate = true; }

/* ---------- text ---------- */
const day = new Map();
function date(value) {
  // "2019", "2019-05" or "2019-05-28", perhaps followed by a time
  const parts = value.split('T')[0].split('-').map(Number);
  if (parts.length === 1) return value.split('T')[0];
  const key = `${lang}${parts.length}`;
  if (!day.has(key)) day.set(key, new Intl.DateTimeFormat(t('locale'), parts.length === 2 ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' }));
  return day.get(key).format(new Date(parts[0], parts[1] - 1, parts[2] || 1));
}
function writePanel(p) {
  document.body.append($('moment'));
  const block = (title, body) => (body ? `<h3>${t(title)}</h3>${body}` : '');
  $('panel').innerHTML = `
    <h2>${esc(p.name)}</h2>
    <p class="region">${esc(say(p.region))}</p>
    <p>${esc(say(p.summary))}</p>
    <a class="go" href="${p.spillGuide ? guide() : report()}">${t(p.spillGuide ? 'guide' : 'report')}</a>
    <div class="moment-slot"></div>
    ${block('sites', p.sites?.length && `<ul>${p.sites.map((s, i) => `<li><button class="site ${s.closed ? 'closed' : ''} ${s.at ? '' : 'off'}" data-site="${i}"><b>${s.at ? i + 1 : '–'}</b><span>${esc(say(s.name))}<small>${esc(say(s.status))}</small></span></button></li>`).join('')}</ul>`)}
    ${block('health', p.health && `<p>${esc(say(p.health))}</p>`)}
    ${block('today', p.today && `<p>${esc(say(p.today))}</p>`)}
    ${block('open', p.open && `<p>${esc(say(p.open))}</p>`)}
    ${block('sources', p.sources?.length && `<ul class="sources">${p.sources.map(s => `<li>${link(s)}</li>`).join('')}</ul>`)}
    <p class="region">${t('asOf')} ${esc(say(data.asOf))}</p>`;
  placeMoment();
  for (const button of $('panel').querySelectorAll('[data-site]')) button.onclick = () => pick(Number(button.dataset.site));
}
function pick(i) {
  activeSite = activeSite === i ? -1 : i;
  cards[opened].marks.forEach((m, k) => m.el.classList.toggle('on', k === activeSite));
}
const HALO = .8;
/** A soft pulsing patch draped on the ground around an active source: an illustration, not a measurement. */
function halo(terrain, lonlat) {
  const [cx, cz] = terrain.toXZ(...lonlat);
  const geometry = new THREE.RingGeometry(.001, HALO, 72, 18).rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = cx + p.getX(i), z = cz + p.getZ(i);
    p.setXYZ(i, x, terrain.yAtXZ(x, z) + .025, z);
  }
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    uniforms: { uTime: { value: 0 }, uOn: { value: 1 }, uBoost: { value: 0 }, uColour: { value: new THREE.Color(palette().halo) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uOn, uBoost; uniform vec3 uColour; varying vec2 vUv;
      void main() {
        float r = length(vUv - .5) * 2.;
        float core = smoothstep(1., 0., r), ring = smoothstep(.1, 0., abs(r - fract(uTime * .35))) * (1. - r);
        gl_FragColor = vec4(uColour, min(.9, uOn * (core * (.75 + .25 * uBoost) + ring * (1.1 + .6 * uBoost))));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  return mesh;
}
const whereOf = (place, event) => (!event ? null : event.site != null ? place.sites?.[event.site]?.at ?? null : event.at ?? null);

function clearMarks() {
  $('marks').replaceChildren();
  for (const card of cards) {
    [...(card.halos || []), ...(card.smoke || [])].forEach(mesh => { if (!mesh) return; card.holder.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
    card.marks = []; card.halos = []; card.smoke = []; card.spots = [];
    card.river?.dispose(); card.river = null;
  }
}
function placeMarks(card) {
  clearMarks();
  if (!card.terrain) return;
  if (card.place.river) {
    card.river = makeRiver(card.terrain, card.map, card.place);
    card.holder.add(...card.river.meshes);
  }
  const stand = lonlat => { const [x, z] = card.terrain.toXZ(...lonlat); return new THREE.Vector3(x, card.terrain.yAtXZ(x, z) + .04, z); };
  (card.place.sites || []).forEach((site, i) => {
    if (!site.at) return;
    const el = document.createElement('button');
    el.className = `mark ${site.closed ? 'closed' : ''}`;
    el.innerHTML = `<b>${i + 1}</b><span>${esc(say(site.name))}</span>`;
    el.onclick = () => pick(i);
    $('marks').append(el);
    card.marks[i] = { el, at: stand(site.at) };
    card.halos[i] = halo(card.terrain, site.at);
    card.holder.add(card.halos[i]);
    if (site.plume) card.holder.add(card.smoke[i] = makeSmoke(card.terrain, site.at, palette().smoke));
  });
  // where each event happened: its source's pin, or a dot of its own that appears on its date
  (card.place.events || []).forEach((event, i) => {
    const where = whereOf(card.place, event);
    if (!where) return;
    const spot = card.spots[i] = { at: stand(where), el: null, key: where.join() };
    if (event.site != null) return;
    spot.el = document.createElement('button');
    spot.el.className = `dot-ev k-${event.kind || ''}`;
    spot.el.hidden = true;
    spot.el.innerHTML = `<span>${esc(say(event.place))}</span>`;
    spot.el.setAttribute('aria-label', `${date(event.date)}: ${say(event)}`);
    spot.el.onclick = () => { setFollow(true); timeline.go(i); };
    $('marks').append(spot.el);
  });
}
/* ---------- timeline ---------- */
const guide = () => (lang === 'en' ? 'guide.html' : 'guia.html');
const report = () => (lang === 'en' ? 'report.html' : 'denunciar.html');
const caveat = place => (place.river ? t('riverNote') : !place.sites?.some(s => s.at) ? '' : t(place.sites.some(s => s.plume) ? 'smokeNote' : 'haloNote'));
const months = {};
const monthYear = ms => (months[lang] ??= new Intl.DateTimeFormat(t('locale'), { month: 'short', year: 'numeric', timeZone: 'UTC' })).format(ms);
let follow = true, engaged = false;
const dayMonths = {};
const dayMonth = ms => (dayMonths[lang] ??= new Intl.DateTimeFormat(t('locale'), { day: 'numeric', month: 'short', timeZone: 'UTC' })).format(ms);
const moment = createMoment($('moment'), { words: t, say, date, dayMonth, go: i => { setFollow(true); timeline.go(i); } });
/** Width the dashboard takes at the left of the map; on phones it lives inside the panel instead. */
const side = () => (narrow() || $('moment').hidden ? 0 : 288);
function placeMoment() {
  const slot = narrow() && $('panel').querySelector('.moment-slot');
  (slot || document.body).append($('moment'));
}
function setFollow(on) { follow = on; if (on) whole = false; $('follow').setAttribute('aria-pressed', on); }
const timeline = createTimeline($('timeline'), $('tl-card'), { words: t, say, date, monthYear, dayMonth, onChange: applyTime });

/** Put the map and the panel at a moment of the timeline. */
function applyTime({ now, index, changed, byUser }) {
  if (opened < 0) return;
  const place = places[opened], card = cards[opened], event = place.events[index];
  let gone = 0, all = 0, live = 0, dated = 0;
  (place.sites || []).forEach((entry, k) => {
    const state = siteState(place, k, now);
    if (entry.at) { all++; if (state === 'closed') gone++; if (state !== 'unknown') { dated++; if (state === 'on') live++; } }
    card.marks[k]?.el.classList.toggle('closed', state === 'closed');
    card.marks[k]?.el.classList.toggle('future', state === 'future');
    card.marks[k]?.el.classList.toggle('unknown', state === 'unknown');
    if (card.halos[k]) card.halos[k].userData.strength = state === 'on' ? .45 + .55 * running(place, k, now) : 0;
    if (card.smoke[k]) card.smoke[k].userData.strength = smokeAt(place, k, now);
    $('panel').querySelector(`[data-site="${k}"]`)?.classList.toggle('closed', state === 'closed');
  });
  // coal zones count what has shut down; the others, what had already opened
  timeline.status(!all ? '' : place.coal_units?.length ? t('closedCount')(gone, all) : t('onCount')(live, dated));
  moment.update(now);
  card.river?.set(now);

  place.events.forEach((e, k) => {
    const el = card.spots[k]?.el;
    if (el) { el.hidden = stamp(e.date) > now + 1; el.classList.toggle('current', k === index); }
  });
  if (!changed) return;

  activeSite = event?.site ?? -1;
  const alarm = event?.kind === 'incident' || event?.kind === 'health';
  card.marks.forEach((m, k) => { m.el.classList.toggle('on', k === activeSite); m.el.classList.toggle('alert', alarm && k === activeSite); });
  if (!byUser) return;
  engaged = true;
  if (follow) aim();
}

/** The floating caption, tied by a stem to where the event happened. */
function placeCaption(card) {
  const caption = $('tl-card'), line = $('tl-stem').firstElementChild;
  line.style.display = 'none';
  if (caption.hidden) return;
  if (narrow()) {
    caption.style.left = caption.style.top = '';
    caption.style.bottom = `calc(34% + ${$('timeline').offsetHeight + 12}px)`;
    return;
  }
  caption.style.bottom = '';
  const w = caption.offsetWidth, h = caption.offsetHeight, right = innerWidth - $('panel').offsetWidth - 28;
  const floor = innerHeight - $('timeline').offsetHeight - 36 - h;
  const spot = card.spots[timeline.index];
  if (!spot) { caption.style.left = `${18 + side()}px`; caption.style.top = `${floor}px`; return; }
  const [x, y] = toScreen(spot.at.clone().applyMatrix4(card.holder.matrixWorld));
  const edge0 = 18 + side();
  const left = clamp(x - w / 2, edge0, Math.max(edge0, right - w));
  const above = y - h - 64 >= 84;
  const top = clamp(above ? y - h - 64 : y + 46, 84, Math.max(84, floor));
  caption.style.left = `${left}px`; caption.style.top = `${top}px`;
  const edge = above ? top + h : top;
  if (above ? y <= edge : y >= edge) return;
  line.style.display = '';
  line.setAttribute('x1', x); line.setAttribute('y1', y);
  line.setAttribute('x2', clamp(x, left + 14, left + w - 14)); line.setAttribute('y2', edge);
}

function writeText() {
  document.documentElement.lang = lang;
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  $('jump').innerHTML = places.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
  $('jump').setAttribute('aria-label', t('jump'));
  for (const [id, key] of [['as-row', 'row'], ['as-grid', 'grid'], ['help', 'help'], ['prev', 'prev'], ['next', 'next']]) {
    $(id).setAttribute('aria-label', t(key)); $(id).title = t(key);
  }
  $('credit').innerHTML = t('credit');
  const note = side => `<h2>${esc(why[lang][side].title)}</h2>${why[lang][side].text.map(p => `<p>${esc(p)}</p>`).join('')}${side === 'right' && why.contact ? `<p><a class="contact" href="mailto:${esc(why.contact)}">${esc(why.contact)}</a></p>` : ''}`;
  $('why-left').innerHTML = `<div>${note('left')}</div>`;
  const toGuide = `<p><a class="go" href="${report()}">${t('report')}</a></p>`;
  $('why-right').innerHTML = `<div>${note('right')}${toGuide}</div>`;
  $('why-body').innerHTML = note('left') + note('right') + toGuide;
  const about = data.about;
  $('about-body').innerHTML = `<h2>${esc(say(about.title))}</h2>${say(about.text).map(p => `<p>${esc(p)}</p>`).join('')}
    <p>${about.sources.map(link).join(' · ')}</p><p><small>${t('asOf')} ${esc(say(data.asOf))}</small></p>
    <p><small>Mapzen Terrain Tiles (AWS). Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.</small></p>`;
  cards.forEach(c => { c.tag.textContent = say(c.place.tag) || c.place.name; });
  if (opened >= 0) { writePanel(places[opened]); placeMarks(cards[opened]); timeline.repaint(caveat(places[opened])); }
}

/* ---------- input ---------- */
const relabel = mountPicker($('tools'), () => lang, $('lang'));
$('lang').onclick = () => { lang = lang === 'es' ? 'en' : 'es'; writeText(); chrome(); relabel(); };

// a new palette repaints the maps one at a time, starting with the one in front
let repaints = 0;
onPalette(async () => {
  const turn = ++repaints;
  ground.material.opacity = palette().shadow;
  frameMaterial.color.set(palette().frame);
  for (const card of cards) {
    card.halos.forEach(mesh => mesh.material.uniforms.uColour.value.set(palette().halo));
    card.smoke.forEach(mesh => mesh?.material.uniforms.uColour.value.set(palette().smoke));
  }
  const front = opened >= 0 ? opened : selected;
  const queue = cards.map((_, i) => i).sort((a, b) => Math.abs(a - front) - Math.abs(b - front));
  for (const i of queue) {
    if (turn !== repaints) return;
    if (!cards[i].terrain) continue;
    dress(cards[i]);
    renderer.shadowMap.needsUpdate = true;
    await new Promise(done => requestAnimationFrame(done));
  }
});
$('help').onclick = () => $('about').showModal();
$('why-open').onclick = () => $('why-dialog').showModal();
$('as-row').onclick = () => setView('row');
$('as-grid').onclick = () => setView('grid');
$('prev').onclick = () => select(selected - 1);
$('next').onclick = () => select(selected + 1);
$('back').onclick = shut;
$('follow').onclick = () => { setFollow(!follow); if (follow) { engaged = true; aim(); } };
$('overview').onclick = () => { setFollow(false); whole = true; aim(); };
$('jump').onchange = ev => (opened >= 0 ? open(Number(ev.target.value)) : select(Number(ev.target.value)));
addEventListener('keydown', ev => {
  if ($('about').open || $('why-dialog').open || ev.target.closest('select')) return;
  if (ev.key === 'Escape' && opened >= 0) shut();
  if (opened >= 0) {
    if (ev.target.matches('input')) return;
    if (ev.key === 'ArrowRight') timeline.later();
    if (ev.key === 'ArrowLeft') timeline.earlier();
    if (ev.key === ' ' && !ev.target.closest('button, a')) { ev.preventDefault(); timeline.toggle(); }
    return;
  }
  if (ev.key === 'ArrowRight') select(selected + 1);
  if (ev.key === 'ArrowLeft') select(selected - 1);
  if (ev.key === 'Enter' && !ev.target.closest('button, a')) open(selected);
});

const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), hover = { x: 0, y: 0 };
function cardAt(x, y) {
  pointer.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
  ray.setFromCamera(pointer, camera);
  return cards.findIndex(c => ray.intersectObject(c.holder, true).length);
}
let drag = null;
canvas.addEventListener('pointerdown', ev => { canvas.setPointerCapture(ev.pointerId); drag = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY }; });
canvas.addEventListener('pointermove', ev => {
  hover.x = ev.clientX / innerWidth * 2 - 1; hover.y = ev.clientY / innerHeight * 2 - 1;
  if (!drag || opened < 0) return;
  if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 6) setFollow(false);
  heading -= (ev.clientX - drag.x) * .006; // the sway carries on around wherever it is left
  goal.el = clamp(goal.el + (ev.clientY - drag.y) * .005, .45, 1.5);
  drag.x = ev.clientX; drag.y = ev.clientY;
});
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointerup', ev => {
  if (!drag) return;
  const dx = ev.clientX - drag.x0, moved = Math.hypot(dx, ev.clientY - drag.y0);
  drag = null;
  if (opened >= 0) return;
  if (view === 'row' && Math.abs(dx) > 50) return select(selected - Math.sign(dx));
  if (moved > 8) return;
  const i = cardAt(ev.clientX, ev.clientY);
  if (i >= 0) (i === selected || view === 'grid' ? open(i) : select(i));
});
canvas.addEventListener('wheel', ev => {
  ev.preventDefault();
  if (opened >= 0) { setFollow(false); goal.dist = clamp(goal.dist * Math.exp(ev.deltaY * .001), 5, 80); }
}, { passive: false });

/* ---------- loop ---------- */
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', () => { resize(); chrome(); placeMoment(); aim(); });

const point = new THREE.Vector3();
const focusRender = tiltShift(renderer);
let blur = 0;
function toScreen(v) {
  point.copy(v).project(camera);
  return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
let last = performance.now();
resize(); writeText(); chrome();
if (params.get('place') && places[selected].id === params.get('place')) open(selected); else aim();
Object.assign(cam, goal);

renderer.setAnimationLoop(time => {
  const dt = Math.min(.25, (time - last) / 1000); last = time;
  const k = still.matches ? 1 : 1 - Math.exp(-dt * 5);
  let moving = false;
  cards.forEach((card, i) => {
    const [x, z] = home(i), p = card.holder.position;
    if (Math.abs(p.x - x) + Math.abs(p.z - z) > .002) moving = true;
    p.x = lerp(p.x, x, k); p.z = lerp(p.z, z, k);
    const size = opened < 0 ? sizeOf(i) : 1;
    if (Math.abs(card.size - size) > .002) moving = true;
    card.size = lerp(card.size, size, k);
    card.holder.scale.setScalar(card.scale * card.size);
    card.holder.visible = opened < 0 || opened === i;
    // names are drawn smaller on an opened map, which is seen from much closer
    if (card.names) {
      card.nameScale = lerp(card.nameScale ?? 1, opened === i ? .6 : 1, k);
      for (const name of card.names.children) name.scale.set(name.userData.size[0] * card.nameScale, name.userData.size[1] * card.nameScale, 1);
    }
    // the card in hand leans towards the pointer
    const lean = opened < 0 && i === selected && !still.matches;
    card.holder.rotation.x = lerp(card.holder.rotation.x, lean ? hover.y * .045 : 0, k);
    card.holder.rotation.z = lerp(card.holder.rotation.z, lean ? -hover.x * .045 : 0, k);
    // a larger card is lifted so that its base stays on the table
    card.holder.position.y = lerp(card.holder.position.y, BASE * (1 - card.size) + (lean && view === 'row' ? .25 : 0), k);
  });
  if (opened >= 0) {
    timeline.tick(dt);
    if (!drag && !still.matches) turned += dt;
    goal.az = heading + SWAY * Math.sin(turned * 2 * Math.PI / PERIOD);
  }
  for (const key in cam) cam[key] = lerp(cam[key], goal[key], k);

  const focus = cards[selected].holder.position;
  frame.position.set(focus.x, 0, focus.z);
  frame.scale.set(cards[selected].size, 1, cards[selected].size);
  frame.visible = opened < 0;
  // the grid is wider than one map: the light steps back so that every card still casts its relief
  const grid = opened < 0 && view === 'grid' ? board() : null;
  const reach = grid ? Math.max(grid.cols * CELL_W, grid.rows * CELL_H) / 2 + 1 : 11, back = reach / 11;
  if (sun.shadow.camera.right !== reach) {
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 50 * back });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }
  sun.position.set(cam.x - 8 * back, 12 * back, cam.z - 5 * back); sun.target.position.set(cam.x, 0, cam.z);
  if (moving) renderer.shadowMap.needsUpdate = true;

  camera.position.set(
    cam.x + Math.sin(cam.az) * Math.cos(cam.el) * cam.dist,
    cam.y + Math.sin(cam.el) * cam.dist,
    cam.z + Math.cos(cam.az) * Math.cos(cam.el) * cam.dist);
  camera.lookAt(cam.x, cam.y, cam.z);
  camera.setViewOffset(innerWidth, innerHeight, cam.shiftX, cam.shiftY, innerWidth, innerHeight);
  camera.updateMatrixWorld();
  // the gallery stays crisp; an opened place gets the miniature focus
  blur = lerp(blur, opened >= 0 ? clamp((1.45 - cam.el) / .45, 0, 1) : 0, k);
  focusRender(scene, camera, cam.dist, blur, [.5 - cam.shiftX / innerWidth, .5 + cam.shiftY / innerHeight]);

  cards.forEach((card, i) => {
    const show = opened < 0 && (view === 'grid' || Math.abs(i - selected) <= 1);
    card.tag.hidden = !show;
    if (!show) return;
    const p = card.holder.position;
    const thumb = view === 'grid' && sizeOf(i) === 1;
    card.tag.classList.toggle('thumb', thumb);
    card.tag.classList.toggle('hero', view === 'grid' && !thumb);
    // a thumbnail's name wraps rather than run into its neighbour
    card.tag.style.maxWidth = thumb ? `${Math.round(toScreen(point.set(p.x + CELL_W / 2, BASE, p.z))[0] - toScreen(point.set(p.x - CELL_W / 2, BASE, p.z))[0]) - 6}px` : '';
    const [x, y] = toScreen(point.set(p.x, BASE, p.z + SW * card.size / 2 + 1));
    card.tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -20%)`;
  });
  if (opened >= 0) {
    const card = cards[opened];
    card.holder.updateMatrixWorld();
    card.halos.forEach((mesh, i) => {
      const u = mesh.material.uniforms;
      u.uTime.value = still.matches ? .5 : time / 1000 + i * .7;
      u.uOn.value = lerp(u.uOn.value, mesh.userData.strength ?? 1, k);
      u.uBoost.value = lerp(u.uBoost.value, i === activeSite ? 1 : 0, k);
      mesh.visible = u.uOn.value > .01;
    });
    // particle size is given in pixels: convert from map units for this window
    const perUnit = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)) * card.scale;
    card.smoke.forEach((mesh, i) => {
      if (!mesh) return;
      const u = mesh.material.uniforms;
      u.uTime.value = still.matches ? 4 : time / 1000 + i * 3.1;
      u.uStrength.value = lerp(u.uStrength.value, mesh.userData.strength ?? 0, k);
      u.uScale.value = perUnit;
      mesh.visible = u.uStrength.value > .01;
    });
    card.river?.flow(still.matches ? 0 : time / 1000);
    const shared = {};
    card.spots.forEach((spot, i) => {
      if (!spot?.el || spot.el.hidden) return;
      const n = shared[spot.key] = (shared[spot.key] ?? -1) + 1, r = i === timeline.index ? 0 : n && Math.min(24, 8 + n * 1.2), a = n * 2.4;
      const [x, y] = toScreen(spot.at.clone().applyMatrix4(card.holder.matrixWorld));
      spot.el.style.transform = `translate(${x + Math.cos(a) * r}px, ${y + Math.sin(a) * r}px)`;
    });
    placeCaption(card);
    const taken = [];
    for (const mark of card.marks) {
      if (!mark) continue;
      let [x, y] = toScreen(mark.at.clone().applyMatrix4(card.holder.matrixWorld));
      while (taken.some(([px, py]) => Math.hypot(px - x, py - y) < 20)) x += 21;
      taken.push([x, y]);
      mark.el.style.transform = `translate(${x}px, ${y}px)`;
      // a name that would run off the screen goes to the left of its pin
      mark.el.classList.toggle('flip', x + 20 + mark.el.lastElementChild.offsetWidth > innerWidth - 8);
    }
  }
});
/* ---------- loading ---------- */
// Everything is fetched and cut before the page is shown, and the bar says how far it has got.
/** A frame for the bar to move in; the timeout covers a tab left in the background, where no frames come. */
const breathe = () => new Promise(done => { requestAnimationFrame(() => setTimeout(done, 0)); setTimeout(done, 250); });
/** Wait for every job, failed or not, reporting each one as it ends. */
async function tally(jobs, step) {
  let done = 0;
  return Promise.all(jobs.map(job => job.catch(() => null).then(value => { step(++done / jobs.length); return value; })));
}

// the names are drawn into the maps, so the serif has to be in first
const serif = Promise.race([Promise.all(['500', '600'].map(w => document.fonts.load(`${w} 96px Fraunces`))), new Promise(done => setTimeout(done, 3000))]).catch(() => {});
const mapped = cards.filter(card => card.place.map);
const maps = await tally(mapped.map(card => keep(card.place.map).then(b => b.text()).then(JSON.parse)), f => progress(.04 + .2 * f, t('loadMaps')));
const tiles = maps.flatMap((map, i) => (map ? tileFiles(map, mapped[i].place.tiles) : []));
await tally(tiles.map(tile => keep(tile.url)), f => progress(.24 + .36 * f, t('loadTiles')));
await serif;

// the selected card first, then its neighbours
const order = cards.map((_, i) => i).sort((a, b) => Math.abs(a - selected) - Math.abs(b - selected));
for (const [n, i] of order.entries()) {
  progress(.6 + .38 * n / order.length, `${t('loadCut')} ${n + 1}/${order.length}`);
  await breathe();
  await cut(cards[i]);
}
// a few frames under the screen, so that the first one seen is already drawn
progress(1, t('loadDone'));
for (let i = 0; i < 3; i++) await breathe();
$('loading').classList.add('done');
setTimeout(() => { $('loading').hidden = true; }, 500);
