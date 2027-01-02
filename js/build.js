'use strict';
/* The building kit and the region styles. What is built — a station, a house, a block — is put together from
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
  /* a clock, r its dial's radius (it shows the time: `KIT.dial`); o: { face, rim: colours, gap: how far the dial
     stands out of its rim — what is seen from far off needs more —, gain } */
  function clock(K, x, y, r, off = 0.03, o = {}) {
    K.ink(o.rim ?? 0x2a2c2e).circ(x, y, r * 1.14, off, 16);
    return K.dial(x, y, r, off + (o.gap ?? 0.015), o);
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
  /* A roof whose eaves rise to its corners (South-East Asia's), over box b from y: `h` high at its ridge — or cut
     short at the share `o.k` of its half-depth, for the next tier to stand on. o: { ov, up: how much higher its
     corners are than the middle of its eaves, edge: the ink of its fascia, horn: a finial's colour at every corner }
     → where it ends: { y, b: the box it leaves open } */
  function tier(K, b, y, h, col, o = {}) {
    const ov = o.ov ?? 1,
      up = o.up ?? 0.4,
      k = o.k ?? 1,
      N = 4,
      [x0, x1, z0, z1] = [b[0] - ov, b[1] + ov, b[2] - ov, b[3] + ov],
      half = Math.min(x1 - x0, z1 - z0) / 2,
      C = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      ring = (t, yy) => {
        const d = t * half,
          pts = [];
        for (let s = 0; s < 4; s++)
          for (let j = 0; j < N; j++) {
            const p = C[s],
              q = C[(s + 1) % 4],
              u = j / N,
              e = Math.abs(2 * u - 1) ** 3;
            pts.push([
              clamp(lerp(p[0], q[0], u), x0 + d, x1 - d),
              yy + up * e * (1 - t) ** 2,
              clamp(lerp(p[1], q[1], u), z0 + d, z1 - d),
            ]);
          }
        return { pts };
      },
      prof = [
        [0, -0.2],
        [0, 0],
        [0.3, 0.17],
        [0.65, 0.5],
        [1, 1],
      ].filter((p, i) => i < 2 || p[0] < k - 0.05),
      hk = k < 1 ? (k < 0.65 ? 0.17 + ((k - 0.3) / 0.35) * 0.33 : 0.5 + ((k - 0.65) / 0.35) * 0.5) : 1;
    prof.push([k, hk]);
    K.loft(
      prof.map(([t, v], i) => ring(t, y + (i ? v * h : v))),
      { caps: 'back', crease: 28, cell: i => void ink(K, i ? col : (o.edge ?? col)) }
    );
    if (o.horn != null) {
      K.ink(o.horn);
      for (const [cx, cz] of C) {
        const sx = Math.sign(cx - (x0 + x1) / 2),
          sz = Math.sign(cz - (z0 + z1) / 2);
        INFRA.bar(
          K,
          [cx - sx * 0.2, y + up - 0.12, cz - sz * 0.2],
          [cx + sx * 0.3, y + up * 1.5 + 0.3, cz + sz * 0.3],
          0.12,
          0.12
        );
      }
    }
    const i = k * half;
    return { y: y + hk * h, b: [x0 + i, x1 - i, z0 + i, z1 - i] };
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
    return K.smoke(x, y1 + 0.12, z, 'hearth', w * 0.6)
      .ink(cap)
      .slab(x - w / 2 - 0.06, x + w / 2 + 0.06, y1, y1 + 0.12, z - w / 2 - 0.06, z + w / 2 + 0.06);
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

  /* a wall of painted tiles (written in a wall's frame), x0 … x1 by y0 … y1: white ones, on each a figure in blue —
     half of the tile, a quarter, a diamond —, laid by its own stream so that no two walls are alike */
  function azulejo(K, x0, x1, y0, y1, off = 0.03, o = {}) {
    const s = o.s ?? 0.9,
      nx = Math.max(1, Math.round((x1 - x0) / s)),
      ny = Math.max(1, Math.round((y1 - y0) / s)),
      w = (x1 - x0) / nx,
      h = (y1 - y0) / ny,
      rnd = seeded(o.seed ?? 5),
      BLUES = o.inks ?? [0x2f5f96, 0x2f5f96, 0x6f9cc4];
    K.ink(o.ground ?? 0xe9eef0).rect(x0, y0, x1, y1, off);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const a = [x0 + i * w, y0 + j * h],
          at = (u, v) => [a[0] + u * w, a[1] + v * h],
          k = Math.floor(rnd() * 5);
        K.ink(BLUES[Math.floor(rnd() * BLUES.length)]);
        if (k < 4) {
          const c = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
          K.poly([c[k], c[(k + 1) % 4], c[(k + 2) % 4]], off + 0.012);
        } else K.poly([at(0.5, 0), at(1, 0.5), at(0.5, 1), at(0, 0.5)], off + 0.012);
      }
    return K;
  }
  /* a row of n thin shells of concrete, vaults side by side from x0 to x1, each running from z0 (the back) forward
     to z1: they spring at y and rise h. o: { col, th, zg: where the glass that closes them stands (none if not
     said), post: how they stand along z1 — 'thin' (a slender column under every valley) | 'vee' (two that lean apart
     from one foot) | none —, y0: the floor the posts stand on } */
  function shells(K, x0, x1, n, z0, z1, y, h, o = {}) {
    const w = (x1 - x0) / n,
      N = 10,
      th = o.th ?? 0.28,
      col = o.col ?? 0xf0eee6,
      pt = (xc, t, g) => [
        xc - (w / 2 - (g ? 0.16 : 0)) * Math.cos(t),
        y + (h - (g ? th : 0)) * Math.pow(Math.sin(t), 0.85),
      ];
    for (let k = 0; k < n; k++) {
      const xc = x0 + (k + 0.5) * w;
      for (let i = 0; i < N; i++) {
        const [ta, tb] = [(i / N) * Math.PI, ((i + 1) / N) * Math.PI],
          [a, b, c, d] = [pt(xc, ta, 0), pt(xc, tb, 0), pt(xc, ta, 1), pt(xc, tb, 1)],
          out = [(a[0] + b[0]) / 2 - xc, w * 0.5, 0];
        ink(K, col).quadO([...a, z0], [...b, z0], [...b, z1], [...a, z1], out);
        K.quadO([...a, z1], [...b, z1], [...d, z1], [...c, z1], [0, 0, 1]);
        ink(K, o.under ?? 0xd9d6cc).quadO([...c, z0], [...d, z0], [...d, z1], [...c, z1], [-out[0], -out[1], 0]);
        if (o.zg != null && i > 0 && i < N - 1) {
          K.glass(GLASS.room, y + 0.3, 0x24363c);
          K.quadO([c[0], y, o.zg], [d[0], y, o.zg], [...d, o.zg], [...c, o.zg], [0, 0, 1]);
        }
      }
    }
    // (the beam in every valley, what it stands on)
    for (let k = 0; k <= n; k++) {
      const x = clamp(x0 + k * w, x0 + 0.14, x1 - 0.14),
        y0 = o.y0 ?? 0;
      ink(K, col).slab(x - 0.16, x + 0.16, y - 0.3, y + 0.1, z0, z1, { skip: '-z' });
      if (o.post === 'thin') K.cyl([x, y0, z1 - 0.5], [x, y - 0.3, z1 - 0.5], 0.11, 0.19, 8, false);
      if (o.post === 'vee' && k < n)
        for (const s of [-1, 1])
          INFRA.bar(
            K,
            [x + w / 2 + s * 0.25, y0, z1 - 0.9],
            [x + w / 2 + s * (w / 2 - 0.25), y - 0.2, z1 - 0.9],
            0.55,
            0.42
          );
    }
    return y + h;
  }

  /* ---------- a block of storeys, by the style's rule ---------- */
  /* A block of `n` storeys on box b, by S.rule (see `STYLE`): its walls (the ground floor in its own dress if the
     rule has one), a plinth, a course at every floor, a cornice, dressed corners, windows bay by bay on the faces
     o.faces ('flr' if not said: the back is never seen), and its roof. o: { y0, faces, door(i, n) → true where the
     ground floor's bay i of the front is a door, roof: false | a rule's roof to use instead, wall, attic: a low
     storey more under the eaves }. Returns the eaves' height. */
  function block(K, S, b, n, o = {}) {
    const R = S.rule,
      y0 = o.y0 ?? 0,
      h0 = R.ground ?? R.storey,
      yt = y0 + h0 + (n - 1) * R.storey + (o.attic || 0),
      wall = o.wall ?? R.wall,
      levels = [];
    for (let l = 0; l < n; l++) levels.push(l ? y0 + h0 + (l - 1) * R.storey : y0);
    walls(K, b, y0, yt, wall);
    if (R.base) walls(K, [b[0] - 0.02, b[1] + 0.02, b[2] - 0.02, b[3] + 0.02], y0, y0 + h0, R.base);
    band(K, b, y0, R.plinth ?? 0.6, R.plinthCol ?? R.trim, 0.06);
    if (R.course !== false) for (let l = 1; l < n; l++) band(K, b, levels[l] - 0.1, 0.18, R.trim, 0.05);
    band(K, b, yt - 0.24, 0.26, R.trim, R.cornice ?? 0.12);
    if (R.quoin) corners(K, b, y0 + (R.plinth ?? 0.6), yt - 0.24, R.trim, R.quoin, 0.05);
    for (const f of o.faces ?? 'flr')
      face(K, b, f, wd => {
        const m = R.margin ?? 0.5,
          nb = Math.max(1, Math.round((wd - 2 * m) / R.bay));
        row(-wd / 2 + m, wd / 2 - m, nb, (x, i) => {
          for (let l = 0; l < n; l++) {
            const w = l ? R.win : (R.winG ?? R.win);
            // (the ground floor's own wall is two centimetres out: what is on it lies before that, not in it)
            const out = !l && R.base ? { off: (w.o?.off ?? 0.02) + 0.02 } : null;
            if (!l && f === 'f' && o.door && o.door(i, nb))
              door(K, x, y0, R.door?.w ?? 1.6, R.door?.h ?? 2.8, { frame: R.trim, ...(R.door?.o || {}), ...out });
            else win(K, x, levels[l] + w.y, w.w, w.h, out ? { ...w.o, ...out } : w.o);
          }
        });
      });
    const rf = o.roof === undefined ? R.roof : o.roof;
    if (rf) {
      if (rf.flat) {
        parapet(K, b, yt, rf.h ?? 0.6, wall, R.trim);
        if (rf.merlons) merlons(K, b, yt + (rf.h ?? 0.6) + 0.1, R.trim, { point: true });
      } else
        roof(K, b, yt, rf.prof, rf.ink, {
          ov: rf.ov ?? 0.5,
          gable: rf.gable,
          wall,
          ovg: 0.03,
          crease: rf.crease,
          ridge: o.ridge,
        });
    }
    return yt;
  }
  /* a square tower on box b from y0 to y1 by the style's rule, a clock on its front at o.clock, and its head:
     'spire' (a tall tent), 'pyramid', 'dome', 'onion', 'flat' (merlons), 'slab', 'none'; o.head: { kind, h, ink } */
  function tower(K, S, b, y0, y1, o = {}) {
    const R = S.rule,
      hd = o.head || {},
      cx = (b[0] + b[1]) / 2,
      cz = (b[2] + b[3]) / 2,
      r = (b[1] - b[0]) / 2;
    walls(K, b, y0, y1, o.wall ?? R.wall);
    band(K, b, y1 - 0.2, 0.26, R.trim, 0.14);
    if (o.belfry) {
      // openings round its top
      for (const f of 'flrb')
        face(K, b, f, () =>
          K.ink(0x2a2622, KIND.dark).poly(outline(0, y1 - o.belfry - 0.5, r * 0.9, o.belfry, o.arch ?? 'round'), 0.012)
        );
      band(K, b, y1 - o.belfry - 0.9, 0.2, R.trim, 0.1);
    }
    // (the clock keeps clear of the openings over it, whatever height was asked)
    if (o.clock) {
      const rc = r * 0.56,
        top = o.belfry ? y1 - o.belfry - 0.9 - 0.25 : y1 - 0.45;
      face(K, b, 'f', () => clock(K, 0, Math.min(o.clock, top - rc * 1.14), rc));
    }
    const k = hd.kind ?? 'pyramid',
      h = hd.h ?? r * 2,
      col = hd.ink ?? R.roof?.ink ?? 0x5a5d60;
    // ('none': another stage stands on it; 'slab': a plain cap)
    if (k === 'none') return y1;
    if (k === 'slab') {
      K.ink(hd.ink ?? 0x8f9396).slab(b[0] - 0.3, b[1] + 0.3, y1, y1 + 0.25, b[2] - 0.3, b[3] + 0.3);
      return y1 + 0.25;
    }
    if (k === 'flat') {
      parapet(K, b, y1, 0.5, o.wall ?? R.wall, R.trim);
      merlons(K, b, y1 + 0.6, R.trim, { point: true });
    } else if (k === 'dome' || k === 'onion')
      turned(K, cx, cz, y1 + 0.06, k === 'dome' ? P.dome(r * 0.95, h) : P.onion(r * 1.05, h), 12, col);
    else
      turned(
        K,
        cx,
        cz,
        y1 + 0.06,
        k === 'spire'
          ? [
              [r * 1.12, 0],
              [r * 0.5, h * 0.22],
              [0, h],
            ]
          : P.cone(r * 1.3, h),
        4,
        col,
        { facet: true }
      );
    if (hd.finial !== false)
      K.ink(0xd8b23a, KIND.metal).cyl(
        [cx, y1 + h - 0.05, cz],
        [cx, y1 + h + (hd.finial ?? 0.9), cz],
        0.06,
        0.01,
        4,
        false
      );
    return y1 + h;
  }

  /* ---------- tiles, portals, ribbed domes (Central Asia) ---------- */
  /* the glazes: cobalt, turquoise, the pale ground between them, gold, burnt clay */
  const TILE = { deep: 0x1f4a86, turq: 0x27a0ae, pale: 0xecebdc, gold: 0xd8a83a, clay: 0xb4603c };
  /* a strip of glazed tiles in a wall's frame, rhombs in turn on a ground `bg`; it runs along its longer side */
  function frieze(K, x0, x1, y0, y1, bg = TILE.deep, cols = [TILE.pale, TILE.turq], off = 0.02) {
    ink(K, bg).rect(x0, y0, x1, y1, off);
    const w = x1 - x0,
      h = y1 - y0,
      up = h > w,
      n = Math.max(1, Math.round(Math.max(w, h) / Math.min(w, h) / 1.25)),
      [a, b] = [(up ? w : w / n) * 0.4, (up ? h / n : h) * 0.4];
    row(up ? y0 : x0, up ? y1 : x1, n, (p, i) => {
      const [x, y] = up ? [(x0 + x1) / 2, p] : [p, (y0 + y1) / 2];
      ink(K, cols[i % cols.length]).poly(rhomb(x, y, a, b), off + 0.014);
    });
  }
  const rhomb = (x, y, a, b) => [
    [x - a, y],
    [x, y - b],
    [x + a, y],
    [x, y + b],
  ];
  /* the ram's horns of the steppe's felts, in a wall's frame: two scrolls that part from one stem, a rhomb over them;
     `s` m high, its foot at (x, y) */
  const HORN = [
    [0.07, 0],
    [0.07, 0.5],
    [0.2, 0.78],
    [0.42, 0.86],
    [0.62, 0.72],
    [0.64, 0.48],
    [0.48, 0.34],
    [0.32, 0.42],
    [0.36, 0.58],
  ];
  function horns(K, x, y, s, col, off = 0.03) {
    ink(K, col);
    const t = 0.065 * s;
    for (const e of [-1, 1])
      for (let i = 0; i < HORN.length - 1; i++) {
        const [a, b] = [HORN[i], HORN[i + 1]].map(p => [x + e * p[0] * s, y + p[1] * s]),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t],
          // (each piece a little longer than its share: no gap at a bend)
          p = (q, k, m) => [q[0] + ux * k - uy * m, q[1] + uy * k + ux * m, off];
        K.quadO(p(a, -0.6, 1), p(a, -0.6, -1), p(b, 0.6, -1), p(b, 0.6, 1), [0, 0, 1]);
      }
    K.poly(rhomb(x, y + 0.87 * s, 0.13 * s, 0.15 * s), off);
  }
  /* a dome of tiles, its skin in `n` ribs, on a drum `hd` high about (x, z) from y: the drum of o.wall with a strip of
     tiles round it and blind windows (o.wins), the dome a little wider than the drum, a golden point → its top */
  function ribbed(K, x, z, y, r, hd, col = TILE.turq, o = {}) {
    const n = o.n ?? 14,
      m = o.m ?? 12,
      h = r * (o.tall ?? 1.3),
      ring = (pts, c) => turned(K, x, z, y, pts, m, c, { facet: true, caps: 'none' });
    if (hd > 0) {
      ring(
        [
          [r, 0],
          [r, hd],
        ],
        o.wall ?? 0xdcc596
      );
      ring(
        [
          [r * 1.02, hd * 0.66],
          [r * 1.02, hd * 0.92],
        ],
        TILE.deep
      );
      ring(
        [
          [r, hd * 0.92],
          [r * 1.1, hd],
          [r * 0.9, hd * 1.001],
        ],
        TILE.pale
      );
      const ap = r * 1.02 * Math.cos(Math.PI / m),
        w = r * Math.tan(Math.PI / m);
      for (let i = 0; i < m; i++) {
        const a = (i / m) * TAU;
        if (Math.cos(a) < -0.2) continue; // (its back is never seen)
        K.at(K.frame(x + ap * Math.sin(a), y, z + ap * Math.cos(a), a), () => {
          K.ink(i % 2 ? TILE.turq : TILE.pale).poly(rhomb(0, hd * 0.79, w * 0.6, hd * 0.1), 0.02);
          if (o.wins && i % 2 === 0)
            K.ink(0x3a3a3c, KIND.dark).poly(outline(0, hd * 0.12, w * 0.8, hd * 0.48, 'pointed'), 0.02);
        });
      }
    }
    // (every other point of a ring drawn in: the ribs)
    ink(K, col);
    K.loft(
      [
        [0.97, 0],
        [1.05, 0.14],
        [1.05, 0.34],
        [0.93, 0.58],
        [0.68, 0.8],
        [0.34, 0.94],
        [0.05, 1],
      ].map(([k, dy]) => ({
        pts: Array.from({ length: 2 * n }, (_, i) => {
          const a = (i / (2 * n)) * TAU,
            q = r * k * (i % 2 ? 0.93 : 1);
          return [x + q * Math.cos(a), y + hd + dy * h, z + q * Math.sin(a)];
        }),
      })),
      { crease: 20 }
    );
    const top = y + hd + h;
    K.ink(TILE.gold, KIND.metal).cyl([x, top - 0.1, z], [x, top + r * 0.32, z], 0.05 + r * 0.02, 0.01, 5, false);
    return top;
  }
  /* a slim round turret `h` high with bands of glaze, a small ribbed dome on it */
  function turret(K, x, z, y, h, r, wall, col = TILE.turq) {
    const ring = (a, b, g, c, g2 = g) =>
      turned(
        K,
        x,
        z,
        y,
        [
          [r * g, a],
          [r * g2, b],
        ],
        8,
        c,
        { caps: 'none' }
      );
    ring(0, h, 1, wall);
    for (const k of [0.3, 0.6]) ring(h * k, h * k + r * 0.8, 1.05, TILE.deep);
    ring(h - r * 1.2, h - r * 0.3, 1.05, col);
    ring(h - r * 0.3, h, 1, TILE.pale, 1.35);
    ring(h, h + 0.01, 1.35, TILE.pale, 0.8);
    return ribbed(K, x, z, y + h, r * 0.95, 0, col, { n: 6 });
  }
  /* A portal (an iwan): a wall w × h with a pointed niche ow wide and oh high, its front in the plane z, `d` deep;
     behind it stands the building. o: { x, y0, wall, sign: [ground, letters] a name over the arch, door: [w, h],
     lit: false — no windows over the door, open: no back (one walks through) }. Strips of tiles up both sides and
     across, glaze round the arch */
  function portal(K, z, o) {
    const { w, h, ow, oh, d } = o,
      y0 = o.y0 ?? 0,
      wall = o.wall ?? 0xdcc596,
      sw = w * 0.075,
      g = Math.max(0.14, ow * 0.045),
      yb = o.sign ? w * 0.075 : 0,
      yT = y0 + h - 0.26 - sw - (yb ? yb + 0.2 : 0),
      e = w / 2 - 0.12;
    K.at(K.frame(o.x ?? 0, 0, 0), () => {
      arcade(K, -w / 2, w / 2, z, y0, y0 + h, 1, wall, { arch: 'pointed', pw: (w - ow) / 2, ya: y0 + oh, th: d });
      K.ink(TILE.pale).slab(-w / 2 - 0.14, w / 2 + 0.14, y0 + h, y0 + h + 0.26, z - d - 0.05, z + 0.14);
      if (!o.open)
        K.at(K.frame(0, 0, z - d), () => {
          K.ink(KIT.shade(wall, 0.74)).poly(outline(0, y0, ow + 0.02, oh, 'pointed'), 0.015);
          const [dw, dh] = o.door ?? [ow * 0.42, oh * 0.38];
          door(K, 0, y0, dw, dh, { arch: 'pointed', col: 0x6a4028, frame: TILE.turq, fw: Math.min(g, 0.2), off: 0.03 });
          if (o.lit !== false)
            for (const s of ow > 5 ? [-1, 0, 1] : [0])
              win(K, s * ow * 0.25, y0 + dh + oh * 0.07, ow * 0.17, oh * 0.22, {
                arch: 'pointed',
                frame: TILE.pale,
                bars: [2, 3],
                barCol: TILE.turq,
                off: 0.03,
              });
        });
      K.at(K.frame(0, 0, z), () => {
        const edge = k => {
            const p = outline(0, y0, ow, oh, 'pointed', k).slice(1);
            p[0][1] = y0;
            return [...p, [-ow / 2 - k, y0]];
          },
          a = edge(0),
          b = edge(g),
          at = (p, off) => [p[0], p[1], off];
        for (let i = 0; i < a.length - 1; i++) {
          // the glaze between the arch and the strip over it, the arch's own edge
          if (Math.abs(b[i][0] - b[i + 1][0]) > 1e-6)
            K.ink(TILE.turq).quadO(
              at(b[i], 0.014),
              at(b[i + 1], 0.014),
              [b[i + 1][0], yT, 0.014],
              [b[i][0], yT, 0.014],
              [0, 0, 1]
            );
          K.ink(TILE.pale).quadO(at(a[i], 0.02), at(a[i + 1], 0.02), at(b[i + 1], 0.02), at(b[i], 0.02), [0, 0, 1]);
        }
        // blind niches one over another up each pier
        const xi = ow / 2 + g,
          pw = e - sw - xi,
          n = Math.max(1, Math.round(h / (pw * 2.6))),
          hn = (h - sw - 1.2) / n;
        for (const s of [-1, 1]) {
          frieze(K, s > 0 ? e - sw : -e, s > 0 ? e : sw - e, y0 + 0.6, y0 + h - 0.12 - sw);
          for (let i = 0; i < n && pw > 0.5; i++)
            K.ink(i % 2 ? TILE.deep : TILE.turq).poly(
              outline(s * (xi + pw / 2), y0 + 0.8 + i * hn, pw * 0.56, hn * 0.8, 'pointed'),
              0.016
            );
        }
        frieze(K, -e, e, y0 + h - 0.12 - sw, y0 + h - 0.12);
        if (o.sign) board(K, 0, yT + 0.1 + yb / 2, w - 2 * sw - 0.9, yb, o.sign[0], o.sign[1], 0.02);
      });
    });
  }

  return {
    block,
    tower,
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
    tier,
    TILE,
    rhomb,
    frieze,
    horns,
    ribbed,
    turret,
    portal,
    azulejo,
    shells,
  };
})();

