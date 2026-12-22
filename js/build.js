'use strict';
/* The building kit and the ten region styles. What is built — a station, a house, a block — is put together from
   these parts through the kit's writer (js/kit.js): walls, openings with their heads and surrounds, roofs of every
   kind from one function, round roofs from another, canopies, arcades, columns, and the small things that stand
   about (lamps, benches, name boards). A **style** (`STYLE`) is a palette and a few rules; the builders of stations
   (js/station.js) and, later, of towns read it — so a style's look is in one place.

   A building's own frame: x along the line, y up from its floor, **its front toward +z** (the track and the
   camera). A box is b = [x0, x1, z0, z1]. An ink is a colour (or a livery slot), or [colour, pitch, RIB axis,
   depth] for a ribbed face: courses of brick, rows of tiles, boards, corrugated iron. */
const BUILD = (() => {
  const TAU = Math.PI * 2,
    ink = (K, s) => (Array.isArray(s) ? K.ribs(...s) : K.ink(s));

  /* ---------- walls ---------- */
  /* a wall's own frame — side 'f' (the front, +z), 'b', 'l' (−x), 'r' (+x) of box b: fn(w) writes with x along the
     wall from −w / 2 to w / 2 (left to right as one looks at it), y up, z out of it */
  function face(K, b, side, fn) {
    const [x0, x1, z0, z1] = b,
      mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2,
      F = {
        f: [mx, z1, 0, x1 - x0],
        b: [mx, z0, Math.PI, x1 - x0],
        r: [x1, mz, Math.PI / 2, z1 - z0],
        l: [x0, mz, -Math.PI / 2, z1 - z0],
      }[side];
    return K.at(K.frame(F[0], 0, F[1], F[2]), () => fn(F[3]));
  }
  const walls = (K, b, y0, y1, col, skip = '-y') => ink(K, col).slab(b[0], b[1], y0, y1, b[2], b[3], { skip });
  /* a course all round the box: a plinth, a string course, a cornice */
  const band = (K, b, y, h, col, out = 0.08) =>
    ink(K, col).slab(b[0] - out, b[1] + out, y, y + h, b[2] - out, b[3] + out);
  /* its four corners dressed: quoins, corner boards */
  function corners(K, b, y0, y1, col, w = 0.4, out = 0.05) {
    ink(K, col);
    for (const x of [b[0], b[1]])
      for (const z of [b[2], b[3]]) {
        const sx = x === b[0] ? 1 : -1,
          sz = z === b[2] ? 1 : -1;
        K.slab(
          Math.min(x - sx * out, x + sx * w),
          Math.max(x - sx * out, x + sx * w),
          y0,
          y1,
          Math.min(z - sz * out, z + sz * w),
          Math.max(z - sz * out, z + sz * w),
          {
            skip: '-y+y',
          }
        );
      }
  }
  /* n places along x0 … x1, each in the middle of its bay */
  const row = (x0, x1, n, fn) => {
    for (let i = 0; i < n; i++) fn(x0 + ((x1 - x0) * (i + 0.5)) / n, i);
  };

  /* ---------- openings (written in a wall's frame) ---------- */
  /* an opening's outline, counter-clockwise: w × h standing on (x, y); its head square, or `arch`: 'round',
     'pointed', 'segment'; `g`: grown by that much all round (a surround) */
  function outline(x, y, w, h, arch, g = 0) {
    const l = x - w / 2 - g,
      r = x + w / 2 + g,
      p = [
        [l, y - g],
        [r, y - g],
      ];
    if (arch === 'round') {
      const s = y + h - w / 2;
      for (let i = 0; i <= 8; i++)
        p.push([x + (w / 2 + g) * Math.cos((i / 8) * Math.PI), s + (w / 2 + g) * Math.sin((i / 8) * Math.PI)]);
    } else if (arch === 'pointed') {
      // (each flank an arc about the other's springing)
      const s = y + h - 0.866 * w,
        R = w + g;
      for (let i = 0; i <= 4; i++)
        p.push([x - w / 2 + R * Math.cos((i / 12) * Math.PI), s + R * Math.sin((i / 12) * Math.PI)]);
      for (let i = 1; i <= 4; i++)
        p.push([x + w / 2 + R * Math.cos(((8 + i) / 12) * Math.PI), s + R * Math.sin(((8 + i) / 12) * Math.PI)]);
    } else if (arch === 'segment') {
      for (let i = 0; i <= 4; i++) p.push([r + ((l - r) * i) / 4, y + h + g - 0.16 * w * (2 * (i / 4) - 1) ** 2]);
    } else p.push([r, y + h + g], [l, y + h + g]);
    return p;
  }
  /* how high an opening's sides stand before its head begins */
  const spring = (w, h, arch) =>
    arch === 'round' ? h - w / 2 : arch === 'pointed' ? h - 0.866 * w : arch === 'segment' ? h - 0.16 * w : h;
  /* a window. o: { arch, frame: its surround's ink, fw: how wide, bars: [across, up] and barCol, sill, lintel,
     pediment (inks), shutters (ink), mode (GLASS; a room's by default), off } */
  function win(K, x, y, w, h, o = {}) {
    const off = o.off ?? 0.02,
      fw = o.fw ?? 0.1,
      hs = spring(w, h, o.arch);
    if (o.frame != null) ink(K, o.frame).poly(outline(x, y, w, h, o.arch, fw), off);
    K.glass(o.mode ?? GLASS.room, y, o.tint).poly(outline(x, y, w, h, o.arch), off + 0.012);
    if (o.bars) {
      ink(K, o.barCol ?? o.frame ?? 0xe6e6e0);
      const [nx, ny] = o.bars;
      for (let i = 1; i < nx; i++)
        K.rect(x - w / 2 + (w * i) / nx - 0.025, y, x - w / 2 + (w * i) / nx + 0.025, y + hs, off + 0.024);
      for (let j = 1; j <= (o.arch ? ny : ny - 1); j++)
        K.rect(x - w / 2, y + (hs * j) / ny - 0.025, x + w / 2, y + (hs * j) / ny + 0.025, off + 0.024);
    }
    if (o.sill != null)
      ink(K, o.sill).slab(x - w / 2 - fw - 0.06, x + w / 2 + fw + 0.06, y - fw - 0.08, y - fw + 0.02, 0, 0.14);
    if (o.lintel != null)
      ink(K, o.lintel).slab(x - w / 2 - fw - 0.04, x + w / 2 + fw + 0.04, y + h + fw - 0.02, y + h + fw + 0.14, 0, 0.1);
    if (o.pediment != null)
      ink(K, o.pediment).poly(
        [
          [x - w / 2 - fw - 0.08, y + h + fw],
          [x + w / 2 + fw + 0.08, y + h + fw],
          [x, y + h + fw + 0.42],
        ],
        off + 0.004
      );
    if (o.shutters != null)
      for (const s of [-1, 1]) {
        const a = x + s * (w / 2 + fw + 0.02),
          b2 = x + s * (w / 2 + fw + 0.02 + w * 0.46);
        K.ribs(o.shutters, 0.1, RIB.y, 0.7).rect(Math.min(a, b2), y, Math.max(a, b2), y + hs, off + 0.01);
      }
    return K;
  }
  /* a door: its leaf (o.col; o.leaves 2: a line down its middle), its surround, a light over it (o.fan: how high) */
  function door(K, x, y, w, h, o = {}) {
    const off = o.off ?? 0.02,
      fan = o.fan || 0,
      hd = h - fan;
    if (o.frame != null) ink(K, o.frame).poly(outline(x, y, w, h, o.arch, o.fw ?? 0.12), off);
    if (fan) {
      ink(K, o.col ?? 0x5a4634).rect(x - w / 2, y, x + w / 2, y + hd, off + 0.012);
      K.glass(o.mode ?? GLASS.room, y + hd).poly(outline(x, y + hd, w, fan, o.arch), off + 0.012);
    } else ink(K, o.col ?? 0x5a4634).poly(outline(x, y, w, h, o.arch), off + 0.012);
    if ((o.leaves ?? 2) === 2)
      K.ink(KIT.shade(typeof o.col === 'number' ? o.col : 0x5a4634, 0.6)).rect(
        x - 0.02,
        y,
        x + 0.02,
        y + Math.min(hd, spring(w, h, o.arch)),
        off + 0.024
      );
    if (o.step != null) ink(K, o.step).slab(x - w / 2 - 0.3, x + w / 2 + 0.3, y - 0.16, y, 0, 0.5, { skip: '-y' });
    return K;
  }
  /* a clock's face, r its radius */
  function clock(K, x, y, r, off = 0.03) {
    K.ink(0x2a2c2e).circ(x, y, r * 1.14, off, 14);
    K.ink(0xf2f0e6).circ(x, y, r, off + 0.012, 14);
    K.ink(0x1c1d1f);
    for (const [a, l] of [
      [0.9, 0.55],
      [-1.9, 0.82],
    ])
      K.at([x, y, off + 0.024, 0, a], () => K.rect(-0.03 * r - 0.012, 0, 0.03 * r + 0.012, r * l, 0));
    return K;
  }
  /* a board with writing too small to read */
  function board(K, x, y, w, h, bg, fg, off = 0.03) {
    ink(K, bg).rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, off);
    return ink(K, fg).greek(x - w * 0.38, y - h * 0.22, w * 0.76, h * 0.44, 1, off + 0.012);
  }

  /* ---------- roofs ---------- */
  /* A roof over box b from the eaves at y. It rises through rings: each drawn in from the eaves by a share of the
     roof's half-depth and up by dy — `prof` [[share 0 … 1, dy], …], the last at share 1: the ridge. So one function
     gives the pitched, the bell-cast, the mansard and the sweeping roof (see `P`).
     o: { ov: the eaves' overhang, gable: its ends are walls (of o.wall) and not slopes, ovg: the overhang at a
     gable, ridge: 'x' | 'z' (along the longer side if not said), crease } */
  function roof(K, b, y, prof, col, o = {}) {
    const ov = o.ov ?? 0.4,
      ovg = o.gable ? (o.ovg ?? 0.25) : ov,
      alongX = o.ridge ? o.ridge === 'x' : b[1] - b[0] >= b[3] - b[2],
      u0 = (alongX ? b[0] : b[2]) - ovg,
      u1 = (alongX ? b[1] : b[3]) + ovg,
      v0 = (alongX ? b[2] : b[0]) - ov,
      v1 = (alongX ? b[3] : b[1]) + ov,
      hv = (v1 - v0) / 2,
      at = (u, v, yy) => (alongX ? [u, yy, v] : [v, yy, u]),
      rings = prof.map(([t, dy]) => {
        const dv = t * hv,
          du = o.gable ? 0 : Math.min(dv, (u1 - u0) / 2);
        return {
          pts: [
            at(u0 + du, v0 + dv, y + dy),
            at(u1 - du, v0 + dv, y + dy),
            at(u1 - du, v1 - dv, y + dy),
            at(u0 + du, v1 - dv, y + dy),
          ],
        };
      });
    ink(K, col);
    K.loft(rings, {
      caps: 'back',
      crease: o.crease ?? 25,
      cell: o.gable ? (i, j) => void ink(K, j % 2 ? (o.wall ?? col) : col) : undefined,
    });
    return y + prof[prof.length - 1][1];
  }
  /* profiles of roofs: a plain pitch `h` high; bell-cast (shallow over the eaves); a mansard; sweeping — steep at
     the ridge, easing out to eaves that turn up */
  const P = {
    gable: h => [
      [0, 0],
      [1, h],
    ],
    bell: (h, k = 0.3) => [
      [0, 0],
      [k, h * 0.16],
      [1, h],
    ],
    mansard: (h1, h2) => [
      [0, 0],
      [0.16, h1],
      [1, h1 + h2],
    ],
    sweep: (h, up = 0.16) => [
      [0, up],
      [0.1, 0],
      [0.3, h * 0.12],
      [0.5, h * 0.3],
      [0.7, h * 0.52],
      [0.86, h * 0.76],
      [1, h],
    ],
    /* round roofs: [radius, dy] */
    dome: (r, h, n = 6) =>
      Array.from({ length: n + 1 }, (_, i) => [
        r * Math.cos((i / n) * (Math.PI / 2)),
        h * Math.sin((i / n) * (Math.PI / 2)),
      ]),
    onion: (r, h) => [
      [0.62 * r, 0],
      [0.95 * r, 0.15 * h],
      [r, 0.3 * h],
      [0.86 * r, 0.46 * h],
      [0.52 * r, 0.64 * h],
      [0.18 * r, 0.82 * h],
      [0, h],
    ],
    cone: (r, h) => [
      [r, 0],
      [0, h],
    ],
  };
  /* a flat roof behind a parapet `h` high */
  function parapet(K, b, y, h, col, cope) {
    const [x0, x1, z0, z1] = b,
      t = 0.25,
      ring = (ya, yb, g, o) => {
        K.slab(x0 - g, x1 + g, ya, yb, z1 - t - g, z1 + g, o);
        K.slab(x0 - g, x1 + g, ya, yb, z0 - g, z0 + t + g, o);
        K.slab(x0 - g, x0 + t + g, ya, yb, z0 + t + g, z1 - t - g, o);
        K.slab(x1 - t - g, x1 + g, ya, yb, z0 + t + g, z1 - t - g, o);
      };
    ink(K, col);
    ring(y, y + h, 0, { skip: '-y' });
    K.ink(0x6f6c66).quadO(
      [x0 + t, y + 0.05, z0 + t],
      [x1 - t, y + 0.05, z0 + t],
      [x1 - t, y + 0.05, z1 - t],
      [x0 + t, y + 0.05, z1 - t],
      [0, 1, 0]
    );
    // (its coping lies on the parapet alone: the roof inside stays open to the sky)
    if (cope != null) {
      ink(K, cope);
      ring(y + h, y + h + 0.1, 0.06);
    }
  }
  /* merlons along the front (and the ends) of a parapet */
  function merlons(K, b, y, col, o = {}) {
    const w = o.w ?? 0.5,
      h = o.h ?? 0.5,
      n = Math.max(2, Math.round((b[1] - b[0]) / (w * 2)));
    ink(K, col);
    for (let i = 0; i < n; i++) {
      const x = b[0] + ((b[1] - b[0] - w) * i) / (n - 1);
      K.slab(x, x + w, y, y + h, b[3] - 0.25, b[3], { t: o.point ? [w * 0.45, 0] : [0, 0], skip: '-y' });
    }
  }
  /* a round roof about the upright through (x, z), from y: `pts` [[radius, dy], …], n sides (o.facet: an edge at
     every side — a tent, a spire, a drum) */
  function turned(K, x, z, y, pts, n, col, o = {}) {
    if (col != null) ink(K, col); // (null: the ink that is set — a lamp's)
    return K.loft(
      pts.map(([r, dy]) => ({
        pts: Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU + (o.turn ?? Math.PI / n);
          return [x + r * Math.cos(a), y + dy, z + r * Math.sin(a)];
        }),
      })),
      { caps: o.caps ?? 'back', crease: o.facet ? 1 : 40 }
    );
  }
  /* a pavilion on a roof: posts round a slab, a dome on it (India's) */
  function kiosk(K, x, z, y, r, col, dome, n = 4) {
    ink(K, col);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.PI / n;
      K.cyl(
        [x + r * 0.8 * Math.cos(a), y, z + r * 0.8 * Math.sin(a)],
        [x + r * 0.8 * Math.cos(a), y + r * 1.2, z + r * 0.8 * Math.sin(a)],
        0.09,
        0.09,
        5,
        false
      );
    }
    K.slab(x - r * 1.05, x + r * 1.05, y + r * 1.2, y + r * 1.34, z - r * 1.05, z + r * 1.05);
    turned(K, x, z, y + r * 1.34, P.dome(r * 0.82, r * 0.8), 10, dome);
    return K.ink(0xd8b23a, KIND.metal).cyl([x, y + r * 2.14, z], [x, y + r * 2.5, z], 0.04, 0.01, 4, false);
  }

  /* ---------- what stands in front of a wall ---------- */
  /* a roof on posts over box b: its floor at y0, its front edge at y, the back higher by o.slope. o: { col, post,
     n: posts along the front, pr: their half-width, brackets, valance: a board hung from the front edge, ov } */
  function canopy(K, b, y0, y, o = {}) {
    const [x0, x1, z0, z1] = b,
      sl = o.slope ?? 0.35,
      th = o.th ?? 0.1,
      ov = o.ov ?? 0.5,
      n = o.n ?? Math.max(2, Math.round((x1 - x0) / 4) + 1),
      pr = o.pr ?? 0.08,
      zp = z1 - 0.2;
    ink(K, o.col ?? 0x6a6e72).prism(
      [
        [y + sl, z0],
        [y + sl + th, z0],
        [y + th, z1 + ov],
        [y, z1 + ov],
      ],
      x0 - ov,
      x1 + ov
    );
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / (n - 1);
      ink(K, o.post ?? 0x3a3c3e).slab(x - pr, x + pr, y0, y + 0.06, zp - pr, zp + pr, { skip: '-y+y' });
      if (o.brackets)
        for (const s of [-1, 1])
          INFRA.bar(K, [x, y - 0.7, zp], [x + s * 0.7, y + 0.02, zp], pr * 1.2, pr * 1.2, { skip: '-x+x' });
    }
    if (o.valance != null) ink(K, o.valance).slab(x0 - ov, x1 + ov, y - 0.32, y + 0.02, z1 + ov - 0.05, z1 + ov);
  }
  /* a wall of n arches from x0 to x1 in the plane z, facing +z, y0 to y1: piers o.pw wide, openings with heads of
     o.arch ('round' | 'pointed' | none) up to o.ya, the wall o.th thick */
  function arcade(K, x0, x1, z, y0, y1, n, col, o = {}) {
    const pw = o.pw ?? 0.5,
      bay = (x1 - x0 - pw) / n,
      ow = bay - pw,
      ya = o.ya ?? y1 - 0.5,
      th = o.th ?? 0.4;
    K.at(K.frame(0, 0, z), () => {
      ink(K, col);
      for (let i = 0; i <= n; i++) K.slab(x0 + i * bay, x0 + i * bay + pw, y0, y1, -th, 0, { skip: '-y' });
      for (let i = 0; i < n; i++) {
        // (the opening's head, from its right springing over to its left)
        const xc = x0 + i * bay + pw + ow / 2,
          top = outline(xc, y0, ow, ya - y0, o.arch ?? 'round').slice(1);
        for (let k = 0; k < top.length - 1; k++) {
          const [ax, ay] = top[k],
            [bx, by] = top[k + 1];
          if (Math.abs(ax - bx) < 1e-6) continue;
          K.quadO([ax, ay, 0], [bx, by, 0], [bx, y1, 0], [ax, y1, 0], [0, 0, 1]);
          K.quadO([ax, ay, -th], [bx, by, -th], [bx, y1, -th], [ax, y1, -th], [0, 0, -1]);
          K.quadO([ax, ay, 0], [bx, by, 0], [bx, by, -th], [ax, ay, -th], [xc - (ax + bx) / 2, -1, 0]);
        }
      }
    });
  }
  /* round columns at xs along the plane z, a base and a cap each */
  function columns(K, xs, z, y0, y1, r, col, o = {}) {
    for (const x of xs) {
      ink(K, col).cyl([x, y0 + 0.18, z], [x, y1 - 0.2, z], r, r * (o.taper ?? 0.86), o.n ?? 8, false);
      ink(K, o.cap ?? col).slab(x - r * 1.5, x + r * 1.5, y0, y0 + 0.18, z - r * 1.5, z + r * 1.5, { skip: '-y' });
      K.slab(x - r * 1.45, x + r * 1.45, y1 - 0.2, y1, z - r * 1.45, z + r * 1.45);
    }
  }
  /* steps down toward +z from the floor at y1 to y0 */
  function steps(K, x0, x1, z, y0, y1, col) {
    const n = Math.max(1, Math.round((y1 - y0) / 0.17));
    ink(K, col);
    for (let i = 0; i < n; i++)
      K.slab(x0, x1, y0, y1 - ((y1 - y0) * i) / n, z + i * 0.3, z + (i + 1) * 0.3, { skip: '-y-z' });
  }
  const chimney = (K, x, z, y0, y1, w, col, cap = 0x4a4541) => {
    ink(K, col).slab(x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, { skip: '-y' });
    return K.ink(cap).slab(x - w / 2 - 0.06, x + w / 2 + 0.06, y1, y1 + 0.12, z - w / 2 - 0.06, z + w / 2 + 0.06);
  };
  /* a tank of water: on a roof, or on its own stand */
  function tank(K, x, z, y, r, h, col) {
    ink(K, col).cyl([x, y, z], [x, y + h, z], r, r, 10, false);
    return turned(K, x, z, y + h, P.cone(r * 1.04, r * 0.4), 10, col);
  }

  /* ---------- what stands about ---------- */
  const GLOW = 0xffe2a8;
  /* a lamp on its post at (x, z) from y. `kind`: 'lantern' (a four-sided lantern on an iron post), 'globe' (a white
     ball), 'hook' (a swan neck and a shade), 'box' (a plain modern one), 'twin' (two globes on a cross arm) */
  function lamp(K, x, z, y, kind = 'lantern', col = 0x2a2c2e) {
    const post = h => K.ink(col).cyl([x, y, z], [x, y + h, z], 0.07, 0.045, 6, false);
    if (kind === 'globe' || kind === 'twin') {
      post(3.4);
      for (const dx of kind === 'twin' ? [-0.45, 0.45] : [0]) {
        if (dx) INFRA.bar(K, [x, y + 3.3, z], [x + dx, y + 3.45, z], 0.04);
        K.lampInk(GLOW, LAMP.night, 1.5);
        turned(
          K,
          x + dx,
          z,
          y + 3.4,
          [
            [0.05, 0],
            [0.2, 0.1],
            [0.24, 0.25],
            [0.2, 0.4],
            [0.05, 0.5],
          ],
          8,
          null,
          { caps: 'both' }
        );
      }
    } else if (kind === 'hook') {
      post(4.2);
      K.ink(col).tube(
        [
          [x, y + 4.2, z],
          [x, y + 4.55, z + 0.25],
          [x, y + 4.5, z + 0.8],
        ],
        0.035,
        5
      );
      turned(K, x, z + 0.8, y + 4.28, P.cone(0.3, 0.22), 8, 0x3f6b52);
      K.lampInk(GLOW, LAMP.night, 1.7).slab(x - 0.1, x + 0.1, y + 4.2, y + 4.3, z + 0.7, z + 0.9);
    } else if (kind === 'box') {
      post(5.2);
      INFRA.bar(K, [x, y + 5.2, z], [x, y + 5.3, z + 1.0], 0.05);
      K.ink(0x8f9396).slab(x - 0.14, x + 0.14, y + 5.26, y + 5.36, z + 0.55, z + 1.1);
      K.lampInk(GLOW, LAMP.night, 1.7).slab(x - 0.11, x + 0.11, y + 5.23, y + 5.27, z + 0.6, z + 1.05);
    } else {
      post(3.2);
      K.ink(col).slab(x - 0.16, x + 0.16, y + 3.2, y + 3.26, z - 0.16, z + 0.16);
      K.lampInk(GLOW, LAMP.night, 1.5).slab(x - 0.12, x + 0.12, y + 3.26, y + 3.6, z - 0.12, z + 0.12, {
        t: [-0.04, -0.04],
        skip: '-y+y',
      });
      turned(K, x, z, y + 3.6, P.cone(0.24, 0.2), 4, col, { facet: true });
    }
  }
  /* a bench facing `ry` (0: toward +z) */
  const bench = (K, x, z, y, col = 0x6a5a48, ry = 0) =>
    K.at(K.frame(x, y, z, ry), () => {
      ink(K, col).slab(-0.9, 0.9, 0.4, 0.46, -0.22, 0.22);
      K.slab(-0.9, 0.9, 0.5, 0.9, -0.26, -0.2);
      K.ink(0x2a2c2e);
      for (const s of [-0.75, 0.75]) K.slab(s - 0.03, s + 0.03, 0, 0.4, -0.2, 0.2, { skip: '-y+y' });
    });
  /* the station's name on a board between two posts, read from both sides */
  function nameSign(K, x, z, y, bg, fg, w = 2.6) {
    K.ink(0x8f9396, KIND.metal);
    for (const s of [-1, 1])
      K.slab(x + s * (w / 2 + 0.06) - 0.04, x + s * (w / 2 + 0.06) + 0.04, y, y + 2.5, z - 0.04, z + 0.04, {
        skip: '-y',
      });
    ink(K, bg).slab(x - w / 2, x + w / 2, y + 1.7, y + 2.4, z - 0.03, z + 0.03);
    for (const f of [0, Math.PI])
      K.at(K.frame(x, y + 2.05, z, f), () => ink(K, fg).greek(-w * 0.38, -0.16, w * 0.76, 0.32, 1, 0.042));
  }
  /* a fence along x at z, `h` high: boards or pickets as ribs on a thin wall */
  const fence = (K, x0, x1, z, y, h, col, pitch = 0.22) =>
    K.ribs(col, pitch, RIB.x, 0.9).slab(x0, x1, y, y + h, z - 0.03, z + 0.03, { skip: '-y' });

  return {
    ink,
    face,
    walls,
    band,
    corners,
    row,
    outline,
    win,
    door,
    clock,
    board,
    roof,
    P,
    parapet,
    merlons,
    turned,
    kiosk,
    canopy,
    arcade,
    columns,
    steps,
    chimney,
    tank,
    lamp,
    bench,
    nameSign,
    fence,
  };
})();

