// Onyx HUD: how every piece is drawn, and the looks. Created by BlckPhantom
//
// Each gauge is one line, and what it measures fills that line. That is why every
// piece can have any shape. A drawing only says what moves, with data- attributes;
// app.js moves it:
//   data-v="fuel"    a line filled with that share. from and span: which part of it
//   data-t="speed"   words            data-if="fuel"   gone while that isn't known
//   data-lamp="lock" a light that is on or off
'use strict';
const TEAL = '#2ee6c8', AMBER = '#ffb547', WHITE = '#f3fbfa', DARK = '#02100f';

// A line through points with round corners, open or closed.
function poly(points, radius, closed) {
  const n = points.length;
  let d = '';
  points.forEach((b, i) => {
    if (!closed && (i === 0 || i === n - 1)) { d += (i ? 'L' : 'M') + b; return; }
    const toward = (q) => {
      const x = q[0] - b[0], y = q[1] - b[1], l = Math.hypot(x, y), k = Math.min(radius, l / 2) / l;
      return [+(b[0] + x * k).toFixed(2), +(b[1] + y * k).toFixed(2)];
    };
    d += `${d ? 'L' : 'M'}${toward(points[(i + n - 1) % n])}Q${b} ${toward(points[(i + 1) % n])}`;
  });
  return d + (closed ? 'z' : '');
}
const HEX = [[-94, 54], [-94, -54], [0, -108], [94, -54], [94, 54]];
const SHAPES = {
  round: { name: 'Round', open: 'M-70.7 70.7A100 100 0 1 1 70.7 70.7', shut: 'M0 100A100 100 0 1 1 .1 100z' },
  hex: { name: 'Hexagon', open: poly([[-42, 84], ...HEX, [42, 84]], 16), shut: poly([[0, 108], ...HEX], 14, true) },
  soft: { name: 'Soft square', open: poly([[-44, 92], [-92, 92], [-92, -92], [92, -92], [92, 92], [44, 92]], 46), shut: poly([[-92, 92], [-92, -92], [92, -92], [92, 92]], 46, true) },
  cut: { name: 'Cut corner', open: poly([[-44, 92], [-62, 92], [-92, 62], [-92, -92], [58, -92], [92, -58], [92, 92], [44, 92]], 5), shut: poly([[-58, 92], [-92, 58], [-92, -92], [58, -92], [92, -58], [92, 92]], 5, true) },
  line: { name: 'Straight', open: 'M-150 52L150 52', shut: poly([[-128, 70], [-150, 48], [-150, -70], [128, -70], [150, -48], [150, 70]], 4, true) },
  bars: { name: 'Blades' },
  pills: { name: 'Pills' },
};
const FRAMELESS = { compass: true, money: true, voice: true };   // "line" is no frame at all there

const ICONS = {
  heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  shield: 'M12 3l7 3v6c0 5-7 9-7 9s-7-4-7-9V6z',
  food: 'M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',
  cup: 'M6 4h12l-2 17H8zM7 11h10',
  stress: 'M3 12h4l3-7 4 14 3-7h4',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  drop: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  lungs: 'M12 4v9M12 13c-1 7-8 9-8 5 0-6 2-10 5-10v7M12 13c1 7 8 9 8 5 0-6-2-10-5-10v7',
  star: 'M12 3l2.8 6 6.2.7-4.6 4.3 1.3 6.3L12 17l-5.7 3.3L7.6 14 3 9.7 9.2 9z',
  clock: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 3-5z',
  ghost: 'M5 20V11a7 7 0 0 1 14 0v9l-3-2-2 2-2-2-2 2-2-2zM9.5 11h.1M14.5 11h.1',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  engine: 'M4 10h3l2-3h6v3h3v7h-4l-2 2H8l-2-2H4z',
  belt: 'M9 5a3 3 0 1 0 6 0 3 3 0 0 0-6 0M6 21v-6a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v6M8 11l9 10',
  key: 'M8 12a4 4 0 1 0 0 .1M12 12h9M18 12v4',
  fuel: 'M5 20V5h9v15M4 20h11M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3M7 9h5',
  car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2',
};

const safe = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (name, x, y, size, color = WHITE, more = '') => `<path transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" d="${ICONS[name] || ICONS.star}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const words = (x, y, size, text, anchor = 'middle', more = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" ${more}>${safe(text)}</text>`;
const halo = (o, size, color = o.color) => (o.glow ? `style="filter:drop-shadow(0 0 ${o.glow * size}px ${color})"` : '');
let made = 0;
const fresh = (letter) => letter + (made += 1);

