'use strict';
/* What the awards give the train (stage 8, part 2; js/awards.js says which): a paint for all of it, ornaments on it.
   Both belong to the train whatever pulls it (`CFG.train.paint`, `CFG.train.deco`: { on: [keys], name, flag }): where
   the locomotive is changed the next one wears them too.
   - A **paint** is a livery like any other: the colours of `AWARDS.PAINTS` put in the place of a vehicle's own
     (`livery`); its locomotives, coaches and closed wagons (`SHUT`) wear it, the open ones only one that is for
     them (`all`).
   - Some paints have **pictures** (js/art.js), stars or chalk marks (`marks`) on them.
   - The **ornaments** hang on the locomotive (the first vehicle that is one), lights, flags and route boards on the
     coaches as well: a model of the kit's for each vehicle and choice, a draw call. Nobody knows here what a vehicle
     looks like: its side is drawn into a small map — how far out it is, what it is made of — (`shape`), and a thing is
     put where the wall is flat and whole, clear of doors, windows and grilles, as near as can be to where it would be
     (`place`; the user, 2026-12-23: a wreath hung over a door, a flag beside a cab).
   - What is written or changes — the route, the plate, the flags — is on one canvas: a mesh of planes a vehicle.
   - The **snow plough** is a vehicle, pushed ahead of the locomotive (`painted` puts it there): of no list, it goes with
     whatever pulls the train.
   All in the train's own frame: +X ahead, whichever way the vehicle is turned. */
