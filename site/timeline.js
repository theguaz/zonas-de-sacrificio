// Playback over a place's dated events, in the manner of the spill timeline: a time slider that
// can be dragged, continuous play that holds on each event, previous/next and speed.

const TRAVEL = 1.6, HOLD = 4.2; // seconds moving to an event, and resting on it

/** "2019", "2019-05", "2019-05-28" or "2019-05-28T07:00" as a time in ms. */
export const stamp = value => {
  const [day, clock = '0:0'] = value.split('T');
  const [y, m = 1, d = 1] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d, ...clock.split(':').map(Number));
};
const DAYS = 864e5;

/** Piecewise-linear lookup over two parallel, rising lists. */
function interp(xs, ys, x) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * ((x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1));
  return ys[ys.length - 1];
}

/** Slider positions: in proportion to time, with a minimum gap so close dates stay apart. */
function spread(times) {
  const span = times[times.length - 1] - times[0] || 1;
  const at = times.map(t => (t - times[0]) / span);
  const gap = Math.min(.08, 1 / Math.max(1, at.length - 1));
  for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1] + gap);
  at[at.length - 1] = Math.min(at[at.length - 1], 1);
  for (let i = at.length - 2; i >= 0; i--) at[i] = Math.min(at[i], at[i + 1] - gap);
  return at;
}

