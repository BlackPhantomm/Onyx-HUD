// Onyx HUD: what the game says goes in, the pieces move, and the editor.
// Created by BlckPhantom
'use strict';
{
const $ = (s) => document.querySelector(s), stage = $('#stage'), panel = $('#panel');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v) => (Number.isFinite(v) ? v : 0);
const post = (name, data) => fetch('/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, data }) }).catch(() => {});

let setup = { units: 'mph', look: 'Onyx', logo: '', without: {} };
let layout = LOOKS.Onyx(), shown = false, editing = false, tab = 'foot', chosen = 'speed', tint = 'color';
let game = { mode: 'foot' };          // the last the game said, as it said it
let extra = {};                       // what other scripts put on: name -> { value, label, icon, color }
let look = { metric: false, logo: '', lamps: [], meters: [], lines: [] };   // for draw.js
let share = {}, text = {};            // where everything should be now
const now = {};                       // and where it is on the screen, on its way there
const past = [];                      // layouts before each change, for Undo
const el = {}, parts = {};

// ------------------------------------------------------------- what to show

const KNOWN = {
  food: { label: 'Food', icon: 'food', color: AMBER },
  thirst: { label: 'Thirst', icon: 'cup', color: '#6fe0ff' },
  stress: { label: 'Stress', icon: 'stress', color: '#c79bff' },
  seatbelt: { label: 'Seatbelt', icon: 'belt' },
  credit: { label: 'Credit' },
};
const FIRST = ['food', 'thirst', 'stress'];
const cash = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

// While editing on foot, the boat gauge needs numbers too.
const SAMPLE = {
  car: { speed: 32, fuel: 0.62, body: 0.91, engine: true }, bike: { speed: 27, fuel: 0.48, body: 0.97, engine: true, roll: 14, pitch: 0 },
  boat: { speed: 16, fuel: 0.7, body: 1, engine: true, depth: 6 }, air: { speed: 44, fuel: 0.68, alt: 195, over: 126, roll: -9, pitch: 4 }, foot: {},
};
function current() {
  if (!editing) return game;
  const all = { ...game, mode: tab, talk: true };
  if (game.mode !== tab) Object.assign(all, { speed: false, fuel: false, body: false, engine: false, locked: false, depth: false, roll: false, pitch: false }, SAMPLE[tab]);
  for (const [k, v] of Object.entries({ health: 86, armor: 55, stamina: 70, heading: 38, street: 'Street name', money: { cash: 2310, bank: 14350 }, job: { label: 'Your job' } })) {
    if (all[k] === undefined || all[k] === false) all[k] = v;
  }
  return all;
}

// Turns what the game said into shares and words. Draws a piece again only when it
// gets something new to show, such as a bar for thirst.
function read() {
  const g = current(), metric = setup.units === 'kmh', high = metric ? 1 : 3.28084, entries = Object.entries(extra);
  const meters = [];
  const meta = (name, e) => ({ name, label: e.label || KNOWN[name]?.label || name, icon: e.icon || KNOWN[name]?.icon || 'star', color: e.color || KNOWN[name]?.color || WHITE });
  const bars = entries.filter(([name, e]) => typeof e.value === 'number' && name !== 'voice_range');
  bars.sort(([a], [b]) => (FIRST.indexOf(a) + 99) % 99 - (FIRST.indexOf(b) + 99) % 99 || (a < b ? -1 : 1));
  for (const [name, e] of bars.slice(0, 8)) meters.push(meta(name, e));
  if (typeof g.stamina === 'number') meters.splice(Math.min(3, meters.filter((m) => FIRST.includes(m.name)).length), 0, { name: 'stamina', label: 'Stamina', icon: 'bolt', color: '#d9f26b' });
  const lamps = [{ name: 'lock', icon: 'lock' }, { name: 'engine', icon: 'engine', color: WHITE }];
  for (const [name, e] of entries) if (typeof e.value === 'boolean' && lamps.length < 6) lamps.push({ ...meta(name, e), color: e.color });
  const lines = [], has = g.money && typeof g.money === 'object' ? g.money : {}, job = g.job && typeof g.job === 'object' ? g.job : null;
  text = {};
  if (typeof has.bank === 'number') { lines.push('bank'); text.bank = `Bank ${cash(has.bank)}`; }
  if (job && job.label) {
    lines.push('job');
    text.job = job.label + (job.grade?.label ? `, ${job.grade.label}` : '') + (job.hasDuty && !job.onDuty ? ' (off duty)' : '');
  }
  for (const [name, e] of entries) {
    if (typeof e.value === 'string' && lines.length < 6) { lines.push(`x.${name}`); text[`x.${name}`] = `${meta(name, e).label} ${e.value}`; }
  }
  const next = { metric, logo: setup.logo, lamps, meters, lines };
  const differs = (k) => JSON.stringify(look[k]) !== JSON.stringify(next[k]);
  const again = [differs('meters') && ['status'], differs('lamps') && ['speed', 'bike', 'boat'], differs('lines') && ['money'], (differs('metric') || differs('logo')) && Object.keys(PIECES)];
  look = next;
  for (const i of new Set(again.filter(Boolean).flat())) draw(i);

  const speed = Math.abs(num(g.speed)), shownSpeed = speed * (metric ? 3.6 : 2.23694), tilt = typeof g.roll === 'number' && typeof g.pitch === 'number';
  const range = extra.voice_range && typeof extra.voice_range.value === 'number' ? extra.voice_range.value : false;
  share = {
    dial: clamp(shownSpeed / (metric ? 280 : 160), 0, 1), knots: clamp(speed * 1.94384 / 80, 0, 1), fuel: num(g.fuel), body: num(g.body),
    health: num(g.health) / 100, armor: num(g.armor) / 100, 'm.stamina': num(g.stamina) / 100,
    '#speed': shownSpeed, '#knots': speed * 1.94384, '#alt': num(g.alt) * high, '#heading': num(g.heading), '#roll': num(g.roll), '#pitch': num(g.pitch),
    '#over': num(g.over) * high, '#depth': num(g.depth) * high,
  };
  for (const [name, e] of bars) share[`m.${name}`] = clamp(e.value / 100, 0, 1);
  Object.assign(text, {
    health: `${Math.round(num(g.health))}`, armor: `${Math.round(num(g.armor))}`, street: [g.street, g.cross].filter(Boolean).join(' / '), cash: typeof has.cash === 'number' ? cash(has.cash) : '',
    far: g.way ? far(g.way.metres, metric) : '', tank: typeof g.fuel === 'number' ? `Fuel ${Math.round(g.fuel * 100)}%` : '',
  });
  flags = { fuel: typeof g.fuel === 'number', body: typeof g.body === 'number', tilt, flat: !tilt, range: range !== false, over: typeof g.over === 'number', depth: typeof g.depth === 'number' };
  live = { lock: g.locked === true, engine: g.engine === true, talk: g.talk === true || g.radio === true, radio: g.radio === true, range, way: g.way ? g.way.bearing : null };
  for (const [name, e] of entries) if (typeof e.value === 'boolean') live[name] = e.value;
  for (const i in PIECES) el[i].classList.toggle('off', !visible(i));
  wake();
}
let flags = {}, live = {};
const far = (m, metric) => (metric ? (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`) : (m < 300 ? `${Math.round(m * 3.28084 / 50) * 50} ft` : `${(m / 1609.34).toFixed(1)} mi`));

// ------------------------------------------------------------- moving it

const turns = { '#heading': true, '#roll': true };
let clock = 0, last = 0, frame = 0;

// Goes toward what is wanted, and sleeps once it is there: a HUD nobody moves costs nothing.
function step(time) {
  frame = 0;
  const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016, k = calm ? 1 : 1 - Math.exp(-dt * 11);
  last = time;
  clock += dt;
  let busy = live.talk && !calm;
  for (const key in share) {
    let gap = share[key] - (now[key] ?? share[key]);
    if (turns[key]) gap = ((gap + 540) % 360 + 360) % 360 - 180;
    const near = key[0] === '#' ? 0.05 : 0.0008;
    if (now[key] === undefined || Math.abs(gap) < near) now[key] = share[key];
    else { now[key] += gap * k; busy = true; }
  }
  const moving = !calm && now['#speed'] > 0.5;
  if (moving) spin = (spin + dt * Math.min(40, now['#speed'] * 0.35)) % 360;
  if (flags.depth && visible('depth') && !calm) busy = true;
  for (const i in parts) if (visible(i)) move(i);
  if ((busy || moving) && (shown || editing)) wake(); else last = 0;
}
let spin = 0;
const wake = () => { if (!frame && (shown || editing)) frame = requestAnimationFrame(step); };
const visible = (i) => layout[i].on && !setup.without[i] && PIECES[i].modes.includes(editing ? tab : game.mode)
  && (i !== 'depth' || editing || typeof game.depth === 'number');

// Only touches the page when something is different from what is there.
function set(node, name, value) {
  const had = node._had || (node._had = {});
  if (had[name] !== value) { had[name] = value; if (name === 'text') node.textContent = value; else if (name === 'show') node.style.visibility = value ? '' : 'hidden'; else node.setAttribute(name, value); }
}
function move(i) {
  const q = parts[i], o = layout[i], whole = (k) => Math.round(num(now[k])).toLocaleString('en-US');
  const say = { ...text, speed: `${Math.round(num(now['#speed']))}`, knots: whole('#knots'), air: whole('#knots'), alt: whole('#alt'), depth: whole('#depth'), over: flags.over ? whole('#over') : '', ground: flags.over && flags.tilt ? `${whole('#over')} to ground` : '' };
  for (const e of q.v) {
    let v = clamp(num(now[e.dataset.v]), 0, 1);
    if (e.dataset.seg) { const [a, b] = e.dataset.seg.split('/'); v = clamp(v * b - a, 0, 1); }
    const from = +e.dataset.from, span = +e.dataset.span, long = Math.abs(span) * v;
    set(e, 'show', v >= 0.004);
    set(e, 'stroke-dasharray', `${long.toFixed(2)} 300`);
    set(e, 'stroke-dashoffset', (-(span < 0 ? from - long : from)).toFixed(2));
    if (e.dataset.v === 'fuel') set(e, 'stroke', v < 0.25 ? AMBER : o.color);
  }
  for (const e of q.t) set(e, 'text', say[e.dataset.t] ?? '');
  for (const e of q.if) set(e, 'show', flags[e.dataset.if] === true);
  for (const e of q.lamp) set(e, 'opacity', live[e.dataset.lamp] ? '1' : '.28');
  for (const e of q.spin) set(e, 'transform', `rotate(${spin.toFixed(1)})`);
  for (const e of q.roll) set(e, 'transform', `rotate(${(-num(now['#roll'])).toFixed(1)}) translate(0 ${(clamp(num(now['#pitch']), -45, 45) * 3).toFixed(1)})`);
  for (const e of q.lean) set(e, 'transform', `rotate(${clamp(num(now['#roll']), -40, 40).toFixed(1)} 0 22)`);
  for (const e of q.tape) tape(e, num(now[e.dataset.tape === 'air' ? '#knots' : '#alt']), e.dataset.tape === 'air' ? 10 : 50);
  for (const e of q.strip) {
    const heading = ((num(now['#heading']) % 360) + 360) % 360;
    set(e, 'transform', `translate(${(-heading * 3).toFixed(1)} 0)`);
    const way = q.way[0], off = live.way === null ? 0 : ((live.way - heading + 540) % 360 + 360) % 360 - 180;
    set(way, 'show', live.way !== null && live.way !== undefined);
    set(way, 'transform', `translate(${clamp(off * 3, -196, 196).toFixed(1)} 0)`);
  }
  q.bar.forEach((e, j) => {
    const a = live.talk ? (calm ? 5 : 3 + 9 * Math.abs(Math.sin(clock * 3.1 * 2 + j * 1.3) * Math.sin(clock * 1.7 * 2 + j))) : 1;
    set(e, 'd', `M${-18 + j * 6} ${(-a).toFixed(1)}V${a.toFixed(1)}`);
    set(e, 'stroke', live.radio ? AMBER : o.color);
  });
  for (const e of q.voice) set(e, 'opacity', live.talk ? '1' : '.4');
  for (const e of q.range) set(e, 'stroke-opacity', +e.dataset.range <= live.range ? '1' : '.25');
  q.bed.forEach((e, j) => {
    // The sea bed comes up as it gets shallow.
    const top = 14 + clamp(num(now['#depth']) / (look.metric ? 1 : 3.28084), 0, 30) * 1.6 + j * 17;
    let d = '';
    for (let x = -160; x <= 160; x += 16) d += `${d ? 'L' : 'M'}${x} ${(top + 9 * Math.sin((x + clock * 34) / 46) + 6 * Math.sin((x + clock * 34) / 21)).toFixed(1)}`;
    set(e, 'd', j ? d : `${d}L170 130L-170 130z`);
  });
}
function tape(node, value, every) {
  const px = 32 / every, side = +node.dataset.side, key = value.toFixed(1);
  if (node._at === key) return;
  node._at = key;
  let out = '';
  for (let m = Math.floor((value - 100 / px) / every) * every; m < value + 100 / px; m += every / 2) {
    const y = (value - m) * px, big = m % every === 0;
    out += `<path d="M0 ${y.toFixed(1)}h${side * (big ? 9 : 5)}" stroke="#fff" stroke-width="1.6"/>${big && Math.abs(y) > 22 && (m >= 0 || every !== 10) ? words(side * 14, (y + 5).toFixed(1), 14, m, side > 0 ? 'start' : 'end', 'opacity=".85"') : ''}`;
  }
  node.innerHTML = out;
}

// ------------------------------------------------------------- the pieces

const scale = () => clamp(Math.min(innerWidth / 1500, innerHeight / 843.75), 0.5, 4);
function draw(i) {
  const o = layout[i], [box, inside] = PIECES[i].draw(o, look), k = scale() * o.size, d = el[i];
  d.innerHTML = `<svg viewBox="${box.join(' ')}" width="${(box[2] * k).toFixed(1)}" height="${(box[3] * k).toFixed(1)}" aria-hidden="true">${inside}</svg>`;
  d._box = [box[2] * k, box[3] * k];
  d.classList.toggle('off', !visible(i));
  const all = (s) => [...d.querySelectorAll(s)];
  parts[i] = { v: all('[data-v]'), t: all('[data-t]'), if: all('[data-if]'), lamp: all('[data-lamp]'), spin: all('[data-spin]'), roll: all('[data-roll]'), lean: all('[data-lean]'), tape: all('[data-tape]'), strip: all('[data-strip]'), way: all('[data-way]'), bar: all('[data-bar]'), voice: all('[data-voice]'), range: all('[data-range]'), bed: all('[data-bed]') };
  place(i);
  wake();
}
// It stays on the screen whatever its size, but what the player chose is kept.
function place(i, keep) {
  const d = el[i], half = [d._box[0] / 2 / innerWidth, d._box[1] / 2 / innerHeight], o = layout[i];
  const at = [o.x, o.y].map((v, n) => (half[n] > 0.49 ? 0.5 : clamp(v, half[n] + 0.006, 1 - half[n] - 0.006)));
  if (keep) [o.x, o.y] = at;
  d.style.left = `${at[0] * 100}%`;
  d.style.top = `${at[1] * 100}%`;
}
const drawAll = () => { for (const i in PIECES) draw(i); };

for (const i in PIECES) {
  const d = document.createElement('div');
  d.className = 'pc off';
  d.dataset.piece = i;
  stage.append(d);
  el[i] = d;
  let grab = null;
  d.onpointerdown = (e) => {
    if (!editing) return;
    e.preventDefault();
    choose(i);
    d.setPointerCapture(e.pointerId);
    place(i, true);
    grab = { x: e.clientX / innerWidth - layout[i].x, y: e.clientY / innerHeight - layout[i].y };
    remember();
    d.classList.add('drag');
    panel.classList.add('away');
  };
  d.onpointermove = (e) => {
    if (!grab) return;
    let x = e.clientX / innerWidth - grab.x, y = e.clientY / innerHeight - grab.y;
    const midX = Math.abs(x - 0.5) < 0.01, midY = Math.abs(y - 0.5) < 0.014;
    if (midX) x = 0.5;
    if (midY) y = 0.5;
    $('#gx').style.display = midX ? 'block' : 'none';
    $('#gy').style.display = midY ? 'block' : 'none';
    Object.assign(layout[i], { x, y });
    place(i, true);
  };
  d.onpointerup = d.onpointercancel = () => {
    if (!grab) return;
    grab = null;
    d.classList.remove('drag');
    panel.classList.remove('away');
    $('#gx').style.display = $('#gy').style.display = 'none';
    save();
  };
  d.onkeydown = (e) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (by && editing) {
      e.preventDefault();
      if (!e.repeat) remember();
      const far = e.shiftKey ? 0.02 : 0.004;
      layout[i].x += by[0] * far;
      layout[i].y += by[1] * far;
      place(i, true);
      save();
    } else if (e.key === 'Enter' && editing) choose(i);
  };
}

// ------------------------------------------------------------- the editor

let saving = 0;
function save() {
  clearTimeout(saving);
  saving = setTimeout(sendLayout, 400);
  const undo = $('#undo');
  if (undo) undo.disabled = !past.length;
}
function sendLayout() { clearTimeout(saving); saving = 0; post('save', { layout }); }
function remember() {
  const copy = JSON.stringify(layout);
  if (past.at(-1) !== copy) past.push(copy);
  if (past.length > 60) past.shift();
}
function change(fn) { remember(); fn(); save(); }
function undo() {
  const before = past.pop();
  if (!before) return;
  layout = JSON.parse(before);
  drawAll(); read(); build(); save();
}

const COLORS = [['Teal', TEAL], ['Lime', '#a8f03c'], ['Blue', '#4aa8ff'], ['Violet', '#a487ff'], ['Pink', '#ff4fa3'], ['Red', '#ff5d5d'], ['Amber', AMBER], ['White', WHITE]];
const MODES = [['foot', 'On foot'], ['car', 'Car'], ['bike', 'Bike'], ['air', 'Air'], ['boat', 'Boat']];
const MAIN = { foot: 'status', car: 'speed', bike: 'bike', air: 'flight', boat: 'boat' };
const picture = (k) => `<svg viewBox="-125 -125 250 250" aria-hidden="true"><path d="${k === 'bars' ? 'M-100 -28H90L76 -2H-100zM-100 22H60L46 48H-100z' : k === 'pills' ? 'M-90 -20H90M-90 34H50' : SHAPES[k].open}" fill="${k === 'bars' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${{ bars: 0, pills: 28 }[k] ?? 20}" stroke-linecap="${k === 'pills' ? 'round' : 'butt'}"/></svg>`;

function button(inside, fn, { on, cls = '', label, id } = {}) {
  const b = document.createElement('button');
  b.innerHTML = inside;
  b.className = cls;
  if (id) b.id = id;
  if (on !== undefined) b.setAttribute('aria-pressed', on);
  if (label) b.setAttribute('aria-label', label);
  b.onclick = fn;
  return b;
}
function group(name, ...inside) {
  const f = document.createElement('div'), s = document.createElement('span'), r = document.createElement('div');
  f.className = 'f'; r.className = 'row'; s.textContent = name;
  r.append(...inside);
  f.append(s, r);
  return f;
}
function choose(i) {
  if (chosen !== i) tint = 'color';
  chosen = i;
  build();
}
function build() {
  if (!editing) return;
  const o = layout[chosen], scroll = panel.scrollTop;
  const redo = () => { draw(chosen); wake(); };
  for (const i in el) {
    el[i].classList.toggle('sel', i === chosen);
    el[i].tabIndex = 0;
    el[i].setAttribute('role', 'button');
    el[i].setAttribute('aria-label', `${PIECES[i].name}. Arrow keys move it.`);
  }
  const slider = (name, key, min, max, by) => {
    const x = document.createElement('input');
    x.type = 'range';
    Object.assign(x, { min, max, step: by });
    x.value = o[key];
    x.setAttribute('aria-label', name);
    x.onpointerdown = x.onkeydown = remember;
    x.oninput = () => { o[key] = +x.value; redo(); save(); };
    return group(name, x);
  };
  const row = (id, ...inside) => { const d = document.createElement('div'); d.className = 'row'; d.id = id; d.append(...inside); return d; };
  const top = document.createElement('div');
  top.className = 'top';
  top.innerHTML = '<h1>Your HUD</h1>';
  top.append(button('Undo', undo, { id: 'undo' }), button('Done', close, { cls: 'go' }));
  dragPanel(top);
  const any = document.createElement('input');
  any.type = 'color';
  any.value = o[tint];
  any.setAttribute('aria-label', 'Any color');
  any.onpointerdown = remember;
  any.oninput = () => { o[tint] = any.value; redo(); save(); };
  any.onchange = build;
  const colors = COLORS.map(([name, c]) => {
    const b = button('', () => change(() => { o[tint] = c; redo(); build(); }), { on: o[tint] === c, cls: 'sw', label: name });
    b.style.setProperty('--k', c);
    return b;
  });
  const sliders = document.createElement('div');
  sliders.className = 'three';
  sliders.append(slider('Size', 'size', 0.6, 1.6, 0.02), slider('Glow', 'glow', 0, 1.4, 0.05), slider('Thickness', 'w', 3, 18, 1));
  panel.replaceChildren(
    top,
    row('modes', ...MODES.map(([k, name]) => button(name, () => { tab = k; tint = 'color'; chosen = MAIN[k]; if (setup.without[chosen]) chosen = offered()[0] || chosen; read(); build(); }, { on: tab === k }))),
    row('pick', ...offered().map((i) => button(PIECES[i].name, () => choose(i), { on: chosen === i, cls: layout[i].on ? '' : 'hid' }))),
    group('Shape', ...PIECES[chosen].shapes.map((k) => button(picture(k) + (k === 'line' && FRAMELESS[chosen] ? 'No frame' : SHAPES[k].name), () => change(() => { o.shape = k; redo(); build(); }), { on: o.shape === k, cls: 'shape' }))),
    ...(o.armor ? [group('Color of', ...[['color', 'Health'], ['armor', 'Armor'], ['stamina', 'Stamina']].map(([k, name]) => button(name, () => { tint = k; build(); }, { on: tint === k })))] : []),
    group('Color', ...colors, any),
    sliders,
    group('Piece', button(o.on ? 'Hide it' : 'Show it', () => change(() => { o.on = !o.on; redo(); build(); })),
      button('Reset it', () => change(() => { layout[chosen] = LOOKS[setup.look]()[chosen]; draw(chosen); build(); })),
      button('Use color on everything', () => change(() => { const c = o[tint]; for (const i in layout) layout[i].color = c; drawAll(); build(); }))),
    group('Start from a look', ...Object.keys(LOOKS).map((name) => button(name, () => change(() => { layout = LOOKS[name](); drawAll(); read(); build(); })))),
  );
  $('#undo').disabled = !past.length;
  panel.scrollTop = scroll;
}
const offered = () => Object.keys(PIECES).filter((i) => PIECES[i].modes.includes(tab) && !setup.without[i]);

// The panel itself can go out of the way too.
function dragPanel(handle) {
  let grab = null;
  handle.onpointerdown = (e) => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    grab = { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove = (e) => {
    if (!grab) return;
    const z = scale();
    panel.style.left = `${clamp(e.clientX - grab.x, 0, Math.max(0, innerWidth - grab.w)) / z}px`;
    panel.style.top = `${clamp(e.clientY - grab.y, 0, Math.max(0, innerHeight - grab.h)) / z}px`;
  };
  handle.onpointerup = handle.onpointercancel = () => { grab = null; };
}

function edit(on) {
  if (on === editing) return;
  editing = on;
  document.body.classList.toggle('edit', on);
  panel.hidden = !on;
  stage.hidden = !(shown || on);
  if (on) {
    past.length = 0;
    tab = game.mode;
    chosen = MAIN[tab];
    if (setup.without[chosen]) chosen = offered()[0] || chosen;
    tint = 'color';
  } else {
    if (saving) sendLayout();
    document.activeElement?.blur();
    for (const i in el) { el[i].classList.remove('sel', 'drag'); el[i].removeAttribute('tabindex'); }
    panel.classList.remove('away');
  }
  read();
  build();
}
function close() { edit(false); post('close'); }
addEventListener('keydown', (e) => {
  if (!editing) return;
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
});

// ------------------------------------------------------------- what the game says

const table = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const HEAR = {
  setup(m) {
    setup = {
      units: m.units === 'kmh' ? 'kmh' : 'mph', look: LOOKS[m.look] ? m.look : 'Onyx',
      logo: /^[\w-]+(\.[\w-]+)+$/.test(m.logo) ? m.logo : '', without: table(m.without),
    };
    if (!editing) layout = fitted(m.layout, setup.look);
    look.logo = setup.logo;
    look.metric = setup.units === 'kmh';
    drawAll();
    read();
  },
  show(m) { shown = m.on === true; stage.hidden = !(shown || editing); if (shown) read(); },
  set(m) { Object.assign(game, table(m.values)); if (!MAIN[game.mode]) game.mode = 'car'; if (shown || editing) read(); },
  values(m) { extra = {}; for (const [k, v] of Object.entries(table(m.values))) if (v && typeof v === 'object') extra[k] = v; read(); },
  value(m) { if (m.value && typeof m.value === 'object') extra[m.name] = m.value; else delete extra[m.name]; read(); },
  edit(m) { edit(m.on === true); },
};
addEventListener('message', ({ data }) => {
  if (!data || !Object.hasOwn(HEAR, data.type)) return;
  try { HEAR[data.type](data); } catch (e) { console.error('onyx_hud:', e); }
});

const fit = () => document.documentElement.style.setProperty('--fit', scale());
addEventListener('resize', () => { fit(); panel.style.left = panel.style.top = ''; drawAll(); });
fit();
drawAll();
document.fonts?.ready.then(wake);
}
