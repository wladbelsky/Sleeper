'use strict';
/* The overhead line (see js/infra.js), in units of 100 m over the double track: two supports 50 m apart and the
   wires of both tracks — the contact wire zigzagging from support to support, the messenger hanging in a curve over
   it, the droppers between them. Units join end to end (the wires leave one at mid-span where the next takes them).
   Six ways to hold it up: one mast with an arm over both tracks, a rigid portal on concrete masts, a mast and
   bracket for each track (the high-speed line's, and the lattice masts of India), a portal of steel tube, and a
   headspan — wires across between two tall masts — for where there are many tracks. */
(() => {
  const { RT, TZ, wire, insulator, lattice } = INFRA,
    CW = RT + 5.9,
    MS = RT + 7.3,
    MM = RT + 6.45,
    MZ = TZ + 3.3,
    XS = [-25, 25],
    STEEL = 0x77827c,
    ZINC = 0x9aa0a4,
    CONCRETE = 0xa9a79f;
  /* the contact wire's offset from the track's middle at x (it zigzags ±0.25 from support to support) */
  const stagger = x =>
    x < -25 ? (0.25 * (x + 50)) / 25 : x < 25 ? 0.25 - (0.5 * (x + 25)) / 50 : -0.25 + (0.25 * (x - 25)) / 25;
  const messY = x => MM + (MS - MM) * ((x - Math.round(x / 50) * 50) / 25) ** 2;
  /* the wires of one track */
  function wires(K, zt) {
    const mess = [];
    for (let i = 0; i <= 16; i++) mess.push([-50 + i * 6.25, messY(-50 + i * 6.25), zt]);
    wire(K, mess, 0.018, 0x4a4038);
    wire(
      K,
      [-50, -25, 25, 50].map(x => [x, CW, zt + stagger(x)]),
      0.022,
      0x5a4634
    );
    for (let i = 1; i <= 16; i++) {
      if (i === 4 || i === 12) continue;
      const x = -50 + i * 6.25;
      wire(
        K,
        [
          [x, messY(x), zt],
          [x, CW, zt + stagger(x)],
        ],
        0.012,
        0x4a4038
      );
    }
  }
  /* a bracket from a mast (its face at zm) out to the track at zt, at support x: the tube up to the messenger, the
     strut under it, the steady arm down to the contact wire; insulators at the mast */
  function bracket(K, x, zm, zt, col = ZINC) {
    const d = Math.sign(zt - zm),
      zc = zt + stagger(x);
    insulator(K, [x, MS + 0.25, zm], [x, MS + 0.22, zm + d * 0.5]);
    insulator(K, [x, CW + 0.55, zm], [x, CW + 0.6, zm + d * 0.5]);
    K.ink(col, KIND.metal);
    K.cyl([x, MS + 0.22, zm + d * 0.5], [x, MS + 0.02, zt + d * 0.15], 0.035, 0.035, 5, true);
    K.cyl([x, CW + 0.6, zm + d * 0.5], [x, MS, zt - d * 0.35], 0.035, 0.035, 5, true);
    K.cyl([x, CW + 0.72, zm + d * 1.0], [x, CW + 0.3, zc - d * 1.1], 0.022, 0.022, 4, true);
    K.cyl([x, CW + 0.3, zc - d * 1.1], [x, CW + 0.03, zc], 0.018, 0.018, 4, true);
  }
  /* what hangs from a beam over the track at zt: a drop tube with the two arms of a bracket on it */
  function drop(K, x, yBeam, zt, col = ZINC) {
    const zd = zt - 1.5;
    K.ink(col, KIND.metal).cyl([x, yBeam, zd], [x, CW + 0.35, zd], 0.05, 0.05, 6, true);
    bracket(K, x, zd + 0.05, zt, col);
  }
  const base = (K, x, z, w = 0.5) => K.ink(0x8a8a84).slab(x - w, x + w, 0, 0.3, z - w, z + w, { skip: '-y' });
  /* an H-section mast at (x, z) up to y */
  const hmast = (K, x, z, y, col) => {
    base(K, x, z);
    K.ink(col).slab(x - 0.13, x + 0.13, 0.3, y, z - 0.015, z + 0.015);
    K.slab(x - 0.14, x - 0.11, 0.3, y, z - 0.12, z + 0.12).slab(x + 0.11, x + 0.14, 0.3, y, z - 0.12, z + 0.12);
  };
  const def = (name, title, budget, build) =>
    INFRA.def(name, {
      group: 'catenary',
      title,
      place: 'line',
      // (a line is laid from its parts — js/wires.js: one support, `a` at −25 or `b` at +25, or the wires alone)
      variants: ['whole', 'a', 'b', 'w'],
      len: 100,
      budget,
      build(K, o) {
        const v = o.variant || 'whole';
        build(K, { whole: XS, a: [-25], b: [25], w: [] }[v], v === 'whole' || v === 'w');
        if (v === 'whole' || v === 'w') {
          wires(K, TZ);
          wires(K, -TZ);
        }
        return { len: 100 };
      },
    });

  def('cat-arm', 'Overhead line: one mast, an arm over both tracks', 1800, (K, xs, long) => {
    for (const x of xs) {
      // the mast on the far side, a boom out over both tracks held by two stays, a drop to each track
      hmast(K, x, -MZ, 10.9, STEEL);
      K.ink(STEEL);
      K.slab(x - 0.07, x + 0.07, 9.0, 9.2, -MZ, TZ + 0.4);
      K.ink(ZINC, KIND.metal);
      K.cyl([x, 10.8, -MZ], [x, 9.2, -0.4], 0.03, 0.03, 4, true);
      K.cyl([x, 10.8, -MZ], [x, 9.2, TZ + 0.2], 0.03, 0.03, 4, true);
      drop(K, x, 9.0, TZ, ZINC);
      drop(K, x, 9.0, -TZ, ZINC);
    }
  });
  def('cat-portal', 'Overhead line: a rigid portal on concrete masts', 2400, (K, xs, long) => {
    for (const x of xs) {
      for (const s of [-1, 1]) {
        base(K, x, s * MZ, 0.55);
        K.ink(CONCRETE).cyl([x, 0.3, s * MZ], [x, 10.2, s * MZ], 0.22, 0.15, 8, true);
      }
      // the crossbeam: a lattice girder from mast to mast
      K.ink(STEEL);
      for (const [dx, y] of [
        [-0.25, 9.3],
        [0.25, 9.3],
        [-0.25, 9.95],
        [0.25, 9.95],
      ])
        K.cyl([x + dx, y, -MZ], [x + dx, y, MZ], 0.04, 0.04, 4, true);
      for (let k = 0; k < 10; k++) {
        const z0 = -MZ + (k * 2 * MZ) / 10,
          z1 = z0 + (2 * MZ) / 10,
          dx = k % 2 ? 0.25 : -0.25;
        K.cyl([x + dx, 9.3, z0], [x + dx, 9.95, z1], 0.022, 0.022, 3, false);
        K.cyl([x - dx, 9.95, z0], [x - dx, 9.3, z1], 0.022, 0.022, 3, false);
        K.cyl([x - 0.25, 9.3, z0], [x + 0.25, 9.3, z1], 0.02, 0.02, 3, false);
      }
      drop(K, x, 9.3, TZ);
      drop(K, x, 9.3, -TZ);
    }
  });
  def('cat-fast', 'Overhead line: the high-speed line, a mast and bracket to each track', 2000, (K, xs, long) => {
    for (const x of xs)
      for (const s of [-1, 1]) {
        hmast(K, x, s * MZ, 9.6, CONCRETE);
        bracket(K, x, s * (MZ - 0.14), s * TZ);
        // the feeder and the return wire on the mast's head
        insulator(K, [x, 9.6, s * MZ], [x, 10.05, s * MZ]);
        K.ink(ZINC, KIND.metal).cyl([x, 9.2, s * MZ], [x, 9.2, s * (MZ + 0.6)], 0.025, 0.025, 4, true);
      }
    if (long)
      for (const s of [-1, 1]) {
        wire(
          K,
          [-50, -25, 0, 25, 50].map(x => [x, 10.05 - 0.35 * (1 - ((x - Math.round(x / 50) * 50) / 25) ** 2), s * MZ]),
          0.018
        );
        wire(
          K,
          [-50, -25, 0, 25, 50].map(x => [
            x,
            9.2 - 0.3 * (1 - ((x - Math.round(x / 50) * 50) / 25) ** 2),
            s * (MZ + 0.6),
          ]),
          0.016
        );
      }
  });
  def('cat-lattice', 'Overhead line: lattice masts, a bracket to each track', 2800, (K, xs, long) => {
    for (const x of xs)
      for (const s of [-1, 1]) {
        base(K, x, s * MZ, 0.55);
        K.ink(ZINC, KIND.metal);
        lattice(K, x, s * MZ, 0.3, 9.4, 0.62, 0.34, 10, 0.03);
        bracket(K, x, s * (MZ - 0.2), s * TZ);
      }
  });
  def('cat-tube', 'Overhead line: a portal of steel tube', 2000, (K, xs, long) => {
    for (const x of xs) {
      K.ink(ZINC, KIND.metal);
      for (const s of [-1, 1]) {
        base(K, x, s * MZ, 0.45);
        K.ink(ZINC, KIND.metal).cyl([x, 0.3, s * MZ], [x, 10.4, s * MZ], 0.15, 0.13, 8, true);
        // the feeders, high on a bracket outside each post
        K.cyl([x, 10.2, s * MZ], [x, 10.2, s * (MZ + 0.9)], 0.03, 0.03, 4, true);
        insulator(K, [x, 10.2, s * (MZ + 0.85)], [x, 10.6, s * (MZ + 0.85)]);
      }
      // the beam: two tubes, one over the other, laced
      K.ink(ZINC, KIND.metal);
      K.cyl([x, 9.2, -MZ], [x, 9.2, MZ], 0.07, 0.07, 6, true);
      K.cyl([x, 9.9, -MZ], [x, 9.9, MZ], 0.07, 0.07, 6, true);
      for (let k = 0; k < 8; k++) {
        const z0 = -MZ + (k * 2 * MZ) / 8,
          z1 = z0 + (2 * MZ) / 8;
        K.cyl([x, k % 2 ? 9.2 : 9.9, z0], [x, k % 2 ? 9.9 : 9.2, z1], 0.03, 0.03, 4, false);
      }
      drop(K, x, 9.2, TZ);
      drop(K, x, 9.2, -TZ);
    }
    if (long)
      for (const s of [-1, 1])
        wire(
          K,
          [-50, -25, 0, 25, 50].map(x => [
            x,
            10.6 - 0.35 * (1 - ((x - Math.round(x / 50) * 50) / 25) ** 2),
            s * (MZ + 0.85),
          ]),
          0.018
        );
  });
  def('cat-headspan', 'Overhead line: a headspan between two tall masts', 2600, (K, xs, long) => {
    const ZH = TZ + 5.2;
    for (const x of xs) {
      for (const s of [-1, 1]) {
        base(K, x, s * ZH, 0.7);
        K.ink(STEEL);
        lattice(K, x, s * ZH, 0.3, 13.2, 0.9, 0.4, 12, 0.04);
      }
      // three wires across: the headspan in a deep curve, and two cross-spans drawn tight under it
      const across = (y, sag) => {
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const z = -ZH + (k * 2 * ZH) / 8;
          pts.push([x, y - sag * (1 - (z / ZH) ** 2), z]);
        }
        wire(K, pts, 0.02, 0x4a4038);
      };
      across(13.0, 3.0);
      across(MS + 0.5, 0.06);
      across(CW + 0.55, 0.04);
      for (const s of [-1, 1]) {
        const zt = s * TZ;
        wire(
          K,
          [
            [x, 13.0 - 3.0 * (1 - (zt / ZH) ** 2), zt],
            [x, MS, zt],
          ],
          0.014,
          0x4a4038
        );
        insulator(K, [x, MS + 0.5, zt - 0.5], [x, MS + 0.5, zt - 0.2], 0.05);
        K.ink(ZINC, KIND.metal).cyl([x, CW + 0.55, zt - 1.0], [x, CW + 0.03, zt + stagger(x)], 0.02, 0.02, 4, true);
      }
    }
  });
  /* over a passing loop (js/loop.js), one track's: 50 m with a mast on its outer side (+Z), or the wires alone over the
     points that lead to it from the main track on that side */
  INFRA.def('cat-loop', {
    group: 'catenary',
    title: 'Overhead line over a passing loop',
    place: 'track',
    variants: ['mid', 'near', 'far'],
    len: 50,
    budget: 700,
    build(K, o) {
      if (o.variant === 'mid') {
        hmast(K, 0, 3.3, 9.4, STEEL);
        bracket(K, 0, 3.16, 0);
        const y = x => MM + (MS - MM) * (1 - Math.abs(x) / 25) ** 2,
          xs = [...Array(9).keys()].map(i => -25 + i * 6.25);
        wire(
          K,
          xs.map(x => [x, y(x), 0]),
          0.018,
          0x4a4038
        );
        wire(
          K,
          [
            [-25, CW, 0],
            [25, CW, 0],
          ],
          0.022,
          0x5a4634
        );
        for (const x of xs)
          if (x)
            wire(
              K,
              [
                [x, y(x), 0],
                [x, CW, 0],
              ],
              0.012,
              0x4a4038
            );
        return { len: 50 };
      }
      const s = o.variant === 'far' ? -1 : 1,
        way = h =>
          [...Array(11).keys()].map(i => [-31 + i * 6.2, h, s * (TZ + 4.1 * smoothstep(-31, 31, -31 + i * 6.2))]);
      wire(K, way(MM), 0.018, 0x4a4038);
      wire(K, way(CW), 0.022, 0x5a4634);
      return { len: 62 };
    },
  });
  /* where the overhead line ends (at its west edge it takes the wires over; turned round: where one begins): a portal
     the wires of both tracks are tied to, and the board that tells the driver to lower the pantograph */
  INFRA.def('cat-end', {
    group: 'catenary',
    title: 'Overhead line: its end, a portal the wires are tied to',
    place: 'line',
    len: 100,
    budget: 900,
    build(K) {
      const X = -18;
      for (const s of [-1, 1]) hmast(K, X, s * MZ, 10, STEEL);
      K.ink(STEEL).slab(X - 0.12, X + 0.12, 9.1, 9.45, -MZ, MZ);
      for (const s of [-1, 1]) {
        const zt = s * TZ;
        wire(
          K,
          [
            [-50, MS, zt],
            [X - 0.9, 9.0, zt],
          ],
          0.018,
          0x4a4038
        );
        wire(
          K,
          [
            [-50, CW, zt],
            [-38, CW + 0.35, zt],
            [X - 0.9, 8.7, zt + 0.2],
          ],
          0.022,
          0x5a4634
        );
        insulator(K, [X - 0.9, 9.0, zt], [X - 0.12, 9.2, zt], 0.07);
        insulator(K, [X - 0.9, 8.7, zt + 0.2], [X - 0.12, 9.12, zt + 0.2], 0.07);
        // the stay that holds the mast against their pull
        K.ink(ZINC, KIND.metal).cyl([X, 9.3, s * MZ], [X + 7, 0.1, s * MZ], 0.03, 0.03, 4, false);
      }
      K.at(K.frame(-30, 3.4, MZ - 0.2, -Math.PI / 2), () => {
        K.ink(0x2a5aa8).slab(-0.42, 0.42, -0.42, 0.42, -0.03, 0);
        K.ink(0xe8e8e2).rect(-0.28, -0.08, 0.28, 0.08, 0.012);
      });
      K.ink(ZINC, KIND.metal).cyl([-29.96, 0, MZ - 0.2], [-29.96, 3.2, MZ - 0.2], 0.04, 0.04, 5, false);
      return { len: 100 };
    },
  });
})();