// Contour lines, as on a map.
const HILL = (() => {
  let seed = 42 * 7919 + 17, d = '';
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 4; i++) next();
  const waves = [2, 3, 4, 5].map((k) => ({ k, a: next() * 0.62 / k, p: next() * 6.28 }));
  for (let ring = 1; ring <= 13; ring++) {
    for (let i = 0; i <= 64; i++) {
      const t = i / 64 * 6.2832, r = ring * 13 * (1 + waves.reduce((sum, w) => sum + w.a * Math.sin(w.k * t + w.p + ring * 0.09), 0));
      d += `${i ? 'L' : 'M'}${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`;
    }
  }
  return d;
})();

const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
// A place on a line, and which way is in.
function along(d, share) {
  probe.setAttribute('d', d);
  const l = probe.getTotalLength(), p = probe.getPointAtLength(l * share);
  const a = probe.getPointAtLength(Math.max(0, l * share - 1)), b = probe.getPointAtLength(Math.min(l, l * share + 1));
  let nx = a.y - b.y, ny = b.x - a.x;
  const size = Math.hypot(nx, ny) || 1;
  nx /= size; ny /= size;
  if (nx * -p.x + ny * -p.y < 0) { nx = -nx; ny = -ny; }
  return { x: p.x, y: p.y, nx, ny };
}
const moves = (value, from = 0, span = 100) => `pathLength="100" data-v="${value}" data-from="${from}" data-span="${span}"`;
const rail = (d, w, from = 0, span = 100) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="${w}" pathLength="100" stroke-dasharray="${span} 200" stroke-dashoffset="${-from}"/>`;
const filled = (d, color, w, glow, value, from, span) => {
  const line = `d="${d}" fill="none" stroke="${color}" ${moves(value, from, span)}`;
  return (glow ? `<path ${line} stroke-width="${w * 2.6}" opacity="${0.42 * glow}" style="filter:blur(${7 * glow + 2}px)"/>` : '') + `<path ${line} stroke-width="${w}"/>`;
};
// Something dark behind it, so that it reads on a white wall too.
const shade = (x, y, rx, ry, strength = 0.62) => {
  const id = fresh('s');
  return `<defs><radialGradient id="${id}"><stop offset=".35" stop-color="#010808" stop-opacity="${strength}"/><stop offset="1" stop-color="#010808" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
};

