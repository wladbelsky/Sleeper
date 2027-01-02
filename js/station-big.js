'use strict';
/* The great stations (see js/station-city.js, js/build.js): of a big city (1–5M people: eight tracks — the line's
   two and three pairs more, an island platform before each pair) and of a metropolis, the hub (> 5M: twelve).
   What roofs their platforms is the style's (`STYLE[k].shed`): a vault of iron and glass on columns (two of them
   over a hub), one flat roof on tall columns, or a canopy over every island. **The roof begins behind the line's
   two tracks**: our train stands before it in the open, by the near platform — a roof over it would hide it from
   the camera as that rises.
   Units, `place: 'line'`, one style each, joined end to end:
   - `station-big` (100 m) and `station-hub` (125 m): the platforms and tracks, their roof, subways to every
     platform, and the building behind them — the style's blocks grown to four or five storeys, with what marks
     the style grown with them (a tower in stages under a spire, a campanile, a great dome, four minarets);
   - `station-big-hall` and `station-hub-hall` (25 m): the platforms, the tracks and their roof alone.
   `st.end`: 'w', 'e' or 'we' — a vault's end at that end of the unit is closed with a screen of glass. */
(() => {
  const { RT, bar } = INFRA,
    B = BUILD,
    { walls, band, face, win, door, roof, P, tower } = B,
    {
      lampAt,
      base,
      PE,
      PN,
      yard,
      canopy,
      well,
      body,
      clockGable,
      balusters,
      tiers,
      veranda,
      gate,
      mid,
      sideF,
      sideB,
      gabled,
      potted,
    } = STATION,
    WHITE = 0xf0eee4,
    IRON = 0x2f4f3f,
    GOLD = 0xd8b23a;

  /* ---------- the roofs ---------- */
  /* a vault's profile from zA to zB (distances toward −z) over platforms at y: point j of NS → [y, z] */
  const NS = 16,
    arc = (zA, zB, y) => j => {
      const t = (j / NS) * Math.PI;
      return [y + 6.5 + (zB - zA) * 0.3 * Math.sin(t), -(zA + ((zB - zA) / 2) * (1 - Math.cos(t)))];
    };
  /* a vault from x0 to x1: its skin — zinc, a band of glass along the crown — seen from without and from within, a
     rib of iron every 12.5 m, a column under each of its feet, a beam along both eaves */
  function vault(K, x0, x1, zA, zB, y) {
    const pt = arc(zA, zB, y),
      grid = [x0, x1].map(x => Array.from({ length: NS + 1 }, (_, j) => [x, ...pt(j)])),
      cell = (i, j) => {
        if (Math.abs(j - (NS - 1) / 2) < 3) K.glass(GLASS.frosted, 0, 0x9ab0b4);
        else K.ribs(0x7f8a8c, 1.25, RIB.x, 0.22);
      };
    K.surf(grid, { out: [0, 1, 0], crease: 30, cell });
    K.surf(grid, { out: [0, -1, 0], crease: 30, cell });
    for (let x = x0 + 6.25; x < x1; x += 12.5) {
      K.ink(IRON);
      for (let j = 0; j < NS; j++) bar(K, [x, ...pt(j)], [x, ...pt(j + 1)], 0.35, 0.7);
      for (const z of [zA, zB]) K.cyl([x, y, -z], [x, y + 6.5, -z], 0.24, 0.2, 8, false);
    }
    K.ink(IRON);
    for (const z of [zA, zB]) K.slab(x0, x1, y + 5.9, y + 6.6, -z - 0.2, -z + 0.2);
  }
  /* the screen of glass that closes a vault's end at x: glass from a beam up to the arch, its mullions */
  function screen(K, x, zA, zB, y) {
    const pt = arc(zA, zB, y),
      yc = y + 7.4,
      W = zB - zA;
    K.glass(GLASS.frosted, 0, 0x9ab0b4);
    for (let j = 0; j < NS; j++) {
      const [ya, za] = pt(j),
        [yb, zb] = pt(j + 1);
      if (Math.max(ya, yb) <= yc + 0.01) continue;
      for (const out of [1, -1])
        K.quadO([x, yc, za], [x, yc, zb], [x, Math.max(yb, yc), zb], [x, Math.max(ya, yc), za], [out, 0, 0]);
    }
    K.ink(IRON);
    K.slab(x - 0.1, x + 0.1, yc - 0.4, yc, -zB + 0.4, -zA - 0.4);
    for (let z = zA + 3; z < zB - 2; z += 3) {
      const t = Math.acos(1 - (2 * (z - zA)) / W),
        ya = y + 6.5 + W * 0.3 * Math.sin(t);
      if (ya > yc + 0.3) K.slab(x - 0.07, x + 0.07, yc, ya, -z - 0.07, -z + 0.07, { skip: '-y+y' });
    }
  }
  /* one flat roof on tall columns from the first island to the station's side, a strip of glass over every pair of
     tracks, lamps under it */
  function slabRoof(K, x0, x1, n, y) {
    const zA = PE + 0.8,
      zB = sideF(n) + 4.5,
      yr = y + 9.6;
    K.ink(0xe4e2da).slab(x0, x1, yr, yr + 1.2, -zB, -zA);
    K.glass(GLASS.frosted, 0, 0x9ab0b4);
    for (let k = 0; k < n; k++) {
      const zc = mid(k) + 7.7;
      K.quadO(
        [x0, yr + 1.22, -zc - 2.4],
        [x1, yr + 1.22, -zc - 2.4],
        [x1, yr + 1.22, -zc + 2.4],
        [x0, yr + 1.22, -zc + 2.4],
        [0, 1, 0]
      );
    }
    for (let x = x0 + 6.25; x < x1; x += 12.5)
      for (let k = 0; k <= n; k++) {
        const z = k < n ? mid(k) : sideF(n) + 3;
        K.ink(0xc9c5ba).cyl([x, y, -z], [x, yr, -z], 0.42, 0.42, 10, false);
        K.lampInk(0xffe9c0, LAMP.night, 1.6).slab(x + 2.2, x + 4.0, yr - 0.08, yr, -z - 0.2, -z + 0.2, { skip: '+y' });
      }
  }
  /* the platforms' roof from x0 to x1 by the style → how its bones follow st (the screens of a vault's ends) */
  function cover(K, S, x0, x1, n, y) {
    const ends = [];
    if (S.shed === 'arch') {
      // one vault from the first island to the station's side; a hub's has a second, lower one behind it
      const spans =
        n > 3
          ? [
              [PE + 1.5, mid(3)],
              [mid(3), sideF(n) + 3.5],
            ]
          : [[PE + 1.5, sideF(n) + 3.5]];
      for (const [a, b] of spans) vault(K, x0, x1, a, b, y);
      for (const [x, name] of [
        [x0, 'endW'],
        [x1, 'endE'],
      ]) {
        const bn = K.bone(name, [x, y, 0]);
        ends.push(bn);
        K.rig(bn, () => spans.forEach(([a, b]) => screen(K, x, a, b, y)));
      }
      for (let x = x0 + 6.25; x < x1; x += 12.5)
        for (let k = 0; k < n; k++)
          K.lampInk(0xffe9c0, LAMP.night, 1.7).slab(x - 0.5, x + 0.5, y + 6.2, y + 6.3, -mid(k) - 0.15, -mid(k) + 0.15);
    } else if (S.shed === 'slab') slabRoof(K, x0, x1, n, y);
    else for (let k = 0; k < n; k++) canopy(K, S, x0, x1, y, k);
    return (bones, st) => {
      ends.forEach((b, i) => {
        bones[b].sx = bones[b].sy = bones[b].sz = (st.end || '').includes(i ? 'e' : 'w') ? 1 : 0;
      });
    };
  }

  /* ---------- the buildings ---------- */
  /* a slim round tower of eight sides at (x, z), `h` high over the platform, a gallery near its top, a little
     dome (the Arabian style's) */
  function minaret(K, x, z, Y, h, wall, cap) {
    B.turned(
      K,
      x,
      z,
      -Y,
      [
        [1.2, 0],
        [1.2, Y],
      ],
      8,
      0xb4a88e,
      { facet: true }
    );
    B.turned(
      K,
      x,
      z,
      0,
      [
        [1.2, 0],
        [1.0, 0.5],
        [0.88, h * 0.8],
        [1.4, h * 0.8 + 0.3],
        [1.4, h * 0.8 + 0.6],
        [0.72, h * 0.8 + 0.7],
        [0.72, h],
      ],
      8,
      wall,
      { facet: true, caps: 'both' }
    );
    B.turned(
      K,
      x,
      z,
      h,
      [
        [0.82, 0],
        [0.76, 0.55],
        [0.46, 1.2],
        [0, 1.75],
      ],
      8,
      cap
    );
    K.ink(GOLD, KIND.metal).cyl([x, h + 1.65, z], [x, h + 2.6, z], 0.05, 0.01, 4, false);
  }
  /* a dome on a drum of eight sides at (0, z) from y: radius r */
  function domed(K, z, y, r, wall, col, pointed) {
    B.turned(
      K,
      0,
      z,
      y,
      [
        [r * 1.03, 0],
        [r * 1.03, r * 0.36],
      ],
      8,
      wall,
      { facet: true }
    );
    B.turned(
      K,
      0,
      z,
      y + r * 0.36,
      pointed
        ? [
            [r, 0],
            [r * 0.98, r * 0.26],
            [r * 0.83, r * 0.56],
            [r * 0.56, r * 0.83],
            [r * 0.26, r * 1.02],
            [0, r * 1.15],
          ]
        : P.dome(r * 0.97, r * 0.92),
      16,
      col
    );
    K.ink(GOLD, KIND.metal).cyl(
      [0, y + r * (pointed ? 1.48 : 1.26), z],
      [0, y + r * (pointed ? 1.48 : 1.26) + r * 0.3, z],
      0.1,
      0.01,
      4,
      false
    );
  }
  /* a portico across the middle: columns to `yp`, the beam on them, a pediment with the name under it */
  function portico(K, S, hw, n, yp, z0, z1) {
    const t = S.rule.trim,
      xs = Array.from({ length: n }, (_, i) => -hw + 1.1 + ((2 * hw - 2.2) * i) / (n - 1));
    B.columns(K, xs, z1 - 0.6, 0, yp, 0.55, t);
    K.ink(t).slab(-hw, hw, yp, yp + 1.1, z0, z1);
    K.ink(S.rule.wall).plate(
      [
        [-hw, yp + 1.1],
        [hw, yp + 1.1],
        [0, yp + 1.1 + hw * 0.3],
      ],
      z0,
      z1 - 0.1
    );
    K.ink(t);
    for (const s of [-1, 1])
      bar(K, [s * (hw + 0.1), yp + 1.16, z1 - 0.06], [0, yp + 1.22 + hw * 0.3, z1 - 0.06], 0.14, 0.3);
    K.at(K.frame(0, 0, z1), () => B.board(K, 0, yp + 0.55, hw * 1.2, 0.7, S.sign[0], S.sign[1]));
  }

  /* style by style: `d` the body (as a city station's, see `STATION.body`), `feat(K, S, Y, o, k)` what marks it —
     o: the body's boxes and eaves, k: 1 for a big city's, 1.3 for a hub's */
  const GRAND = {
    // a portico of eight columns, a tower in two stages under a spire, a turret at each end
    russian: {
      d: { cx: 16, wx: 27, D: 16, nc: 3, nw: 3, attic: 1.6 },
      feat(K, S, Y, o, k) {
        portico(K, S, 11.5, 8, o.yc - 3.2, 1.0, 4.4);
        const y1 = tower(K, S, [-4.6, 4.6, -11.5, -2.3], o.yc, o.yc + 11 * k, { head: { kind: 'none' } });
        tower(K, S, [-3.1, 3.1, -10, -3.8], y1, y1 + 8 * k, {
          clock: y1 + 5.4 * k,
          head: { kind: 'spire', h: 15 * k, ink: 0x6f7477, finial: 2.2 },
        });
        for (const s of [-1, 1]) {
          const x = s * (o.R[1] - 3);
          tower(K, S, [x - 2, x + 2, -6.5, -2.5], o.yw, o.yw + 3.6, {
            head: { kind: 'spire', h: 6.5, ink: 0x6f7477, finial: 1.0 },
          });
        }
      },
    },
    // mansards of slate over brick, the clock in a great gable, a clock tower, chimneys
    northern: {
      d: { cx: 16, wx: 27, D: 15, nc: 4, nw: 3 },
      feat(K, S, Y, o, k) {
        clockGable(K, S, -4.6, 4.6, -5, o.C[3], o.yc, 3.8);
        tower(K, S, [o.L[1] - 7, o.L[1] - 1, -8.5, -2.5], o.yw, o.yw + 20 * k, {
          clock: o.yw + 15.5 * k,
          head: { kind: 'spire', h: 9, ink: S.rule.roof.ink, finial: 1.4 },
        });
        for (const x of [-36, -24, 24, 36, -9, 9])
          B.chimney(
            K,
            x,
            -7.5,
            (Math.abs(x) < 16 ? o.yc : o.yw) + 1.6,
            (Math.abs(x) < 16 ? o.yc : o.yw) + 6.2,
            1.0,
            S.rule.wall
          );
      },
    },
    // an arcade the length of the front with a terrace on it, a tall campanile
    mediterranean: {
      d: { cx: 15, wx: 26, D: 14, nc: 3, nw: 2, fwd: 0 },
      feat(K, S, Y, o, k) {
        const R = S.rule;
        B.arcade(K, o.L[0], o.R[1], 3.0, 0, 4.3, Math.round((o.R[1] - o.L[0]) / 3.4), R.wall, {
          pw: 0.7,
          ya: 3.7,
          th: 0.5,
        });
        K.ink(R.wall).slab(o.L[0], o.R[1], 3.9, 4.3, 0, 2.5);
        balusters(K, o.L[0], o.R[1], 2.9, 4.3, R.trim);
        const b = [o.R[1] + 0.5, o.R[1] + 6, -7.5, -2];
        base(K, b, Y, 0x8a857a);
        tower(K, S, b, 0, 28 * k, {
          clock: 21 * k,
          belfry: 3.2,
          head: { kind: 'pyramid', h: 2.8, ink: R.roof.ink, finial: 0.9 },
        });
      },
    },
    // a tower in three stages over the middle, the clock high on it; wide eaves; a roof of sheds along the platform
    american: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2 },
      feat(K, S, Y, o, k) {
        const y1 = tower(K, S, [-6, 6, -13, -1.6], o.yc, o.yc + 14 * k, { head: { kind: 'none' } }),
          y2 = tower(K, S, [-4.6, 4.6, -11.6, -3], y1, y1 + 10 * k, { clock: y1 + 6.4 * k, head: { kind: 'none' } });
        tower(K, S, [-3.2, 3.2, -10.2, -4.4], y2, y2 + 6 * k, { head: { kind: 'pyramid', h: 7 * k, finial: 1.6 } });
        B.canopy(K, [o.L[0] + 1, o.R[1] - 1, o.C[3], 4.2], 0, 4.6, {
          col: S.rule.roof.ink,
          post: IRON,
          brackets: true,
          slope: 0.5,
          pr: 0.1,
        });
      },
    },
    // an arcade and a terrace, a gable of curves with the clock, a tower with a belfry and a dome each side of it
    latin: {
      d: { cx: 15, wx: 25, D: 14, nc: 3, nw: 2, fwd: 0 },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          y = o.yc + 0.8,
          u = 1.5;
        B.arcade(K, -15, 15, 2.8, 0, 4.4, 9, R.wall, { pw: 0.7, ya: 3.8, th: 0.5 });
        K.ink(R.wall).slab(-15, 15, 4.0, 4.4, 0, 2.3);
        balusters(K, -15, 15, 2.7, 4.4, R.trim);
        K.ink(R.wall).plate(
          [
            [-4.2, 0],
            [4.2, 0],
            [4.2, 1.0],
            [3.0, 1.4],
            [2.6, 2.6],
            [1.4, 3.0],
            [1.0, 4.0],
            [-1.0, 4.0],
            [-1.4, 3.0],
            [-2.6, 2.6],
            [-3.0, 1.4],
            [-4.2, 1.0],
          ].map(([px, py]) => [px * u, y + py * u]),
          -0.6,
          0.02
        );
        K.at(K.frame(0, 0, 0.02), () => B.clock(K, 0, y + 2.0 * u, 1.2, 0.03));
        for (const s of [-1, 1])
          tower(K, S, [s * 12 - 2.4, s * 12 + 2.4, -5.4, -0.6], o.yc, o.yc + 9 * k, {
            belfry: 2.6,
            head: { kind: 'dome', h: 2.6, ink: 0x3a8fa8, finial: 0.9 },
          });
      },
    },
    // red columns the height of the front, a roof in two tiers, a pavilion under its own roof at each end
    chinese: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2, fwd: 0.4, croof: false },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          red = 0xa8322a,
          // (a metropolis' middle is wider: what stands before it and over it with it)
          f = o.C[1] / 16,
          xs = [-15, -11, -7, -3, 3, 7, 11, 15].map(x => x * f);
        B.columns(K, xs, 2.2, 0, o.yc - 0.5, 0.36, red, { taper: 1, cap: KIT.shade(red, 0.7) });
        K.ink(red).slab(-16.2 * f, 16.2 * f, o.yc - 0.5, o.yc, 1.8, 2.6);
        const y1 = roof(K, [-16.4 * f, 16.4 * f, -16, 2.6], o.yc, P.sweep(3.2), R.roof.ink, { ov: 1.5, crease: 30 }),
          u = [-9 * f, 9 * f, -12, -2.4];
        walls(K, u, o.yc + 1, y1 + 2.2 * k, R.wall);
        band(K, u, y1 + 2.2 * k - 0.3, 0.3, red, 0.05);
        face(K, u, 'f', () =>
          B.row(-8 * f, 8 * f, 6, x =>
            win(K, x, y1 + 0.2, 1.9, 1.3 * k, { frame: red, fw: 0.08, bars: [4, 2], barCol: red })
          )
        );
        const top = roof(K, u, y1 + 2.2 * k, P.sweep(3.0), R.roof.ink, { ov: 1.5, crease: 30 }),
          zr = (u[2] + u[3]) / 2;
        K.ink(KIT.shade(R.roof.ink[0], 0.75)).slab(-7.4, 7.4, top - 0.1, top + 0.3, zr - 0.16, zr + 0.16);
        for (const s of [-1, 1]) {
          bar(K, [s * 7.2, top + 0.1, zr], [s * 8.4, top + 1.2, zr], 0.2, 0.3);
          const x = s * (o.R[1] - 5),
            p = [x - 4, x + 4, -11, -2.6],
            yp = o.yw + 2.4;
          walls(K, p, o.yw + 0.6, yp + 2.2, R.wall);
          face(K, p, 'f', () =>
            B.row(-3.4, 3.4, 3, px =>
              win(K, px, yp + 0.5, 1.7, 1.1, { frame: red, fw: 0.08, bars: [3, 2], barCol: red })
            )
          );
          roof(K, p, yp + 2.2, P.sweep(2.2), R.roof.ink, { ov: 1.3, crease: 30 });
        }
        K.at(K.frame(0, 0, 2.6), () => B.board(K, 0, o.yc - 0.25, 7, 0.7, 0x1f3f66, GOLD, 0.02));
      },
    },
    // a great plain block over the tracks' end: bands of window, the name on the roof, a tower with the clock, a
    // mast
    japanese: {
      d: { cx: 17, wx: 26, D: 16, nc: 5, nw: 3, fwd: 0, doors: 6 },
      feat(K, S, Y, o, k) {
        const R = S.rule;
        K.ink(0xc9c5ba).slab(-12, 12, 3.6, 3.9, 0, 4.2);
        B.columns(K, [-11, -5.5, 0, 5.5, 11], 3.8, 0, 3.6, 0.24, 0xb9b7ae, { taper: 1 });
        const b = [o.R[0] + 2, o.R[0] + 6.5, -6.5, -2];
        walls(K, b, o.yw, 26 * k, R.wall);
        K.ink(0x8f9396).slab(b[0] - 0.3, b[1] + 0.3, 26 * k, 26 * k + 0.3, b[2] - 0.3, b[3] + 0.3);
        face(K, b, 'f', () => B.clock(K, 0, 26 * k - 3.2, 1.5));
        K.at(K.frame(-3, 0, 0.3), () => {
          K.ink(0x6a6e72, KIND.metal);
          for (const x of [-7, 0, 7]) K.rect(x - 0.08, o.yc + 0.5, x + 0.08, o.yc + 1.2, -0.2);
          B.board(K, 0, o.yc + 2.4, 16, 2.4, 0x2f6b4a, WHITE, 0);
        });
        K.ink(0xc2261c, KIND.metal).cyl([-12, o.yc + 0.5, -9], [-12, o.yc + 11, -9], 0.14, 0.05, 5, true);
        K.lampInk(0xff2a1a, LAMP.night, 2).slab(-12.15, -11.85, o.yc + 11, o.yc + 11.3, -9.15, -8.85);
      },
    },
    // a veranda of pointed arches the length of the front, a great dome, a turret at each corner of the middle,
    // kiosks, a tall clock tower at one end
    indian: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2, fwd: 0 },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          W = S.roof;
        B.arcade(K, o.L[0], o.R[1], 3.0, 0, 4.3, Math.round((o.R[1] - o.L[0]) / 3.1), R.wall, {
          arch: 'pointed',
          pw: 0.55,
          ya: 3.7,
          th: 0.5,
        });
        K.ink(R.wall).slab(o.L[0], o.R[1], 3.9, 4.3, 0, 2.5);
        B.ink(K, R.trim).slab(o.L[0] - 0.1, o.R[1] + 0.1, 4.3, 4.5, 2.4, 3.1);
        domed(K, -8, o.yc + 0.6, 7 * k, R.wall, W);
        for (const s of [-1, 1]) {
          tower(K, S, [s * 13.6 - 1.9, s * 13.6 + 1.9, -4.4, -0.6], o.yc, o.yc + 5 * k, {
            arch: 'pointed',
            belfry: 1.8,
            head: { kind: 'dome', h: 2.2, ink: W, finial: 0.8 },
          });
          B.kiosk(K, s * (o.R[1] - 2), -1.8, o.yw + 0.7, 1.3, R.wall, W);
          B.kiosk(K, s * 20, -1.8, o.yw + 0.7, 1.3, R.wall, W);
        }
        const b = [o.L[0] - 6, o.L[0] - 0.5, -7.5, -2];
        base(K, b, Y, 0x9a8f80);
        tower(K, S, b, 0, 26 * k, {
          clock: 20 * k,
          arch: 'pointed',
          belfry: 2.6,
          head: { kind: 'dome', h: 3.2, ink: W, finial: 1.1 },
        });
      },
    },
    // a gate of turquoise tiles higher than the roof, a pointed dome behind it, four slim towers
    arabian: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2, fwd: 0, doors: 0 },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          tq = S.roof,
          h = 17 * k;
        K.ribs(tq, 0.36, RIB.y, 0.3).slab(-7.6, 7.6, 0, h + 1.8, -0.4, 1.3, { skip: '-y' });
        K.at(K.frame(0, 0, 1.3), () => {
          K.ink(R.trim).poly(B.outline(0, 0, 9.6, h - 1, 'pointed', 0.3), 0.012);
          K.ink(KIT.shade(R.wall, 0.5)).poly(B.outline(0, 0, 9.6, h - 1, 'pointed'), 0.024);
          door(K, 0, 0, 3.4, 4.6, { arch: 'pointed', col: 0x5a3a2a, off: 0.03 });
          for (const x of [-2.6, 0, 2.6])
            win(K, x, 5.8, 1.4, 3.2, { arch: 'pointed', frame: R.trim, bars: [3, 5], barCol: 0x6a4a34, off: 0.03 });
          B.board(K, 0, h + 0.7, 9, 0.8, S.sign[0], S.sign[1]);
        });
        domed(K, -8.5, o.yc + 0.6, 7.2 * k, R.trim, tq, true);
        for (const s of [-1, 1]) {
          minaret(K, s * 9.6, 0.5, Y, 27 * k, R.wall, tq);
          minaret(K, s * (o.R[1] - 1.6), -1.6, Y, 20 * k, R.wall, tq);
        }
      },
    },
    // verandas on both storeys the length of the middle under roofs of red iron, a clock tower, the water tank
    african: {
      d: { cx: 15, wx: 25, D: 13, nc: 3, nw: 2, fwd: 0, doors: 3, croof: false },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          iron = R.roof.ink,
          W = o.C[1],
          bays = Math.round((2 * W) / 3);
        roof(K, [-W - 0.4, W + 0.4, -13, 2.9], o.yc, P.gable(3.4), iron, { ov: 0.4 });
        K.ink(WHITE);
        for (let i = 0; i <= bays; i++) {
          const x = -W + (i * 2 * W) / bays;
          K.slab(x - 0.09, x + 0.09, 0, o.yc, 2.6, 2.78, { skip: '-y+y' });
          for (const s of [-1, 1])
            bar(K, [x, o.yc - 0.7, 2.69], [x + s * 0.6, o.yc - 0.02, 2.69], 0.1, 0.1, { skip: '-x+x' });
        }
        for (const yy of [3.8, 3.8 + R.storey]) {
          K.ink(0x9a8a72).slab(-W - 0.4, W + 0.4, yy - 0.18, yy, 0, 2.8);
          balusters(K, -W, W, 2.69, yy, WHITE);
        }
        for (const q of [o.L, o.R])
          B.canopy(K, [q[0] + 0.2, q[1] - 0.2, 0, 2.5], 0, 3.3, {
            col: iron,
            post: WHITE,
            slope: 0.55,
            pr: 0.07,
            ov: 0.3,
            brackets: true,
          });
        tower(K, S, [-3.2, 3.2, -9, -2.6], o.yc, o.yc + 9 * k, {
          clock: o.yc + 6.2 * k,
          head: { kind: 'pyramid', h: 3.8, ink: iron, finial: 1.0 },
        });
        K.ink(0x6a6e72, KIND.metal);
        INFRA.lattice(K, o.R[1] + 4, -6, -Y + 0.06, 8, 3.6, 3.0, 6, 0.07);
        K.ink(0x6a6e72).slab(o.R[1] + 1.8, o.R[1] + 6.2, 8, 8.18, -8.2, -3.8);
        B.tank(K, o.R[1] + 4, -6, 8.18, 2.0, 2.8, 0xa9adaf);
      },
    },
    // a portal of tiles higher than the roof between turrets, a great ribbed dome behind it, a lesser one over each
    // wing, pointed arches along the front, a clock tower
    turan: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2, fwd: 0, doors: 0 },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          xt = 10.2 * k;
        for (const [q, y] of [
          [o.L, o.yw],
          [o.R, o.yw],
          [o.C, o.yc],
        ])
          face(K, q, 'f', wd => B.frieze(K, -wd / 2, wd / 2, y - 1.1, y - 0.3));
        for (const [x0, x1] of [
          [o.L[0], -xt - 1.2],
          [xt + 1.2, o.R[1]],
        ]) {
          B.arcade(K, x0, x1, 2.9, 0, 4.4, Math.round((x1 - x0) / 3.2), R.wall, {
            arch: 'pointed',
            pw: 0.55,
            ya: 3.8,
            th: 0.5,
          });
          K.ink(R.wall).slab(x0, x1, 4.0, 4.4, 0, 2.4);
          balusters(K, x0, x1, 2.8, 4.4, R.trim);
        }
        B.portal(K, 3.4, { w: 18.4 * k, h: 18 * k, ow: 9.6 * k, oh: 13 * k, d: 3.3, wall: R.wall, sign: S.sign });
        for (const s of [-1, 1]) {
          B.turret(K, s * xt, 2.2, 0, 20 * k, 1.05, R.wall);
          B.ribbed(K, s * (o.R[1] - 6), -6.5, o.yw + 0.5, 3.2 * k, 2.2 * k, S.roof, { wall: R.trim });
        }
        B.ribbed(K, 0, -8.4, o.yc + 0.5, 6.9 * k, 5 * k, S.roof, { wall: R.trim, wins: true, n: 22, m: 16 });
        const b = [o.L[0] - 6, o.L[0] - 0.5, -7.5, -2];
        base(K, b, Y, 0xa89a80);
        tower(K, S, b, 0, 25 * k, { clock: 19.5 * k, arch: 'pointed', belfry: 2.8, head: { kind: 'none' } });
        B.ribbed(K, o.L[0] - 3.25, -4.75, 25 * k + 0.1, 2.4, 1.1, S.roof, { wall: R.trim, n: 12 });
      },
    },
    // an arcade the length of the front, great tiers of upturned roofs over the middle, a pavilion of two tiers at
    // each end, a clock tower under a tiered roof
    tropical: {
      d: { cx: 16, wx: 26, D: 16, nc: 3, nw: 2, fwd: 0, croof: false },
      feat(K, S, Y, o, k) {
        const R = S.rule;
        veranda(K, S, o.L[0], -6.4, 3.6);
        veranda(K, S, 6.4, o.R[1], 3.6);
        gate(K, S, 6, 4.6, o.yc - 4.4);
        tiers(K, S, [o.C[0], o.C[1], -16, 0], o.yc, [2.8, 2.6 * k, 2.4 * k, 3.0], 1.9);
        for (const s of [-1, 1]) {
          const x = s * (o.R[1] - 6),
            b = [x - 4.6, x + 4.6, -11, -1.6];
          walls(K, b, o.yw + 0.4, o.yw + 4.2, R.wall);
          face(K, b, 'f', () =>
            B.row(-4, 4, 3, px => win(K, px, o.yw + 2.0, 1.2, 1.5, { frame: S.trim, fw: 0.09, shutters: 0x4f8378 }))
          );
          tiers(K, S, b, o.yw + 4.2, [1.9, 2.4], 1.3);
        }
        const t = [o.C[1] + 3, o.C[1] + 8, -7.5, -2.5],
          yt = o.yw + 13 * k;
        tower(K, S, t, o.yw, yt, { clock: yt - 3.6, belfry: 2.0, head: { kind: 'none' } });
        const top = tiers(K, S, t, yt, [1.3, 3.2], 1.1);
        K.ink(GOLD, KIND.metal).cyl(
          [(t[0] + t[1]) / 2, top, -5],
          [(t[0] + t[1]) / 2, top + 2.2, -5],
          0.12,
          0.01,
          5,
          false
        );
      },
    },
    // three great shells of concrete over the hall on columns that lean apart, tiles under them, sun-breakers along
    // the wings, a tower of offices behind fins with the clock at its head
    brazilian: {
      d: { cx: 17, wx: 25, D: 16, nc: 3, nw: 2, fwd: 0, croof: false },
      feat(K, S, Y, o, k) {
        const [x0, x1] = [o.C[0] - 2, o.C[1] + 2],
          conc = 0xeceae0;
        B.shells(K, x0, x1, 3, o.C[2] + 0.6, 4.6, o.yc + 0.6, 6.2 * k, { post: 'vee', zg: 0.02, th: 0.45 });
        K.ink(S.rule.trim).slab(o.C[0], o.C[1], o.yc, o.yc + 0.4, o.C[2], 0.1);
        face(K, o.C, 'f', wd => {
          B.azulejo(K, -wd / 2 + 0.5, wd / 2 - 0.5, 3.6, o.yc - 0.5, 0.12, { s: 1.25 });
          B.board(K, 0, 6.6, 13, 1.5, S.sign[0], S.sign[1], 0.16);
        });
        for (const q of [o.L, o.R]) STATION.breakers(K, q, 0.5, o.yw - 0.7, 0.8, 1.25);
        // (the tower: it stands on the right wing's far end)
        const t = [o.R[1] - 10, o.R[1] - 1, -13, -3.5],
          y0 = o.yw + 0.3,
          n = Math.round(8 * k),
          y1 = y0 + n * 3.5;
        walls(K, t, y0, y1 + 5, conc);
        for (const f of 'flr')
          face(K, t, f, wd => {
            for (let l = 0; l < n; l++) {
              const y = y0 + 1 + l * 3.5;
              for (const s of [-1, 1])
                K.pane(s < 0 ? -wd / 2 + 0.7 : 0.1, y, s < 0 ? -0.1 : wd / 2 - 0.7, y + 2.2, {
                  mode: GLASS.room,
                  off: 0.03,
                });
            }
            K.ink(conc);
            const m = Math.round(wd / 1.5);
            for (let i = 0; i <= m; i++) {
              const x = -wd / 2 + 0.35 + ((wd - 0.7) * i) / m;
              K.slab(x - 0.12, x + 0.12, y0, y1, 0, 0.7, { skip: '-z-y' });
            }
          });
        band(K, t, y1, 0.4, S.rule.trim, 0.8);
        face(K, t, 'f', () => B.clock(K, 0, y1 + 2.7, 1.75, 0.05, { gap: 0.04 }));
      },
    },
    // a hotel's front of brick and stone: a row of gables along it, two turrets under pointed roofs, a tall clock
    // tower with a corner turret on each side of its tent of slate, ranks of pots
    british: {
      d: { cx: 16, wx: 27, D: 15, nc: 4, nw: 3 },
      feat(K, S, Y, o, k) {
        const R = S.rule,
          tent = (x, z, y, r, h) => {
            B.turned(
              K,
              x,
              z,
              y,
              [
                [r * 1.5, 0],
                [r * 1.05, h * 0.2],
                [0, h],
              ],
              4,
              R.roof.ink,
              { facet: true }
            );
            K.ink(GOLD, KIND.metal).cyl([x, y + h - 0.1, z], [x, y + h + r * 0.6, z], 0.09, 0.01, 4, false);
          };
        for (const s of [-1, 0, 1]) gabled(K, S, s * o.C[1] * 0.62, s ? 3 : 4.2, o.C[3], o.yc);
        for (const s of [-1, 1])
          for (const u of [0.22, 0.78]) gabled(K, S, s * (o.C[1] + (o.R[1] - o.R[0]) * u), 3, 0, o.yw);
        // the clock tower
        const t = [o.R[0] + 1.2, o.R[0] + 7.6, -9, -2.6],
          cx = (t[0] + t[1]) / 2,
          cz = (t[2] + t[3]) / 2,
          y1 = tower(K, S, t, o.yw, o.yw + 21 * k, { clock: o.yw + 17.6 * k, head: { kind: 'none' } });
        for (const f of [0.35, 0.62]) band(K, t, o.yw + 21 * k * f, 0.4, R.trim, 0.12);
        for (const x of [t[0], t[1]])
          for (const z of [t[2], t[3]]) {
            walls(K, [x - 0.7, x + 0.7, z - 0.7, z + 0.7], y1 - 3.4, y1 + 1.6, R.trim, '');
            tent(x, z, y1 + 1.6, 0.75, 3.4);
          }
        tent(cx, cz, y1, 3.3, 11.5);
        // turrets at the ends
        for (const s of [-1, 1]) {
          const x = s * (o.R[1] - 2.2);
          walls(K, [x - 2, x + 2, -4, 0.3], 0, o.yw + 2.6, R.wall);
          band(K, [x - 2, x + 2, -4, 0.3], o.yw + 2.3, 0.35, R.trim, 0.14);
          tent(x, -1.85, o.yw + 2.6, 2, 6.4);
        }
        for (const x of [-34, -24, 24, 34]) potted(K, S, x, -7.5, o.yw + 2.4, o.yw + 5.8, 5);
        for (const x of [-5, 5]) potted(K, S, x, -7.5, o.yc + 2.4, o.yc + 6, 6);
      },
    },
  };

  /* ---------- the units ---------- */
  /* a great station's 100 or 125 m: n pairs of tracks more, the roof, the subways, the building */
  function great(K, variant, n, len) {
    const S = STYLE[variant],
      h = len / 2,
      k = n > 3 ? 1.3 : 1,
      g = GRAND[variant],
      y = yard(K, S, -h, h, n),
      pose = cover(K, S, -h, h, n, y),
      d = { fwd: 1.0, doors: 5, ...g.d };
    Object.assign(d, {
      cx: d.cx * (n > 3 ? 1.25 : 1),
      wx: d.wx * (n > 3 ? 1.25 : 1),
      nc: d.nc + (n > 3 ? 1 : 0),
      nw: d.nw + (n > 3 ? 1 : 0),
    });
    K.at([0, y, -sideB(n)], () => g.feat(K, S, y, body(K, S, y, d), k));
    // the near platform: lamps, the name; a subway's mouth on every platform; benches on the first island
    for (let x = -h + 6.25; x < h; x += 12.5) lampAt(K, S, x, PN - 0.45);
    for (const x of [-30, 30]) {
      B.nameSign(K, x, PN - 0.3, y, S.sign[0], S.sign[1]);
      B.nameSign(K, x + 4, -mid(0) - 2.2, y, S.sign[0], S.sign[1]);
      B.bench(K, x - 8, -mid(0) + 2.2, y);
      B.bench(K, x - 8, PN - 0.5, y, 0x6a5a48, Math.PI);
    }
    // (between two of the roof's columns)
    for (const x of [-25, 25]) {
      well(K, x, (PE + PN) / 2 + 0.5, y);
      for (let i = 0; i < n; i++) well(K, x, -mid(i) + 1.9, y);
    }
    return { len, pose };
  }
  const unit = (name, title, len, budget, build) =>
    INFRA.def(name, {
      group: 'station',
      title,
      place: 'line',
      variants: STYLES,
      len,
      budget,
      clean: 0.6,
      ends: true,
      join: 'station',
      pairs: name.startsWith('station-hub') ? 5 : 3,
      tracks() {
        const l = STATION.lines(this.pairs);
        return { w: l, e: l };
      },
      build,
    });
  unit('station-big', 'Station of a big city', 100, 22000, (K, o) => great(K, o.variant, 3, 100));
  unit('station-hub', 'Station of a metropolis', 125, 30000, (K, o) => great(K, o.variant, 5, 125));
  for (const [name, n] of [
    ['station-big-hall', 3],
    ['station-hub-hall', 5],
  ])
    unit(name, 'Platforms of a great station under their roof, 25 m', 25, 5200, (K, o) => {
      const S = STYLE[o.variant],
        y = yard(K, S, -12.5, 12.5, n),
        pose = cover(K, S, -12.5, 12.5, n, y);
      for (const x of [-6.25, 6.25]) lampAt(K, S, x, PN - 0.45);
      B.bench(K, 0, -mid(0) + 2.2, y);
      return { len: 25, pose };
    });
})();
