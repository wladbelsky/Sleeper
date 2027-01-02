'use strict';
/* Landmarks: what a city is known by, modelled by hand at its real size, of middling detail — they stand far (the
   user, 2026-12-22). Each is a thing of the register (`landmark-<slug>`, group 'landmark'): one mesh of the kit's
   material, no bones, no livery. js/landmark-*.js hold them by region; this file is what they share (`LMK`) and
   the table of whose landmark is which (`LANDMARKS`: js/line.js asks `LANDMARKS.of(city)`).

   A landmark's frame: metres, x along the line, y = 0 the ground, **its best-known side toward +z** (the line and
   the camera); the origin under its middle. What it stands on — a rock, a hill — is part of it. Windows are
   `GLASS.room` (lit by night, each by its own chance). Its back is hardly seen: no windows there. A landmark stands
   0.65–3.6 km behind the line (nine times its height), where the depth buffer is good for decimetres: what lies
   on a wall stands 0.15 m off it at the least, 0.3 m on what is over 150 m high, 0.5 m over 400 m.

   `LMK.def(slug, { city, title, h, w, budget?, build(K) })`: `city` = name + '|' + country code as in
   js/data/cities.js (or a list of them; none: a spare), `h` its real height and `w` its width along x in metres —
   the check of the models (not shipped) holds a model to both. */
const LANDMARKS = {
  BY: {},
  of: c => {
    const k = c.key + '|' + c.cc;
    return LANDMARKS.BY[k] && LANDMARKS.chief(k) === c.id ? LANDMARKS.BY[k] : null;
  },
  /* of several cities of one name in a country — there are two Suzhous — the greatest has it */
  chief(k) {
    if (!LANDMARKS.ids) {
      const m = (LANDMARKS.ids = new Map());
      for (const c of WORLD.cities) {
        const q = c.key + '|' + c.cc;
        if (LANDMARKS.BY[q] && !(m.has(q) && WORLD.cities[m.get(q)].pop >= c.pop)) m.set(q, c.id);
      }
    }
    return LANDMARKS.ids.get(k);
  },
  /* what it is called on a card, on the map ('' for a city that has none) */
  title: c =>
    ((INFRA.DEFS[LANDMARKS.of(c)] || {}).title || '').replace(/^the /, '').replace(/^./, s => s.toUpperCase()),
  /* has it been before the window (js/log.js `sight`) */
  seen: c => {
    const n = LANDMARKS.of(c);
    return !!n && LOG.S.sights.has(n.replace(/^landmark-/, ''));
  },
  /* the sign of one, on the map and on a postcard (style.css `.crown` is the same): a city's dot whose sides go straight
     up into a crown of five even points, no wider than the dot — one shape, not a crown set down on a circle (the user,
     2026-12-31). (x, y): the dot's middle, r its radius; it reaches 1.3 r up. `outline`: the path alone */
  outline(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI);
    for (let i = 0; i < 5; i++) {
      g.lineTo(x + (i / 2 - 1) * r, y - 1.3 * r);
      if (i < 4) g.lineTo(x + (i / 2 - 0.75) * r, y - 0.45 * r);
    }
    g.closePath();
    g.lineJoin = 'round';
  },
  crown(g, x, y, r, col, edge) {
    LANDMARKS.outline(g, x, y, r);
    if (edge) {
      g.lineWidth = Math.max(2, r * 0.5);
      g.strokeStyle = edge;
      g.stroke();
    }
    g.fillStyle = col;
    g.fill();
  },
};