// `s` is what a drawing has to know besides its settings: s.metric, s.logo, s.lamps,
// s.meters and s.lines.
function gauge(o, s, kind) {
  const line = o.shape === 'line', shape = SHAPES[o.shape], d = shape.open, c = o.color;
  const [unit, max, step] = kind === 'boat' ? ['KNOTS', 80, 10] : s.metric ? ['KM/H', 280, 40] : ['MPH', 160, 20];
  let ticks = '';
  const spot = (v) => { const p = along(d, v / max), r = o.w / 2 + 24; return [p.x + p.nx * r, p.y + p.ny * r + 4]; };
  // Around a sharp corner the last numbers would run into each other.
  const crowded = (v) => [0, max].some((end) => v !== end && Math.abs(spot(v)[0] - spot(end)[0]) < 27 && Math.abs(spot(v)[1] - spot(end)[1]) < 13);
  for (let v = 0; v <= max; v += step / 4) {
    const p = along(d, v / max), big = v % step === 0, a = o.w / 2 + 4, b = a + (big ? 9 : 4);
    const at = (r) => `${(p.x + p.nx * r).toFixed(1)} ${(p.y + p.ny * r).toFixed(1)}`;
    ticks += `<path d="M${at(a)}L${at(b)}" stroke="#fff" stroke-width="${big ? 2.2 : 1.2}" stroke-opacity="${big ? 0.9 : 0.45}"/>`;
    if (big && !line && !crowded(v)) ticks += words(...spot(v).map((n) => n.toFixed(1)), 12, v, 'middle', 'opacity=".75"');
  }
  let inner = '';
  if (!line) {
    const id = fresh('g');
    inner = `<clipPath id="${id}"><path d="${shape.shut}"/></clipPath><path d="${shape.shut}" fill="${DARK}" fill-opacity=".5"/><g clip-path="url(#${id})"><path data-spin d="${HILL}" fill="none" stroke="${c}" stroke-opacity=".13"/></g>`;
  }
  const side = (value, x, y, size, name) => `<g data-if="${value}">${icon(name, x, y, size)}</g>`;
  const low = o.shape === 'soft' || o.shape === 'cut' ? 120 : 96;   // under the side lines, not on them
  const outer = line
    ? `<g transform="translate(0 16)"><g data-if="fuel">${rail(d, 4, 0, 47)}${filled(d, c, 4, o.glow * 0.6, 'fuel', 0, 47)}</g><g data-if="body">${rail(d, 4, 53, 47)}${filled(d, c, 4, o.glow * 0.6, 'body', 53, 47)}</g></g>${side('fuel', -142, 86, 17, 'fuel')}${side('body', 142, 86, 17, 'car')}`
    : `<g transform="scale(1.17)"><g data-if="fuel">${rail(d, 4, 6, 28)}${filled(d, c, 4, o.glow * 0.6, 'fuel', 6, 28)}</g><g data-if="body">${rail(d, 4, 66, 28)}${filled(d, c, 4, o.glow * 0.6, 'body', 94, -28)}</g></g>${side('fuel', -104, low, 18, 'fuel')}${side('body', 104, low, 18, 'car')}`;
  const lamps = kind === 'boat' ? s.lamps.filter((l) => l.name === 'engine') : s.lamps;
  const row = lamps.map((l, i) => `<g data-lamp="${safe(l.name)}">${icon(l.icon, (line ? -144 + i * 26 : (i - (lamps.length - 1) / 2) * 26), line ? 16 : 78, 17, l.color || c)}</g>`).join('');
  // How far a bike leans, only when that is known.
  const lean = kind === 'bike' && !line ? `<g data-if="tilt"><path d="M-46.3 -33.2A72 72 0 0 1 46.3 -33.2" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><g data-lean><path d="M0 -49l-6 -10h12z" fill="${AMBER}"/></g></g>` : '';
  return [line ? [-160, -40, 320, 140] : [-124, -130, 248, 262],
    shade(0, line ? 30 : 0, line ? 200 : 150, line ? 85 : 150) + inner + outer + rail(d, o.w) + filled(d, c, o.w, o.glow, kind === 'boat' ? 'knots' : 'dial') + ticks + lean
    + words(0, line ? 22 : 20, line ? 62 : 70, '0', 'middle', `data-t="${kind === 'boat' ? 'knots' : 'speed'}"`) + words(line ? 74 : 0, line ? 22 : 42, 16, unit, line ? 'start' : 'middle', 'opacity=".8"') + row];
}

function depth(o, s) {
  const d = SHAPES[o.shape].shut, id = fresh('d'), c = o.color, half = o.shape === 'line' ? 150 : 100;
  return [[-half - 6, -112, half * 2 + 12, 224],
    `${shade(0, 0, half * 1.4, 140)}<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${DARK}" fill-opacity=".55"/><g clip-path="url(#${id})"><path data-bed="1" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="3"/><path data-bed="2" fill="none" stroke="${c}" stroke-opacity=".5"/><path data-bed="3" fill="none" stroke="${c}" stroke-opacity=".28"/></g><path d="${d}" fill="none" stroke="${c}" stroke-width="${o.w / 3}" ${halo(o, 8)}/>`
    + words(0, -24, 46, '', 'middle', 'data-t="depth"') + words(0, -4, 15, `${s.metric ? 'metres' : 'feet'} under you`, 'middle', 'opacity=".85"')];
}

