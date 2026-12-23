'use strict';
/* The cars that awards of a country open (stage 11, part 9): six passenger cars found nowhere else, of no railway, put
   into any train in the depot as the special cars are (js/stock-special.js; `kind: 'special'`). Gauge 1435 mm.

   Their windows are not panes but **openings**: the band of the wall they are in is left out of the body and written
   by `wall` round the outlines (`HOLE`: rounded, scalloped, an oval), `trim` puts a frame and a reveal round each, and
   behind them there is a `room` with what stands in it. Everything in there is written in `lit`: a lamp's ink too weak
   to count as a lamp (js/lamps.js) — dim by day, warm by night, and no snow and no dust lie on it. The lamps on the
   tables are lamps. */
(() => {
  const G = 1.435,
    TAU = Math.PI * 2,
    DARK = 0x24272a,
    WOOD = 0x8a5a34,
    WARM = 0xffc878;
  const COAT = [0xd8604a, 0x5f8fca, 0xf0c050, 0x7aba7a, 0xba7aba, 0xf8f4e8, 0x6a7090, 0xe89a5a],
    SKIN = [0xffd2ac, 0xe8b48a, 0xba8058],
    HAIR = [0x3a2f2a, 0x7a5a40, 0x2a2828, 0xaaaaa2, 0xc8a04a];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* (by day a lamp's lens shows a third of its colour: a dark one is written lighter and burns the less for it) */
  function lit(K, col, g = 0.11) {
    if (g > 0.115) return K.lampInk(col, LAMP.night, g);
    const k = Math.min(1.7, 255 / Math.max(col >> 16, (col >> 8) & 255, col & 255));
    return K.lampInk(KIT.shade(col, k), LAMP.night, g / Math.pow(k, 2.2));
  }
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  /* ---------- openings ---------- */
  /* an opening's columns [[x, bottom, top], …] from left to right, about x = 0 */
  const HOLE = {
    box: (w, y0, y1) => [
      [-w / 2, y0, y1],
      [w / 2, y0, y1],
    ],
    round(w, y0, y1, r, n = 1) {
      const l = times(n + 1, i => {
        const a = ((i / n) * Math.PI) / 2,
          d = r * (1 - Math.sin(a));
        return [-w / 2 + r * (1 - Math.cos(a)), y0 + d, y1 - d];
      });
      return [...l, ...l.map(([x, a, b]) => [-x, a, b]).reverse()];
    },
    oval: (a, b, y, n = 10) =>
      times(n + 1, i => {
        const t = (i / n) * Math.PI;
        return [-a * Math.cos(t), y - b * Math.sin(t), y + b * Math.sin(t)];
      }),
    /* an arch of lobes (its cusps look inward) over straight sides: springing at ys, h high, its top drawn to a point */
    foil(w, y0, ys, h, lobes = 5, n = 2) {
      const N = lobes * n,
        out = [[-w / 2, y0, ys]];
      let was = -w / 2;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          f = i % n ? 1 : 0.86,
          mid = Math.max(0, 1 - Math.abs(t - 0.5) * 7),
          x = (-w / 2) * Math.cos(t * Math.PI) * f;
        was = Math.min(w / 2, Math.max(was, x));
        out.push([was, y0, ys + h * (Math.sin(t * Math.PI) * f + 0.14 * mid)]);
      }
      out.push([w / 2, y0, ys]);
      return out;
    },
  };
  const at = (x, cols) => cols.map(([u, a, b]) => [x + u, a, b]);
  /* a wall from xa to xb, y0 to y1, written round its openings (in a `side` frame; the ink is the caller's) */
  function wall(K, xa, xb, y0, y1, holes) {
    let x = xa;
    for (const c of [...holes].sort((a, b) => a[0][0] - b[0][0])) {
      K.rect(x, y0, c[0][0], y1);
      for (let i = 0; i < c.length - 1; i++) {
        const [p, q] = [c[i], c[i + 1]];
        K.quad([p[0], y0, 0], [q[0], y0, 0], [q[0], q[1], 0], [p[0], p[1], 0]);
        K.quad([p[0], p[2], 0], [q[0], q[2], 0], [q[0], y1, 0], [p[0], y1, 0]);
      }
      x = c[c.length - 1][0];
    }
    K.rect(x, y0, xb, y1);
  }
  /* an opening's frame, fw wide, and its reveal, `deep` into the wall */
  function trim(K, cols, ink, fw = 0.05, deep = 0.1, off = 0.014) {
    const P = [];
    for (const p of [...cols.map(c => [c[0], c[1]]), ...cols.map(c => [c[0], c[2]]).reverse()]) {
      const l = P[P.length - 1];
      if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-4) P.push(p);
    }
    if (Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-4) P.pop();
    const n = P.length,
      N = P.map((p, i) => {
        const q = P[(i + 1) % n],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      }),
      Q = P.map((p, i) => {
        const [a, b] = [N[(i + n - 1) % n], N[i]],
          d = Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
        return [p[0] + (fw * (a[0] + b[0])) / d, p[1] + (fw * (a[1] + b[1])) / d];
      });
    if (fw) {
      K.ink(ink);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        K.quadO([...Q[i], off], [...Q[j], off], [...P[j], off], [...P[i], off], [0, 0, 1]);
      }
    }
    if (!deep) return;
    K.ink(ink + '*0.7');
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      K.quadO([...P[i], off], [...P[j], off], [...P[j], -deep], [...P[i], -deep], [-N[i][0], -N[i][1], 0]);
    }
  }
  /* the room behind them (in a `side` frame): its back wall `d` in from the wall, its floor, ceiling and ends */
  function room(K, x0, x1, y0, y1, d, c) {
    lit(K, c.back).quadO([x0, y0, -d], [x1, y0, -d], [x1, y1, -d], [x0, y1, -d], [0, 0, 1]);
    lit(K, c.floor).quadO([x0, y0, -d], [x1, y0, -d], [x1, y0, -0.08], [x0, y0, -0.08], [0, 1, 0]);
    lit(K, c.top ?? 0xfff0d0).quadO([x0, y1, -d], [x1, y1, -d], [x1, y1, -0.08], [x0, y1, -0.08], [0, -1, 0]);
    lit(K, c.end ?? c.back);
    K.quadO([x0, y0, -d], [x0, y1, -d], [x0, y1, -0.08], [x0, y0, -0.08], [1, 0, 0]);
    K.quadO([x1, y0, -d], [x1, y1, -d], [x1, y1, -0.08], [x1, y0, -0.08], [-1, 0, 0]);
  }

  /* ---------- the body ---------- */
  /* a body from −X to X with the band `win` of its sides left out; ink(zone, end) as in PARTS.hood */
  function shell(K, ring, X, win, ink) {
    K.loft(
      [
        { x: -X, ring },
        { x: X, ring },
      ],
      {
        crease: 30,
        cell(i, j) {
          const z = ring.zone(j);
          if (z === win) return false;
          return (ink(z, false), true);
        },
      }
    );
    for (const s of [-1, 1])
      K.capSym(
        ring.map(([y, z]) => [s * X, y, z]),
        [s, 0, 0],
        [0, 1],
        { cell: k => (ink(k < ring.sides ? ring.zone(k) : 'roof', true), true) }
      );
  }
  /* a plug door on a side wall: the doorway, the leaf on a bone; `face` draws what is on the leaf about its middle */
  function door(K, s, x0, x1, y0, y1, list, face, leaf = 'body*0.94') {
    const b = K.bone('door', [0, 0, 0]);
    list.push({ b, dx: (x0 + x1 > 0 ? -1 : 1) * (x1 - x0 + 0.04), dz: s * 0.07 });
    K.glass(GLASS.doorway, y0).rect(x0, y0, x1, y1, 0.008);
    K.rig(b, () => {
      K.ink(leaf).rect(x0, y0, x1, y1, 0.03);
      face((x0 + x1) / 2);
    });
    K.ink('frame').slab(x0 - 0.05, x1 + 0.05, y0 - 0.5, y0 - 0.44, -0.3, 0.04);
  }
  const slide = doors => (b, st) => {
    for (const d of doors) {
      b[d.b].z = d.dz * Math.min(1, st.doors * 4);
      b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
    }
  };
  /* two red lamps at an end (in an `end` frame) */
  const tails = (K, s, z, y, off) => {
    for (const d of [-1, 1]) K.lamp(d * z, y, 0.07, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1, off);
  };
  /* the way through in its rubber (in an `end` frame); `back`: how far behind the plane it begins */
  function gangway(K, y0, y1, back = 0) {
    const o = { skip: '-z' };
    K.ink(0x121416, KIND.dark).rect(-0.46, y0, 0.46, y1, 0.01);
    K.ink(0x1c1c1d, KIND.dark);
    K.slab(-0.68, -0.46, y0 - 0.1, y1, -back, 0.3, o).slab(0.46, 0.68, y0 - 0.1, y1, -back, 0.3, o);
    K.slab(-0.68, 0.68, y1, y1 + 0.18, -back, 0.3, o);
  }
  const under = (K, f, list) => {
    K.ink('frame');
    K.sym(() => list.forEach(([a, b, y]) => K.slab(a, b, y, f, 0.6, 1.34, { skip: '+y' })));
  };
  const ends = (X, bogie, more) => ({
    couplers: [-X - EUR.BUF, X + EUR.BUF],
    bogies: [-bogie, bogie],
    ...more,
  });

  /* ---------- who and what is inside ---------- */
  /* somebody seated: y the seat, looking `ry` (0: toward +z); o.ink: how he is written (lit) */
  function guest(K, r, x, y, z, ry, o = {}) {
    const ink = o.ink || (c => lit(K, c));
    K.at(K.frame(x, y, z, ry), () => {
      ink(o.coat ?? pick(r, COAT));
      K.slab(-0.2, 0.2, 0, 0.56, -0.12, 0.12, { t: [0.05, 0.03], skip: '-y' });
      ink(pick(r, SKIN)).slab(-0.09, 0.09, 0.55, 0.82, -0.1, 0.1, { skip: '-y+y' });
      ink(o.hat ?? pick(r, HAIR)).slab(-0.105, 0.105, 0.74, 0.89, -0.115, 0.06, { skip: '-y' });
    });
  }
  /* a shape turned about an upright axis at (x, y, z): pts [[r, h], …] */
  const turn = (K, x, y, z, pts, n) =>
    K.at(K.frame(x, y, z, 0, Math.PI / 2), () =>
      K.lathe(
        pts.map(([r, h]) => [h, r]),
        n
      )
    );
  /* a table's lamp: a foot and a glowing shade; `on`: it lights what is about it (every other one: that is enough) */
  function tableLamp(K, x, y, z, on) {
    lit(K, 0xffd070).cyl([x, y, z], [x, y + 0.2, z], 0.02, 0.015, 3, false);
    lit(K, 0xffc484, on ? 0.42 : 0.115).cyl([x, y + 0.17, z], [x, y + 0.36, z], 0.13, 0.07, 5, true);
  }

  /* ---------- flat ornament (in a `side` frame) ---------- */
  const flat = (K, off, ...p) => K.quadO(...p.map(([x, y]) => [x, y, off]), [0, 0, 1]);
  /* a leaf from (x, y), l long the way a looks, w wide */
  function leaf(K, x, y, a, l, w, off = 0.013) {
    const [c, s] = [Math.cos(a), Math.sin(a)],
      p = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    flat(K, off, p(0, 0), p(l * 0.45, -w / 2), p(l, 0), p(l * 0.45, w / 2));
  }
  function rosette(K, x, y, r0, r, n, w, off, a0 = 0) {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU;
      leaf(K, x + r0 * Math.cos(a), y + r0 * Math.sin(a), a, r - r0, w, off);
    }
  }
  /* a line w wide through points */
  function ribbon(K, pts, w, off = 0.013) {
    const N = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q, m, n] = [pts[i], pts[i + 1], N[i], N[i + 1]];
      flat(
        K,
        off,
        [p[0] - m[0], p[1] - m[1]],
        [q[0] - n[0], q[1] - n[1]],
        [q[0] + n[0], q[1] + n[1]],
        [p[0] + m[0], p[1] + m[1]]
      );
    }
  }
  /* rays fanned out between the angles a0 and a1, each half as wide as the pitch between them, every other one shorter */
  function rays(K, x, y, r0, r1, n, a0, a1, off = 0.013) {
    const d = (a1 - a0) / n,
      p = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * d,
        r = i % 2 ? r0 + (r1 - r0) * 0.72 : r1;
      flat(K, off, p(r0, a - d * 0.27), p(r, a - d * 0.27), p(r, a + d * 0.27), p(r0, a + d * 0.27));
    }
  }

  /* ---------- Russia: the samovar's dining car ---------- */
  STOCK.def('award-samovar', {
    theme: 'special',
    kind: 'special',
    title: 'Samovar dining car',
    t: 54,
    gauge: G,
    liveries: {
      red: { body: 0x9c1b1c, belt: 0x141213, roof: 0x2a2526, frame: 0x222122, trim: 0xe0a83a },
      black: { body: 0x1a1718, belt: 0x4a0c10, roof: 0x3a1a1a, frame: 0x222122, trim: 0xe0a83a },
    },
    build(K) {
      const X = 11.8,
        hw = 1.5,
        r = seeded(1717),
        RED = 0xd8281c,
        F = 1.5, // the rooms' floor
        ring = K.section({
          hw,
          y0: 0.98,
          y1: 3.72,
          y2: 4.32,
          ys: [1.24, 1.38, 2.04, 2.11, 3.36, 3.42, 3.64],
          n: 6,
          pow: 2.3,
        }),
        doors = [];
      shell(K, ring, X, 4, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.21, RIB.z, 0.5);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ink('body*0.9');
        else if (z === 3 || z === 5) K.ink('trim');
        else K.ink(z === 2 || z === 6 ? 'belt' : 'body');
      });
      const halls = times(6, k => at(-1.95 + 2.2 * k, HOLE.box(1.6, 2.24, 3.26))),
        wide = at(-5.55, HOLE.box(3.0, 2.2, 3.28));
      /* lace: a scalloped valance, a drape gathered at each side */
      const lace = (x, w, y0, y1) => {
        const z = -0.06,
          W = w / 2;
        K.glass(GLASS.frosted, y0).rect(x - W, y1 - 0.12, x + W, y1, z);
        for (let i = 0; i < 5; i++) {
          const a = x - W + (i * w) / 5,
            b = a + w / 5;
          flat(K, z, [a, y1 - 0.12], [a + (b - a) * 0.25, y1 - 0.21], [a + (b - a) * 0.75, y1 - 0.21], [b, y1 - 0.12]);
        }
        for (const d of [-1, 1]) {
          const p = (u, y) => [x + d * (W - u), y];
          flat(K, z, p(0, y1 - 0.12), p(0.3, y1 - 0.12), p(0.08, y0 + 0.36), p(0, y0 + 0.36));
          flat(K, z, p(0, y0 + 0.36), p(0.08, y0 + 0.36), p(0.17, y0), p(0, y0));
        }
      };
      const samovar = (x, y, z) => {
        lit(K, 0xffc848);
        turn(
          K,
          x,
          y,
          z,
          [
            [0.18, 0],
            [0.08, 0.1],
            [0.2, 0.24],
            [0.27, 0.56],
            [0.24, 0.7],
            [0.12, 0.76],
            [0.13, 0.84],
          ],
          8
        );
        for (const d of [-1, 1])
          K.slab(x + d * 0.32 - 0.05, x + d * 0.32 + 0.05, y + 0.48, y + 0.56, z - 0.03, z + 0.03, { skip: '-y-z' });
        K.cyl([x, y + 0.3, z + 0.2], [x, y + 0.26, z + 0.38], 0.03, 0.022, 5, true);
        // the teapot on it
        lit(K, 0xffffff);
        turn(
          K,
          x,
          y + 0.84,
          z,
          [
            [0.06, 0],
            [0.12, 0.07],
            [0.07, 0.16],
            [0, 0.2],
          ],
          7
        );
      };
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          K.ink('body');
          wall(K, -X, X, 2.11, 3.36, [...halls, wide]);
          for (const c of [...halls, wide]) trim(K, c, 'trim', 0.055, 0.08);
          K.pane(-8.95, 2.62, -8.35, 3.2, { mode: GLASS.frosted, frame: 'trim', r: 0.08 });
          // the saloon: tables under white cloths, a lamp and guests at each; lace in the windows
          room(K, -3.0, 10.1, F, 3.36, 1.44, { back: 0xc88a50, floor: 0x8a4a30 });
          halls.forEach((c, k) => {
            const x = -1.95 + 2.2 * k;
            lit(K, 0xffffff).slab(x - 0.34, x + 0.34, F + 0.4, F + 0.84, -1.05, -0.3, { skip: '-y' });
            tableLamp(K, x, F + 0.84, -0.62, k % 2);
            lit(K, 0xb83020);
            for (const d of [-1, 1])
              K.slab(x + d * 0.8 - 0.04, x + d * 0.8 + 0.04, F, F + 1.08, -1.2, -0.25, { skip: '-y-z' });
            if ((k + (s > 0 ? 0 : 1)) % 2) guest(K, r, x - 0.6, F + 0.48, -0.6, Math.PI / 2);
            if ((k + (s > 0 ? 1 : 0)) % 2) guest(K, r, x + 0.6, F + 0.48, -0.6, -Math.PI / 2);
            lace(x, 1.6, 2.24, 3.26);
          });
          // the counter behind the wide pane: tiles, cups, she who pours, and the samovar
          room(K, -7.25, -3.85, F, 3.36, 1.44, { back: 0xe8dcc0, floor: 0x8a4a30 });
          lit(K, 0x3a7ac8);
          for (let i = 0; i < 7; i++) rosette(K, -6.9 + i * 0.44, 3.05, 0, 0.15, 4, 0.1, -1.43, Math.PI / 4);
          lit(K, 0xa8683a).slab(-7.0, -4.1, F, F + 0.8, -0.95, -0.35, { skip: '-y' });
          lit(K, 0xffe0a0).slab(-7.1, -4.0, F + 0.8, F + 0.86, -1.0, -0.28);
          guest(K, r, -6.55, F + 0.5, -1.18, 0, { coat: 0xffffff, hat: 0xe03a28 });
          samovar(-5.55, F + 0.86, -0.62);
          for (const [x, c] of [
            [-4.72, 0xffffff],
            [-4.5, 0xf04a38],
          ])
            lit(K, c).cyl([x, F + 0.86, -0.55], [x, F + 0.96, -0.55], 0.05, 0.075, 5, true);
          // (a pile of ring-shaped rolls)
          lit(K, 0xf0a850).cyl([-6.2, F + 0.86, -0.5], [-6.2, F + 1.0, -0.5], 0.15, 0.11, 7, true);
          // the friezes: a stem of gold that winds, flowers and berries in its bends by turns
          const L = 1.72,
            y0 = 1.71;
          for (let k = 0; k < 12; k++) {
            const x = -10.32 + k * L,
              y = u => y0 + 0.17 * Math.sin(u * TAU);
            K.ink('trim');
            ribbon(
              K,
              times(7, i => [x + (i / 6) * L, y(i / 6)]),
              0.035
            );
            for (const [u, a, l] of [
              [0.1, -0.5, 0.26],
              [0.42, 1.0, 0.24],
              [0.62, -1.3, 0.22],
              [0.93, 0.6, 0.26],
            ])
              leaf(K, x + u * L, y(u), a, l, 0.1);
            // (the flower hangs under the crest, the berries lie over the trough)
            const fx = x + L * 0.27,
              bx = x + L * 0.75;
            K.ink(RED);
            rosette(K, fx, y0 - 0.12, 0.05, 0.2, 5, 0.17, 0.014);
            K.ink(0xffd878).circ(fx, y0 - 0.12, 0.06, 0.016, 5);
            K.ink(RED);
            for (const [dx, dy] of [
              [-0.11, 0.08],
              [0.02, 0.18],
              [0.13, 0.05],
            ])
              K.circ(bx + dx, y0 + dy, 0.075, 0.014, 5);
          }
          for (let k = 0; k < 16; k++) {
            const x = -11.0 + k * 1.383;
            K.ink('trim');
            leaf(K, x + 0.3, 3.5, 0.35, 0.3, 0.09);
            leaf(K, x + 0.98, 3.5, Math.PI - 0.35, 0.3, 0.09);
            K.ink(RED).circ(x + 0.64, 3.53, 0.06, 0.013, 5);
          }
          for (const d of [-1, 1])
            door(K, s, d * 11.07 - 0.36, d * 11.07 + 0.36, 1.3, 3.32, doors, m => {
              K.pane(m - 0.2, 2.35, m + 0.2, 3.12, {
                mode: GLASS.vestibule,
                frame: 'trim',
                r: 0.1,
                off: 0.034,
              });
              K.ink('trim');
              rosette(K, m, 1.8, 0.04, 0.22, 6, 0.13, 0.036);
            });
        });
      // the steam over the samovars, the same puffs for both of them
      const steam = times(2, i => {
        const b = K.bone('steam', [-5.5, F + 1.7, 0]);
        K.rig(b, () => {
          lit(K, 0xffffff);
          for (const s of [-1, 1])
            turn(
              K,
              -5.55 + 0.1 * i,
              F + 1.62,
              s * (hw - 0.56),
              [
                [0, 0],
                [0.06, 0.06],
                [0, 0.2],
              ],
              4
            );
        });
        return b;
      });
      for (const s of [-1, 1]) {
        K.end(s, X, () => {
          gangway(K, 1.34, 3.3);
          tails(K, s, 1.1, 1.64);
        });
        EUR.end(K, s, X);
      }
      // the samovar's chimney, the ventilators
      const y = ring.roofY(0.5);
      K.ink(0x2e2a2a).cyl([-5.55, y - 0.05, 0.5], [-5.55, y + 0.55, 0.5], 0.09, 0.09, 6, false);
      K.ink('trim', KIND.metal).cyl([-5.55, y + 0.36, 0.5], [-5.55, y + 0.42, 0.5], 0.12, 0.12, 6, true);
      K.ink(0x2e2a2a).cyl([-5.55, y + 0.55, 0.5], [-5.55, y + 0.68, 0.5], 0.19, 0.03, 8, true);
      K.smoke(-5.55, y + 0.62, 0.5, 'stove', 0.3);
      K.ink('roof*1.3');
      for (const x of [-8.8, -2, 2.6, 7.2]) {
        K.cyl([x, 4.24, -0.3], [x, 4.42, -0.3], 0.11, 0.11, 6, false);
        K.cyl([x, 4.42, -0.3], [x, 4.48, -0.3], 0.22, 0.18, 6, true);
      }
      under(K, 0.98, [
        [-6.0, -1.6, 0.46],
        [1.0, 5.2, 0.5],
      ]);
      PARTS.bogieCoach(K, -8.6, G);
      PARTS.bogieCoach(K, 8.6, G);
      return ends(X, 8.6, {
        pose: slide(doors),
        live(bones) {
          steam.forEach((b, i) => {
            const u = (T * 0.32 + i / 2) % 1;
            bones[b].y = 0.34 * u;
            bones[b].x = 0.05 * Math.sin(u * 5 + i);
            bones[b].sx = bones[b].sy = 0.2 + Math.sin(u * Math.PI);
          });
        },
      });
    },
  });

  /* ---------- Japan: the panorama car ---------- */
  STOCK.def('award-panorama', {
    theme: 'special',
    kind: 'special',
    title: 'Panorama car',
    t: 44,
    gauge: G,
    liveries: {
      white: { body: 0xf1f2ee, wave: 0x24357e, foam: 0x7f9ad0, roof: 0xdfe3e4, frame: 0x2a2d38, trim: 0x24357e },
      indigo: { body: 0x222f6c, wave: 0xe9ecee, foam: 0x7f9ad0, roof: 0x1c2550, frame: 0x24262e, trim: 0xe9ecee },
    },
    build(K) {
      const X = 12.2,
        hw = 1.46,
        R = 0.78,
        XS = X - R,
        NK = 6,
        r = seeded(808),
        F = 1.24,
        Y = { f: 0.95, w0: 1.8, w1: 2.76, top: 3.74 },
        ring = K.section({ hw, y0: Y.f, y1: 2.82, y2: Y.top, ys: [1.1, Y.w0, Y.w1], n: 6, pow: 2 }),
        NS = ring.sides,
        doors = [];
      /* the body turns in over a quarter circle at each end, leaning back over the sill: one line of glass runs along
         its side and round the corner */
      const nose = (s, k) => {
          const th = ((k / NK) * Math.PI) / 2,
            zs = (hw - R * (1 - Math.cos(th))) / hw;
          return ring.map(([y, z]) => [s * (XS + (R - Math.max(0, y - Y.w0) * 0.24) * Math.sin(th)), y, z * zs]);
        },
        st = [];
      for (let k = NK; k >= 0; k--) st.push({ pts: nose(-1, k) });
      for (let k = 0; k <= NK; k++) st.push({ pts: nose(1, k) });
      const paint = (z, e) => {
        if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 'roof') K.ink('roof');
        else K.ink(z === 3 && !e ? 'trim' : 'body');
      };
      K.loft(st, {
        crease: 32,
        cell(i, j) {
          const z = ring.zone(j),
            e = z === 'roof' ? Math.min(j - NS, 11 - (j - NS)) : -1;
          if (z === 2 && i === NK) return false;
          if (z === 2 || (e >= 0 && e < 3)) K.glass(GLASS.bright, z === 2 ? Y.w0 : 2.5, 0x14222e);
          else paint(z);
          return true;
        },
      });
      for (const s of [-1, 1])
        K.capSym(nose(s, NK), [s, 0, 0], [0, 1], { cell: k => (paint(k < NS ? ring.zone(k) : 'roof', true), true) });
      // the skirt between the bogies, the sea along it
      K.ink('frame').slab(-6.7, 6.7, 0.55, Y.f + 0.002, -hw, hw, { skip: '+y' });
      const wins = times(9, k => at((k - 4) * 2.14, HOLE.round(2.0, Y.w0 + 0.06, Y.w1 - 0.02, 0.1))),
        n = 60,
        run = i => -XS + (i / n) * 2 * XS,
        // (steeper on one side: it rolls)
        crest = (x, a, p) => {
          const u = (x / 3.6) * TAU + p;
          return 1.36 + a * Math.sin(u + 0.45 * Math.sin(u));
        };
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          K.ink('trim');
          wall(K, -XS, XS, Y.w0, Y.w1, wins);
          for (const c of wins) trim(K, c, 'trim', 0, 0.07, 0.002);
          const sea = (a, p, y, off) =>
            times(n, i => {
              const [u, v] = [run(i), run(i + 1)];
              flat(K, off, [u, Y.f + 0.12], [v, Y.f + 0.12], [v, crest(v, a, p) + y], [u, crest(u, a, p) + y]);
            });
          K.ink('foam');
          sea(0.16, 2.2, 0.08, 0.006);
          K.ink('wave');
          sea(0.2, 0, -0.02, 0.012);
          K.ink('body');
          ribbon(
            K,
            times(n + 1, i => [run(i), crest(run(i), 0.2, 0) - 0.1]),
            0.03,
            0.016
          );
          // petals blown along, the sprigs of blossom they come from
          for (let i = 0; i < 26; i++) {
            const x = -10.2 + 20.4 * r();
            K.ink(pick(r, [0xf4a9c0, 0xf9c6d5, 0xee8fae]));
            leaf(K, x, 1.14 + 0.56 * r(), r() * TAU, 0.13, 0.085, 0.02);
          }
          for (const [x, y, q] of [
            [-9.0, 1.52, 0.17],
            [-8.66, 1.36, 0.13],
            [8.2, 1.5, 0.17],
            [8.54, 1.62, 0.12],
            [0.4, 1.5, 0.15],
          ]) {
            K.ink(0xf4a9c0);
            rosette(K, x, y, 0.02, q, 5, q * 0.75, 0.022, Math.PI / 2);
            K.ink(0xc23a64).circ(x, y, q * 0.2, 0.024, 5);
          }
          for (const d of [-1, 1])
            door(
              K,
              s,
              d * 10.75 - 0.4,
              d * 10.75 + 0.4,
              1.14,
              2.78,
              doors,
              m =>
                K.pane(m - 0.24, 1.84, m + 0.24, 2.66, {
                  mode: GLASS.vestibule,
                  r: 0.1,
                  frame: 'trim',
                  fw: 0.03,
                  off: 0.034,
                }),
              'body'
            );
        });
      // the saloon, open from side to side: what is under the sills, a ceiling, the walls at its ends
      const E = 10.1,
        z = hw - 0.06;
      lit(K, 0x8a9ac0).quadO([-E, F, z], [E, F, z], [E, F, -z], [-E, F, -z], [0, 1, 0]);
      lit(K, 0xfff4e0).quadO([-E, 2.78, z], [E, 2.78, z], [E, 2.78, -z], [-E, 2.78, -z], [0, -1, 0]);
      for (const s of [-1, 1]) {
        const inner = (x0, x1, y0, y1) =>
          K.quadO([x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z], [0, 0, -s]);
        lit(K, 0xe8dcc8);
        inner(-E, E, F, Y.w0 + 0.05);
        for (let k = 0; k < 10; k++) inner((k - 4.5) * 2.14 - 0.08, (k - 4.5) * 2.14 + 0.08, 1.8, 2.78);
        lit(K, 0xc8a070).quadO([s * E, F, -z], [s * E, F, z], [s * E, 2.78, z], [s * E, 2.78, -z], [-s, 0, 0]);
      }
      // armchairs in twos, turned a little to the windows
      for (let k = 0; k < 9; k++)
        for (const s of [-1, 1])
          for (const d of [-0.5, 0.5])
            K.at(K.frame((k - 4) * 2.14 + d, F, s * 0.78, (s > 0 ? 0 : Math.PI) + 0.55 * s), () => {
              lit(K, k % 2 ? 0x5a78d8 : 0xf0909a);
              K.slab(-0.27, 0.27, 0.3, 0.46, -0.22, 0.26, { skip: '-y' });
              K.slab(-0.27, 0.27, 0.4, 1.14, -0.36, -0.22, { t: [0.05, 0.02], skip: '-y' });
              if (r() < 0.42) guest(K, r, 0, 0.44, -0.06, 0);
            });
      for (const x of [-7.5, -3.2, 1.1, 5.4, 9.2]) lit(K, 0xffd8a0, 0.35).slab(x - 0.7, x + 0.7, 2.74, 2.77, -0.1, 0.1);
      // the bars between the roof's panes
      K.ink('roof');
      for (let k = 0; k <= 10; k++) {
        const x = (k - 5) * 2.14;
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const [a, b] = [ring[NS + i], ring[NS + i + 1]];
            K.cyl([x, a[0], -s * a[1]], [x, b[0], -s * b[1]], 0.035, 0.035, 4, false);
          }
      }
      K.ribs('roof*0.9', 0.09, RIB.x, 1);
      for (const x of [-6, 0, 6]) K.slab(x - 1.3, x + 1.3, 3.66, 3.84, -0.5, 0.5, { t: [0.12, 0.1], skip: '-y' });
      for (const s of [-1, 1]) {
        K.end(s, X, () => {
          gangway(K, 1.2, 2.82, 0.3);
          tails(K, s, 0.8, 1.42);
        });
        EUR.end(K, s, X, 'frame', 0.86, 1.16);
      }
      PARTS.bogieCoach(K, -8.9, G);
      PARTS.bogieCoach(K, 8.9, G);
      return ends(X, 8.9, { pose: slide(doors) });
    },
  });

  /* ---------- India: the state car ---------- */
  STOCK.def('award-maharaja', {
    theme: 'special',
    kind: 'special',
    title: 'State car',
    t: 56,
    gauge: G,
    liveries: {
      cream: { body: 0xefe0bc, belt: 0x8e1b2c, roof: 0xe2d2ac, frame: 0x2a2624, trim: 0xd9a03a, dome: 0xf2e6ca },
      crimson: { body: 0x9a2032, belt: 0xefe0bc, roof: 0x7a1826, frame: 0x2a2624, trim: 0xe0aa44, dome: 0xe0aa44 },
    },
    build(K) {
      const X = 11.9,
        C = 9.2, // the cabin's end; the balcony from there on
        hw = 1.42,
        F = 1.4,
        D = 1.26,
        P = 2.56, // from arch to arch
        r = seeded(1911),
        ring = K.section({
          hw,
          y0: 0.98,
          y1: 3.62,
          y2: 4.05,
          ys: [1.24, 1.36, 1.98, 2.06, 3.38, 3.44],
          n: 5,
          pow: 2.4,
        });
      shell(K, ring, C, 4, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.24, RIB.z, 0.35);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 3 || z === 5) K.ink('trim');
        else if (z === 2) K.ink('belt');
        else K.ink(end ? 'body*0.94' : 'body');
      });
      const wins = times(7, k => at((k - 3) * P, HOLE.foil(1.6, 2.14, 2.68, 0.5)));
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          K.ink('body');
          wall(K, -C, C, 2.06, 3.38, wins);
          for (const c of wins) trim(K, c, 'trim', 0.06, 0);
          room(K, -C + 0.1, C - 0.1, F, 3.38, 1.36, { back: 0xd86a50, floor: 0xa02838, top: 0xffe0a0 });
          for (let k = 0; k < 7; k++) {
            const x = (k - 3) * P;
            // a divan's back, a lantern on its chain, a drape held aside
            lit(K, k % 2 ? 0xffd060 : 0x3ab0a0).slab(x - 0.78, x + 0.78, F + 0.5, F + 1.16, -1.3, -1.06, {
              t: [0.06, 0.02],
              skip: '-y-z',
            });
            if ((k * 3 + (s > 0 ? 0 : 1)) % 4 < 2)
              guest(K, r, x + (k % 2 ? 0.3 : -0.3), F + 0.6, -0.86, 0, {
                hat: pick(r, [0xff8030, 0xf0c040, 0xe04060]),
              });
            lit(K, 0xffc484, k % 3 ? 0.115 : 0.42);
            turn(
              K,
              x,
              2.72,
              -0.5,
              [
                [0, 0],
                [0.11, 0.12],
                [0, 0.32],
              ],
              5
            );
            lit(K, 0xf03048);
            for (const d of [-1, 1]) {
              const p = (u, y) => [x + d * (0.82 - u), y];
              flat(K, -0.03, p(0, 3.3), p(0.5, 3.3), p(0.14, 2.5), p(0, 2.5));
              flat(K, -0.03, p(0, 2.5), p(0.14, 2.5), p(0.22, 2.1), p(0, 2.1));
            }
            // a lotus on the panel under it, a gold line round it
            K.ink('trim');
            rosette(K, x, 1.67, 0.07, 0.25, 6, 0.15, 0.013);
            K.ink('body').circ(x, 1.67, 0.065, 0.014, 6);
            K.ink('trim');
            for (const y of [1.44, 1.9]) K.rect(x - 0.92, y - 0.015, x + 0.92, y + 0.015, 0.013);
            for (const d of [-1, 1]) {
              K.rect(x + d * 0.92 - 0.015, 1.44, x + d * 0.92 + 0.015, 1.9, 0.013);
              leaf(K, x + d * 0.36, 1.67, d > 0 ? 0 : Math.PI, 0.42, 0.13);
            }
          }
          // between the arches a pilaster; carved brackets under the eave
          K.ink('trim');
          for (let k = 0; k < 8; k++) {
            const x = (k - 3.5) * P;
            K.slab(x - 0.09, x + 0.09, 2.08, 3.4, 0.004, 0.05, { skip: '-z-y+y' });
          }
          K.ink('body*0.9');
          for (let k = 0; k < 8; k++) {
            const [a, b] = [(k - 3.5) * P - 0.07, (k - 3.5) * P + 0.07];
            K.quad([a, 3.2, 0.052], [b, 3.2, 0.052], [b, 3.5, 0.24], [a, 3.5, 0.24]);
            K.tri([a, 3.2, 0.052], [a, 3.5, 0.24], [a, 3.5, 0]);
            K.tri([b, 3.2, 0.052], [b, 3.5, 0], [b, 3.5, 0.24]);
          }
        });
      // the eave all along, over it a row of carved leaves
      K.sym(() => {
        K.ink('body').prism(
          [
            [3.5, hw - 0.1],
            [3.44, hw + 0.27],
            [3.49, hw + 0.27],
            [3.66, hw - 0.1],
          ],
          -X + 0.02,
          X - 0.02
        );
        K.ink('trim').slab(-X + 0.02, X - 0.02, 3.43, 3.485, hw + 0.262, hw + 0.29);
        for (let k = 0; k < 24; k++) {
          const x = -C + 0.38 + k * 0.767,
            p = [
              [0, 3.6],
              [0.27, 3.8],
              [0, 4.12],
              [-0.27, 3.8],
            ].map(([u, y]) => [x + u, y, 1.36]);
          K.ink(k % 2 ? 'trim' : 'body');
          K.quad(...p).quad(p[0], p[3], p[2], p[1]);
        }
      });
      const railing = (a, b) => {
        const n = Math.max(2, Math.round((b - a) / 0.42));
        K.ink('trim').slab(a, b, D + 0.78, D + 0.84, -0.05, 0.05);
        K.ink('body');
        for (let i = 0; i < n; i++) {
          const x = a + ((i + 0.5) / n) * (b - a);
          K.cyl([x, D, 0], [x, D + 0.78, 0], 0.075, 0.03, 4, false);
        }
      };
      // the floor of the whole car; a balcony at each end: its pillars, arches and domes, its gates
      K.ink('frame').slab(-X, X, 1.0, D - 0.04, -1.36, 1.36);
      const gates = [];
      for (const e of [-1, 1]) {
        const x0 = C + 0.16,
          x1 = X - 0.14,
          xm = (x0 + x1) / 2,
          zp = 1.26,
          bx = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
        K.ink(0x9a3a34).slab(...bx(C, X), D - 0.04, D, -1.4, 1.4);
        // the way in from the balcony, a lantern before it
        K.end(e, C, () => {
          K.glass(GLASS.bright, D).rect(-0.42, D, 0.42, 3.0, 0.012);
          K.ink('trim').rect(-0.52, D, -0.42, 3.1, 0.014).rect(0.42, D, 0.52, 3.1, 0.014);
          K.rect(-0.42, 3.0, 0.42, 3.1, 0.014);
        });
        lit(K, 0xffc484, 0.5);
        turn(
          K,
          e * xm,
          2.86,
          0,
          [
            [0, 0],
            [0.13, 0.13],
            [0, 0.34],
          ],
          5
        );
        for (const px of [x0, x1])
          for (const pz of [-zp, zp]) {
            K.ink('body').cyl([e * px, D, pz], [e * px, 2.75, pz], 0.075, 0.06, 5, false);
            if (px === x1)
              K.ink('trim').slab(e * px - 0.1, e * px + 0.1, D, D + 0.14, pz - 0.1, pz + 0.1, { skip: '-y' });
          }
        /* an arch w wide between two pillars, seen from both its sides: put(d, fn) sets the frame of side d */
        const arch = (w, put) => {
          const c = HOLE.foil(w - 0.14, 2.76, 2.78, 0.46, 3);
          for (const d of [1, -1])
            put(d, () => {
              K.ink('body');
              for (let i = 0; i < c.length - 1; i++) {
                const [p, q] = [c[i], c[i + 1]];
                K.quad([p[0], p[2], 0.05], [q[0], q[2], 0.05], [q[0], 3.48, 0.05], [p[0], 3.48, 0.05]);
              }
              if (d < 0) return;
              K.ink('trim');
              for (let i = 0; i < c.length - 1; i++) {
                const [p, q] = [c[i], c[i + 1]];
                K.quadO([p[0], p[2], 0.05], [q[0], q[2], 0.05], [q[0], q[2], -0.05], [p[0], p[2], -0.05], [0, -1, 0]);
              }
            });
        };
        for (const s of [-1, 1]) arch(x1 - x0, (d, fn) => K.at(K.frame(e * xm, 0, s * zp, d > 0 ? 0 : Math.PI), fn));
        arch(2 * zp, (d, fn) => K.at(K.frame(e * x1, 0, 0, (d * Math.PI) / 2), fn));
        // the roof over it: a slab with an eave of its own, a dome on its drum, four little ones at the corners
        K.ink('body').slab(...bx(C + 0.02, X - 0.02), 3.48, 3.66, -1.36, 1.36);
        K.ink('trim').slab(...bx(X - 0.04, X + 0.1), 3.45, 3.52, -1.68, 1.68);
        turn(
          K,
          e * xm,
          3.64,
          0,
          [
            [0.98, 0],
            [0.98, 0.14],
            [0.8, 0.14],
          ],
          11
        );
        K.ink('dome');
        turn(
          K,
          e * xm,
          3.78,
          0,
          [
            [0.84, 0],
            [0.93, 0.22],
            [0.9, 0.46],
            [0.7, 0.72],
            [0.38, 0.92],
            [0.13, 1.04],
          ],
          11
        );
        K.ink('trim', KIND.metal);
        turn(
          K,
          e * xm,
          4.8,
          0,
          [
            [0.14, 0],
            [0.04, 0.07],
            [0.1, 0.17],
            [0.03, 0.28],
            [0, 0.52],
          ],
          5
        );
        K.ink('dome');
        for (const dx of [e * 0.98])
          for (const z of [-1.12, 1.12])
            turn(
              K,
              e * xm + dx,
              3.66,
              z,
              [
                [0.17, 0],
                [0.21, 0.12],
                [0.12, 0.28],
                [0, 0.44],
              ],
              5
            );
        // the railing: balusters between two rails, a gate in it at each side
        for (const s of [-1, 1])
          K.side(s, 1.32, () => {
            const g = K.bone('gate', [e * (x0 + 0.1), 0, 0]);
            gates.push([g, e * s]);
            K.rig(g, () => railing(...bx(x0 + 0.1, x0 + 0.95)));
            railing(...bx(x0 + 1.0, x1 - 0.06));
          });
        K.end(e, X - 0.06, () => {
          railing(-1.2, -0.44);
          railing(0.44, 1.2);
          K.ink('belt');
          for (const d of [-1, 1]) K.slab(d * 1.1 - 0.14, d * 1.1 + 0.14, 1.36, 1.7, 0, 0.07, { skip: '-z' });
          tails(K, e, 1.1, 1.53, 0.075);
          K.ink('frame').slab(-0.42, 0.42, D - 0.06, D, 0, 0.42);
        });
        EUR.end(K, e, X);
      }
      under(K, 0.98, [
        [-5.6, -1.4, 0.5],
        [1.0, 5.2, 0.5],
      ]);
      PARTS.bogieCoach(K, -8.7, G);
      PARTS.bogieCoach(K, 8.7, G);
      return ends(X, 8.7, {
        /* the balconies' gates swing in */
        pose(b, st) {
          for (const [g, d] of gates) b[g].ry = d * 1.45 * st.doors;
        },
      });
    },
  });

  /* ---------- France: the art-deco saloon ---------- */
  STOCK.def('award-saloon', {
    theme: 'special',
    kind: 'special',
    title: 'Art-deco saloon',
    t: 52,
    gauge: G,
    liveries: {
      midnight: { body: 0x16224c, belt: 0xefe3c4, roof: 0x1b2444, frame: 0x222329, trim: 0xd8a84a },
      emerald: { body: 0x0f4a3e, belt: 0xefe3c4, roof: 0x16352f, frame: 0x222329, trim: 0xd8a84a },
    },
    build(K) {
      const X = 12.2,
        hw = 1.48,
        F = 1.42,
        P = 2.62, // from window to window
        r = seeded(1925),
        ring = K.section({ hw, y0: 0.98, y1: 3.56, y2: 4.2, ys: [1.24, 2.06, 2.12, 3.36, 3.42], n: 6, pow: 2 }),
        doors = [];
      shell(K, ring, X, 3, (z, end) => {
        if (z === 'roof') K.ink('roof');
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 2 || z === 4) K.ink('trim');
        else K.ink(end ? 'body*0.9' : z === 3 ? 'belt' : 'body');
      });
      const wx = k => (k - 3) * P,
        wins = times(7, k => at(wx(k), HOLE.round(1.85, 2.24, 3.24, 0.36, 3)));
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          K.ink('belt');
          wall(K, -X, X, 2.12, 3.36, wins);
          for (const c of wins) trim(K, c, 'trim', 0.05, 0.09);
          room(K, -9.5, 9.5, F, 3.38, 1.42, { back: 0xe0a070, floor: 0x3a4a8a, top: 0xfff0d0 });
          for (let k = 0; k < 7; k++) {
            const x = wx(k);
            // a table with its lamp between two armchairs, a fan of gold on the wall behind (what the sill hides is
            // left out)
            lit(K, 0xfff0d8).cyl([x, F + 0.72, -0.6], [x, F + 0.86, -0.6], 0.3, 0.34, 6, false);
            K.at(K.frame(x, F + 0.86, -0.6, 0, 0, -Math.PI / 2), () => K.circ(0, 0, 0.34, 0, 6));
            tableLamp(K, x, F + 0.86, -0.6, k % 2);
            for (const d of [-1, 1])
              K.at(K.frame(x + d * 0.62, F + 0.08, -0.66, (-d * Math.PI) / 2), () => {
                lit(K, k % 2 ? 0x3aa088 : 0x4a68c8);
                K.slab(-0.38, 0.38, 0.5, 1.12, -0.38, -0.22, { t: [0.12, 0.02], skip: '-y' });
                if ((k * 2 + (d > 0 ? 1 : 0) + (s > 0 ? 0 : 1)) % 3) guest(K, r, 0, 0.5, -0.06, 0);
              });
            lit(K, 0x3a4a98).rect(x - 0.62, F + 0.6, x + 0.62, 3.38, -1.415);
            lit(K, 0xffd070);
            rays(K, x, F + 0.8, 0.3, 1.02, 7, Math.PI * 0.14, Math.PI * 0.86, -1.41);
            // a sunburst under every window
            K.ink('trim');
            rays(K, x, 1.3, 0.2, 0.7, 9, 0, Math.PI);
            K.poly(
              times(7, i => [x + 0.13 * Math.cos((i / 6) * Math.PI), 1.3 + 0.13 * Math.sin((i / 6) * Math.PI)]),
              0.013
            );
          }
          // between them: gold lines in steps below, three upright ones above, the middle one the longest
          K.ink('trim');
          for (let k = 0; k < 6; k++) {
            const x = (k - 2.5) * P;
            for (let i = 0; i < 3; i++)
              K.rect(x - 0.52 + i * 0.15, 1.3 + i * 0.16, x + 0.52 - i * 0.15, 1.34 + i * 0.16, 0.013);
            for (const [d, l] of [
              [-0.13, 0.22],
              [0, 0.1],
              [0.13, 0.22],
            ])
              K.rect(x + d - 0.018, 2.2 + l, x + d + 0.018, 3.28 - l, 0.013);
          }
          for (const d of [-1, 1]) {
            // lines stepping down toward the doors; the oval window beside them
            K.ink('trim');
            for (let i = 0; i < 4; i++) {
              const [a, b] = [9.0 + i * 0.16, 10.86];
              K.rect(d > 0 ? a : -b, 1.34 + i * 0.16, d > 0 ? b : -a, 1.38 + i * 0.16, 0.013);
            }
            const o = at(d * 10.05, HOLE.oval(0.34, 0.5, 2.74)),
              low = o.map(c => [c[0], c[1]]),
              up = o.map(c => [c[0], c[2]]).reverse();
            K.glass(GLASS.bright, 2.24).poly([...low, ...up.slice(1, -1)], 0.01);
            trim(K, o, 'trim', 0.06, 0);
            door(
              K,
              s,
              d * 11.35 - 0.42,
              d * 11.35 + 0.42,
              1.3,
              3.3,
              doors,
              m => {
                K.pane(m - 0.22, 2.2, m + 0.22, 3.12, {
                  mode: GLASS.vestibule,
                  r: 0.2,
                  frame: 'trim',
                  off: 0.034,
                });
                K.ink('trim');
                rays(K, m, 1.42, 0.06, 0.52, 5, 0.12, Math.PI - 0.12, 0.036);
              },
              'body'
            );
          }
        });
      for (const s of [-1, 1]) {
        K.end(s, X, () => {
          gangway(K, 1.34, 3.3);
          tails(K, s, 1.1, 1.64);
        });
        EUR.end(K, s, X);
      }
      // a roof in steps, a gold line on each
      K.ink('roof*1.15').slab(-10.6, 10.6, 4.02, 4.24, -0.8, 0.8, { t: [0.3, 0.05], skip: '-y' });
      K.slab(-9.2, 9.2, 4.2, 4.36, -0.5, 0.5, { t: [0.3, 0.05], skip: '-y' });
      K.ink('trim');
      K.sym(() => K.slab(-10.3, 10.3, 4.23, 4.255, 0.72, 0.76).slab(-8.9, 8.9, 4.35, 4.375, 0.42, 0.46));
      under(K, 0.98, [
        [-6.2, -1.4, 0.46],
        [1.0, 6.2, 0.46],
      ]);
      PARTS.bogieCoach(K, -9.0, G);
      PARTS.bogieCoach(K, 9.0, G);
      return ends(X, 9.0, { pose: slide(doors) });
    },
  });

  /* ---------- the United States: the dome car ---------- */
  STOCK.def('award-dome', {
    theme: 'special',
    kind: 'special',
    title: 'Dome car',
    t: 62,
    gauge: G,
    liveries: {
      red: { body: 0xc3c8cb, belt: 0xb3271f, roof: 0xaab0b4, frame: 0x35383b, trim: 0xf0ece0, shield: 0x23407e },
      blue: { body: 0xc3c8cb, belt: 0x1f4a86, roof: 0xaab0b4, frame: 0x35383b, trim: 0xf0ece0, shield: 0xb3271f },
    },
    build(K) {
      const X = 12.4,
        hw = 1.52,
        r = seeded(66),
        top = 4.04,
        ring = K.section({ hw, y0: 1.1, y1: 3.5, y2: top, ys: [1.3, 2.02, 2.1, 3.08, 3.16], n: 6, pow: 2.3 }),
        doors = [],
        flute = (c = 'body') => K.ribs(c, 0.085, RIB.y, 0.8);
      shell(K, ring, X, -1, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.62, RIB.x, 0.3);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ink('body*0.93');
        else if (z === 3) K.ink('belt');
        else if (z === 2 || z === 4) K.ink('trim');
        else flute();
      });
      /* a road sign's shield, with no road's number on it */
      const HALF = [
        [0, -1.0],
        [0.42, -0.78],
        [0.78, -0.4],
        [0.88, 0.05],
        [0.72, 0.52],
        [0.86, 0.84],
        [0.44, 0.94],
        [0, 0.8],
      ];
      const shield = (x, y, k) => {
        const fan = (q, off) => {
          const p = [
            ...HALF,
            ...HALF.slice(1, -1)
              .reverse()
              .map(([u, v]) => [-u, v]),
          ].map(([u, v]) => [x + u * k * q, y + v * k * q, off]);
          p.forEach((a, i) => K.tri([x, y, off], a, p[(i + 1) % p.length]));
        };
        K.ink(0x1c1d1f);
        fan(1.1, 0.013);
        K.ink('trim');
        fan(1.02, 0.02);
        K.ink('shield');
        fan(0.88, 0.027);
        K.ink('trim').rect(x - 0.68 * k, y + 0.3 * k, x + 0.68 * k, y + 0.4 * k, 0.034);
        rosette(K, x, y - 0.24 * k, 0, 0.42 * k, 5, 0.3 * k, 0.034, Math.PI / 2);
      };
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          for (const x of [-9.3, -7.6, -5.9, -4.2, -2.5, 2.5, 4.2, 5.9, 7.6, 9.3])
            K.pane(x - 0.62, 2.22, x + 0.62, 2.98, { mode: GLASS.bright, r: 0.12, frame: 'body', fw: 0.045 });
          shield(0, 2.58, 0.62);
          K.ink('trim');
          for (const d of [-1, 1])
            for (const y of [2.5, 2.62]) K.rect(d * 1.17 - 0.45, y, d * 1.17 + 0.45, y + 0.06, 0.012);
          for (const d of [-1, 1])
            door(
              K,
              s,
              d * 11.2 - 0.42,
              d * 11.2 + 0.42,
              1.36,
              3.34,
              doors,
              m => {
                flute('body*0.96').rect(m - 0.42, 1.36, m + 0.42, 2.02, 0.032);
                K.ink('belt').rect(m - 0.42, 2.1, m + 0.42, 3.08, 0.032);
                K.pane(m - 0.22, 2.24, m + 0.22, 3.0, {
                  mode: GLASS.vestibule,
                  r: 0.08,
                  frame: 'body',
                  fw: 0.03,
                  off: 0.036,
                });
              },
              'body*0.96'
            );
        });
      /* the dome: a skin of panes on ribs, bent down at its ends; its upper panes mirror the sky, through those at its
         sides one sees who sits there */
      const A = -5.4,
        B = 5.4,
        N = 8,
        y0 = 3.86,
        NOSE = [
          // how far beyond the last seat, how high, how wide
          [1.3, 0, 0.8],
          [0.98, 0.5, 0.87],
          [0.5, 0.84, 0.95],
        ],
        M = NOSE.length,
        rib = (x, k, w = 1) =>
          times(9, j => {
            const a = Math.PI * (1 - j / 8),
              c = Math.cos(a);
            return [
              x,
              y0 + 1.52 * k * Math.pow(Math.max(0, Math.sin(a)), 0.74),
              -1.25 * w * Math.sign(c) * Math.pow(Math.abs(c), 0.7),
            ];
          }),
        g = [
          ...NOSE.map(([d, k, w]) => rib(A - d, k, w)),
          ...times(N + 1, i => rib(A + ((B - A) * i) / N, 1)),
          ...NOSE.map(([d, k, w]) => rib(B + d, k, w)).reverse(),
        ];
      K.surf(g, {
        out: [0, 1, 0],
        crease: 45,
        cell(i, j) {
          if (i >= M && i < M + N && Math.min(j, 7 - j) < 2) return false;
          K.glass(GLASS.dark, 4, 0x1a2c36);
          return true;
        },
      });
      K.ink('body', KIND.metal);
      for (let i = M; i <= M + N; i++) for (let j = 0; j < 8; j++) K.cyl(g[i][j], g[i][j + 1], 0.03, 0.03, 4, false);
      for (const j of [2, 6]) K.cyl(g[M][j], g[M + N][j], 0.028, 0.028, 4, false);
      for (let i = 0; i < M; i++)
        for (const j of [2, 4, 6]) for (const k of [i, M + N + i]) K.cyl(g[k][j], g[k + 1][j], 0.03, 0.03, 4, false);
      K.ink('body').slab(A - 1.36, B + 1.36, 3.8, 3.98, -1.3, 1.3, { t: [0.04, 0.03], skip: '-y' });
      // (its floor: no snow falls in there)
      lit(K, 0xb0a48c).quadO([A, 3.985, -1.2], [B, 3.985, -1.2], [B, 3.985, 1.2], [A, 3.985, 1.2], [0, 1, 0]);
      // seats two and two, looking ahead, and who sits there; small lamps down the aisle
      for (let k = 0; k < 9; k++)
        for (const s of [-1, 1]) {
          const x = A + 0.7 + k * 1.16;
          lit(K, 0x6aa0f0).slab(x - 0.12, x + 0.02, 3.98, 4.72, s * 0.62 - 0.4, s * 0.62 + 0.4, {
            t: [0.04, 0.05],
            skip: '-y',
          });
          for (const d of [-0.2, 0.2]) if (r() < 0.5) guest(K, r, x + 0.2, 4.02, s * 0.62 + d, Math.PI / 2);
        }
      for (let k = 0; k < 4; k++)
        lit(K, 0xffd090, k % 2 ? 0.115 : 0.3).box(A + 1.9 + k * 2.4, 4.08, 0, 0.16, 0.14, 0.16);
      for (const s of [-1, 1]) {
        K.end(s, X, () => {
          gangway(K, 1.38, 3.32);
          tails(K, s, 1.1, 1.68);
        });
        AMER.end(K, s, X, 'frame', 0.74, 1.12);
      }
      K.ink('roof*0.85');
      for (const x of [-10.6, -8.6, 8.6, 10.6])
        K.slab(x - 0.5, x + 0.5, top - 0.04, top + 0.1, -0.4, 0.4, { t: [0.06, 0.06], skip: '-y' });
      under(K, 1.1, [
        [-6.4, -1.6, 0.48],
        [1.0, 6.4, 0.48],
      ]);
      PARTS.bogiePass(K, -9.0, G);
      PARTS.bogiePass(K, 9.0, G);
      const CP = X + AMER.CPL;
      return { couplers: [-CP, CP], bogies: [-9.0, 9.0], pose: slide(doors) };
    },
  });

  /* ---------- Kazakhstan: the yurt ---------- */
  STOCK.def('award-yurt', {
    theme: 'special',
    kind: 'special',
    title: 'Yurt car',
    t: 38,
    gauge: G,
    liveries: {
      white: { felt: 0xf0eadc, band: 0xb82a24, blue: 0x2456a0, deck: 0x9a7048, frame: 0x2a2c2e, rail: 0x8a5a34 },
      sky: { felt: 0xf0eadc, band: 0x1f86a8, blue: 0xd8a030, deck: 0x9a7048, frame: 0x2a2c2e, rail: 0x6a4630 },
    },
    build(K) {
      const X = 9.6,
        D = 1.26,
        r = seeded(1465),
        RX = 2.75, // (longer than it is wide: it has to stand on a car)
        RZ = 1.6,
        N = 20;
      K.ink('frame');
      K.sym(() => K.slab(-X, X, 0.96, D - 0.06, 1.1, 1.28));
      K.plate(
        [
          [-X, 1.18],
          [-X, 0.96],
          [-5.2, 0.62],
          [5.2, 0.62],
          [X, 0.96],
          [X, 1.18],
        ],
        -0.18,
        0.18
      );
      K.ribs('deck', 0.2, RIB.x, 0.6).slab(-X, X, D - 0.07, D, -1.45, 1.45);
      /* the yurt: a wall and a roof bent over to its ring, [share of its radius, height]; `pt`: a point of it, a round
         it, `out` m off it */
      const P = [
          [1, 0],
          [1, 0.26],
          [1.012, 1.5],
          [0.86, 1.98],
          [0.55, 2.5],
          [0.26, 2.8],
        ],
        pt = (a, k, y, out = 0) => [(RX * k + out) * Math.cos(a), D + y, (RZ * k + out) * Math.sin(a)],
        ang = i => ((i + 0.5) / N) * TAU,
        skin = (prof, ink) =>
          K.surf(
            prof.map(([k, y, o]) => times(N, i => pt(ang(i), k, y, o))),
            { closed: true, crease: 40, cell: () => (ink(), true) }
          );
      // (its foot is rolled up, as in summer: the lattice and the light behind it)
      skin(P.slice(0, 2), () => lit(K, 0xffa850, 0.115));
      skin(P.slice(1), () => K.ink('felt'));
      const DOOR = i => Math.abs((((i + 1) / N) * TAU - Math.PI / 2) * RX) < 0.75;
      for (let i = 0; i < N; i++) {
        if (DOOR(i)) continue;
        const [a, b] = [pt(ang(i), 1, 0), pt(ang(i + 1), 1, 0)],
          h = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2,
          w = h + 0.012, // (over the corner, where the next one's begins)
          turned = Math.atan2(b[2] - a[2], a[0] - b[0]);
        // (in the plane of one of its facets)
        K.at(K.frame((a[0] + b[0]) / 2, D, (a[2] + b[2]) / 2, turned), () => {
          K.ink(0x7a3a20);
          for (const s of [-1, 1])
            ribbon(
              K,
              [
                [-h * s, 0],
                [h * s, 0.27],
              ],
              0.05,
              0.012
            );
          // the woven band: a ram's horns upon it, a line of the other colour each side, teeth hanging from it
          K.ink('band').rect(-w, 0.98, w, 1.42, 0.03).rect(-w, 0.26, w, 0.36, 0.02);
          K.ink('blue').rect(-w, 0.92, w, 0.98, 0.032).rect(-w, 1.42, w, 1.48, 0.032);
          K.tri([-h * 0.8, 0.92, 0.026], [0, 0.72, 0.026], [h * 0.8, 0.92, 0.026]);
          K.ink('felt');
          for (const s of [-1, 1])
            ribbon(
              K,
              [
                [0, 1.02],
                [0.012 * s, 1.2],
                [h * 0.4 * s, 1.36],
                [h * 0.76 * s, 1.28],
                [h * 0.62 * s, 1.16],
                [h * 0.36 * s, 1.2],
              ],
              0.045,
              0.036
            );
        });
      }
      // the straps over its roof, a hem of points along its eaves
      for (let i = 0; i < N; i++) {
        const a = ang(i + 0.5),
          d = (0.5 / N) * TAU,
          q = (l, da, o = 0.02) => pt(a + da, P[l][0] * Math.cos(d), P[l][1], o),
          m = (u, v, t) => u.map((x, k) => x + (v[k] - x) * t),
          up = [Math.cos(a), 1, Math.sin(a)];
        if (i % 2) {
          K.ink('band');
          for (const l of [2, 3, 4]) K.quadO(q(l, -0.045), q(l, 0.045), q(l + 1, 0.05), q(l + 1, -0.05), up);
        } else {
          K.ink('blue');
          const t = m(q(2, 0), q(3, 0), 0.86);
          K.quadO(m(q(2, -d), q(3, -d), 0.04), m(q(2, d), q(3, d), 0.04), t, t, up);
        }
      }
      // its crown: the ring open to the sky, the crossed laths over it
      skin(
        [
          [0.27, 2.74, 0.03],
          [0.27, 2.88, 0.03],
        ],
        () => K.ink('band')
      );
      K.ink(WOOD).cap(
        times(N, i => pt(ang(i), 0.27, 2.86, 0.03)),
        [0, 1, 0]
      );
      lit(K, 0xffa040, 0.115).cap(
        times(12, i => pt((i / 12) * TAU, 0.2, 2.89)),
        [0, 1, 0]
      );
      K.ink(WOOD);
      for (const z of [-0.16, 0, 0.16])
        K.tube(
          [
            [-0.68, D + 2.86, z],
            [0, D + 3.04, z],
            [0.68, D + 2.86, z],
          ],
          0.022,
          4
        );
      K.smoke(0.1, D + 3.0, 0, 'stove', 0.45);
      // the door: light within, its painted leaves folded back upon the wall (no room to stand out: the line's gauge)
      K.at([0, D, RZ], () => {
        K.ink('band').slab(-0.62, 0.62, 0, 1.62, -0.2, 0.05, { skip: '-z' });
        lit(K, 0xffb860, 0.115).rect(-0.42, 0.05, 0.42, 1.46, 0.055);
        lit(K, 0xc85a30).rect(-0.42, 0.05, 0.42, 0.5, 0.058);
        lit(K, 0x7a3020).rect(-0.1, 0.5, 0.3, 1.2, 0.058);
        K.ink('felt');
        for (const x of [-0.52, 0.52])
          for (let i = 0; i < 4; i++) leaf(K, x, 0.14 + i * 0.34, Math.PI / 2, 0.24, 0.12, 0.056);
        for (let i = 0; i < 3; i++) leaf(K, -0.36 + i * 0.26, 1.54, 0, 0.2, 0.08, 0.056);
        for (const s of [-1, 1])
          K.at(K.frame(s * 0.62, 0, 0.05, s * 0.12), () => {
            const x = s * 0.21;
            K.ink('band').slab(x - 0.21, x + 0.21, 0.04, 1.46, -0.04, 0.01);
            K.ink('blue');
            K.rect(x - 0.16, 0.12, x + 0.16, 0.68, 0.014).rect(x - 0.16, 0.78, x + 0.16, 1.36, 0.014);
            K.ink(0xf0c050);
            for (const y of [0.4, 1.07]) rosette(K, x, y, 0.02, 0.15, 4, 0.12, 0.018);
          });
      });
      // rails of round timber, higher posts with lanterns, little flags from the crown to the ends
      const post = (x, z, h = 0.95) => K.ink('rail').cyl([x, D - 0.02, z], [x, D + h, z], 0.055, 0.045, 6, true),
        bar = (a, b) => {
          K.ink('rail');
          for (const y of [0.48, 0.88]) K.cyl([a[0], D + y, a[1]], [b[0], D + y, b[1]], 0.04, 0.04, 5, true);
        };
      for (const e of [-1, 1]) {
        const xe = e * 9.42;
        for (const z of [-1.34, 1.34]) {
          for (const x of [5.2, 7.3]) post(e * x, z);
          bar([e * 3.1, z], [xe, z]);
          for (const [x, h] of [
            [e * 3.1, 1.62],
            [xe, 2.25],
          ]) {
            post(x, z, h);
            K.ink(DARK).slab(x - 0.1, x + 0.1, D + h - 0.03, D + h + 0.01, z - 0.1, z + 0.1);
            K.lampInk(WARM, LAMP.night, 1).cyl([x, D + h + 0.01, z], [x, D + h + 0.21, z], 0.07, 0.09, 6, false);
            K.ink(DARK).cyl([x, D + h + 0.21, z], [x, D + h + 0.33, z], 0.13, 0.02, 6, true);
          }
          bar([xe, z], [xe, z * 0.36]);
          post(xe, z * 0.36);
        }
        K.sym(s => {
          const a = [e * 0.75, D + 2.75, 0.2],
            b = [e * 9.4, D + 2.2, 1.32],
            q = t => a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? 0.42 * Math.sin(t * Math.PI) : 0));
          K.ink(0x5a4636);
          for (let i = 0; i < 6; i++) K.cyl(q(i / 6), q((i + 1) / 6), 0.012, 0.012, 3, false);
          for (let i = 0; i < 9; i++) {
            const m = q((i + 1.6) / 11.4),
              n = q((i + 1.95) / 11.4),
              t = [(m[0] + n[0]) / 2, m[1] - 0.24, (m[2] + n[2]) / 2];
            K.ink(['band', 0xf0c050, 'blue', 0xf4efe2][(i + (s > 0 ? 0 : 2)) % 4]);
            K.tri(m, n, t).tri(n, m, t);
          }
        });
        K.end(e, X, () => tails(K, e, 1.18, 1.09, 0.012));
        EUR.end(K, e, X, 'frame', 0.86, 1.2);
      }
      /* a carpet on the deck: its border, its field, medallions */
      const carpet = (x, z, w, d, c, n) =>
        K.at(K.frame(x, D, z, 0, 0, -Math.PI / 2), () => {
          for (let i = 0; i < 3; i++) {
            const m = i * 0.1;
            K.ink(c[i]).rect(-w / 2 + m, -d / 2 + m, w / 2 - m, d / 2 - m, 0.012 + 0.006 * i);
          }
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) / n - 0.5) * (w - 0.4);
            K.ink(c[1]);
            flat(K, 0.03, [u - 0.42, 0], [u, -0.42], [u + 0.42, 0], [u, 0.42]);
            K.ink(c[0]);
            rosette(K, u, 0, 0, 0.3, 4, 0.2, 0.036);
          }
        });
      carpet(-6.3, 0, 4.4, 2.3, [0x8e1f22, 0xe8d8b0, 0xb8322a], 4);
      carpet(5.9, 0, 3.6, 2.1, [0x1f3f78, 0xe8d8b0, 0x8e1f22], 3);
      // the low table laid for tea, who sits round it on cushions
      const tx = -6.3;
      K.ink('rail').cyl([tx, D + 0.26, 0], [tx, D + 0.34, 0], 0.62, 0.62, 14, true);
      K.cyl([tx, D, 0], [tx, D + 0.26, 0], 0.3, 0.2, 8, false);
      for (const [a, c] of [
        [0.4, 0xf4efe2],
        [1.7, 0x2f6fb0],
        [2.9, 0xf4efe2],
        [4.1, 0xf4efe2],
        [5.3, 0x2f6fb0],
      ]) {
        const [x, z] = [tx + 0.42 * Math.cos(a), 0.42 * Math.sin(a)];
        K.ink(c).cyl([x, D + 0.34, z], [x, D + 0.41, z], 0.05, 0.085, 6, true);
      }
      K.ink(0xc99a3c, KIND.metal);
      turn(
        K,
        tx,
        D + 0.34,
        0,
        [
          [0.12, 0],
          [0.16, 0.12],
          [0.06, 0.26],
          [0.08, 0.32],
          [0, 0.38],
        ],
        7
      );
      for (const [x, z, ry, coat, hat] of [
        [-7.35, 0.1, Math.PI / 2, 0x2f5fa8, 0xf4efe2],
        [-6.45, -0.98, 0, 0x9a2430, 0xe0b040],
        [-5.25, 0.05, -Math.PI / 2, 0x2f7a58, 0x3a2a22],
      ]) {
        K.ink(0xd8a040).slab(x - 0.3, x + 0.3, D + 0.02, D + 0.12, z - 0.3, z + 0.3, { t: [0.04, 0.04], skip: '-y' });
        // (cross-legged)
        K.at(K.frame(x, D + 0.1, z, ry), () =>
          K.ink(coat).slab(-0.34, 0.34, 0, 0.16, -0.1, 0.36, { t: [0.06, 0.04], skip: '-y' })
        );
        guest(K, r, x, D + 0.16, z, ry, { ink: c => K.ink(c), coat, hat });
      }
      // a saddle over a rail: its blanket and flaps hang at both sides, the seat between two bows
      const sx = 6.9,
        sz = 0.62,
        sy = D + 0.92;
      K.ink('rail');
      for (const x of [sx - 0.72, sx + 0.72])
        for (const d of [-0.22, 0.22]) K.cyl([x, D, sz + d], [x, sy, sz], 0.035, 0.035, 5, true);
      K.cyl([sx - 0.85, sy, sz], [sx + 0.85, sy, sz], 0.06, 0.06, 7, true);
      for (const s of [-1, 1])
        K.at(K.frame(sx, sy + 0.05, sz + s * 0.07, s > 0 ? 0 : Math.PI, 0, -0.22), () => {
          K.ink('blue').slab(-0.46, 0.46, -0.52, 0.03, 0, 0.03);
          K.ink(0xf0c050).rect(-0.4, -0.48, 0.4, -0.42, 0.034);
          K.ink(0x7a3a1c).slab(-0.26, 0.24, -0.4, 0.05, 0.03, 0.07);
          K.ink(0xb9bec2, KIND.metal).slab(-0.09, 0.09, -0.62, -0.58, 0.04, 0.12);
          K.ink(0x3a2216).slab(-0.02, 0.02, -0.6, -0.1, 0.075, 0.085);
        });
      K.ink(0x8a4420).plate(
        [
          [-0.42, 0.02],
          [0.4, 0.02],
          [0.42, 0.36],
          [0.33, 0.38],
          [0.24, 0.17],
          [0, 0.12],
          [-0.24, 0.16],
          [-0.36, 0.32],
          [-0.46, 0.28],
        ].map(([x, y]) => [sx + x, sy + y]),
        sz - 0.17,
        sz + 0.17
      );
      // an eagle upon its perch, its head turning
      const ex = 4.7,
        ez = 0.5,
        ey = D + 1.0;
      K.ink('rail').cyl([ex, D, ez], [ex, ey, ez], 0.045, 0.045, 6, false);
      K.cyl([ex - 0.24, ey, ez], [ex + 0.24, ey, ez], 0.05, 0.05, 6, true);
      K.at(K.frame(ex, ey + 0.05, ez, 0, Math.PI / 2 - 0.22), () =>
        K.ink(0x3f2c1e).lathe(
          [
            [-0.02, 0],
            [0.1, 0.13],
            [0.3, 0.19],
            [0.48, 0.15],
            [0.6, 0.07],
          ],
          8
        )
      );
      for (const s of [-1, 1])
        K.at(K.frame(ex - 0.06, ey + 0.3, ez + s * 0.17, 0, -0.35), () => {
          K.ink(0x2c1e15).slab(-0.13, 0.13, -0.44, 0.24, -0.035, 0.035, { t: [0.05, 0] });
          K.ink(0x6a4a2c).slab(-0.12, 0.1, -0.04, 0.2, s > 0 ? 0.03 : -0.045, s > 0 ? 0.045 : -0.03);
        });
      K.at(K.frame(ex - 0.2, ey - 0.14, ez, 0, -0.35), () => K.ink(0x4a3524).slab(-0.03, 0.03, -0.24, 0.2, -0.1, 0.1));
      K.ink(0xe0b030);
      for (const d of [-0.07, 0.07]) K.slab(ex - 0.03, ex + 0.09, ey + 0.03, ey + 0.1, ez + d - 0.03, ez + d + 0.03);
      const hx = ex + 0.14,
        hy = ey + 0.68,
        head = K.bone('head', [hx, hy, ez]);
      K.rig(head, () => {
        K.ink(0x9a6a34).box(hx + 0.01, hy, ez, 0.2, 0.17, 0.16, { t: [0.03, 0.03] });
        K.ink(0xe8b838).slab(hx + 0.1, hx + 0.18, hy - 0.04, hy + 0.03, ez - 0.03, ez + 0.03);
        K.ink(0x2a2420).slab(hx + 0.15, hx + 0.2, hy - 0.09, hy + 0.01, ez - 0.02, ez + 0.02);
      });
      // a painted chest with folded quilts
      K.ink('band').slab(8.0, 8.9, D, D + 0.5, -0.95, -0.35, { skip: '-y' });
      K.ink(0xe0b040).slab(7.98, 8.92, D + 0.42, D + 0.48, -0.97, -0.33);
      K.at([8.45, D + 0.22, -0.35], () => rosette(K, 0, 0, 0.02, 0.16, 6, 0.09, 0.012));
      [0x2f6fb0, 0xe0b040, 0x2f7a58, 0xc03a5a].forEach((c, i) =>
        K.ink(c).slab(8.05 + 0.02 * i, 8.85 - 0.03 * i, D + 0.5 + i * 0.1, D + 0.6 + i * 0.1, -0.92, -0.38, {
          t: [0.02, 0.02],
          skip: '-y',
        })
      );
      CARGO.brakes(K);
      PARTS.bogieY25(K, -6.9, G);
      PARTS.bogieY25(K, 6.9, G);
      return ends(X, 6.9, {
        live(bones) {
          // (it looks one way, then suddenly another)
          const u = T * 0.22,
            f = Math.floor(u),
            h = n => Math.sin(n * 12.9898) * 1.15;
          bones[head].ry = lerp(h(f), h(f + 1), smoothstep(0, 0.12, u - f));
        },
      });
    },
  });
})();