const LMK = (() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    BUDGET = 4000, // triangles a landmark, unless it says more
    ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));

  let sunk = 0;
  function def(slug, o) {
    const name = 'landmark-' + slug;
    INFRA.def(name, {
      group: 'landmark',
      title: o.title,
      place: 'side',
      z: 30,
      clean: 1,
      budget: o.budget ?? BUDGET,
      len: o.w,
      h: o.h,
      build: K => {
        sunk = 0;
        o.build(K);
        // (`under`: how far a hill's skirt goes into the ground — see `hill`)
        return sunk ? { len: o.w, under: sunk } : { len: o.w };
      },
    });
    for (const c of [].concat(o.city || [])) LANDMARKS.BY[c] = name;
  }

  /* a box by its middle and size: b = [x0, x1, z0, z1], as BUILD takes it */
  const box = (cx, cz, w, d) => [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2];
  /* n places round a circle of radius r: fn(x, z, angle, i) */
  const ring = (n, r, fn, a0 = 0) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU;
      fn(r * Math.cos(a), r * Math.sin(a), a, i);
    }
  };
  /* a solid block on box b from y0 to y1, its top closed; o.t = [tx, tz]: the top drawn in by that much on each
     side (a batter, a step of a pyramid) */
  const mass = (K, b, y0, y1, col, o = {}) =>
    ink(K, col).slab(b[0], b[1], y0, y1, b[2], b[3], { skip: y0 < 0.01 ? '-y' : '', t: o.t });
  /* rows × cols of windows on `sides` ('f', 'l', 'r', 'b') of box b between y0 and y1, each w × h; o.side: how many
     across on the ends, o.in: a margin at the corners; the rest of o is BUILD.win's (arch, frame, fw, mode, tint) */
  function wins(K, b, sides, y0, y1, rows, cols, w, h, o = {}) {
    for (const s of sides)
      B.face(K, b, s, W => {
        const n = s === 'f' || s === 'b' ? cols : (o.side ?? cols);
        for (let r = 0; r < rows; r++)
          B.row(-W / 2 + (o.in ?? 0), W / 2 - (o.in ?? 0), n, x =>
            B.win(K, x, y0 + ((y1 - y0) * r) / rows, w, h, { off: 0.15, ...o })
          );
      });
  }
  /* the glazing of a tall block as panes of several floors each (two triangles a pane, each lit by its own chance):
     on `sides` of box b from y0 to y1, `cols` panes across (o.side on the ends), each about `fh` m high; o.pw: a
     pane's share of its bay (0.72), o.gap: the share of a pane's height left as wall (0.25), o.in, o.tint, o.mode */
  function curtain(K, b, sides, y0, y1, cols, fh, o = {}) {
    const rows = Math.max(1, Math.round((y1 - y0) / fh)),
      H = (y1 - y0) / rows,
      g = o.gap ?? 0.25,
      pw = o.pw ?? 0.72;
    for (const s of sides)
      B.face(K, b, s, W => {
        const n = s === 'f' || s === 'b' ? cols : (o.side ?? cols),
          m = o.in ?? 0,
          cw = (W - 2 * m) / n;
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < n; c++) {
            const x = -W / 2 + m + cw * (c + 0.5);
            K.glass(o.mode ?? GLASS.room, 0, o.tint).rect(
              x - (cw * pw) / 2,
              y0 + H * (r + g / 2),
              x + (cw * pw) / 2,
              y0 + H * (r + 1 - g / 2),
              o.off ?? 0.3
            );
          }
      });
  }
  /* the same round a drum or a cone: from y0 (radius r0) to y1 (r1), n panes round, about fh high; o.a0, o.a1: only
     that part of the round (radians; the front is +z = π / 2) */
  function glazed(K, x, z, y0, y1, r0, r1, n, fh, o = {}) {
    const rows = Math.max(1, Math.round((y1 - y0) / fh)),
      H = (y1 - y0) / rows,
      g = o.gap ?? 0.25,
      pw = o.pw ?? 0.72,
      a0 = o.a0 ?? 0,
      da = ((o.a1 ?? TAU) - a0) / n,
      off = o.off ?? 0.3,
      at = (a, y) => {
        const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + off;
        return [x + r * Math.cos(a), y, z + r * Math.sin(a)];
      };
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < n; c++) {
        const a = a0 + da * (c + 0.5),
          ya = y0 + H * (r + g / 2),
          yb = y0 + H * (r + 1 - g / 2),
          h = (da * pw) / 2;
        K.glass(o.mode ?? GLASS.room, 0, o.tint).quadO(at(a - h, ya), at(a + h, ya), at(a + h, yb), at(a - h, yb), [
          Math.cos(a),
          0,
          Math.sin(a),
        ]);
      }
  }
  /* round things about the upright through (x, z), from y up: `pts` [[radius, dy], …] (BUILD.turned; o.facet: an
     edge at every side). A drum is closed on top, a dome, an onion, a cone and a spire close themselves. */
  const turned = (K, x, z, y, pts, n, col, o = {}) => B.turned(K, x, z, y, pts, n, col, o);
  const drum = (K, x, z, y, r, h, n, col, o = {}) =>
    B.turned(
      K,
      x,
      z,
      y,
      [
        [r, 0],
        [o.r1 ?? r, h],
      ],
      n,
      col,
      { caps: y < 0.01 ? 'front' : 'both', ...o }
    );
  const dome = (K, x, z, y, r, h, n, col, o = {}) => B.turned(K, x, z, y, P.dome(r, h, o.m ?? 5), n, col, o);
  const onion = (K, x, z, y, r, h, n, col, o = {}) => B.turned(K, x, z, y, P.onion(r, h), n, col, o);
  const cone = (K, x, z, y, r, h, n, col, o = {}) => B.turned(K, x, z, y, P.cone(r, h), n, col, { facet: true, ...o });
  /* a pyramid on a square of side w (n = 4: its sides square to the axes) */
  const pyramid = (K, x, z, y, w, h, col) => B.turned(K, x, z, y, P.cone(w / Math.SQRT2, h), 4, col, { facet: true });
  /* a ball about (x, y, z) */
  function ball(K, x, y, z, r, col, n = 14, m = 8) {
    if (col != null) ink(K, col);
    return K.loft(
      Array.from({ length: m + 1 }, (_, i) => {
        const a = -Math.PI / 2 + (i / m) * Math.PI,
          q = Math.max(0.02, r * Math.cos(a));
        return {
          pts: Array.from({ length: n }, (_, j) => [
            x + q * Math.cos((j / n) * TAU),
            y + r * Math.sin(a),
            z + q * Math.sin((j / n) * TAU),
          ]),
        };
      }),
      { crease: 40 }
    );
  }
  /* a hill or a rock a landmark stands on: rings of an ellipse rx × rz about (cx, cz), `prof` [[k, y], …] from its
     foot (k = 1, y = 0) to its top (the last ring is closed: a flat top is two rings at one height), a little
     uneven (o.rough 0…0.3), n sides. A big one (SKIRT.from metres across and more) whose foot is on the ground goes
     on into it — a twentieth of its half-width, SKIRT.max at the most: the land under a hill of a kilometre is not
     level, and a foot laid flat on it would hang in the air at one side (seen in the wallpaper: Table Mountain) */
  const SKIRT = { from: 100, k: 0.05, max: 60 };
  function hill(K, cx, cz, rx, rz, prof, col, o = {}) {
    const n = o.n ?? 14,
      rough = o.rough ?? 0.12,
      R = Math.max(rx, rz),
      s = R >= SKIRT.from && Math.abs(prof[0][1]) < 0.01 ? Math.min(SKIRT.max, Math.round(R * SKIRT.k)) : 0;
    sunk = Math.max(sunk, s);
    // (not in the floodlights that light what stands on it)
    if (Array.isArray(col)) ink(K, col);
    else K.ground(col);
    return K.loft(
      (s ? [[prof[0][0], -s], ...prof] : prof).map(([k, y], q) => ({
        pts: Array.from({ length: n }, (_, j) => {
          // (the skirt's ring is the foot's, straight down)
          const i = s ? Math.max(0, q - 1) : q,
            a = (j / n) * TAU,
            u = 1 + rough * Math.sin(j * 2.4 + i * 1.3 + (o.seed ?? 0));
          return [cx + rx * k * u * Math.cos(a), y, cz + rz * k * u * Math.sin(a)];
        }),
      })),
      { caps: 'front', crease: o.crease ?? 40 }
    );
  }
  /* a bar of n sides swept along a path: pts [[x, y, z], …]; r its radius, a number or u => radius (u 0…1 along
     it); o.facet: edges kept sharp (a square or three-sided section) */
  function sweep(K, pts, r, col, n = 6, o = {}) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      unit = a => {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
      },
      cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      m = pts.length - 1;
    if (col != null) ink(K, col);
    return K.loft(
      pts.map((p, i) => {
        const t = unit(sub(pts[Math.min(m, i + 1)], pts[Math.max(0, i - 1)])),
          ref = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
          d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2],
          e2 = unit([ref[0] - d * t[0], ref[1] - d * t[1], ref[2] - d * t[2]]),
          e1 = cross(t, e2),
          R = typeof r === 'function' ? r(i / m) : r;
        return {
          pts: Array.from({ length: n }, (_, j) => {
            const a = (j / n) * TAU + (o.turn ?? 0),
              c = R * Math.cos(a),
              s = R * Math.sin(a);
            return [p[0] + c * e1[0] + s * e2[0], p[1] + c * e1[1] + s * e2[1], p[2] + c * e1[2] + s * e2[2]];
          }),
        };
      }),
      { caps: 'both', crease: o.facet ? 1 : 40 }
    );
  }
  /* n + 1 points of a path: fn(u) → [x, y, z], u from 0 to 1 */
  const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  /* a hanging cable from a to b ([x, y, z]) that sags `sag` m in the middle, in o.n straight pieces; o.deck: the
     height hangers go down to */
  function cable(K, a, b, sag, col, o = {}) {
    const n = o.n ?? 10,
      r = o.r ?? 0.5,
      p = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (b[2] - a[2]) * u];
    ink(K, col);
    for (let i = 0; i < n; i++) {
      K.cyl(p(i / n), p((i + 1) / n), r, r, o.sides ?? 4, false);
      const q = p(i / n);
      if (o.deck != null && i && q[1] - o.deck > 1) K.cyl(q, [q[0], o.deck, q[2]], r * 0.4, r * 0.4, 3, false);
    }
  }
  /* straight stays from a pylon's head to n points of a deck between x0 and x1 at (y, z) */
  function stays(K, top, x0, x1, y, z, n, col, r = 0.3) {
    ink(K, col);
    for (let i = 0; i < n; i++) K.cyl(top, [x0 + ((x1 - x0) * (i + 0.5)) / n, y, z], r, r, 3, false);
  }
  /* the wall over an opening one sees through (a gate, a triumphal arch, a bridge's arch): between x0 and x1, from
     z0 to z1 thick; the arch springs at ys and rises to ya (o.pointed: a pointed one), the wall goes up to yt
     (> ya). The piers either side are the caller's. */
  function archway(K, x0, x1, z0, z1, ys, ya, yt, col, o = {}) {
    const n = o.n ?? 8,
      cx = (x0 + x1) / 2,
      hw = (x1 - x0) / 2,
      c = i => {
        if (o.pointed) return [x0 + (2 * hw * i) / n, ys + (ya - ys) * (1 - Math.abs((2 * i) / n - 1) ** 1.7)];
        const a = Math.PI * (1 - i / n);
        return [cx + hw * Math.cos(a), ys + (ya - ys) * Math.sin(a)];
      };
    ink(K, col);
    for (let i = 0; i < n; i++) {
      const [xa, yA] = c(i),
        [xb, yB] = c(i + 1);
      K.quadO([xa, yA, z1], [xb, yB, z1], [xb, yt, z1], [xa, yt, z1], [0, 0, 1]);
      K.quadO([xa, yA, z0], [xb, yB, z0], [xb, yt, z0], [xa, yt, z0], [0, 0, -1]);
      K.quadO(
        [xa, yA, z0],
        [xb, yB, z0],
        [xb, yB, z1],
        [xa, yA, z1],
        [cx - (xa + xb) / 2, ys - (yA + yB) / 2 - 0.01, 0]
      );
    }
    if (o.top !== false) K.quadO([x0, yt, z0], [x1, yt, z0], [x1, yt, z1], [x0, yt, z1], [0, 1, 0]);
  }
  /* an opening painted on a wall in the colour of its shade (inside BUILD.face, or on a wall that faces +z at
     z = off): arch 'round', 'pointed', 'segment' or none */
  const hole = (K, x, y, w, h, arch, off = 0.15, col = 0x3a352e) => K.ink(col).poly(B.outline(x, y, w, h, arch), off);
  /* a gable's triangle on a wall that faces +z */
  const pediment = (K, x0, x1, y, h, z, col) =>
    ink(K, col).poly(
      [
        [x0, y],
        [x1, y],
        [(x0 + x1) / 2, y + h],
      ],
      z
    );
  /* a lattice tower of four legs on a square: prof [[y, half-width, leg], …] from the ground up (leg: how thick a
     leg is there), crosses and a ring of beams between the levels (o.br: a brace's radius) */
  function lattice(K, cx, cz, prof, col, o = {}) {
    const br = o.br ?? 0.3;
    ink(K, col);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        K.loft(
          prof.map(([y, hw, t]) => ({
            pts: [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([a, b]) => [cx + sx * hw + (a * t) / 2, y, cz + sz * hw + (b * t) / 2]),
          })),
          { caps: 'both', crease: 1 }
        );
    for (let i = 0; i < prof.length - 1; i++) {
      const [y0, w0] = prof[i],
        [y1, w1] = prof[i + 1];
      for (const [ax, az, bx, bz] of [
        [-1, 1, 1, 1],
        [1, 1, 1, -1],
        [1, -1, -1, -1],
        [-1, -1, -1, 1],
      ]) {
        // (a brace that leans starts a little over the ground, or its end dips under it)
        const p = (x, z, y, w) => [cx + x * w, Math.max(y, 2 * br), cz + z * w];
        K.cyl(p(ax, az, y0, w0), p(bx, bz, y1, w1), br, br, 3, false);
        K.cyl(p(bx, bz, y0, w0), p(ax, az, y1, w1), br, br, 3, false);
        K.cyl(p(ax, az, y1, w1), p(bx, bz, y1, w1), br, br, 3, false);
      }
    }
  }
  /* open ironwork drawn on plain faces (KIT's lattice: bars in the colour and nothing between them — one sees
     through; far cheaper than bars, and it thins out with the distance instead of flickering): the faces between
     `rings` — each the same number of points [[x, y, z], …] round the upright, from the foot up — with a solid
     chord up every corner. o.pitch: the panels' size in metres (a number, or i => for the stage over ring i);
     o.bar: a bar's width as a share of it; o.mode: a LATTICE (x, rails, panel, grid); o.chord: the chords' radius
     (a number or i =>; 0: none) */
  function frame(K, rings, col, o = {}) {
    const n = rings[0].length,
      of = (v, i, d) => (typeof v === 'function' ? v(i) : (v ?? d));
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i],
        b = rings[i + 1],
        cx = a.reduce((s, p) => s + p[0], 0) / n,
        cz = a.reduce((s, p) => s + p[2], 0) / n,
        ch = of(o.chord, i, 0);
      K.lattice(col, of(o.pitch, i, 6), o.bar ?? 0.12, o.mode ?? LATTICE.rails);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        K.quadO(a[j], a[k], b[k], b[j], [(a[j][0] + a[k][0]) / 2 - cx, 0, (a[j][2] + a[k][2]) / 2 - cz]);
      }
      // (a chord that leans starts its own radius over the ground)
      if (ch)
        for (let j = 0; j < n; j++) K.ink(col).cyl([a[j][0], Math.max(a[j][1], ch), a[j][2]], b[j], ch, ch, 3, false);
    }
  }
  /* one face of open ironwork: a quad a, b, c, d that looks toward `out` */
  const web = (K, a, b, c, d, out, col, o = {}) =>
    K.lattice(col, o.pitch ?? 6, o.bar ?? 0.12, o.mode ?? LATTICE.x).quadO(a, b, c, d, out);
  /* a standing figure h high on (x, y, z): a robe, shoulders, a head; o.arms: [[dx, dy, dz], …] the way each arm
     points from its shoulder (not given: none), o.turn: which way it faces (0: +z) */
  function figure(K, x, y, z, h, col, o = {}) {
    ink(K, col);
    K.cyl([x, y, z], [x, y + h * 0.6, z], h * 0.13, h * 0.085, 8, false);
    K.cyl([x, y + h * 0.6, z], [x, y + h * 0.84, z], h * 0.085, h * 0.11, 8, false);
    K.cyl([x, y + h * 0.84, z], [x, y + h * 0.88, z], h * 0.11, h * 0.035, 8, true);
    ball(K, x, y + h * 0.935, z, h * 0.062, null, 8, 5);
    const c = Math.cos(o.turn ?? 0),
      s = Math.sin(o.turn ?? 0);
    (o.arms || []).forEach((d, i) => {
      const sx = i ? -1 : 1,
        l = (h * 0.36) / Math.hypot(d[0], d[1], d[2]),
        a = [x + sx * h * 0.1 * c, y + h * 0.82, z - sx * h * 0.1 * s];
      K.cyl(
        a,
        [a[0] + (d[0] * c + d[2] * s) * l, a[1] + d[1] * l, a[2] + (d[2] * c - d[0] * s) * l],
        h * 0.034,
        h * 0.026,
        6
      );
    });
  }
  return {
    def,
    box,
    ring,
    mass,
    wins,
    curtain,
    glazed,
    turned,
    drum,
    dome,
    onion,
    cone,
    pyramid,
    ball,
    hill,
    sweep,
    path,
    cable,
    stays,
    archway,
    hole,
    pediment,
    lattice,
    frame,
    web,
    figure,
    BUDGET,
  };
})();