/* The region styles (MODELS.md §5). A style: what its buildings are made of and painted, and what its stations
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
  turan: {
    title: 'Central Asian',
    wall: 0xe6d2a6,
    trim: 0xf4eee0,
    roof: 0x27a0ae,
    plat: 0.25,
    pave: 0x98928a,
    edge: 0xbdb8aa,
    line: 0xe9e6dc,
    lamp: 'twin',
    sign: [0xf0f0ec, 0x1f4a86],
  },
  tropical: {
    title: 'South-East Asian',
    wall: 0xf2ead6,
    trim: 0xc98f3a,
    roof: 0xa34a2e,
    plat: 0.45,
    pave: 0xa89e8e,
    edge: 0xc9c2b0,
    line: 0xe6c84a,
    lamp: 'globe',
    sign: [0xf0f0ec, 0x1f3f7a],
  },
  // (Brazil and the tropical coast north of it)
  brazilian: {
    title: 'Brazilian',
    wall: 0xe08e6a,
    trim: 0xf4f0e4,
    roof: 0xb5563a,
    plat: 0.6,
    pave: 0xada89c,
    edge: 0xd0ccc0,
    line: 0xe6c84a,
    lamp: 'globe',
    sign: [0x22604a, 0xf0f0ec],
  },
  british: {
    title: 'British',
    wall: 0x9c5340,
    trim: 0xe6dfcc,
    roof: 0x4b5260,
    plat: 0.92,
    pave: 0x8d8b86,
    edge: 0xd9d6ca,
    line: 0xe6c84a,
    lamp: 'lantern',
    sign: [0x1f4a38, 0xf0eee4],
  },
};
const STYLES = Object.keys(STYLE);

/* A style's **rule**: how a block of it is built storey by storey (`BUILD.block`) — storey heights, the width of a
   bay, the wall (and the ground floor's own dress), the trim, the windows of the ground floor and of the others,
   the roof. Stations of a city and more are put together from such blocks; so will the towns be. Also: `canopy`,
   the kind of roof over an island platform ('iron' | 'butterfly' | 'shed' | 'tiled'), `cross`, how one gets from the
   station's side to the island ('lattice' | 'concrete' | 'covered': a footbridge of that kind; 'subway'), and
   `shed`, what roofs the platforms of a great station ('arch': a vault of iron and glass; 'slab': one flat roof on
   tall columns; 'canopies': a canopy over every island). */
