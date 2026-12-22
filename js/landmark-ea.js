'use strict';
/* Landmarks: East and South-East Asia — Japan, Korea, Thailand, Vietnam, Cambodia, Laos, Myanmar, Malaysia,
   Singapore, Indonesia, the Philippines. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { box, ring, wins } = LMK;

  /* ---------- what these models share ---------- */
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  /* a square ring of half-width hw (hd deep, if not square) at height y about (cx, cz) */
  const sq = (hw, y, hd = hw, cx = 0, cz = 0) => [
    [cx - hw, y, cz - hd],
    [cx + hw, y, cz - hd],
    [cx + hw, y, cz + hd],
    [cx - hw, y, cz + hd],
  ];
  /* panes of glass on a patch a b c d (bottom left, bottom right, top right, top left; flat or a little twisted)
     that faces `out`: rows × cols, each lit by its own chance. o.pw: a pane's share of its bay, o.gap: the share of
     its height left as wall, o.off: how far it stands off the patch, o.tint, o.mode */
  function panes(K, a, b, c, d, out, rows, cols, o = {}) {
    const off = o.off ?? 0.3,
      pw = o.pw ?? 0.72,
      g = o.gap ?? 0.25,
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1,
      s = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1;
    n = [(n[0] / l) * s * off, (n[1] / l) * s * off, (n[2] / l) * s * off];
    const at = (x, y) => {
      const p = mix(mix(a, b, x), mix(d, c, x), y);
      return [p[0] + n[0], p[1] + n[1], p[2] + n[2]];
    };
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        const x0 = (q + 0.5 - pw / 2) / cols,
          x1 = (q + 0.5 + pw / 2) / cols,
          y0 = (r + g / 2) / rows,
          y1 = (r + 1 - g / 2) / rows;
        K.glass(o.mode ?? GLASS.room, 0, o.tint).quadO(at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), out);
      }
  }
  /* the three sides one sees (front, left, right) of something that is the same on each: fn() written for the front */
  const three = (K, fn) => {
    for (const ry of [0, Math.PI / 2, -Math.PI / 2]) K.at([0, 0, 0, ry], fn);
  };
  const four = (K, fn) => {
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) K.at([0, 0, 0, ry], fn);
  };
  /* a value read off a table [[y, v], …] */
  const read = (tab, y) => {
    if (y <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++)
      if (y <= tab[i][0])
        return tab[i - 1][1] + ((tab[i][1] - tab[i - 1][1]) * (y - tab[i - 1][0])) / (tab[i][0] - tab[i - 1][0]);
    return tab[tab.length - 1][1];
  };

  const ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));
  /* a skirt of roof round a storey, as East Asia builds it: from the eaves — X by Z (half-sizes) at height y, the
     corners turned up by o.up — in to the wall of the storey above (x1 by z1), rising h; o.prof [[t, share of h], …]
     how it rises on the way in (hollow, as tiles lie); its underside is closed */
  function eave(K, y, X, Z, x1, z1, h, col, o = {}) {
    const cx = o.cx ?? 0,
      cz = o.cz ?? 0,
      prof = o.prof ?? [
        [0, 0],
        [0.3, 0.14],
        [0.65, 0.46],
        [1, 1],
      ];
    ink(K, col);
    return K.loft(
      prof.map(([t, s]) => {
        const a = X + (x1 - X) * t,
          c = Z + (z1 - Z) * t,
          yy = y + h * s,
          u = (o.up ?? 0) * (1 - t) ** 3;
        return {
          pts: [
            [-a, yy + u, -c],
            [0, yy, -c],
            [a, yy + u, -c],
            [a, yy, 0],
            [a, yy + u, c],
            [0, yy, c],
            [-a, yy + u, c],
            [-a, yy, 0],
          ].map(q => [cx + q[0], q[1], cz + q[2]]),
        };
      }),
      { crease: 25, caps: 'back' }
    );
  }
  /* a gable standing on a roof and facing +z of the frame: its wall at zf, from cx − gw to cx + gw, gh high over y
     (o.curve: the bowed head of a karahafu), its slopes running back to zb */
  function gab(K, cx, y, zf, zb, gw, gh, wall, rf, o = {}) {
    const n = o.curve ? 8 : 2,
      f = u => (o.curve ? gh * (0.5 + 0.5 * Math.cos(Math.PI * u)) : gh * (1 - Math.abs(u))),
      k = (gw + 0.9) / gw;
    for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n,
        u1 = -1 + (2 * (i + 1)) / n,
        a = cx + gw * u0,
        b = cx + gw * u1;
      ink(K, wall).quadO([a, y, zf], [b, y, zf], [b, y + f(u1), zf], [a, y + f(u0), zf], [0, 0, 1]);
      const A = cx + gw * k * u0,
        C = cx + gw * k * u1,
        ya = y + f(u0) + 0.5,
        yb = y + f(u1) + 0.5;
      ink(K, rf).quadO([A, ya, zf + 0.7], [C, yb, zf + 0.7], [C, yb, zb], [A, ya, zb], [-(yb - ya), C - A, 0]);
      // (the edge of its tiles)
      K.quadO([A, ya - 0.5, zf + 0.7], [C, yb - 0.5, zf + 0.7], [C, yb, zf + 0.7], [A, ya, zf + 0.7], [0, 0, 1]);
    }
    if (o.trim != null)
      ink(K, o.trim).poly(
        [
          [cx - gw * 0.2, y + gh * 0.5],
          [cx + gw * 0.2, y + gh * 0.5],
          [cx, y + gh * 0.78],
        ],
        zf + 0.2
      );
  }
  /* a hip-and-gable roof over box b from y, h high: hips up to the share o.k of it, then a gable roof whose ridge
     runs along o.ridge ('x' | 'z'), its gable walls of C.wall */
  function irimoya(K, b, y, h, C, o = {}) {
    const ov = o.ov ?? 2,
      k = o.k ?? 0.36,
      ax = (o.ridge ?? 'x') === 'x',
      cx = (b[0] + b[1]) / 2,
      cz = (b[2] + b[3]) / 2,
      X = (b[1] - b[0]) / 2 + ov,
      Z = (b[3] - b[2]) / 2 + ov,
      x1 = X * (ax ? 0.7 : 0.52),
      z1 = Z * (ax ? 0.52 : 0.7);
    eave(K, y, X, Z, x1, z1, h * k, C.roof, { cx, cz, up: o.up ?? 0.5 });
    return B.roof(
      K,
      [cx - x1, cx + x1, cz - z1, cz + z1],
      y + h * k,
      [
        [0, 0],
        [0.55, h * (1 - k) * 0.44],
        [1, h * (1 - k)],
      ],
      C.roof,
      { gable: true, wall: C.gable ?? C.wall, ov: 0, ovg: 0.3, ridge: o.ridge ?? 'x' }
    );
  }
  /* a stone base that spreads toward the ground: X by Z (half-sizes) at its top, from y0 to y1, `fl` wider at its
     foot */
  const stone = (K, cx, cz, X, Z, y0, y1, fl, col) =>
    ink(K, col).loft(
      [0, 0.3, 0.65, 1].map(t => ({
        pts: sq(X + fl * (1 - t) ** 2, y0 + (y1 - y0) * t, Z + fl * (1 - t) ** 2, cx, cz),
      })),
      { caps: 'front', crease: 25 }
    );
  /* a Japanese keep from y up: storeys T = [[w, d, h, gables], …], a skirt of roof between each two (o.ov its
     overhang, o.rise, o.gap: how far up the next storey's wall begins), a hip-and-gable roof o.top high on the last.
     gables: [[side 'f' | 'l' | 'r', 'tri' | 'curve', half-width, where along the wall], …] stand on the roof over
     that storey. C = { wall, roof, trim, gold }; o.dress(b, y, h, i, last) writes a storey's windows. Returns its
     ridge's height. */
  function keep(K, y, T, C, o = {}) {
    const ov = o.ov ?? 2,
      gap = o.gap ?? 1.8,
      rise = o.rise ?? 2.3;
    let top = y;
    T.forEach(([w, d, h, G], i) => {
      const b = box(0, 0, w, d),
        last = i === T.length - 1;
      B.walls(K, b, y, y + h, C.wall);
      if (o.dress) o.dress(b, y, h, i, last);
      else
        wins(K, b, 'flr', y + h * 0.36, y + h, 1, Math.max(2, Math.round(w / 3.4)), 1.1, h * 0.4, {
          side: Math.max(2, Math.round(d / 3.4)),
        });
      y += h;
      if (last) {
        top = irimoya(K, b, y, o.top ?? 4.6, C, { ov, ridge: o.ridge });
        const ax = (o.ridge ?? 'x') === 'x',
          l = (ax ? w / 2 + ov : d / 2 + ov) * 0.7;
        // the ridge and the two fish on its ends
        ink(K, C.roof).slab(ax ? -l : -0.35, ax ? l : 0.35, top - 0.2, top + 0.35, ax ? -0.35 : -l, ax ? 0.35 : l);
        for (const s of [-1, 1]) {
          const m = s * (l - 0.5);
          (C.gold ? K.ink(C.gold, KIND.metal) : ink(K, C.roof)).slab(
            ax ? m - 0.5 : -0.3,
            ax ? m + 0.5 : 0.3,
            top + 0.3,
            top + (o.fish ?? 1.3),
            ax ? -0.3 : m - 0.5,
            ax ? 0.3 : m + 0.5,
            { t: ax ? [0.3, 0.1] : [0.1, 0.3] }
          );
        }
        top += o.fish ?? 1.3;
        return;
      }
      const n = T[i + 1],
        X = w / 2 + ov,
        Z = d / 2 + ov;
      eave(K, y, X, Z, n[0] / 2, n[1] / 2, rise, C.roof, { up: o.up ?? 0.45 });
      for (const [side, kind, gw, x0 = 0] of G || [])
        K.at([0, 0, 0, { f: 0, l: -Math.PI / 2, r: Math.PI / 2 }[side]], () =>
          gab(
            K,
            x0,
            y + 0.25,
            (side === 'f' ? Z : X) - 0.9,
            (side === 'f' ? n[1] : n[0]) / 2 - 0.4,
            gw,
            kind === 'curve' ? gw * 0.55 : gw * 0.82,
            C.gable ?? C.wall,
            C.roof,
            { curve: kind === 'curve', trim: C.trim }
          )
        );
      y += gap;
    });
    return top;
  }

  /* a tower whose plan is a square with its corners cut in (a prang, a candi, a lotus-bud tower) about (x, z):
     prof [[y, half-width], …] from the foot up, its top closed; o.cut: the corner's share of the half-width */
  function prang(K, x, z, prof, col, o = {}) {
    const c = o.cut ?? 0.26;
    ink(K, col);
    return K.loft(
      prof.map(([y, a]) => {
        const b = a * (1 - c);
        return {
          pts: [
            [a, -b],
            [a, b],
            [b, b],
            [b, a],
            [-b, a],
            [-b, b],
            [-a, b],
            [-a, -b],
            [-b, -b],
            [-b, -a],
            [b, -a],
            [b, -b],
          ].map(q => [x + q[0], y, z + q[1]]),
        };
      }),
      { caps: 'front', crease: o.crease ?? 28 }
    );
  }
  /* a profile [[y, v], …] made k times as large and set on y0 */
  const sc = (prof, k, y0 = 0) => prof.map(([y, v]) => [y0 + y * k, v * k]);

  /* Tokyo Tower: 333 m, a lattice of four legs about 80 m apart at the foot; the main deck at 150 m, the top deck at
     250 m; orange and white in bands; a four-storey building between the legs */
  LMK.def('tokyo', {
    city: 'Tokyo|JP',
    title: 'Tokyo Tower',
    h: 333,
    w: 88.4,
    budget: 5000,
    build: K => {
      const OR = 0xdf4a1c,
        WH = 0xf0eee6,
        low = [
          [0, 40, 7],
          [20, 31.5, 6],
          [42, 24.5, 5.2],
          [66, 19.4, 4.6],
          [92, 15.8, 4],
          [118, 13.2, 3.6],
          [142, 11.4, 3.2],
        ];
      // the four legs up to where the faces between them close, then one shaft
      const hw = y => read(low, y),
        out = y =>
          hw(y) +
          read(
            low.map(([yy, , t]) => [yy, t]),
            y
          ) /
            2;
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          LMK.frame(
            K,
            low.slice(0, 3).map(([y, r, t]) => [
              [sx * (r - t / 2), y, sz * (r - t / 2)],
              [sx * (r + t / 2), y, sz * (r - t / 2)],
              [sx * (r + t / 2), y, sz * (r + t / 2)],
              [sx * (r - t / 2), y, sz * (r + t / 2)],
            ]),
            OR,
            { pitch: i => low[i][2] * 0.5, bar: 0.16, chord: 0.8 }
          );
      LMK.frame(
        K,
        low.slice(2).map(([y]) => sq(out(y), y)),
        OR,
        { pitch: i => out(low[i + 2][0]) * 0.4, bar: 0.13, chord: 1.1 }
      );
      // the arches between the feet: a band of ironwork, a rib along its lower edge
      four(K, () => {
        const N = 10,
          pt = (u, k, off) => {
            const y = 3 + (33 + 6 * k) * Math.sin(Math.PI * u);
            return [-(33 + 3 * k) * Math.cos(Math.PI * u), y, out(3 + 33 * Math.sin(Math.PI * u)) - 0.6 + off];
          };
        for (let i = 0; i < N; i++) {
          LMK.web(K, pt(i / N, 0, 0), pt((i + 1) / N, 0, 0), pt((i + 1) / N, 1, 0), pt(i / N, 1, 0), [0, 0, 1], OR, {
            pitch: 3.4,
            bar: 0.16,
          });
          K.ink(OR).quadO(
            pt(i / N, 0, 0.3),
            pt((i + 1) / N, 0, 0.3),
            pt((i + 1) / N, 0.22, 0.3),
            pt(i / N, 0.22, 0.3),
            [0, 0, 1]
          );
        }
      });
      // the building under it
      const ft = box(0, 0, 50, 50);
      LMK.mass(K, ft, 0, 20, 0xa9a8a2);
      LMK.curtain(K, ft, 'flr', 2, 19, 10, 4.2, { off: 0.3 });
      // the main deck: two storeys
      const md = box(0, 0, 29, 29);
      LMK.mass(K, md, 142, 155, WH);
      LMK.curtain(K, md, 'flr', 144.5, 153, 9, 4.2, { off: 0.3, pw: 0.84, gap: 0.3 });
      B.band(K, md, 142, 1.6, OR, 0.5);
      // the bands above it
      const up = [
        [155, 10.2, 3],
        [167, 9.3, 2.85],
        [179, 8.4, 2.7],
        [191, 7.6, 2.55],
        [203, 6.8, 2.4],
        [215, 6.1, 2.25],
        [227, 5.4, 2.1],
        [237, 4.9, 2],
        [246, 4.5, 1.9],
      ];
      for (let i = 0; i < 4; i++)
        LMK.frame(
          K,
          up.slice(i * 2, i * 2 + 3).map(([y, r, t]) => sq(r + t / 2, y)),
          i % 2 ? OR : WH,
          { pitch: j => up[i * 2 + j][1] * 0.62, bar: 0.15, chord: 0.55 }
        );
      const td = box(0, 0, 13, 13);
      LMK.mass(K, td, 246, 256, WH);
      LMK.curtain(K, td, 'flr', 249, 254, 4, 5, { off: 0.3, pw: 0.84 });
      // the aerials
      [
        [256, 276, 2.6, 2.2, WH],
        [276, 292, 2, 1.7, OR],
        [292, 307, 1.5, 1.3, WH],
        [307, 321, 1.1, 0.9, OR],
        [321, 333, 0.7, 0.25, WH],
      ].forEach(([y0, y1, r0, r1, c]) => K.ink(c).cyl([0, y0, 0], [0, y1, 0], r0, r1, 6));
    },
  });

  /* the Sapporo TV Tower: 147.2 m, a red lattice; the clocks 65 m up, the green deck at 90 m */
  LMK.def('sapporo', {
    city: 'Sapporo|JP',
    title: 'the Sapporo TV Tower',
    h: 147.2,
    w: 40.1,
    build: K => {
      const RD = 0xc22a2c,
        GN = 0x2c5a47,
        low = [
          [0, 18, 2.8],
          [20, 14.8, 2.5],
          [41, 11.6, 2.2],
          [61, 9.2, 2],
          [70, 8.2, 1.9],
          [86, 6.8, 1.7],
        ];
      LMK.frame(
        K,
        low.map(([y, r, t]) => sq(r + t / 2, y)),
        RD,
        { pitch: i => low[i][1] * 0.5, bar: 0.13, chord: 0.75 }
      );
      // the floors between the legs
      const f = box(0, 0, 25, 25);
      LMK.mass(K, f, 0, 9, 0xb9b6ac);
      LMK.mass(K, box(0, 0, 22, 22), 9, 19, GN);
      LMK.curtain(K, f, 'flr', 1.5, 8, 6, 3.4, { off: 0.2 });
      LMK.curtain(K, box(0, 0, 22, 22), 'flr', 10.5, 18, 6, 3.6, { off: 0.2 });
      // the lift's shaft
      LMK.mass(K, box(0, 0, 5, 5), 19, 86, 0x8d2326);
      // the clocks: a dark face each side, its figures lit
      four(K, () => {
        K.ink(RD).slab(-6.2, 6.2, 60.6, 69.4, 8.6, 9.6);
        K.ink(0x17181a, KIND.dark).rect(-5.4, 61.6, 5.4, 68.4, 9.8);
        for (const x of [-3.9, -1.7, 1.7, 3.9])
          K.lampInk(0xffb040, LAMP.night, 1.2).rect(x - 0.8, 62.8, x + 0.8, 67.2, 10);
      });
      // the deck
      const d = box(0, 0, 17, 17);
      LMK.mass(K, d, 86, 97, GN);
      B.band(K, d, 96.2, 0.8, 0xdad8cf, 0.5);
      LMK.curtain(K, d, 'flr', 89.5, 94.5, 6, 5, { off: 0.2, pw: 0.86, gap: 0.2 });
      LMK.frame(
        K,
        [
          [97, 5.8],
          [108, 4.5],
          [119, 3.4],
          [129, 2.6],
        ].map(([y, r]) => sq(r, y)),
        RD,
        { pitch: i => 3.4 - i * 0.6, bar: 0.14, chord: 0.4 }
      );
      K.ink(0xeeeae2).cyl([0, 129, 0], [0, 139, 0], 0.8, 0.6, 6);
      K.ink(RD).cyl([0, 139, 0], [0, 147.2, 0], 0.5, 0.15, 5);
    },
  });

  /* Kobe Port Tower: 108 m, a hyperboloid of 32 red pipes about a white core, like a hand drum — narrowest half way
     up; five floors of decks in its head */
  LMK.def('kobe', {
    city: 'Kobe|JP',
    title: 'Kobe Port Tower',
    h: 108,
    w: 30,
    build: K => {
      const RD = 0xc7291f,
        WH = 0xe8e6de,
        R1 = 12.6,
        R2 = 10.6,
        Y1 = 8,
        Y2 = 91,
        PH = (125 * Math.PI) / 180,
        env = y => {
          const t = (y - Y1) / (Y2 - Y1);
          return Math.sqrt(R1 * R1 * (1 - t) * (1 - t) + R2 * R2 * t * t + 2 * R1 * R2 * t * (1 - t) * Math.cos(PH));
        };
      LMK.drum(K, 0, 0, 0, 15, 7, 20, WH);
      LMK.glazed(K, 0, 0, 1.5, 6, 15, 15, 20, 4.5, { off: 0.2, a0: -0.3, a1: Math.PI + 0.3 });
      LMK.drum(K, 0, 0, 7, 13.4, 1, 20, RD);
      LMK.drum(K, 0, 0, 8, 3.7, 64, 12, WH);
      // the pipes: a net drawn on the hyperboloid, sixteen meshes round it at every height
      const NY = [8, 20, 32, 44, 56, 68, 80, 91];
      LMK.frame(
        K,
        NY.map(y =>
          Array.from({ length: 16 }, (_, j) => [
            env(y) * Math.cos((j / 16) * TAU),
            y,
            env(y) * Math.sin((j / 16) * TAU),
          ])
        ),
        RD,
        { pitch: i => (TAU * env((NY[i] + NY[i + 1]) / 2)) / 16, bar: 0.13, mode: LATTICE.x, chord: 0 }
      );
      // the hoops
      for (const y of [22, 36, 50, 62]) {
        const r = env(y) + 0.3;
        LMK.turned(
          K,
          0,
          0,
          y,
          [
            [r - 0.5, 0],
            [r + 0.2, 0],
            [r + 0.2, 0.9],
            [r - 0.5, 0.9],
            [r - 0.5, 0],
          ],
          16,
          RD,
          { caps: 'none', facet: true }
        );
      }
      // the head: decks inside the pipes, red and glass by turns
      const ys = [70, 73.5, 76, 79.5, 82, 85.5, 88, 91];
      K.loft(
        ys.map(y => ({
          pts: Array.from({ length: 16 }, (_, j) => {
            const r = env(y) - 0.7;
            return [r * Math.cos((j / 16) * TAU), y, r * Math.sin((j / 16) * TAU)];
          }),
        })),
        {
          caps: 'both',
          crease: 30,
          cell: i => {
            if (i % 2) K.glass(GLASS.room, 0);
            else K.ink(RD);
          },
        }
      );
      LMK.drum(K, 0, 0, 91, 10.9, 1.2, 16, RD);
      LMK.cone(K, 0, 0, 92.2, 6, 3, 12, WH, { facet: false });
      K.ink(WH).cyl([0, 94, 0], [0, 102, 0], 0.7, 0.5, 6, false);
      K.ink(RD).cyl([0, 102, 0], [0, 108, 0], 0.4, 0.12, 5);
    },
  });

  /* Fukuoka Tower: 234 m; a three-sided prism 24 m a side clad in 8000 half mirrors, decks at 116–123 m, the
     aerial's mast above */
  LMK.def('fukuoka', {
    city: 'Fukuoka|JP',
    title: 'Fukuoka Tower',
    h: 234,
    w: 24,
    build: K => {
      const R = 24 / Math.sqrt(3),
        A = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2],
        tri = (y, k = 1) => A.map(a => [R * k * Math.cos(a), y, R * k * Math.sin(a)]),
        MIR = 0x6f93ad,
        st = [
          [0, 1],
          [112, 1],
          [128, 1],
          [152, 0.2],
        ];
      K.ink(0x4d5c68).loft(
        st.map(([y, k]) => ({ pts: tri(y, k) })),
        { caps: 'front', crease: 1 }
      );
      for (let s = 0; s < 3; s++)
        for (let i = 0; i < 3; i++) {
          const [y0, k0] = st[i],
            [y1, k1] = st[i + 1],
            p0 = tri(y0, k0),
            p1 = tri(y1, k1),
            t = (s + 1) % 3,
            am = (A[s] + A[t]) / 2 + (s === 2 ? Math.PI : 0),
            o = [
              { off: 0.3, pw: 0.9, gap: 0.1, tint: MIR },
              { off: 0.3, pw: 0.92, gap: 0.3, tint: 0x24323c },
              { off: 0.3, pw: 0.84, gap: 0.08, tint: MIR },
            ][i];
          panes(K, p0[t], p0[s], p1[s], p1[t], [Math.cos(am), 0, Math.sin(am)], [28, 4, 4][i], [6, 6, 3][i], o);
        }
      // the mast
      K.ink(0xdcdcd6).cyl([0, 150, 0], [0, 190, 0], 1.7, 1.3, 6, false);
      K.ink(0xc7352a).cyl([0, 190, 0], [0, 212, 0], 1.2, 0.8, 6, false);
      K.ink(0xdcdcd6).cyl([0, 212, 0], [0, 234, 0], 0.7, 0.2, 5);
    },
  });

  /* the Yokohama Landmark Tower: 296.3 m, 70 floors; granite, four corner piers that spread toward the ground, the
     head stepping in */
  LMK.def('yokohama', {
    city: 'Yokohama|JP',
    title: 'the Yokohama Landmark Tower',
    h: 296.3,
    w: 82,
    build: K => {
      const GR = 0xcdc6b8,
        G2 = 0xbdb6a8,
        TINT = 0x2b3842,
        PW = 13,
        prof = [
          [0, 41],
          [14, 38],
          [34, 35.4],
          [62, 33.4],
          [110, 32],
          [246, 30],
        ];
      K.ink(G2).loft(
        prof.map(([y, hw]) => ({ pts: sq(hw - 3, y) })),
        { caps: 'front', crease: 25 }
      );
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          K.ink(GR).loft(
            [...prof, [254, 27]].map(([y, hw], i) => ({
              pts: sq(i === 6 ? 3 : PW / 2, y, i === 6 ? 3 : PW / 2, sx * (hw - PW / 2), sz * (hw - PW / 2)),
            })),
            { caps: 'front', crease: 25 }
          );
      three(K, () => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [y0, h0] = prof[i],
            [y1, h1] = prof[i + 1],
            rows = Math.max(1, Math.round((y1 - y0) / 11.5)),
            p = (x, y, h) => [x, y, h];
          // the wall between the piers
          panes(
            K,
            p(-(h0 - PW), y0, h0 - 3),
            p(h0 - PW, y0, h0 - 3),
            p(h1 - PW, y1, h1 - 3),
            p(-(h1 - PW), y1, h1 - 3),
            [0, 0, 1],
            rows,
            8,
            { tint: TINT, pw: 0.7, gap: 0.22 }
          );
          // a pier's own windows
          for (const s of [-1, 1])
            panes(
              K,
              p(s * (h0 - PW / 2) - 4.4, y0, h0),
              p(s * (h0 - PW / 2) + 4.4, y0, h0),
              p(s * (h1 - PW / 2) + 4.4, y1, h1),
              p(s * (h1 - PW / 2) - 4.4, y1, h1),
              [0, 0, 1],
              rows,
              2,
              { tint: TINT, pw: 0.5, gap: 0.3 }
            );
        }
      });
      // the head steps in
      for (const [w, y0, y1] of [
        [53, 246, 268],
        [46, 268, 284],
        [37, 284, 294],
      ]) {
        const b = box(0, 0, w, w);
        LMK.mass(K, b, y0, y1, GR);
        LMK.curtain(K, b, 'flr', y0 + 2, y1 - 2, Math.round(w / 6), 9, { tint: TINT, off: 0.3 });
      }
      LMK.mass(K, box(0, 0, 24, 24), 294, 296.3, G2);
    },
  });

  /* N Seoul Tower on Namsan: the tower 236.7 m (135.7 m of shaft and decks, an aerial of 101 m) on a hill some
     210 m over the city */
  LMK.def('seoul', {
    city: 'Seoul|KR',
    title: 'N Seoul Tower on Namsan',
    h: 446.7,
    w: 1310,
    build: K => {
      const HY = 210,
        CO = 0xdcdad2,
        RD = 0xc5392c;
      LMK.hill(
        K,
        0,
        0,
        640,
        420,
        [
          [1, 0],
          [0.84, 45],
          [0.62, 110],
          [0.4, 165],
          [0.2, 198],
          [0.07, HY],
          [0.065, HY + 0.2],
        ],
        0x40693c,
        { n: 18, rough: 0.1 }
      );
      LMK.drum(K, 0, 0, HY, 24, 9, 12, 0xb8b5aa);
      LMK.glazed(K, 0, 0, HY + 2, HY + 8, 24, 24, 12, 6, { off: 0.5, a0: 0, a1: Math.PI });
      LMK.drum(K, 0, 0, HY + 9, 6.2, 96, 12, CO, { r1: 5.2 });
      // the decks
      LMK.turned(
        K,
        0,
        0,
        HY + 104,
        [
          [5.2, 0],
          [12.6, 6],
          [13.6, 7],
          [13.6, 13],
          [11.6, 13.4],
          [11.6, 17],
          [14.6, 19],
          [14.6, 25.5],
          [10, 28],
          [5, 31.7],
        ],
        20,
        CO
      );
      LMK.glazed(K, 0, 0, HY + 112, HY + 116.5, 13.6, 13.6, 20, 4.5, { off: 0.5, pw: 0.86 });
      LMK.glazed(K, 0, 0, HY + 124, HY + 129, 14.6, 14.6, 20, 5, { off: 0.5, pw: 0.86 });
      // the aerial, red and white
      [
        [135.7, 160, 3.2, 2.7, RD],
        [160, 182, 2.7, 2.2, 0xf0eee6],
        [182, 202, 2.2, 1.7, RD],
        [202, 220, 1.7, 1.2, 0xf0eee6],
        [220, 236.7, 1.2, 0.3, RD],
      ].forEach(([y0, y1, r0, r1, c]) => K.ink(c).cyl([0, HY + y0, 0], [0, HY + y1, 0], r0, r1, 6));
    },
  });

  /* the Yasaka Pagoda (Hokan-ji), Kyoto: 46 m, five storeys of dark wood 6.4 m square at the foot, grey tiles, a
     bronze finial of nine rings */
  LMK.def('kyoto', {
    city: 'Kyoto|JP',
    title: 'the Yasaka Pagoda',
    h: 46,
    w: 14.4,
    build: K => {
      const WD = 0x4f3c2e,
        DK = 0x3a2c22,
        PL = 0xd9d2c0,
        RF = [0x54585b, 0.45, RIB.x, 0.4],
        BZ = 0x4c5a50,
        S = [
          [6.4, 6.2, 7.1],
          [5.9, 3.9, 6.7],
          [5.4, 3.8, 6.3],
          [4.9, 3.7, 5.9],
          [4.4, 3.6, 5.5],
        ];
      LMK.mass(K, box(0, 0, 9.4, 9.4), 0, 1.2, 0x8d887e);
      let y = 1.2;
      S.forEach(([w, hh, X], i) => {
        const b = box(0, 0, w, w),
          n = S[i + 1];
        B.walls(K, b, y, y + hh, WD);
        // a balcony's rail, the plaster between the posts, the brackets under the eaves
        if (i) B.band(K, box(0, 0, w + 1.5, w + 1.5), y + 0.2, 0.75, DK, 0);
        three(K, () => {
          for (const x of [-w / 3, 0, w / 3])
            K.ink(x ? PL : DK).rect(x - w / 9, y + (i ? 1.1 : 0.6), x + w / 9, y + hh - 1.1, w / 2 + 0.15);
        });
        B.band(K, b, y + hh - 0.9, 0.9, DK, 0.9);
        y += hh;
        eave(K, y, X, X, n ? n[0] / 2 : 0.3, n ? n[0] / 2 : 0.3, n ? 1.5 : 4.6, RF, { up: 0.8 });
        y += n ? 1.5 : 4.6;
      });
      // the finial: its base, the nine rings, the flame
      K.ink(BZ, KIND.metal).slab(-0.9, 0.9, y - 0.6, y + 0.5, -0.9, 0.9);
      LMK.ball(K, 0, y + 1, 0, 0.8, null, 8, 4);
      K.ink(BZ).cyl([0, y + 1, 0], [0, 46, 0], 0.16, 0.06, 5);
      K.ribs(BZ, 0.8, RIB.y, 1).cyl([0, y + 2.2, 0], [0, y + 9.4, 0], 0.95, 0.5, 8, true);
      LMK.ball(K, 0, y + 10.6, 0, 0.5, BZ, 6, 4);
    },
  });

  /* Nagoya Castle: the great keep 36.1 m on a stone base of 12.5 m — five storeys (the first 33.5 × 29.5 m), white
     walls, roofs of green copper, two golden fish on the ridge — and the small keep joined to it by a walled bridge */
  LMK.def('nagoya', {
    city: 'Nagoya|JP',
    title: 'Nagoya Castle',
    h: 48.6,
    w: 94.4,
    budget: 6000,
    build: K => {
      const C = { wall: 0xedeade, roof: [0x6c9c88, 0.7, RIB.x, 0.4], trim: 0xd2a93c, gold: 0xdcae38 },
        ST = [0x8b857a, 1.5, RIB.y, 0.7];
      K.at([24, 0, 0], () => {
        stone(K, 0, 0, 18.4, 16.4, 0, 12.5, 5, ST);
        keep(
          K,
          12.5,
          [
            [33.5, 29.5, 5.2],
            [
              32.3,
              28.3,
              4.4,
              [
                ['f', 'tri', 4.4, -7.5],
                ['f', 'tri', 4.4, 7.5],
                ['l', 'tri', 5.6],
                ['r', 'tri', 5.6],
              ],
            ],
            [
              25.6,
              21.7,
              4.4,
              [
                ['f', 'tri', 6],
                ['l', 'curve', 4],
                ['r', 'curve', 4],
              ],
            ],
            [
              19.7,
              15.8,
              4,
              [
                ['f', 'curve', 4.2],
                ['l', 'tri', 3.6],
                ['r', 'tri', 3.6],
              ],
            ],
            [15.8, 11.8, 4],
          ],
          C,
          { top: 5.4, fish: 1.5 }
        );
      });
      K.at([-33, 0, 2], () => {
        stone(K, 0, 0, 10.6, 9.4, 0, 9, 3.2, ST);
        keep(
          K,
          9,
          [
            [18.4, 16, 4.6, [['f', 'tri', 4]]],
            [13.8, 11.4, 4.2],
          ],
          C,
          { top: 4.2, fish: 0.9 }
        );
      });
      // the bridge between them, walled
      stone(K, -7, 2, 16, 4.4, 0, 8.4, 1.6, ST);
      B.walls(K, box(-7, 2, 32, 7), 8.4, 11, C.wall);
      B.roof(K, box(-7, 2, 32, 7), 11, P.gable(1.6), C.roof, { ov: 0.8, ridge: 'x' });
    },
  });

  /* Himeji Castle: the great keep 31.5 m on a stone base of 14.85 m, all white, five roofs with bowed and pointed
     gables; the west and north-west small keeps and the galleries that join them */
  LMK.def('himeji', {
    city: 'Himeji|JP',
    title: 'Himeji Castle',
    h: 46.4,
    w: 68.4,
    budget: 7000,
    build: K => {
      const C = { wall: 0xf2f0e7, roof: [0x8e9496, 0.6, RIB.x, 0.35], trim: 0xf2f0e7 },
        ST = [0x938c80, 1.4, RIB.y, 0.7],
        small = (x, z, y0, T) =>
          K.at([x, 0, z], () => {
            stone(K, 0, 0, T[0][0] / 2 + 0.8, T[0][1] / 2 + 0.8, 0, y0, 2.4, ST);
            keep(K, y0, T, C, { ov: 1.5, gap: 1.4, rise: 1.8, top: 3.2, fish: 0.6 });
          });
      K.at([15, 0, 0], () => {
        stone(K, 0, 0, 13.8, 10.8, 0, 14.85, 5.5, ST);
        keep(
          K,
          14.85,
          [
            [26, 20, 4.6],
            [
              24.6,
              18.6,
              4.1,
              [
                ['f', 'curve', 3.4],
                ['l', 'tri', 6.4],
                ['r', 'tri', 6.4],
              ],
            ],
            [
              21,
              15.4,
              3.9,
              [
                ['f', 'tri', 3.6, -5],
                ['f', 'tri', 3.6, 5],
              ],
            ],
            [
              17,
              12,
              3.7,
              [
                ['f', 'curve', 4.6],
                ['l', 'tri', 3.2],
                ['r', 'tri', 3.2],
              ],
            ],
            [14.4, 9.8, 3.8],
          ],
          C,
          { ov: 1.9, gap: 1.6, rise: 2.1, top: 4.2, fish: 0.75 }
        );
      });
      small(-25, 3, 9.5, [
        [11, 9.6, 3.5],
        [9.6, 8.2, 3.1, [['f', 'curve', 2.2]]],
        [8, 6.6, 3.2],
      ]);
      small(-24, -24, 10, [
        [12, 10.4, 3.8],
        [10.4, 8.8, 3.3, [['f', 'tri', 2.4]]],
        [8.8, 7.2, 3.4],
      ]);
      // the galleries on their walls
      for (const b of [box(-8.5, 3, 22, 6.4), box(-25, -10.5, 6.4, 18)]) {
        stone(K, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2 + 0.6, (b[3] - b[2]) / 2 + 0.6, 0, 9, 2, ST);
        B.walls(K, b, 9, 14.6, C.wall);
        wins(K, b, 'fl', 10.2, 14.6, 2, 6, 0.9, 1.1, { side: 6 });
        B.roof(K, b, 14.6, P.sweep(2.2, 0.3), C.roof, { ov: 1.1 });
      }
    },
  });

  /* Kumamoto Castle: the great keep 30.3 m over its stone base (three roofs, six floors, black boards under white
     plaster, great gables turn about from roof to roof), the small keep of 19 m beside it; bases that curve out */
  LMK.def('kumamoto', {
    city: 'Kumamoto|JP',
    title: 'Kumamoto Castle',
    h: 41.3,
    w: 63,
    budget: 6000,
    build: K => {
      const WH = 0xe9e6da,
        C = { wall: 0x2b2825, gable: WH, roof: [0x4d5154, 0.6, RIB.x, 0.4], trim: 0x2b2825 },
        ST = [0x7f796e, 1.3, RIB.y, 0.7],
        // two floors a storey: black boards below, white plaster above, a row of windows in each
        dress = floors => (b, y, h, i, last) => {
          const fh = h / floors;
          for (let f = 0; f < floors; f++) {
            const y0 = y + f * fh;
            B.band(K, b, y0 + fh * 0.58, fh * 0.42, WH, 0.2);
            wins(
              K,
              b,
              'flr',
              y0 + fh * 0.18,
              y0 + fh * 0.9,
              1,
              Math.round((b[1] - b[0]) / 2.6),
              last && f ? 1.6 : 1,
              last && f ? 1.5 : 1.1,
              { off: last && f ? 0.45 : 0.2, side: Math.round((b[3] - b[2]) / 2.6) }
            );
          }
          if (last) B.band(K, b, y + fh - 0.1, 0.5, 0x2b2825, 1);
        },
        o = { ov: 2.2, gap: 2.2, rise: 2.8 };
      K.at([-9, 0, 0], () => {
        stone(K, 0, 0, 12.4, 10.6, 0, 11, 7, ST);
        // (the gables' walls are white: the keep's own colour is its boards')
        const T = [
          [
            26.4,
            22.6,
            7.6,
            [
              ['f', 'tri', 8.2],
              ['l', 'tri', 4],
              ['r', 'tri', 4],
            ],
          ],
          [
            19,
            16,
            6.6,
            [
              ['f', 'tri', 3.6],
              ['l', 'tri', 6],
              ['r', 'tri', 6],
            ],
          ],
          [13, 11, 5.4],
        ];
        keep(K, 11, T, C, { ...o, top: 5.2, fish: 0.9, ridge: 'z', dress: dress(2) });
      });
      K.at([21, 0, -3], () => {
        stone(K, 0, 0, 8.6, 7.4, 0, 8.5, 4.6, ST);
        keep(
          K,
          8.5,
          [
            [
              18,
              15.6,
              7,
              [
                ['f', 'tri', 4.6],
                ['r', 'tri', 4],
              ],
            ],
            [11.4, 9.6, 5],
          ],
          C,
          { ...o, top: 4.4, fish: 0.7, dress: dress(2) }
        );
      });
    },
  });

  /* the Great Buddha Hall of Todai-ji, Nara: 57 m wide, 50.5 m deep, 48.7 m high; two roofs, the lower broken by
     a bowed gable over the doors, golden horns on the ridge */
  LMK.def('nara-shi', {
    city: 'Nara-shi|JP',
    title: 'the Great Buddha Hall of Todai-ji',
    h: 48.7,
    w: 67,
    build: K => {
      const WH = 0xe8e2d2,
        WD = 0x55402f,
        RD = 0x6b3024,
        RF = [0x5c6063, 0.9, RIB.x, 0.45],
        GD = 0xd8ab3a,
        lo = box(0, 0, 57, 50.5),
        up = box(0, 0, 44, 37.5);
      LMK.mass(K, box(0, 0, 63, 56.5), 0, 2, 0x9a958a);
      B.steps(K, -9, 9, 28.25, 0, 2, 0x8a857a);
      B.walls(K, lo, 2, 15, WH);
      // posts and beams: seven bays, doors in the middle three
      for (const s of 'flr')
        B.face(K, lo, s, W => {
          const n = s === 'f' ? 7 : 6,
            bay = W / n;
          for (let i = 0; i <= n; i++)
            K.ink(WD).slab(-W / 2 + i * bay - 0.55, -W / 2 + i * bay + 0.55, 2, 15, 0, 0.3, { skip: '-y' });
          K.ink(WD).slab(-W / 2, W / 2, 13.6, 15, 0, 0.5);
          K.slab(-W / 2, W / 2, 8.6, 9.5, 0, 0.3);
          for (let i = 0; i < n; i++)
            if (s === 'f' && Math.abs(i - 3) < 2)
              K.ink(RD).rect(-W / 2 + i * bay + 1.1, 2, -W / 2 + (i + 1) * bay - 1.1, 8.6, 0.16);
        });
      eave(K, 15, 33.5, 30.2, 22, 18.75, 5.6, RF, { up: 0.9 });
      // the bowed gable in the lower roof, a window under it
      gab(K, 0, 15.6, 29.6, 19, 6.4, 4.2, WH, RF, { curve: true });
      K.ink(WD).rect(-2.6, 16, 2.6, 18.6, 29.8);
      B.walls(K, up, 19, 28, WH);
      for (const s of 'flr')
        B.face(K, up, s, W => {
          const n = s === 'f' ? 7 : 6,
            bay = W / n;
          for (let i = 0; i <= n; i++)
            K.ink(WD).slab(-W / 2 + i * bay - 0.45, -W / 2 + i * bay + 0.45, 19, 28, 0, 0.3, { skip: '-y' });
          K.ink(WD).slab(-W / 2, W / 2, 26, 28, 0, 0.8);
        });
      // the great hipped roof: its ridge a quarter of its eaves
      eave(K, 28, 29, 25.5, 7.4, 0.2, 18.4, RF, {
        up: 1.2,
        prof: [
          [0, 0],
          [0.2, 0.09],
          [0.45, 0.28],
          [0.7, 0.56],
          [0.88, 0.82],
          [1, 1],
        ],
      });
      K.ink(0x4a4e51).slab(-7.6, 7.6, 46, 47, -0.6, 0.6);
      for (const s of [-1, 1])
        K.ink(GD, KIND.metal).slab(s * 7.2 - 0.7, s * 7.2 + 0.7, 46.6, 48.7, -0.5, 0.5, { t: [0.4, 0.2] });
    },
  });

  /* the Ryugyong Hotel, Pyongyang: 330 m, 105 floors; three wings 100 m long and 18 m thick whose edges lean in at
     75° to a cone of eight floors 40 m across, all in glass */
  LMK.def('pyongyang', {
    city: 'Pyongyang|KP',
    title: 'the Ryugyong Hotel',
    h: 330,
    w: 182,
    budget: 5000,
    build: K => {
      const BL = 0x6b8ea7,
        TINT = 0x34617e,
        L = 100,
        T = 9,
        YT = 290,
        XT = 22,
        N = 20,
        edge = y => L + ((XT - L) * y) / YT,
        o = { tint: TINT, gap: 0.3, pw: 0.86, off: 0.3 };
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, -Math.PI / 2 - (k * TAU) / 3], () => {
          K.ink(BL).plate(
            [
              [0, 0],
              [L, 0],
              [XT, YT],
              [0, YT],
            ],
            -T,
            T
          );
          for (let r = 0; r < N; r++) {
            const y0 = 3 + (r * (YT - 5)) / N,
              y1 = 3 + ((r + 1) * (YT - 5)) / N,
              e0 = edge(y0),
              e1 = edge(y1);
            for (const s of [-1, 1])
              panes(
                K,
                [6, y0, s * T],
                [e0 - 2.5, y0, s * T],
                [e1 - 2.5, y1, s * T],
                [6, y1, s * T],
                [0, 0, s],
                1,
                Math.max(1, Math.round((e0 - 8) / 9)),
                o
              );
            panes(K, [e0, y0, T - 1], [e0, y0, 1 - T], [e1, y1, 1 - T], [e1, y1, T - 1], [1, 0.27, 0], 1, 2, o);
          }
        });
      // the cone of the head, a ring a floor
      for (let i = 0; i < 8; i++) {
        const r = 21 - i * 1.7,
          y = YT + i * 4.2;
        LMK.drum(K, 0, 0, y, r, 4.2, 16, BL);
        LMK.glazed(K, 0, 0, y + 0.8, y + 3.6, r * Math.cos(Math.PI / 16), r * Math.cos(Math.PI / 16), 16, 3, {
          tint: TINT,
          off: 0.4,
          pw: 0.86,
          a0: -Math.PI / 16,
          a1: TAU - Math.PI / 16,
        });
      }
      LMK.cone(K, 0, 0, YT + 33.6, 6, 6.4, 8, 0x9aa9b4);
    },
  });

  /* Landmark 72 (Keangnam Hanoi Landmark Tower): the tower of dark blue glass — 72 storeys, 336 m to its top
     floor, 350 m with its mast — whose head steps in twice and ends in two prongs with a notch between them,
     white piers up its corners; beside it, side by side, the two towers of flats — 48 storeys, 212 m — in the
     same glass, their heads stepped and notched alike; all three on one podium of five storeys. The towers' plans
     are judged from photographs: 62 × 44 m and 58 × 34 m */
  LMK.def('hanoi', {
    city: 'Hanoi|VN',
    title: 'Landmark 72',
    h: 350,
    w: 248.6,
    build: K => {
      const DB = 0x4f6f90,
        LB = 0x9fb2c2,
        WH = 0xe6eaec,
        GY = 0xc4c7c8,
        TINT = 0x1b3d6a,
        G = { tint: TINT, pw: 0.88, gap: 0.24, off: 0.3 },
        pod = box(0, 4, 248, 80);
      /* a tower about (x, z): a body w × d from the podium to y1, a head that steps in at y2 and y3 and ends in
         two prongs at y4; `col` what is between the bands of glass, n bays across the front and m across an end,
         piers up the corners and either side of the middle bay */
      const tower = (x, z, w, d, y1, y2, y3, y4, col, n, m) => {
        const b = box(x, z, w, d),
          b2 = box(x, z, w * 0.8, d * 0.86),
          b3 = box(x, z, w * 0.58, d * 0.72),
          pw = w * 0.2;
        LMK.mass(K, b, 24, y1, col);
        LMK.curtain(K, b, 'flr', 26, y1 - 2, n, 7.6, { ...G, side: m });
        LMK.mass(K, b2, y1, y2, col);
        LMK.curtain(K, b2, 'flr', y1 + 1.5, y2 - 1.5, n - 1, 7.6, { ...G, side: m - 1 });
        LMK.mass(K, b3, y2, y3, col);
        LMK.curtain(K, b3, 'flr', y2 + 1.5, y3 - 1.5, n - 2, 7.6, { ...G, side: m - 1 });
        for (const s of [-1, 1]) {
          const p = box(x + s * (w * 0.29 - pw / 2 - 1), z, pw, d * 0.6);
          LMK.mass(K, p, y3, y4, col);
          LMK.curtain(K, p, 'flr', y3 + 1, y4 - 1, 1, 7.6, { ...G, side: 2 });
        }
        // the lines up it: a pier at every corner — it stands over the body's roof —, two up the middle of the front
        K.ink(WH);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1])
            K.slab(
              x + sx * (w / 2 - 0.9) - 1.7,
              x + sx * (w / 2 - 0.9) + 1.7,
              24,
              y1 + 5,
              z + sz * (d / 2 - 0.9) - 1.7,
              z + sz * (d / 2 - 0.9) + 1.7
            );
          K.slab(x + sx * w * 0.1 - 0.8, x + sx * w * 0.1 + 0.8, 24, y1 + 2.4, z + d / 2 - 0.4, z + d / 2 + 1);
        }
        for (const [bb, y] of [
          [b, y1],
          [b2, y2],
          [b3, y3],
        ])
          B.band(K, bb, y - 1.2, 1.4, WH, 0.5);
      };
      LMK.mass(K, pod, 0, 24, GY);
      LMK.curtain(K, pod, 'flr', 3, 22, 20, 6.3, { tint: 0x27415c, pw: 0.9, gap: 0.3, off: 0.3, side: 6 });
      tower(88, 6, 62, 44, 292, 312, 326, 336, DB, 5, 3);
      K.ink(WH, KIND.metal).cyl([88, 326, 6], [88, 350, 6], 1, 0.3, 6);
      for (const x of [-24, -94]) tower(x, -4, 58, 34, 190, 200, 206, 212, LB, 4, 3);
    },
  });

  /* the Bitexco Financial Tower, Ho Chi Minh City: 262.5 m, 68 floors, a lotus bud of glass — swelling a little
     above the foot, drawn to an edge at the top — with a helipad 22 m across standing out of its side at 191 m */
  LMK.def('ho-chi-minh-city', {
    city: 'Ho Chi Minh City|VN',
    title: 'the Bitexco Financial Tower',
    h: 262.5,
    w: 72,
    build: K => {
      const TINT = 0x3a6c86,
        FR = 0x9fb4bd,
        A = [
          [0, 21],
          [30, 24],
          [70, 26],
          [120, 25.4],
          [170, 23],
          [200, 20],
          [225, 15],
          [245, 9],
          [256, 4.4],
        ],
        Z = [
          [0, 16],
          [30, 18],
          [70, 19.5],
          [120, 19],
          [170, 17],
          [200, 14.5],
          [225, 10.5],
          [245, 6],
          [256, 2.6],
        ],
        ys = [];
      for (let y = 0; y < 250; y += 9) ys.push(y, y + 7.6);
      ys.push(256);
      K.at([-10, 0, 0], () => {
        K.loft(
          ys.map(y => ({
            pts: Array.from({ length: 16 }, (_, j) => [
              read(A, y) * Math.cos(((j + 0.5) / 16) * TAU),
              y,
              read(Z, y) * Math.sin(((j + 0.5) / 16) * TAU),
            ]),
          })),
          {
            caps: 'front',
            crease: 30,
            cell: i => {
              if (i % 2) K.ink(FR);
              else K.glass(GLASS.room, 0, TINT);
            },
          }
        );
        K.ink(0xc9d2d6, KIND.metal).cyl([0, 255, 0], [0, 262.5, 0], 1.2, 0.2, 6);
        // the helipad on its arm
        K.ink(0xb9c0c2).slab(12, 30, 185.5, 189, -4.5, 4.5);
        LMK.drum(K, 35, 0, 189, 11, 1.6, 16, 0xd3d6d4);
      });
    },
  });

  /* the Petronas Towers, Kuala Lumpur: 451.9 m, 88 floors; each 46.2 m across, stepping in at floors 60, 72, 82,
     85 and 88 under a pinnacle of 73.5 m; a smaller round tower of 44 floors against each; the bridge 58.4 m long
     at floors 41–42, 170 m up, on two pairs of legs */
  LMK.def('kuala-lumpur', {
    city: 'Kuala Lumpur|MY',
    title: 'the Petronas Towers',
    h: 451.9,
    w: 180,
    budget: 7000,
    build: K => {
      const SS = 0xb7bfc6,
        TINT = 0x39505f,
        CX = 52.3,
        g = { tint: TINT, off: 0.75, pw: 0.84, gap: 0.42 },
        // the glass of the sides one sees: k faces of n
        glaze = (x, z, y0, y1, r, n, k) =>
          LMK.glazed(K, x, z, y0, y1, r * Math.cos(Math.PI / n), r * Math.cos(Math.PI / n), k, 8, {
            ...g,
            a0: Math.PI / 2 - (k / n) * Math.PI,
            a1: Math.PI / 2 + (k / n) * Math.PI,
          });
      LMK.mass(K, box(0, 8, 124, 50), 0, 20, 0xaab1b6);
      LMK.curtain(K, box(0, 8, 124, 50), 'f', 3, 18, 14, 7.5, { tint: TINT, off: 0.5 });
      for (const s of [-1, 1]) {
        const x = s * CX;
        for (const [y0, y1, r] of [
          [0, 240, 23.1],
          [240, 290, 21],
          [290, 330, 18.4],
          [330, 345, 15.4],
          [345, 360, 12.4],
        ]) {
          LMK.drum(K, x, 0, y0, r, y1 - y0, 16, SS);
          glaze(x, 0, y0 + 1, y1 - 1, r, 16, 12);
        }
        LMK.drum(K, x, 0, 360, 9.6, 18.6, 12, SS, { r1: 5.2 });
        // the pinnacle: its rings, the ball, the needle
        K.ink(0xc6ccd1, KIND.metal).cyl([x, 378.6, 0], [x, 432, 0], 3.1, 1, 8, false);
        for (const y of [386, 395, 404, 413])
          K.cyl([x, y, 0], [x, y + 1.6, 0], 3.6 - (y - 386) * 0.05, 3.5 - (y - 386) * 0.05, 8);
        LMK.ball(K, x, 433.5, 0, 2.2, null, 8, 5);
        K.cyl([x, 435, 0], [x, 451.9, 0], 0.6, 0.12, 5);
        // the smaller tower against it
        LMK.drum(K, x + s * 26, -5, 0, 11.5, 168, 12, SS);
        LMK.drum(K, x + s * 26, -5, 168, 9, 8, 12, SS, { r1: 6 });
        glaze(x + s * 26, -5, 1, 167, 11.5, 12, 8);
        // a leg of the bridge
        for (const z of [-3, 3]) K.ink(SS).cyl([s * 29.6, 118, z], [s * 2, 169, z * 0.6], 1.1, 1.1, 6, false);
      }
      K.ink(SS).slab(-30.4, 30.4, 169, 178, -3, 3);
      K.glass(GLASS.room, 0, TINT).rect(-29, 171, 29, 176.4, 3.5);
      K.ink(SS).slab(-2.6, 2.6, 165, 169, -3.4, 3.4);
    },
  });

  /* Marina Bay Sands, Singapore: three towers of 55 floors, 194 m, each two slabs that lean together — the one
     behind spreading at the foot —, and across them the SkyPark, 340 m long and 38 wide, 67 m of it hanging out
     past the north tower; 207 m to its top */
  LMK.def('singapore', {
    city: 'Singapore|SG',
    title: 'Marina Bay Sands',
    h: 207,
    w: 340,
    budget: 5000,
    build: K => {
      const FR = 0xa3aeb3,
        WH = 0xdcdedd,
        TINT = 0x4f6c7c,
        HW = 39;
      K.at([29, 0, 0], () => {
        for (const c of [-93, 0, 93]) {
          // the slab one sees, upright; the one behind it, leaning in from a spread foot
          const f = [c - HW, c + HW, -1, 11];
          LMK.mass(K, f, 0, 194, FR);
          LMK.curtain(K, f, 'f', 4, 192, 13, 6.3, { tint: TINT, pw: 0.9, gap: 0.3, off: 0.3 });
          LMK.curtain(K, f, 'lr', 4, 192, 1, 12.5, { tint: TINT, pw: 0.5, gap: 0.2, off: 0.3, side: 1 });
          const lean = (y, k) => -6 - (c < 0 ? 30 : c > 0 ? 22 : 26) * Math.max(0, (110 - y) / 110) ** 1.7 + k * 5;
          K.ink(WH).loft(
            [0, 20, 42, 66, 90, 110, 194].map(y => ({
              pts: [
                [c - HW, y, lean(y, -1)],
                [c + HW, y, lean(y, -1)],
                [c + HW, y, lean(y, 1)],
                [c - HW, y, lean(y, 1)],
              ],
            })),
            { caps: 'front', crease: 30 }
          );
        }
        // the SkyPark: a hull laid across the three, its north end in the air
        const hull = k => [
          [194 + (1 - k) * 2.5, -12 * k],
          [197.6, -19 * k],
          [200.6, -19 * k],
          [200.6, 19 * k],
          [197.6, 19 * k],
          [194 + (1 - k) * 2.5, 12 * k],
        ];
        K.ink(WH).loft(
          [
            [-199, 0.12],
            [-193, 0.5],
            [-178, 0.82],
            [-150, 1],
            [108, 1],
            [128, 0.82],
            [138, 0.5],
            [141, 0.15],
          ].map(([x, k]) => ({ x, ring: hull(k) })),
          { caps: 'both', crease: 30 }
        );
        // its trees
        for (let i = 0; i < 9; i++) {
          const x = -150 + i * 30 + (i % 2) * 6;
          K.ink(i % 3 ? 0x4c7a42 : 0x5d8a4c).slab(
            x - 9,
            x + 9,
            200.6,
            207 - (i % 2),
            -9 + (i % 3) * 3,
            5 + (i % 3) * 3,
            { t: [3, 3] }
          );
        }
      });
    },
  });

  /* the National Monument (Monas), Jakarta: 132 m — a marble shaft of 117.7 m rising out of a cup 45 m square and
     17 m high, a deck 11 m square at 115 m, a gilded flame of 14 m */
  LMK.def('jakarta', {
    city: 'Jakarta|ID',
    title: 'the National Monument',
    h: 132,
    w: 45,
    build: K => {
      const MB = 0xe7e3d8,
        SH = 0xcfcabd,
        GD = 0xe0a832;
      // the foot and the cup that opens over it
      K.ink(MB).loft(
        [
          [0, 15],
          [4, 13.4],
          [7.5, 12.6],
          [10, 14],
          [12.5, 17.6],
          [14.6, 22.5],
          [17, 22.5],
        ].map(([y, hw]) => ({ pts: sq(hw, y) })),
        { caps: 'front', crease: 25 }
      );
      four(K, () => LMK.hole(K, 0, 0, 7, 4.6, null, 15.3, 0x5a564e));
      // the shaft: it spreads into the cup's floor
      K.ink(MB).loft(
        [
          [17, 8.6],
          [20, 6.6],
          [25, 5.4],
          [34, 4.7],
          [114, 2.7],
        ].map(([y, hw]) => ({ pts: sq(hw, y) })),
        { caps: 'front', crease: 25 }
      );
      K.ink(MB).slab(-5.5, 5.5, 114, 115.4, -5.5, 5.5);
      K.ink(SH).slab(-5.5, 5.5, 115.4, 116.6, -5.5, 5.5);
      K.ink(0x4a4a48, KIND.dark).slab(-4.6, 4.6, 116.6, 117.2, -4.6, 4.6);
      // the flame on its bowl
      K.ink(GD, KIND.metal);
      LMK.turned(
        K,
        0,
        0,
        117.2,
        [
          [1.6, 0],
          [3.2, 0.8],
          [3.2, 1.2],
          [2.2, 1.6],
          [3, 3.6],
          [3.1, 5.6],
          [2.5, 8.4],
          [1.5, 11.4],
          [0.5, 13.6],
          [0, 14.8],
        ],
        10,
        null
      );
    },
  });

  /* the Gwangan Bridge, Busan: the hung part 900 m (200 + 500 + 200), towers 116.5 m, two decks in a truss 11 m
     deep some 33 m over the water; a truss span more at each end */
  LMK.def('busan', {
    city: 'Busan|KR',
    title: 'the Gwangan Bridge',
    h: 116.5,
    w: 1150,
    build: K => {
      const ST = 0xdde1e4,
        CON = 0xa9a79f,
        Y0 = 33,
        Y1 = 44,
        ZT = 13.5;
      for (const s of [-1, 1]) {
        const x = s * 250,
          xa = s * 450;
        K.ink(CON).slab(x - 9, x + 9, 0, 10, -22, 22, { skip: '-y' });
        for (const z of [-ZT, ZT]) K.ink(ST).slab(x - 3.4, x + 3.4, 10, 116.5, z - 2.8, z + 2.8, { t: [0.8, 0.6] });
        for (const [y, h] of [
          [22, 6],
          [72, 5],
          [105, 7],
        ])
          K.ink(ST).slab(x - 2.6, x + 2.6, y, y + h, -ZT, ZT);
        // the pier the cables come down to, a pier of the approach
        K.ink(CON).slab(xa - 10, xa + 10, 0, Y1 + 3, -17, 17, { skip: '-y', t: [2, 2] });
        K.ink(CON).slab(s * 570 - 3, s * 570 + 3, 0, Y0, -12, 12, { skip: '-y' });
        for (const z of [-ZT, ZT]) LMK.cable(K, [x, 116, z], [xa, Y1 + 3, z], 14, ST, { n: 8, r: 0.6, deck: Y1 });
      }
      for (const z of [-ZT, ZT]) LMK.cable(K, [-250, 116, z], [250, 116, z], 66, ST, { n: 20, r: 0.6, deck: Y1 });
      K.ink(0x8e959a).slab(-575, 575, Y1 - 0.9, Y1 + 0.7, -ZT - 1, ZT + 1);
      K.slab(-575, 575, Y0 - 0.9, Y0 + 0.5, -ZT, ZT);
      for (const s of [-1, 1])
        LMK.web(K, [-575, Y0, s * ZT], [575, Y0, s * ZT], [575, Y1, s * ZT], [-575, Y1, s * ZT], [0, 0, s], ST, {
          pitch: 11,
          bar: 0.12,
          mode: LATTICE.panel,
        });
    },
  });

  /* the Dragon Bridge, Da Nang: 666 m long, 37.5 m wide, the deck 7 m clear of the river; a dragon of yellow steel
     tubes runs down its middle — three arches (the middle span 200 m), the tail at one end, the head at the other.
     The arches' height (some 30 m over the deck) is judged from photographs */
  LMK.def('da-nang', {
    city: 'Da Nang|VN',
    title: 'the Dragon Bridge',
    h: 43,
    w: 666,
    build: K => {
      const YE = 0xf0c21c,
        OR = 0xdf7d1e,
        CON = 0xb5b2a8,
        YD = 10.5,
        P0 = YD - 2,
        pts = [],
        R = [],
        add = (x, y, r) => {
          pts.push([x, y, 0]);
          R.push(r);
        };
      K.ink(0x9c9a94).slab(-333, 333, YD - 2.2, YD, -18.75, 18.75);
      for (const x of [-296, -232, -104, 96, 224, 296])
        K.ink(CON).slab(x - 3, x + 3, 0, YD - 2.2, -14, 14, { skip: '-y', t: [0.6, 3] });
      for (const s of [-1, 1]) K.ink(CON).slab(s * 329 - 4, s * 329 + 4, 0, YD - 2.2, -18.75, 18.75, { skip: '-y' });
      // the body: the tail, three arches that dive into the deck at the piers, the neck
      for (const [x, y, r] of [
        [-304, 27, 0.5],
        [-298, 21.5, 0.9],
        [-290, 16.5, 1.3],
        [-279, 13.4, 1.6],
        [-264, 11.6, 1.9],
        [-247, 10, 2.1],
      ])
        add(x, y, r);
      for (const [a, b, H] of [
        [-232, -104, 22],
        [-104, 96, 30],
        [96, 224, 22],
      ]) {
        const n = Math.round((b - a) / 12.8);
        for (let i = 0; i < n; i++) {
          const y = P0 + (H + 2) * Math.sin((Math.PI * i) / n),
            x = a + ((b - a) * i) / n;
          add(x, y, 2.3);
          // the hangers
          if (y > YD + 6)
            for (const z of [-1, 1]) K.ink(0xd9dcdc).cyl([x, y, z * 1.6], [x, YD, z * 5.5], 0.16, 0.16, 3, false);
        }
      }
      for (const [x, y, r] of [
        [224, P0, 2.3],
        [236, 12.6, 2.4],
        [246, 19, 2.5],
        [253, 26, 2.6],
        [259, 31.4, 2.7],
        [267, 33.8, 2.8],
      ])
        add(x, y, r);
      LMK.sweep(K, pts, u => R[Math.round(u * (pts.length - 1))], YE, 6);
      // the tail's fin
      K.ink(OR).plate(
        [
          [-304, 25],
          [-300, 31],
          [-306, 38],
          [-314, 33],
          [-312, 26],
        ],
        -0.5,
        0.5
      );
      // the head: skull, jaws, horns, the mane
      K.ink(YE).slab(264, 279, 30.4, 37, -3, 3, { t: [2, 0.8] });
      K.slab(277, 289, 33, 36, -2.2, 2.2, { t: [1.5, 0.6] });
      K.ink(OR).slab(275, 286.5, 29.4, 31.2, -1.9, 1.9);
      for (const z of [-1, 1]) {
        K.ink(OR).cyl([268, 36.6, z * 1.6], [259.5, 42, z * 3], 0.55, 0.15, 5);
        K.ink(YE).cyl([280, 33.6, z * 2.2], [286, 30.6, z * 4.2], 0.25, 0.08, 4);
      }
      K.ink(OR).plate(
        [
          [257, 29],
          [265, 30],
          [264, 37],
          [256, 39.5],
          [259, 34],
        ],
        -0.5,
        0.5
      );
    },
  });

  /* the Quezon Memorial Shrine, Quezon City: 66 m — three slim pylons of marble round an open middle, joined by a
     ring under their heads, a mourning angel with raised wings on each; a three-cornered base of two steps. The
     base and the pylons' sizes are judged from photographs */
  LMK.def('quezon-city', {
    city: 'Quezon City|PH',
    title: 'the Quezon Memorial Shrine',
    h: 66,
    w: 51,
    build: K => {
      const MB = 0xe9e6dd,
        SH = 0xcdc9be,
        // a triangle with its corners cut off
        tri = (r, y) =>
          [0, 1, 2].flatMap(i =>
            [-0.24, 0.24].map(d => [
              r * Math.cos(Math.PI / 2 + (i * TAU) / 3 + d),
              y,
              r * Math.sin(Math.PI / 2 + (i * TAU) / 3 + d),
            ])
          );
      K.ink(SH).loft([{ pts: tri(26.5, 0) }, { pts: tri(26.5, 3.2) }], { caps: 'front', crease: 1 });
      K.ink(MB).loft([{ pts: tri(18, 3.2) }, { pts: tri(17, 9) }], { caps: 'front', crease: 1 });
      LMK.drum(K, 0, 0, 9, 8.4, 2.6, 16, SH);
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, -Math.PI / 2 - (k * TAU) / 3], () => {
          // (x runs out from the middle)
          K.ink(MB).slab(3.8, 8, 9, 56, -1.5, 1.5, { t: [0.4, 0.25] });
          K.ink(SH).slab(4.4, 7.2, 56, 58.4, -1.1, 1.1);
          K.ink(SH).slab(7.9, 8.3, 12, 54, -0.45, 0.45);
          // the angel, a wreath in her hands, her wings up
          LMK.figure(K, 5.8, 58.4, 0, 6.6, MB, {
            arms: [
              [0.5, -0.5, 1],
              [-0.5, -0.5, 1],
            ],
            turn: Math.PI / 2,
          });
          for (const s of [-1, 1])
            K.ink(MB).prism(
              s > 0
                ? [
                    [62, 0.4],
                    [63.2, 2.6],
                    [66, 1.9],
                    [64, 0.5],
                  ]
                : [
                    [62, -0.4],
                    [64, -0.5],
                    [66, -1.9],
                    [63.2, -2.6],
                  ],
              4.9,
              5.3
            );
        });
      // the ring under the pylons' heads, two ties below it
      LMK.drum(K, 0, 0, 48.5, 6.6, 4, 16, SH);
      for (const y of [22, 35]) LMK.drum(K, 0, 0, y, 5.2, 1.2, 12, SH);
    },
  });

  /* Wat Arun, Bangkok: the great prang 81.85 m on a base some 58 m square — steep terraces, then the tower, a
     trident on its tip —, four lesser prangs at the corners, four pavilions between them; pale plaster set with
     porcelain */
  LMK.def('bangkok', {
    city: 'Bangkok|TH',
    title: 'Wat Arun',
    h: 81.85,
    w: 60,
    budget: 6000,
    build: K => {
      const ST = [0xdbd6c8, 1.3, RIB.y, 0.5],
        S2 = [0xc9c6b6, 0.9, RIB.y, 0.6],
        GN = 0x9aa890,
        LOW = [
          [0, 21],
          [6, 19.4],
          [6, 17.4],
          [13, 15.6],
          [13, 13.8],
          [22, 11.8],
          [22, 10.4],
          [33, 8.4],
          [33, 9],
          [34.4, 9],
        ],
        TOP = [
          [34.4, 7.6],
          [41, 7],
          [41, 7.8],
          [43, 7.8],
          [43, 6.4],
          [51, 6],
          [59, 5],
          [66, 3.5],
          [71.5, 1.9],
          [75, 0.6],
        ],
        one = (x, z, k) => {
          prang(K, x, z, sc(LOW, k, 2), ST, { cut: 0.3 });
          prang(K, x, z, sc(TOP, k, 2), S2, { cut: 0.3 });
          K.ink(0xc9a640, KIND.metal).cyl([x, 2 + 74 * k, z], [x, 2 + 79.85 * k, z], 0.4 * k + 0.1, 0.05, 5);
          for (const [y, r] of [
            [76.6, 1.5],
            [78, 1],
          ])
            K.slab(x - r * k - 0.1, x + r * k + 0.1, 2 + y * k, 2 + (y + 0.4) * k + 0.1, z - 0.15, z + 0.15);
        };
      LMK.mass(K, box(0, 0, 60, 60), 0, 2, 0xcbc6b7);
      one(0, 0, 1);
      // bands of coloured porcelain round the great prang's terraces
      for (const [y, a] of [
        [8, 17.5],
        [15, 13.9],
        [24, 10.5],
      ])
        prang(
          K,
          0,
          0,
          [
            [y, a + 0.25],
            [y + 1.4, a + 0.25 - 0.36],
          ],
          GN,
          { cut: 0.3 }
        );
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) one(sx * 22, sz * 22, 0.36);
      // the pavilions between them
      four(K, () => {
        LMK.mass(K, box(0, 24, 8, 8), 2, 9.4, ST);
        LMK.hole(K, 0, 2.6, 2.6, 4.6, 'pointed', 28.2, 0x4a443a);
        prang(
          K,
          0,
          24,
          [
            [9.4, 5],
            [11.4, 4],
            [11.4, 3.4],
            [14, 2.5],
            [14, 2],
            [17, 1.1],
            [20.5, 0.1],
          ],
          S2
        );
      });
    },
  });

  /* the Throne Hall of the Royal Palace, Phnom Penh: 60 m long and 30 deep with its porch, a spire of 59 m over
     the crossing and a lesser one toward each end; cream walls, roofs of yellow tiles edged with green, stepping
     down toward the ends */
  LMK.def('phnom-penh', {
    city: 'Phnom Penh|KH',
    title: 'the Throne Hall of the Royal Palace',
    h: 59,
    w: 64,
    budget: 6000,
    build: K => {
      const WL = 0xf0e4c4,
        WH = 0xf5f1e6,
        RF = [0xdb962e, 0.6, RIB.x, 0.4],
        GN = 0x3c7c5c,
        GD = 0xd6a936,
        PED = 0xc9a03a,
        hall = box(0, 0, 58, 14),
        // a steep roof with gables, a green edge showing under the yellow
        roof = (b, y, h, ridge) => {
          const pr = [
              [0, 0],
              [0.45, h * 0.3],
              [1, h],
            ],
            g = [
              b[0] + (ridge === 'x' ? 0.3 : 0),
              b[1] - (ridge === 'x' ? 0.3 : 0),
              b[2] + (ridge === 'z' ? 0.3 : 0),
              b[3] - (ridge === 'z' ? 0.3 : 0),
            ];
          B.roof(K, g, y - 0.35, pr, GN, { gable: true, wall: GN, ov: 1.3, ovg: 0.5, ridge });
          B.roof(K, b, y, pr, RF, { gable: true, wall: PED, ov: 0.7, ovg: 0.5, ridge });
          // the horn on each gable's point
          for (const s of [-1, 1]) {
            const e = ridge === 'x' ? [s > 0 ? b[1] : b[0], 0] : [0, s > 0 ? b[3] : b[2]];
            if (ridge === 'z' && s < 0) continue;
            K.ink(GD, KIND.metal).cyl(
              [e[0] + (ridge === 'x' ? s * 0.4 : 0), y + h - 0.2, e[1] + (ridge === 'z' ? 0.4 : 0)],
              [e[0] + (ridge === 'x' ? s * 1.6 : 0), y + h + 2.6, e[1] + (ridge === 'z' ? 1.6 : 0)],
              0.22,
              0.04,
              4
            );
          }
        },
        spire = (x, y, k) => {
          prang(
            K,
            x,
            0,
            sc(
              [
                [0, 4.4],
                [3.5, 4.2],
                [3.5, 3.5],
                [7, 3.3],
                [7, 2.8],
                [11, 2.5],
                [11.2, 2.1],
              ],
              k,
              y
            ),
            WH
          );
          K.ink(GD, KIND.metal);
          prang(
            K,
            x,
            0,
            sc(
              [
                [11.2, 2.1],
                [16, 1.7],
                [22, 1.1],
                [29, 0.55],
                [37.9, 0.04],
              ],
              k,
              y
            ),
            GD,
            { cut: 0.2 }
          );
        };
      LMK.mass(K, box(0, 2, 64, 30), 0, 2.4, 0xddd6c2);
      B.steps(K, -5, 5, 20.4, 0, 2.4, 0xcfc8b4);
      B.walls(K, hall, 2.4, 10.6, WL);
      wins(K, hall, 'flr', 4, 10, 1, 16, 1.5, 4.4, { frame: WH, fw: 0.3, side: 3 });
      // the verandah: its columns and its skirt of roof
      B.columns(
        K,
        Array.from({ length: 18 }, (_, i) => -29.6 + (i * 59.2) / 17),
        10.6,
        2.4,
        8,
        0.36,
        WH,
        { n: 6 }
      );
      eave(K, 8, 31.8, 12, 29, 7, 2.7, RF, { up: 0.3 });
      // the hall's roofs, stepping up to the middle
      roof(box(0, 0, 58, 14), 10.6, 6, 'x');
      roof(box(0, 0, 42, 15), 11.6, 8, 'x');
      roof(box(0, 0, 24, 16), 12.6, 9.6, 'x');
      // the porch before the middle
      const po = [-7, 7, 7, 19.6];
      B.walls(K, po, 2.4, 10.6, WL);
      B.columns(K, [-6.4, -2.2, 2.2, 6.4], 20, 2.4, 10.4, 0.42, WH, { n: 6 });
      B.face(K, po, 'f', () => LMK.hole(K, 0, 2.5, 3, 6, 'pointed', 0.15, 0x6b4a2a));
      roof([-8, 8, 0, 20.6], 10.6, 8, 'z');
      roof([-9, 9, 0, 13], 12.2, 10, 'z');
      spire(0, 20.6, 1);
      K.cyl([0, 58.3, 0], [0, 59, 0], 0.08, 0.02, 4);
      for (const s of [-1, 1]) spire(s * 20, 15.4, 0.6);
    },
  });

  /* Angkor Wat, Siem Reap: the temple proper — the outer gallery 187 m across its west front (215 deep), the
     second 100 × 115 m on a terrace, the third 60 m square on a steep base 13 m higher; five lotus-bud towers, the
     middle one 65 m over the ground */
  LMK.def('siem-reap', {
    city: 'Siem Reap|KH',
    title: 'Angkor Wat',
    h: 65,
    w: 190,
    budget: 6000,
    build: K => {
      const SS = 0x7d776b,
        DK = 0x625e56,
        ZC = -18,
        BUD = [
          [0, 6.4],
          [7, 6.4],
          [7, 7.2],
          [8.6, 7.2],
          [8.6, 6.3],
          [13, 6],
          [13, 5.6],
          [18, 5.1],
          [18, 4.7],
          [23, 4],
          [23, 3.6],
          [28, 2.8],
          [28, 2.4],
          [33, 1.6],
          [37, 0.8],
          [40, 0.3],
          [42.4, 0.04],
        ],
        STUMP = [
          [0, 5.2],
          [6, 5.2],
          [6, 5.8],
          [7.2, 5.8],
          [7.2, 4.8],
          [10.5, 4.2],
          [10.5, 3.6],
          [13.5, 2.6],
          [15.5, 1.2],
        ],
        // a gallery on box b from y: pillars along it, a vault of stone over them
        gal = (b, y, h = 4.6) => {
          const ax = b[1] - b[0] > b[3] - b[2] ? RIB.x : RIB.z;
          K.ribs(SS, 2.6, ax, 0.9).slab(b[0], b[1], y, y + h, b[2], b[3]);
          K.ink(DK).slab(b[0] - 0.7, b[1] + 0.7, y + h, y + h + 2.6, b[2] - 0.7, b[3] + 0.7, {
            t: ax === RIB.x ? [0.4, (b[3] - b[2]) * 0.34] : [(b[1] - b[0]) * 0.34, 0.4],
          });
        },
        // the four galleries of a square hx by hz (half-sizes) about (0, cz)
        round = (hx, hz, cz, y, wd, h) => {
          for (const s of [-1, 1]) {
            gal([-hx, hx, cz + s * hz - wd / 2, cz + s * hz + wd / 2], y, h);
            gal([s * hx - wd / 2, s * hx + wd / 2, cz - hz, cz + hz], y, h);
          }
        };
      // the outer gallery on its terrace, its corner pavilions, the three gates of the west front
      K.ribs(SS, 1.1, RIB.y, 0.6).slab(-95, 95, 0, 3.2, -109, 109, { skip: '-y' });
      round(90.5, 104.5, 0, 3.2, 6, 4.6);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) prang(K, sx * 90.5, sz * 104.5, sc(STUMP, 0.62, 3.2), DK);
      for (const [x, k] of [
        [0, 1],
        [-22, 0.74],
        [22, 0.74],
      ])
        prang(K, x, 104.5, sc(STUMP, k, 3.2), SS);
      B.steps(K, -5, 5, 109, 0, 3.2, SS);
      // the cloister between the first and the second
      gal([-23, 23, 42, 101], 3.2, 5.4);
      // the second terrace and its gallery, towers at the corners
      K.ribs(SS, 1.1, RIB.y, 0.6).slab(-56, 56, 3.2, 9.6, ZC - 63, ZC + 63);
      round(50, 57.5, ZC, 9.6, 5.4, 4.4);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) prang(K, sx * 50, ZC + sz * 57.5, sc(STUMP, 0.8, 9.6), SS);
      // the steep base of the third, its gallery, the five towers
      K.ribs(SS, 1.3, RIB.y, 0.7).slab(-37, 37, 9.6, 22.6, ZC - 37, ZC + 37, { t: [6.4, 6.4] });
      K.ink(DK).slab(-3.6, 3.6, 9.6, 22.6, ZC + 30, ZC + 39.6, { t: [0.4, 4.4], skip: '-z' });
      round(27.4, 27.4, ZC, 22.6, 5, 4.2);
      gal([-27, 27, ZC - 2.4, ZC + 2.4], 22.6, 4.6);
      gal([-2.4, 2.4, ZC - 27, ZC + 27], 22.6, 4.6);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) prang(K, sx * 27.4, ZC + sz * 27.4, sc(BUD, 0.72, 22.6), SS);
      prang(K, 0, ZC, sc(BUD, 1, 22.6), SS);
    },
  });

  /* Pha That Luang, Vientiane: 45 m, all gilt — three levels (69, 48 and 30 m square), the second ringed by thirty
     small spires, and on the third a square bowl, then the tall hollow-sided spire */
  LMK.def('vientiane', {
    city: 'Vientiane|LA',
    title: 'Pha That Luang',
    h: 45,
    w: 73,
    build: K => {
      const GD = 0xd9a631,
        G2 = [0xc7962b, 1.2, RIB.y, 0.5],
        RD = [0x8e3a26, 0.5, RIB.x, 0.4],
        b1 = box(0, 0, 69, 69),
        b2 = box(0, 0, 48, 48),
        b3 = box(0, 0, 30, 30),
        // (a square thing turned about the upright: half-widths in, corner radii out)
        sqt = (y, prof, col) =>
          LMK.turned(
            K,
            0,
            0,
            y,
            prof.map(([hw, dy]) => [hw * Math.SQRT2, dy]),
            4,
            col
          );
      LMK.mass(K, b1, 0, 4.2, G2);
      LMK.mass(K, b2, 4.2, 9.4, G2);
      LMK.mass(K, b3, 9.4, 12.6, G2);
      three(K, () => {
        // petals along the walls' tops, a gate house in the middle of the side, the small spires
        B.merlons(K, b1, 4.2, GD, { w: 1.5, h: 1.9, point: true });
        B.merlons(K, b3, 12.6, GD, { w: 1.3, h: 1.6, point: true });
        LMK.mass(K, box(0, 33, 7, 5), 0, 6.6, GD);
        LMK.hole(K, 0, 0, 2.4, 4.4, 'pointed', 35.65, 0x5a4420);
        B.roof(K, box(0, 33, 7, 5), 6.6, P.sweep(3.4, 0.4), RD, { ov: 0.8 });
        for (let i = 0; i < 8; i++)
          LMK.turned(
            K,
            -21.6 + i * 6.17,
            21.6,
            9.4,
            [
              [1.7, 0],
              [1.5, 1.2],
              [0.6, 2.2],
              [0, 5],
            ],
            4,
            GD
          );
      });
      K.ink(GD, KIND.metal);
      sqt(
        12.6,
        [
          [12.4, 0],
          [12, 2.4],
          [10.4, 4.4],
          [8, 5.6],
          [8.8, 5.8],
          [8.8, 7],
          [6.4, 7],
          [5.2, 9],
          [4.4, 12],
          [3.7, 16],
          [3, 20],
          [2.3, 23.4],
          [2.9, 23.6],
          [2.9, 24.6],
          [1.2, 25.4],
          [0.9, 28],
          [0.25, 31],
          [0, 32.4],
        ],
        null
      );
    },
  });

  /* the Shwedagon Pagoda, Yangon: the gilt stupa 99 m on Singuttara Hill, some 50 m over the city — square
     terraces, eight-sided ones, the bell, the bowl, the lotus, the banana bud, the umbrella —, small stupas round
     its foot, tiered pavilions on the platform (275 × 215 m), a stair hall down the hill */
  LMK.def('yangon', {
    city: 'Yangon|MM',
    title: 'the Shwedagon Pagoda',
    h: 149,
    w: 503,
    budget: 6000,
    build: K => {
      const HY = 50,
        Y = HY + 1.2,
        GD = 0xdcaa2e,
        WH = 0xe6e1d2,
        RD = [0x8c3524, 0.6, RIB.x, 0.4],
        hy = z =>
          read(
            [
              [120, HY],
              [144, 36],
              [172, 16],
              [200, 0],
            ],
            z
          );
      LMK.hill(
        K,
        0,
        0,
        250,
        200,
        [
          [1, 0],
          [0.86, 16],
          [0.72, 36],
          [0.6, HY],
          [0.59, HY + 0.2],
        ],
        0x4a7040,
        { n: 16, rough: 0.03 }
      );
      K.ink(0xd6d1c3).slab(-134, 134, HY - 4, Y, -104, 104);
      // the stupa
      prang(
        K,
        0,
        0,
        [
          [Y, 55],
          [Y + 6.5, 52],
          [Y + 6.5, 47],
          [Y + 13, 44],
          [Y + 13, 39.5],
          [Y + 20, 37],
        ],
        GD,
        { cut: 0.16 }
      );
      K.ink(GD, KIND.metal);
      LMK.turned(
        K,
        0,
        0,
        Y + 20,
        [
          [36, 0],
          [34, 4.5],
          [31, 4.5],
          [29.5, 9],
          [27.5, 9],
          [25, 13.5],
          [19.5, 20],
          [14.5, 26.5],
          [12.4, 30.5],
          [13.2, 31.2],
          [12, 32.4],
          [8.6, 37],
          [7.2, 44.5],
          [8, 46.5],
          [6.2, 48.5],
          [5.2, 51.5],
          [5.8, 56],
          [4.6, 62],
          [2.6, 67],
          [3.3, 67.6],
          [2.3, 71.5],
          [0.8, 75],
          [0.15, 77.8],
        ],
        16,
        null
      );
      // the small stupas round its foot
      four(K, () => B.row(-60, 60, 7, x => LMK.cone(K, x, 60, Y, 3.6, 14, 6, GD)));
      // pavilions under tiered roofs
      for (const [x, z] of [
        [0, 86],
        [-52, 88],
        [52, 88],
        [-102, 60],
        [102, 60],
        [-110, -10],
        [110, -10],
      ]) {
        LMK.mass(K, box(x, z, 13, 13), Y, Y + 6, WH);
        prang(
          K,
          x,
          z,
          [
            [Y + 6, 8],
            [Y + 8.6, 6.2],
            [Y + 8.6, 5.2],
            [Y + 11.4, 3.8],
            [Y + 11.4, 3],
            [Y + 14.5, 1.8],
            [Y + 20, 0.4],
            [Y + 25, 0.04],
          ],
          x ? RD : GD
        );
      }
      // the stair hall down the hill toward the town
      for (let i = 0; i < 6; i++) {
        const z0 = 102 + i * 16.4,
          b = [-7, 7, z0, z0 + 17],
          yt = hy(z0) + 6;
        LMK.mass(K, b, Math.max(0, hy(z0 + 17) - 4), yt, WH);
        B.roof(K, b, yt, P.sweep(4, 0.4), RD, { ov: 1.2, ridge: 'z' });
      }
    },
  });

  /* Kek Lok Si, Penang: on its hillside — the bronze Kuan Yin, 30.2 m, under an eight-sided pavilion of sixteen
     columns and three roofs, 60.9 m; below it the pagoda of 30 m (a Chinese foot, Thai tiers, a Burmese crown)
     and the halls. The hill's height here (22 m) is the modeller's */
  LMK.def('paya-terubong', {
    city: 'Paya Terubong|MY',
    title: 'Kek Lok Si',
    h: 82.9,
    w: 117,
    budget: 5000,
    build: K => {
      const HY = 22,
        PX = 6,
        PZ = -22,
        WH = 0xeae5d6,
        OC = [0xc48a2c, 0.5, RIB.x, 0.4],
        RF = [0xa9642a, 0.6, RIB.x, 0.4],
        BZ = 0x8b6c40,
        GD = 0xdcae34,
        // an eight-sided roof whose eaves turn up: r at the eaves, in to r1, h high
        tier = (x, z, y, r, r1, h, col) =>
          LMK.turned(
            K,
            x,
            z,
            y,
            [
              [r, h * 0.16],
              [r * 0.9 + r1 * 0.1, 0],
              [r * 0.45 + r1 * 0.55, h * 0.42],
              [r1, h],
            ],
            8,
            col
          );
      LMK.hill(
        K,
        PX,
        PZ,
        56,
        44,
        [
          [1, 0],
          [0.82, 9],
          [0.6, 18],
          [0.46, HY],
          [0.45, HY + 0.2],
        ],
        0x4d7443,
        { n: 14, rough: 0.05 }
      );
      // the pavilion: its floor, the columns, the statue on her lotus, the three roofs
      LMK.drum(K, PX, PZ, HY - 2, 20, 4.4, 8, 0xd6d0c0);
      ring(16, 15.4, (x, z) =>
        K.ink(BZ).cyl([PX + x, HY + 2.4, PZ + z], [PX + x, HY + 40.4, PZ + z], 1.15, 1.05, 6, false)
      );
      LMK.drum(K, PX, PZ, HY + 2.4, 6.4, 2.4, 10, BZ, { r1: 7.4 });
      LMK.figure(K, PX, HY + 4.8, PZ, 27.8, 0x9c7c44);
      LMK.drum(K, PX, PZ, HY + 39.6, 17, 1.4, 8, BZ);
      tier(PX, PZ, HY + 40.6, 21, 11.5, 5.6, RF);
      LMK.drum(K, PX, PZ, HY + 46, 11.6, 2.4, 8, WH);
      tier(PX, PZ, HY + 47.6, 16, 7.6, 5.2, RF);
      LMK.drum(K, PX, PZ, HY + 52.6, 7.7, 2.2, 8, WH);
      tier(PX, PZ, HY + 54, 11.4, 0.5, 5.6, RF);
      K.ink(GD, KIND.metal).cyl([PX, HY + 59.2, PZ], [PX, HY + 60.9, PZ], 0.5, 0.08, 5);
      // the terrace below, the pagoda, two halls
      const X = -34,
        Z = 15;
      LMK.mass(K, [-55, 26, 3, 27], 0, 7, 0xcdc6b6);
      let y = 7;
      for (const [r, h] of [
        [5.6, 3.8],
        [5.2, 3.6],
        [4.8, 3.4],
        [4.2, 3.2],
        [3.7, 3],
      ]) {
        LMK.drum(K, X, Z, y, r, h, 8, WH);
        tier(X, Z, y + h - 0.5, r + 1.5, r - 0.5, 1.2, OC);
        y += h + 0.6;
      }
      K.ink(GD, KIND.metal);
      LMK.turned(
        K,
        X,
        Z,
        y,
        [
          [3.6, 0],
          [3.2, 1],
          [2, 3.2],
          [1.3, 4.6],
          [1.5, 5],
          [0.8, 6.4],
          [0.3, 8.6],
          [0, 10],
        ],
        8,
        null
      );
      for (const [x, z, w, d, h] of [
        [-6, 15, 24, 13, 6],
        [17, 18, 12, 10, 5],
      ]) {
        const b = box(x, z, w, d);
        B.walls(K, b, 7, 7 + h, 0xe2d6b8);
        wins(K, b, 'f', 8, 7 + h, 1, Math.round(w / 3.4), 1.3, h * 0.6, {});
        B.roof(K, b, 7 + h, P.sweep(h * 0.75, 0.6), [0xb24a2a, 0.5, RIB.x, 0.4], { ov: 1.5 });
      }
    },
  });

  /* Prambanan, by Yogyakarta: the temple of Shiva 47 m high on a base 34 m wide, those of Brahma and Vishnu
     (33 m) either side, the three temples of their mounts facing them (25 m and less), two small ones between
     the rows; dark andesite, on a court 110 m square */
  LMK.def('yogyakarta', {
    city: 'Yogyakarta|ID',
    title: 'Prambanan',
    h: 47,
    w: 112,
    budget: 6000,
    build: K => {
      const AN = [0x6e6961, 1.2, RIB.y, 0.7],
        C = [
          [0, 17],
          [4.5, 16.4],
          [4.5, 13],
          [7, 12.4],
          [7, 10.6],
          [18.5, 10.2],
          [18.5, 11.4],
          [20, 11.4],
          [20, 9.6],
          [24.5, 8.6],
          [24.5, 7.9],
          [29, 6.9],
          [29, 6.2],
          [33.5, 5.1],
          [33.5, 4.4],
          [37.5, 3.3],
          [37.5, 2.6],
          [41, 1.6],
          [43.5, 0.9],
          [45.5, 0.12],
        ],
        candi = (x, z, k) => {
          prang(K, x, z, sc(C, k, 1.5), AN, { cut: 0.3 });
          LMK.hole(K, x, 1.5 + 7.6 * k, 3.4 * k, 7 * k, 'pointed', z + 10.6 * k + 0.2, 0x2f2c28);
          // the stair up to its door
          K.ink(0x5d5952).slab(x - 2.4 * k, x + 2.4 * k, 1.5, 1.5 + 7.4 * k, z + 12 * k, z + 21 * k, {
            t: [0, 4.4 * k],
            skip: '-z',
          });
        };
      LMK.mass(K, box(0, -18, 112, 104), 0, 1.5, 0x7d786e);
      candi(0, 6, 1);
      candi(-38, 6, 0.69);
      candi(38, 6, 0.69);
      candi(0, -48, 0.51);
      candi(-38, -48, 0.47);
      candi(38, -48, 0.47);
      candi(-50, -21, 0.3);
      candi(50, -21, 0.3);
    },
  });
})();