const FLAIR = (() => {
  // the names on the nameplate: those of the first trip, a train that has only just set out …
  const FIRST = [
      'First Light',
      'Early Bird',
      'Maiden Run',
      'Snowdrop',
      'Little Comet',
      'Skylark',
      'Daybreak',
      'Paper Boat',
      'Morning Dew',
    ],
    // … and more with the award for 10,000 km
    PLATES = [
      'Sleeper',
      'Meridian',
      'Polar Star',
      'Night Swallow',
      'Silver Birch',
      'Wanderer',
      'Morning Mail',
      'Blue Horizon',
      'Long Way Home',
      'Lantern',
      'Northwind',
      'Aurora',
      'Magnolia',
      'Quiet Hours',
    ],
    W = 1024,
    H = 1440,
    // on the canvas: the route board, the plate, the chosen country's flag; below them the flags of the countries seen
    AREA = { board0: [0, 0, 1024, 96], plate: [0, 100, 768, 100], flag: [0, 208, 432, 288] },
    BOARDS = 5, // … and as many boards as the coaches have colours, up to so many (`board1` … under all the rest)
    FLAGGED = [8, 6], // … so many across and down
    texts = () => (AWARDS.extra('names') ? [...FIRST, ...PLATES] : FIRST);
  for (let i = 1; i < BOARDS; i++) AREA['board' + i] = [0, 1024 + (i - 1) * 100, 1024, 96];
  const deco = () => (CFG.train.deco && typeof CFG.train.deco === 'object' ? CFG.train.deco : (CFG.train.deco = {})),
    /* worn: chosen, and earned */
    on = k => Array.isArray(deco().on) && deco().on.includes(k) && AWARDS.extra(k),
    paint = () => (AWARDS.PAINTS[CFG.train.paint] && AWARDS.paint(CFG.train.paint) ? CFG.train.paint : ''),
    nameOf = () => (texts().includes(deco().name) ? deco().name : FIRST[0]),
    flagOf = () => {
      const l = AWARDS.whole();
      return l.includes(deco().flag) ? deco().flag : l[0] || '';
    };

  /* ---------- paint ---------- */
  const PAINTED = new Map(),
    // the wagons that wear a paint too (the user, 2026-12-23: "a boxcar could well take it on"): those with walls
    SHUT = /-(boxcar|van|brake|caboose|autorack|hopper|tank)$|^asia-carrier$/;
  /* the paint a vehicle of the list wears: its own choice (`paint`: a key, or '' — none, whatever the train has; the
     user, 2026-12-23), else the train's */
  const coat = q => (q.paint === undefined ? paint() : AWARDS.PAINTS[q.paint] && AWARDS.paint(q.paint) ? q.paint : '');
  /* can it wear one at all */
  const wears = (name, k) => {
    const d = STOCK.DEFS[name],
      P = AWARDS.PAINTS[k];
    return !!P && d.kind !== 'special' && (d.kind !== 'freight' || !!P.all || SHUT.test(name));
  };
  /* a vehicle's livery, as the train wears it: a key of its own, or { slot: colour } */
  function livery(name, own, k = paint()) {
    const d = STOCK.DEFS[name],
      P = AWARDS.PAINTS[k];
    if (!wears(name, k)) return own;
    const base = typeof own === 'string' && d.liveries[own] ? own : Object.keys(d.liveries)[0],
      key = [name, base, k].join('|');
    let l = PAINTED.get(key);
    if (l) return l;
    l = { ...d.liveries[base] };
    const put = (s, c) => s in l && (l[s] = c);
    put('body', P.body);
    put('wall', P.body);
    put('belt', P.belt ?? P.body);
    put('band', P.band);
    put('roof', P.roof);
    put('trim', P.trim);
    if (d.kind === 'freight') put('stencil', P.trim);
    put('art1', P.body);
    put('art2', P.body);
    put('art3', P.belt ?? P.body);
    // (the front of a suburban set)
    put('face', P.body);
    PAINTED.set(key, l);
    return l;
  }
  const painted = list => [
    ...(on('rotary') ? [{ name: 'spec-rotary', eng: true, n: 0 }] : []),
    ...list.map(q => ({ ...q, livery: livery(q.name, q.livery, coat(q)), coat: coat(q) })),
  ];

  /* ---------- where things go ---------- */
  const CELL = 0.1, // m
    LOW = 1.2, // m over the rails: no thing hangs lower
    SHAPE = new Map();
  /* a vehicle's two sides as maps of CELL m: `o` how far out from its middle the wall is there (−1: none), `ink`
     what is there: 0 none, −1 glass, a lamp, a grille, what is dark; else a number for its colour.
     f: which way ahead is in the vehicle's own frame */
  function shape(v, flip = v.flip) {
    const f = flip ? -1 : 1,
      key = v.name + '|' + v.cargo + '|' + f;
    if (SHAPE.has(key)) return SHAPE.get(key);
    const t = v.mesh.userData.tpl,
      P = t.attr.position.array,
      kit = t.attr.kit.array,
      I = t.index.array,
      half = Math.max(t.max[0], -t.min[0]),
      nx = Math.ceil((2 * half) / CELL),
      ny = Math.ceil((t.max[1] - LOW) / CELL),
      inks = new Map(),
      side = s => {
        const o = new Float32Array(nx * ny).fill(-1),
          ink = new Int16Array(nx * ny),
          slot = new Uint8Array(nx * ny);
        for (let i = 0; i < I.length; i += 3) {
          const p = [0, 1, 2].map(k => {
            const j = I[i + k] * 3;
            return [(f * P[j] + half) / CELL - 0.5, (P[j + 1] - LOW) / CELL - 0.5, s * f * P[j + 2]];
          });
          const [a, b, c] = p,
            det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
          if (Math.abs(det) < 1e-6) continue;
          const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
            x1 = Math.min(nx - 1, Math.floor(Math.max(a[0], b[0], c[0]))),
            y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
            y1 = Math.min(ny - 1, Math.floor(Math.max(a[1], b[1], c[1])));
          if (x0 > x1 || y0 > y1) continue;
          const q = I[i],
            kind = Math.round(kit[q * 4] % 16),
            ribs = kind === KIND.paint && kit[q * 4 + 1] > 0 && kit[q * 4 + 1] < 0.12,
            name = t.slot[q] + '|' + Math.round(t.shade[q] * 50) + '|' + t.lit.slice(q * 3, q * 3 + 3).join();
          if (!inks.has(name)) inks.set(name, inks.size + 1);
          const what = (kind !== KIND.paint && kind !== KIND.metal) || ribs ? -1 : inks.get(name);
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) {
              const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det,
                w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
              if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
              const d = a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]),
                j = y * nx + x;
              if (d > o[j] + 1e-5) ((o[j] = d), (ink[j] = what), (slot[j] = t.slot[q]));
            }
        }
        return { o, ink, slot };
      },
      sides = { 1: side(1), [-1]: side(-1) };
    const cell = (x, y) => {
      const i = Math.floor((x + half) / CELL),
        j = Math.floor((y - LOW) / CELL);
      return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
    };
    const q = {
      top: t.max[1],
      half,
      /* the wall at (x, y) of side s (+1: the camera's): { o, ink, slot: its place in the livery, or '' }, or null */
      at(x, y, s) {
        const k = cell(x, y);
        return k < 0 || sides[s].o[k] < 0
          ? null
          : { o: sides[s].o[k], ink: sides[s].ink[k], slot: t.slots[sides[s].slot[k]] };
      },
      /* where a roof's edge is at x: the highest the wall is still at least 0.75 m out → [y, o], or null */
      edge(x, s) {
        for (let y = t.max[1] - 0.05; y > 1.7; y -= CELL) {
          const w = this.at(x, y, s);
          if (w && w.o > 0.75) return [y, w.o];
        }
        return null;
      },
    };
    /* where the wall ends and the roof begins at x: the highest the wall is as far out as it comes, all but → [y, o] */
    q.eave = (x, s) => {
      // (as most of it is: a handrail stands further out than the wall)
      const o = [];
      for (let y = LOW + 0.3; y < t.max[1]; y += CELL) {
        const w = q.at(x, y, s);
        if (w && w.o > 0.6) o.push(w.o);
      }
      if (!o.length) return null;
      o.sort((a, b) => a - b);
      const far = o[Math.floor(o.length * 0.6)];
      if (far < 0.75) return null;
      for (let y = t.max[1] - 0.05; y > 1.7; y -= CELL) if ((q.at(x, y, s) || { o: 0 }).o > far - 0.07) return [y, far];
      return null;
    };
    SHAPE.set(key, q);
    return q;
  }
  /* how badly a thing w × h goes at (x, y) of one side: 0 a whole flat wall of one colour; → { bad, o } */
  function fits(q, x, y, w, h, s) {
    const O = [],
      inks = new Map();
    let n = 0,
      none = 0,
      bad = 0;
    // (`hard`: the share of it over nothing, over glass or a grille, on a step of the wall)
    for (let dx = -w / 2; dx <= w / 2 + 1e-6; dx += CELL)
      for (let dy = -h / 2; dy <= h / 2 + 1e-6; dy += CELL) {
        const c = q.at(x + dx, y + dy, s);
        n++;
        if (!c) {
          none++;
          continue;
        }
        O.push(c.o);
        if (c.ink < 0) bad++;
        else inks.set(c.ink, (inks.get(c.ink) || 0) + 1);
      }
    if (O.length < n / 2) return { bad: 99, hard: 1, o: 0 };
    O.sort((a, b) => a - b);
    const mid = O[O.length >> 1],
      near = O.filter(o => Math.abs(o - mid) < 0.07),
      most = Math.max(0, ...inks.values());
    return {
      bad: (8 * none + 6 * bad + 5 * (O.length - near.length) + 1.6 * (O.length - bad - most)) / n,
      hard: (none + bad + O.length - near.length) / n,
      o: near[near.length - 1],
    };
  }
  /* the best place for things of [{ k, w, h, x, y }] (x, y: where each would be), one after another, none over
     another → { k: { x, y, o: { 1, −1 }, bad } } */
  function place(q, list) {
    const out = {};
    for (const g of list) {
      let best = null;
      const m = q.half - g.w / 2 - 0.4;
      for (let x = -m; x <= m; x += 0.2)
        for (let y = 1.5 + g.h / 2; y <= 2.5; y += 0.1) {
          if (Object.values(out).some(p => Math.abs(p.x - x) < (p.w + g.w) / 2 + 0.35)) continue;
          const away = 0.12 * Math.abs(x - g.x) + 0.6 * Math.abs(y - g.y);
          if (best && away >= best.cost) continue;
          const a = fits(q, x, y, g.w, g.h, 1),
            b = fits(q, x, y, g.w, g.h, -1),
            cost = a.bad + b.bad + away;
          if (!best || cost < best.cost)
            best = {
              x,
              y,
              w: g.w,
              h: g.h,
              cost,
              bad: a.bad + b.bad,
              hard: Math.max(a.hard, b.hard),
              o: { 1: a.o, [-1]: b.o },
            };
        }
      if (best) out[g.k] = best;
    }
    return out;
  }

  /* ---------- the ornaments ---------- */
  const RED = 0xc62a22,
    GOLD = 0xd8a62a,
    DARK = 0x22262a,
    TAU = Math.PI * 2;
  /* what hangs on a locomotive's sides, the first the first to choose its place */
  const THINGS = q => [
    { k: 'plate', w: 3, h: 0.39, x: 0, y: 2.0 },
    { k: 'flag', w: 1.2, h: 0.8, x: q.half * 0.5, y: 2.0 },
    { k: 'wreath', w: 0.7, h: 0.85, x: q.half * 0.22, y: 1.95 },
    { k: 'buoy', w: 0.8, h: 0.8, x: -q.half * 0.45, y: 1.95 },
  ];
  /* the colours of what is written on a vehicle, out of its own paint (the user, 2026-12-23) → [its body's, the one of
     the others that stands out from it the most; if none does, cream or nearly black] */
  function tint(l) {
    const rgb = c => {
        const n = typeof c === 'number' ? c : parseInt(String(c).replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      },
      css = c => `rgb(${c.join()})`,
      light = c => {
        const [r, g, b] = c.map(v => (v / 255) ** 2.2);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      },
      apart = (a, b) => Math.max(light(a) / light(b), light(b) / light(a)),
      body = rgb(l.body ?? l.wall ?? 0x7a1a18),
      list = ['trim', 'belt', 'band', 'roof'].filter(k => l[k] !== undefined).map(k => rgb(l[k]));
    list.sort((a, b) => apart(b, body) - apart(a, body));
    const ink = list[0] && apart(list[0], body) > 2.2 ? list[0] : light(body) > 0.24 ? [32, 34, 40] : [244, 238, 220];
    return [css(body), css(ink)];
  }
  let tints = { plate: ['#7a1a18', '#f0cf78'], boards: [['#f4f1e6', '#1d3a6b']] };
  const PIECES = {
    /* a ring of leaves with a bow */
    wreath(K) {
      const r = 0.24;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          b = ((i + 1.25) / 16) * TAU;
        K.ink(i % 3 ? 0x2c6b34 : 0x3f8a44).cyl(
          [r * Math.cos(a), r * Math.sin(a) + 0.06, 0.04],
          [r * Math.cos(b), r * Math.sin(b) + 0.06, 0.07],
          0.085,
          0.035,
          5,
          true
        );
      }
      K.ink(RED);
      for (const s of [-1, 1]) {
        K.box(s * 0.09, -r + 0.06, 0.12, 0.16, 0.11, 0.05);
        K.box(s * 0.06, -r - 0.1, 0.1, 0.07, 0.24, 0.02);
      }
      K.ink(GOLD).box(0, -r + 0.06, 0.14, 0.07, 0.08, 0.05);
    },
    /* a ring white and red by turns */
    buoy(K) {
      const r = 0.31;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          b = ((i + 1) / 16) * TAU;
        K.ink(i % 4 < 2 ? 0xf4f4ee : 0xe2492a).cyl(
          [r * Math.cos(a), r * Math.sin(a), 0.08],
          [r * Math.cos(b), r * Math.sin(b), 0.08],
          0.085,
          0.085,
          6,
          false
        );
      }
    },
  };
  /* small lamps on a sagging wire along both edges of a roof, whatever the roof is like: one string at a time */
  const BULBS = {
    garland: [0xff4a3a, 0xffd24a, 0x54e07a, 0x5aa8ff, 0xff8ad0],
    spooky: [0xff7a1a, 0xff9a2a, 0xff6a10],
    rosy: [0xff5a9a, 0xff9ac4, 0xff3a6a],
  };
  const string = () => Object.keys(BULBS).find(on) || '';
  /* fn(x, y, o, i, side) along the edges, every `step` m */
  function along(q, step, fn, gap, where = 'edge') {
    const n = Math.max(3, Math.round((q.half * 2 - 1.2) / step));
    for (const s of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const x = -q.half + 0.6 + (i / n) * (q.half * 2 - 1.2),
          e = q[where](x, s);
        if (e) fn(x, e[0], e[1], i, s);
        else if (gap) gap();
      }
  }
  function lights(K, q, which) {
    const C = BULBS[which];
    let was = null;
    along(
      q,
      0.95,
      (x, y, o, i, s) => {
        const p = [x, y - (i % 2 ? 0.13 : 0), s * (o + 0.09)];
        if (was && i && Math.abs(was[1] - p[1]) < 0.7) K.ink(DARK).cyl(was, p, 0.014, 0.014, 3, false);
        K.lampInk(C[(i + (s > 0 ? 0 : 2)) % C.length], LAMP.night, 1.5);
        K.box(p[0], p[1] - 0.09, p[2], 0.13, 0.17, 0.13);
        was = p;
      },
      () => (was = null)
    );
  }
  /* the flags of the countries seen, on a cord under a roof's edge; `n`: which of them comes first */
  function bunting(q, n) {
    const at = { 1: [], [-1]: [] },
      out = [];
    along(q, 0.5, (x, y, o, i, s) => at[s].push([x, y, o, i]), null, 'eave');
    for (const s of [1, -1])
      at[s].forEach(([x, y, o, i], j) => {
        // (not one that hangs by itself lower than those beside it: a handrail, a nose that falls away)
        const by = at[s].slice(Math.max(0, j - 2), j + 3).map(e => e[1]);
        by.sort((a, b) => a - b);
        if (Math.abs(y - by[by.length >> 1]) > 0.16) return;
        const of = (n + i * 5 + (s > 0 ? 0 : 3)) % (FLAGGED[0] * FLAGGED[1]),
          t = y + 0.06 - 0.05 * Math.abs(Math.sin(i * 1.1)),
          z = s * (o + 0.04);
        out.push({ a: [x - s * 0.2, t, z], b: [x + s * 0.2, t, z], c: [x, t - 0.56, z], d: [x, t, z], of, hung: true });
      });
    return out;
  }
  /* stars strewn over a vehicle, or the works' chalk marks */
  function marks(K, q, name, what) {
    let h = 7;
    for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0;
    const r = seeded(h >>> 0),
      on = (x, y, s, fn) => {
        const a = q.at(x, y, s),
          b = q.at(x, y + CELL, s),
          c = q.at(x, y - CELL, s);
        if (!a || !b || !c || a.ink < 0 || Math.abs(b.o - c.o) > 0.35) return false;
        K.at(K.frame(x, y, s * (a.o + 0.015), s > 0 ? 0 : Math.PI, 0, Math.atan((b.o - c.o) / (2 * CELL))), fn);
        return true;
      };
    for (const s of [-1, 1])
      if (what === 'stars')
        for (let i = 0, n = 0; i < 170 && n < 52; i++) {
          const x = (r() * 2 - 1) * (q.half - 0.7),
            y = 1.45 + r() * (q.top - 1.5),
            big = r() < 0.16,
            R = big ? 0.16 + 0.08 * r() : 0.06 + 0.05 * r(),
            turn = r() * TAU,
            c = r() < 0.75 ? 0xfff2c4 : 0xbfd4ff;
          // (whole on the wall, not over a window's edge)
          if (
            [R, -R].some(d => (q.at(x + d, y, s) || { ink: -1 }).ink < 0 || (q.at(x, y + d, s) || { ink: -1 }).ink < 0)
          )
            continue;
          if (
            on(x, y, s, () => {
              K.lampInk(c, LAMP.night, big ? 1 : 0.7);
              const k = big ? 5 : 4,
                p = Array.from({ length: 2 * k }, (_, j) => {
                  const a = turn + (j / (2 * k)) * TAU,
                    l = j % 2 ? R * 0.4 : R;
                  return [l * Math.cos(a), l * Math.sin(a), 0];
                });
              p.forEach((a, j) => K.tri([0, 0, 0], a, p[(j + 1) % p.length]));
            })
          )
            n++;
        }
      else {
        const taken = [];
        for (let i = 0; i < 6; i++) {
          const g = CHALK[Math.floor(r() * CHALK.length)],
            x0 = (r() * 2 - 1) * (q.half - 1.4);
          let best = null;
          for (let d = -1.6; d <= 1.6; d += 0.4)
            for (const y of [1.75, 2.05, 2.6, 2.95]) {
              if (taken.some(t => Math.abs(t[0] - x0 - d) < 1.1 && Math.abs(t[1] - y) < 0.7)) continue;
              const f = fits(q, x0 + d, y, 0.8, 0.5, s);
              if (!best || f.bad < best.bad) best = { x: x0 + d, y, bad: f.bad };
            }
          if (!best || best.bad > 1.2) continue;
          taken.push([best.x, best.y]);
          on(best.x, best.y, s, () => {
            K.ink(0xf3f1ea);
            const k = 0.85 + 0.35 * r(),
              tilt = (r() - 0.5) * 0.3;
            for (const l of g)
              for (let j = 0; j + 3 < l.length; j += 2) {
                const p = m => {
                    const [a, b] = [l[m] * k, l[m + 1] * k];
                    return [a * Math.cos(tilt) - b * Math.sin(tilt), a * Math.sin(tilt) + b * Math.cos(tilt)];
                  },
                  [ax, ay] = p(j),
                  [bx, by] = p(j + 2),
                  L = Math.hypot(bx - ax, by - ay) || 1,
                  [nx, ny] = [(-(by - ay) / L) * 0.02, ((bx - ax) / L) * 0.02];
                K.quad([ax - nx, ay - ny, 0], [bx - nx, by - ny, 0], [bx + nx, by + ny, 0], [ax + nx, ay + ny, 0]);
              }
          });
        }
      }
  }
  /* what they chalk on at the works, as strokes [x, y, x, y, …] on a field 0.8 × 0.5 m about its middle */
  const ring = (x, y, r) =>
    Array.from({ length: 22 }, (_, i) => (i % 2 ? y : x) + r * (i % 2 ? Math.sin : Math.cos)(((i >> 1) / 10) * TAU));
  const CHALK = [
    // a tick, OK
    [[-0.3, 0, -0.18, -0.18, 0.12, 0.24]],
    [ring(-0.2, 0, 0.15), [0.08, -0.17, 0.08, 0.17], [0.27, 0.17, 0.08, 0, 0.27, -0.17]],
    // an arrow, a cross in a ring
    [
      [-0.36, 0, 0.34, 0],
      [0.2, 0.13, 0.36, 0, 0.2, -0.13],
    ],
    [ring(0, 0, 0.21), [-0.13, -0.13, 0.13, 0.13], [-0.13, 0.13, 0.13, -0.13]],
    // 17, 42, T3
    [
      [-0.22, 0.1, -0.12, 0.19, -0.12, -0.18],
      [0.02, 0.18, 0.24, 0.18, 0.1, -0.18],
    ],
    [
      [-0.12, -0.18, -0.12, 0.18, -0.3, -0.04, -0.06, -0.04],
      [0.04, 0.12, 0.14, 0.19, 0.24, 0.1, 0.04, -0.18, 0.26, -0.18],
    ],
    [
      [-0.3, 0.18, -0.04, 0.18],
      [-0.17, 0.18, -0.17, -0.18],
      [0.06, 0.18, 0.26, 0.18, 0.14, 0.03, 0.26, -0.07, 0.17, -0.18, 0.05, -0.14],
    ],
    // a line measured off
    [
      [-0.38, 0, 0.38, 0],
      [-0.38, -0.1, -0.38, 0.1],
      [0.38, -0.1, 0.38, 0.1],
      [0, -0.06, 0, 0.06],
    ],
  ];

  /* ---------- what is written ---------- */
  let cv, g, tex, mat, scene;
  /* the place of a small flag on the canvas */
  const cellOf = i => {
    const w = W / FLAGGED[0],
      h = 512 / FLAGGED[1];
    return [(i % FLAGGED[0]) * w + 2, 512 + Math.floor(i / FLAGGED[0]) * h + 2, w - 4, h - 4];
  };
  /* planes as one geometry: [{ a, b, c, d: corners as one looks at it, lower left, lower right, upper right, upper
     left; of: the area of the canvas, or a small flag's number }] */
  function planes(list) {
    const P = [],
      N = [],
      U = [],
      I = [];
    for (const { a, b, c, d, of, hung } of list) {
      const [x, y, w, h] = typeof of === 'number' ? cellOf(of) : AREA[of],
        i = P.length / 3,
        e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = Math.hypot(...n) || 1,
        [u0, u1, v0, v1] = [x / W, (x + w) / W, 1 - (y + h) / H, 1 - y / H];
      // (hung up by its hoist, a quarter turned, cut to a point: a, b its upper corners, c the point)
      if (hung) {
        for (const p of [a, b, c]) {
          P.push(...p);
          N.push(0, 0, Math.sign(a[2]));
        }
        U.push(u0, v0, u0, v1, u1, (v0 + v1) / 2);
        I.push(i, i + 2, i + 1);
        continue;
      }
      for (const p of [a, b, c, d]) {
        P.push(...p);
        N.push(n[0] / l, n[1] / l, n[2] / l);
      }
      U.push(u0, v0, u1, v0, u1, v1, u0, v1);
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    o.setIndex(I);
    return o;
  }
  /* a plane w × h flat on a side, about (x, y) */
  const flat = (x, y, w, h, z, s, of) => ({
    a: [x - (s * w) / 2, y - h / 2, z],
    b: [x + (s * w) / 2, y - h / 2, z],
    c: [x + (s * w) / 2, y + h / 2, z],
    d: [x - (s * w) / 2, y + h / 2, z],
    of,
  });
  let said = '';
  /* the canvas painted anew, if what it says is another */
  function write(force) {
    const r = JOURNEY.route,
      C = WORLD.cities,
      from = r ? C[r.from].name : '',
      // (where it goes, not where the way it is on would end: js/journey.js `end`)
      to = r ? C[JOURNEY.st.to].name : '',
      // (the countries seen, the latest first: as many as there is room for)
      seen = Object.entries(LOG.S.countries)
        .filter(e => FLAGS.SPEC[e[0]])
        .sort((a, b) => b[1][0] - a[1][0])
        .slice(0, FLAGGED[0] * FLAGGED[1])
        .map(e => e[0]),
      sig = [from, to, nameOf(), flagOf(), on('bunting') ? seen.join() : '', JSON.stringify(tints)].join('|');
    if (sig === said && !force) return;
    said = sig;
    const text = (t, [x, y, w, h], px, col) => {
      g.font = `700 ${px}px "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif`;
      const k = Math.min(1, (w - 50) / g.measureText(t).width);
      g.save();
      g.translate(x + w / 2, y + h / 2 + px * 0.04);
      g.scale(k, 1);
      g.fillStyle = col;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 0, 0);
      g.restore();
    };
    const card = ([x, y, w, h], back, edge) => {
      g.fillStyle = back;
      g.fillRect(x, y, w, h);
      g.strokeStyle = edge;
      g.lineWidth = 8;
      g.strokeRect(x + 6, y + 6, w - 12, h - 12);
    };
    g.clearRect(0, 0, W, H);
    // (a board the other way about: letters in the body's colour, so that it is seen on the wall)
    tints.boards.forEach(([body, ink], i) => {
      card(AREA['board' + i], ink, body);
      const [a, b] = [NAMES.upper(from, C[r.from].cc), NAMES.upper(to, C[JOURNEY.st.to].cc)];
      text(a === b ? a : `${a} – ${b}`, AREA['board' + i], 62, body);
    });
    card(AREA.plate, ...tints.plate);
    text(nameOf().toUpperCase(), AREA.plate, 62, tints.plate[1]);
    if (on('bunting') && seen.length)
      for (let i = 0; i < FLAGGED[0] * FLAGGED[1]; i++) FLAGS.paint(g, seen[i % seen.length], ...cellOf(i));
    if (flagOf()) FLAGS.paint(g, flagOf(), ...AREA.flag);
    tex.needsUpdate = true;
  }

  /* ---------- on the train ---------- */
  const TPL = new Map(), // the models made: the last few are kept
    KEEP = 24;
  let worn = []; // the meshes on the train now
  /* a model, or a mesh of planes, by what it is on and what of; an old one is let go, never one that is worn */
  function kept(key, make) {
    let t = TPL.get(key);
    if (t) return t;
    t = make();
    if (TPL.size >= KEEP)
      for (const [k, q] of TPL)
        if (!worn.some(m => m.userData.from === q)) {
          TPL.delete(k);
          if (q.geos) for (const o of q.geos.values()) o.dispose();
          else q.dispose();
          break;
        }
    TPL.set(key, t);
    return t;
  }
  /* `dim`: a glow round its lamps, [m, how bright], but no light of theirs (js/lamps.js) */
  function model(key, build, dim = [0.55, 0.42]) {
    const t = kept(key, () => {
      build(KIT.open(11));
      return Object.assign(KIT.close(), { dim });
    });
    if (!t.tris) return null;
    const m = SKY.moving(KIT.mesh(t, {}, 0.3));
    m.userData.kitA.z = 1;
    m.userData.from = t;
    return m;
  }
  function paper(key, list) {
    const o = kept(key, () => planes(list()));
    if (!o.index.count) return null;
    const m = new THREE.Mesh(o, mat);
    m.receiveShadow = true;
    m.userData.from = o;
    return m;
  }
  /* `ahead`: in the train's frame — a vehicle turned round is turned back */
  function hang(v, m, ahead) {
    if (!m) return;
    if (ahead && v.flip) m.rotation.y = Math.PI;
    v.mesh.add(m);
    worn.push(m);
  }
  /* a route board's place on a coach */
  const boardAt = q => (q.board ||= place(q, [{ k: 'b', w: 3.4, h: 0.32, x: 0, y: 1.66 }]).b);
  const LOTS = 5; // so many orders of the small flags
  /* what is drawn on a vehicle in its paint (`v.coat`): meshes to hang on it */
  function pictures(c, n = 0, taken = []) {
    const k = c.coat,
      P = AWARDS.PAINTS[k],
      out = [];
    if (!wears(c.name, k)) return out;
    const id = `${c.name}|${c.cargo}|`,
      mark = P.stars ? 'stars' : P.chalk ? 'chalk' : '';
    if (ART.use(k)) {
      const o = kept(`${id}${c.flip}art|${k}|${n}|${taken.map(t => [t.x, t.y].map(v => v.toFixed(1))).join()}`, () =>
        ART.geometry(c, n, shape(c), taken, k)
      );
      if (o.index.count) out.push(ART.mesh(o, c, k));
    }
    if (mark) {
      const m = model(id + mark, K => marks(K, shape(c, false), c.name, mark), [0.3, 0.22]);
      if (m) out.push(m);
    }
    return out;
  }
  function dress(train) {
    for (const m of worn) {
      m.removeFromParent();
      forget(m);
    }
    worn = [];
    if (!scene || !train) return;
    const head = train.vehicles.find(v => v.def.kind === 'loco') || train.vehicles[0],
      set = Object.keys(PIECES).filter(on),
      ink = ['plate', 'flag'].filter(k => on(k) && (k !== 'flag' || flagOf())),
      row = string(),
      coats = new Set(train.vehicles.map(v => v.coat));
    ART.tend(coats);
    tints = { plate: tint(head.colours), boards: [] };
    // (all of them have their places, worn or not: none moves when another is put on; with none worn nobody asks: the map
    // of a locomotive's side takes 50 ms)
    let at = {};
    if (set.length || ink.length) {
      const hq = shape(head);
      at = hq.places ||= place(hq, THINGS(hq));
    }
    if (set.length || ink.length) {
      const id = `${head.name}|${head.cargo}|${head.flip}|`;
      if (set.length)
        hang(
          head,
          model(id + set.join(), K => {
            for (const k of set)
              if (at[k])
                for (const s of [-1, 1])
                  K.at(K.frame(at[k].x, at[k].y, s * at[k].o[s], s > 0 ? 0 : Math.PI), () => PIECES[k](K));
          }),
          true
        );
      const list = () =>
        ink
          .filter(k => at[k])
          .flatMap(k => [-1, 1].map(s => flat(at[k].x, at[k].y, at[k].w, at[k].h, s * (at[k].o[s] + 0.03), s, k)));
      if (ink.length) hang(head, paper(id + 'ink' + ink.join(), list), true);
    }
    train.vehicles.forEach((c, i) => {
      const goods = c.def.kind === 'freight';
      if (c.def.kind === 'special' || (goods && !SHUT.test(c.name))) return;
      const id = `${c.name}|${c.cargo}|`,
        q = () => shape(c, false),
        b = on('boards') && c.def.kind === 'pass' && boardAt(q());
      // (what hangs on it: no lettering is put under that)
      for (const m of pictures(c, i % 6, [
        ...(c === head ? [...set, ...ink].map(k => at[k]).filter(Boolean) : []),
        ...(b ? [{ ...b, x: (c.flip ? -1 : 1) * b.x }] : []),
      ]))
        hang(c, m);
      // (nobody hangs lamps and flags on a wagon)
      if (goods) return;
      if (row)
        hang(
          c,
          model(id + row, K => lights(K, q(), row))
        );
      if (on('bunting'))
        hang(
          c,
          paper(`${id}flags${i % LOTS}`, () => bunting(q(), (i % LOTS) * 11))
        );
      if (on('boards') && c.def.kind === 'pass') {
        const own = tint(c.colours);
        let n = tints.boards.findIndex(b => b.join() === own.join());
        if (n < 0) n = tints.boards.length < BOARDS ? tints.boards.push(own) - 1 : 0;
        hang(
          c,
          paper(id + 'board' + n, () => {
            const f = boardAt(q());
            return f ? [-1, 1].map(s => flat(f.x, f.y, 3.4, 0.32, s * (f.o[s] + 0.03), s, 'board' + n)) : [];
          })
        );
      }
    });
    write();
  }
  let at = -1;
  function update() {
    if (T - at < 1 && T >= at) return;
    at = T;
    if (!worn.length) return;
    write();
    // (Postcard says where the journey began)
    ART.tick();
  }
  function init(sc) {
    scene = sc;
    cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
    g = cv.getContext('2d');
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    mat = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.75, metalness: 0 });
    write(true);
    ART.init(sc);
    // (for the warm-up: the material must have been seen)
    const m = new THREE.Mesh(planes([flat(0, 2, 1, 1, 0, 1, 'board0')]), mat);
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    dress({ vehicles: TRAIN.vehicles() });
  }

  /* ---------- chosen by a click (js/depot.js) ---------- */
  function wear(k) {
    const l = Array.isArray(deco().on) ? deco().on : [];
    // (one string of lamps at a time)
    deco().on = l.includes(k) ? l.filter(q => q !== k) : [...l.filter(q => !(k in BULBS && q in BULBS)), k];
    // (the plough is a vehicle: the train is made anew)
    if (k === 'rotary') TRAIN.set();
    else dress({ vehicles: TRAIN.vehicles() });
    TRAIN.keep(true);
  }
  function colour(k) {
    CFG.train.paint = AWARDS.PAINTS[k] ? k : '';
    TRAIN.set();
    TRAIN.keep(true);
  }
  function rename(n) {
    if (!texts().includes(n)) return;
    deco().name = n;
    write();
    TRAIN.keep(true);
  }
  function reflag(iso) {
    if (!AWARDS.whole().includes(iso)) return;
    deco().flag = iso;
    write();
    TRAIN.keep(true);
  }

  return {
    init,
    update,
    painted,
    livery,
    dress,
    wear,
    colour,
    coat,
    wears,
    pictures,
    rename,
    reflag,
    on,
    paint,
    name: nameOf,
    names: texts,
    flag: flagOf,
    shape,
    tint,
    SHUT,
    TPL,
    worn: () => worn,
    said: () => said,
  };
})();