function flight(o, s) {
  const d = SHAPES[o.shape].shut, id = fresh('f'), c = o.color, half = o.shape === 'line' ? 162 : 112;
  let ladder = '';
  for (const k of [-30, -20, -10, 10, 20, 30]) {
    const w = k % 20 ? 16 : 30;
    ladder += `<path d="M${-w} ${-k * 3}h${w * 2}" stroke="#fff" stroke-width="2" stroke-opacity=".85"/>${words(w + 14, -k * 3 + 4, 12, Math.abs(k))}`;
  }
  const tape = (x, value, side) => `<g transform="translate(${x} 0)"><clipPath id="${id + value}"><rect x="-70" y="-92" width="140" height="184"/></clipPath><path d="M0 -92V92" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/><g clip-path="url(#${id + value})"><g data-tape="${value}" data-side="${side}"></g></g><path d="M0 0l${side * 9} -7v14z" fill="${c}"/><rect x="${side > 0 ? 12 : -62}" y="-16" width="50" height="32" fill="${DARK}" fill-opacity=".92" stroke="${c}" stroke-width="1.5"/>${words(side * 37, 8, 23, '0', 'middle', `data-t="${value}"`)}</g>`;
  return [[-half - 76, -128, half * 2 + 152, 260],
    `${shade(0, 0, half + 130, 165)}<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${DARK}" fill-opacity=".6"/>`
    + `<g clip-path="url(#${id})"><g data-if="tilt"><g data-roll><rect x="-400" y="-400" width="800" height="400" fill="${c}" fill-opacity=".3"/><rect x="-400" y="0" width="800" height="400" fill="#03100f" fill-opacity=".85"/><g transform="translate(0 90)"><path d="${HILL}" fill="none" stroke="${c}" stroke-opacity=".22"/></g><path d="M-400 0H400" stroke="${c}" stroke-width="2.5"/>${ladder}</g></g><g data-if="flat"><path data-spin d="${HILL}" fill="none" stroke="${c}" stroke-opacity=".18"/></g></g>`
    + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${o.w / 2.5}" ${halo(o, 9)}/>`
    + `<path data-if="tilt" d="M-52 0h30l22 15 22-15h30" fill="none" stroke="${AMBER}" stroke-width="4.5" stroke-linejoin="round"/>`
    // Without the horizon, how high over the ground is what matters most.
    + `<g data-if="flat">${words(0, 12, 58, '', 'middle', 'data-t="over"')}${words(0, 34, 15, `${s.metric ? 'metres' : 'feet'} to ground`, 'middle', 'opacity=".85"')}</g>`
    + tape(-half, 'air', -1) + tape(half, 'alt', 1) + words(-half - 37, -104, 14, 'Knots') + words(half + 37, -104, 14, s.metric ? 'Metres' : 'Feet')
    + words(half + 37, 116, 14, '', 'middle', 'data-t="ground"') + words(-half - 37, 116, 14, '', 'middle', 'data-t="tank"')];
}

function status(o, s) {
  const c = o.color, health = c, armor = o.armor, list = s.meters.map((m) => (m.name === 'stamina' ? { ...m, color: o.stamina } : m));
  if (o.shape === 'bars' || o.shape === 'pills') {
    const pill = o.shape === 'pills', h = o.w * 1.1;
    const bar = (y, name, color, value, parts) => {
      const w = (224 - (parts - 1) * 5) / parts;
      let out = icon(name, 12, y, 20) + words(33, y + 7, 21, '0', 'start', `data-t="${value}" style="fill:${color}"`);
      for (let i = 0; i < parts; i++) {
        const x = 74 + i * (w + 5), d = pill ? `M${x + h / 2} ${y}H${x + w - h / 2}` : `M${x} ${y}H${x + w}`;
        const style = `d="${d}" stroke-width="${h}" ${pill ? 'stroke-linecap="round"' : `transform="translate(${x} ${y}) skewX(-28) translate(${-x} ${-y})"`}`;
        out += `<path ${style} stroke="#fff" stroke-opacity=".17"/><path ${style} stroke="${color}" ${moves(value)} data-seg="${i}/${parts}" ${halo(o, 7, color)}/>`;
      }
      return out;
    };
    const cap = pill ? 'round' : 'butt';
    return [[0, 0, 320 + Math.max(4, list.length) * 40, 68],
      shade(150, 34, 280, 75, 0.55) + bar(18, 'shield', armor, 'armor', 5) + bar(50, 'heart', health, 'health', 1)
      + list.map((m, i) => `<path d="M${322 + i * 40} 60V8" stroke="#fff" stroke-opacity=".17" stroke-width="4" stroke-linecap="${cap}"/><path d="M${322 + i * 40} 60V8" stroke="${m.color}" stroke-width="4" stroke-linecap="${cap}" ${moves(`m.${safe(m.name)}`)} ${halo(o, 7, m.color)}/>${icon(m.icon, 339 + i * 40, 34, 21)}`).join('')];
  }
  const cell = (x, y, r, name, color, value, number) => {
    const d = SHAPES[o.shape].shut, z = r / 108, w = o.w / z * 0.55;
    return `<g transform="translate(${x} ${y}) scale(${z})"><path d="${d}" fill="${DARK}" fill-opacity=".6"/><path d="${d}" fill="${color}" fill-opacity=".1"/>${rail(d, w)}<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${moves(value)} ${halo(o, 7, color)}/></g>`
      + (number ? icon(name, x, y - 11, 19) + words(x, y + 19, 22, '0', 'middle', `data-t="${value}"`) : icon(name, x, y, r * 0.95));
  };
  return [[0, 0, 184 + Math.max(4, list.length) * 52, 92],
    shade(196, 46, 260, 90, 0.5) + cell(46, 46, 42, 'heart', health, 'health', true) + cell(138, 46, 42, 'shield', armor, 'armor', true)
    + list.map((m, i) => cell(210 + i * 52, 58, 22, m.icon, m.color, `m.${safe(m.name)}`)).join('')];
}

