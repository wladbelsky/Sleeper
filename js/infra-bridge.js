'use strict';
/* Bridges (see js/infra.js). A bridge is a row of **spans** — each a unit of its own length along the line, z = 0 the
   middle of the double track, the deck's top at y = 0: it carries the land's ballast and track — with an abutment at
   each end:
   - a span brings the pier under its −X end (the next span's pier holds its other end). Under the first span that
     pier is left out (`st.pier: 0`): the abutment's seat stands there (`st.seat`: the span's `seat`, how far under
     the formation its pier's top is);
   - what stands in the valley follows `st.depth` (m from the formation down to the water or the ground; a
     definition's `depth` is the one it is drawn for): a pier's shaft stretches (a bone's scale), its foot goes down
     with the ground, its cap stays where it is;
   - `bridge-abutment` ends the embankment, its bridge end at x = +len / 2; turned round (π about y) at the far end.
   `bridge-road` is whole: the railway over a road between its own walls, the road 6 m under the formation.
   Steel is a livery slot (`steel`): grey, green, red oxide, black, blue. */
(() => {
  const { RT, BT, TZ, bar } = INFRA,
    DW = 5.9, // half the width of a deck that carries both tracks' ballast
    STONE = 0x8d8778,
    PALE = 0xb0ab9b,
    CONCRETE = 0xa6a49c,
    DARKC = 0x8f8d86,
    BRICK = 0x8c4d3c,
    RAIL = 0x7d838a,
    IRON = 0x55595c,
    ASPHALT = 0x3b3d41;
  const STEEL = {
    grey: { steel: 0x7c8789 },
    green: { steel: 0x4f6b5a },
    red: { steel: 0x8a3d2e },
    black: { steel: 0x303234 },
    blue: { steel: 0x4f7396 },
  };
  const span = (name, d) => INFRA.def(name, { group: 'bridge', place: 'line', over: 3.2, clean: 1, ...d });

  /* ---------- what the spans share ---------- */
  /* the trough that holds the ballast from x0 to x1: its floor under y = 0 and a kerb each side */
  function trough(K, x0, x1, col, hw = DW) {
    K.ink(col).slab(x0, x1, -0.4, 0, -hw, hw);
    K.sym(() => K.slab(x0, x1, 0, 0.5, hw - 0.28, hw, { skip: '-y' }));
  }
  /* guard rails inside the running rails: what keeps a derailed wheel on the bridge */
  function guards(K, x0, x1) {
    K.ink(RAIL, KIND.metal);
    for (const tz of [-TZ, TZ])
      for (const s of [-1, 1])
        K.slab(x0, x1, BT + 0.1, RT - 0.04, tz + s * 0.4 - 0.035, tz + s * 0.4 + 0.035, { skip: '-y' });
  }
  /* a railing along z from x0 to x1, standing on y */
  function railing(K, x0, x1, z, y, h = 1.1, col = IRON) {
    K.ink(col, KIND.metal);
    const n = Math.round((x1 - x0) / 2.5);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      K.slab(x - 0.03, x + 0.03, y, y + h, z - 0.03, z + 0.03, { skip: '-y+y' });
    }
    K.slab(x0, x1, y + h - 0.03, y + h + 0.03, z - 0.035, z + 0.035);
    K.slab(x0, x1, y + h * 0.5 - 0.025, y + h * 0.5 + 0.025, z - 0.025, z + 0.025);
  }
  /* a lamp on a post beside the deck at (x, z), its arm toward the tracks */
  function lampPost(K, x, z, y) {
    const s = z < 0 ? 1 : -1;
    K.ink(0x8f9396, KIND.metal).cyl([x, y, z], [x, y + 7, z], 0.07, 0.05, 5, false);
    bar(K, [x, y + 7, z], [x, y + 7.3, z + s * 1.6], 0.06);
    K.lampInk(0xffe2a8, LAMP.night, 1.6).slab(x - 0.25, x + 0.25, y + 7.18, y + 7.26, z + s * 1.25, z + s * 1.7);
  }
  /* a column on a plan [[x, z], …] from y0 to y1 (its plan at the top may differ: a batter, a flare) */
  const column = (K, p0, y0, p1, y1, crease = 30) =>
    K.loft([{ pts: p0.map(([x, z]) => [x, y0, z]) }, { pts: p1.map(([x, z]) => [x, y1, z]) }], {
      caps: 'both',
      crease,
    });
  const rect = (x, t, hz) => [
      [x - t, -hz],
      [x + t, -hz],
      [x + t, hz],
      [x - t, hz],
    ],
    /* pointed up and down the stream */
    hex = (x, t, hz, nose) => [
      [x - t, -hz],
      [x, -hz - nose],
      [x + t, -hz],
      [x + t, hz],
      [x, hz + nose],
      [x - t, hz],
    ],
    /* round-ended */
    oval = (x, t, hz, n = 5) => {
      const p = [];
      for (const s of [1, -1])
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI;
          p.push([x + s * t * Math.cos(a), s * (hz + t * Math.sin(a))]);
        }
      return p;
    },
    /* a pylon's leg at z = 7.6 */
    leg = (x, t, w) => [
      [x - t, 7.6 - w],
      [x + t, 7.6 - w],
      [x + t, 7.6 + w],
      [x - t, 7.6 + w],
    ];

  /* The kinds of pier: { fh: the foot's height above the ground, ch: the cap's height, cap(K, x, y: its top, hz, c),
     shaft(K, x, y0, y1, hz, c), foot(K, x, y0, y1, hz, c) }; hz: half its length across the line */
  const PIERS = {
    // masonry with cutwaters, under a steel span
    stone: {
      fh: 1.6,
      ch: 0.7,
      cap(K, x, y, hz) {
        K.ink(PALE);
        column(K, hex(x, 2.0, hz + 0.25, 2.3), y - 0.7, hex(x, 2.0, hz + 0.25, 2.3), y, 20);
      },
      shaft(K, x, y0, y1, hz) {
        K.ribs(STONE, 0.55, RIB.y, 0.5);
        column(K, hex(x, 2.2, hz + 0.3, 2.7), y0, hex(x, 1.8, hz, 2.1), y1, 20);
      },
      foot(K, x, y0, y1, hz) {
        K.ink(KIT.shade(STONE, 0.82));
        column(K, hex(x, 2.7, hz + 0.7, 3.1), y0, hex(x, 2.7, hz + 0.7, 3.1), y1, 20);
      },
    },
    // a viaduct's: square, battered, an impost under the arches (c: the viaduct's colours)
    masonry: {
      fh: 1.5,
      ch: 0.5,
      cap(K, x, y, hz, c) {
        K.ink(c.trim);
        column(K, rect(x, 2.2, hz + 0.2), y - 0.5, rect(x, 2.2, hz + 0.2), y, 20);
      },
      shaft(K, x, y0, y1, hz, c) {
        K.ribs(c.wall, c.pitch, RIB.y, 0.5);
        column(K, rect(x, 2.65, hz + 0.55), y0, rect(x, 2.0, hz), y1, 20);
      },
      foot(K, x, y0, y1, hz, c) {
        K.ink(KIT.shade(c.wall, 0.82));
        column(K, rect(x, 3.1, hz + 1.0), y0, rect(x, 3.1, hz + 1.0), y1, 20);
      },
    },
    // a round-ended wall of concrete, a hammerhead on it
    wall: {
      fh: 1.0,
      ch: 1.3,
      cap(K, x, y, hz) {
        K.ink(0xb0aea6);
        column(K, oval(x, 1.0, hz - 1.9), y - 1.3, oval(x, 1.25, hz - 0.9), y, 40);
      },
      shaft(K, x, y0, y1, hz) {
        K.ink(CONCRETE);
        column(K, oval(x, 1.0, hz - 1.9), y0, oval(x, 1.0, hz - 1.9), y1, 40);
      },
      foot(K, x, y0, y1, hz) {
        K.ink(DARKC).slab(x - 2.2, x + 2.2, y0, y1, -hz - 0.4, hz + 0.4);
      },
    },
    // two round columns under a crosshead
    twin: {
      fh: 1.2,
      ch: 1.5,
      cap(K, x, y, hz) {
        K.ink(0xb0aea6).prism(
          [
            [y - 1.5, -3.5],
            [y - 0.7, -hz],
            [y, -hz],
            [y, hz],
            [y - 0.7, hz],
            [y - 1.5, 3.5],
          ],
          x - 1.15,
          x + 1.15
        );
      },
      shaft(K, x, y0, y1) {
        K.ink(CONCRETE);
        for (const z of [-2.6, 2.6]) K.cyl([x, y0, z], [x, y1, z], 0.9, 0.9, 10, false);
      },
      foot(K, x, y0, y1) {
        K.ink(DARKC).slab(x - 2, x + 2, y0, y1, -4.4, 4.4);
      },
    },
    // one slender column that flares under the girder: the fast line's
    slender: {
      fh: 1.4,
      ch: 3.2,
      cap(K, x, y) {
        K.ink(0xb0aea6);
        column(K, oval(x, 1.2, 1.3), y - 3.2, oval(x, 1.45, 3.3), y, 40);
      },
      shaft(K, x, y0, y1) {
        K.ink(0xb0aea6);
        column(K, oval(x, 1.2, 1.3), y0, oval(x, 1.2, 1.3), y1, 40);
      },
      foot(K, x, y0, y1) {
        K.ink(DARKC).slab(x - 2.8, x + 2.8, y0, y1, -4.4, 4.4);
      },
    },
    // in the sea: a wall on a pile cap, the cap dark where the tide wets it
    sea: {
      fh: 2.6,
      ch: 1.2,
      cap(K, x, y, hz) {
        K.ink(0xb0aea6);
        column(K, oval(x, 1.4, hz - 2.2), y - 1.2, oval(x, 1.7, hz - 1.4), y, 40);
      },
      shaft(K, x, y0, y1, hz) {
        K.ink(CONCRETE);
        column(K, oval(x, 1.4, hz - 2.2), y0, oval(x, 1.4, hz - 2.2), y1, 40);
      },
      foot(K, x, y0, y1, hz) {
        K.ink(0x4d5148);
        column(K, oval(x, 3.08, hz - 1.2), y0, oval(x, 3.08, hz - 1.2), y0 + 1.9, 40);
        K.ink(CONCRETE);
        column(K, oval(x, 3.0, hz - 1.2), y0 + 1.9, oval(x, 3.0, hz - 1.2), y1, 40);
      },
    },
    // under a pylon: its two legs down to one great cap
    pylon: {
      fh: 2.8,
      ch: 0,
      cap() {},
      shaft(K, x, y0, y1) {
        K.ink(0xb0aea6);
        K.sym(() => column(K, leg(x, 1.6, 1.1), y0, leg(x, 1.6, 1.1), y1, 20));
      },
      foot(K, x, y0, y1) {
        K.ink(0x4d5148);
        column(K, oval(x, 5.28, 8.6), y0, oval(x, 5.28, 8.6), y0 + 1.9, 40);
        K.ink(CONCRETE);
        column(K, oval(x, 5.2, 8.6), y0 + 1.9, oval(x, 5.2, 8.6), y1, 40);
      },
    },
  };
  /* a pier at x, its top at y = `top`, drawn for a valley `d0` deep. o.first: the one under the span's −X end (left
     out with st.pier: 0); o.more(): what else stays with its cap; the rest of o goes to the kind (its colours) */
  function pier(K, list, x, top, d0, kind, hz, o = {}) {
    const P = PIERS[kind],
      yb = -d0 + P.fh,
      p = {
        top,
        fh: P.fh,
        ch: P.ch,
        first: !!o.first,
        cap: K.bone('cap', [x, top, 0]),
        shaft: K.bone('shaft', [x, top - P.ch, 0]),
        foot: K.bone('foot', [x, yb, 0]),
      };
    K.rig(p.cap, () => {
      P.cap(K, x, top, hz, o);
      if (o.more) o.more();
    });
    K.rig(p.shaft, () => P.shaft(K, x, yb, top - P.ch, hz, o));
    K.rig(p.foot, () => P.foot(K, x, -d0 - 1, yb, hz, o));
    list.push(p);
  }
  /* the piers by the valley's depth */
  function settle(list, d0) {
    const dmin = Math.max(...list.map(p => p.fh + p.ch - p.top + 0.6));
    return (bones, st) => {
      const d = Math.max(st.depth ?? d0, dmin);
      for (const p of list) {
        const on = p.first && st.pier === 0 ? 0 : 1,
          k = (p.top - p.ch + d - p.fh) / (p.top - p.ch + d0 - p.fh);
        Object.assign(bones[p.cap], { sx: on, sy: on, sz: on });
        Object.assign(bones[p.shaft], { sx: on, sy: on * k, sz: on });
        Object.assign(bones[p.foot], { sx: on, sy: on, sz: on, y: d0 - d });
      }
    };
  }
  /* a plate girder along x at z, y0 to y1: its web, a flange top and bottom, a stiffener every 1.5 m */
  function girder(K, x0, x1, y0, y1, z) {
    K.ink('steel').slab(x0, x1, y0, y1, z - 0.1, z + 0.1);
    K.ink('steel*0.9');
    K.slab(x0, x1, y1, y1 + 0.1, z - 0.3, z + 0.3);
    K.slab(x0, x1, y0 - 0.1, y0, z - 0.3, z + 0.3);
    const n = Math.round((x1 - x0) / 1.5);
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.06 + ((x1 - x0 - 0.12) * i) / n;
      K.slab(x - 0.04, x + 0.04, y0, y1, z - 0.24, z + 0.24, { skip: '-y+y' });
    }
  }
  /* a bearing under a girder's end */
  const bearing = (K, x, y0, y1, z) => K.ink(0x2e3032, KIND.metal).slab(x - 0.4, x + 0.4, y0, y1, z - 0.4, z + 0.4);

  /* ---------- steel: the through truss ---------- */
  span('bridge-truss', {
    title: 'Through truss span, 80 m',
    variants: ['warren', 'parker', 'arch'],
    liveries: STEEL,
    len: 80,
    budget: 5200,
    depth: 12,
    seat: 1.6,
    under: 13.2,
    build(K, o) {
      const v = o.variant,
        L = 40,
        NP = 8,
        TW = 6.35,
        YB = -0.55,
        piers = [],
        X = i => -L + (i * 2 * L) / NP,
        // the top chord over x: level, or a polygon after a parabola; the arch's rib
        top = x =>
          v === 'warren' ? 11 : v === 'parker' ? 8 + 5 * (1 - (x / 30) ** 2) : YB + 0.3 + 16.5 * (1 - (x / L) ** 2);
      trough(K, -L, L, 'steel*0.85', 5.7);
      guards(K, -L, L);
      for (const s of [-1, 1]) railing(K, -L, L, s * 5.56, 0.5, 1.0);
      K.ink('steel*0.8');
      for (let i = 0; i <= NP; i++) {
        const x = clamp(X(i), -L + 0.35, L - 0.35);
        K.slab(x - 0.3, x + 0.3, -1.3, -0.4, -TW, TW);
      }
      K.sym(() => {
        K.ink('steel').slab(-L + 0.05, L - 0.05, YB - 0.4, YB + 0.4, TW - 0.3, TW + 0.3);
        if (v === 'arch') {
          // a tied arch: the rib from end to end of the tie, hangers down to it
          const N = 16;
          for (let k = 0; k < N; k++) {
            const x0 = -L + 0.3 + ((2 * L - 0.6) * k) / N,
              x1 = -L + 0.3 + ((2 * L - 0.6) * (k + 1)) / N;
            bar(K, [x0, top(x0), TW], [x1, top(x1), TW], 0.8, 1.1);
          }
          K.ink('steel*1.1');
          for (let i = 1; i < NP; i++) bar(K, [X(i), YB, TW], [X(i), top(X(i)), TW], 0.14, 0.14, { skip: '-x+x' });
        } else {
          // the end posts and the top chord; posts; diagonals that fall toward the middle
          for (let i = 0; i < NP; i++)
            bar(
              K,
              i === 0 ? [X(0) + 0.5, YB, TW] : [X(i), top(X(i)), TW],
              i === NP - 1 ? [X(NP) - 0.5, YB, TW] : [X(i + 1), top(X(i + 1)), TW],
              0.6,
              0.6
            );
          for (let i = 1; i < NP; i++) {
            bar(K, [X(i), YB, TW], [X(i), top(X(i)), TW], 0.36, 0.42, { skip: '-x+x' });
            if (i < NP - 1) {
              const dn = i < NP / 2;
              bar(K, [X(i), dn ? top(X(i)) : YB, TW], [X(i + 1), dn ? YB : top(X(i + 1)), TW], 0.3, 0.36, {
                skip: '-x+x',
              });
            }
          }
          // gusset plates at the joints
          K.ink('steel*0.9');
          for (let i = 1; i < NP; i++)
            for (const y of [YB, top(X(i))]) K.slab(X(i) - 0.75, X(i) + 0.75, y - 0.55, y + 0.55, TW - 0.34, TW + 0.34);
        }
        for (const e of [-1, 1]) bearing(K, e * (L - 0.6), -1.6, YB - 0.4, TW);
      });
      // across the top: a strut wherever a train passes under it, a cross between two of them
      const hi = [];
      for (let i = 1; i < NP; i++) if (top(X(i)) > RT + 6.9) hi.push(i);
      K.ink('steel*0.9');
      hi.forEach((i, n) => {
        const x = X(i),
          y = top(x) - 0.05;
        bar(K, [x, y, -TW], [x, y, TW], 0.4, 0.5, { skip: '-x+x' });
        if (n) {
          const xp = X(hi[n - 1]),
            yp = top(xp) - 0.05;
          for (const s of [-1, 1]) bar(K, [xp, yp, -s * TW], [x, y, s * TW], 0.2, 0.24, { skip: '-x+x' });
        }
      });
      pier(K, piers, -L, -1.6, 12, v === 'arch' ? 'wall' : 'stone', TW + (v === 'arch' ? 1.4 : 0.3), { first: true });
      return { len: 80, pose: settle(piers, 12) };
    },
  });

  /* ---------- steel under the deck: a truss, an arch ---------- */
  span('bridge-deck', {
    title: 'Deck span of steel, 80 m',
    variants: ['truss', 'arch'],
    liveries: STEEL,
    len: 80,
    budget: 5200,
    build(K, o) {
      const L = 40,
        NP = 8,
        TW = 3.6,
        piers = [],
        X = i => clamp(-L + (i * 2 * L) / NP, -L + 0.45, L - 0.45);
      trough(K, -L, L, 'steel*0.85');
      guards(K, -L, L);
      for (const s of [-1, 1]) railing(K, -L, L, s * (DW - 0.14), 0.5, 1.0);
      if (o.variant === 'truss') {
        const YT = -0.85,
          YB = -9.6;
        K.sym(() => {
          K.ink('steel');
          K.slab(-L + 0.05, L - 0.05, YT - 0.4, YT + 0.4, TW - 0.3, TW + 0.3);
          K.slab(-L + 0.2, L - 0.2, YB - 0.4, YB + 0.4, TW - 0.3, TW + 0.3);
          for (let i = 0; i <= NP; i++) {
            bar(K, [X(i), YB, TW], [X(i), YT, TW], 0.36, 0.42, { skip: '-x+x' });
            if (i < NP) {
              const dn = i < NP / 2;
              bar(K, [X(i), dn ? YT : YB, TW], [X(i + 1), dn ? YB : YT, TW], 0.3, 0.36, { skip: '-x+x' });
            }
          }
          K.ink('steel*0.9');
          for (let i = 1; i < NP; i++)
            for (const y of [YB, YT]) K.slab(X(i) - 0.75, X(i) + 0.75, y - 0.55, y + 0.55, TW - 0.34, TW + 0.34);
          for (const e of [-1, 1]) bearing(K, e * (L - 0.6), YB - 1.0, YB - 0.4, TW);
        });
        // a beam under the deck and a frame between the trusses at every joint; the wind's cross below
        for (let i = 0; i <= NP; i++) {
          const x = X(i);
          K.ink('steel*0.8').slab(x - 0.25, x + 0.25, -1.25, -0.4, -DW, DW);
          K.ink('steel*0.9');
          bar(K, [x, YB, -TW], [x, YB, TW], 0.3, 0.3, { skip: '-x+x' });
          for (const s of [-1, 1]) bar(K, [x, YT - 0.5, -s * TW], [x, YB, s * TW], 0.18, 0.2, { skip: '-x+x' });
          if (i < NP) bar(K, [x, YB, i % 2 ? TW : -TW], [X(i + 1), YB, i % 2 ? -TW : TW], 0.18, 0.2, { skip: '-x+x' });
        }
        pier(K, piers, -L, YB - 1.0, 20, 'stone', TW + 1.6, { first: true });
        return { len: 80, depth: 20, seat: 10.6, under: 21.2, pose: settle(piers, 20) };
      }
      // an arch of two ribs between towers of masonry; columns on it carry the deck
      const XS = 37.6,
        YS = -17.5,
        YC = -2.6,
        N = 14,
        rib = x => YC + (YS - YC) * (x / XS) ** 2,
        cols = [-30.08, -22.56, -15.04, -7.52, 7.52, 15.04, 22.56, 30.08];
      K.sym(() => {
        K.ink('steel').slab(-L + 0.05, L - 0.05, -1.5, -0.4, TW - 0.3, TW + 0.3);
        for (let k = 0; k < N; k++) {
          const x0 = -XS + (2 * XS * k) / N,
            x1 = -XS + (2 * XS * (k + 1)) / N;
          bar(K, [x0, rib(x0), TW], [x1, rib(x1), TW], 0.7, 1.2);
        }
        for (const x of cols) bar(K, [x, rib(x), TW], [x, -1.5, TW], 0.4, 0.4, { skip: '-x+x' });
      });
      [...cols, 0].forEach((x, n) => {
        K.ink('steel*0.8').slab(x - 0.25, x + 0.25, -1.25, -0.4, -DW, DW);
        K.ink('steel*0.9');
        bar(K, [x, rib(x), -TW], [x, rib(x), TW], 0.4, 0.4, { skip: '-x+x' });
        if (n && n < cols.length)
          for (const s of [-1, 1])
            bar(K, [cols[n - 1], rib(cols[n - 1]), -s * TW], [x, rib(x), s * TW], 0.18, 0.2, { skip: '-x+x' });
      });
      pier(K, piers, -L, YS - 1.0, 28, 'stone', 5.0, {
        first: true,
        // the tower the ribs spring from, up to the deck
        more() {
          K.ribs(STONE, 0.55, RIB.y, 0.5);
          column(K, rect(-L, 2.4, 5.5), YS - 1.0, rect(-L, 1.9, 5.0), -1.9, 20);
          K.ink(PALE);
          column(K, rect(-L, 2.1, 5.2), -1.9, rect(-L, 2.1, 5.2), -1.5, 20);
        },
      });
      return { len: 80, depth: 28, seat: 17, under: 29.2, pose: settle(piers, 28) };
    },
  });

  /* ---------- steel: plate girders ---------- */
  span('bridge-girder', {
    title: 'Plate girder span, 30 m',
    variants: ['deck', 'through'],
    liveries: STEEL,
    len: 30,
    budget: 2600,
    depth: 9,
    under: 10.2,
    over: 2.6,
    build(K, o) {
      const L = 15,
        piers = [],
        deck = o.variant === 'deck',
        top = deck ? -3.5 : -1.9;
      guards(K, -L, L);
      if (deck) {
        // four girders under the tracks, stiffened; plates between them; the deck out to a railing
        trough(K, -L, L, 'steel*0.85');
        for (const s of [-1, 1]) railing(K, -L, L, s * (DW - 0.14), 0.5, 1.0);
        for (const z of [-3.05, -1.05, 1.05, 3.05]) {
          if (Math.abs(z) > 2) girder(K, -L + 0.05, L - 0.05, -2.9, -0.5, z);
          else {
            K.ink('steel').slab(-L + 0.05, L - 0.05, -2.9, -0.4, z - 0.1, z + 0.1, { skip: '+y' });
            K.ink('steel*0.9').slab(-L + 0.05, L - 0.05, -3.0, -2.9, z - 0.3, z + 0.3);
          }
          for (const e of [-1, 1]) bearing(K, e * (L - 0.6), top, -3.0, z);
        }
        K.ink('steel*0.8');
        for (let x = -L + 2.5; x < L; x += 5) K.slab(x - 0.06, x + 0.06, -2.7, -0.6, -3.05, 3.05);
      } else {
        // a girder each side of the tracks, as high as a wagon's floor; the floor hung between them
        trough(K, -L, L, 'steel*0.85', 5.6);
        K.sym(() => {
          girder(K, -L + 0.05, L - 0.05, -1.3, 1.9, 5.97);
          for (const e of [-1, 1]) bearing(K, e * (L - 0.6), top, -1.4, 5.97);
        });
        K.ink('steel*0.8');
        for (let x = -L + 1.5; x < L; x += 3) K.slab(x - 0.15, x + 0.15, -1.25, -0.4, -5.87, 5.87);
      }
      pier(K, piers, -L, top, 9, 'wall', deck ? 4.9 : 7.2, { first: true });
      return { len: 30, seat: -top, pose: settle(piers, 9) };
    },
  });

  /* ---------- masonry: a viaduct of arches ---------- */
  /* an arch of radius R about (0, yc) through a wall from x = −L to L, y0 to the deck, W each way: its faces, the
     ring of arch stones on them, its soffit */
  function archWall(K, L, W, R, yc, y0, c, N = 14) {
    const face = () => K.ribs(c.wall, c.pitch, RIB.y, c.depth ?? 0.5);
    const arc = (k, r = R) => {
      const a = Math.PI * (1 - k / N);
      return [r * Math.cos(a), yc + r * Math.sin(a)];
    };
    K.sym(() => {
      face();
      for (let k = 0; k < N; k++) {
        const [x0, y0a] = arc(k),
          [x1, y1a] = arc(k + 1);
        K.quadO([x0, y0a, W], [x1, y1a, W], [x1, 0, W], [x0, 0, W], [0, 0, 1]);
      }
      for (const s of [-1, 1]) K.quadO([s * R, y0, W], [s * L, y0, W], [s * L, 0, W], [s * R, 0, W], [0, 0, 1]);
      K.ink(c.trim);
      for (let k = 0; k < N; k++) {
        const [x0, y0a] = arc(k),
          [x1, y1a] = arc(k + 1),
          [u0, v0] = arc(k, R + 0.75),
          [u1, v1] = arc(k + 1, R + 0.75);
        K.quadO([x0, y0a, W + 0.05], [x1, y1a, W + 0.05], [u1, v1, W + 0.05], [u0, v0, W + 0.05], [0, 0, 1]);
      }
    });
    K.ribs(KIT.shade(c.wall, 0.8), c.pitch, RIB.z, 0.4);
    for (let k = 0; k < N; k++) {
      const [x0, y0a] = arc(k),
        [x1, y1a] = arc(k + 1);
      K.quadO([x0, y0a, -W], [x1, y1a, -W], [x1, y1a, W], [x0, y0a, W], [-(x0 + x1) / 2, yc - (y0a + y1a) / 2, 0]);
    }
    // the wall's top under the ballast, its ends, and under it beside the arch
    K.ink(DARKC).quadO([-L, 0, -W], [L, 0, -W], [L, 0, W], [-L, 0, W], [0, 1, 0]);
    for (const s of [-1, 1]) {
      K.ink(DARKC).quadO([s * L, y0, -W], [s * L, y0, W], [s * L, 0, W], [s * L, 0, -W], [s, 0, 0]);
      if (y0 >= yc) K.quadO([s * R, y0, -W], [s * L, y0, -W], [s * L, y0, W], [s * R, y0, W], [0, -1, 0]);
      else {
        // the opening's own walls under the arch's springing
        K.ribs(KIT.shade(c.wall, 0.8), c.pitch, RIB.y, c.depth ?? 0.5);
        K.quadO([s * R, y0, -W], [s * R, y0, W], [s * R, yc, W], [s * R, yc, -W], [-s, 0, 0]);
      }
    }
  }
  INFRA.archWall = archWall;
  INFRA.column = column;
  INFRA.railing = railing;
  /* a parapet along both edges of a wall W each way, a string course under it, a pilaster at each end of it */
  function parapet(K, L, W, c, y0) {
    K.sym(() => {
      K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(-L, L, 0, 1.1, W - 0.45, W, { skip: '-y' });
      K.ink(c.trim).slab(-L, L, 1.1, 1.22, W - 0.5, W + 0.06);
      K.slab(-L, L, -0.3, 0, W - 0.02, W + 0.12);
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? L - 1.4 : -L,
          x1 = s > 0 ? L : -L + 1.4;
        K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(x0, x1, y0, 1.22, W - 0.02, W + 0.25);
        K.ink(c.trim).slab(x0, x1, 1.22, 1.36, W - 0.55, W + 0.3);
      }
    });
  }
  const MASONRY = {
    stone: { wall: STONE, trim: PALE, pitch: 0.5 },
    brick: { wall: BRICK, trim: 0xb7ae98, pitch: 0.3 },
  };
  INFRA.MASONRY = MASONRY;
  span('bridge-arch', {
    title: 'Masonry viaduct, 20 m an arch',
    variants: ['stone', 'brick'],
    len: 20,
    budget: 1800,
    depth: 18,
    seat: 9.2,
    under: 19.2,
    over: 3.4,
    build(K, o) {
      const c = MASONRY[o.variant],
        piers = [];
      archWall(K, 10, DW, 8, -9.2, -9.2, c);
      parapet(K, 10, DW, c, -9.2);
      guards(K, -10, 10);
      pier(K, piers, -10, -9.2, 18, 'masonry', DW, { first: true, ...c });
      return { len: 20, pose: settle(piers, 18) };
    },
  });

  /* ---------- concrete ---------- */
  /* a box girder's section, `d` deep: the deck out to both edges, the box under its middle */
  const box = (d, w = 2.5) => [
    [0, -DW],
    [0, DW],
    [-0.35, DW],
    [-1.0, w + 0.7],
    [-d, w],
    [-d, -w],
    [-1.0, -w - 0.7],
    [-0.35, -DW],
  ];
  span('bridge-viaduct', {
    title: 'Concrete viaduct',
    variants: ['box', 'beam'],
    len: 40,
    budget: 1800,
    build(K, o) {
      const piers = [];
      if (o.variant === 'box') {
        // the fast line's: one box girder from pier to pier, a low wall along each edge
        K.ink(0xb0aea6).prism(box(3.2), -20, 20);
        K.sym(() => K.ink(CONCRETE).slab(-20, 20, 0, 0.95, DW - 0.25, DW, { skip: '-y' }));
        for (const e of [-1, 1]) for (const z of [-1.6, 1.6]) bearing(K, e * 19.3, -3.5, -3.2, z);
        guards(K, -20, 20);
        pier(K, piers, -20, -3.5, 14, 'slender', 0, { first: true });
        return { len: 40, depth: 14, seat: 3.5, under: 15.2, pose: settle(piers, 14) };
      }
      // five beams cast on the ground and lifted on to crossheads, a slab over them
      trough(K, -15, 15, CONCRETE);
      for (const s of [-1, 1]) railing(K, -15, 15, s * (DW - 0.14), 0.5, 1.0);
      for (const z of [-4.4, -2.2, 0, 2.2, 4.4]) {
        K.ink(0xb0aea6).slab(-14.95, 14.95, -1.8, -0.4, z - 0.14, z + 0.14, { skip: '+y' });
        K.slab(-14.95, 14.95, -2.1, -1.8, z - 0.38, z + 0.38);
      }
      guards(K, -15, 15);
      pier(K, piers, -15, -2.1, 10, 'twin', DW - 0.4, { first: true });
      return { len: 30, depth: 10, seat: 2.1, under: 11.2, over: 2.4, pose: settle(piers, 10) };
    },
  });

  /* ---------- the long bridge over the sea ---------- */
  span('bridge-sea', {
    title: 'Sea bridge',
    variants: ['span', 'stayed'],
    len: 60,
    budget: 3600,
    depth: 16,
    under: 17.2,
    over: 3.4,
    build(K, o) {
      const piers = [],
        white = 0xc4c6c2;
      if (o.variant === 'span') {
        // a box girder deeper over its piers than at mid-span, span after span
        const D = x => 2.6 + 2.4 * (x / 30) ** 2;
        K.ink(white).loft(
          [-30, -25, -19, -12, -5, 5, 12, 19, 25, 30].map(x => ({ x, ring: box(D(x), 2.6).map(([y, z]) => [y, z]) })),
          { caps: 'both', crease: 30 }
        );
        for (const s of [-1, 1]) railing(K, -30, 30, s * (DW - 0.1), 0, 1.4, 0xb9bcbb);
        guards(K, -30, 30);
        for (const x of [-15, 15]) lampPost(K, x, -DW + 0.12, 0);
        for (const e of [-1, 1]) for (const z of [-1.7, 1.7]) bearing(K, e * 29.3, -5.3, -5.0, z);
        pier(K, piers, -30, -5.3, 16, 'sea', 5.0, { first: true });
        return { len: 60, seat: 5.3, pose: settle(piers, 16) };
      }
      // the span the ships pass under: a deck hung on stays from a pylon in its middle, 240 m
      K.ink(white).prism(box(3.2, 2.6), -120, 120);
      for (const s of [-1, 1]) railing(K, -120, 120, s * (DW - 0.1), 0, 1.4, 0xb9bcbb);
      guards(K, -120, 120);
      for (let x = -100; x <= 100; x += 40) lampPost(K, x, -DW + 0.12, 0);
      K.ink(0xb0aea6);
      K.sym(() => {
        K.ink(0xb0aea6);
        column(K, leg(0, 1.6, 1.1), -5.2, leg(0, 1.1, 0.8), 62, 20);
        K.lampInk(0xff2a1a, LAMP.night, 2.2).slab(-0.25, 0.25, 62, 62.4, 7.35, 7.85);
        // nine stays each way, from high on the leg down to the deck's edge
        for (const dir of [-1, 1])
          for (let k = 1; k <= 9; k++) {
            const xa = dir * (12 * k + 6);
            K.ink(0xdcdedc, KIND.metal).cyl(
              [dir * 0.5, 36.5 + 2.4 * k, 7.0],
              [xa, 0.2, DW + 0.3],
              0.09,
              0.09,
              3,
              false
            );
            K.ink(white).slab(xa - 0.5, xa + 0.5, -0.5, 0.3, DW, DW + 0.6);
          }
      });
      K.ink(0xb0aea6);
      K.slab(-1.3, 1.3, -5.2, -3.25, -7.6, 7.6);
      K.slab(-1.1, 1.1, 33, 35.5, -6.9, 6.9);
      K.slab(-0.9, 0.9, 58, 60, -6.9, 6.9);
      pier(K, piers, -120, -3.55, 16, 'sea', 5.0, { first: true });
      pier(K, piers, 0, -5.2, 16, 'pylon', 0);
      for (const z of [-1.7, 1.7]) bearing(K, -119.3, -3.55, -3.2, z);
      return { len: 240, seat: 3.55, pose: settle(piers, 16) };
    },
  });

  /* ---------- over a road ---------- */
  span('bridge-road', {
    title: 'Bridge over a road',
    variants: ['girder', 'arch', 'frame'],
    liveries: STEEL,
    len: 24,
    budget: 2200,
    depth: 6.5,
    under: 6.6,
    over: 2.6,
    build(K, o) {
      const v = o.variant,
        H = 6.5,
        W = DW + 0.4,
        c = MASONRY[v === 'arch' ? 'brick' : 'stone'],
        clear = v === 'arch' ? 5.2 : 6;
      // the road under it: two lanes, a line down the middle, a footway each side
      K.ink(ASPHALT).slab(-4.4, 4.4, -H, -6.0, -10, 10, { skip: '-y' });
      K.ink(0xd8d8d0);
      for (let z = -9.2; z < 9; z += 3)
        K.quadO([-0.07, -5.99, z], [0.07, -5.99, z], [0.07, -5.99, z + 1.5], [-0.07, -5.99, z + 1.5], [0, 1, 0]);
      K.ink(DARKC);
      for (const s of [-1, 1]) K.slab(s > 0 ? 4.4 : -clear, s > 0 ? clear : -4.4, -H, -5.85, -10, 10, { skip: '-y' });
      guards(K, -12, 12);
      if (v === 'arch') {
        // one arch of brick through the embankment
        archWall(K, 12, W, 5.2, -6.3, -H, c, 12);
        parapet(K, 12, W, c, -H);
        return { len: 24 };
      }
      if (v === 'girder') {
        // two walls of stone, a seat on each, girders from one to the other, the fill behind them
        for (const s of [-1, 1]) {
          const x0 = s > 0 ? 6 : -12,
            x1 = s > 0 ? 12 : -6;
          K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(x0, x1, -H, -1.95, -W, W, { skip: '-y' });
          K.ink(c.trim).slab(x0 - (s > 0 ? 0.1 : 0), x1 + (s > 0 ? 0 : 0.1), -1.95, -1.45, -W - 0.1, W + 0.1);
          K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(s > 0 ? 7.1 : -12, s > 0 ? 12 : -7.1, -1.45, 0, -W, W, {
            skip: '-y',
          });
          K.sym(() => {
            K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(s > 0 ? 7.1 : -12, s > 0 ? 12 : -7.1, 0, 1.2, W - 0.5, W, {
              skip: '-y',
            });
            K.ink(c.trim).slab(s > 0 ? 7.0 : -12, s > 0 ? 12 : -7.0, 1.2, 1.34, W - 0.56, W + 0.06);
          });
        }
        trough(K, -7.05, 7.05, 'steel*0.85', 5.6);
        K.sym(() => girder(K, -7, 7, -1.3, 1.9, 5.97));
        K.ink('steel*0.8');
        for (let x = -6; x <= 6; x += 3) K.slab(x - 0.15, x + 0.15, -1.25, -0.4, -5.87, 5.87);
        return { len: 24 };
      }
      // a frame of concrete: two legs and the deck in one, wing walls that open out, stripes over the road
      K.ink(CONCRETE).slab(-7.2, 7.2, -1.4, 0, -W, W);
      for (const s of [-1, 1]) K.slab(s > 0 ? 6 : -7.2, s > 0 ? 7.2 : -6, -H, -1.4, -W, W, { skip: '-y+y' });
      K.sym(() => K.ink(0xb0aea6).slab(-7.2, 7.2, 0, 1.0, W - 0.3, W, { skip: '-y' }));
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          K.ink(DARKC).at(K.frame(sx * 6.6, 0, sz * W, -Math.atan2(sz * 7.5, sx * 6.5)), () =>
            K.plate(
              [
                [0, -H],
                [9.9, -H],
                [9.9, -5.2],
                [0, 0.9],
              ],
              -0.3,
              0.3
            )
          );
      K.sym(() =>
        K.at(K.frame(0, 0, W), () => {
          for (let k = 0; k < 12; k++) K.ink(k % 2 ? 0x1c1d1f : 0xe6b422).rect(-6 + k, -1.38, -5 + k, -0.95, 0.012);
        })
      );
      K.lampInk(0xffe2a8, LAMP.night, 1.4);
      for (const z of [-3, 3])
        K.quadO(
          [-0.5, -1.41, z - 0.2],
          [0.5, -1.41, z - 0.2],
          [0.5, -1.41, z + 0.2],
          [-0.5, -1.41, z + 0.2],
          [0, -1, 0]
        );
      return { len: 24 };
    },
  });

  /* ---------- the end of the embankment ---------- */
  span('bridge-abutment', {
    title: 'Abutment',
    variants: ['stone', 'concrete'],
    len: 6,
    budget: 900,
    depth: 12,
    under: 13.2,
    build(K, o) {
      const stone = o.variant === 'stone',
        wall = stone ? STONE : CONCRETE,
        trim = stone ? PALE : 0xb4b2aa,
        mat = () => (stone ? K.ribs(wall, 0.5, RIB.y, 0.5) : K.ribs(wall, 1.25, RIB.y, 0.18)),
        X0 = 3,
        D0 = 12,
        S0 = 1.6,
        W = 7.2,
        WL = 19.2,
        body = K.bone('body', [X0, 0, 0]),
        wings = [1, -1].map(s => K.bone('wing', [X0, 0, s * W])),
        seat = K.bone('seat', [X0, -S0, 0]),
        foot = K.bone('foot', [X0, -D0 + 1.4, 0]);
      // the wall across the end of the embankment
      K.rig(body, () => {
        mat();
        K.slab(X0 - 2.6, X0, -D0 - 0.5, 0, -W, W, { skip: '-y' });
      });
      // a wing each side, in the wall's own plane, its top going down with the embankment's slope
      wings.forEach((b, i) => {
        const s = i ? -1 : 1;
        K.rig(b, () => {
          mat();
          K.prism(
            [
              [0.35, s * W],
              [-D0 - 0.5, s * W],
              [-D0 - 0.5, s * (W + WL)],
              [-D0 + 0.3, s * (W + WL)],
            ],
            X0 - 2.2,
            X0 - 0.3
          );
          K.ink(trim);
          bar(K, [X0 - 1.25, 0.5, s * W], [X0 - 1.25, -D0 + 0.45, s * (W + WL)], 2.3, 0.3);
        });
      });
      // the seat the first span's end rests on, in front of the wall
      K.rig(seat, () => {
        mat();
        K.slab(X0, X0 + 2.4, -D0 - 0.5, -S0 - 0.35, -7.0, 7.0, { skip: '-y-x' });
        K.ink(trim).slab(X0, X0 + 2.5, -S0 - 0.35, -S0, -7.1, 7.1, { skip: '-x' });
      });
      K.rig(foot, () => K.ink(KIT.shade(wall, 0.82)).slab(X0 - 3.0, X0 + 3.0, -D0 - 1, -D0 + 1.4, -W - 0.6, W + 0.6));
      // a pillar at each end of the bridge's railing
      K.sym(() => {
        mat();
        K.slab(X0 - 2.6, X0, 0, 1.25, W - 1.3, W, { skip: '-y' });
        K.ink(trim).slab(X0 - 2.7, X0 + 0.1, 1.25, 1.42, W - 1.4, W + 0.1);
      });
      return {
        len: 6,
        pose(bones, st) {
          const d = Math.max(st.depth ?? D0, 4),
            s = clamp(st.seat ?? S0, 0.5, d - 2),
            k = (d + 0.5) / (D0 + 0.5);
          bones[body].sy = k;
          for (const b of wings) bones[b].sy = bones[b].sz = k;
          bones[seat].y = S0 - s;
          bones[seat].sy = (d + 0.5 - s) / (D0 + 0.5 - S0);
          bones[foot].y = D0 - d;
        },
      };
    },
  });
})();