(() => {
  const W = 0xf0eee4,
    D = 0x2a2c2e,
    G = 0x3f6b52,
    pitch = (h, ink, ov = 0.5, o = {}) => ({ prof: BUILD.P.gable(h), ink, ov, ...o }),
    SHED = {
      russian: 'arch',
      northern: 'arch',
      mediterranean: 'canopies',
      american: 'canopies',
      latin: 'arch',
      chinese: 'slab',
      japanese: 'slab',
      indian: 'arch',
      arabian: 'slab',
      african: 'canopies',
      turan: 'canopies',
      tropical: 'canopies',
      brazilian: 'slab',
      british: 'arch',
    },
    set = (k, canopy, cross, rule) => Object.assign(STYLE[k], { canopy, cross, rule, shed: SHED[k] });
  let t;
  t = 0xf6f3e8;
  set('russian', 'iron', 'lattice', {
    storey: 4.0,
    ground: 4.8,
    bay: 3.0,
    wall: 0xe8d9a0,
    base: [0xd9c98e, 0.5, RIB.y, 0.5],
    trim: t,
    quoin: 0.5,
    win: { w: 1.3, h: 2.3, y: 0.9, o: { frame: t, fw: 0.14, bars: [2, 3], sill: t, lintel: t } },
    winG: { w: 1.6, h: 3.2, y: 0.9, o: { arch: 'round', frame: t, fw: 0.16, bars: [2, 3] } },
    door: { w: 1.9, h: 3.4, o: { arch: 'round', col: 0x6a4a34, fan: 1.0 } },
    roof: pitch(2.4, [0x6f7477, 0.5, RIB.x, 0.5]),
  });
  t = 0xc9b790;
  set('northern', 'iron', 'subway', {
    storey: 3.8,
    ground: 4.4,
    bay: 2.8,
    wall: [0x9a4f3a, 0.3, RIB.y, 0.35],
    base: [0xb9a888, 0.5, RIB.y, 0.4],
    trim: t,
    quoin: 0.45,
    win: { w: 1.15, h: 2.0, y: 0.9, o: { arch: 'segment', frame: t, fw: 0.13, bars: [2, 3], barCol: W, sill: t } },
    winG: { w: 1.5, h: 2.9, y: 0.8, o: { arch: 'round', frame: t, fw: 0.15, bars: [2, 3], barCol: W } },
    door: { w: 1.8, h: 3.2, o: { arch: 'round', col: 0x2f4f3f, fan: 0.9 } },
    roof: { prof: BUILD.P.mansard(2.4, 1.2), ink: [0x3f434a, 0.36, RIB.y, 0.45], ov: 0.3 },
  });
  t = 0xf4ead6;
  set('mediterranean', 'butterfly', 'subway', {
    storey: 3.9,
    ground: 4.3,
    bay: 3.0,
    wall: 0xe8b98a,
    trim: t,
    win: { w: 1.1, h: 2.0, y: 1.0, o: { frame: t, fw: 0.1, shutters: G, sill: t } },
    winG: { w: 1.3, h: 2.7, y: 0.5, o: { arch: 'round', frame: t, fw: 0.12 } },
    door: { w: 1.6, h: 3.0, o: { arch: 'round', col: 0x5a4634, fan: 0.8 } },
    roof: pitch(1.7, [0xb5563a, 0.32, RIB.x, 0.75], 0.8),
  });
  t = 0xd6ccb4;
  set('american', 'shed', 'subway', {
    storey: 4.2,
    ground: 5.0,
    bay: 3.3,
    wall: [0x8f5240, 0.28, RIB.y, 0.35],
    base: [0xb4a890, 0.6, RIB.y, 0.4],
    trim: t,
    win: { w: 1.4, h: 2.4, y: 0.9, o: { frame: t, fw: 0.12, bars: [2, 2], barCol: 0x2f4f3f, sill: t, lintel: t } },
    winG: { w: 2.0, h: 3.8, y: 0.7, o: { arch: 'round', frame: t, fw: 0.16, bars: [3, 3], barCol: 0x2f4f3f } },
    door: { w: 2.0, h: 3.4, o: { arch: 'round', col: 0x3a2f28, fan: 1.0 } },
    roof: { prof: BUILD.P.bell(2.8, 0.3), ink: [0x5a3f35, 0.3, RIB.y, 0.5], ov: 1.2 },
  });
  t = 0xf6f2e6;
  set('latin', 'shed', 'subway', {
    storey: 4.0,
    ground: 4.4,
    bay: 3.0,
    wall: 0xe0a93f,
    trim: t,
    win: { w: 1.1, h: 2.3, y: 0.6, o: { frame: t, fw: 0.12, bars: [2, 4], barCol: D, lintel: t } },
    winG: { w: 1.3, h: 2.8, y: 0.3, o: { arch: 'round', frame: t, fw: 0.12, bars: [2, 4], barCol: D } },
    door: { w: 1.6, h: 3.2, o: { arch: 'round', col: 0x5a3a2a } },
    roof: { flat: true, h: 0.7 },
  });
  t = 0xa8322a;
  set('chinese', 'butterfly', 'concrete', {
    storey: 3.6,
    ground: 4.2,
    bay: 3.2,
    wall: 0xdedad0,
    base: [0x8a8c88, 0.22, RIB.y, 0.3],
    trim: 0xc9c5ba,
    win: { w: 2.0, h: 1.5, y: 1.0, o: { frame: t, fw: 0.08, bars: [4, 2], barCol: t } },
    winG: { w: 2.0, h: 2.3, y: 0.8, o: { frame: t, fw: 0.08, bars: [4, 3], barCol: t } },
    door: { w: 2.2, h: 3.0, o: { col: t, frame: 0x6a1f1a } },
    roof: { prof: BUILD.P.sweep(2.4), ink: [0x4f5f5c, 0.3, RIB.x, 0.85], ov: 1.3, crease: 30 },
  });
  t = 0x5a5d60;
  set('japanese', 'butterfly', 'covered', {
    storey: 3.3,
    ground: 3.8,
    bay: 3.0,
    wall: [0xe4dfd0, 0.3, RIB.y, 0.15],
    trim: 0xc9c5ba,
    plinthCol: 0x8f8f8b,
    course: false,
    win: { w: 2.2, h: 1.3, y: 1.0, o: { frame: t, fw: 0.06, bars: [3, 1], barCol: t } },
    winG: { w: 2.4, h: 2.4, y: 0.3, o: { frame: t, fw: 0.06, bars: [3, 2], barCol: t } },
    door: { w: 2.4, h: 2.6, o: { col: 0x3a4a55, frame: t } },
    roof: { flat: true, h: 0.4 },
  });
  t = 0x7a2f2a;
  set('indian', 'iron', 'lattice', {
    storey: 4.2,
    ground: 4.6,
    bay: 3.0,
    wall: 0xead4a8,
    trim: t,
    plinth: 1.0,
    win: { w: 1.1, h: 2.3, y: 0.9, o: { arch: 'pointed', frame: t, fw: 0.1, shutters: G } },
    door: { w: 1.5, h: 3.0, o: { arch: 'pointed', col: G } },
    roof: { flat: true, h: 0.6 },
  });
  t = 0xf2ede0;
  set('arabian', 'butterfly', 'concrete', {
    storey: 4.0,
    ground: 4.4,
    bay: 3.2,
    wall: 0xdcc7a0,
    trim: t,
    plinthCol: 0xb4a88e,
    course: false,
    win: { w: 0.9, h: 2.3, y: 1.0, o: { arch: 'pointed', frame: t, fw: 0.1, bars: [3, 5], barCol: 0x6a4a34 } },
    door: { w: 1.5, h: 3.0, o: { arch: 'pointed', col: 0x5a3a2a } },
    roof: { flat: true, h: 0.5, merlons: true },
  });
  set('african', 'shed', 'subway', {
    storey: 3.6,
    ground: 3.8,
    bay: 3.0,
    wall: 0xe6dcc0,
    trim: W,
    plinthCol: 0x9a8a72,
    course: false,
    win: { w: 1.0, h: 1.8, y: 1.0, o: { frame: W, fw: 0.1, shutters: G } },
    door: { w: 1.6, h: 2.7, o: { col: G } },
    roof: pitch(2.6, [0x9a4a3a, 0.2, RIB.x, 0.9]),
  });
  t = 0xf4eee0;
  set('turan', 'iron', 'lattice', {
    storey: 3.9,
    ground: 4.6,
    bay: 3.1,
    wall: 0xe8d8b4,
    trim: t,
    plinthCol: 0xa89a80,
    course: false,
    win: { w: 1.1, h: 2.3, y: 0.9, o: { arch: 'pointed', frame: t, fw: 0.13, bars: [2, 3], barCol: 0x2f6f9c } },
    winG: { w: 1.4, h: 2.9, y: 0.8, o: { arch: 'pointed', frame: t, fw: 0.15, bars: [2, 3], barCol: 0x2f6f9c } },
    door: { w: 1.8, h: 3.2, o: { arch: 'pointed', col: 0x6a4028 } },
    roof: { flat: true, h: 0.6 },
  });
  t = 0xc98f3a;
  set('tropical', 'tiled', 'lattice', {
    storey: 3.9,
    ground: 4.3,
    bay: 3.0,
    wall: 0xf2ead6,
    trim: t,
    win: { w: 1.1, h: 2.0, y: 0.9, o: { frame: t, fw: 0.09, bars: [2, 3], barCol: W, shutters: 0x4f8378 } },
    winG: { w: 1.4, h: 2.8, y: 0.5, o: { arch: 'round', frame: t, fw: 0.12, bars: [2, 3], barCol: W } },
    door: { w: 1.7, h: 3.1, o: { arch: 'round', col: 0x6a4630, fan: 0.9 } },
    roof: { prof: BUILD.P.bell(3.0, 0.36), ink: [0xa34a2e, 0.3, RIB.x, 0.75], ov: 1.1 },
  });
  // (what is public is modern: white walls between slabs of bare concrete, windows in bands)
  t = 0xc6c2b6;
  set('brazilian', 'butterfly', 'concrete', {
    storey: 3.6,
    ground: 4.0,
    bay: 3.2,
    wall: 0xf0ede4,
    trim: t,
    plinthCol: 0x8f8d86,
    cornice: 0.5,
    win: { w: 2.6, h: 1.6, y: 1.0, o: { frame: 0x6a6e70, fw: 0.06, bars: [3, 1], barCol: 0x6a6e70 } },
    winG: { w: 2.6, h: 2.6, y: 0.5, o: { frame: 0x6a6e70, fw: 0.06, bars: [3, 2], barCol: 0x6a6e70 } },
    door: { w: 2.2, h: 2.9, o: { col: 0x35505a, frame: t } },
    roof: { flat: true, h: 0.5 },
  });
  // (courses of brick: fine ones, or a wall looks built of logs)
  t = 0xe6dfcc;
  set('british', 'glazed', 'lattice', {
    storey: 3.7,
    ground: 4.3,
    bay: 2.6,
    wall: [0x9c5340, 0.15, RIB.y, 0.16],
    trim: t,
    quoin: 0.4,
    win: { w: 1.1, h: 2.1, y: 0.85, o: { frame: W, fw: 0.07, bars: [2, 2], sill: t, lintel: t } },
    winG: { w: 1.3, h: 2.7, y: 0.8, o: { arch: 'segment', frame: t, fw: 0.14, bars: [2, 2], barCol: W, sill: t } },
    door: { w: 1.7, h: 3.2, o: { arch: 'round', col: 0x7a231d, fan: 0.9 } },
    roof: pitch(3.2, [0x4b5260, 0.3, RIB.y, 0.45], 0.35, { gable: true }),
  });
})();