// Once around and a bit more, so that it only has to slide.
const STRIP = (() => {
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  let out = '';
  for (let a = -75; a <= 435; a += 5) {
    const m = (a + 360) % 360;
    out += names[m] ? words(a * 3, 6, m % 90 ? 16 : 23, names[m], 'middle', m % 90 ? 'opacity=".8"' : '') : `<path d="M${a * 3} ${m % 15 ? -3 : -7}V5" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>`;
  }
  return out;
})();
const framed = (d, o) => (d ? `<path d="${d}" fill="${DARK}" fill-opacity=".62" stroke="${o.color}" stroke-opacity=".6" stroke-width="1.5"/>` : '');

function compass(o) {
  const id = fresh('c');
  const frame = { cut: 'M-210 -20H198L210 -8V20H-198L-210 8z', pills: 'M-190 -20H190A20 20 0 0 1 190 20H-190A20 20 0 0 1 -190 -20z' }[o.shape];
  return [[-212, -30, 424, 78],
    `${shade(0, 4, 300, 60, 0.5)}${framed(frame, o)}<defs><linearGradient id="${id}m"><stop stop-color="#000"/><stop offset=".25" stop-color="#fff"/><stop offset=".75" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${id}"><rect x="-200" y="-30" width="400" height="60" fill="url(#${id}m)"/></mask></defs><g mask="url(#${id})"><g data-strip>${STRIP}</g></g><path data-way d="M0 -24l6 7-6 7-6-7z" fill="${AMBER}"/><path d="M0 14l7 9h-14z" fill="${o.color}" ${halo(o, 7)}/>`
    + words(0, 43, 17, '', 'middle', 'data-t="street"') + words(204, 43, 15, '', 'end', `data-t="far" style="fill:${AMBER}"`)];
}

function money(o, s) {
  const lines = s.lines, h = 34 + lines.length * 18, b = h + 4, m = b - 14;
  const frame = { cut: `M-196 -4H-8L6 10V${b}H-182L-196 ${m}z`, pills: `M-172 -4H-18A24 24 0 0 1 6 20V${b - 24}A24 24 0 0 1 -18 ${b}H-172A24 24 0 0 1 -196 ${b - 24}V20A24 24 0 0 1 -172 -4z` }[o.shape];
  return [[-196, -4, 202, h + 8],
    shade(-90, h / 2, 170, h, 0.5) + framed(frame, o)
    + words(-10, 26, 30, '', 'end', `data-t="cash" style="fill:${o.color}${o.glow ? `;filter:drop-shadow(0 0 ${o.glow * 6}px ${o.color})` : ''}"`)
    + lines.map((l, i) => words(-10, 45 + i * 18, i ? 15 : 16, '', 'end', `data-t="${safe(l)}" opacity="${i ? 0.8 : 0.9}"`)).join('')];
}

function voice(o) {
  let bars = '';
  for (let i = 0; i < 7; i++) bars += `<path data-bar="${i}" d="M${-18 + i * 6} -1V1" stroke="${o.color}" stroke-width="3" stroke-linecap="round"/>`;
  const range = [0, 1, 2].map((i) => `<path data-range="${i + 1}" d="M${-16 + i * 12} 17h9" stroke="${o.color}" stroke-width="3"/>`).join('');
  return [[-34, -34, 68, 68],
    shade(0, 0, 60, 60, 0.55) + (o.shape === 'line' ? '' : `<g transform="scale(.29)"><path d="${SHAPES[o.shape].shut}" fill="${DARK}" fill-opacity=".6" stroke="${o.color}" stroke-width="7"/></g>`)
    + `<g data-voice ${halo(o, 6)}><g transform="translate(0 -4)">${bars}</g></g><g data-if="range">${range}</g>`];
}

function logo(o, s) {
  const id = fresh('l'), d = SHAPES[o.shape].shut;
  const face = `<g transform="scale(.29)"><path d="${d}" fill="${o.color}" ${halo(o, 30)}/>`;
  return [[-34, -34, 68, 68], s.logo
    ? `${face}<clipPath id="${id}"><path d="${d}" transform="scale(.93)"/></clipPath><image href="${safe(s.logo)}" x="-108" y="-108" width="216" height="216" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/></g>`
    : `${face}</g>${icon('ghost', 0, 0, 36, '#03110e')}`];
}

