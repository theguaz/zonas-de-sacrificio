// Six colour palettes for the whole site: page, panels and the painted maps.
// The darkest one is the default; the choice is remembered in this browser.

// What every palette says about a map. Colours are [r, g, b] where they are blended pixel by pixel.
const chart = (official, company, limit, ok, warn) => ({ official, company, bad: limit, ok, warn });

export const PALETTES = {
  cobre: {
    name: { es: 'Noche y cobre', en: 'Night & copper' },
    swatches: ['#262a2e', '#e0965f', '#9a4a2c', '#b07444', '#d9d6cf'],
    scheme: 'dark',
    css: {
      backdrop: 'radial-gradient(ellipse 70% 75% at 50% 48%, #30353a 0%, #24282b 55%, #191c1f 100%)',
      bg: '#202326', 'bg-ink': '#e4dfd6', panel: 'rgba(22, 24, 27, .9)', solid: '#1f2225', 'panel-ink': '#ebe6dc',
      line: 'rgba(201, 119, 74, .5)', accent: '#d08050', 'accent-ink': '#16181a', link: '#f0b28c', hover: '#3a3f45',
      tag: 'rgba(22, 24, 27, .92)', 'tag-ink': '#ebe6dc', pin: '#d4622c', closed: '#75787c',
      ...chart('#62d8cd', '#f0b449', '#ff7a5c', '#7fbf7a', '#f0b449'),
    },
    map: {
      land: [[0, [88, 90, 93]], [300, [95, 92, 89]], [900, [116, 93, 77]], [1800, [150, 94, 62]], [3000, [180, 108, 68]], [4200, [204, 156, 126]], [5500, [242, 240, 236]]],
      shade: [.6, 1.38, 1.9], sea: [33, 46, 56], shore: [52, 72, 84],
      contour: [212, 134, 88], contourMinor: .2, contourMajor: .42,
      industry: 'rgba(224, 112, 60, .42)', industryLine: 'rgba(245, 158, 104, .9)',
      road: 'rgba(224, 218, 208, .55)', roadMinor: 'rgba(224, 218, 208, .26)',
      stream: 'rgba(122, 178, 200, .75)', coast: 'rgba(146, 196, 214, .85)', river: '#93cbdd',
      label: '#efeae0', labelHalo: 'rgba(22, 24, 27, .85)', grainDark: 'rgba(0, 0, 0, .1)', grainLight: 'rgba(255, 255, 255, .05)',
    },
    sides: ['#6a5248', '#4d3e38'], halo: '#ff8440', frame: '#d08050', smoke: '#dcd8d0', shadow: .5,
  },
  arena: {
    name: { es: 'Arena', en: 'Sand' },
    swatches: ['#b87a3c', '#cc8450', '#d9a975', '#e6c393', '#f4e4c4'],
    scheme: 'light',
    css: {
      backdrop: 'radial-gradient(ellipse 70% 75% at 50% 48%, #f7ebcd 0%, #efdcb5 60%, #e4c999 100%)',
      bg: '#ecd9b2', 'bg-ink': '#3a2412', panel: 'rgba(232, 199, 152, .93)', solid: '#edd5ab', 'panel-ink': '#2f1d0c',
      line: 'rgba(150, 88, 36, .45)', accent: '#94481a', 'accent-ink': '#fff5e4', link: '#6e3308', hover: '#dbb079',
      tag: 'rgba(232, 199, 152, .96)', 'tag-ink': '#2f1d0c', pin: '#a8421b', closed: '#80746a',
      ...chart('#0a5f58', '#7c4c00', '#97240f', '#356f31', '#8a5a00'),
    },
    map: {
      land: [[0, [244, 229, 197]], [600, [240, 219, 180]], [1400, [230, 194, 146]], [2400, [217, 167, 115]], [3400, [204, 132, 80]], [4200, [226, 198, 172]], [5500, [253, 249, 241]]],
      shade: [.8, 1.1, 1], sea: [190, 204, 190], shore: [164, 185, 174],
      contour: [150, 78, 30], contourMinor: .34, contourMajor: .7,
      industry: 'rgba(150, 62, 22, .36)', industryLine: 'rgba(118, 48, 14, .82)',
      road: 'rgba(82, 48, 22, .72)', roadMinor: 'rgba(82, 48, 22, .42)',
      stream: 'rgba(66, 110, 128, .82)', coast: 'rgba(56, 94, 108, .9)', river: '#47798a',
      label: '#33200f', labelHalo: 'rgba(247, 233, 205, .85)', grainDark: 'rgba(110, 70, 30, .08)', grainLight: 'rgba(255, 250, 236, .12)',
    },
    sides: ['#d9a975', '#c0824e'], halo: '#b63310', frame: '#94481a', smoke: '#6e5a48', shadow: .2,
  },
  glaciar: {
    name: { es: 'Glaciar', en: 'Glacier' },
    swatches: ['#375468', '#468a9b', '#9fd1db', '#88a0ad', '#d3e1e8'],
    scheme: 'dark',
    css: {
      backdrop: 'radial-gradient(ellipse 70% 75% at 50% 48%, #c6d8df 0%, #b0c7d1 55%, #94aebb 100%)',
      bg: '#aec5cf', 'bg-ink': '#102c3b', panel: 'rgba(48, 78, 97, .93)', solid: '#324f63', 'panel-ink': '#eef6f9',
      line: 'rgba(159, 209, 219, .42)', accent: '#9fd1db', 'accent-ink': '#102c3b', link: '#b9e8f0', hover: '#46697e',
      tag: 'rgba(213, 227, 234, .96)', 'tag-ink': '#102c3b', pin: '#b6432c', closed: '#73838d',
      ...chart('#86e4da', '#ffcb72', '#ff9d86', '#a6e6a0', '#ffcb72'),
    },
    map: {
      land: [[0, [216, 229, 234]], [600, [199, 217, 225]], [1400, [170, 196, 208]], [2400, [138, 162, 175]], [3400, [108, 134, 150]], [4200, [190, 208, 218]], [5500, [249, 252, 253]]],
      shade: [.8, 1.1, 1], sea: [118, 173, 186], shore: [92, 153, 168],
      contour: [52, 82, 102], contourMinor: .3, contourMajor: .62,
      industry: 'rgba(176, 72, 48, .34)', industryLine: 'rgba(128, 42, 26, .8)',
      road: 'rgba(38, 62, 78, .72)', roadMinor: 'rgba(38, 62, 78, .42)',
      stream: 'rgba(32, 100, 122, .85)', coast: 'rgba(28, 68, 88, .9)', river: '#226880',
      label: '#102c3b', labelHalo: 'rgba(238, 246, 249, .86)', grainDark: 'rgba(30, 60, 80, .08)', grainLight: 'rgba(255, 255, 255, .12)',
    },
    sides: ['#5d7d8f', '#456578'], halo: '#c4432c', frame: '#375468', smoke: '#44586a', shadow: .22,
  },
  salvia: {
    name: { es: 'Salvia', en: 'Sage' },
    swatches: ['#5e6644', '#929873', '#bcc09e', '#cfd0ba', '#e4e5d2'],
    scheme: 'light',
    css: {
      backdrop: 'radial-gradient(ellipse 70% 75% at 50% 48%, #ebecdd 0%, #dbddca 55%, #c3c6ac 100%)',
      bg: '#d8dac6', 'bg-ink': '#2a2f1e', panel: 'rgba(190, 194, 161, .94)', solid: '#cfd1ba', 'panel-ink': '#202414',
      line: 'rgba(94, 102, 68, .48)', accent: '#4d5535', 'accent-ink': '#f4f5e6', link: '#2b4608', hover: '#a8ad87',
      tag: 'rgba(207, 209, 187, .97)', 'tag-ink': '#202414', pin: '#9c3d26', closed: '#6e6e60',
      ...chart('#0a524b', '#6d4300', '#8a2410', '#2a5f26', '#7a5200'),
    },
    map: {
      land: [[0, [229, 230, 211]], [600, [213, 216, 192]], [1400, [188, 192, 158]], [2400, [162, 166, 128]], [3400, [145, 151, 114]], [4200, [201, 203, 183]], [5500, [249, 249, 241]]],
      shade: [.8, 1.1, 1], sea: [174, 196, 188], shore: [148, 175, 168],
      contour: [84, 90, 54], contourMinor: .32, contourMajor: .65,
      industry: 'rgba(150, 68, 38, .36)', industryLine: 'rgba(108, 44, 22, .8)',
      road: 'rgba(54, 56, 36, .7)', roadMinor: 'rgba(54, 56, 36, .4)',
      stream: 'rgba(58, 108, 116, .82)', coast: 'rgba(48, 86, 92, .9)', river: '#3f747a',
      label: '#202414', labelHalo: 'rgba(239, 240, 225, .86)', grainDark: 'rgba(60, 64, 36, .08)', grainLight: 'rgba(255, 255, 244, .12)',
    },
    sides: ['#929873', '#737a57'], halo: '#b0391a', frame: '#4d5535', smoke: '#55574a', shadow: .2,
  },
  crepusculo: {
    name: { es: 'Crepúsculo', en: 'Dusk' },
    swatches: ['#7d708c', '#c98773', '#c99ea2', '#cdb6c4', '#f2d0c0'],
    scheme: 'dark',
    css: {
      backdrop: 'linear-gradient(180deg, #c1bcd3 0%, #dcc4d0 52%, #f3cfc0 100%)',
      bg: '#dcc4d0', 'bg-ink': '#2c2236', panel: 'rgba(100, 87, 118, .93)', solid: '#675a7a', 'panel-ink': '#fcf2ef',
      line: 'rgba(242, 208, 192, .45)', accent: '#f2d0c0', 'accent-ink': '#33273d', link: '#ffdccb', hover: '#827394',
      tag: 'rgba(243, 223, 219, .96)', 'tag-ink': '#33273d', pin: '#a63d2b', closed: '#857c8c',
      ...chart('#9df3e8', '#ffd391', '#ffbaa8', '#c2f2ba', '#ffd391'),
    },
    map: {
      land: [[0, [239, 217, 215]], [600, [227, 207, 213]], [1400, [205, 182, 196]], [2400, [201, 158, 162]], [3400, [201, 135, 115]], [4200, [227, 197, 197]], [5500, [253, 246, 244]]],
      shade: [.8, 1.1, 1], sea: [176, 174, 204], shore: [154, 150, 186],
      contour: [120, 74, 90], contourMinor: .3, contourMajor: .62,
      industry: 'rgba(160, 62, 50, .36)', industryLine: 'rgba(122, 40, 34, .8)',
      road: 'rgba(68, 50, 76, .68)', roadMinor: 'rgba(68, 50, 76, .38)',
      stream: 'rgba(78, 92, 156, .82)', coast: 'rgba(80, 66, 118, .9)', river: '#515f9a',
      label: '#33273d', labelHalo: 'rgba(251, 237, 233, .86)', grainDark: 'rgba(90, 60, 90, .08)', grainLight: 'rgba(255, 246, 242, .12)',
    },
    sides: ['#9a86a0', '#7d708c'], halo: '#b43628', frame: '#7d708c', smoke: '#5b4a62', shadow: .2,
  },
  tinta: {
    name: { es: 'Tinta', en: 'Ink' },
    swatches: ['#1e1d18', '#454338', '#8f8a78', '#dacfb7', '#f2ead6'],
    scheme: 'light',
    css: {
      backdrop: 'radial-gradient(ellipse 70% 75% at 50% 48%, #f7f0de 0%, #efe6cf 60%, #ded3b8 100%)',
      bg: '#efe6cf', 'bg-ink': '#1e1d18', panel: 'rgba(242, 234, 214, .95)', solid: '#f2ead6', 'panel-ink': '#1e1d18',
      line: 'rgba(30, 29, 24, .55)', accent: '#1e1d18', 'accent-ink': '#f2ead6', link: '#3a382c', hover: '#dacfb7',
      tag: 'rgba(242, 234, 214, .97)', 'tag-ink': '#1e1d18', pin: '#1e1d18', closed: '#8f8a78',
      ...chart('#1e1d18', '#6f6a58', '#8f2f1c', '#4a6f40', '#80620f'),
    },
    map: {
      land: [[0, [242, 234, 214]], [600, [232, 223, 201]], [1400, [213, 202, 177]], [2400, [183, 175, 153]], [3400, [148, 141, 122]], [4200, [210, 204, 188]], [5500, [251, 247, 237]]],
      shade: [.72, 1.12, 1.4], sea: [216, 205, 181], shore: [196, 186, 162],
      contour: [66, 64, 52], contourMinor: .46, contourMajor: .82,
      industry: 'rgba(30, 29, 24, .3)', industryLine: 'rgba(30, 29, 24, .88)',
      road: 'rgba(30, 29, 24, .72)', roadMinor: 'rgba(30, 29, 24, .4)',
      stream: 'rgba(30, 29, 24, .62)', coast: 'rgba(30, 29, 24, .9)', river: '#1e1d18',
      label: '#1e1d18', labelHalo: 'rgba(242, 234, 214, .9)', grainDark: 'rgba(50, 46, 34, .1)', grainLight: 'rgba(255, 252, 240, .12)',
    },
    sides: ['#8f8a78', '#565245'], halo: '#1e1d18', frame: '#1e1d18', smoke: '#343228', shadow: .18,
  },
};

