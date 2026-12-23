'use strict';
/* What the wagons carry, and what any theme's wagon may want: containers, logs, tractors, cars, the brake gear under
   a floor. Written into the kit's open writer, in the frame on top (a load stands on y = 0 there). Colours are picked
   by the wagon from the lists here, in turn — never at random twice the same on one wagon. */
const CARGO = {
  HEAP: { coal: 0x151517, ore: 0x6d3f2c, gravel: 0x8e8c85, sand: 0xb89d68, scrap: 0x5d4a40 },
  BOXES: [0x9c3b2e, 0x2c5d8a, 0x2f6b4f, 0xb9b6ad, 0xc8742c, 0x7a2d3a, 0xd8d4c6, 0x1f3f66, 0x3a7f8a],
  TRACTORS: [0xb23b2a, 0x2d5f9e, 0xc9772a, 0x3d7a48, 0xc7a52a],
  /* each piece of a load a bone, put on as the wagon fills (`thr`: the share of the load it comes with); pieces are
     written standing on y. pick(list): colours in turn from a start of the wagon's own */
  loader(K, y) {
    const pieces = [],
      first = Math.floor(K.rnd() * 60);
    let turn = 0;
    return {
      pieces,
      pick: list => list[(first + turn++ * 2) % list.length],
      piece(thr, fn) {
        const b = K.bone('cargo', [0, y, 0]);
        pieces.push({ b, thr });
        K.rig(b, () => K.at([0, y, 0], fn));
      },
      pose: (bones, st) => {
        for (const p of pieces) bones[p.b].sx = bones[p.b].sy = bones[p.b].sz = st.load > p.thr ? 1 : 0;
      },
    };
  },
  /* a shipping container standing on y = 0, from x0 to x1 (o.h: its height — 2.9 a high cube; o.w: its half-width —
     1.3 the wide American ones) */
  container(K, x0, x1, col, o = {}) {
    const h = o.h ?? 2.59,
      w = o.w ?? 1.22;
    K.ribs(col, 0.27, RIB.x, 1).slab(x0 + 0.02, x1 - 0.02, 0.02, h - 0.02, -w + 0.02, w - 0.02);
    // its frame: posts at the corners, rails along the edges
    K.ink(KIT.shade(col, 0.82));
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const z of [-w + 0.07, w - 0.07]) K.box(x, h / 2, z, 0.14, h, 0.14);
    for (const y of [0.07, h - 0.07]) K.sym(() => K.box((x0 + x1) / 2, y, w - 0.06, x1 - x0, 0.14, 0.12));
    for (const y of [0.07, h - 0.07]) for (const x of [x0 + 0.06, x1 - 0.06]) K.box(x, y, 0, 0.12, 0.14, 2 * w);
    // the doors at one end, their four bars
    K.at(K.frame(x1, 0, 0, Math.PI / 2), () => {
      K.ink(KIT.shade(col, 0.92))
        .rect(-w + 0.14, 0.16, -0.01, h - 0.16, 0.012)
        .rect(0.01, 0.16, w - 0.14, h - 0.16, 0.012);
      K.ink(0xb9bdbd, KIND.metal);
      for (const x of [-0.82, -0.3, 0.3, 0.82])
        K.tube(
          [
            [x, 0.14, 0.04],
            [x, h - 0.14, 0.04],
          ],
          0.02,
          4
        );
    });
    // lettering too small to read
    K.sym(s => {
      K.ink(0xe8e6dc).at([0, 0, w], () => {
        K.greek(s > 0 ? x1 - 2.0 : x0 + 0.5, 1.6, 1.5, 0.62, 3, 0.012);
        K.greek(s > 0 ? x0 + 0.5 : x1 - 1.4, 0.4, 0.9, 0.4, 3, 0.012);
      });
    });
  },
  /* a log from x0 to x1: bark, the pale wood at its ends */
  log(K, x0, x1, y, z, r, n = 7) {
    K.ink(0x55402f).cyl([x0, y, z], [x1, y, z], r, r * 0.94, n, false);
    K.ink(0xc7a068);
    for (const [x, d, rr] of [
      [x0, -1, r],
      [x1, 1, r * 0.94],
    ]) {
      const pts = [];
      for (let i = 0; i < n; i++)
        pts.push([x, y + rr * Math.cos((i / n) * 6.2832), z + rr * Math.sin((i / n) * 6.2832)]);
      K.cap(pts, [d, 0, 0]);
    }
  },
  /* a farm tractor, its front toward +x, standing on y = 0 */
  tractor(K, col) {
    const tyre = (x, r, z0, z1, hub) => {
      K.sym(() => {
        K.ink(0x17181a, KIND.dark).cyl([x, r, z0], [x, r, z1], r, r, 12, true);
        K.ink(hub).at([0, 0, z1], () => K.circ(x, r, r * 0.52, 0.006, 10));
      });
    };
    tyre(-0.8, 0.74, 0.56, 0.98, 0xd9c23c);
    tyre(1.22, 0.42, 0.56, 0.8, 0xd9c23c);
    K.ink(0x222324).slab(-0.9, 1.45, 0.42, 0.82, -0.24, 0.24);
    K.ink(col).slab(0.05, 1.72, 0.82, 1.42, -0.3, 0.3, { t: [0.05, 0.03] });
    K.ink(0x161718, KIND.dark).at(K.frame(1.72, 0, 0, Math.PI / 2), () => K.rect(-0.24, 0.86, 0.24, 1.36, 0.008));
    K.sym(() => K.ink(col).slab(-1.5, -0.1, 1.42, 1.5, 0.5, 1.02));
    // the cab: glass between four posts under a pale roof
    K.glass(GLASS.dark, 1.5).slab(-1.18, -0.02, 1.5, 2.36, -0.56, 0.56);
    K.ink(col);
    for (const x of [-1.2, 0]) for (const z of [-0.57, 0.57]) K.box(x, 1.93, z, 0.07, 0.9, 0.07);
    K.ink(0xdedcd2).slab(-1.3, 0.1, 2.36, 2.45, -0.64, 0.64);
    K.ink(0x1b1b1c, KIND.metal).cyl([1.0, 1.4, 0.2], [1.0, 2.2, 0.2], 0.04, 0.04, 5, true);
  },
  CARS: [0xb8b9b4, 0x9c2f28, 0x2d4f7c, 0xd9d6cc, 0x3a6b52, 0xc7a23a, 0x54585c, 0x7a2d3a],
  /* a small saloon car standing on y = 0 about x, its nose toward +x */
  car(K, x, col) {
    K.ink(col).slab(x - 2.0, x + 2.0, 0.28, 0.82, -0.8, 0.8, { t: [0.06, 0.04] });
    K.glass(GLASS.dark, 0.82).slab(x - 1.15, x + 0.85, 0.82, 1.3, -0.72, 0.72, { t: [0.34, 0.08] });
    K.ink(col).slab(x - 0.75, x + 0.45, 1.3, 1.34, -0.64, 0.64);
    K.ink(0x151617, KIND.dark);
    for (const wx of [-1.25, 1.3]) K.sym(() => K.cyl([x + wx, 0.3, 0.6], [x + wx, 0.3, 0.83], 0.3, 0.3, 6, true));
  },
  /* a heap of something loose between (x0, z0) and (x1, z1): its foot at y along the walls, mounds along it as the
     chute left them. o: mounds, h (their height), rough, crease. The caller rigs it to a bone that sinks. */
  heap(K, x0, x1, z0, z1, y, col, o = {}) {
    const nx = o.nx ?? 17,
      nz = 6,
      g = [],
      m = o.mounds ?? 4;
    for (let i = 0; i < nx; i++) {
      g.push([]);
      for (let j = 0; j < nz; j++) {
        const u = i / (nx - 1),
          w = j / (nz - 1),
          edge = Math.min(1, Math.min(u, 1 - u) * 9) * Math.sin(w * Math.PI),
          mound = 0.5 + 0.5 * Math.cos(u * m * 2 * Math.PI + Math.PI);
        g[i].push([
          x0 + u * (x1 - x0),
          y + edge * (0.2 + (o.h ?? 0.36) * mound) + (K.rnd() - 0.5) * (o.rough ?? 0.07) * edge,
          z0 + w * (z1 - z0),
        ]);
      }
    }
    return K.ink(col).surf(g, { out: [0, 1, 0], crease: o.crease ?? 55 });
  },
  /* a coil of steel strip about x, its eye across the wagon, in a cradle on y = 0 */
  coil(K, x, r = 0.78, w = 0.6) {
    const y = r + 0.16;
    K.ink(0x8d9398, KIND.metal).cyl([x, y, -w], [x, y, w], r, r, 18, true);
    K.sym(() =>
      K.at([0, 0, w], () => {
        K.ink(0x70767b, KIND.metal).circ(x, y, r * 0.96, 0.004, 18);
        K.ink(0x0c0c0d, KIND.dark).circ(x, y, r * 0.4, 0.008, 12);
      })
    );
    K.ink(0x1b1b1c, KIND.dark);
    for (const z of [-w / 2, w / 2]) K.cyl([x, y, z - 0.03], [x, y, z + 0.03], r + 0.006, r + 0.006, 18, false);
    K.ink(0x8a6f48);
    for (const sx of [-0.55, 0.55]) K.slab(x + sx - 0.14, x + sx + 0.14, 0, 0.3, -w - 0.15, w + 0.15, { t: [0.08, 0] });
  },
  /* a tank container: a barrel in a 20-foot frame, from x0 to x1 on y = 0 */
  tankContainer(K, x0, x1, col) {
    const h = 2.59,
      w = 1.22,
      xm = (x0 + x1) / 2,
      l = (x1 - x0) / 2 - 0.18;
    K.ink(0xd9dbda).at([xm, 1.32, 0], () =>
      K.lathe(
        [
          [-l, 0],
          [-l + 0.06, 0.7],
          [-l + 0.25, 1.1],
          [l - 0.25, 1.1],
          [l - 0.06, 0.7],
          [l, 0],
        ],
        14,
        { cell: i => (K.ink(i === 2 ? 0xd9dbda : 0xc9cccb), true) }
      )
    );
    K.ink(col);
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      for (const z of [-w + 0.06, w - 0.06]) K.box(x, h / 2, z, 0.12, h, 0.12);
      for (const y of [0.06, h - 0.06]) K.box(x, y, 0, 0.12, 0.12, 2 * w);
      // the braces of an end frame
      K.sym(() =>
        K.tube(
          [
            [x, 0.1, w - 0.1],
            [x, h - 0.1, 0.1],
          ],
          0.035,
          4
        )
      );
    }
    for (const y of [0.06, h - 0.06]) K.sym(() => K.box(xm, y, w - 0.06, x1 - x0, 0.12, 0.12));
    K.ribs(0x55585a, 0.1, RIB.x, 1).slab(xm - 1.4, xm + 1.4, 2.42, 2.47, -0.35, 0.35);
    K.ink(0xc9cccb).cyl([xm, 2.38, 0], [xm, 2.56, 0], 0.26, 0.26, 8, true);
  },
  /* a swap body: a curtain-sided box on its own frame, its legs folded up, from x0 to x1 on y = 0 */
  swapBody(K, x0, x1, col) {
    const h = 2.75,
      w = 1.25;
    K.ink(0x2c2e30).slab(x0, x1, 0, 0.22, -w, w);
    K.ribs(col, 0.62, RIB.x, 0.35).slab(x0 + 0.04, x1 - 0.04, 0.22, h - 0.1, -w + 0.01, w - 0.01);
    K.ink(KIT.shade(col, 0.8)).slab(x0, x1, h - 0.1, h, -w, w);
    for (const x of [x0 + 0.05, x1 - 0.05]) K.sym(() => K.box(x, h / 2 + 0.1, w - 0.04, 0.1, h - 0.2, 0.1));
    K.ink(0x55585a);
    for (const x of [x0 + 1.0, x1 - 1.0]) K.sym(() => K.slab(x - 0.05, x + 0.05, 0.02, 0.2, w - 0.02, w + 0.06));
    K.sym(s => K.ink(0xe8e6dc).at([0, 0, w], () => K.greek(s > 0 ? x1 - 2.4 : x0 + 0.6, 1.5, 1.8, 0.7, 3, 0.012)));
  },
  /* the brake's reservoir and cylinder under a wagon, about x */
  /* goods on pallets as they are seen through a van's open door: flat, on the dark of its wall (in a wall's frame),
     from x0 to x1 on y0, no higher than y1 — the user, 2026-12-23: an open van was a black hole */
  stacks(K, x0, x1, y0, y1, off = 0.011) {
    const COL = [0x6e5638, 0x7d6544, 0x5c4a34, 0x4e5a60, 0x6a6a62],
      n = Math.max(1, Math.round((x1 - x0) / 1.05)),
      w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w + 0.06,
        b = x0 + (i + 1) * w - 0.06;
      let y = y0 + 0.02;
      for (let k = 0; k < 2; k++) {
        const h = (y1 - y0) * (k ? 0.24 + 0.14 * K.rnd() : 0.34 + 0.1 * K.rnd()),
          c = COL[Math.floor(K.rnd() * COL.length)];
        if (k && K.rnd() < 0.25) break;
        K.ink(0x4a3a26).rect(a, y, b, y + 0.05, off);
        for (const u of [0, 0.44, 0.88]) K.rect(a + u * (b - a), y + 0.05, a + (u + 0.12) * (b - a), y + 0.12, off);
        K.ink(c).rect(a + 0.02, y + 0.13, b - 0.02, y + h, off);
        // (cartons: their joints, a strap; the light falls in from above the door)
        K.ink(KIT.shade(c, 0.7));
        K.rect(a + 0.02, y + 0.13 + (h - 0.13) * 0.48, b - 0.02, y + 0.13 + (h - 0.13) * 0.5 + 0.012, off + 0.002);
        K.rect((a + b) / 2 - 0.012, y + 0.13, (a + b) / 2 + 0.012, y + h, off + 0.002);
        y += h + 0.03;
      }
    }
    return K;
  },
  brakes(K, x = 0) {
    K.ink(0x2a2a2a);
    PARTS.tank(K, x - 1.3, x - 0.2, 0.84, 0.55, 0.19);
    K.cyl([x + 0.2, 0.84, -0.5], [x + 0.9, 0.84, -0.5], 0.14, 0.14, 8, true);
  },
};