export function createTimeline(dock, card, { words, say, date, monthYear, dayMonth, onChange }) {
  dock.innerHTML = `
    <p class="tl-title"></p>
    <div class="tl-bar">
      <button class="tl-play"></button>
      <button class="tl-prev">⏮</button>
      <button class="tl-next">⏭</button>
      <output class="tl-date"></output>
      <div class="tl-track"><div class="tl-ticks"></div><input class="tl-scrub" type="range" min="0" max="1000" value="0"></div>
      <button class="tl-speed">1×</button>
    </div>
    <p class="tl-foot"><b class="tl-status"></b> <span class="tl-note"></span></p>`;
  const $ = selector => dock.querySelector(selector);
  let events = [], times = [], nodes = [], positions = [], keys = [], values = [];
  let now = 0, end = 0, index = -1, playing = false, playhead = 0, speed = 1, dirty = false, byUser = false, note = '';

  function labels() {
    const set = (el, text) => { el.setAttribute('aria-label', text); el.title = text; };
    set($('.tl-play'), words(playing ? 'pause' : 'play'));
    set($('.tl-prev'), words('earlier'));
    set($('.tl-next'), words('later'));
    set($('.tl-speed'), words('speed'));
    $('.tl-scrub').setAttribute('aria-label', words('scrub'));
    $('.tl-title').textContent = words('chronography');
    $('.tl-play').textContent = playing ? '❚❚' : '▶';
    $('.tl-speed').textContent = `${speed}×`;
    $('.tl-note').textContent = note;
  }
  function caption() {
    const event = events[index];
    if (!event) return;
    card.innerHTML = `<time></time><h3></h3><p></p><div class="meta"><span class="chip"></span><span class="count">${index + 1} / ${events.length}</span></div>`;
    card.className = `k-${event.kind || ''}`;
    card.querySelector('time').textContent = [date(event.date), event.date.split('T')[1], event.kind && words('kinds')[event.kind]].filter(Boolean).join(' · ');
    card.querySelector('p').textContent = say(event);
    for (const [selector, text] of [['h3', say(event.title)], ['.chip', say(event.status)]]) {
      card.querySelector(selector).textContent = text;
      card.querySelector(selector).hidden = !text;
    }
    if (event.src) {
      const source = Object.assign(document.createElement('a'), { target: '_blank', rel: 'noopener', textContent: event.src[0], href: event.src[1] });
      card.querySelector('.meta').append(source);
    }
  }
  function render() {
    let found = -1;
    while (found + 1 < events.length && times[found + 1] <= now + 1) found++;
    const changed = found !== index;
    index = found;
    const held = index >= 0 && now - times[index] <= 1;
    // between events a few weeks apart the readout counts days; across years, months
    const close = index >= 0 && index + 1 < events.length && times[index + 1] - times[index] < 60 * DAYS;
    const clock = held && events[index].date.split('T')[1];
    $('.tl-date').textContent = held ? [date(events[index].date), clock].filter(Boolean).join(' · ') : close ? date(new Date(now).toISOString().slice(0, 10)) : monthYear(now);
    const at = Math.round(interp(nodes, positions, now) * 1000);
    $('.tl-scrub').value = at; fill(at);
    if (changed) caption();
    onChange({ now, index, changed, byUser });
  }
  const move = (to, user = true) => { now = to; byUser = user; dirty = true; };
  /** A tick per event; under them the year where it changes, and days where a year is long on the bar. */
  function ticks() {
    let labelled = null, year = '';
    const gap = Math.max(.075, 46 / ($('.tl-track').clientWidth || innerWidth - 60)); // a label needs about 46px
    $('.tl-ticks').innerHTML = nodes.map((t, i) => {
      const left = `left:${positions[i] * 100}%`, y = String(new Date(t).getUTCFullYear());
      let out = i < events.length ? `<i class="k-${events[i].kind || ''}" style="${left}"></i>` : '';
      const room = labelled === null || positions[i] - labelled > gap;
      const day = y === year && i < events.length && events[i].date.length > 7;
      if (room && (y !== year || day)) { out += `<b style="${left}">${y !== year ? y : dayMonth(t)}</b>`; year = y; labelled = positions[i]; }
      return out;
    }).join('');
  }
  /** The filled part of the track follows the slider. */
  const fill = value => $('.tl-scrub').style.setProperty('--at', `${value / 10}%`);

  function play(on) {
    playing = on && events.length > 0;
    if (playing) {
      if (now >= end - 1) { now = times[0]; index = -1; }
      playhead = interp(values, keys, now);
      byUser = true; dirty = true;
    }
    labels();
  }
  function go(i) {
    if (!events.length) return;
    play(false);
    index = -1; // tell the map even when the date does not change
    move(times[Math.max(0, Math.min(events.length - 1, i))]);
    render(); dirty = false;
  }
  const earlier = () => go(times.findLastIndex(t => t < now - 1));
  const later = () => { const i = times.findIndex(t => t > now + 1); go(i < 0 ? events.length - 1 : i); };

  // the labels are spaced in pixels, so they are laid out again when the bar changes width
  new ResizeObserver(() => { if (events.length) ticks(); }).observe($('.tl-track'));

  $('.tl-play').onclick = () => play(!playing);
  $('.tl-prev').onclick = earlier;
  $('.tl-next').onclick = later;
  $('.tl-speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? .5 : 1; labels(); };
  $('.tl-scrub').oninput = ev => { play(false); fill(ev.target.value); move(interp(positions, nodes, ev.target.value / 1000)); };

  return {
    /** Start on the first event of a new list, paused. `until` is the date the facts run to. */
    load(list, { until, caveat = '' }) {
      play(false);
      events = list; note = caveat; index = -1; byUser = false;
      if (!events.length) return;
      times = events.map(e => stamp(e.date));
      end = Math.max(stamp(until), times[times.length - 1]);
      nodes = end > times[times.length - 1] ? [...times, end] : times;
      positions = spread(nodes);

      keys = [0]; values = [times[0]];
      const step = (seconds, value) => { keys.push(keys[keys.length - 1] + seconds); values.push(value); };
      step(HOLD, times[0] + 1);
      for (let i = 1; i < times.length; i++) { step(TRAVEL, times[i]); step(HOLD, times[i] + 1); }
      if (end > times[times.length - 1] + 1) step(TRAVEL, end);

      ticks();
      now = times[0];
      labels(); render();
    },
    /** Call once per drawn frame. */
    tick(dt) {
      if (playing) {
        playhead += dt * speed;
        now = interp(keys, values, playhead);
        dirty = true;
        if (playhead >= keys[keys.length - 1]) { now = end; playing = false; labels(); }
      }
      if (dirty && events.length) { dirty = false; render(); }
    },
    /** Redraw everything: after a language change, or once the terrain has arrived. */
    repaint(caveat = note) {
      note = caveat; labels();
      if (!events.length) return;
      ticks(); index = -1; render();
    },
    status(text) { $('.tl-status').textContent = text; },
    go, earlier, later,
    toggle: () => play(!playing),
    pause: () => play(false),
    get index() { return index; },
  };
}
