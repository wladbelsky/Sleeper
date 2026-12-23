'use strict';
/* Railway places (see js/infra.js for the register, js/build.js for the building kit): what a railway has beside
   its line besides stations. Here: what the places share (`PLACE`: the ground of a place, a siding, a track through
   points, a floodlight mast, a shed of sheet iron, a storage tank, a conveyor's gallery, a lorry) and the railway's
   own — the marshalling yard (its hump with the fan of tracks, the bowl), the locomotive depot (a straight shed; a
   roundhouse round its turntable), the fuelling point with its sand tower, water towers, the yard's office in the
   ten styles, a floodlight mast. The freight terminals are in js/place-freight.js, the border post and the
   gauge-change shed in js/place-border.js.

   A place that takes the line through it is `place: 'line'` like a station: z = 0 the middle of the double track,
   **our train on the near track (+TZ)**, the place's own ground beyond the far track (toward −z) from `PLACE.FAR`.
   What reaches over the line stands on the far side and cantilevers, or on slim legs: nothing may hide the train.
   `st.work` (a loading cycle: its whole part counts the cycles, its fraction is where in one) moves what loads. */
const PLACE = (() => {
  const { RT, BT, TZ, G, bar, lattice } = INFRA,
    B = BUILD,
    { ink, face, walls, band, roof, P, win, door } = B,
    TAU = Math.PI * 2,
    PAVE = 0x86888a,
    CONC = 0xa6a49c,
    STEEL = 0x8f9396,
    DARK = 0x2a2c2e,
    WHITE = 0xe6e6e0,
    YELLOW = 0xd8a82a,
    WOOD = 0x4a3c30,
    BALLAST = 0x7a7266,
    RAIL = 0x7d838a,
    HEAD = 0xb8bec4,
    SHOULDER = 0x6d665c,
    GLOW = 0xfff0d0,
    BRICK = [0x8a4a3a, 0.25, RIB.y, 0.4],
    FAR = 5.5; // where a place's own ground begins, beyond the far track's ballast
  /* a colour or a livery slot, darker or lighter */
  const sh = (c, f) => (typeof c === 'number' ? KIT.shade(c, f) : c + '*' + f);

  /* the ground of a place */
  const ground = (K, x0, x1, z0, z1, col = PAVE, y = 0.1) => ink(K, col).slab(x0, x1, 0, y, z0, z1, { skip: '-y' });
  /* what ends a siding at x: the track comes from the other side of `d` (1: it ends toward +x) */
  function buffer(K, x, z, d) {
    K.ink(0xb23b2a).slab(x - 0.15, x + 0.15, RT + 0.75, RT + 1.2, z - 1.25, z + 1.25);
    K.ink(DARK);
    for (const s of [-1, 1]) {
      K.slab(x - 0.1, x + 0.1, BT, RT + 0.75, z + s * 0.76 - 0.08, z + s * 0.76 + 0.08, { skip: '-y' });
      bar(K, [x, RT + 0.9, z + s * 0.76], [x + d * 1.5, BT + 0.1, z + s * 0.76], 0.12, 0.12);
    }
  }
  /* a straight siding along x at z: its bed (o.bed === false: it lies on ballast that is there), sleepers, rails;
     o.stop: 'w', 'e' or 'we' — a buffer stop at those ends */
  function siding(K, x0, x1, z, o = {}) {
    if (o.bed !== false) bed(K, [x0, 0, z], [x1, 0, z]);
    strip(K, [x0, RT, z], [x1, RT, z], o);
    for (const s of [-1, 1]) {
      const zr = z + (s * G) / 2;
      K.ink(RAIL).slab(x0, x1, RT - 0.19, RT - 0.02, zr - 0.04, zr + 0.04, { skip: '-y' });
      K.ink(HEAD, KIND.metal).slab(x0, x1, RT - 0.02, RT, zr - 0.0375, zr + 0.0375, { skip: '-y' });
    }
    for (const e of o.stop || '') buffer(K, e === 'w' ? x0 + 0.6 : x1 - 0.6, z, e === 'w' ? -1 : 1);
  }
  /* the sleepers of a track from a to b (its rails' top): drawn on one flat face by the kit's material (`K.ties`) —
     a place's tracks lie far from the camera and there are many of them. o.ry: the turn of the frame this is written
     in (`K.at`), the material reads the model's own frame */
  function strip(K, a, b, o = {}) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz) || 1,
      off = (p, w, dy = -0.19) => [p[0] - (dz / l) * w, p[1] + dy, p[2] + (dx / l) * w];
    K.ties(o.ties ?? WOOD, Math.atan2(dz, dx) - (o.ry ?? 0));
    K.quadO(off(a, -1.3), off(a, 1.3), off(b, 1.3), off(b, -1.3), [0, 1, 0]);
    // (the sleepers' ends: the same drawing on the two sides)
    for (const s of [-1, 1])
      K.quadO(off(a, s * 1.3, BT - RT), off(b, s * 1.3, BT - RT), off(b, s * 1.3), off(a, s * 1.3), [
        (-dz / l) * s,
        0,
        (dx / l) * s,
      ]);
  }
  /* a bed of ballast under a track from a to b, as the line's own: its top, its two shoulders */
  function bed(K, a, b) {
    K.ballast(SHOULDER);
    bar(K, [a[0], 0.14, a[2]], [b[0], 0.14, b[2]], 6.2, 0.28, { skip: '-y' });
    bar(K, [a[0], 0.21, a[2]], [b[0], 0.21, b[2]], 5, 0.42, { skip: '-y' });
    K.ballast(BALLAST);
    bar(K, [a[0], BT / 2, a[2]], [b[0], BT / 2, b[2]], 3.8, BT, { skip: '-y' });
  }
  /* a track through points [[x, y: its rails' top, z], …] (a curve, a slope): sleepers, rails with their bright
     heads; o.bed: on a bed of its own */
  function path(K, pts, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1,
        off = (p, w, dy) => [p[0] - (dz / l) * w, p[1] + dy, p[2] + (dx / l) * w];
      if (o.bed) bed(K, a, b);
      strip(K, a, b, o);
      for (const s of [-1, 1]) {
        K.ink(RAIL);
        bar(K, off(a, (s * G) / 2, -0.105), off(b, (s * G) / 2, -0.105), 0.08, 0.17, { skip: '-y' });
        K.ink(HEAD, KIND.metal);
        bar(K, off(a, (s * G) / 2, -0.01), off(b, (s * G) / 2, -0.01), 0.075, 0.02, { skip: '-y' });
      }
    }
  }
  /* a floodlight mast at (x, z) from y, h high: a round pole, or o.lattice: a tower of angle iron; at its head a
     frame of lamps that look down toward o.ry (0: +z) */
  function mast(K, x, z, y, h, o = {}) {
    if (o.lattice) {
      const w = o.w ?? 1.8;
      K.ink(0x8a8a84).slab(x - w / 2 - 0.3, x + w / 2 + 0.3, y, y + 0.3, z - w / 2 - 0.3, z + w / 2 + 0.3, {
        skip: '-y',
      });
      K.ink(0x9aa0a4, KIND.metal);
      lattice(K, x, z, y + 0.25, y + h, w, 0.7, Math.max(4, Math.round(h / 3.2)), 0.05);
    } else K.ink(o.col ?? 0xb4b8ba, KIND.metal).cyl([x, y, z], [x, y + h, z], 0.26, 0.13, 8, false);
    K.at(K.frame(x, y + h, z, o.ry ?? 0), () => {
      const n = o.n ?? 4;
      K.ink(DARK).slab(-1.75, 1.75, -0.06, 0.06, -0.06, 0.06).slab(-1.75, 1.75, 0.74, 0.86, -0.06, 0.06);
      K.slab(-0.06, 0.06, -0.3, 0.86, -0.06, 0.06);
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < n; i++)
          K.at(K.frame(-1.5 + (3 * i) / (n - 1), r * 0.8, 0.1, 0, 0, 0.6), () => {
            K.ink(DARK).slab(-0.26, 0.26, -0.2, 0.2, -0.12, 0.02);
            K.lampInk(GLOW, LAMP.night, 2.2).slab(-0.22, 0.22, -0.16, 0.16, 0.02, 0.05);
          });
    });
    return K;
  }
  /* a shed on box b from y0 to its eaves y1 under a pitched roof o.rh high: walls of sheet iron (`wall`: a colour —
     its ribs stand upright — or an ink of its own: brick, boards). o: { roof: a colour or an ink, ridge, ov, base:
     a plinth's ink, bh: its height } */
  function hall(K, b, y0, y1, wall, o = {}) {
    const [x0, x1, z0, z1] = b,
      alongX = o.ridge ? o.ridge === 'x' : x1 - x0 >= z1 - z0,
      rf = o.roof ?? 0x6f7477;
    if (Array.isArray(wall)) walls(K, b, y0, y1, wall);
    else {
      K.ribs(wall, 0.3, RIB.x, 0.55).slab(x0, x1, y0, y1, z0, z1, { skip: '-y+y-x+x' });
      K.ribs(wall, 0.3, RIB.z, 0.55).slab(x0, x1, y0, y1, z0, z1, { skip: '-y+y-z+z' });
    }
    if (o.base != null)
      ink(K, o.base).slab(x0 - 0.06, x1 + 0.06, y0, y0 + (o.bh ?? 0.8), z0 - 0.06, z1 + 0.06, { skip: '-y' });
    return roof(K, b, y1, P.gable(o.rh ?? 2.5), Array.isArray(rf) ? rf : [rf, 0.4, alongX ? RIB.x : RIB.z, 0.5], {
      gable: true,
      ridge: alongX ? 'x' : 'z',
      wall,
      ov: o.ov ?? 0.4,
      ovg: 0.05,
    });
  }
  /* a storage tank standing on y at (x, z): its shell in rings of plate, a low cone of a roof, a stair winding up
     the side one sees, a rail round the roof */
  function tank(K, x, z, y, r, h, col, o = {}) {
    const n = o.n ?? 20,
      N = 12,
      a0 = o.a0 ?? 0.15,
      pt = (i, rr, dy) => {
        const a = a0 + (2.3 * i) / N;
        return [x + rr * Math.cos(a), y + (h * i) / N + dy, z + rr * Math.sin(a)];
      };
    K.ribs(col, o.plate ?? 2.3, RIB.y, 0.22).cyl([x, y, z], [x, y + h, z], r, r, n, false);
    B.turned(K, x, z, y + h, P.cone(r + 0.06, r * 0.1), n, sh(col, 0.93));
    K.ink(STEEL, KIND.metal);
    for (let i = 0; i < N; i++) bar(K, pt(i, r + 0.45, 0), pt(i + 1, r + 0.45, 0), 0.8, 0.08);
    K.tube(
      Array.from({ length: N + 1 }, (_, i) => pt(i, r + 0.85, 1)),
      0.03,
      4
    );
    K.tube(
      Array.from({ length: n + 1 }, (_, i) => [
        x + (r - 0.1) * Math.cos((i / n) * TAU),
        y + h + 1,
        z + (r - 0.1) * Math.sin((i / n) * TAU),
      ]),
      0.03,
      4
    );
    for (let i = 0; i < n; i += 2) {
      const a = (i / n) * TAU;
      K.cyl(
        [x + (r - 0.1) * Math.cos(a), y + h, z + (r - 0.1) * Math.sin(a)],
        [x + (r - 0.1) * Math.cos(a), y + h + 1, z + (r - 0.1) * Math.sin(a)],
        0.025,
        0.025,
        3,
        false
      );
    }
    return K;
  }
  /* a bent of two splayed legs under (x, y, z), across the way (ux, uz) something runs, w wide at its top */
  function bent(K, x, y, z, ux, uz, w, col = STEEL) {
    K.ink(col, KIND.metal);
    const p = (s, k, yy) => [x - uz * s * (w / 2 + k), yy, z + ux * s * (w / 2 + k)],
      spl = Math.min(2.2, y * 0.14);
    for (const s of [-1, 1]) {
      K.ink(0x8a8a84).box(...p(s, spl, 0.2), 0.9, 0.4, 0.9, { skip: '-y' });
      K.ink(col, KIND.metal);
      bar(K, p(s, spl, 0.3), p(s, 0, y), 0.22, 0.22, { skip: '-x+x' });
    }
    const n = Math.max(1, Math.round(y / 5));
    for (let k = 0; k < n; k++) {
      const ya = Math.max(0.5, (y * k) / n),
        yb = (y * (k + 1)) / n,
        sa = spl * (1 - k / n),
        sb = spl * (1 - (k + 1) / n);
      bar(K, p(-1, sa, ya), p(1, sb, yb), 0.1, 0.1, { skip: '-x+x' });
      bar(K, p(1, sa, ya), p(-1, sb, yb), 0.1, 0.1, { skip: '-x+x' });
    }
  }
  /* a conveyor's gallery from a to b (its floor's middle): a ribbed box w wide and h high, a bent of legs under
     it every o.step metres (0: none) */
  function gallery(K, a, b, w, h, col, o = {}) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz) || 1,
      up = [0, h / 2, 0],
      mid = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
    K.ribs(col, 0.5, Math.abs(dx) >= Math.abs(dz) ? RIB.x : RIB.z, 0.45);
    bar(K, mid(a, up), mid(b, up), w, h);
    const step = o.step ?? 12,
      n = step ? Math.floor(Math.hypot(dx, b[1] - a[1], dz) / step) : 0;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1),
        y = a[1] + (b[1] - a[1]) * t;
      if (y > 1.5) bent(K, a[0] + dx * t, y, a[2] + dz * t, dx / l, dz / l, w, o.legs);
    }
    return K;
  }
  /* a lorry standing on y at (x, z), its cab toward `ry` (0: +x); box: the colour of the container on its
     trailer, or none */
  function lorry(K, x, z, y, ry, col, box) {
    K.at(K.frame(x, y, z, ry), () => {
      K.ink(col).slab(4.5, 6.6, 0.55, 3.1, -1.2, 1.2);
      K.end(1, 6.61, () => K.glass(GLASS.dark, 2).rect(-1.05, 1.95, 1.05, 2.85, 0));
      K.sym(() => K.at([0, 0, 1.21], () => K.glass(GLASS.dark, 2).rect(5.2, 1.95, 6.4, 2.85, 0)));
      K.ink(DARK).slab(-6.2, 4.5, 0.75, 1.02, -1.1, 1.1);
      K.ink(0x151617, KIND.dark);
      for (const wx of [5.5, 3.3, -4.1, -5.4]) K.sym(() => K.cyl([wx, 0.5, 0.7], [wx, 0.5, 1.2], 0.5, 0.5, 8, true));
      if (box != null) K.at([0, 1.02, 0], () => CARGO.container(K, -6.1, 6.09, box));
    });
  }
  /* a mesh fence round a place: posts and three wires */
  function fence(K, pts, y = 0.1, h = 2.2) {
    K.ink(0x6f7477, KIND.metal);
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i],
        [bx, bz] = pts[i + 1],
        n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 5)),
        at = (k, yy) => [ax + ((bx - ax) * k) / n, yy, az + ((bz - az) * k) / n];
      for (let k = 0; k <= n; k++) K.cyl(at(k, y), at(k, y + h), 0.035, 0.035, 4, false);
      for (const t of [0.35, 0.7, 1]) K.cyl(at(0, y + h * t), at(n, y + h * t), 0.014, 0.014, 3, false);
    }
  }
  /* a pile of pipes (or logs: `fn(x0, x1, y, z, r)` writes one) along x on y: `n` in the bottom row */
  function pile(K, x0, x1, z, y, r, n, fn) {
    for (let row = 0; row < n; row++)
      for (let k = 0; k < n - row; k++) fn(x0, x1, y + r + row * r * 1.74, z + (k - (n - row - 1) / 2) * 2 * r, r);
  }

  /* ---------- the marshalling yard ---------- */
  /* The yard's grid: tracks 4.6 m apart from YZ(0) back — 4, 8, 12 or 16 of them, a unit's variant. A unit that
     carries tracks says which of them reach its west and its east edge (`tracks(variant)` → { w, e }: their z);
     units with `join: 'yard'` stand end to end in any order, and where a track has nothing to run on into, whoever
     lays the row sets a buffer stop there (`INFRA.deadEnds`): nothing of that is built into a model */
  const NS = [4, 8, 12, 16],
    YZ = k => -(11.6 + 4.6 * k),
    YB = n => YZ(n - 1) - 2.6, // the back of the ballast
    ZH = n => (YZ(0) + YZ(n - 1)) / 2, // the one track of a hump
    all = n => Array.from({ length: n }, (_, k) => YZ(k)),
    STAGES = { 4: [2, 2], 8: [2, 2, 2], 12: [3, 2, 2], 16: [2, 2, 2, 2] };
  const yard = (name, d) => INFRA.def(name, { group: 'yard', place: 'line', join: 'yard', clean: 1, ...d });
  /* the yard's ground: one field of ballast from the line's own bed back, a shoulder behind it */
  const field = (K, x0, x1, zb) => {
    K.ballast(BALLAST).slab(x0, x1, 0, BT, zb, -(TZ + 1.9), { skip: '-y' });
    K.ballast(SHOULDER).quadO([x0, 0, zb - 1.5], [x1, 0, zb - 1.5], [x1, BT, zb], [x0, BT, zb], [0, 1, -1]);
  };

  /* a fan: the one track at (x0, ZH) into the yard's n toward d (1: +x), stage by stage (into two, or three),
     each through a pair of curves; a stage is the longer the further it throws its tracks apart */
  const groups = (n, s) => STAGES[n].slice(0, s).reduce((a, f) => a * f, 1),
    lvl = (n, s, g) => ZH(n) - (g - (groups(n, s) - 1) / 2) * 4.6 * (n / groups(n, s)),
    stageLen = (n, i) => 34 * Math.max(1, (((STAGES[n][i] - 1) / 2) * 4.6 * (n / groups(n, i + 1))) / 9.2),
    fanLen = (n, upTo = STAGES[n].length) => STAGES[n].slice(0, upTo).reduce((a, _, i) => a + stageLen(n, i), 0);
  function fan(K, n, x0, d) {
    STAGES[n].forEach((f, i) => {
      const xa = x0 + d * fanLen(n, i),
        l = stageLen(n, i);
      for (let g = 0; g < groups(n, i + 1); g++) {
        const za = lvl(n, i, Math.floor(g / f)),
          zb = lvl(n, i + 1, g),
          pts = [];
        for (let k = 0; k <= 6; k++) pts.push([xa + (d * k * (l - 8)) / 6, RT, za + (zb - za) * smoothstep(0, 6, k)]);
        pts.push([xa + d * l, RT, zb]);
        path(K, pts);
      }
    });
  }

  /* where the hump's unit has its crest (XC) and its fan (XF, FL long), how high its track is at x */
  function humpOf(n) {
    const FL = fanLen(n),
      L = 49 + FL / 2,
      XF = L - FL - 2,
      XC = XF - 36;
    return { FL, L, XF, XC, y: x => 3.4 * (x < XC ? smoothstep(-L, XC, x) : 1 - smoothstep(XC, XF, x)) };
  }
  /* **the ways through a yard**, for what rolls on them (js/yard.js): the z of a track of n, `s` m into the fan from
     its one end; of the ladder `in-n` that leads to it, at x from the unit's middle (mirrored: `out-n`), and from
     which x on that track is its own */
  function fanZ(n, k, s) {
    let a = 0;
    if (s <= 0) return ZH(n);
    for (let i = 0; i < STAGES[n].length; i++) {
      const l = stageLen(n, i),
        g = q => Math.floor(k / (n / groups(n, q)));
      if (s < a + l) return lerp(lvl(n, i, g(i)), lvl(n, i + 1, g(i + 1)), smoothstep(0, l - 8, s - a));
      a += l;
    }
    return YZ(k);
  }
  function ladderZ(n, k, x) {
    const { xs, xl, xk, ladZ } = rungs(all(n), 0.25),
      z = YZ(k),
      t = clamp((x - xs) / 9.6, 0, 1),
      u = clamp((x - xk(z)) / 9.6, 0, 1);
    return x < xl ? -TZ - 1.2 * t * t : x < xk(z) ? ladZ(x) : z + 1.2 - 2.4 * (u - (u * u) / 2);
  }
  const ladderX = (n, k) => rungs(all(n), 0.25).xk(YZ(k));

  /* a ladder's measures: how long it is, where it leaves the line (xs), where it runs straight (from xl), where the
     track at z turns off it (xk) */
  function rungs(Y, M) {
    const D = 9.6, // a curve's length
      last = Y[Y.length - 1],
      zs = -TZ - 1.2,
      len = Math.ceil((2 * D + (zs - last - 1.2) / M + 25) / 10) * 10,
      xs = -len / 2 + 3,
      xl = xs + D;
    return {
      D,
      len,
      xs,
      xl,
      ladZ: x => zs - M * Math.max(0, x - xl),
      xk: z => xl + (zs - z - 1.2) / M,
    };
  }
  /* tracks at the z of Y (nearest first) off the line: a ladder that leaves its far track and crosses the ground at
     the slope M, a track turning off it at each. d = 1: they run on toward +x, −1: the same the other way round →
     its length, the origin in its middle */
  function ladder(K, d, Y, M = 0.25) {
    const { D, len, xs, xl, ladZ, xk } = rungs(Y, M),
      last = Y[Y.length - 1],
      back = last - 2.6, // the back of the ballast
      L = len / 2,
      front = -(TZ + 1.9),
      X = pts => pts.map(p => [d * p[0], p[1], p[2]]),
      five = fn => Array.from({ length: 5 }, (_, i) => fn(i / 4));
    // the ground: ballast from the line's bed back to behind the ladder
    for (let x = -L; x < L; x += 10) {
      const zb = x => Math.max(back, Math.min(front - 0.5, ladZ(x) - 3.2)),
        [a, b] = d > 0 ? [x, x + 10] : [-x - 10, -x],
        [za, zc] = d > 0 ? [zb(x), zb(x + 10)] : [zb(x + 10), zb(x)];
      K.ballast(BALLAST).quadO([a, BT, za], [b, BT, zc], [b, BT, front], [a, BT, front], [0, 1, 0]);
      K.ballast(SHOULDER).quadO([a, 0, za - 1.5], [b, 0, zc - 1.5], [b, BT, zc], [a, BT, za], [0, 1, -1]);
    }
    // the ladder: off the line's far track in a curve, then straight across the yard
    path(K, X([...five(t => [xs + D * t, RT, -TZ - (M * D * t * t) / 2]), [xk(last), RT, last + 1.2]]));
    for (const z of Y) {
      // a track turns off the ladder and runs on along the line; a point machine by its blades
      path(K, X([...five(t => [xk(z) + D * t, RT, z + 1.2 - M * D * (t - (t * t) / 2)]), [L, RT, z]]));
      K.ink(DARK).slab(d * xk(z) - 0.45, d * xk(z) + 0.45, BT, BT + 0.3, z + 3.1, z + 3.6, { skip: '-y' });
    }
    K.ink(DARK).slab(d * xs - 0.45, d * xs + 0.45, BT, BT + 0.3, -TZ - 2.2, -TZ - 1.7, { skip: '-y' });
    return len;
  }

  /* how a yard begins and ends: a ladder that leaves the line's far track and crosses the yard, a track turning
     off it at every 4.6 m (`in`; `out`: the same the other way round, back into the line), and the `neck`: all the
     tracks into the one that climbs the hump. A yard is a row of these units: throat, tracks, (neck, hump,
     tracks,) throat — or a depot, a fuelling point, a terminal in a throat's place, or nothing: buffer stops */
  yard('yard-throat', {
    title: 'Marshalling yard: the throat',
    variants: ['in', 'out', 'neck'].flatMap(k => NS.map(n => k + '-' + n)),
    len: 350,
    budget: 14000,
    tracks(v) {
      const [k, n] = v.split('-');
      return k === 'in' ? { w: [], e: all(+n) } : k === 'out' ? { w: all(+n), e: [] } : { w: all(+n), e: [ZH(+n)] };
    },
    build(K, o) {
      const [kind, ns] = o.variant.split('-'),
        n = +ns;
      if (kind === 'neck') {
        const L = fanLen(n) / 2 + 4;
        field(K, -L, L, YB(n));
        for (let k = 0; k < n; k++) siding(K, -L, -L + 4, YZ(k), { bed: false });
        fan(K, n, L - 4, -1);
        siding(K, L - 4, L, ZH(n), { bed: false });
        return { len: 2 * L };
      }
      const len = ladder(K, kind === 'in' ? 1 : -1, all(n)),
        d = kind === 'in' ? 1 : -1;
      mast(K, d * (len / 2 - 70), YB(n) - 1.5, 0, 30, { lattice: true, n: 5 });
      mast(K, d * (-len / 2 + 45), -TZ - 1.2 - 0.25 * 32.4 - 9, 0, 24, { n: 3 });
      return { len };
    },
  });
  /* the tracks of a station run back into the line, as a yard's do: `in-N` at its west end, `out-N` at its east, N
     the pairs of tracks it has beyond the line's two (1: a city's, 3, 5: a great one's). js/line.js sets one where
     there is room for it, by chance at the other end; an end without one: buffer stops */
  INFRA.def('station-throat', {
    group: 'yard',
    title: 'A station’s throat: its tracks run into the line',
    place: 'line',
    join: 'station',
    variants: ['in', 'out'].flatMap(k => [1, 3, 5].map(n => k + '-' + n)),
    len: 350,
    budget: 9000,
    clean: 1,
    tracks(v) {
      const [k, n] = v.split('-');
      return k === 'in' ? { w: [], e: STATION.lines(+n) } : { w: STATION.lines(+n), e: [] };
    },
    build(K, o) {
      const [kind, n] = o.variant.split('-'),
        d = kind === 'in' ? 1 : -1,
        Y = STATION.lines(+n),
        len = ladder(K, d, Y, +n > 3 ? 0.3 : 0.25);
      mast(K, d * (len / 2 - 14), Y[Y.length - 1] - 5, 0, 18, { n: 3 });
      return { len };
    },
  });

  /* ---------- a junction ---------- */
  /* A double line that leaves ours on the far side (js/junction.js): both its tracks in a curve of R metres till it
     has turned A, then straight on to END metres off. x from where it leaves; `near`: is a point z behind the line
     within m metres of its middle */
  const FORK = (() => {
    const R = 430,
      A = (43 * Math.PI) / 180,
      END = 340,
      AHEAD = 20, // m of the unit before the branch begins
      XA = R * Math.sin(A),
      ZA = R * (1 - Math.cos(A)),
      LEN = Math.round(XA + (END - ZA) / Math.tan(A)),
      z = x => (x <= 0 ? 0 : x < XA ? R - Math.sqrt(R * R - x * x) : ZA + (x - XA) * Math.tan(A)),
      turn = x => (x <= 0 ? 0 : x < XA ? Math.asin(x / R) : A);
    return {
      LEN,
      AHEAD,
      z,
      turn,
      near: (x, zz, m) => x > -m && x < LEN + m && Math.abs(zz - z(x)) * Math.cos(turn(x)) < m,
    };
  })();
  INFRA.def('junction-throat', {
    group: 'track',
    title: 'Junction: another double line leaves ours',
    place: 'line',
    variants: ['out', 'in', 'out-wire', 'in-wire'],
    len: FORK.LEN + FORK.AHEAD,
    over: 14,
    budget: 14000,
    clean: 0.8,
    build(K, o) {
      const { LEN, AHEAD, z, turn } = FORK,
        X0 = AHEAD - (LEN + AHEAD) / 2, // where it leaves, in the unit's own frame
        d = o.variant.startsWith('in') ? -1 : 1, // (`in`: the same the other way round)
        // a point of it: x along the line, w off its middle (+: toward ours), y
        at = (x, w, y) => [d * (X0 + x + Math.sin(turn(x)) * w), y, -z(x) + Math.cos(turn(x)) * w],
        N = 48,
        xs = Array.from({ length: N + 1 }, (_, i) => (LEN * i) / N);
      {
        // its bed, a finger lower than ours, which it comes out of; its shoulders
        for (let i = 0; i < N; i++) {
          const [a, b] = [xs[i], xs[i + 1]];
          K.ballast(BALLAST).quadO(
            at(a, -4, BT - 0.02),
            at(b, -4, BT - 0.02),
            at(b, 4, BT - 0.02),
            at(a, 4, BT - 0.02),
            [0, 1, 0]
          );
          for (const s of [-1, 1])
            K.ballast(SHOULDER).quadO(
              at(a, s * 5.6, 0),
              at(b, s * 5.6, 0),
              at(b, s * 4, BT - 0.02),
              at(a, s * 4, BT - 0.02),
              [0, 1, s]
            );
        }
        for (const s of [-1, 1])
          path(
            K,
            xs.map(x => at(x, s * TZ, RT - 0.012))
          );
        // (over the edge of our bed: the ground between the two till they are apart)
        K.ballast(BALLAST);
        for (let x = 0; x < 84; x += 12) {
          const [p, q] = [at(x, 4, BT - 0.024), at(x + 12, 4, BT - 0.024)];
          if (p[2] < -3.4) K.quadO(p, q, [q[0], BT - 0.024, -3.6], [p[0], BT - 0.024, -3.6], [0, 1, 0]);
        }
        // point machines by the blades, a hut for its relays with a lamp over the door, a kilometre post of its own
        K.ink(DARK);
        for (const [x, zz] of [
          [X0 + 3, -TZ - 2.1],
          [X0 + 34, -TZ - 2.6],
        ])
          K.slab(d * x - 0.45, d * x + 0.45, BT, BT + 0.3, zz, zz + 0.5, { skip: '-y' });
        const hx = d * (X0 + 40);
        K.ink(0xb9b4a6).slab(hx - 3, hx + 3, 0, 2.9, -13.4, -10.2, { skip: '-y' });
        K.ink(0x55585a).slab(hx - 3.3, hx + 3.3, 2.9, 3.1, -13.7, -9.9);
        K.at(K.frame(hx, 0, -10.2), () => door(K, 0, 0, 1, 2.1, { col: 0x55595c, leaves: 1, off: 0.02 }));
        // its own wires: a mast every 50 m on its outer side, an arm over both tracks
        if (o.variant.endsWith('-wire')) {
          const M = [];
          for (let x = 70; x < LEN; x += 48) M.push(x);
          for (const x of M) {
            const [a, b, c] = [at(x, -5.2, 0), at(x, -5.2, 8.4), at(x, 3.4, 7.7)];
            K.ink(0x9aa0a4, KIND.metal).cyl(a, b, 0.16, 0.11, 6, true);
            bar(K, [b[0], 7.7, b[2]], c, 0.12, 0.16);
            for (const s of [-1, 1]) bar(K, at(x, s * TZ, 7.65), at(x, s * TZ, RT + 5.75), 0.05);
          }
          for (const s of [-1, 1])
            for (const y of [RT + 5.7, RT + 6.75])
              INFRA.wire(
                K,
                M.map(x => at(x, s * TZ, y))
              );
        }
      }
      return { len: LEN + AHEAD };
    },
  });

  yard('yard-tracks', {
    title: 'Marshalling yard: 50 m of its tracks',
    variants: NS.map(String),
    len: 50,
    budget: 2000,
    tracks: v => ({ w: all(+v), e: all(+v) }),
    build(K, o) {
      const n = +o.variant;
      field(K, -25, 25, YB(n));
      for (let k = 0; k < n; k++) siding(K, -25, 25, YZ(k), { bed: false });
      return { len: 50 };
    },
  });
  yard('yard-hump', {
    title: 'Marshalling yard: the hump and the fan',
    variants: NS.map(String),
    len: 270,
    budget: 24000,
    tracks: v => ({ w: [ZH(+v)], e: all(+v) }),
    build(K, o) {
      const n = +o.variant,
        zh = ZH(n),
        { FL, L, XF, XC, y: hump } = humpOf(n); // (the fan begins at XF, the crest is at XC)
      field(K, -L, L, YB(n));
      // the hump: a bank that carries one track up to its crest and down the steep side
      const rings = [],
        top = [];
      for (let x = -L; x <= XF + 0.01; x += 6) {
        const h = hump(x);
        rings.push({
          pts: [
            [x, 0, zh - 2.4 - 1.5 * h],
            [x, BT + h, zh - 1.9],
            [x, BT + h, zh + 1.9],
            [x, 0, zh + 2.4 + 1.5 * h],
          ],
        });
        top.push([x, RT + h, zh]);
      }
      K.ballast(BALLAST).loft(rings, { caps: 'both', crease: 20 });
      path(K, top);
      fan(K, n, XF, 1);
      for (let k = 0; k < n; k++) siding(K, XF + FL, L, YZ(k), { bed: false });
      // retarders: beams that grip the wheels — the master on the hump's slope, one on each group of the last
      // stage but one
      const retarder = (x0, y0, x1, y1, z) => {
        for (const s of [-1, 1])
          for (const d of [-0.16, 0.16]) {
            K.ink(YELLOW);
            bar(K, [x0, y0 + 0.08, z + (s * G) / 2 + d], [x1, y1 + 0.08, z + (s * G) / 2 + d], 0.1, 0.16);
          }
        K.ink(0x55595c);
        for (let i = 0; i < 4; i++) {
          const t = (i + 0.5) / 4;
          K.slab(
            x0 + (x1 - x0) * t - 0.25,
            x0 + (x1 - x0) * t + 0.25,
            y0 + (y1 - y0) * t - 0.4,
            y0 + (y1 - y0) * t - 0.05,
            z - 1.7,
            z + 1.7
          );
        }
      };
      retarder(XF - 26, RT + hump(XF - 26), XF - 12, RT + hump(XF - 12), zh);
      const S1 = STAGES[n].length - 1,
        xr = XF + fanLen(n, S1);
      for (let g = 0; g < groups(n, S1); g++) retarder(xr - 7.5, RT, xr - 0.5, RT, lvl(n, S1, g));
      // the tower that works them: a stalk of concrete, a cabin of glass all round under a flat roof
      const tb = [XF - 66, XF - 60, zh + 6.1, zh + 12.1],
        cb = [tb[0] - 1.6, tb[1] + 1.6, tb[2] - 1.6, tb[3] + 1.6];
      walls(K, tb, 0, 13, 0xb9b7ae);
      face(K, tb, 'f', () => {
        door(K, 0, 0, 1.2, 2.3, { col: 0x55595c, leaves: 1 });
        for (const y of [4, 7.5]) win(K, 0, y, 1.1, 1.4, { frame: WHITE });
      });
      K.ink(0x8f8d86).slab(cb[0], cb[1], 12.6, 13, cb[2], cb[3]);
      walls(K, cb, 13, 14, 0xb9b7ae, '-y+y');
      for (const f of 'flrb')
        face(K, cb, f, w => K.pane(-w / 2 + 0.3, 14, w / 2 - 0.3, 16.2, { frame: DARK, fw: 0.1, mode: GLASS.room }));
      walls(K, cb, 14, 16.3, 0x3a3c3e, '-y+y');
      K.ink(0x6f7477).slab(cb[0] - 0.7, cb[1] + 0.7, 16.3, 16.6, cb[2] - 0.7, cb[3] + 0.7);
      K.ink(STEEL, KIND.metal).cyl([XF - 63, 16.6, zh + 9.1], [XF - 63, 21, zh + 9.1], 0.05, 0.02, 4, false);
      // the hump's signal at the crest, floodlights over the fan and the bowl
      INFRA.post(K, XF - 42, zh + 4.6, 9.4);
      INFRA.head(K, XF - 42.16, 8.8, zh + 4.6, 0.5, 1.5, [
        { u: 0, v: 0.45, col: INFRA.COL.green, ch: INFRA.CH.green },
        { u: 0, v: 0, col: INFRA.COL.yellow, ch: INFRA.CH.yellow },
        { u: 0, v: -0.45, col: INFRA.COL.red, ch: INFRA.CH.red },
      ]);
      for (const x of [XF - 66, XF - 6, XF + FL / 2, L - 8]) mast(K, x, YB(n) - 1.5, 0, 30, { lattice: true, n: 5 });
      mast(K, XF + 34, -6.9, 0, 24, { ry: Math.PI, n: 3 });
      return { len: 2 * L };
    },
  });

  /* A wagon as it stands in a yard, by the dozen (js/yard.js): its outline, its colour, its load — a tenth of the
     triangles of one of js/stock-*.js, which stand on the nearest track and roll down the hump. y = 0: the rails' top */
  INFRA.def('yard-wagon', {
    group: 'yard',
    title: 'A wagon in the yard',
    place: 'track',
    variants: ['box', 'hopper', 'tank', 'coal', 'ore', 'container', 'flat', 'logs'],
    liveries: {
      brown: { body: 0x6b3a2a },
      grey: { body: 0x7d8286 },
      green: { body: 0x3f5a45 },
      blue: { body: 0x2f4f78 },
      black: { body: 0x2c2e30 },
      ochre: { body: 0xa8803a },
      red: { body: 0x8c2f28 },
    },
    len: 14.6,
    budget: 560,
    clean: 0.35,
    build(K, o) {
      const v = o.variant,
        dark = 0x26282a;
      // the frame, its bogies with their wheels, the buffers
      K.ink(dark).slab(-6.9, 6.9, 0.85, 1.12, -1.3, 1.3);
      for (const s of [-1, 1]) {
        K.slab(s * 4.7 - 1.3, s * 4.7 + 1.3, 0.35, 0.8, -1.05, 1.05);
        for (const w of [-0.92, 0.92])
          K.ink(0x3a3c3e).cyl([s * 4.7 + w, 0.46, -0.8], [s * 4.7 + w, 0.46, 0.8], 0.46, 0.46, 8, true);
        K.ink(dark).slab(s * 7.1 - 0.2, s * 7.1 + 0.2, 0.9, 1.1, -0.2, 0.2);
      }
      const walls = (y0, y1, w = 1.42, x = 6.8) =>
        K.ribs('body', 0.8, RIB.x, 0.9).slab(-x, x, y0, y1, -w, w, { skip: '-y' });
      if (v === 'box') {
        walls(1.12, 3.6);
        K.ink('body*0.8').slab(-1.5, 1.5, 1.3, 3.35, -1.47, 1.47, { skip: '-y' });
        K.ink('body*1.15').loft(
          [-6.85, 6.85].map(x => ({
            pts: [
              [x, 3.6, 1.45],
              [x, 3.95, 0.8],
              [x, 4.05, 0],
              [x, 3.95, -0.8],
              [x, 3.6, -1.45],
            ],
          })),
          { caps: 'both', crease: 30 }
        );
      } else if (v === 'hopper') {
        walls(1.9, 3.7);
        K.ink('body*0.85').loft(
          [
            {
              pts: [
                [-6.8, 1.9, 1.42],
                [-6.8, 1.9, -1.42],
                [6.8, 1.9, -1.42],
                [6.8, 1.9, 1.42],
              ],
            },
            {
              pts: [
                [-4.4, 1.12, 0.9],
                [-4.4, 1.12, -0.9],
                [4.4, 1.12, -0.9],
                [4.4, 1.12, 0.9],
              ],
            },
          ],
          { crease: 20 }
        );
        K.ink('body*1.15').slab(-6.5, 6.5, 3.7, 3.95, -1.1, 1.1, { skip: '-y' });
        K.ink(dark).slab(-6, 6, 3.95, 4.05, -0.35, 0.35, { skip: '-y' });
      } else if (v === 'tank') {
        K.ink('body').cyl([-6.5, 2.55, 0], [6.5, 2.55, 0], 1.42, 1.42, 14, true);
        K.ink(dark).cyl([0, 3.9, 0], [0, 4.3, 0], 0.5, 0.5, 8, true).slab(-1.6, 1.6, 4, 4.06, -0.7, 0.7);
        for (const s of [-1, 1]) K.ink('body*0.7').slab(s * 4.7 - 0.12, s * 4.7 + 0.12, 1.12, 2.6, -1.46, 1.46);
      } else if (v === 'coal' || v === 'ore') {
        walls(1.12, v === 'coal' ? 3 : 2.5);
        const y = v === 'coal' ? 2.95 : 2.45;
        K.ink(v === 'coal' ? 0x1d1e20 : 0x6e4334);
        for (const x of [-4.4, 0, 4.4]) K.at([x, y, 0], () => K.cyl([0, 0, 0], [0, 0.75, 0], 1.9, 0.3, 8, true));
        K.slab(-6.65, 6.65, y, y + 0.12, -1.3, 1.3, { skip: '-y' });
      } else {
        K.ink('body').slab(-6.9, 6.9, 1.12, 1.28, -1.42, 1.42, { skip: '-y' });
        if (v === 'container') {
          const c = [0x2f5f8a, 0xa24a2c, 0x7a8288, 0x3f7050];
          [-3.12, 3.12].forEach((x, i) =>
            K.ribs(c[(i * 3 + 1) % 4], 0.55, RIB.x, 0.9).slab(x - 3.02, x + 3.02, 1.28, 3.87, -1.22, 1.22, {
              skip: '-y',
            })
          );
        } else if (v === 'logs') {
          for (const x of [-3.3, 3.3])
            for (let r = 0; r < 2; r++)
              for (let k = 0; k < 3 - r; k++)
                K.ink(k % 2 ? 0x8a6a48 : 0x77593a).cyl(
                  [x - 3, 1.7 + r * 0.74, (k - (2 - r) / 2) * 0.86],
                  [x + 3, 1.7 + r * 0.74, (k - (2 - r) / 2) * 0.86],
                  0.42,
                  0.42,
                  6,
                  true
                );
          K.ink(dark);
          for (const x of [-5.4, -1.2, 1.2, 5.4])
            for (const z of [-1.4, 1.4]) K.slab(x - 0.07, x + 0.07, 1.28, 3.3, z - 0.06, z + 0.06);
        }
      }
      return { len: 14.6 };
    },
  });

  /* ---------- the locomotive depot ---------- */
  INFRA.def('depot-shed', {
    group: 'depot',
    title: 'Locomotive depot',
    place: 'line',
    join: 'yard',
    tracks: v => (v === 'round' ? { w: [YZ(3)], e: [] } : { w: [0, 1, 3, 4, 5, 6].map(YZ), e: [0, 1].map(YZ) }),
    variants: ['shed', 'plaster', 'timber', 'modern', 'round'],
    len: 125,
    budget: 12000,
    clean: 1,
    build(K, o) {
      const LOOK = {
          // of brick with stone dressings under slate
          shed: {
            wall: BRICK,
            st: 0xc9b790,
            roof: [0x4a4f55, 0.4, RIB.x, 0.5],
            rh: 3.4,
            arch: 'round',
            door: 0x3f5a4a,
            vent: true,
            stack: BRICK,
          },
          // of plaster in ochre with white dressings under iron
          plaster: {
            wall: 0xe8d9a0,
            st: 0xf6f3e8,
            roof: [0x6f7477, 0.5, RIB.x, 0.5],
            rh: 2.8,
            arch: 'round',
            door: 0x6a4a34,
            vent: true,
            stack: BRICK,
          },
          // of boards in oxide red under corrugated iron, square openings
          timber: {
            wall: [0x8a3a2a, 0.2, RIB.y, 0.5],
            st: 0xe6e6e0,
            roof: [0x8f9396, 0.5, RIB.x, 0.6],
            rh: 3,
            door: 0x5a4634,
            vent: true,
          },
          // of sheet steel: a band of windows, doors of glass that roll up, a low roof
          modern: {
            wall: [0xc9cdd0, 0.3, RIB.x, 0.4],
            st: 0x3a6a9a,
            roof: [0x8f9aa0, 0.6, RIB.x, 0.4],
            rh: 1.3,
            door: 0x9aa6ae,
            flat: true,
          },
        },
        lk = LOOK[o.variant];
      if (lk) {
        // four roads into a long shed under two roofs, a ventilator along each ridge; tall windows down its
        // side; its workshop and (an old one's) the chimney of the boiler house at the far end
        // (a yard's tracks come in from the west: two run on past its front and out at the east, four are its
        // roads; a wider yard's others end before it)
        const TR = [3, 4, 5, 6].map(YZ),
          zf = TR[0] + 4.1,
          zr = TR[3] - 4.1,
          zm = (zf + zr) / 2,
          b = [-12, 36, zr, zf],
          st = lk.st,
          ws = [20, 37.3, zr - 11, zr];
        K.ballast(BALLAST).slab(-37.5, 37.5, 0, BT, zr - 13, -(TZ + 1.9), { skip: '-y' });
        for (const k of [0, 1]) siding(K, -37.5, 37.5, YZ(k), { bed: false });
        for (const z of TR) siding(K, -37.5, -11.6, z, { bed: false });
        walls(K, b, 0, 9, lk.wall);
        band(K, b, 0, 0.9, lk.flat ? 0x8f8d86 : st, 0.06);
        band(K, b, 8.7, 0.3, st, 0.1);
        for (const [z0, z1] of [
          [zr, zm],
          [zm, zf],
        ]) {
          const rb = [b[0], b[1], z0, z1];
          roof(K, rb, 9, P.gable(lk.rh), lk.roof, { gable: true, ridge: 'x', wall: lk.wall, ov: 0.3, ovg: 0.05 });
          if (lk.vent)
            hall(
              K,
              [b[0] + 3, b[1] - 3, (z0 + z1) / 2 - 1.1, (z0 + z1) / 2 + 1.1],
              8.6 + lk.rh * 0.86,
              9.9 + lk.rh * 0.86,
              0x55595c,
              {
                rh: 0.7,
                roof: lk.roof[0],
                ov: 0.25,
              }
            );
        }
        face(K, b, 'f', w => {
          if (lk.flat) K.pane(-w / 2 + 1.5, 4.4, w / 2 - 1.5, 7.4, { frame: st, fw: 0.2, mode: GLASS.room });
          B.row(-w / 2 + 1, w / 2 - 1, 8, x => {
            if (!lk.flat)
              win(K, x, 1.6, 2.6, 5.6, { arch: lk.arch, frame: st, fw: 0.2, bars: [3, 5], barCol: 0x3a3c3e });
            K.ink(st).slab(x - 3 + 0.02, x - 3 + 0.6, 0.9, 8.7, 0, 0.14);
          });
          K.ink(st).slab(w / 2 - 0.62, w / 2 - 0.02, 0.9, 8.7, 0, 0.14);
        });
        face(K, b, 'l', w => {
          for (const z of TR) {
            const x = z - (b[2] + b[3]) / 2;
            if (lk.flat) {
              K.ink(st).rect(x - 2.3, 0.5, x + 2.3, 6.4, 0.02);
              K.pane(x - 2.1, 0.6, x + 2.1, 6.2, { mode: GLASS.room, off: 0.03 });
            } else
              door(K, x, 0.5, 4.2, 6, { arch: lk.arch, col: lk.door, frame: st, fw: 0.25, fan: lk.arch ? 2.1 : 1.2 });
          }
          if (lk.arch)
            K.ink(st)
              .circ(-w / 4, 10.3, 0.9, 0.03, 12)
              .circ(w / 4, 10.3, 0.9, 0.03, 12);
        });
        hall(K, ws, 0, 5.5, lk.wall, { roof: lk.roof, rh: lk.flat ? 1 : 2.4, base: lk.flat ? 0x8f8d86 : st, bh: 0.7 });
        face(K, ws, 'r', w =>
          B.row(-w / 2 + 1, w / 2 - 1, 3, x =>
            win(K, x, 1.5, 1.5, 2.6, { arch: lk.arch && 'segment', frame: st, bars: [2, 3] })
          )
        );
        if (lk.stack) {
          B.turned(
            K,
            14,
            zr - 6,
            0,
            [
              [1.7, 0],
              [1.5, 3],
              [0.95, 24],
              [1.1, 24.4],
              [1.1, 25],
            ],
            8,
            lk.stack,
            { caps: 'both' }
          );
          K.ink(0x1c1d1f, KIND.dark).cyl([14, 25, zr - 6], [14, 25.05, zr - 6], 0.8, 0.8, 8, true);
        }
        mast(K, -30, zr - 6, 0, 18, { n: 3 });
        return { len: 75 };
      }
      const st = 0xc9b790;
      // a roundhouse: nine stalls in an arc behind the turntable, a door to each from the table, the roof falling
      // away from a high front wall; smoke jacks over the stalls
      const C = [0, YZ(3)],
        R0 = 13.4,
        R1 = 30,
        R2 = 52,
        N = 9,
        A0 = (200 * Math.PI) / 180,
        DA = ((140 / N) * Math.PI) / 180,
        H1 = 9,
        H2 = 6.5;
      // (of a yard's tracks one runs on to the table, the others end before it)
      ground(K, -62.5, 62.5, -80, -FAR, 0x7d7a72);
      siding(K, -62.5, -R0, C[1]);
      for (let i = 0; i < N; i++) {
        const a = A0 + (i + 0.5) * DA,
          t = Math.tan(DA / 2);
        // (a stall's own frame: x out from the table's middle, z across)
        K.at(K.frame(C[0], 0, C[1], -a), () => {
          path(
            K,
            [
              [R0, RT, 0],
              [R1 + 0.6, RT, 0],
            ],
            { bed: true, ry: -a }
          );
          const w1 = R1 * t,
            w2 = R2 * t;
          // the front wall with its door, the back wall, the roof
          K.ribs(BRICK[0], 0.25, RIB.y, 0.4);
          K.slab(R1, R1 + 0.5, 0, H1, -w1, -2.3, { skip: '-y' }).slab(R1, R1 + 0.5, 0, H1, 2.3, w1, { skip: '-y' });
          K.slab(R1, R1 + 0.5, 6, H1, -2.3, 2.3);
          K.quadO([R2, 0, -w2], [R2, 0, w2], [R2, H2, w2], [R2, H2, -w2], [1, 0, 0]);
          K.ink(st).slab(R1 - 0.08, R1 + 0.58, H1, H1 + 0.3, -w1, w1);
          if (i % 3 === 1)
            K.ink(0x1b1a19, KIND.dark).quadO(
              [R1 + 0.4, 0.2, -2.3],
              [R1 + 0.4, 0.2, 2.3],
              [R1 + 0.4, 6, 2.3],
              [R1 + 0.4, 6, -2.3],
              [-1, 0, 0]
            );
          else {
            K.ink(0x3f5a4a).quadO(
              [R1 + 0.1, 0.2, -2.3],
              [R1 + 0.1, 0.2, 2.3],
              [R1 + 0.1, 6, 2.3],
              [R1 + 0.1, 6, -2.3],
              [-1, 0, 0]
            );
            K.glass(GLASS.room, 3.8).quadO(
              [R1 + 0.08, 3.8, -1.9],
              [R1 + 0.08, 3.8, 1.9],
              [R1 + 0.08, 5.4, 1.9],
              [R1 + 0.08, 5.4, -1.9],
              [-1, 0, 0]
            );
            K.ink(0x2c4034).slab(R1 + 0.02, R1 + 0.1, 0.2, 6, -0.05, 0.05);
          }
          K.ribs(0x4a4f55, 0.5, RIB.y, 0.3).quadO(
            [R1 + 0.5, H1 - 0.3, -w1],
            [R1 + 0.5, H1 - 0.3, w1],
            [R2, H2, w2],
            [R2, H2, -w2],
            [0, 1, 0]
          );
          K.ink(0x3a3c3e).slab(R1 + 5, R1 + 6.2, H1 - 1.2, H1 + 1.6, -0.6, 0.6, { t: [0.15, 0.15] });
          // the arc's two ends are walls
          for (const [e, s] of [
            [0, -1],
            [N - 1, 1],
          ])
            if (i === e)
              K.ribs(BRICK[0], 0.25, RIB.y, 0.4).quadO(
                [R1, 0, s * w1],
                [R2, 0, s * w2],
                [R2, H2, s * w2],
                [R1 + 0.5, H1 - 0.3, s * w1],
                [0, 0, s]
              );
        });
      }
      // the turntable: a pit's rim and floor, the bridge that turns on its middle, a cabin at one end
      B.turned(
        K,
        C[0],
        C[1],
        0,
        [
          [R0 + 0.5, 0],
          [R0 + 0.5, 0.5],
          [R0, 0.5],
          [R0, 0.14],
          [0, 0.14],
        ],
        28,
        0x8f8d86,
        { caps: 'none' }
      );
      K.ink(0x4a4744).cyl([C[0], 0.14, C[1]], [C[0], 0.16, C[1]], R0 - 0.02, R0 - 0.02, 28, true);
      const table = K.bone('table', [C[0], 0, C[1]]);
      K.rig(table, () =>
        K.at(K.frame(C[0], 0, C[1]), () => {
          K.ink(0x5a4a3c).slab(-R0 + 0.15, R0 - 0.15, 0.5, RT - 0.14, -1.7, 1.7);
          K.ink(RAIL, KIND.metal);
          for (const s of [-1, 1])
            K.slab(-R0 + 0.15, R0 - 0.15, RT - 0.14, RT, (s * G) / 2 - 0.0375, (s * G) / 2 + 0.0375, { skip: '-y' });
          K.sym(() => {
            K.ink(0x3a3c3e).prism(
              [
                [0.3, 1.7],
                [0.3, 1.95],
                [RT + 0.9, 1.95],
                [RT + 0.9, 1.7],
              ],
              -R0 + 0.3,
              R0 - 0.3
            );
          });
          K.ink(YELLOW).slab(R0 - 3.4, R0 - 1.2, RT, RT + 2.5, 1.95, 3.6);
          K.at([0, 0, 3.6], () => K.pane(R0 - 3.1, RT + 1.2, R0 - 1.5, RT + 2.2, { frame: DARK, mode: GLASS.room }));
          K.ink(0x6f7477).slab(R0 - 3.6, R0 - 1, RT + 2.5, RT + 2.62, 1.8, 3.8);
        })
      );
      mast(K, -40, -50, 0, 22, { lattice: true, n: 4, ry: 0.5 });
      mast(K, 40, -14, 0, 18, { n: 3, ry: Math.PI });
      return {
        len: 125,
        pose(bones, st) {
          bones[table].ry = st.turn ?? 0.35 + 0.5 * Math.sin((st.t || 0) * 0.12);
        },
      };
    },
  });

  /* the fuelling point: two tanks in a bund, the pump house, columns with their hoses by the track, and the sand
     tower — a bin on a tower of iron, a pipe down to each side */
  INFRA.def('depot-fuel', {
    group: 'depot',
    title: 'Fuelling point and sand tower',
    place: 'line',
    join: 'yard',
    tracks: () => ({ w: [YZ(0), YZ(1)], e: [YZ(0), YZ(1)] }),
    len: 36,
    budget: 3500,
    clean: 0.6,
    build(K) {
      // (on the yard's first two tracks: the columns serve the second, the first runs past)
      for (const k of [0, 1]) siding(K, -18, 18, YZ(k));
      K.at([0, 0, YZ(1) - 4.2], () => fuel(K));
      return { len: 36 };
    },
  });
  function fuel(K) {
    {
      ground(K, -18, 18, -13, 2.4, CONC);
      K.ink(0x8f8d86);
      for (const [x0, x1, z0, z1] of [
        [-17, -1, -12.6, -12.3],
        [-17, -1, -4.9, -4.6],
        [-17.15, -16.85, -12.6, -4.6],
        [-1.15, -0.85, -12.6, -4.6],
      ])
        K.slab(x0, x1, 0.1, 1.0, z0, z1, { skip: '-y' });
      for (const [z, col] of [
        [-10.6, 0xd9d6cc],
        [-6.9, 0xb9bdbd],
      ]) {
        K.at([-9, 2.5, z], () =>
          K.ink(col).lathe(
            [
              [-6.2, 0],
              [-6, 1.1],
              [-5.5, 1.5],
              [5.5, 1.5],
              [6, 1.1],
              [6.2, 0],
            ],
            12
          )
        );
        K.ink(CONC);
        for (const x of [-13, -5]) K.slab(x - 0.3, x + 0.3, 0.1, 1.9, z - 1.3, z + 1.3, { skip: '-y' });
      }
      K.ink(STEEL, KIND.metal).tube(
        [
          [-9, 4, -6.9],
          [-9, 4.5, -6.9],
          [-9, 4.5, -3.6],
          [-9, 0.5, -3.6],
          [-9, 0.5, 0.9],
        ],
        0.07,
        5
      );
      hall(K, [1, 6, -11, -6.5], 0.1, 3, 0xb9b7ae, { rh: 1.1, roof: 0x6a3f2c });
      face(K, [1, 6, -11, -6.5], 'f', () => {
        door(K, -1.2, 0.1, 1, 2.1, { col: 0x55595c, leaves: 1 });
        win(K, 1, 1.1, 1.2, 1.1, { frame: WHITE });
      });
      // the columns: a post, a reel, a hose hanging from its arm
      for (const x of [-13, -9, -5]) {
        K.ink(0xb23b2a).slab(x - 0.3, x + 0.3, 0.1, 1.7, 0.6, 1.2);
        K.ink(STEEL, KIND.metal).cyl([x, 1.7, 0.9], [x, 3.6, 0.9], 0.06, 0.06, 5, false);
        bar(K, [x, 3.5, 0.9], [x, 3.7, 2.2], 0.07, 0.07);
        K.ink(0x1c1d1f, KIND.dark).tube(
          [
            [x, 3.7, 2.2],
            [x + 0.1, 1.5, 2.25],
            [x + 0.3, 1.2, 1.9],
            [x + 0.3, 1.6, 1.3],
          ],
          0.035,
          4
        );
      }
      // the sand tower
      K.ink(0x9aa0a4, KIND.metal);
      lattice(K, 12, -1.2, 0.1, 10.5, 2.6, 2.6, 4, 0.06);
      B.turned(
        K,
        12,
        -1.2,
        8,
        [
          [0.3, 0],
          [1.7, 2],
          [1.7, 6],
          [0.2, 6.9],
        ],
        10,
        0xc9c5ba,
        { caps: 'none' }
      );
      K.ink(STEEL, KIND.metal);
      for (const s of [-1, 1])
        K.tube(
          [
            [12, 8.3, -1.2],
            [12 + s * 0.4, 6.6, 1.4],
            [12 + s * 0.6, 5.9, 2.3],
          ],
          0.06,
          5
        );
      K.at(K.frame(12, 0, 0.12), () => PARTS.ladder(K, -0.2, 0.2, 0.3, 10.4, 30, 0.02, 0.016));
      mast(K, 16, -11, 0, 14, { n: 3 });
    }
  }

  /* a water tower: of brick with a boarded tank house, a tank of staves on timber legs with its spout, a steel
     tank with a round belly on legs of iron, a mushroom of concrete */
  INFRA.def('depot-water', {
    group: 'depot',
    title: 'Water tower',
    place: 'side',
    z: 11,
    variants: ['brick', 'wood', 'steel', 'concrete'],
    len: 12,
    budget: 2600,
    clean: 0.8,
    build(K, o) {
      const v = o.variant;
      if (v === 'brick') {
        B.turned(
          K,
          0,
          0,
          0,
          [
            [3.5, 0],
            [3.5, 0.8],
            [3.3, 0.8],
            [3.3, 11],
          ],
          8,
          BRICK,
          { facet: true, caps: 'none' }
        );
        B.turned(
          K,
          0,
          0,
          11,
          [
            [3.3, 0],
            [4.3, 0.9],
            [4.3, 6],
          ],
          8,
          [0x6a5a48, 0.22, RIB.y, 0.6],
          { facet: true, caps: 'none' }
        );
        B.turned(K, 0, 0, 17, P.cone(4.9, 3.2), 8, [0x4a4f55, 0.4, RIB.y, 0.4], { facet: true });
        K.ink(STEEL, KIND.metal).cyl([0, 20.1, 0], [0, 21.4, 0], 0.05, 0.01, 4, false);
        K.at(K.frame(0, 0, 3.05), () => {
          door(K, 0, 0.14, 1.2, 2.4, { arch: 'segment', col: 0x5a4634, frame: 0xc9b790, leaves: 1, off: 0.2 });
          for (const y of [4.6, 8]) win(K, 0, y, 0.8, 1.5, { arch: 'round', frame: 0xc9b790 });
        });
        K.at(K.frame(0, 0, 3.975), () => win(K, 0, 13.4, 1, 1.2, { frame: WHITE }));
      } else if (v === 'wood') {
        K.ink(0x5a4634);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.39;
          K.ink(0x8a8a84).box(3.3 * Math.cos(a), 0.15, 3.3 * Math.sin(a), 0.7, 0.3, 0.7, { skip: '-y' });
          K.ink(0x5a4634);
          K.cyl(
            [3.3 * Math.cos(a), 0.2, 3.3 * Math.sin(a)],
            [2.7 * Math.cos(a), 7, 2.7 * Math.sin(a)],
            0.17,
            0.15,
            5,
            false
          );
          const a2 = ((i + 1) / 8) * TAU + 0.39;
          K.cyl(
            [3.2 * Math.cos(a), 1, 3.2 * Math.sin(a)],
            [2.8 * Math.cos(a2), 6, 2.8 * Math.sin(a2)],
            0.07,
            0.07,
            4,
            false
          );
        }
        K.slab(-3.3, 3.3, 7, 7.35, -3.3, 3.3);
        K.ribs(0x7a5a40, 0.75, RIB.y, 0.55).cyl([0, 7.35, 0], [0, 12.6, 0], 3.2, 3.05, 14, false);
        B.turned(K, 0, 0, 12.6, P.cone(3.5, 1.9), 14, 0x4a4541);
        K.ink(STEEL, KIND.metal).cyl([0, 14.4, 0], [0, 15.2, 0], 0.05, 0.01, 4, false);
        // the spout, let down toward the track; its counterweight
        K.ink(0x3a3c3e, KIND.metal).cyl([0, 8, 3.1], [0, 5.6, 6.2], 0.22, 0.16, 7, true);
        K.cyl([0, 9.6, 3.1], [0, 6.2, 6], 0.02, 0.02, 3, false);
        K.at(K.frame(0, 0, 3.4), () => PARTS.ladder(K, 0.8, 1.2, 0.2, 12.4, 30, 0.02, 0.016));
      } else if (v === 'steel') {
        K.ink(0x7c8789);
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          K.cyl([sx * 3.6, 0.2, sz * 3.6], [sx * 2.5, 15.5, sz * 2.5], 0.2, 0.16, 6, false);
          K.ink(0x8a8a84).slab(sx * 3.6 - 0.5, sx * 3.6 + 0.5, 0, 0.3, sz * 3.6 - 0.5, sz * 3.6 + 0.5, { skip: '-y' });
          K.ink(0x7c8789);
        }
        const leg = (sx, sz, y) => [sx * (3.6 - (1.1 * y) / 15.5), y, sz * (3.6 - (1.1 * y) / 15.5)];
        for (let k = 0; k < 3; k++)
          for (const [a, b2] of [
            [
              [-1, 1],
              [1, 1],
            ],
            [
              [1, 1],
              [1, -1],
            ],
            [
              [1, -1],
              [-1, -1],
            ],
            [
              [-1, -1],
              [-1, 1],
            ],
          ]) {
            K.cyl(leg(...a, k * 5 + 0.4), leg(...b2, k * 5 + 5), 0.05, 0.05, 3, false);
            K.cyl(leg(...b2, k * 5 + 0.4), leg(...a, k * 5 + 5), 0.05, 0.05, 3, false);
            K.cyl(leg(...a, k * 5 + 5), leg(...b2, k * 5 + 5), 0.06, 0.06, 3, false);
          }
        K.cyl([0, 0, 0], [0, 13.5, 0], 0.5, 0.5, 8, false);
        B.turned(
          K,
          0,
          0,
          13,
          [
            [0.5, 0],
            [2.3, 0.7],
            [3.5, 2],
            [3.9, 3.6],
            [3.9, 8.6],
          ],
          14,
          [0x7c8789, 1.25, RIB.y, 0.2],
          { caps: 'none' }
        );
        B.turned(K, 0, 0, 21.6, P.cone(4.1, 1.5), 14, 0x6a7577);
        K.ink(0x55595c);
        K.tube(
          Array.from({ length: 15 }, (_, i) => [4.6 * Math.cos((i / 14) * TAU), 17.6, 4.6 * Math.sin((i / 14) * TAU)]),
          0.04,
          4
        );
        K.at(K.frame(0, 0, 4.05), () => PARTS.ladder(K, -0.2, 0.2, 16.6, 21.6, 14, 0.02, 0.016));
      } else {
        B.turned(
          K,
          0,
          0,
          0,
          [
            [2.3, 0],
            [1.8, 2],
            [1.7, 14],
            [5.6, 18.5],
            [5.8, 19],
            [5.8, 22.4],
            [5.5, 22.8],
            [0, 23.6],
          ],
          16,
          0xc9c7be,
          { caps: 'none' }
        );
        K.ink(0x8f8d86);
        for (const y of [19.2, 22.2])
          K.tube(
            Array.from({ length: 17 }, (_, i) => [5.84 * Math.cos((i / 16) * TAU), y, 5.84 * Math.sin((i / 16) * TAU)]),
            0.05,
            4
          );
        K.at(K.frame(0, 0, 2.05), () => door(K, 0, 0, 1, 2.1, { col: 0x55595c, leaves: 1, off: 0.2 }));
        K.ink(STEEL, KIND.metal).cyl([0, 23.6, 0], [0, 26, 0], 0.05, 0.02, 4, false);
      }
      return { len: 12 };
    },
  });

  /* the yard's office: a block of two storeys by the style's rule, its door in the middle, a board over it */
  INFRA.def('yard-office', {
    group: 'depot',
    title: 'Railway office',
    place: 'side',
    z: 8,
    variants: STYLES,
    len: 22,
    budget: 3500,
    clean: 0.8,
    build(K, o) {
      const S = STYLE[o.variant],
        b = [-8, 8, -9.5, 0],
        mid = n => Math.floor(n / 2);
      K.ink(0x8a8a84).slab(-8.3, 8.3, 0, 0.2, -9.8, 1.6, { skip: '-y' });
      B.block(K, S, b, 2, { y0: 0.2, door: (i, n) => i === mid(n) });
      face(K, b, 'f', () =>
        B.board(K, 0, (S.rule.ground ?? S.rule.storey) - 0.25, 3.4, 0.5, S.sign[0], S.sign[1], 0.1)
      );
      B.lamp(K, -9.6, 0.8, 0, S.lamp);
      B.bench(K, 4.5, 0.9, 0.2);
      return { len: 22 };
    },
  });

  INFRA.def('yard-mast', {
    group: 'depot',
    title: 'Floodlight mast',
    place: 'side',
    z: 7,
    variants: ['pole', 'lattice'],
    len: 4,
    budget: 900,
    clean: 1,
    build(K, o) {
      K.ink(0x8a8a84).slab(-0.8, 0.8, 0, 0.3, -0.8, 0.8, { skip: '-y' });
      mast(K, 0, 0, 0.3, o.variant === 'lattice' ? 30 : 20, { lattice: o.variant === 'lattice', n: 5 });
      return { len: 4 };
    },
  });

  return {
    ground,
    siding,
    buffer,
    path,
    mast,
    hall,
    tank,
    bent,
    gallery,
    lorry,
    pile,
    fence,
    sh,
    /* js/yard.js: the yard's ways */
    ways: { ZH, humpOf, fanZ, fanLen, ladderZ, ladderX, rungs: n => rungs(all(n), 0.25), fork: FORK },
    YZ,
    FAR,
    PAVE,
    CONC,
    STEEL,
    DARK,
    WHITE,
    YELLOW,
    BRICK,
    GLOW,
  };
})();