const DEFAULT = 'cobre', KEY = 'mapocho-palette';
const known = id => Object.hasOwn(PALETTES, id ?? '');
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = id => { try { localStorage.setItem(KEY, id); } catch { /* private window */ } };

const asked = new URLSearchParams(location.search).get('pal');
let active = known(asked) ? asked : known(stored()) ? stored() : DEFAULT;
if (known(asked)) remember(asked);
const listeners = [];

export const palette = () => PALETTES[active];
export const onPalette = fn => listeners.push(fn);

function apply() {
  const root = document.documentElement, p = palette();
  root.dataset.palette = active;
  root.style.colorScheme = p.scheme;
  for (const [key, value] of Object.entries(p.css)) root.style.setProperty(`--${key}`, value);
}

export function setPalette(id) {
  if (!known(id) || id === active) return;
  active = id;
  remember(id);
  const url = new URL(location.href);
  if (url.searchParams.has('pal')) { url.searchParams.delete('pal'); history.replaceState(null, '', url); }
  apply();
  listeners.forEach(fn => fn());
}

/** A small button with a menu of the palettes, placed in `container` before `before`. */
export function mountPicker(container, lang = () => 'es', before = null) {
  const wrap = document.createElement('div');
  wrap.className = 'pal';
  wrap.innerHTML = '<button type="button" class="pal-button" aria-haspopup="menu" aria-expanded="false"><i></i></button><div class="pal-menu" role="menu" hidden></div>';
  container.insertBefore(wrap, before);
  const [button, menu] = wrap.children;
  const ring = p => `conic-gradient(${p.swatches.map((c, i) => `${c} ${i * 20}% ${(i + 1) * 20}%`).join(', ')})`;
  function label() {
    const word = lang() === 'en' ? 'Palette' : 'Paleta';
    button.setAttribute('aria-label', `${word}: ${palette().name[lang()]}`);
    button.title = word;
    button.firstChild.style.background = ring(palette());
    for (const item of menu.children) item.setAttribute('aria-checked', item.dataset.id === active);
  }
  function show(open) {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (!open) return;
    menu.replaceChildren(...Object.entries(PALETTES).map(([id, p]) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.dataset.id = id;
      item.setAttribute('role', 'menuitemradio');
      item.innerHTML = `<span>${p.name[lang()]}</span><em>${p.swatches.map(c => `<i style="background:${c}"></i>`).join('')}</em>`;
      item.onclick = () => setPalette(id);
      return item;
    }));
    label();
    menu.querySelector('[aria-checked="true"]').focus();
  }
  button.onclick = () => show(menu.hidden);
  document.addEventListener('pointerdown', ev => { if (!menu.hidden && !wrap.contains(ev.target)) show(false); }, true);
  // while the menu is open the page's own shortcuts stay quiet
  document.addEventListener('keydown', ev => {
    if (menu.hidden) return;
    ev.stopPropagation();
    if (ev.key === 'Escape') { show(false); button.focus(); }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      const items = [...menu.children], at = items.indexOf(document.activeElement);
      items[(at + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  }, true);
  onPalette(label);
  label();
  return label;
}

apply();
addEventListener('pageshow', ev => { if (ev.persisted && known(stored())) setPalette(stored()); });