const DIALS = ['hex', 'round', 'soft', 'cut', 'line'], ALWAYS = ['foot', 'car', 'bike', 'air', 'boat'];
const PIECES = {
  speed: { name: 'Speedometer', modes: ['car'], shapes: DIALS, draw: (o, s) => gauge(o, s, 'car') },
  bike: { name: 'Bike gauge', modes: ['bike'], shapes: DIALS, draw: (o, s) => gauge(o, s, 'bike') },
  boat: { name: 'Boat gauge', modes: ['boat'], shapes: DIALS, draw: (o, s) => gauge(o, s, 'boat') },
  depth: { name: 'Depth', modes: ['boat'], shapes: DIALS, draw: depth },
  flight: { name: 'Flight dial', modes: ['air'], shapes: DIALS, draw: flight },
  status: { name: 'Health and needs', modes: ALWAYS, shapes: ['bars', 'pills', 'hex', 'round', 'soft', 'cut'], draw: status },
  compass: { name: 'Compass', modes: ALWAYS, shapes: ['line', 'cut', 'pills'], draw: compass },
  money: { name: 'Money and job', modes: ALWAYS, shapes: ['line', 'cut', 'pills'], draw: money },
  voice: { name: 'Voice', modes: ALWAYS, shapes: ['line', 'round', 'hex', 'soft', 'cut'], draw: voice },
  logo: { name: 'Server logo', modes: ALWAYS, shapes: ['hex', 'round', 'soft', 'cut'], draw: logo },
};

// x and y are where its middle is, as a share of the screen.
const piece = (x, y, shape, more) => ({ x, y, shape, color: TEAL, size: 1, glow: 0.7, w: 9, on: true, ...more });
const LOOKS = {
  Onyx: () => ({
    speed: piece(0.88, 0.74, 'hex'), bike: piece(0.88, 0.74, 'hex'), boat: piece(0.88, 0.74, 'hex'), depth: piece(0.7, 0.8, 'hex', { size: 0.72 }),
    flight: piece(0.64, 0.74, 'hex'), status: piece(0.17, 0.93, 'bars', { armor: '#5fb4ff', stamina: '#d9f26b' }), compass: piece(0.5, 0.07, 'line'),
    money: piece(0.86, 0.1, 'line'), voice: piece(0.37, 0.92, 'line'), logo: piece(0.965, 0.075, 'hex'),
  }),
  Neon: () => {
    const all = LOOKS.Onyx();
    for (const i in all) Object.assign(all[i], { color: '#ff4fa3', glow: 1.1, shape: PIECES[i].shapes.includes('round') ? 'round' : 'pills' });
    all.status.shape = 'pills';
    all.speed.color = all.bike.color = all.boat.color = '#8f7bff';
    return all;
  },
  Minimal: () => {
    const all = LOOKS.Onyx();
    for (const i in all) Object.assign(all[i], { color: WHITE, glow: 0, w: 4, size: all[i].size * 0.88, shape: PIECES[i].shapes.includes('line') ? 'line' : all[i].shape });
    all.flight.shape = all.depth.shape = 'round';
    all.logo.on = false;
    return all;
  },
  Heavy: () => {
    const all = LOOKS.Onyx();
    for (const i in all) Object.assign(all[i], { color: AMBER, glow: 0.4, w: 15, size: all[i].size * 1.08, shape: 'cut' });
    all.status.x = 0.15;
    return all;
  },
};

// What was saved may be old or broken: only what makes sense is taken over.
function fitted(saved, look) {
  const all = (LOOKS[look] || LOOKS.Onyx)(), within = { x: [0, 1], y: [0, 1], size: [0.6, 1.6], glow: [0, 1.4], w: [3, 18] };
  for (const i in all) {
    const from = saved && typeof saved === 'object' ? saved[i] : null, o = all[i];
    if (!from || typeof from !== 'object') continue;
    for (const k in within) if (Number.isFinite(from[k])) o[k] = Math.max(within[k][0], Math.min(within[k][1], from[k]));
    for (const k of ['color', 'armor', 'stamina']) if (o[k] && /^#[0-9a-f]{6}$/i.test(from[k])) o[k] = from[k];
    if (PIECES[i].shapes.includes(from.shape)) o.shape = from.shape;
    if (typeof from.on === 'boolean') o.on = from.on;
  }
  return all;
}
