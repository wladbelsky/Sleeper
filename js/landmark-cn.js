'use strict';
/* Landmarks: China, Hong Kong, Taiwan. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK;

  /* ---------- what these models share ---------- */
  const ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c)),
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    unit = a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  /* a face that leans or bends, as a function of (u across, v up), both 0 … 1: a, b its foot from left to right,
     d, c its top */
  const patch = (a, b, c, d) => (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
  /* which way such a face looks: its own normal, turned to agree with `out` */
  const facing = (f, out) => {
    const n = unit(cross(sub(f(1, 0), f(0, 0)), sub(f(0, 1), f(0, 0))));
    return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  const lifted = (f, n, off) => (u, v) => {
    const p = f(u, v);
    return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off];
  };
  /* nu × nv panes of glass on a face f that looks toward `out`, each lit by its own chance; o.pw: a pane's share of
     its bay, o.gap: the share of its height left as wall, o.off: how far it stands off the face, o.tint, o.mode */
  function glaze(K, f, nu, nv, out, o = {}) {
    const pw = o.pw ?? 0.76,
      g = o.gap ?? 0.25,
      n = facing(f, out),
      m = lifted(f, n, o.off ?? 0.3);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const u0 = (i + (1 - pw) / 2) / nu,
          u1 = (i + (1 + pw) / 2) / nu,
          v0 = (j + g / 2) / nv,
          v1 = (j + 1 - g / 2) / nv;
        K.glass(o.mode ?? GLASS.room, 0, o.tint).quadO(m(u0, v0), m(u1, v0), m(u1, v1), m(u0, v1), n);
      }
  }
  /* bars drawn on such a face: segs [[u0, v0, u1, v1], …], r their radius */
  function lines(K, f, segs, out, r, col, off = 0.6) {
    const m = lifted(f, facing(f, out), off);
    ink(K, col);
    for (const [u0, v0, u1, v1] of segs) K.cyl(m(u0, v0), m(u1, v1), r, r, 3, false);
  }
  /* n corners round (cx, cz) at radius r, as [x, z]: a flat side toward +z (n = 4: a square of half-width r / √2;
     sx, sz stretch it) */
  const ngon = (cx, cz, n, r, sx = 1, sz = 1) =>
    Array.from({ length: n }, (_, i) => {
      const a = Math.PI / n + (i / n) * TAU;
      return [cx + r * sx * Math.cos(a), cz + r * sz * Math.sin(a)];
    });
  /* the corners of a rectangle of half-sizes hx, hz */
  const rect = (cx, cz, hx, hz) => [
    [cx + hx, cz + hz],
    [cx - hx, cz + hz],
    [cx - hx, cz - hz],
    [cx + hx, cz - hz],
  ];
  /* a skirt of roof as China builds it: from the eaves `c0` (corners [x, z] at height y, each turned up by `up`) in
     and up, hollow, to the corners `c1`, `rise` higher; its underside closed. o.bands: how many strips (3), o.mid:
     false leaves out the points between corners (a small roof far away) */
  function skirt(K, c0, c1, y, rise, up, col, o = {}) {
    const n = c0.length,
      m = o.bands ?? 3,
      rings = [];
    for (let k = 0; k <= m; k++) {
      const t = k / m,
        yy = y + rise * t ** 1.5,
        lift = up * (1 - t) ** 2,
        pts = [];
      for (let i = 0; i < n; i++) {
        const a = mix(c0[i], c1[i], t),
          b = mix(c0[(i + 1) % n], c1[(i + 1) % n], t);
        pts.push([a[0], yy + lift, a[1]]);
        if (o.mid !== false) pts.push([(a[0] + b[0]) / 2, yy, (a[1] + b[1]) / 2]);
      }
      rings.push({ pts });
    }
    ink(K, col).loft(rings, { caps: 'back', crease: o.crease ?? 28 });
    return y + rise;
  }

  /* the storeys of an eight-sided pagoda: N of them from y, H high in all, each lower than the one under it by the
     ratio o.q, the radius from r0 to r1; each under its eaves (o.ov out, o.rise high, the corners up by o.up).
     o.win: true — arched windows that light; false — dark doors; not given: none. Gives the top's height */
  function tiers(K, cx, cz, y, N, r0, r1, H, wall, roof, o = {}) {
    const q = o.q ?? 0.95,
      h0 = (H * (1 - q)) / (1 - q ** N),
      A = Math.cos(Math.PI / 8),
      rise = o.rise ?? 1;
    for (let i = 0; i < N; i++) {
      const h = h0 * q ** i,
        r = r0 + ((r1 - r0) * i) / N,
        rn = r0 + ((r1 - r0) * (i + 1)) / N,
        y0 = y;
      LMK.drum(K, cx, cz, y, r, h, 8, wall, { facet: true, r1: rn });
      skirt(K, ngon(cx, cz, 8, r + (o.ov ?? 1.2)), ngon(cx, cz, 8, rn), y + h - rise, rise, o.up ?? 0.4, roof, {
        bands: o.bands ?? 2,
        mid: o.mid ?? false,
      });
      if (o.win != null)
        for (const k of [-1, 0, 1])
          K.at([cx, 0, cz, (k * Math.PI) / 4], () => {
            if (o.win) B.win(K, 0, y0 + h * 0.18, r * 0.3, h * 0.44, { arch: 'round', off: r * A + 0.15 });
            else K.ink(0x2a211c).rect(-r * 0.11, y0 + h * 0.18, r * 0.11, y0 + h * 0.52, r * A + 0.15);
          });
      y += h;
    }
    return y;
  }

  /* a robed figure's body: rings of an ellipse from the hem up — prof [[y, rx, rz, dz], …], dz how far a ring
     stands forward of (x, z) */
  const robe = (K, x, z, prof, col, n = 12) =>
    ink(K, col).loft(
      prof.map(([y, rx, rz, dz = 0]) => ({
        pts: Array.from({ length: n }, (_, j) => [
          x + rx * Math.cos((j / n) * TAU),
          y,
          z + dz + rz * Math.sin((j / n) * TAU),
        ]),
      })),
      { caps: 'both', crease: 50 }
    );

  /* the CCTV Headquarters, Beijing: 234 m, a loop on a square of 160 m — two towers that lean 6° toward each other,
     an L of nine storeys at their feet, an L of fourteen overhanging at the top (75 m out); dark glass under a
     diagrid. Seen from the corner the overhang reaches for */
  LMK.def('beijing', {
    city: 'Beijing|CN',
    title: 'the CCTV Headquarters',
    h: 234,
    w: 228.5,
    budget: 5000,
    build: K => {
      const GL = 0x5b6670,
        TINT = 0x27323c,
        LN = 0xaab3ba,
        H = 234,
        S = 48,
        C = 56,
        D = 24.6,
        Y0 = 178,
        T = C - D,
        OUT = [
          [0, 0, 1],
          [-1, 0, 0],
          [0, 0, -1],
          [1, 0, 0],
        ],
        X = [0.012, 0.25, 0.5, 0.75].flatMap(v => [
          [0, v, 1, v > 0.2 ? v + 0.25 : 0.25],
          [1, v, 0, v > 0.2 ? v + 0.25 : 0.25],
        ]),
        G = { tint: TINT, off: 0.35, pw: 0.84, gap: 0.16 };
      K.at([0, 0, 0, -Math.PI / 4], () => {
        /* a tower on (cx, cz) whose head stands (dx, dz) off its foot */
        const tower = (cx, cz, dx, dz) => {
          const at = y =>
              [
                [1, 1],
                [-1, 1],
                [-1, -1],
                [1, -1],
              ].map(([a, b]) => [cx + (dx * y) / H + (a * S) / 2, y, cz + (dz * y) / H + (b * S) / 2]),
            r0 = at(0),
            r1 = at(H);
          K.ink(GL).loft([{ pts: r0 }, { pts: r1 }], { crease: 1 });
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4,
              f = patch(r0[i], r0[j], r1[j], r1[i]);
            glaze(K, f, 4, 13, OUT[i], G);
            lines(K, f, X, OUT[i], 0.5, LN, 0.8);
          }
        };
        tower(-C, C, D, -D);
        tower(C, -C, -D, D);
        // the overhang: one arm from each tower's head to the corner
        const a1 = [-T - S / 2, T + S / 2, T - S / 2, T + S / 2],
          a2 = [T - S / 2, T + S / 2, -T - S / 2, T - S / 2];
        K.ink(GL).slab(a1[0], a1[1], Y0, H, a1[2], a1[3]);
        K.slab(a2[0], a2[1], Y0, H, a2[2], a2[3]);
        LMK.curtain(K, [T - S / 2, a1[1], a1[2], a1[3]], 'fr', Y0 + 2, H - 2, 4, 13, { ...G, side: 4 });
        LMK.curtain(K, a2, 'r', Y0 + 2, H - 2, 4, 13, { ...G, side: 5 });
        lines(
          K,
          patch([T - S / 2, Y0, a1[3]], [a1[1], Y0, a1[3]], [a1[1], H, a1[3]], [T - S / 2, H, a1[3]]),
          [
            [0, 0, 0.5, 1],
            [0.5, 1, 1, 0],
            [0, 1, 0.5, 0],
            [0.5, 0, 1, 1],
          ],
          [0, 0, 1],
          0.5,
          LN,
          0.8
        );
        lines(
          K,
          patch([a2[1], Y0, a1[3]], [a2[1], Y0, a2[2]], [a2[1], H, a2[2]], [a2[1], H, a1[3]]),
          [
            [0, 0, 0.25, 1],
            [0.25, 1, 0.5, 0],
            [0.5, 0, 0.75, 1],
            [0.75, 1, 1, 0],
            [0, 1, 0.25, 0],
            [0.25, 0, 0.5, 1],
            [0.5, 1, 0.75, 0],
            [0.75, 0, 1, 1],
          ],
          [1, 0, 0],
          0.5,
          LN,
          0.8
        );
        // the L at their feet, round the far corner
        const b1 = [-80, C - S / 2, -80, -C + S / 2],
          b2 = [-80, -C + S / 2, -C + S / 2, C - S / 2];
        LMK.mass(K, b1, 0, 45, GL);
        LMK.mass(K, b2, 0, 45, GL);
        LMK.curtain(K, b1, 'f', 3, 43, 8, 13, G);
        LMK.curtain(K, b2, 'r', 3, 43, 5, 13, { ...G, side: 5 });
      });
    },
  });

  /* the Canton Tower, Guangzhou: 604 m with its mast, the roof at 454 m; a lattice of 24 straight columns from an
     ellipse of 80 × 60 m at the foot to one of 54 × 40.5 m at the top, turned so that the waist — about 30 m across
     — comes at 280 m; a core inside, blocks of floors in it */
  LMK.def('guangzhou', {
    city: 'Guangzhou|CN',
    title: 'the Canton Tower',
    h: 604,
    w: 82.4,
    budget: 6000,
    build: K => {
      const ST = 0xe2e5e8,
        CORE = 0x5d6a74,
        TINT = 0x2c4050,
        N = 24,
        HT = 454,
        TW = (80 * Math.PI) / 180,
        foot = i => {
          const a = (i / N) * TAU;
          return [40 * Math.cos(a), 0, 30 * Math.sin(a)];
        },
        head = i => {
          const a = (i / N) * TAU + TW,
            x = 27 * Math.cos(a),
            z = 20.25 * Math.sin(a);
          return [(x - z) * Math.SQRT1_2, HT, (x + z) * Math.SQRT1_2];
        },
        at = (i, y, k = 1) => {
          const p = mix(foot(i), head(i), y / HT);
          return [p[0] * k, y, p[2] * k];
        },
        round = (y, k) => Array.from({ length: N }, (_, i) => at(i, y, k)),
        YS = [0, 38, 76, 114, 152, 190, 228, 266, 304, 342, 380, 418, 454];
      LMK.frame(
        K,
        YS.map(y => round(y, 1)),
        ST,
        { pitch: 9.5, bar: 0.1, mode: LATTICE.rails, chord: 1.2 }
      );
      // the far side of the lattice, seen through the near one
      for (let s = 0; s + 1 < YS.length; s++) {
        const a = round(YS[s], 0.97),
          b = round(YS[s + 1], 0.97);
        K.lattice(ST, 9.5, 0.1, LATTICE.rails);
        for (let j = 0; j < N; j++) {
          const k = (j + 1) % N;
          K.quadO(a[j], a[k], b[k], b[j], [-(a[j][0] + a[k][0]), 0, -(a[j][2] + a[k][2])]);
        }
      }
      LMK.drum(K, 0, 0, 0, 8.5, 450, 12, CORE);
      // the blocks of floors inside the lattice
      for (const [y0, y1] of [
        [0, 30],
        [84, 118],
        [148, 170],
        [334, 356],
        [408, 452],
      ]) {
        const m = Math.round((y1 - y0) / 11);
        K.loft(
          Array.from({ length: m + 1 }, (_, i) => ({ pts: round(y0 + ((y1 - y0) * i) / m, 0.86) })),
          { crease: 40, cell: () => void K.glass(GLASS.room, 0, TINT) }
        );
        K.ink(CORE);
        if (y0) K.cap(round(y0, 0.86), [0, -1, 0]);
        K.cap(round(y1, 0.86), [0, 1, 0]);
      }
      K.ink(ST).cap(round(HT, 1), [0, 1, 0]);
      K.ink(0xb9c0c6, KIND.metal).cyl([0, HT, 0], [0, 520, 0], 3.4, 2, 6, false);
      K.cyl([0, 520, 0], [0, 604, 0], 1.7, 0.3, 5);
    },
  });

  /* the Ping An Finance Centre, Shenzhen: 599 m with its spire, 115 floors; a square of 58 m with its corners cut,
     drawn in from two thirds of its height to a point; stainless piers, chevrons of steel at the corners' feet;
     a podium of ten storeys beside it */
  LMK.def('shenzhen', {
    city: 'Shenzhen|CN',
    title: 'the Ping An Finance Centre',
    h: 599,
    w: 117,
    budget: 5000,
    build: K => {
      const ST = 0xc6ccd1,
        BODY = 0x8f9aa3,
        TINT = 0x2e4254,
        PROF = [
          [0, 29],
          [60, 28.2],
          [300, 26.6],
          [440, 24],
          [520, 19.4],
          [562, 11.5],
          [582, 3.4],
        ],
        at = ([y, hw]) => {
          const c = hw - Math.min(6, hw * 0.24);
          return [
            [hw, -c],
            [hw, c],
            [c, hw],
            [-c, hw],
            [-hw, c],
            [-hw, -c],
            [-c, -hw],
            [c, -hw],
          ].map(([x, z]) => [x, y, z]);
        },
        R = PROF.map(at);
      K.loft(
        R.map(pts => ({ pts })),
        { caps: 'front', crease: 20, cell: (i, j) => void (j % 2 ? K.ink(ST, KIND.metal) : K.ink(BODY)) }
      );
      // the glazing between the piers of the three faces the camera sees
      for (let i = 0; i + 1 < R.length; i++)
        for (const [j, out] of [
          [0, [1, 0, 0]],
          [2, [0, 0, 1]],
          [4, [-1, 0, 0]],
        ]) {
          const lr = j === 0 ? [1, 0] : [j + 1, j];
          glaze(
            K,
            patch(R[i][lr[0]], R[i][lr[1]], R[i + 1][lr[1]], R[i + 1][lr[0]]),
            i > 4 ? 2 : 6,
            Math.max(1, Math.round((PROF[i + 1][0] - PROF[i][0]) / 13.5)),
            out,
            { tint: TINT, off: 0.5, pw: 0.64, gap: 0.14 }
          );
        }
      // the chevrons at the corners' feet
      K.ink(ST, KIND.metal);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const top = [sx * 26.6, 72, sz * 26.6];
          K.cyl([sx * 30.4, 1.8, sz * 21], top, 1.8, 1.3, 5);
          K.cyl([sx * 21, 1.8, sz * 30.4], top, 1.8, 1.3, 5);
        }
      K.cyl([0, 582, 0], [0, 599, 0], 2, 0.3, 6);
      // the podium
      const p = box(-56, -8, 56, 66);
      LMK.mass(K, p, 0, 52, 0xb9b4a8);
      B.band(K, p, 50, 2, 0xc9c5ba, 0.6);
      LMK.curtain(K, p, 'fl', 4, 48, 7, 11, { tint: TINT, side: 8 });
    },
  });

  /* Raffles City, Chongqing: eight towers like sails, their bellies toward the meeting of the rivers — two of
     354.5 m in front, behind them four of 250 m that carry the Crystal (a glazed tube 300 m long, 32.5 m wide and
     26.5 m high), one more of 250 m at either end; a podium 400 m long */
  LMK.def('chongqing', {
    city: 'Chongqing|CN',
    title: 'Raffles City Chongqing',
    h: 354.5,
    w: 410,
    budget: 6000,
    build: K => {
      const WH = 0xcdd3d8,
        TINT = 0x2b4356,
        M = 12;
      /* a tower W wide and D deep at its foot, H high: its front bows out and comes back, its back follows */
      const sail = (cx, cz, H, W, D) => {
        const R = Array.from({ length: M + 1 }, (_, i) => {
          const v = i / M,
            y = v * H,
            hw = (W / 2) * (1 - 0.1 * v - 0.3 * v ** 4),
            zf = cz + D / 2 + 0.42 * D * Math.sin(Math.PI * 0.8 * v),
            zb = cz - D / 2 + 0.62 * D * v ** 1.6;
          return [
            [cx + hw, y, zb],
            [cx + hw, y, zf],
            [cx - hw, y, zf],
            [cx - hw, y, zb],
          ];
        });
        K.ink(WH).loft(
          R.map(pts => ({ pts })),
          { caps: 'front', crease: 30 }
        );
        for (let i = 0; i < M; i++) {
          const a = R[i],
            b = R[i + 1],
            o = { tint: TINT, off: 0.35, pw: 0.78, gap: 0.12 };
          glaze(K, patch(a[2], a[1], b[1], b[2]), 3, 1, [0, 0, 1], o);
          glaze(K, patch(a[1], a[0], b[0], b[1]), 2, 1, [1, 0, 0], o);
          glaze(K, patch(a[3], a[2], b[2], b[3]), 2, 1, [-1, 0, 0], o);
        }
      };
      const pod = [-205, 205, -78, 84];
      LMK.mass(K, pod, 0, 30, 0xb3aea3);
      LMK.curtain(K, pod, 'flr', 4, 28, 30, 12, { tint: TINT, side: 12 });
      for (const x of [-37.5, 37.5]) sail(x, 46, 354.5, 38, 42);
      for (const x of [-112.5, -37.5, 37.5, 112.5]) sail(x, -30, 238, 36, 40);
      for (const x of [-186, 186]) sail(x, -36, 250, 36, 40);
      // the Crystal on the four, bowed a little in plan
      const n = 10,
        zc = x => -15 - 12 * (x / 150) ** 2;
      K.loft(
        Array.from({ length: 13 }, (_, i) => {
          const x = -150 + 25 * i,
            k = i === 0 || i === 12 ? 0.55 : 1;
          return {
            pts: Array.from({ length: n }, (_, j) => [
              x,
              251.2 + 13.25 * k * Math.sin((j / n) * TAU),
              zc(x) - 16.25 * k * Math.cos((j / n) * TAU),
            ]),
          };
        }),
        { caps: 'both', crease: 40, cell: (i, j) => void (j < 5 ? K.glass(GLASS.room, 0, TINT) : K.ink(WH)) }
      );
      // the bridges from it to the two tall towers
      for (const x of [-37.5, 37.5]) K.ink(WH).slab(x - 5, x + 5, 246, 252, 0, 40);
    },
  });

  /* the Tianjin Eye: a wheel of 110 m on Yongle Bridge, its top 120 m over the Hai River; 48 capsules; the wheel
     stands between the bridge's two roadways, on legs that splay to the piers */
  LMK.def('tianjin', {
    city: 'Tianjin|CN',
    title: 'the Tianjin Eye',
    h: 120,
    w: 250,
    build: K => {
      const WH = 0xe6e8ea,
        CON = 0xaaa69d,
        CY = 64.5,
        R = 52.5,
        N = 48,
        p = (i, r, z) => [r * Math.cos((i / N) * TAU), CY + r * Math.sin((i / N) * TAU), z];
      // the bridge: two roadways on piers, three spans
      for (const s of [-1, 1]) {
        K.ink(CON).slab(-125, 125, 7, 9.4, Math.min(s * 5, s * 17), Math.max(s * 5, s * 17));
        for (const [x0, x1] of [
          [-113, -45],
          [-39, 39],
          [45, 113],
        ])
          LMK.archway(K, x0, x1, Math.min(s * 15, s * 17), Math.max(s * 15, s * 17), 1.5, 6.4, 7, CON, { top: false });
        K.ink(WH).slab(-125, 125, 9.4, 10.4, s * 17 - 0.2, s * 17 + 0.2);
      }
      for (const x of [-119, -42, 42, 119])
        K.ink(CON).slab(x - (Math.abs(x) > 100 ? 6 : 3), x + (Math.abs(x) > 100 ? 6 : 3), 0, 7, -17, 17, {
          skip: '-y',
        });
      // the wheel: a rim of trussed steel (drawn as open ironwork, a face each way), spokes, capsules
      for (let i = 0; i < N; i++) {
        LMK.web(K, p(i, R - 4.5, 1.5), p(i + 1, R - 4.5, 1.5), p(i + 1, R, 1.5), p(i, R, 1.5), [0, 0, 1], WH, {
          pitch: 4.5,
          bar: 0.16,
        });
        LMK.web(K, p(i, R - 4.5, -1.5), p(i + 1, R - 4.5, -1.5), p(i + 1, R, -1.5), p(i, R, -1.5), [0, 0, -1], WH, {
          pitch: 4.5,
          bar: 0.16,
        });
      }
      K.ink(WH);
      for (const r of [R - 4.5, R]) for (let i = 0; i < N; i++) K.cyl(p(i, r, 0), p(i + 1, r, 0), 0.6, 0.6, 3, false);
      for (let i = 0; i < N; i += 2) K.cyl([0, CY, i % 4 ? 1.5 : -1.5], p(i, R - 4.5, 0), 0.22, 0.22, 3, false);
      for (let i = 0; i < N; i++) {
        const c = p(i + 0.5, R + 1.9, 0);
        K.ink(WH).box(c[0], c[1], c[2], 2.4, 2.4, 3.4);
        K.glass(GLASS.bright, 0, 0x3a5a70).box(c[0], c[1] + 0.2, c[2], 2.5, 1.1, 3.5, { skip: '+y-y' });
      }
      K.ink(WH).cyl([0, CY, -9], [0, CY, 9], 3.4, 3.4, 10);
      for (const sz of [-1, 1])
        for (const sx of [-1, 1]) K.cyl([sx * 42, 7.5, sz * 12], [0, CY, sz * 8], 2.3, 1.6, 8, false);
    },
  });

  /* the Yellow Crane Tower, Wuhan: 51.4 m, five storeys on a square of 30 m, a gable out of every side of every
     storey, yellow tiles, red columns */
  LMK.def('wuhan', {
    city: 'Wuhan|CN',
    title: 'the Yellow Crane Tower',
    h: 51.4,
    w: 46,
    build: K => {
      const RD = 0x8a3a2c,
        YE = [0xd9a52e, 0.8, RIB.x, 0.4],
        HW = [14, 12.8, 11.6, 10.4, 9.2],
        SH = 7.4;
      LMK.mass(K, box(0, 0, 46, 46), 0, 2.4, 0xa9a396, { t: [1.2, 1.2] });
      let y = 2.4;
      HW.forEach((hw, i) => {
        const b = box(0, 0, 2 * hw, 2 * hw),
          nx = HW[i + 1] ?? 0.5,
          top = y + SH;
        B.walls(K, b, y, top + 0.8, RD);
        B.band(K, b, y, 1, 0x6b2b21, 1.1);
        B.band(K, b, top - 1, 1, 0x35606a, 0.3);
        wins(K, b, 'flr', y + 1.8, top - 1.4, 1, 5, 1.7, 3.4, { frame: 0xc9b07a, fw: 0.18 });
        // a gable out of each side the camera sees
        for (const ry of [0, Math.PI / 2, -Math.PI / 2])
          K.at([0, top, 0, ry], () => {
            const zf = hw + 3.4,
              gw = 4.4,
              gh = 3.3;
            K.ink(0xcfc2a2).poly(
              [
                [-gw, 0.4],
                [gw, 0.4],
                [0, gh],
              ],
              zf
            );
            ink(K, YE).quadO(
              [-gw - 0.7, 0.2, zf + 0.5],
              [0, gh + 0.4, zf + 0.5],
              [0, gh + 0.4, hw],
              [-gw - 0.7, 0.2, hw],
              [-1, 1, 0]
            );
            K.quadO(
              [gw + 0.7, 0.2, zf + 0.5],
              [0, gh + 0.4, zf + 0.5],
              [0, gh + 0.4, hw],
              [gw + 0.7, 0.2, hw],
              [1, 1, 0]
            );
          });
        skirt(K, rect(0, 0, hw + 4.2, hw + 4.2), rect(0, 0, nx, nx), top, i < 4 ? 2.5 : 5.2, 1.5, YE, {
          bands: i < 4 ? 3 : 4,
        });
        y = top + 1.2;
      });
      K.ink(0xd8ae3c, KIND.metal);
      LMK.ball(K, 0, 49.6, 0, 0.9, null, 8, 5);
      K.cyl([0, 50, 0], [0, 51.4, 0], 0.45, 0.08, 6);
    },
  });

  /* the Giant Wild Goose Pagoda, Xi'an: 64.5 m with its platform of 4.2 m (45 m square); seven storeys of brick on
     a square of 25.5 m, each drawn in, corbelled eaves, an arched door in every face */
  LMK.def('xian', {
    city: 'Xi’an|CN',
    title: 'the Giant Wild Goose Pagoda',
    h: 64.5,
    w: 46,
    build: K => {
      const BR = [0xb79a70, 2.4, RIB.x, 0.22],
        EA = 0x9c8360,
        SH = [10.5, 8.4, 7.6, 6.9, 6.3, 5.8, 5.4];
      LMK.mass(K, box(0, 0, 46, 46), 0, 4.2, 0xa59880, { t: [0.8, 0.8] });
      let y = 4.2;
      SH.forEach((h, i) => {
        const hw = 12.7 - i * 1.1,
          b = box(0, 0, 2 * hw, 2 * hw),
          e = box(0, 0, 2 * hw - 0.9, 2 * hw - 0.9);
        LMK.mass(K, b, y, y + h, BR, { t: [0.45, 0.45] });
        B.band(K, e, y + h - 1.9, 0.7, EA, 0.5);
        B.band(K, e, y + h - 1.2, 1.2, EA, 1.1);
        for (const s of 'flr')
          B.face(K, b, s, () => LMK.hole(K, 0, y + 0.6, i ? 1.7 : 2.6, i ? 2.9 : 4.2, 'round', 0.35, 0x3a3128));
        y += h;
      });
      LMK.pyramid(K, 0, 0, y, 13.6, 5, EA);
      LMK.drum(K, 0, 0, y + 4, 1, 1.6, 8, EA);
      LMK.ball(K, 0, y + 6.4, 0, 1.1, 0x8c7a5a, 8, 5);
      K.cyl([0, y + 7, 0], [0, 64.5, 0], 0.35, 0.08, 5);
    },
  });

  /* the Leifeng Pagoda, Hangzhou (rebuilt 2002): 71.7 m — an eight-sided base in two steps, five storeys under
     roofs of dark copper, a gilt spire */
  LMK.def('hangzhou', {
    city: 'Hangzhou|CN',
    title: 'the Leifeng Pagoda',
    h: 71.7,
    w: 43,
    build: K => {
      const ST = 0xa39d90,
        WL = 0x8c4a34,
        RF = [0x4f4538, 0.7, RIB.x, 0.35],
        RS = [12.6, 11.4, 10.3, 9.3, 8.4],
        A = Math.cos(Math.PI / 8);
      LMK.drum(K, 0, 0, 0, 23, 5, 8, ST, { facet: true });
      LMK.drum(K, 0, 0, 5, 18, 4.8, 8, ST, { facet: true });
      let y = 9.8;
      RS.forEach((r, i) => {
        LMK.drum(K, 0, 0, y, r, 7, 8, WL, { facet: true });
        LMK.drum(K, 0, 0, y, r + 1.3, 1, 8, 0x3b2c24, { facet: true });
        for (let k = -2; k <= 2; k++)
          K.at([0, 0, 0, (k * Math.PI) / 4], () =>
            B.win(K, 0, y + 1.7, r * 0.34, 3.6, { arch: 'round', frame: 0xd8c9a0, fw: 0.25, off: r * A + 0.15 })
          );
        for (const [x, z] of ngon(0, 0, 8, r)) K.ink(0x6e2a20).cyl([x, y + 1, z], [x, y + 6.2, z], 0.5, 0.5, 4, false);
        skirt(
          K,
          ngon(0, 0, 8, r + (i ? 3.8 : 5)),
          ngon(0, 0, 8, RS[i + 1] ?? 1.2),
          y + 6.2,
          i < 4 ? 2.4 : 6.5,
          1.2,
          RF,
          { bands: i < 4 ? 3 : 4 }
        );
        y += 8.6;
      });
      // the spire: a ball, five rings, a rod
      K.ink(0xd2a43c, KIND.metal);
      LMK.drum(K, 0, 0, 56.4, 1.3, 1.6, 8, null);
      LMK.ball(K, 0, 59.2, 0, 1.5, null, 10, 6);
      for (let i = 0; i < 5; i++) K.cyl([0, 61 + i * 1.3, 0], [0, 61.6 + i * 1.3, 0], 1.7 - i * 0.2, 1.7 - i * 0.2, 8);
      K.cyl([0, 60, 0], [0, 71.7, 0], 0.4, 0.1, 5);
    },
  });

  /* Saint Sophia Cathedral, Harbin: 53.35 m; red brick on a cross, a great green onion on a sixteen-sided drum,
     tents over the arms, the tallest over the bell tower at the door */
  LMK.def('harbin', {
    city: 'Harbin|CN',
    title: 'Saint Sophia Cathedral',
    h: 53.35,
    w: 36,
    build: K => {
      const BR = [0x8b4a3a, 0.6, RIB.y, 0.25],
        TR = 0xa35f4a,
        GR = 0x47695a,
        GOLD = 0xd6a83a,
        nave = box(0, 0, 21, 36),
        tr = box(0, -2, 35, 15),
        W = { arch: 'round', frame: TR, fw: 0.35 },
        cross = (x, y, z, h) => {
          K.ink(GOLD, KIND.metal).cyl([x, y, z], [x, y + h, z], h * 0.035, h * 0.035, 4);
          K.slab(x - h * 0.22, x + h * 0.22, y + h * 0.66, y + h * 0.72, z - 0.1, z + 0.1);
          K.slab(x - h * 0.13, x + h * 0.13, y + h * 0.82, y + h * 0.87, z - 0.1, z + 0.1);
        },
        tent = (x, z, y, w, h, n) => {
          if (n === 4) LMK.pyramid(K, x, z, y, w, h, GR);
          else LMK.cone(K, x, z, y, w / 2, h, n, GR);
          LMK.drum(K, x, z, y + h - 1.2, 0.6, 1.8, 6, GR);
          LMK.onion(K, x, z, y + h + 0.6, w * 0.13, w * 0.26, 8, GR);
          cross(x, y + h + 0.5 + w * 0.2, z, w * 0.32);
        };
      B.walls(K, nave, 0, 17, BR);
      B.walls(K, tr, 0, 17, BR);
      B.band(K, nave, 16, 1, TR, 0.4);
      B.band(K, tr, 16, 1, TR, 0.4);
      B.roof(K, nave, 17, P.gable(3.2), GR, { ov: 0.6, ridge: 'z' });
      B.roof(K, tr, 17, P.gable(3.2), GR, { ov: 0.6, ridge: 'x' });
      wins(K, box(0, 11.75, 21, 12.5), 'lr', 5, 15, 1, 2, 1.8, 7.5, { ...W, side: 2 });
      wins(K, tr, 'lr', 5, 15, 1, 2, 1.8, 7.5, { ...W, side: 2 });
      B.face(K, tr, 'f', () => {
        for (const x of [-14, 14]) B.win(K, x, 5, 1.8, 7.5, { ...W, off: 0.15 });
      });
      B.face(K, nave, 'f', () => {
        for (const x of [-7.6, 7.6]) B.win(K, x, 5, 1.6, 7, { ...W, off: 0.15 });
      });
      // the bell tower over the door
      const t = box(0, 17.5, 10, 8);
      B.walls(K, t, 0, 25, BR);
      B.band(K, t, 24, 1, TR, 0.4);
      B.face(K, t, 'f', () => {
        LMK.hole(K, 0, 0, 3.6, 6.6, 'round', 0.2, 0x2c2420);
        B.win(K, 0, 9.5, 2, 5, { ...W, off: 0.15 });
        LMK.hole(K, 0, 17.5, 2.4, 4.6, 'round', 0.2, 0x2c2420);
      });
      for (const s of 'lr') B.face(K, t, s, () => LMK.hole(K, 0, 17.5, 2.2, 4.6, 'round', 0.2, 0x2c2420));
      tent(0, 17.5, 25, 11.2, 10.5, 8);
      // the tents over the arms
      for (const [x, z] of [
        [-13.5, -2],
        [13.5, -2],
        [0, -14],
      ]) {
        B.walls(K, box(x, z, 8, 8), 17, 20.5, BR);
        tent(x, z, 20.5, 9.2, 8, 4);
      }
      // the drum and the great onion
      LMK.drum(K, 0, -2, 17, 8.6, 13, 16, BR);
      ring(16, 8.6 * Math.cos(Math.PI / 16), (x, z, a) => {
        if (z > -1)
          K.at([x, 20, z - 2, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.5, 7.6, { ...W, fw: 0.3, off: 0.15 }));
      });
      B.turned(
        K,
        0,
        -2,
        30,
        [
          [8.6, 0],
          [9.4, 0.3],
          [9.4, 1],
          [8.6, 1.2],
        ],
        16,
        TR,
        { caps: 'none' }
      );
      LMK.onion(K, 0, -2, 31, 10.4, 16, 16, GR);
      LMK.ball(K, 0, 47.2, -2, 0.9, GOLD, 8, 5);
      cross(0, 46.4, -2, 6.95);
    },
  });

  /* the Iron Pagoda, Kaifeng: 55.88 m, thirteen storeys, eight sides of 4.16 m at the foot; glazed brick the
     colour of rusted iron */
  LMK.def('kaifeng', {
    city: 'Kaifeng|CN',
    title: 'the Iron Pagoda',
    h: 55.9,
    w: 14,
    build: K => {
      const BR = [0x7b5238, 0.5, RIB.y, 0.3],
        EA = 0x5a3f2e,
        DK = 0x2a211c,
        A = Math.cos(Math.PI / 8);
      LMK.drum(K, 0, 0, 0, 7.5, 1, 8, 0x9a9488, { facet: true });
      let y = 1;
      for (let i = 0; i < 13; i++) {
        const h = 4.95 * 0.955 ** i,
          r = 5.4 - 0.2 * i,
          r1 = r - 0.2;
        LMK.drum(K, 0, 0, y, r, h, 8, BR, { facet: true, r1 });
        B.turned(
          K,
          0,
          0,
          y + h - 0.9,
          [
            [r1, 0],
            [r + 1, 0.35],
            [r + 1, 0.6],
            [r1, 1.05],
          ],
          8,
          EA,
          { facet: true, caps: 'none' }
        );
        for (const k of i ? [-1, 0, 1] : [0])
          K.at([0, 0, 0, (k * Math.PI) / 4], () => {
            if (i) K.ink(DK).rect(-0.4, y + 1, 0.4, y + 2.2, r * A + 0.15);
            else LMK.hole(K, 0, y, 1.4, 2.8, 'round', r * A + 0.15, DK);
          });
        y += h;
      }
      LMK.cone(K, 0, 0, y, 3.7, 2.6, 8, EA);
      K.ink(0x8a6a3c, KIND.metal);
      LMK.ball(K, 0, y + 3, 0, 0.8, null, 8, 5);
      LMK.ball(K, 0, y + 4.1, 0, 0.5, null, 8, 5);
      K.cyl([0, y + 2, 0], [0, 55.9, 0], 0.25, 0.06, 5);
    },
  });

  /* the Pavilion of Prince Teng, Nanchang (rebuilt 1989): 57.5 m — a stone platform of 12 m in two steps, the hall
     of three roofs and a hip-and-gable roof over them, green tiles; galleries to a small pavilion at either end */
  LMK.def('nanchang', {
    city: 'Nanchang|CN',
    title: 'the Pavilion of Prince Teng',
    h: 57.5,
    w: 131,
    build: K => {
      const ST = 0xa9a294,
        WHT = 0xd9d6cc,
        RD = 0x8f3526,
        GR = [0x3f6a54, 0.8, RIB.x, 0.4],
        TL = 0x3a6a78,
        Z = -2,
        p1 = box(0, 0, 129, 44),
        p2 = box(0, Z, 78, 36);
      LMK.mass(K, p1, 0, 6, ST, { t: [0.6, 0.6] });
      B.band(K, box(0, 0, 127.8, 42.8), 6, 1, WHT, 0.1);
      LMK.mass(K, p2, 6, 12, ST, { t: [0.6, 0.6] });
      B.band(K, box(0, Z, 76.8, 34.8), 12, 1, WHT, 0.1);
      K.ink(0xb9b3a6).prism(
        [
          [0, 15.4],
          [12, 15.4],
          [0, 31],
        ],
        -8,
        8
      );
      // the hall: three storeys, each under its skirt of roof, and the upper hall
      let y = 12;
      const S = [
        [16, 11.5, 8.5],
        [14, 10, 7.8],
        [12, 8.6, 7.8],
        [10, 7, 6.4],
      ];
      S.forEach(([hx, hz, h], i) => {
        const b = box(0, Z, 2 * hx, 2 * hz),
          n = S[i + 1];
        B.walls(K, b, y, y + h + (n ? 0.8 : 0), RD);
        if (i) B.band(K, b, y, 0.9, WHT, 1);
        B.band(K, b, y + h - 1.1, 1.1, TL, 0.3);
        wins(K, b, 'flr', y + 1.6, y + h - 1.3, 1, 7 - i, 1.7, h - 4, { frame: 0xc9b07a, fw: 0.18, side: 4 });
        if (n) skirt(K, rect(0, Z, hx + 4.6, hz + 4.6), rect(0, Z, n[0], n[1]), y + h, 2.5, 1.5, GR);
        y += h + (n ? 1.2 : 0);
      });
      const top = B.roof(K, box(0, Z, 20, 14), y, P.sweep(8.4, 1.3), GR, { ov: 4.6, ridge: 'x' });
      K.ink(0x35584a).slab(-5.4, 5.4, top - 0.3, top + 0.9, Z - 0.4, Z + 0.4);
      for (const s of [-1, 1])
        K.slab(s * 5.4 - 0.5, s * 5.4 + 0.5, top - 0.3, 57.5, Z - 0.4, Z + 0.4, { t: [0.3, 0.2] });
      // the galleries and the two small pavilions
      for (const s of [-1, 1]) {
        const g = box(s * 36, Z, 30, 8),
          e = box(s * 56, Z, 12, 12);
        B.walls(K, g, 6, 11, RD);
        wins(K, g, 'f', 7.2, 10.4, 1, 8, 1.6, 2.6, {});
        B.roof(K, g, 11, P.sweep(3.2, 0.5), GR, { ov: 1.6, ridge: 'x' });
        B.walls(K, e, 6, 13.6, RD);
        B.band(K, e, 12.5, 1.1, TL, 0.3);
        wins(K, e, s > 0 ? 'fr' : 'fl', 7.4, 12, 1, 3, 1.6, 3.4, { frame: 0xc9b07a, fw: 0.18 });
        skirt(K, rect(s * 56, Z, 9.4, 9.4), rect(s * 56, Z, 0.4, 0.4), 13.6, 5.6, 1.4, GR, { bands: 4 });
        K.ink(0xd8ae3c, KIND.metal).cyl([s * 56, 18.8, Z], [s * 56, 21, Z], 0.4, 0.08, 5);
      }
    },
  });

  /* the Gate to the East, Suzhou: 301.8 m; two towers that meet at the top over an opening some 60 m wide and 230 m
     high — an arch, a pair of trousers —, thinner toward the top; pale blue glass */
  LMK.def('suzhou', {
    city: 'Suzhou|CN',
    title: 'the Gate to the East',
    h: 301.8,
    w: 151,
    budget: 5000,
    build: K => {
      const BD = 0xa9bac6,
        H = 301.8,
        YA = 232,
        M = 10,
        xo = y => 68 - 10 * (y / H) - 9 * (y / H) ** 6,
        hz = y => 30 - 15 * (y / H) ** 1.3,
        xi = y => 30 * Math.sqrt(Math.max(0, 1 - (y / YA) ** 3)),
        G = { tint: 0x2c4a60, off: 0.35, pw: 0.82, gap: 0.14 },
        ys = Array.from({ length: M + 1 }, (_, k) => YA * (1 - (1 - k / M) ** 2)),
        yt = [YA, 250, 268, 285, 296, H];
      LMK.mass(K, box(0, 0, 150, 66), 0, 16, 0xb5b0a6);
      LMK.curtain(K, box(0, 0, 150, 66), 'flr', 3, 15, 16, 12, { tint: 0x2c4a60, side: 7 });
      for (const s of [-1, 1]) {
        const R = ys.map(y => [
          [s * xo(y), y, -hz(y)],
          [s * xo(y), y, hz(y)],
          [s * xi(y), y, hz(y)],
          [s * xi(y), y, -hz(y)],
        ]);
        K.ink(BD).loft(
          R.map(pts => ({ pts })),
          { crease: 30 }
        );
        for (let k = 0; k < M; k++) {
          const a = R[k],
            b = R[k + 1],
            rows = Math.max(1, Math.round((ys[k + 1] - ys[k]) / 15));
          if (s > 0) glaze(K, patch(a[2], a[1], b[1], b[2]), 3, rows, [0, 0, 1], G);
          else glaze(K, patch(a[1], a[2], b[2], b[1]), 3, rows, [0, 0, 1], G);
          glaze(K, patch(a[1], a[0], b[0], b[1]), 3, rows, [s, 0, 0], G);
        }
      }
      // where they meet
      const T = yt.map(y => [
        [xo(y), y, -hz(y)],
        [xo(y), y, hz(y)],
        [-xo(y), y, hz(y)],
        [-xo(y), y, -hz(y)],
      ]);
      K.ink(BD).loft(
        T.map(pts => ({ pts })),
        { caps: 'front', crease: 30 }
      );
      for (let k = 0; k + 1 < T.length; k++) {
        const a = T[k],
          b = T[k + 1];
        glaze(K, patch(a[2], a[1], b[1], b[2]), 8, 1, [0, 0, 1], G);
        for (const s of [-1, 1])
          glaze(K, s > 0 ? patch(a[1], a[0], b[0], b[1]) : patch(a[3], a[2], b[2], b[3]), 3, 1, [s, 0, 0], G);
      }
    },
  });

  /* Greenland Plaza, Zhengzhou — "the Big Corn": 280 m, 60 floors, round, about 62 m across, drawn in a little
     toward the top; screens of aluminium all round it in rows, a crown open to the sky */
  LMK.def('zhengzhou', {
    city: 'Zhengzhou|CN',
    title: 'Zhengzhou Greenland Plaza',
    h: 280,
    w: 92,
    build: K => {
      const SC = [0xc8b48a, 4.6, RIB.y, 0.6],
        TINT = 0x3a3424,
        PROF = [
          [0, 31],
          [40, 32],
          [150, 31],
          [230, 27.5],
          [262, 25.5],
        ];
      LMK.drum(K, 0, 0, 0, 46, 9, 24, 0xb9b3a4);
      LMK.glazed(K, 0, 0, 2, 8, 46, 46, 20, 6, { tint: TINT, a0: -0.2, a1: Math.PI + 0.2 });
      B.turned(
        K,
        0,
        0,
        0,
        PROF.map(([y, r]) => [r, y]),
        24,
        SC,
        { caps: 'front' }
      );
      for (let i = 0; i + 1 < PROF.length; i++)
        LMK.glazed(K, 0, 0, PROF[i][0] + (i ? 0 : 10), PROF[i + 1][0], PROF[i][1], PROF[i + 1][1], 18, 13.8, {
          tint: TINT,
          off: 0.4,
          pw: 0.56,
          gap: 0.3,
          a0: -0.35,
          a1: Math.PI + 0.35,
        });
      // the crown: the screens go on past the roof
      B.turned(
        K,
        0,
        0,
        262,
        [
          [25.5, 0],
          [24.6, 18],
          [23.2, 18],
          [23.2, 3],
        ],
        24,
        SC,
        { caps: 'none' }
      );
      ring(24, 25.4, (x, z) => K.ink(0xd8c9a4).cyl([x, 262, z], [x * 0.965, 280, z * 0.965], 0.5, 0.5, 3, false));
    },
  });

  /* the Heavenly Hall (Tiantang) at the Mingtang of Luoyang, rebuilt 2010s: 88 m, round, five roofs one over
     another on red columns, a gilt cone and finial; the sizes across are read off photographs */
  LMK.def('luoyang', {
    city: 'Luoyang|CN',
    title: 'the Heavenly Hall of Luoyang',
    h: 88,
    w: 75,
    build: K => {
      const RD = 0x8a2f24,
        YE = [0xd6a63a, 0.9, RIB.x, 0.35],
        RS = [26, 23.5, 21, 18.5, 16],
        A = Math.cos(Math.PI / 16);
      LMK.drum(K, 0, 0, 0, 38, 3, 16, 0xa9a396);
      LMK.drum(K, 0, 0, 3, 33, 3, 16, 0xb5afa2);
      let y = 6;
      RS.forEach((r, i) => {
        const last = i === 4;
        LMK.drum(K, 0, 0, y, r, 9.4, 16, RD);
        LMK.drum(K, 0, 0, y, r + 1.4, 1.1, 16, 0xd9d3c4);
        B.turned(
          K,
          0,
          0,
          y + 7.2,
          [
            [r, 0],
            [r + 0.4, 0.1],
            [r + 0.4, 1.3],
          ],
          16,
          0x35606a,
          { caps: 'none' }
        );
        ring(16, r * A, (x, z, a) => {
          if (z > -r * 0.3)
            K.at([x, y + 2, z, -a + Math.PI / 2], () =>
              B.win(K, 0, 0, r * 0.2, 4.6, { frame: 0xc9a85a, fw: 0.25, off: 0.15 })
            );
        });
        skirt(K, ngon(0, 0, 16, r + 4.6), ngon(0, 0, 16, last ? 1.6 : RS[i + 1]), y + 8.5, last ? 13.5 : 3.2, 0.7, YE, {
          bands: last ? 4 : 3,
          mid: false,
        });
        y += 12;
      });
      K.ink(0xd8ae3c, KIND.metal);
      LMK.drum(K, 0, 0, 75.4, 1.8, 2, 8, null);
      LMK.ball(K, 0, 79.6, 0, 2.4, null, 10, 6);
      K.cyl([0, 81.5, 0], [0, 88, 0], 1.1, 0.1, 6);
    },
  });

  /* the Sun and Moon Pagodas in Shan Lake, Guilin: the Sun of copper, 41 m and nine storeys; the Moon of glazed
     tile, 35 m and seven; some 40 m apart, each on its own islet */
  LMK.def('guilin', {
    city: 'Guilin|CN',
    title: 'the Sun and Moon Pagodas',
    h: 41,
    w: 56,
    build: K => {
      const top = (x, y, r, rise, col, tip) => {
        skirt(K, ngon(x, 0, 8, r + 1.4), ngon(x, 0, 8, 0.3), y - 0.6, rise, 0.5, col, { bands: 3 });
        K.ink(0xd8ae3c, KIND.metal);
        LMK.ball(K, x, y + rise, 0, 0.6, null, 8, 5);
        K.cyl([x, y + rise - 0.4, 0], [x, tip, 0], 0.3, 0.05, 5);
      };
      LMK.drum(K, -20, 0, 0, 9, 2.5, 8, 0x9c968a, { facet: true });
      top(
        -20,
        tiers(K, -20, 0, 2.5, 9, 5.4, 3.2, 31, 0xa87a30, 0xcf9a34, { q: 0.96, ov: 1.5, up: 0.6, mid: true, win: true }),
        3.2,
        3.2,
        0xcf9a34,
        41
      );
      LMK.drum(K, 20, 0, 0, 8, 2.5, 8, 0x9c968a, { facet: true });
      top(
        20,
        tiers(K, 20, 0, 2.5, 7, 5, 3.2, 26, 0xd9d3c4, 0x56666e, { q: 0.96, ov: 1.5, up: 0.6, mid: true, win: true }),
        3.2,
        3,
        0x56666e,
        35
      );
    },
  });

  /* the Twin Pagodas of Yongzuo Temple, Taiyuan: two eight-sided towers of grey brick, thirteen storeys and 54.7 m
     each, some 55 m apart */
  LMK.def('taiyuan', {
    city: 'Taiyuan|CN',
    title: 'the Twin Pagodas of Yongzuo Temple',
    h: 54.7,
    w: 68,
    build: K => {
      const BR = [0x9b9486, 0.5, RIB.y, 0.3],
        EA = 0x7c7568;
      for (const x of [-27, 27]) {
        LMK.drum(K, x, 0, 0, 7.5, 1.5, 8, 0x8d877b, { facet: true });
        const y = tiers(K, x, 0, 1.5, 13, 5.6, 3.3, 46.5, BR, EA, { ov: 1, rise: 0.9, up: 0.3, win: false });
        LMK.cone(K, x, 0, y, 3.9, 2.9, 8, EA);
        K.ink(0x6f6a5e);
        LMK.ball(K, x, y + 3.2, 0, 0.8, null, 8, 5);
        K.cyl([x, y + 2.4, 0], [x, 54.7, 0], 0.3, 0.06, 5);
      }
    },
  });

  /* the Potala Palace, Lhasa: on Marpo Ri, its golden roofs 117 m over the town; 360 m from east to west; white
     walls that lean in, the Red Palace in the middle of the top, the White Palace to the east, a round bastion at
     either end, the great stairs up the front */
  LMK.def('lhasa', {
    city: 'Lhasa|CN',
    title: 'the Potala Palace',
    h: 117,
    w: 346,
    budget: 5000,
    build: K => {
      const WH = 0xe9e6dc,
        RD = 0x8c2f2a,
        FR = 0x5a2420,
        GOLD = [0xd9aa3c, 0.8, RIB.x, 0.3],
        TINT = 0x1c1a1a;
      /* a block whose walls lean in by t at the top, a dark frieze under its roof, rows of windows in the upper part
         of its front */
      const block = (b, y0, y1, t, col, rows, cols, ya) => {
        LMK.mass(K, b, y0, y1, col, { t: [t, t] });
        K.ink(FR).slab(b[0] + t - 0.3, b[1] - t + 0.3, y1 - 2.4, y1 + 0.4, b[2] + t - 0.3, b[3] - t + 0.3);
        const at = (x, y) => {
          const k = (y - y0) / (y1 - y0);
          return [x + (x < (b[0] + b[1]) / 2 ? 1 : -1) * t * k, y, b[3] - t * k];
        };
        if (rows)
          glaze(
            K,
            patch(at(b[0] + 3, ya), at(b[1] - 3, ya), at(b[1] - 3, y1 - 4), at(b[0] + 3, y1 - 4)),
            cols,
            rows,
            [0, 0, 1],
            { tint: TINT, off: 0.25, pw: 0.34, gap: 0.5 }
          );
      };
      LMK.hill(
        K,
        0,
        -30,
        170,
        92,
        [
          [1, 0],
          [0.9, 18],
          [0.72, 40],
          [0.5, 62],
          [0.3, 74],
          [0.28, 74.2],
        ],
        0x8a7f66,
        { n: 16, rough: 0.08 }
      );
      block(box(0, 24, 170, 50), 0, 70, 6, WH, 3, 18, 42);
      block(box(-8, 8, 110, 40), 60, 108, 3, RD, 4, 12, 74);
      block(box(84, 10, 78, 44), 26, 100, 4, WH, 6, 9, 46);
      block(box(-102, 12, 82, 40), 22, 84, 4, WH, 5, 10, 34);
      block(box(-20, 56, 130, 14), 0, 24, 3, WH, 0, 0, 0);
      block(box(40, 66, 110, 10), 0, 12, 2, WH, 0, 0, 0);
      for (const [x, r, h] of [
        [-152, 16, 52],
        [146, 15, 58],
      ]) {
        LMK.drum(K, x, 18, 0, r, h, 12, WH, { r1: r - 2.5 });
        LMK.drum(K, x, 18, h - 2.4, r - 2.3, 2.8, 12, FR);
      }
      // the stairs: three flights up the front wall
      lines(
        K,
        patch([-85, 0, 49], [85, 0, 49], [79, 70, 43], [-79, 70, 43]),
        [
          [0.12, 0.36, 0.62, 0.44],
          [0.62, 0.44, 0.3, 0.52],
          [0.3, 0.52, 0.7, 0.6],
        ],
        [0, 0, 1],
        0.9,
        0xbdb8aa,
        0.5
      );
      // the gilt roofs of the Red Palace
      for (const [x, w] of [
        [-40, 16],
        [-12, 18],
        [18, 16],
      ]) {
        const top = B.roof(K, box(x, 6, w, 10), 108.4, P.sweep(5.6, 0.8), GOLD, { ov: 1.6, ridge: 'x' });
        K.ink(0xd8ae3c, KIND.metal).cyl([x, top - 0.2, 6], [x, top + 2.6, 6], 0.5, 0.1, 5);
      }
      for (const x of [-58, 40]) K.ink(0xd8ae3c, KIND.metal).cyl([x, 108.4, 22], [x, 112.4, 22], 0.8, 0.6, 6);
    },
  });

  /* Guanyin of Nanshan, Sanya: 108 m — a white figure of three aspects on a lotus over a round hall, on an islet
     off the shore; the aspect toward the land holds a sutra before her */
  LMK.def('sanya', {
    city: 'Sanya|CN',
    title: 'Guanyin of Nanshan',
    h: 108,
    w: 103,
    build: K => {
      const WH = 0xf1efe8,
        Y = 32,
        H = 76,
        at = k => Y + H * k;
      LMK.drum(K, 0, 0, 0, 52, 3, 20, 0xb9b4a6);
      LMK.drum(K, 0, 0, 3, 30, 14, 20, 0xe6e0d0);
      LMK.glazed(K, 0, 0, 5, 13, 30, 30, 12, 8, { tint: 0x2a2a26, pw: 0.4, a0: 0.1, a1: Math.PI - 0.1 });
      B.turned(
        K,
        0,
        0,
        15.6,
        [
          [30, 0],
          [31, 0.2],
          [31, 1.4],
          [30, 1.6],
        ],
        20,
        0xd2a84a,
        { caps: 'none' }
      );
      LMK.drum(K, 0, 0, 17, 23, 7, 20, 0xe6e0d0);
      B.turned(
        K,
        0,
        0,
        24,
        [
          [10, 0],
          [13, 0.8],
          [18, 3.4],
          [21.5, 6.6],
          [20, 7],
          [15.5, 5],
          [17.5, 8],
          [16.2, 8.4],
          [10, 8],
        ],
        16,
        WH,
        { caps: 'none', facet: true }
      );
      robe(
        K,
        0,
        0,
        [
          [Y, 10.5, 9],
          [at(0.08), 9, 7.8],
          [at(0.45), 7, 6],
          [at(0.62), 7.4, 6],
          [at(0.74), 8.2, 5.6],
          [at(0.79), 5.5, 4.6],
          [at(0.815), 2.6, 2.6],
        ],
        WH,
        14
      );
      LMK.ball(K, 0, at(0.86), 1.1, 4, WH, 10, 6);
      // the veil from the crown down to the shoulders, behind the face; the crown
      robe(
        K,
        0,
        0,
        [
          [at(0.75), 7.2, 4.6, -1.6],
          [at(0.84), 5, 4, -1.6],
          [at(0.9), 3.8, 3.6, -1],
          [at(0.935), 2.6, 2.6, -0.4],
          [at(0.965), 1.5, 1.5, 0],
          [at(1), 0.5, 0.5, 0],
        ],
        WH,
        10
      );
      for (const s of [-1, 1]) K.ink(WH).cyl([s * 7.4, at(0.7), 1.5], [s * 1.6, at(0.6), 7.4], 2.4, 1.7, 7);
      K.slab(-1.6, 1.6, at(0.585), at(0.625), 7, 8.4);
    },
  });

  /* the Shimao Straits Towers, Xiamen: twin towers of glass like two sails, 300 m and 295 m — an upright edge, a
     full side, the top cut on a long slant up to a point; a low podium joins them */
  LMK.def('xiamen', {
    city: 'Xiamen|CN',
    title: 'the Shimao Straits Towers',
    h: 300,
    w: 161,
    budget: 5000,
    build: K => {
      const BD = 0x9db0c0,
        G = { tint: 0x2a4458, off: 0.35, pw: 0.82, gap: 0.14 },
        M = 14,
        W = 58,
        D = 36;
      const sail = (xl, H) => {
        const y1 = 0.62 * H,
          R = Array.from({ length: M + 1 }, (_, i) => {
            const y = (H * i) / M,
              w =
                y < y1
                  ? W * (1 + 0.05 * Math.sin((Math.PI * y) / y1))
                  : 5 + (W - 5) * (1 - ((y - y1) / (H - y1)) ** 1.4),
              hz = (D / 2) * (0.5 + (0.5 * w) / W);
            return [
              [xl + w, y, -hz],
              [xl + w, y, hz],
              [xl, y, hz],
              [xl, y, -hz],
            ];
          });
        K.ink(BD).loft(
          R.map(pts => ({ pts })),
          { caps: 'front', crease: 30 }
        );
        for (let i = 0; i < M; i++) {
          const a = R[i],
            b = R[i + 1];
          glaze(K, patch(a[2], a[1], b[1], b[2]), i < 9 ? 4 : 3, 2, [0, 0, 1], G);
          glaze(K, patch(a[1], a[0], b[0], b[1]), 2, 2, [1, 0, 0], G);
          glaze(K, patch(a[3], a[2], b[2], b[3]), 2, 2, [-1, 0, 0], G);
        }
      };
      sail(-72, 300);
      sail(14, 295);
      const p = box(0, 0, 160, 52);
      LMK.mass(K, p, 0, 22, 0xb5b0a6);
      LMK.curtain(K, p, 'flr', 3, 20, 18, 9, { tint: 0x2a4458, side: 6 });
    },
  });

  /* the Grand Buddha at Ling Shan, Wuxi: 88 m of bronze — the figure 79 m on a lotus of 9 —, the right hand
     raised, the left let down, both palms forward */
  LMK.def('wuxi', {
    city: 'Wuxi|CN',
    title: 'the Grand Buddha at Ling Shan',
    h: 88,
    w: 70,
    build: K => {
      const BZ = 0xa5814e,
        Y = 14,
        H = 74,
        at = k => Y + H * k;
      LMK.mass(K, box(0, 0, 70, 60), 0, 3, 0xb5b0a4);
      LMK.mass(K, box(0, 0, 50, 44), 3, 5, 0xc2bdb0);
      B.turned(
        K,
        0,
        0,
        5,
        [
          [9, 0],
          [11.5, 0.8],
          [16, 3.6],
          [19, 7.4],
          [17.6, 7.8],
          [13.5, 5.6],
          [15.5, 9],
          [14.2, 9.4],
          [9, 9],
        ],
        16,
        BZ,
        { caps: 'none', facet: true }
      );
      robe(
        K,
        0,
        0,
        [
          [Y, 10, 8.4],
          [at(0.1), 9, 7.4],
          [at(0.45), 7.4, 6.2],
          [at(0.62), 7.8, 6.2],
          [at(0.75), 8.6, 5.8],
          [at(0.8), 5.6, 4.6],
          [at(0.83), 2.8, 2.8],
          [at(0.87), 2.5, 2.5],
        ],
        BZ,
        14
      );
      LMK.ball(K, 0, at(0.893), 0.3, 4.2, BZ, 10, 6);
      LMK.dome(K, 0, -0.3, at(0.93), 2.7, 5.18, 10, BZ);
      // the right arm raised (to the left as one looks at him), the left let down
      K.ink(BZ).cyl([-7.6, at(0.74), 0.5], [-9.4, at(0.6), 3.4], 2.5, 2.3, 7);
      K.cyl([-9.4, at(0.6), 3.4], [-9.4, at(0.72), 7], 2.3, 1.5, 7);
      K.slab(-11.4, -7.4, at(0.705), at(0.79), 7, 8.2);
      K.cyl([7.6, at(0.74), 0.5], [9.4, at(0.53), 3.6], 2.5, 1.6, 7);
      K.slab(7.8, 11, at(0.455), at(0.53), 3.6, 4.8);
    },
  });

  /* the Bailang River Bridge Ferris Wheel, Weifang: 145 m; a wheel without hub or spokes — a ring of lattice,
     125 m across, that stands still while its 36 cabins go round — on the middle of a bridge 540 m long */
  LMK.def('weifang', {
    city: 'Weifang|CN',
    title: 'the Bailang River Bridge Ferris Wheel',
    h: 145,
    w: 540,
    budget: 5000,
    build: K => {
      const WH = 0xe6e8ea,
        CON = 0xaaa69d,
        CY = 81.6,
        R1 = 60.5,
        R0 = 53.5,
        N = 40,
        p = (i, r, z, n = N) => [r * Math.cos((i / n) * TAU), CY + r * Math.sin((i / n) * TAU), z];
      // the bridge: nine arches of 60 m
      K.ink(CON).slab(-270, 270, 15, 18, -14, 14);
      K.ink(WH).slab(-270, 270, 18, 19, 13.6, 14);
      for (let i = 0; i < 9; i++)
        LMK.archway(K, -270 + i * 60 + 3, -210 + i * 60 - 3, 12, 14, 2, 12.5, 15, CON, { top: false });
      for (let i = 0; i <= 9; i++)
        K.ink(CON).slab(Math.max(-270, -273 + i * 60), Math.min(270, -267 + i * 60), 0, 15, -14, 14, { skip: '-y' });
      // what the ring stands in
      K.ink(WH).slab(-34, 34, 18, 27, -5, 5, { t: [10, 1] });
      // the ring: open ironwork between two chords, a face each way
      for (let i = 0; i < N; i++)
        for (const s of [-1, 1]) {
          LMK.web(K, p(i, R0, s * 3), p(i + 1, R0, s * 3), p(i + 1, R1, s * 3), p(i, R1, s * 3), [0, 0, s], WH, {
            pitch: 7,
            bar: 0.15,
          });
          K.ink(WH).cyl(p(i, R0, s * 3), p(i + 1, R0, s * 3), 0.7, 0.7, 3, false);
          K.cyl(p(i, R1, s * 3), p(i + 1, R1, s * 3), 0.7, 0.7, 3, false);
        }
      // the ring's outer and inner faces
      for (let i = 0; i < N; i++) {
        LMK.web(
          K,
          p(i, R1, -3),
          p(i + 1, R1, -3),
          p(i + 1, R1, 3),
          p(i, R1, 3),
          [Math.cos(((i + 0.5) / N) * TAU), Math.sin(((i + 0.5) / N) * TAU), 0],
          WH,
          { pitch: 6, bar: 0.15 }
        );
        LMK.web(
          K,
          p(i, R0, -3),
          p(i + 1, R0, -3),
          p(i + 1, R0, 3),
          p(i, R0, 3),
          [-Math.cos(((i + 0.5) / N) * TAU), -Math.sin(((i + 0.5) / N) * TAU), 0],
          WH,
          { pitch: 6, bar: 0.15 }
        );
      }
      for (let i = 0; i < 36; i++) {
        const c = p(i + 0.5, R1 + 1.7, 0, 36);
        K.ink(WH).box(c[0], c[1], c[2], 3, 2.8, 4);
        K.glass(GLASS.bright, 0, 0x3a5a70).box(c[0], c[1] + 0.2, c[2], 3.1, 1.3, 4.1, { skip: '+y-y' });
      }
    },
  });

  /* the Bank of China Tower, Hong Kong: 315 m, 367.4 m with its two masts; a square of 52 m cut by its diagonals
     into four three-sided shafts that end one after another — at the 25th, the 38th and the 51st floor, the last
     at the 70th —, each under a sloping roof of glass; white crosses over every module of thirteen floors */
  LMK.def('hong-kong', {
    city: 'Hong Kong|HK',
    title: 'the Bank of China Tower',
    h: 367.4,
    w: 57,
    build: K => {
      const BD = 0x6e8698,
        TINT = 0x2a4660,
        LN = 0xe6e9ec,
        S = 26,
        UP = 26,
        MOD = 52,
        G = { tint: TINT, off: 0.3, pw: 0.9, gap: 0.12 },
        // the four shafts, round from the front: the corners of the outer face, which way it looks, where it ends
        Q = [
          { a: [-S, S], b: [S, S], out: [0, 0, 1], e: 171 },
          { a: [S, S], b: [S, -S], out: [1, 0, 0], e: 112 },
          { a: [S, -S], b: [-S, -S], out: [0, 0, -1], e: 289 },
          { a: [-S, -S], b: [-S, S], out: [-1, 0, 0], e: 230 },
        ],
        v3 = (p, y) => [p[0], y, p[1]];
      LMK.mass(K, box(0, 0, 56, 56), 0, 14, 0xa8a39a);
      Q.forEach((q, i) => {
        const f = patch(v3(q.a, 0), v3(q.b, 0), v3(q.b, q.e), v3(q.a, q.e)),
          X = [];
        K.ink(BD).quadO(v3(q.a, 0), v3(q.b, 0), v3(q.b, q.e), v3(q.a, q.e), q.out);
        glaze(K, f, 4, Math.round(q.e / 10.4), q.out, G);
        for (let y = 0; y + UP <= q.e; y += MOD) {
          const y0 = Math.max(y, 1.5) / q.e,
            full = y + MOD <= q.e,
            y1 = (y + (full ? MOD : UP)) / q.e;
          X.push([0, y0, full ? 1 : 0.5, y1], [1, y0, full ? 0 : 0.5, y1]);
        }
        lines(K, f, X, q.out, 0.9, LN, 0.9);
        // its roof of glass, rising to the middle
        K.glass(GLASS.room, 0, TINT).quadO(v3(q.a, q.e), v3(q.b, q.e), [0, q.e + UP, 0], [0, q.e + UP, 0], [0, 1, 0]);
        // the faces along the diagonals, where it stands over its neighbours
        for (const [c, nb] of [
          [q.b, Q[(i + 1) % 4]],
          [q.a, Q[(i + 3) % 4]],
        ])
          if (nb.e < q.e) {
            const d = [v3(c, nb.e), [0, nb.e + UP, 0], [0, q.e + UP, 0], v3(c, q.e)];
            K.ink(BD).quadO(...d, nb.out);
            glaze(K, patch(...d), 3, Math.round((q.e - nb.e) / 10.4), nb.out, G);
          }
        // the column up the corner it shares with the next shaft
        K.ink(LN).cyl(v3(q.b, 0), v3(q.b, Math.max(q.e, Q[(i + 1) % 4].e)), 1, 1, 4);
      });
      K.ink(LN).cyl([0, 112 + UP, 0], [0, 315, 0], 1, 1, 4);
      for (const x of [-5, 5]) K.ink(LN).cyl([x, 305, -8], [x, 367.4, -8], 0.9, 0.25, 5);
    },
  });

  /* Taipei 101: 508 m with its spire, 101 floors; a base that draws in to the 26th floor, eight modules of eight
     floors, each wider at its top than at its foot, a short top and the spire; green-blue glass; a mall of six
     storeys beside it */
  LMK.def('taipei', {
    city: 'Taipei|TW',
    title: 'Taipei 101',
    h: 508,
    w: 120.4,
    build: K => {
      const BD = 0x6f9a94,
        G = { tint: 0x24504c, off: 0.5, pw: 0.8, gap: 0.2 },
        /* a square block from hw0 at y0 to hw1 at y1, glazed on the three sides the camera sees */
        block = (y0, y1, hw0, hw1, cols, rows) => {
          K.ink(BD).slab(-hw0, hw0, y0, y1, -hw0, hw0, { t: [hw0 - hw1, hw0 - hw1], skip: y0 ? '' : '-y' });
          if (!cols) return;
          glaze(K, patch([-hw0, y0, hw0], [hw0, y0, hw0], [hw1, y1, hw1], [-hw1, y1, hw1]), cols, rows, [0, 0, 1], G);
          glaze(K, patch([hw0, y0, hw0], [hw0, y0, -hw0], [hw1, y1, -hw1], [hw1, y1, hw1]), cols, rows, [1, 0, 0], G);
          glaze(
            K,
            patch([-hw0, y0, -hw0], [-hw0, y0, hw0], [-hw1, y1, hw1], [-hw1, y1, -hw1]),
            cols,
            rows,
            [-1, 0, 0],
            G
          );
        };
      block(0, 122, 31.5, 24.5, 5, 9);
      for (let i = 0; i < 8; i++) {
        block(122 + i * 33.6, 155.6 + i * 33.6, 22, 26.5, 5, 3);
        K.ink(0xc9b464, KIND.metal).slab(-2.4, 2.4, 124 + i * 33.6, 128.8 + i * 33.6, 22.6, 23.4);
      }
      block(390.8, 412, 19, 19, 4, 2);
      block(412, 430, 15, 14, 3, 2);
      block(430, 449, 11, 9.5, 2, 2);
      block(449, 462, 5, 4, 0, 0);
      K.ink(0xaab4b8, KIND.metal).cyl([0, 462, 0], [0, 508, 0], 2.3, 0.4, 6);
      const p = box(60, 0, 56, 70);
      LMK.mass(K, p, 0, 30, 0x9fa8a4);
      LMK.curtain(K, p, 'fr', 4, 28, 7, 8, { tint: 0x24504c, side: 9 });
    },
  });
})();