/* The ten region styles (MODELS.md §5). A style: what its buildings are made of and painted, and what its stations
   are like — `plat`: the platform's height over the rail, `pave` / `edge` / `line`: its surface, its coping, the
   line along its edge, `lamp`: the kind of lamp, `sign`: the name board's ground and letters. */
const STYLE = {
  russian: {
    title: 'Russian',
    wall: 0x5f8f72,
    trim: 0xf0eee4,
    roof: 0x6f7477,
    plat: 0.25,
    pave: 0x8f8d86,
    edge: 0xb9b7ae,
    line: 0xe9e6dc,
    lamp: 'globe',
    sign: [0xf0f0ec, 0x1c1d1f],
  },
  northern: {
    title: 'Northern European',
    wall: 0x9a4f3a,
    trim: 0xc9b790,
    roof: 0x3f434a,
    plat: 0.76,
    pave: 0x8a8a86,
    edge: 0xb4b2aa,
    line: 0xe9e6dc,
    lamp: 'lantern',
    sign: [0x1f4f9c, 0xf0f0ec],
  },
  mediterranean: {
    title: 'Mediterranean',
    wall: 0xe2b866,
    trim: 0xf2e8d2,
    roof: 0xb5563a,
    plat: 0.55,
    pave: 0xa9a294,
    edge: 0xcfc8b4,
    line: 0xe6c84a,
    lamp: 'lantern',
    sign: [0x1f4f9c, 0xf0f0ec],
  },
  american: {
    title: 'North American',
    wall: 0xd9c27a,
    trim: 0x6a3f2c,
    roof: 0x4a4541,
    plat: 0.08,
    pave: 0x7d7a72,
    edge: 0x6a5a48,
    line: 0xe6c84a,
    lamp: 'hook',
    sign: [0xf0f0ec, 0x1c1d1f],
  },
  latin: {
    title: 'Latin American',
    wall: 0x3a8fa8,
    trim: 0xf2f0e6,
    roof: 0xb5563a,
    plat: 0.3,
    pave: 0x9a958a,
    edge: 0xc9c4b4,
    line: 0xe6c84a,
    lamp: 'lantern',
    sign: [0xf0f0ec, 0x1f4f9c],
  },
  chinese: {
    title: 'Chinese',
    wall: 0x8a8c88,
    trim: 0xa8322a,
    roof: 0x4f5f5c,
    plat: 0.9,
    pave: 0x9a9a96,
    edge: 0xc4c4be,
    line: 0xe6c84a,
    lamp: 'box',
    sign: [0xf0f0ec, 0x1c1d1f],
  },
  japanese: {
    title: 'Japanese',
    wall: 0xe9e4d6,
    trim: 0x5a4636,
    roof: 0x4d5661,
    plat: 1.1,
    pave: 0x8f8f8b,
    edge: 0xc4c4be,
    line: 0xe6c84a,
    lamp: 'box',
    sign: [0xf0f0ec, 0x1c1d1f],
  },
  indian: {
    title: 'Indian',
    wall: 0xead4a8,
    trim: 0x7a2f2a,
    roof: 0xf2ede0,
    plat: 0.5,
    pave: 0x9a8f80,
    edge: 0xc9bfa8,
    line: 0xe6c84a,
    lamp: 'twin',
    sign: [0xe6b422, 0x1c1d1f],
  },
  arabian: {
    title: 'Arabian',
    wall: 0xdcc7a0,
    trim: 0xf2ede0,
    roof: 0x2f9a98,
    plat: 0.4,
    pave: 0xb4a88e,
    edge: 0xd6ccb4,
    line: 0xe9e6dc,
    lamp: 'lantern',
    sign: [0x1f6f8a, 0xf0f0ec],
  },
  african: {
    title: 'African',
    wall: 0xe6dcc0,
    trim: 0x3f6b52,
    roof: 0x9a4a3a,
    plat: 0.2,
    pave: 0xa3927a,
    edge: 0xb9ab92,
    line: 0xe9e6dc,
    lamp: 'hook',
    sign: [0xf0f0ec, 0x1c1d1f],
  },
};
const STYLES = Object.keys(STYLE);
