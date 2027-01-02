'use strict';
/* What a town is built of, style by style (MODELS.md §6, "Cities"): for each of the region styles one thing in
   the register — `town-<style>` — whose variants are the **kinds** a town of that style is laid out from:
   three houses (`house-a`, `house-b`, `house-c`), three blocks of flats (`block-low`, `block-mid`, `block-high`),
   a row of shop fronts for the main street (`shop`), the style's landmark (`landmark`: a generic form, no real
   building) and a tower for the centre of a big city (`tower`). Its liveries are the style's palette (`a`…`d`:
   the slot `wall` — a house's walls, a block's balconies, a tower's bands), so a street is the same few templates
   in several colours. A kind stands on its own foot, its front toward +z (the line and the camera); its back is
   never seen and has no windows. Everything is put together from the building kit (js/build.js): a house from
   `TOWN.house`, a block from `BUILD.block` under a rule of its own, by the tables here — a new style is a table.
   The generator that lays a village, a town, a city round its station from these kinds is the next part. */
const TOWN = (() => {
  const B = BUILD,
    { face, walls, band, corners, row, win, door, roof, P } = B,
    { bar } = INFRA,
    TAU = Math.PI * 2,
    WHITE = 0xf0eee4,
    DARK = 0x2a2c2e,
    Y0 = 0.2, // a building's floor over the ground
    KINDS = ['house-a', 'house-b', 'house-c', 'block-low', 'block-mid', 'block-high', 'shop', 'landmark', 'tower'];
  /* a roof's ink: rows of tiles or sheets that run down the slope of a roof whose ridge lies along `ridge` */
  const tiles = (col, ridge = 'x', pitch = 0.32, depth = 0.7) => [col, pitch, ridge === 'x' ? RIB.x : RIB.z, depth],
    slates = (col, pitch = 0.36) => [col, pitch, RIB.y, 0.45],
    boards = (col, pitch = 0.18) => [col, pitch, RIB.y, 0.5],
    foot = (K, b, out = 0.15) =>
      K.ink(0x8a8a84).slab(b[0] - out, b[1] + out, 0, Y0, b[2] - out, b[3] + out, { skip: '-y' });

  /* A house on a plot. h: { w, d (its size), n (storeys), storey, wall, trim, plinth, corner (dressed corners), bays,
     doorAt, door (its colour), win (a window's options), ww, wh (its size), roof: { flat, h } | { prof, ink, ov,
     gable, ridge }, porch: { d, col, post } (a roof on posts along the front), chimney: [x, z], tank: a colour (a
     water tank on the roof), fence: an ink, extra(K, b, yt) } → its width with the plot */
  const OVG = 0.25, // how far a gable stands before the wall under it
    GABLE = OVG + 0.06; // … and what is hung on one
  function house(K, h) {
    const w = h.w,
      d = h.d,
      b = [-w / 2, w / 2, -d, 0],
      n = h.n ?? 1,
      sh = h.storey ?? 2.9,
      yt = Y0 + n * sh,
      trim = h.trim ?? WHITE,
      ww = h.ww ?? 1,
      wh = h.wh ?? 1.25;
    foot(K, [b[0], b[1], b[2], h.porch ? h.porch.d : 0]);
    walls(K, b, Y0, yt, h.wall);
    if (h.plinth != null) band(K, b, Y0, 0.45, h.plinth, 0.04);
    if (h.corner) corners(K, b, Y0, yt, trim, 0.18, 0.04);
    face(K, b, 'f', wd => {
      const nb = h.bays ?? Math.max(2, Math.round(wd / 3));
      row(-wd / 2 + 0.3, wd / 2 - 0.3, nb, (x, i) => {
        for (let l = 0; l < n; l++)
          if (!l && i === (h.doorAt ?? nb >> 1))
            door(K, x, Y0, 1, 2.1, { col: h.door ?? 0x5a4634, frame: trim, fw: 0.08, leaves: 1 });
          else win(K, x, Y0 + l * sh + 0.95, ww, wh, h.win);
      });
    });
    for (const f of 'lr')
      face(K, b, f, wd =>
        row(-wd / 2 + 0.3, wd / 2 - 0.3, Math.max(1, Math.round(wd / 4)), x => {
          for (let l = 0; l < n; l++) win(K, x, Y0 + l * sh + 0.95, ww, wh, h.win);
        })
      );
    const r = h.roof;
    if (r.flat) B.parapet(K, b, yt, r.h ?? 0.4, h.wall, r.cope ?? trim);
    else roof(K, b, yt, r.prof, r.ink, { ov: r.ov ?? 0.5, gable: r.gable, ridge: r.ridge, wall: h.wall, ovg: OVG });
    if (h.porch)
      B.canopy(K, [b[0] + (h.porch.in ?? 0), b[1] - (h.porch.in ?? 0), 0, h.porch.d - 0.2], Y0, Y0 + 2.35, {
        slope: 0.45,
        col: h.porch.col ?? 0x6f7477,
        post: h.porch.post ?? trim,
        n: h.porch.n ?? 3,
        ov: 0.25,
      });
    if (h.chimney)
      B.chimney(K, h.chimney[0], h.chimney[1], yt + 0.2, yt + (h.chimney[2] ?? 2.4), 0.55, h.chimney[3] ?? 0x8a4a3a);
    if (h.tank != null) {
      K.ink(0x8f9396, KIND.metal);
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        K.slab(
          w / 4 + sx * 0.5 - 0.04,
          w / 4 + sx * 0.5 + 0.04,
          yt,
          yt + 1.1,
          -d / 2 + sz * 0.5 - 0.04,
          -d / 2 + sz * 0.5 + 0.04,
          { skip: '-y+y' }
        );
      B.tank(K, w / 4, -d / 2, yt + 1.1, 0.7, 1.2, h.tank);
    }
    if (h.fence != null) {
      const zf = (h.porch ? h.porch.d : 0) + 2.2;
      B.fence(K, -w / 2 - 1.8, -0.8, zf, 0, h.fenceH ?? 1.1, h.fence);
      B.fence(K, 0.8, w / 2 + 1.8, zf, 0, h.fenceH ?? 1.1, h.fence);
    }
    if (h.extra) h.extra(K, b, yt);
    return h.len ?? w + 4;
  }

  /* A block of flats: `n` storeys on w × d by the style's rule with what `over` changes in it; balc: balconies in
     the palette's colour on every other bay; top: 'tanks' | 'boxes' (what stands on its roof); doors at o.doors
     bays of the front */
  function flats(K, S, o) {
    const R = { ...S.rule, ...(o.over || {}) },
      b = [-o.w / 2, o.w / 2, -o.d, 0],
      h0 = R.ground ?? R.storey;
    foot(K, b);
    const yt = B.block(K, { ...S, rule: R }, b, o.n, {
      y0: Y0,
      faces: o.faces, // ('f': its ends are blind)
      door: (i, nb) => (o.doors ?? [nb >> 1]).includes(i),
    });
    if (o.balc) {
      const m = R.margin ?? 0.5,
        nb = Math.max(1, Math.round((o.w - 2 * m) / R.bay));
      row(-o.w / 2 + m, o.w / 2 - m, nb, (x, i) => {
        if (i % 2 !== (o.balc === 2 ? 1 : 0)) return;
        for (let l = 1; l < o.n; l++) {
          const y = Y0 + h0 + (l - 1) * R.storey;
          K.ink('wall').slab(x - R.bay * 0.42, x + R.bay * 0.42, y, y + 1.05, 0, 0.9, { skip: '-z' });
        }
      });
    }
    if (o.top === 'tanks') for (const x of [-o.w / 4, o.w / 4]) B.tank(K, x, -o.d / 2, yt + 0.6, 0.9, 1.5, 0x2a2c2e);
    if (o.top === 'boxes') {
      K.ink(0x9a9890);
      for (const x of [-o.w / 4, o.w / 4]) K.slab(x - 1.6, x + 1.6, yt + 0.1, yt + 2.3, -o.d / 2 - 1.6, -o.d / 2 + 1.6);
    }
    if (o.extra) o.extra(K, b, yt);
    return o.w + 6;
  }
  /* a rule for blocks of concrete panels: plain windows in rows, a flat roof */
  const panel = (col, o = {}) => ({
    storey: 2.8,
    ground: 2.8,
    bay: 3.2,
    wall: [col, 2.8, RIB.y, 0.22],
    base: undefined,
    trim: o.trim ?? 0xe6e6e0,
    quoin: 0,
    course: false,
    plinth: 0.5,
    plinthCol: 0x8a8a84,
    cornice: 0.06,
    win: { w: o.ww ?? 1.6, h: 1.4, y: 0.95, o: { frame: o.frame ?? 0xe6e6e0, fw: 0.06 } },
    winG: undefined,
    door: { w: 1.4, h: 2.2, o: { col: 0x55595c, leaves: 1 } },
    roof: { flat: true, h: 0.5 },
  });
  /* the rule's windows without their bars and sills: a tall block has hundreds */
  const plain = R => {
    const strip = w =>
      w && { ...w, o: { ...w.o, bars: undefined, sill: undefined, lintel: undefined, shutters: undefined } };
    return { win: strip(R.win), winG: strip(R.winG) };
  };

  /* A row of three shop fronts: narrow houses of two or three storeys wall to wall, each with its window, its
     board and its awning */
  function shops(K, S, o = {}) {
    const R = S.rule,
      h0 = R.ground ?? R.storey,
      AWN = [0xb23b2a, 0x2f6b4f, 0x2c5d8a, 0xc79a4a],
      walls3 = o.walls ?? ['wall', 'wall*0.82', 'wall*1.12'],
      ns = o.n ?? [2, 3, 2],
      rf = (o.over && o.over.roof) || R.roof;
    foot(K, [-10.5, 10.5, -9, 0]);
    for (let i = 0; i < 3; i++) {
      const b = [-10.5 + i * 7, -3.5 + i * 7, -9, 0];
      B.block(
        K,
        { ...S, rule: { ...R, bay: 2.6, quoin: 0, base: undefined, wall: walls3[i], ...(o.over || {}) } },
        b,
        ns[i],
        {
          y0: Y0,
          faces: 'f' + (i === 0 ? 'l' : i === 2 ? 'r' : ''),
          roof: o.roof ?? (rf.flat ? rf : { ...rf, gable: true, ov: 0.3 }),
          ridge: 'x',
        }
      );
      face(K, b, 'f', () => {
        K.ink(DARK).slab(-3.2, 3.2, Y0, Y0 + h0 - 0.5, 0, 0.16, { skip: '-y-z' });
        K.pane(-2.9, Y0 + 0.5, 0.9, Y0 + h0 - 1.3, { mode: GLASS.room, off: 0.17 });
        door(K, 2.1, Y0, 1.1, 2.3, { col: 0x3a3c3e, leaves: 1, off: 0.17 });
        B.board(K, 0, Y0 + h0 - 0.85, 6, 0.6, i % 2 ? WHITE : DARK, i % 2 ? DARK : WHITE, 0.18);
        K.ink(AWN[(i + (o.awn ?? 0)) % 4]).prism(
          [
            [Y0 + h0 - 1.25, 0.16],
            [Y0 + h0 - 1.18, 0.16],
            [Y0 + h0 - 1.75, 1.5],
            [Y0 + h0 - 1.82, 1.5],
          ],
          -3.1,
          1.1
        );
      });
    }
    return 25;
  }

  /* A tower of glass for the centre: floors of panes between bands of the palette's colour; `form`: 'slab', 'step'
     (a narrower top), 'spire' (a point on it), 'hat' (a roof of the style) */
  function tower(K, S, o) {
    const fl = o.floors,
      fh = 3.6,
      stage = (w, d, y0, n) => {
        const b = [-w / 2, w / 2, -o.d / 2 - d / 2, -o.d / 2 + d / 2];
        walls(K, b, y0, y0 + n * fh, o.body ?? 0x55606a);
        for (const f of 'flr')
          face(K, b, f, wd => {
            const np = Math.max(2, Math.round(wd / 6));
            for (let l = 0; l < n; l++)
              row(-wd / 2 + 0.3, wd / 2 - 0.3, np, x =>
                K.pane(
                  x - (wd - 0.6) / np / 2 + 0.12,
                  y0 + l * fh + 0.9,
                  x + (wd - 0.6) / np / 2 - 0.12,
                  y0 + (l + 1) * fh - 0.25,
                  {
                    mode: GLASS.room,
                    tint: o.tint ?? 0x1c3040,
                    off: 0.03,
                  }
                )
              );
          });
        K.ink(o.band ?? 'wall').slab(
          b[0] - 0.15,
          b[1] + 0.15,
          y0 + n * fh,
          y0 + n * fh + 0.8,
          b[2] - 0.15,
          b[3] + 0.15
        );
        return y0 + n * fh + 0.8;
      };
    foot(K, [-o.w / 2 - 2, o.w / 2 + 2, -o.d - 2, 2], 0);
    K.ink(o.band ?? 'wall*0.9').slab(-o.w / 2 - 1.5, o.w / 2 + 1.5, Y0, Y0 + 5, -o.d - 1.5, 1.5, { skip: '-y' });
    face(K, [-o.w / 2 - 1.5, o.w / 2 + 1.5, -o.d - 1.5, 1.5], 'f', wd =>
      K.pane(-wd / 2 + 1, Y0 + 0.4, wd / 2 - 1, Y0 + 4.2, { frame: DARK, fw: 0.1, mode: GLASS.room })
    );
    let y = Y0 + 5;
    if (o.form === 'step') {
      y = stage(o.w, o.d, y, Math.round(fl * 0.65));
      y = stage(o.w * 0.7, o.d * 0.7, y, Math.round(fl * 0.35));
    } else y = stage(o.w, o.d, y, fl);
    const cz = -o.d / 2;
    if (o.form === 'spire') {
      B.turned(
        K,
        0,
        cz,
        y,
        [
          [o.w * 0.32, 0],
          [o.w * 0.2, 6],
          [0.3, 22],
          [0, 30],
        ],
        4,
        0x8f9aa0,
        { facet: true }
      );
    } else if (o.form === 'hat') o.hat(K, [-o.w / 2, o.w / 2, -o.d, 0], y);
    else {
      K.ink(0x6f7477).slab(-o.w / 4, o.w / 4, y, y + 3, cz - o.d / 4, cz + o.d / 4);
      K.ink(0x8f9396, KIND.metal).cyl(
        [o.w / 8, y + 3, cz],
        [o.w / 8, y + 3 + (o.mast ?? 12), cz],
        0.15,
        0.04,
        5,
        false
      );
    }
    return o.w + 10;
  }

  /* ---------- the landmarks: (K, S) → width ---------- */
  /* a palm that belongs to a building's plot: its trunk, a ring of fronds that bend down */
  function royal(K, x, z, h, r = 3) {
    K.ink(0xa39a86).cyl([x, 0.05, z], [x, h, z], 0.3, 0.17, 6, false);
    K.ink(0x5f8a3a).cyl([x, h, z], [x, h + 1.1, z], 0.18, 0.12, 6, false);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        [c, s] = [Math.cos(a), Math.sin(a)],
        up = i % 3 ? 0.5 : 1.3,
        m = [x + c * r * 0.6, h + 1.1 + up, z + s * r * 0.6];
      K.ink(i % 2 ? 0x3f7a32 : 0x4f8a3a);
      bar(K, [x, h + 1, z], m, 0.8, 0.07);
      bar(K, m, [x + c * r, h + 0.3 + up * 0.7, z + s * r], 0.42, 0.06);
    }
  }
  /* a balcony of iron before a wall whose front is z = 0, x0 … x1 at y: its floor, a rail, thin bars */
  function iron(K, x0, x1, y, out = 0.8, floor = WHITE) {
    K.ink(floor).slab(x0, x1, y - 0.14, y, 0, out, { skip: '-z' });
    K.ink(0x2f3a38).slab(x0, x1, y + 0.92, y + 0.98, out - 0.06, out);
    for (const x of [x0, x1 - 0.05]) K.slab(x, x + 0.05, y + 0.92, y + 0.98, 0, out - 0.06, { skip: '-z+z' });
    const n = Math.max(3, Math.round((x1 - x0) / 0.22));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0 - 0.045) * i) / n;
      K.rect(x, y, x + 0.045, y + 0.92, out - 0.02);
    }
  }
  /* a bare pane of a room */
  const pane = (K, x0, y0, x1, y1, off = 0.03, tint) => K.pane(x0, y0, x1, y1, { mode: GLASS.room, off, tint });
  /* the blue tank of water that stands on every roof of Brazil's */
  const caixa = (K, x, y, z, s = 1) =>
    B.turned(
      K,
      x,
      z,
      y,
      [
        [0.5 * s, 0],
        [0.62 * s, 0.75 * s],
        [0.6 * s, 0.85 * s],
        [0.15 * s, 1.02 * s],
      ],
      7,
      0x2f6fb0
    );
  /* A house of flats whose front is its balconies (Brazil's): it stands on columns before a glazed hall, stacks of
     balconies with solid white parapets up its front, small windows between them, a strip of coloured tiles from
     foot to top, a flat on the roof and the water's box over it.
     o: { w, d, n: storeys, body, stacks: [[x0, x1], …], strips: [[x0, x1], …] in the palette's colour, small: the
     x of the small windows, g: the open ground floor's height, top: 'house' | tanks } */
  function verandas(K, o) {
    const { w, d, n } = o,
      fh = 2.9,
      b = [-w / 2, w / 2, -d, 0],
      y0 = Y0 + (o.g ?? 3.6),
      yt = y0 + n * fh,
      out = 1.4,
      par = 0xf4f2ec,
      body = o.body ?? 0xefece4;
    foot(K, [b[0], b[1], b[2], out], 0.6);
    const h = [b[0] + 1.6, b[1] - 1.6, b[2], -2.4];
    walls(K, h, Y0, y0, 0xb9b4a8);
    face(K, h, 'f', wd => {
      pane(K, -wd / 2 + 0.8, Y0 + 0.3, -0.2, y0 - 0.6);
      pane(K, 0.2, Y0 + 0.3, wd / 2 - 0.8, y0 - 0.6);
    });
    K.ink(par);
    row(b[0], b[1], Math.max(3, Math.round(w / 5)), x =>
      K.slab(x - 0.3, x + 0.3, Y0, y0, -0.9, -0.2, { skip: '-y+y' })
    );
    walls(K, b, y0, yt, body, '');
    for (const [x0, x1] of o.strips ?? []) K.ribs('wall', 0.26, RIB.y, 0.12).rect(x0, y0 + 0.02, x1, yt, 0.02);
    for (const [x0, x1] of o.stacks) {
      const m = (x0 + x1) / 2;
      for (let l = 0; l < n; l++) {
        const y = y0 + l * fh;
        K.ink(par).slab(x0, x1, y - 0.16, y + 0.95, 0, out, { skip: '-z' });
        pane(K, x0 + 0.3, y + 0.96, m - 0.1, y + 2.45);
        pane(K, m + 0.1, y + 0.96, x1 - 0.3, y + 2.45);
      }
      K.ink(par).slab(x0, x1, yt - 0.16, yt + 0.12, 0, out, { skip: '-z' });
      for (const x of [x0, x1]) K.slab(x - 0.11, x + 0.11, y0 - 0.16, yt + 0.12, 0, out + 0.06, { skip: '-z' });
    }
    for (const x of o.small ?? [])
      for (let l = 0; l < n; l++) pane(K, x - 0.42, y0 + l * fh + 1.1, x + 0.42, y0 + l * fh + 2.2, 0.04);
    for (const f of 'lr')
      face(K, b, f, wd => {
        if (o.strips) K.ribs('wall', 0.26, RIB.y, 0.12).rect(-1, y0 + 0.02, 1, yt, 0.02);
        for (let l = 0; l < n; l++)
          for (const s of [-1, 1]) {
            const x = s * (wd / 2 - 2.4);
            pane(K, x - 1.2, y0 + l * fh + 1, x + 1.2, y0 + l * fh + 2.3);
          }
      });
    B.parapet(K, b, yt, 0.9, body, par);
    if (o.top === 'house') {
      const p = [b[0] + 2.4, b[1] - 2.4, b[2] + 1, -3],
        q = [-3, 3, -d / 2 - 2.6, -d / 2 + 2];
      walls(K, p, yt, yt + 3, body);
      K.ink(par).slab(p[0] - 0.5, p[1] + 0.5, yt + 3, yt + 3.25, p[2], p[3] + 1);
      face(K, p, 'f', wd => row(-wd / 2, wd / 2, 3, x => pane(K, x - 1.7, yt + 0.4, x + 1.7, yt + 2.6)));
      walls(K, q, yt + 3.2, yt + 7.4, body);
      band(K, q, yt + 5.9, 0.6, 'wall', 0.06);
      K.ink(0x8f9396, KIND.metal).cyl([1.6, yt + 7.4, -d / 2], [1.6, yt + 12, -d / 2], 0.09, 0.03, 4, false);
    } else {
      walls(K, [-2.2, 2.2, -d / 2 - 2, -d / 2 + 1], yt, yt + 2.4, body);
      for (const x of [-w / 3, w / 3]) caixa(K, x, yt + 0.1, -d / 2, 1.6);
    }
    return w + 5;
  }
  /* A long block behind its sun-breakers: on columns, a ledge at every floor and fins from foot to top stand out
     before the glass and keep it in shade; the ends blank, in coloured tiles. o: { w, d, n: storeys } */
  function brise(K, o) {
    const { w, d, n } = o,
      fh = 3,
      b = [-w / 2, w / 2, -d, 0],
      y0 = Y0 + 3.6,
      yt = y0 + n * fh,
      nb = Math.round(w / 2.7),
      out = 1,
      conc = 0xf2f0e8,
      h = [b[0] + 3, b[1] - 3, b[2], -3];
    foot(K, [b[0], b[1], b[2], out], 0.6);
    walls(K, h, Y0, y0, 'wall*0.85');
    face(K, h, 'f', wd => row(-wd / 2 + 0.6, wd / 2 - 0.6, 5, x => pane(K, x - 1.9, Y0 + 0.4, x + 1.9, y0 - 0.7)));
    K.ink(conc);
    row(b[0], b[1], Math.round(w / 5.2), x =>
      K.slab(x - 0.6, x + 0.6, Y0, y0, -1.2, -0.5, { skip: '-y+y', t: [-0.35, 0] })
    );
    walls(K, b, y0, yt, conc, '');
    for (let l = 0; l < n; l++) {
      const y = y0 + l * fh;
      // (under the windows a panel in the palette's colour; here and there a shutter let down)
      K.ink('wall').rect(b[0] + 0.3, y + 0.1, b[1] - 0.3, y + 1.05, 0.02);
      K.ink(conc).slab(b[0], b[1], y - 0.12, y + 0.14, 0, out, { skip: '-z' });
      row(b[0] + 0.2, b[1] - 0.2, nb, (x, i) => {
        const hw = (w - 0.4) / nb / 2 - 0.12;
        if ((i * 7 + l * 5) % 11 === 0) K.ribs(0xd6d2c4, 0.14, RIB.y, 0.7).rect(x - hw, y + 1.1, x + hw, y + 2.7, 0.03);
        else pane(K, x - hw, y + 1.1, x + hw, y + 2.7, 0.022);
      });
    }
    K.ink(conc).slab(b[0], b[1], yt - 0.12, yt + 0.3, 0, out, { skip: '-z' });
    for (let i = 0; i <= nb; i++) {
      const x = b[0] + 0.2 + ((w - 0.4) * i) / nb;
      K.slab(x - 0.09, x + 0.09, y0, yt, 0, out - 0.06, { skip: '-z-y+y' });
    }
    for (const f of 'lr')
      face(K, b, f, wd => {
        K.ribs('wall', 0.26, RIB.y, 0.12).rect(-wd / 2 + 0.7, y0 + 0.5, wd / 2 - 0.7, yt - 0.4, 0.02);
        for (let l = 0; l < n; l++) pane(K, -0.6, y0 + l * fh + 0.9, 0.6, y0 + l * fh + 2.5, 0.04);
      });
    B.parapet(K, b, yt, 0.7, conc, conc);
    for (const x of [-w / 3.4, w / 3.4]) walls(K, [x - 2, x + 2, -d + 2.5, -d + 6.5], yt, yt + 3.4, conc);
    K.ink('wall').slab(-w / 3.4 - 2.05, -w / 3.4 + 2.05, yt + 2.2, yt + 2.8, -d + 2.45, -d + 6.55);
    return w + 6;
  }
  /* An office tower of bare concrete: fins the whole height before tinted glass, a blank shaft of lifts beside it
     that rises over its roof, a landing place for helicopters on top. o: { w, d, n: storeys } */
  function finned(K, o) {
    const { w, d, n } = o,
      fh = 3.5,
      yb = Y0 + 6,
      yt = yb + n * fh,
      b = [-w / 2, w / 2, -d, 0],
      conc = 0xe9e6dc,
      hall = [b[0] + 2, b[1] - 2, b[2] + 2, -2.4],
      s = [b[0] - 5, b[0], -d + 3, -5];
    foot(K, [b[0] - 6, b[1] + 2, b[2] - 1, 2.6]);
    walls(K, hall, Y0, yb, 0x55606a);
    face(K, hall, 'f', wd => row(-wd / 2, wd / 2, 4, x => pane(K, x - 1.9, Y0 + 0.4, x + 1.9, yb - 0.8)));
    K.ink(conc);
    for (const x of [b[0] + 1.2, b[0] + w / 3, b[1] - w / 3, b[1] - 1.2])
      K.slab(x - 0.75, x + 0.75, Y0, yb, -1.3, -0.1, { skip: '-y+y', t: [-0.4, 0] });
    walls(K, b, yb, yt, 0x59636a, '');
    for (const f of 'flr')
      face(K, b, f, wd => {
        const np = Math.max(3, Math.round(wd / 3.6)),
          hw = wd / np / 2 - 0.1;
        for (let l = 0; l < n; l++) {
          const y = yb + l * fh;
          row(-wd / 2 + 0.2, wd / 2 - 0.2, np, x => pane(K, x - hw, y + 0.95, x + hw, y + fh - 0.15, 0.03, 0x1c3a3c));
          K.ink(conc).rect(-wd / 2, y - 0.1, wd / 2, y + 0.9, 0.05);
        }
        for (let i = 0; i <= np * 2; i++) {
          const x = -wd / 2 + 0.12 + ((wd - 0.24) * i) / (np * 2);
          K.slab(x - 0.12, x + 0.12, yb - 0.3, yt + 0.6, 0, 0.75, { skip: '-z' });
        }
      });
    B.parapet(K, b, yt, 1, conc, conc);
    K.ink('wall').slab(b[0] - 0.8, b[1] + 0.8, yt + 0.6, yt + 1.7, 0.2, 0.8);
    // the shaft
    walls(K, s, Y0, yt + 8, conc);
    face(K, s, 'f', wd => {
      K.ribs('wall', 0.6, RIB.y, 0.2).rect(-wd / 2 + 0.5, yt + 2, wd / 2 - 0.5, yt + 7, 0.02);
      K.glass(GLASS.frosted, 0, 0x24363c).rect(-0.35, yb, 0.35, yt, 0.03);
    });
    // the landing place
    const [cx, cz, yh] = [2, -d / 2, yt + 4.4];
    K.ink(0x9a9890).slab(cx - 3, cx + 3, yt, yh, cz - 3, cz + 3, { skip: '-y+y' });
    B.turned(
      K,
      cx,
      cz,
      yh,
      [
        [6.6, 0],
        [7.2, 0.5],
      ],
      8,
      conc,
      { facet: true, caps: 'both' }
    );
    K.ink(0xe6c84a);
    for (const e of [-1, 1]) K.slab(cx + e * 1.6 - 0.3, cx + e * 1.6 + 0.3, yh + 0.5, yh + 0.54, cz - 2.6, cz + 2.6);
    K.slab(cx - 1.3, cx + 1.3, yh + 0.5, yh + 0.54, cz - 0.3, cz + 0.3);
    K.ink(0x8f9396, KIND.metal).cyl([s[0] + 2, yt + 8, -d + 6], [s[0] + 2, yt + 19, -d + 6], 0.16, 0.04, 5, false);
    return w + 14;
  }
  /* A quarter on a slope: steps of ground, on each a row of small houses their people built, of bare brick or
     painted, one to three storeys, no two at one height; a stair up between them, a blue tank on every other roof.
     It brings its own slope — a town's ground is level —, so that several side by side are a hillside.
     o: { w, d, tiers, rise: m a step, at: where along it the stair is, seed } */
  function morro(K, o) {
    const { w, d, tiers: nt, rise } = o,
      dz = d / nt,
      sh = 2.6,
      rnd = seeded(o.seed ?? 31),
      INKS = [
        'brick',
        'wall',
        'brick',
        0xd9d2c0,
        'brick',
        0xb8b0a2,
        0x8fb4c0,
        'brick',
        'wall*1.1',
        0xd8a08a,
        0xe6d6a0,
        0x9cc0a4,
      ],
      xs = w * (o.at ?? 0.14), // the stair's middle
      gap = [xs - 0.85, xs + 0.85];
    for (let t = 0; t < nt; t++) {
      const y = t * rise,
        z1 = -t * dz;
      // (the ground of a step: a wall of earth and stone, green where nothing stands)
      if (t) K.ink(t % 2 ? 0x8f7a5c : 0x7f8a54).slab(-w / 2, w / 2, 0, y, z1 - dz, z1, { skip: '-y-z' });
      for (const [xa, xb] of [
        [-w / 2 + 0.1, gap[0]],
        [gap[1], w / 2 - 0.1],
      ]) {
        // (as many as the row takes, each as wide as it will)
        const m = Math.round((xb - xa) / 4),
          ws = Array.from({ length: m }, () => 0.75 + rnd() * 0.5),
          sum = ws.reduce((a, v) => a + v, 0);
        let x = xa;
        for (const q of ws) {
          const bw = (q / sum) * (xb - xa),
            u = rnd(),
            n = u < 0.34 ? 1 : u < 0.8 ? 2 : 3,
            col = INKS[Math.floor(rnd() * INKS.length)],
            raw = col === 'brick',
            z = z1 - 0.1 - rnd() * 1.1,
            yb = y + (t ? 0 : Y0),
            yh = yb + n * sh + rnd() * 0.5,
            bx = [x + 0.05, x + bw - 0.05, z1 - dz, z];
          if (raw) K.ribs(rnd() < 0.5 ? 0xa86a4c : 0x96604a, 0.24, RIB.y, 0.22);
          else K.ink(col);
          K.slab(bx[0], bx[1], yb, yh, bx[2], bx[3], { skip: '-y+y-z' });
          // its roof: a slab of concrete with a lip, or a sheet that leans
          const tin = rnd();
          if (tin < 0.3)
            K.ribs(tin < 0.12 ? 0xb5653f : 0x9aa0a2, 0.3, RIB.x, 0.6).prism(
              [
                [yh - 0.05, bx[3] + 0.4],
                [yh + 0.03, bx[3] + 0.4],
                [yh + 0.6, bx[2]],
                [yh - 0.05, bx[2]],
              ],
              bx[0] - 0.1,
              bx[1] + 0.1
            );
          else {
            K.ink(0xa9a59a).slab(bx[0] - 0.1, bx[1] + 0.1, yh, yh + 0.16, bx[2], bx[3] + 0.2, { skip: '-y-z' });
            if (rnd() < 0.62) caixa(K, (bx[0] + bx[1]) / 2 + rnd() - 0.5, yh + 0.16, bx[3] - 1.2 - rnd() * 0.6);
          }
          face(K, bx, 'f', wd => {
            const two = wd > 3.6;
            if (!t) K.ink(0x4a5a52).rect(-wd / 2 + 0.4, yb, -wd / 2 + 1.25, yb + 2, 0.02);
            for (let l = 0; l < n; l++) {
              const yf = yb + l * sh;
              // (a floor's slab shows in a wall of bare brick)
              if (raw && l) K.ink(0xb0aca0).rect(-wd / 2, yf - 0.12, wd / 2, yf + 0.06, 0.012);
              for (const s of two ? [-1, 1] : [1]) {
                if (!l && !t && s < 0) continue;
                const xw = two ? s * wd * 0.23 : wd * 0.14;
                if (!raw) K.ink(WHITE).rect(xw - 0.56, yf + 0.92, xw + 0.56, yf + 2.08, 0.015);
                pane(K, xw - 0.46, yf + 1, xw + 0.46, yf + 2, 0.02);
              }
            }
          });
          x += bw;
        }
      }
    }
    // the stair, straight up between the houses, a rail beside it
    const zt = -(nt - 0.4) * dz,
      yt = (nt - 1) * rise + 0.3;
    K.ribs(0xc2beb2, 0.5, RIB.z, 1).prism(
      [
        [0.02, 0.9],
        [yt, zt],
        [yt - 0.7, zt],
        [0, 0],
      ],
      xs - 0.75,
      xs + 0.75
    );
    K.ink(0xe0b45a);
    bar(K, [xs + 0.7, 1, 0.7], [xs + 0.7, yt + 0.9, zt], 0.06, 0.06);
    return w + 1;
  }
  const finial = (K, x, y, z, h = 1.2, col = 0xd8b23a) =>
    K.ink(col, KIND.metal).cyl([x, y, z], [x, y + h, z], 0.07, 0.01, 4, false);
  /* a cross on a point */
  const cross = (K, x, y, z, h = 1.6) => {
    K.ink(0xd8b23a, KIND.metal).slab(x - 0.05, x + 0.05, y, y + h, z - 0.05, z + 0.05);
    K.slab(x - h * 0.28, x + h * 0.28, y + h * 0.62, y + h * 0.72, z - 0.05, z + 0.05);
  };
  /* a nave: a hall on box b under a pitched roof, tall windows down its sides and a door in its gable toward +z */
  function nave(K, b, y1, wall, rf, o = {}) {
    foot(K, b);
    walls(K, b, Y0, y1, wall);
    roof(K, b, y1, P.gable(o.rh ?? 4), rf, { gable: true, ridge: 'z', wall, ov: 0.4, ovg: 0.03 });
    face(K, b, 'f', () => {
      door(K, 0, Y0, 2, 3.4, { arch: o.arch ?? 'round', col: 0x5a4634, frame: o.trim ?? WHITE, fw: 0.2 });
      if (o.rose) K.glass(GLASS.room, y1 - 1).circ(0, y1 + 0.2, 1.1, 0.06, 12);
    });
    for (const f of 'lr')
      face(K, b, f, wd =>
        row(-wd / 2 + 1, wd / 2 - 1, o.bays ?? 4, x =>
          win(K, x, Y0 + 2, 1.1, y1 - Y0 - 3.4, { arch: o.arch ?? 'round', frame: o.trim ?? WHITE, fw: 0.14 })
        )
      );
  }
  const LANDMARK = {
    // a church of white walls: a cube under five onion domes, a bell tower with a tent of a roof
    russian(K, S) {
      const b = [-6, 6, -16, -4],
        t = [-2.6, 2.6, -3.6, 1.6];
      foot(K, [-6, 6, -16, 1.6]);
      walls(K, b, Y0, 11, WHITE);
      band(K, b, 10.6, 0.5, WHITE, 0.2);
      for (const f of 'flr')
        face(K, b, f, wd =>
          row(-wd / 2 + 1, wd / 2 - 1, 3, x => win(K, x, 3.5, 1, 4.5, { arch: 'round', frame: 0xd9d6cc }))
        );
      K.ink(0x6f7a76).slab(b[0] - 0.3, b[1] + 0.3, 11, 11.3, b[2] - 0.3, b[3] + 0.3);
      for (const [x, z, r] of [
        [0, -10, 2.2],
        [-3.8, -13.8, 1.2],
        [3.8, -13.8, 1.2],
        [-3.8, -6.2, 1.2],
        [3.8, -6.2, 1.2],
      ]) {
        K.ink(WHITE).cyl([x, 11.3, z], [x, 11.3 + r * 2.2, z], r * 0.72, r * 0.72, 8, false);
        B.turned(K, x, z, 11.3 + r * 2.2, P.onion(r, r * 2.4), 10, 'wall');
        cross(K, x, 11.3 + r * 4.5, z, r * 0.9);
      }
      B.tower(K, S, t, Y0, 17, { wall: WHITE, belfry: 3, head: { kind: 'spire', h: 9, ink: 0x4f7a5a, finial: false } });
      cross(K, 0, 25.8, -1, 1.8);
      face(K, t, 'f', () => door(K, 0, Y0, 1.8, 3, { arch: 'round', col: 0x5a4634, frame: 0xd9d6cc }));
      return 18;
    },
    // a church of brick: a nave under a steep roof, a tall tower with a spire at its west end
    northern(K, S) {
      const bk = [0x9a4f3a, 0.3, RIB.y, 0.35],
        t = [-3, 3, -5, 1];
      nave(K, [-5.5, 5.5, -27, -5], 10, bk, slates(0x3f434a), { rh: 7, arch: 'pointed', trim: 0xc9b790, bays: 5 });
      foot(K, t);
      B.tower(K, S, t, Y0, 24, {
        wall: bk,
        belfry: 4,
        arch: 'pointed',
        clock: 15,
        head: { kind: 'spire', h: 20, ink: 0x4f7a6a, finial: false },
      });
      cross(K, 0, 43.9, -2, 2);
      face(K, t, 'f', () => door(K, 0, Y0, 2, 3.6, { arch: 'pointed', col: 0x3a2f28, frame: 0xc9b790, fw: 0.2 }));
      return 16;
    },
    // a church of stucco: a low dome over the crossing, a bell tower standing by it
    mediterranean(K, S) {
      const st = 0xf2e8d2,
        t = [7, 11, -8, -4];
      nave(K, [-5.5, 5.5, -22, 0], 9, 'wall', tiles(0xb5563a, 'z'), { rh: 2.6, rose: true, trim: st });
      K.ink(st).cyl([0, 10, -15], [0, 13.5, -15], 4, 4, 12, false);
      B.turned(K, 0, -15, 13.5, P.dome(4.2, 3.6), 12, 0xb5563a);
      cross(K, 0, 17, -15, 1.4);
      foot(K, t);
      B.tower(K, S, t, Y0, 22, {
        wall: 'wall',
        belfry: 3.4,
        head: { kind: 'pyramid', h: 3, ink: 0xb5563a, finial: false },
      });
      cross(K, 9, 25.2, -6, 1.4);
      return 26;
    },
    // a white church of boards: a steeple over its door
    american(K, S) {
      const wd = boards(0xf0eee4),
        t = [-2, 2, -4, 0.4];
      nave(K, [-5, 5, -22, -1], 7, wd, slates(0x4a4541), { rh: 4.5, trim: 0xd9d6cc });
      foot(K, t);
      B.tower(K, S, t, Y0, 13, { wall: wd, belfry: 2.4, head: { kind: 'spire', h: 9, ink: 0x4a4541, finial: false } });
      cross(K, 0, 21.9, -1.8, 1.2);
      face(K, t, 'f', () => door(K, 0, Y0, 1.8, 2.8, { col: 0x8a3a2a, frame: 0xd9d6cc }));
      return 14;
    },
    // a church with two towers to the plaza, a curved gable between them
    latin(K, S) {
      const st = 0xf6f2e6;
      nave(K, [-5, 5, -24, 0], 11, 'wall', tiles(0xb5563a, 'z'), { rh: 3, rose: true, trim: st });
      for (const s of [-1, 1]) {
        const t = [s * 7.5 - 2.5, s * 7.5 + 2.5, -5, 0.6];
        foot(K, t);
        B.tower(K, S, t, Y0, 17, { wall: 'wall', belfry: 3, head: { kind: 'dome', h: 2.6, ink: st, finial: false } });
        band(K, t, 11, 0.4, st, 0.15);
        cross(K, s * 7.5, 19.7, -2.2, 1.3);
      }
      return 24;
    },
    // a pagoda: five storeys, each a little smaller, a sweeping roof over each
    chinese(K) {
      foot(K, [-6, 6, -12, 0]);
      let y = Y0;
      for (let i = 0; i < 5; i++) {
        const r = 4.6 - i * 0.7,
          b = [-r, r, -6 - r, -6 + r];
        walls(K, b, y, y + 4.4, i ? 0xa8322a : 0x8a8c88);
        for (const f of 'flr') face(K, b, f, () => K.ink(0x2a2622, KIND.dark).rect(-0.7, y + 0.9, 0.7, y + 3, 0.02));
        roof(K, b, y + 3.6, P.sweep(1.5, 0.3), [0x4f5f5c, 0.3, RIB.x, 0.85], { ov: 1.7, crease: 30 });
        y += 4.4;
      }
      finial(K, 0, y + 0.6, -6, 4);
      return 16;
    },
    // a shrine: a gate of two posts and two beams before a hall under a great roof
    japanese(K) {
      const b = [-6, 6, -18, -7],
        red = 0xb2402a;
      foot(K, b, 1);
      walls(K, b, Y0 + 0.8, 5.2, 0xe9e4d6);
      K.ink(0x5a4636);
      row(b[0], b[1], 6, x => K.slab(x - 0.14, x + 0.14, Y0 + 0.8, 5.2, b[3], b[3] + 0.2, { skip: '-y+y' }));
      K.slab(b[0] - 0.6, b[1] + 0.6, Y0, Y0 + 0.8, b[2] - 0.6, b[3] + 0.8);
      roof(K, b, 5.2, P.sweep(5.5, 0.4), [0x4d5661, 0.3, RIB.x, 0.8], { ov: 2.2, crease: 30 });
      face(K, b, 'f', () => K.ink(0x2a2622, KIND.dark).rect(-1.3, Y0 + 0.8, 1.3, 4, 0.03));
      K.ink(red);
      for (const s of [-1, 1]) K.cyl([s * 2.6, 0.05, 0], [s * 2.4, 6.2, 0], 0.3, 0.26, 8, false);
      K.slab(-4.2, 4.2, 6.2, 6.7, -0.3, 0.3, { t: [-0.4, 0] });
      K.slab(-3.2, 3.2, 4.9, 5.25, -0.2, 0.2);
      K.ink(DARK).slab(-4.7, 4.7, 6.7, 6.9, -0.4, 0.4);
      return 18;
    },
    // a temple: a tower that rises in steps to a crown over the shrine, a hall with a flat roof before it
    indian(K) {
      const b = [-5, 5, -9, 0],
        st = 0xead4a8;
      foot(K, [-5, 5, -19, 0]);
      walls(K, b, Y0, 5, st);
      B.parapet(K, b, 5, 0.6, st, 0x7a2f2a);
      face(K, b, 'f', () => {
        door(K, 0, Y0, 1.8, 3.2, { arch: 'pointed', col: 0x5a3a2a, frame: 0x7a2f2a });
        for (const s of [-1, 1]) win(K, s * 3, 1.4, 1, 2.2, { arch: 'pointed', frame: 0x7a2f2a });
      });
      B.turned(
        K,
        0,
        -14,
        Y0,
        [
          [6.6, 0],
          [6.6, 5],
          [5.6, 5.2],
          [5.2, 9],
          [4.4, 9.2],
          [3.9, 13],
          [3.2, 13.2],
          [2.6, 17],
          [1.9, 17.2],
          [1.3, 20],
        ],
        4,
        'wall',
        { facet: true, caps: 'none', turn: Math.PI / 4 }
      );
      B.turned(
        K,
        0,
        -14,
        20,
        [
          [1.7, 0],
          [1.9, 0.5],
          [1.5, 1.1],
          [0.4, 1.5],
        ],
        10,
        0xd8b23a,
        { caps: 'back' }
      );
      finial(K, 0, 21.4, -14, 2.2);
      return 16;
    },
    // a mosque: a prayer hall under a dome, a court before it, a minaret
    arabian(K) {
      const b = [-8, 8, -18, -2],
        st = 0xf2ede0;
      foot(K, [-8, 13, -18, 0]);
      walls(K, b, Y0, 8, 'wall');
      B.parapet(K, b, 8, 0.5, 'wall', st);
      B.merlons(K, b, 8.6, st, { point: true });
      face(K, b, 'f', wd => {
        door(K, 0, Y0, 2.2, 4.4, { arch: 'pointed', col: 0x5a3a2a, frame: st, fw: 0.2 });
        row(-wd / 2 + 0.6, wd / 2 - 0.6, 4, (x, i) =>
          i === 1 || i === 2 ? 0 : win(K, x, 2, 1.1, 3.4, { arch: 'pointed', frame: st })
        );
      });
      K.ink(st).cyl([0, 8.1, -10], [0, 10.6, -10], 5, 5, 12, false);
      B.turned(K, 0, -10, 10.6, P.dome(5.2, 5), 14, 0x2f9a98);
      finial(K, 0, 15.5, -10, 1.8);
      // the minaret: a shaft, a gallery, a lantern under a point
      B.turned(
        K,
        10.6,
        -3.5,
        Y0,
        [
          [1.5, 0],
          [1.2, 2],
          [1.05, 19],
          [1.7, 19.6],
          [1.7, 20.6],
          [0.8, 20.6],
          [0.75, 24],
        ],
        8,
        st,
        { caps: 'none' }
      );
      B.turned(K, 10.6, -3.5, 24.2, P.cone(1, 3.4), 8, 0x2f9a98);
      finial(K, 10.6, 27.5, -3.5, 1.4);
      return 26;
    },
    // a church of plastered block under corrugated iron, a small bell tower by its door
    african(K, S) {
      const t = [4, 7, -3, 0];
      nave(K, [-4.5, 4.5, -19, -1], 5.5, 0xe6dcc0, tiles(0x9a4a3a, 'z', 0.2, 0.9), {
        rh: 3.2,
        bays: 4,
        trim: 0xf0eee4,
      });
      foot(K, t);
      B.tower(K, S, t, Y0, 9, {
        wall: 0xe6dcc0,
        belfry: 2,
        head: { kind: 'pyramid', h: 2.4, ink: 0x9a4a3a, finial: false },
      });
      cross(K, 5.5, 11.5, -1.5, 1.1);
      return 18;
    },
    // a dome of ribbed turquoise on a high drum behind a portal of tiles, a turret each side of that
    turan(K) {
      const b = [-10, 10, -21, -3],
        br = 0xdcc596,
        T = B.TILE;
      foot(K, [-10, 10, -21, 0.4]);
      walls(K, b, Y0, 8.4, [br, 0.3, RIB.y, 0.25]);
      B.parapet(K, b, 8.4, 0.5, br, T.pale);
      for (const f of 'flr')
        face(K, b, f, wd => {
          B.frieze(K, -wd / 2, wd / 2, 7.2, 8.1);
          row(-wd / 2 + 0.4, wd / 2 - 0.4, f === 'f' ? 6 : 5, (x, i) => {
            if (f === 'f' && i > 0 && i < 5) return;
            win(K, x, 1.2, 1.5, 4.4, { arch: 'pointed', frame: T.turq, fw: 0.16, bars: [2, 5], barCol: T.pale });
          });
        });
      B.portal(K, 0.4, { w: 11.5, h: 14.6, ow: 6.4, oh: 10.8, d: 3.3, y0: Y0, wall: br });
      for (const s of [-1, 1]) B.turret(K, s * 6.6, -0.6, Y0, 16, 0.85, br);
      B.ribbed(K, 0, -12.4, 8.5, 5.4, 5, T.turq, { wall: br, wins: true, n: 18, m: 16 });
      return 24;
    },
    // a temple on two terraces: a hall with a porch of gilded gables, over it five tiers of upturned roofs, each
    // smaller than the one below, that end in a spire; a small gilded bell of a shrine at each front corner
    tropical(K) {
      const GOLD = 0xdca936,
        RED = 0x9a3424,
        W = 0xf4eede,
        cz = -11;
      K.ink(0xcfc7b4).slab(-10, 10, 0, 1.1, -21, -0.6, { skip: '-y' });
      K.ink(W).slab(-8.4, 8.4, 1.1, 2.2, -19.4, -2.2, { skip: '-y' });
      band(K, [-8.4, 8.4, -19.4, -2.2], 2.05, 0.18, GOLD, 0.08);
      K.ink(0xd8d2c2).quadO([-8.2, 2.25, -2.4], [8.2, 2.25, -2.4], [8.2, 2.25, -19.2], [-8.2, 2.25, -19.2], [0, 1, 0]);
      K.lampInk(0xffd890, LAMP.night, 1.6);
      for (const [x, z] of [
        [-4.6, -2.9],
        [4.6, -2.9],
        [7.7, -8],
        [7.7, -14],
      ])
        K.slab(x - 0.16, x + 0.16, 2.25, 2.75, z - 0.16, z + 0.16, { t: [0.05, 0.05], skip: '-y' });
      // the stair between its two walls
      B.steps(K, -1.7, 1.7, -2.4, 0, 2.2, 0xd8d2c2);
      for (const s of [-1, 1])
        K.ink(W).prism(
          [
            [0, -2.4],
            [2.8, -2.4],
            [2.8, -2.0],
            [0.7, 1.4],
            [0, 1.4],
          ],
          s * 1.95 - 0.22,
          s * 1.95 + 0.22
        );
      // the hall: tall windows in gold, a red pillar at each corner
      const b = [-5, 5, cz - 5, cz + 5];
      walls(K, b, 2.2, 7, W);
      band(K, b, 2.2, 0.5, RED, 0.06);
      for (const f of 'flr')
        face(K, b, f, wd => {
          row(-wd / 2 + 0.4, wd / 2 - 0.4, 5, (x, i) => {
            if (f !== 'f' || Math.abs(i - 2) > 1) win(K, x, 3.4, 0.85, 2.4, { arch: 'pointed', frame: GOLD, fw: 0.16 });
          });
          K.ink(RED);
          for (const x of [-wd / 2 + 0.35, wd / 2 - 0.35])
            K.slab(x - 0.22, x + 0.22, 2.2, 7, 0, 0.3, { skip: '-y-z+y' });
        });
      let q = b,
        y = 6.9;
      [2.3, 2.0, 1.75, 1.5, 1.3].forEach((h, i) => {
        const t = B.tier(K, q, y, h, i < 2 ? [0xa8412a, 0.36, RIB.x, 0.7] : [0xc8892c, 0.36, RIB.x, 0.7], {
          ov: 1.7 - 0.24 * i,
          up: 0.85 - 0.1 * i,
          k: 0.52,
          edge: GOLD,
          horn: GOLD,
        });
        q = [t.b[0] + 0.12, t.b[1] - 0.12, t.b[2] + 0.12, t.b[3] - 0.12];
        const y1 = t.y + 1.25 - 0.1 * i;
        walls(K, q, t.y - 0.5, y1, RED);
        band(K, q, y1 - 0.34, 0.3, GOLD, 0.06);
        for (const f of 'flr')
          face(K, q, f, wd => K.ink(GOLD).rect(-wd * 0.16, t.y - 0.05, wd * 0.16, y1 - 0.42, 0.02));
        y = y1 - 0.05;
      });
      const r = (q[1] - q[0]) / 2;
      B.turned(
        K,
        0,
        cz,
        y,
        [
          [r * 1.5, 0],
          [r * 1.25, 0.5],
          [r * 0.8, 1.1],
          [r * 0.95, 1.5],
          [r * 0.55, 2.1],
          [r * 0.42, 3.2],
          [r * 0.2, 5],
          [0.05, 8],
        ],
        8,
        GOLD
      );
      // the porch: two gables of gold, one before and under the other, horns on their points
      for (const [hw, z0, z1, yp, h] of [
        [3.0, cz + 2, -4.2, 6.5, 3.6],
        [2.3, cz + 3, -3.0, 5.6, 3.0],
      ]) {
        roof(K, [-hw, hw, z0, z1], yp, P.bell(h, 0.4), [0xa8412a, 0.36, RIB.z, 0.7], {
          gable: true,
          ridge: 'z',
          wall: GOLD,
          ov: 0.6,
          ovg: 0.2,
        });
        K.ink(0xf0c04a);
        for (const s of [-1, 1]) {
          const e = [s * (hw + 0.6), yp, z1 + 0.24],
            m = [s * (hw + 0.6) * 0.6, yp + h * 0.16 + 0.06, z1 + 0.24];
          bar(K, e, m, 0.14, 0.24);
          bar(K, m, [0, yp + h + 0.12, z1 + 0.24], 0.14, 0.24);
          bar(K, e, [e[0] + s * 0.4, yp + 0.65, z1 + 0.24], 0.12, 0.16);
        }
        bar(K, [0, yp + h, z1 + 0.2], [0, yp + h + 1.2, z1 + 0.5], 0.12, 0.12);
        K.ink(RED);
        for (const s of [-1, 1])
          K.cyl([s * (hw - 0.3), 2.2, z1 - 0.25], [s * (hw - 0.3), yp, z1 - 0.25], 0.2, 0.17, 8, false);
      }
      face(K, b, 'f', () => {
        door(K, 0, 2.2, 1.7, 3.0, { arch: 'pointed', col: 0x6a2418, frame: GOLD, fw: 0.22 });
        for (const s of [-1, 1]) win(K, s * 1.85, 3.2, 0.7, 2.0, { arch: 'pointed', frame: GOLD, fw: 0.14 });
      });
      for (const s of [-1, 1]) {
        K.ink(W).slab(s * 7 - 1.2, s * 7 + 1.2, 2.2, 2.8, -4.8, -2.6, { skip: '-y' });
        B.turned(
          K,
          s * 7,
          -3.7,
          2.8,
          [
            [1.05, 0],
            [1.0, 0.35],
            [0.8, 0.5],
            [0.72, 1.3],
            [0.35, 1.75],
            [0.3, 2.1],
            [0.02, 4.2],
          ],
          10,
          GOLD
        );
      }
      return 24;
    },
    // a church of the old gold towns: white walls, all that frames them in ochre; two towers under bulbs, a gable of
    // scrolls between them, two tall palms before it
    brazilian(K, S) {
      const O = 0xdcb05e,
        R = { ...S, rule: { ...S.rule, wall: WHITE, trim: O } },
        b = [-6, 6, -4.4, 0],
        yt = 12.6,
        w = { arch: 'segment', frame: O, fw: 0.2, bars: [2, 4], barCol: 0x8fa9a4, sill: O };
      nave(K, [-5.6, 5.6, -29, -4.4], 10.6, WHITE, tiles(0xb5563a, 'z'), { rh: 3, arch: 'segment', trim: O, bays: 5 });
      foot(K, [-11, 11, -5.4, 0.3], 0.5);
      walls(K, b, Y0, yt, WHITE);
      band(K, b, Y0, 0.9, O, 0.08);
      band(K, b, 6.9, 0.3, O, 0.14);
      band(K, b, yt - 0.35, 0.5, O, 0.3);
      K.ink(O);
      for (const x of [-5.6, -2.5, 2.5, 5.6]) K.slab(x - 0.28, x + 0.28, Y0, yt - 0.3, 0, 0.16, { skip: '-y-z' });
      door(K, 0, Y0 + 0.2, 2.4, 4.2, { arch: 'round', col: 0x2f5a48, frame: O, fw: 0.36 });
      for (const s of [-1, 1]) {
        door(K, s * 4.05, Y0, 1.5, 3.3, { arch: 'segment', col: 0x2f5a48, frame: O, fw: 0.2 });
        win(K, s * 4.05, 8, 1.2, 2.5, w);
      }
      win(K, 0, 7.9, 1.6, 3, { ...w, pediment: O });
      // the gable: an outline of scrolls, its edge in ochre, a round window, the cross
      const side = [
          [6.1, yt + 0.1],
          [5.9, yt + 1],
          [4.9, yt + 1.3],
          [4, yt + 2.3],
          [3.6, yt + 3.5],
          [2.6, yt + 3.8],
          [1.9, yt + 4.9],
          [0.9, yt + 5.6],
        ],
        rim = [...side, ...side.map(([x, y]) => [-x, y]).reverse()];
      K.ink(WHITE).plate(rim, -1.4, -0.1);
      K.ink(O);
      for (let i = 0; i < rim.length - 1; i++) bar(K, [...rim[i], -0.4], [...rim[i + 1], -0.4], 0.34, 0.8);
      K.circ(0, yt + 2.4, 1.15, -0.06, 14);
      K.glass(GLASS.room, yt + 1.6).circ(0, yt + 2.4, 0.85, -0.04, 14);
      cross(K, 0, yt + 5.7, -0.7, 2);
      for (const s of [-1, 1]) {
        const t = [s * 8.4 - 2.4, s * 8.4 + 2.4, -5.2, -0.4],
          [cx, cz] = [s * 8.4, -2.8];
        B.tower(K, R, t, Y0, 18.4, { wall: WHITE, belfry: 3, clock: s < 0 ? 11 : 0, head: { kind: 'slab', ink: O } });
        corners(K, t, Y0, 18.2, O, 0.42, 0.08);
        band(K, t, Y0, 0.9, O, 0.06);
        band(K, t, 6.9, 0.3, O, 0.12);
        face(K, t, 'f', () => win(K, 0, 3, 1, 2.2, w));
        B.turned(
          K,
          cx,
          cz,
          18.6,
          [
            [2.5, 0],
            [2.45, 0.7],
            [2.05, 1.7],
            [1.25, 2.6],
            [0.8, 3.3],
            [0.86, 3.8],
            [0.55, 4.5],
            [0, 5.3],
          ],
          10,
          0xf4f0e6
        );
        K.ink(O);
        for (const a of [-1, 1])
          for (const c of [-1, 1])
            K.cyl([cx + a * 2.2, 18.6, cz + c * 2.2], [cx + a * 2.2, 20.3, cz + c * 2.2], 0.26, 0.02, 4, false);
        cross(K, cx, 23.8, cz, 1.5);
        royal(K, s * 13, 0.6, 13.5);
      }
      B.steps(K, -5.5, 5.5, 0.3, 0, Y0 + 0.02, 0xb4aea0);
      return 34;
    },
    // a parish church of grey stone, lying along the line: a square tower with battlements and a pinnacle at every
    // corner, a nave over an aisle with buttresses, a porch, the chancel; yews and gravestones behind a low wall
    british(K) {
      const st = [0xaaa595, 0.32, RIB.y, 0.1],
        pale = 0xc6c0ae,
        lead = [0x6b727a, 0.9, RIB.x, 0.3],
        g = { arch: 'pointed', frame: pale, fw: 0.16 },
        n = [-9, 10, -14, -5], // the nave
        c = [10, 17.5, -13, -6], // the chancel
        p = [-8.5, -5.1, 0, 3], // the porch
        t = [-15.8, -9, -12.9, -6.1], // the tower
        H = 17.4;
      foot(K, [-9, 10, -14, 0]);
      foot(K, c);
      foot(K, p);
      foot(K, t, 0.5);
      walls(K, n, Y0, 8.6, st);
      roof(K, n, 8.6, P.gable(3.2), lead, { gable: true, ridge: 'x', wall: st, ov: 0.25, ovg: 0.1 });
      face(K, n, 'f', wd => row(-wd / 2, wd / 2, 6, x => win(K, x, 6.85, 0.9, 1.3, g)));
      // the aisle under its lean-to
      B.ink(K, st).prism(
        [
          [Y0, 0],
          [4.6, 0],
          [6.2, -5],
          [Y0, -5],
        ],
        -9,
        10
      );
      B.ink(K, lead).prism(
        [
          [4.55, 0.35],
          [4.72, 0.35],
          [6.38, -5],
          [6.2, -5],
        ],
        -9.2,
        10.2
      );
      for (let i = 0; i < 6; i++) {
        const x = -8.6 + i * 3.64;
        B.ink(K, st).slab(x - 0.3, x + 0.3, Y0, 3.9, 0, 0.8, { skip: '-y-z', t: [0, 0.35] });
        if (i && i < 5) win(K, x + 1.82, 1.5, 1.5, 2.5, { ...g, bars: [2, 1], barCol: pale });
      }
      walls(K, p, Y0, 2.6, st);
      roof(K, p, 2.6, P.gable(1.9), lead, { gable: true, ridge: 'z', wall: st, ov: 0.2, ovg: 0.1 });
      face(K, p, 'f', () => door(K, 0, Y0, 1.7, 2.7, { arch: 'pointed', col: 0x3a2f28, frame: pale, fw: 0.2 }));
      cross(K, -6.8, 4.4, 2.9, 0.8);
      // the chancel: lower, a great window in its end
      walls(K, c, Y0, 6, st);
      roof(K, c, 6, P.gable(3), lead, { gable: true, ridge: 'x', wall: st, ov: 0.25, ovg: 0.1 });
      face(K, c, 'f', wd => row(-wd / 2 + 0.6, wd / 2 - 0.6, 3, x => win(K, x, 2, 1, 2.9, g)));
      face(K, c, 'r', () => win(K, 0, 1.8, 2.8, 4.6, { ...g, bars: [3, 1], barCol: pale }));
      cross(K, 17.5, 8.9, -9.5, 1.1);
      // the tower
      walls(K, t, Y0, H, st);
      for (const y of [Y0, 5.6, 11.2, H - 0.25]) band(K, t, y, 0.28, pale, 0.12);
      for (const f of 'flr')
        face(K, t, f, wd => {
          B.ink(K, st);
          for (const s of [-1, 1])
            for (const [y0, y1, out] of [
              [Y0, 5.6, 0.7],
              [5.6, 11.2, 0.45],
            ])
              K.slab(s * (wd / 2 - 0.45) - 0.4, s * (wd / 2 - 0.45) + 0.4, y0, y1, 0, out, {
                skip: '-y-z',
                t: [0, 0.18],
              });
          // the bells behind louvres, the battlements
          for (const s of [-1, 1]) {
            K.ink(pale).poly(B.outline(s * 0.95, 12.4, 1.15, 3.6, 'pointed', 0.16), 0.02);
            K.ribs(0x4a463e, 0.3, RIB.y, 0.9).poly(B.outline(s * 0.95, 12.4, 1.15, 3.6, 'pointed'), 0.034);
          }
          B.ink(K, st).slab(-wd / 2 - 0.12, wd / 2 + 0.12, H, H + 0.7, -0.3, 0.12, { skip: '-y' });
          row(-wd / 2 + 0.5, wd / 2 - 0.5, 4, x =>
            K.slab(x - 0.42, x + 0.42, H + 0.7, H + 1.45, -0.3, 0.12, { skip: '-y' })
          );
        });
      face(K, t, 'f', () => {
        win(K, 0, 6.2, 1.1, 2.3, g);
        B.clock(K, 0, 9.95, 0.95, 0.06);
      });
      K.ink(0x5f6468).slab(t[0] + 0.2, t[1] - 0.2, H, H + 0.12, t[2] + 0.2, t[3] - 0.2, { skip: '-y' });
      for (const x of [t[0], t[1]])
        for (const z of [t[2], t[3]]) {
          K.ink(pale).slab(x - 0.42, x + 0.42, H, H + 1.9, z - 0.42, z + 0.42, { skip: '-y' });
          B.turned(K, x, z, H + 1.9, P.cone(0.62, 1.9), 4, pale, { facet: true });
        }
      K.ink(0x8f9396, KIND.metal).cyl([-12.4, H, -9.5], [-12.4, H + 5, -9.5], 0.07, 0.04, 5, false);
      // the churchyard: its wall with a gap before the porch, stones, two yews
      B.ink(K, [0x948f80, 0.24, RIB.y, 0.25]);
      K.slab(-17.5, -8, 0, 0.95, 6.6, 7, { skip: '-y' });
      K.slab(-5.6, 18.5, 0, 0.95, 6.6, 7, { skip: '-y' });
      K.ink(0xa8a08c).quadO([-7.7, 0.04, 6.8], [-5.9, 0.04, 6.8], [-5.9, 0.04, 3], [-7.7, 0.04, 3], [0, 1, 0]);
      [-14.6, -12.7, -10.6, -2.4, 1.2, 3.4, 5.6, 12.4, 14.8].forEach((x, i) => {
        const z = 3 + ((i * 7) % 5) * 0.55;
        K.ink([0x8f8c82, 0xa9a596, 0x77756c][i % 3]);
        K.slab(x - 0.3, x + 0.3, 0, 0.8 + (i % 3) * 0.14, z - 0.06, z + 0.06, { skip: '-y' });
      });
      for (const [x, z, h] of [
        [9.4, 3.4, 4.6],
        [17, 0.4, 5.6],
      ]) {
        K.ink(0x4a3c30).cyl([x, 0, z], [x, 1.2, z], 0.24, 0.2, 5, false);
        K.leaf(0x33522e);
        B.turned(
          K,
          x,
          z,
          0.9,
          [
            [0.9, 0],
            [h * 0.34, h * 0.28],
            [h * 0.28, h * 0.62],
            [0, h],
          ],
          7,
          null
        );
      }
      return 38;
    },
  };

  /* ---------- the styles' tables: (S) → { kind: (K) → width } ---------- */
  const TABLE = {
    russian: S => {
      const carved = { frame: WHITE, fw: 0.13, bars: [2, 2], sill: WHITE, pediment: WHITE },
        iron = tiles(0x6f7477, 'x', 0.5, 0.5),
        pan = panel(0xc9c7be);
      return {
        // of boards in colour, carved white frames round the windows, a picket fence
        'house-a': K =>
          house(K, {
            w: 7.5,
            d: 6,
            wall: boards('wall'),
            corner: true,
            plinth: 0x8a8a84,
            win: carved,
            roof: { prof: P.gable(2.6), ink: iron, gable: true, ridge: 'x' },
            chimney: [1.5, -3],
            fence: WHITE,
            bays: 3,
            doorAt: 9,
          }),
        // the same with a porch at its end and a gable to the street
        'house-b': K =>
          house(K, {
            w: 6.5,
            d: 8,
            wall: boards('wall'),
            corner: true,
            plinth: 0x8a8a84,
            win: carved,
            roof: { prof: P.gable(3), ink: tiles(0x8a4a3a, 'z', 0.5, 0.5), gable: true, ridge: 'z' },
            chimney: [-1.2, -4],
            fence: 0x8a7a62,
            bays: 3,
            doorAt: 9,
            extra: (K2, b, yt) => face(K2, b, 'f', () => win(K2, 0, yt + 0.5, 0.9, 1, { frame: WHITE, off: GABLE })),
          }),
        // a cottage of brick, two storeys
        'house-c': K =>
          house(K, {
            w: 9,
            d: 8,
            n: 2,
            wall: [0xb8785a, 0.25, RIB.y, 0.35],
            win: { frame: WHITE, fw: 0.08 },
            roof: { prof: P.gable(3), ink: tiles(0x8a3a2a, 'x', 0.4, 0.6), ridge: 'x' },
            fence: 0x9a9890,
            fenceH: 1.8,
            porch: { d: 1.8, in: 2.8, n: 2 },
          }),
        'block-low': K => flats(K, S, { w: 46, d: 12, n: 5, over: pan, balc: 1, doors: [2, 6, 10] }),
        'block-mid': K => flats(K, S, { w: 52, d: 12, n: 9, over: pan, balc: 2, doors: [3, 8, 12], top: 'boxes' }),
        'block-high': K =>
          flats(K, S, { w: 22, d: 16, n: 16, over: panel(0xdedcd4, { ww: 1.5 }), balc: 1, top: 'boxes' }),
        shop: K => shops(K, S),
        tower: K => tower(K, S, { w: 26, d: 22, floors: 26, form: 'step' }),
      };
    },
    northern: S => {
      const R = S.rule,
        tile = c => tiles(0x8a4a3a, c, 0.3, 0.7),
        w = { frame: WHITE, fw: 0.08, bars: [2, 2] };
      return {
        // of brick under a steep roof of tiles, its gable to the street
        'house-a': K =>
          house(K, {
            w: 7,
            d: 9,
            n: 2,
            storey: 2.8,
            wall: [0x9a4f3a, 0.3, RIB.y, 0.35],
            win: w,
            roof: { prof: P.gable(4.6), ink: tile('z'), gable: true, ridge: 'z', ov: 0.3 },
            chimney: [2, -5, 4.4],
            fence: 0x3f6b52,
            extra: (K2, b, yt) => face(K2, b, 'f', () => win(K2, 0, yt + 0.9, 0.9, 1.2, { ...w, off: GABLE })),
          }),
        // a timber frame: dark beams on white
        'house-b': K =>
          house(K, {
            w: 8,
            d: 7.5,
            n: 2,
            storey: 2.7,
            wall: 0xeee8d8,
            corner: true,
            trim: 0x4a3628,
            win: { frame: 0x4a3628, fw: 0.1, bars: [2, 2], barCol: 0x4a3628 },
            roof: { prof: P.gable(4.2), ink: tile('x'), gable: true, ridge: 'x', ov: 0.4 },
            chimney: [-2, -3.5, 4],
            extra: (K2, b, yt) => {
              K2.ink(0x4a3628);
              for (const y of [Y0 + 2.7, yt - 0.14])
                K2.slab(b[0] - 0.03, b[1] + 0.03, y - 0.1, y + 0.1, b[3], b[3] + 0.04);
              for (const x of [-2.7, 2.7]) bar(K2, [x - 1.1, Y0 + 2.8, 0.03], [x + 1.1, yt - 0.2, 0.03], 0.04, 0.16);
            },
          }),
        // a terrace: four narrow houses in a row, a door and a bay to each
        'house-c': K =>
          house(K, {
            w: 20,
            d: 9,
            n: 2,
            storey: 3,
            wall: 'wall',
            win: { frame: WHITE, fw: 0.1, bars: [2, 2], sill: WHITE },
            bays: 8,
            doorAt: 9,
            roof: { prof: P.gable(3.6), ink: slates(0x3f434a), gable: true, ridge: 'x', ov: 0.3 },
            extra: (K2, b, yt) => {
              for (const x of [-7.5, -2.5, 2.5, 7.5]) {
                face(K2, b, 'f', () =>
                  door(K2, x - 1.25, Y0, 0.95, 2.1, { col: 0x2f4f3f, frame: WHITE, fw: 0.08, leaves: 1, off: 0.03 })
                );
                B.chimney(K2, x + 2.4, -4.5, yt + 1.2, yt + 4.6, 0.6, 0x8a4a3a);
              }
            },
          }),
        'block-low': K => flats(K, S, { w: 30, d: 12, n: 4, doors: [2, 7] }),
        'block-mid': K =>
          flats(K, S, {
            w: 34,
            d: 13,
            n: 6,
            over: { wall: 'wall', base: [0xb9a888, 0.5, RIB.y, 0.4], ...plain(R) },
            doors: [3, 8],
          }),
        'block-high': K =>
          flats(K, S, { w: 40, d: 13, n: 12, over: panel(0xd9d6cc, { frame: 0x55595c }), balc: 1, top: 'boxes' }),
        shop: K => shops(K, S, { walls: ['wall', [0x9a4f3a, 0.3, RIB.y, 0.35], 'wall*0.85'], n: [3, 3, 2] }),
        tower: K => tower(K, S, { w: 24, d: 24, floors: 30, form: 'slab', mast: 16 }),
      };
    },
    mediterranean: S => {
      const R = S.rule,
        G = 0x3f6b52,
        w = { frame: 0xf4ead6, fw: 0.08, shutters: G },
        tile = (c, h = 1.5) => ({ prof: P.gable(h), ink: tiles(0xb5563a, c, 0.32, 0.75), ov: 0.7 }),
        cypress = (K, x, z) => {
          K.ink(0x4a3c30).cyl([x, 0, z], [x, 1.2, z], 0.14, 0.12, 5, false);
          B.turned(
            K,
            x,
            z,
            1,
            [
              [0.5, 0],
              [0.9, 1.5],
              [0.7, 5],
              [0, 8.5],
            ],
            7,
            0x2f5a3a,
            { caps: 'back' }
          );
        };
      return {
        // of stucco under a low hipped roof of red tile, shutters to the windows
        'house-a': K =>
          house(K, { w: 9, d: 7.5, wall: 'wall', win: w, roof: tile('x'), extra: K2 => cypress(K2, 6, -2) }),
        // two storeys, a balcony over the door
        'house-b': K =>
          house(K, {
            w: 8,
            d: 8,
            n: 2,
            storey: 3,
            wall: 'wall',
            win: w,
            roof: tile('x', 1.6),
            extra: (K2, b) => {
              K2.ink(0x2a2c2e, KIND.metal).slab(-2.2, 2.2, Y0 + 3, Y0 + 3.1, 0, 0.9);
              K2.ribs(0x2a2c2e, 0.14, RIB.x, 1).slab(-2.2, 2.2, Y0 + 3.1, Y0 + 3.95, 0.86, 0.9);
              void b;
            },
          }),
        // a villa: a loggia of three arches, a low tower at its corner
        'house-c': K =>
          house(K, {
            w: 13,
            d: 9,
            n: 2,
            storey: 3.1,
            wall: 'wall',
            win: w,
            roof: tile('x', 1.7),
            extra: (K2, b) => {
              B.arcade(K2, -6.5, 0.5, 2.4, Y0, Y0 + 3.3, 3, 'wall', { pw: 0.45, th: 0.4, ya: Y0 + 2.9 });
              K2.ink(0xb5563a).slab(-6.7, 0.7, Y0 + 3.3, Y0 + 3.45, 0, 2.5);
              B.tower(K2, S, [3.5, 6.5, -4, 0.02], Y0, 9.6, {
                wall: 'wall',
                belfry: 1.6,
                head: { kind: 'pyramid', h: 1.4, ink: 0xb5563a, finial: false },
              });
              cypress(K2, -8.3, -3);
              cypress(K2, -8.6, -6.5);
              void b;
            },
          }),
        'block-low': K => flats(K, S, { w: 26, d: 12, n: 3, over: { wall: 'wall' }, doors: [2, 6] }),
        'block-mid': K => flats(K, S, { w: 30, d: 13, n: 5, over: { wall: 'wall' }, balc: 1, doors: [2, 7] }),
        'block-high': K =>
          flats(K, S, {
            w: 28,
            d: 14,
            n: 9,
            over: { wall: 0xf2e8d2, ...plain(R), roof: { flat: true, h: 0.6 } },
            balc: 2,
            top: 'tanks',
          }),
        shop: K => shops(K, S, { n: [2, 2, 3] }),
        tower: K => tower(K, S, { w: 22, d: 22, floors: 22, form: 'slab', body: 0x8a8478, tint: 0x24383a }),
      };
    },
    american: S => {
      const R = S.rule,
        W = 0xf0eee4,
        w = { frame: W, fw: 0.1, bars: [2, 2], shutters: 0x2f4f3f },
        shingle = c => slates(0x4a4541, c),
        brick = [0x8f5240, 0.28, RIB.y, 0.35];
      return {
        // of clapboard, its gable to the street over a porch
        'house-a': K =>
          house(K, {
            w: 7.5,
            d: 10,
            n: 2,
            storey: 2.8,
            wall: boards('wall', 0.14),
            corner: true,
            trim: W,
            win: w,
            roof: { prof: P.gable(3.2), ink: shingle(), gable: true, ridge: 'z', ov: 0.4 },
            porch: { d: 2.4, col: 0x4a4541, post: W, n: 4 },
            chimney: [2.4, -6, 3.6],
          }),
        // a ranch house: long and low under a hipped roof, the garage at its end
        'house-b': K =>
          house(K, {
            w: 16,
            d: 8,
            wall: boards('wall', 0.14),
            trim: W,
            win: { frame: W, fw: 0.1 },
            ww: 1.6,
            bays: 5,
            doorAt: 2,
            roof: { prof: P.gable(1.9), ink: shingle(), ov: 0.7 },
            chimney: [-3, -4, 1.8],
            extra: (K2, b) =>
              face(K2, b, 'f', () => {
                K2.ink(0xd9d6cc).rect(4.9, Y0, 7.6, Y0 + 2.2, 0.03);
                K2.ribs(W, 0.4, RIB.y, 0.5).rect(5, Y0, 7.5, Y0 + 2.1, 0.04);
              }),
          }),
        // a foursquare: two storeys and a dormer, a porch across the front
        'house-c': K =>
          house(K, {
            w: 9.5,
            d: 9.5,
            n: 2,
            storey: 3,
            wall: boards('wall', 0.14),
            corner: true,
            trim: W,
            win: w,
            roof: { prof: P.gable(3), ink: shingle(), ov: 0.7 },
            porch: { d: 2.6, col: 0x4a4541, post: W, n: 5 },
            chimney: [-2.6, -5, 3.4],
            extra: (K2, b, yt) => {
              walls(K2, [-1.2, 1.2, -3.2, -0.6], yt + 0.3, yt + 1.9, boards('wall', 0.14));
              roof(K2, [-1.2, 1.2, -3.4, -0.6], yt + 1.9, P.gable(0.8), slates(0x4a4541), {
                gable: true,
                ridge: 'z',
                wall: W,
                ov: 0.2,
                ovg: 0.15,
              });
              K2.at(K2.frame(0, 0, -0.6), () => win(K2, 0, yt + 0.7, 1.2, 0.9, { frame: W }));
            },
          }),
        'block-low': K => flats(K, S, { w: 28, d: 13, n: 3, over: { roof: { flat: true, h: 0.8 } }, doors: [1, 6] }),
        'block-mid': K =>
          flats(K, S, { w: 28, d: 14, n: 6, over: { roof: { flat: true, h: 0.9 }, ...plain(R) }, top: 'tanks' }),
        'block-high': K =>
          flats(K, S, {
            w: 24,
            d: 18,
            n: 14,
            over: { wall: [0xb4a890, 0.6, RIB.y, 0.3], base: undefined, roof: { flat: true, h: 1 }, ...plain(R) },
            top: 'tanks',
          }),
        // the main street: fronts of brick with a cornice, awnings over the walk
        shop: K =>
          shops(K, S, {
            walls: [brick, [0xa8683f, 0.28, RIB.y, 0.35], [0x7a3f35, 0.28, RIB.y, 0.35]],
            roof: { flat: true, h: 1 },
            n: [2, 3, 2],
          }),
        tower: K => tower(K, S, { w: 28, d: 26, floors: 40, form: 'spire' }),
      };
    },
    latin: S => {
      const R = S.rule,
        t = 0xf6f2e6,
        w = { frame: t, fw: 0.1, bars: [2, 3], barCol: DARK },
        flat = { flat: true, h: 0.5, cope: t };
      return {
        // a cube of stucco in colour, a flat roof with its water tank
        'house-a': K =>
          house(K, { w: 7, d: 7, wall: 'wall', plinth: 'wall*0.7', win: w, wh: 1.5, roof: flat, tank: 0x2a2c2e }),
        // two storeys, a balcony the width of the front
        'house-b': K =>
          house(K, {
            w: 7,
            d: 8,
            n: 2,
            storey: 3.1,
            wall: 'wall',
            plinth: 'wall*0.7',
            win: w,
            wh: 1.6,
            roof: flat,
            tank: 0x3a6a9a,
            extra: K2 => {
              K2.ink(t).slab(-3.5, 3.5, Y0 + 3, Y0 + 3.14, 0, 1);
              K2.ribs(DARK, 0.16, RIB.x, 1).slab(-3.5, 3.5, Y0 + 3.14, Y0 + 4, 0.96, 1);
            },
          }),
        // a house under a low roof of tile, a porch on pillars along its front
        'house-c': K =>
          house(K, {
            w: 11,
            d: 7,
            wall: 'wall',
            plinth: 'wall*0.7',
            win: w,
            wh: 1.5,
            bays: 4,
            doorAt: 1,
            roof: { prof: P.gable(1.4), ink: tiles(0xb5563a, 'x', 0.32, 0.75), ov: 0.5 },
            porch: { d: 2.4, col: 0xb5563a, post: t, n: 5 },
          }),
        'block-low': K => flats(K, S, { w: 22, d: 11, n: 3, over: { wall: 'wall' }, top: 'tanks', doors: [1, 5] }),
        'block-mid': K =>
          flats(K, S, { w: 24, d: 12, n: 6, over: { wall: 'wall', ...plain(R) }, balc: 1, top: 'tanks' }),
        'block-high': K =>
          flats(K, S, { w: 22, d: 16, n: 12, over: { wall: 0xe6e0d0, ...plain(R) }, balc: 2, top: 'tanks' }),
        shop: K => shops(K, S, { n: [2, 2, 2] }),
        tower: K => tower(K, S, { w: 22, d: 22, floors: 24, form: 'step', body: 0x6a6258, tint: 0x203a38 }),
      };
    },
    chinese: S => {
      const R = S.rule,
        red = 0xa8322a,
        grey = [0x8a8c88, 0.22, RIB.y, 0.3],
        sweep = (h, c = 'x') => ({
          prof: P.sweep(h),
          ink: [0x4f5f5c, 0.3, c === 'x' ? RIB.x : RIB.z, 0.85],
          ov: 1,
          crease: 30,
          gable: false,
        }),
        w = { frame: red, fw: 0.07, bars: [3, 2], barCol: red },
        pan = panel(0xd6d2c8, { frame: 0x6a7a80 });
      return {
        // of grey brick under a sweeping roof of tile, a wall with a gate round its court
        'house-a': K =>
          house(K, {
            w: 10,
            d: 6,
            wall: grey,
            trim: 0xc9c5ba,
            win: w,
            ww: 1.6,
            wh: 1.2,
            door: red,
            roof: sweep(2),
            extra: K2 => {
              K2.ribs(0x8a8c88, 0.22, RIB.y, 0.3)
                .slab(-6, -1.2, 0, 2.2, 3.6, 3.9, { skip: '-y' })
                .slab(1.2, 6, 0, 2.2, 3.6, 3.9, { skip: '-y' });
              K2.ink(0x4f5f5c).slab(-6.1, -1.1, 2.2, 2.4, 3.5, 4).slab(1.1, 6.1, 2.2, 2.4, 3.5, 4);
              roof(K2, [-1.3, 1.3, 3.4, 4.1], 2.8, P.sweep(0.9), [0x4f5f5c, 0.3, RIB.x, 0.85], { ov: 0.5, crease: 30 });
              K2.ink(red);
              for (const s of [-1, 1]) K2.slab(s * 1.1 - 0.1, s * 1.1 + 0.1, 0, 2.8, 3.65, 3.85, { skip: '-y' });
            },
          }),
        // a shophouse: narrow, three storeys, the shop open to the street
        'house-b': K =>
          house(K, {
            w: 5,
            d: 12,
            n: 3,
            storey: 3.2,
            wall: 'wall',
            trim: 0xc9c5ba,
            win: w,
            ww: 1.5,
            wh: 1.3,
            bays: 2,
            doorAt: 9,
            roof: { flat: true, h: 0.8 },
            tank: 0x8f9396,
            extra: (K2, b) =>
              face(K2, b, 'f', () => {
                K2.ink(0x1b1a19, KIND.dark).rect(-2.1, Y0, 2.1, Y0 + 2.6, 0.03);
                B.board(K2, 0, Y0 + 2.95, 4.2, 0.5, red, 0xd8b23a, 0.05);
              }),
          }),
        // a new house in a village: three storeys of white tile, a railing round its roof
        'house-c': K =>
          house(K, {
            w: 9,
            d: 9,
            n: 3,
            storey: 3.2,
            wall: [0xe6e6e0, 0.3, RIB.y, 0.15],
            trim: 0xc9c5ba,
            win: { frame: 0x6a7a80, fw: 0.07 },
            ww: 1.8,
            wh: 1.4,
            door: 0x8a3a2a,
            roof: { flat: true, h: 0.9, cope: 0x8f9396 },
            tank: 0x8f9396,
          }),
        'block-low': K => flats(K, S, { w: 36, d: 12, n: 6, over: pan, balc: 1, doors: [2, 5, 8] }),
        'block-mid': K => flats(K, S, { w: 30, d: 14, n: 12, over: pan, balc: 2, top: 'boxes' }),
        // one of a forest of identical towers
        'block-high': K =>
          flats(K, S, {
            w: 24,
            d: 20,
            n: 26,
            over: panel(0xe0dcd0, { frame: 0x6a7a80, ww: 1.4 }),
            balc: 1,
            top: 'boxes',
            extra: (K2, b, yt) =>
              roof(K2, [b[0] + 4, b[1] - 4, b[2] + 4, b[3] - 4], yt + 2.3, P.sweep(2), [0x4f5f5c, 0.4, RIB.x, 0.7], {
                ov: 1.2,
                crease: 30,
              }),
          }),
        shop: K => shops(K, S, { n: [2, 3, 3], over: { roof: { flat: true, h: 0.7 }, ...plain(R) }, awn: 1 }),
        tower: K => tower(K, S, { w: 30, d: 28, floors: 44, form: 'step', tint: 0x1c3444 }),
      };
    },
    japanese: S => {
      const R = S.rule,
        tile = (h, c = 'x') => ({
          prof: P.bell(h, 0.35),
          ink: [0x4d5661, 0.3, c === 'x' ? RIB.x : RIB.z, 0.7],
          ov: 0.6,
        }),
        w = { frame: 0x5a5d60, fw: 0.06, bars: [2, 1], barCol: 0x5a5d60 },
        wood = [0x8a6f52, 0.14, RIB.x, 0.6];
      return {
        // small and close: two storeys under grey tile, the upper one set back over a little roof
        'house-a': K =>
          house(K, {
            w: 6.5,
            d: 7,
            wall: 'wall',
            trim: 0x5a5d60,
            win: w,
            ww: 1.5,
            wh: 1.1,
            door: 0x4a3c30,
            roof: tile(0.9),
            extra: (K2, b, yt) => {
              const u = [-2.4, 2.4, -6, -1.4];
              walls(K2, u, yt + 0.3, yt + 2.9, 'wall');
              face(K2, u, 'f', () => win(K2, 0, yt + 1.2, 2, 1, w));
              roof(K2, u, yt + 2.9, P.bell(1.5, 0.35), [0x4d5661, 0.3, RIB.x, 0.7], { ov: 0.6 });
            },
          }),
        // of dark boards, one storey, a veranda along it
        'house-b': K =>
          house(K, {
            w: 9,
            d: 6.5,
            wall: wood,
            trim: 0x4a3c30,
            win: { frame: 0xe9e4d6, fw: 0.06, bars: [3, 2], barCol: 0x4a3c30 },
            ww: 1.7,
            wh: 1.4,
            door: 0xe9e4d6,
            roof: tile(2.4),
            porch: { d: 1.5, col: 0x4d5661, post: 0x4a3c30, n: 5 },
          }),
        // two full storeys, a car port beside it
        'house-c': K =>
          house(K, {
            w: 7,
            d: 8,
            n: 2,
            storey: 2.7,
            wall: 'wall',
            trim: 0x5a5d60,
            win: w,
            ww: 1.6,
            wh: 1.1,
            door: 0x4a3c30,
            roof: tile(1.6),
            extra: K2 => {
              K2.ink(0x8f9396).slab(3.7, 6.6, 2.3, 2.4, -5.5, 0.2);
              K2.ink(0x5a5d60);
              for (const z of [-5.3, 0]) K2.slab(6.4, 6.5, 0, 2.3, z - 0.05, z + 0.05, { skip: '-y+y' });
            },
          }),
        'block-low': K => flats(K, S, { w: 22, d: 9, n: 3, balc: 1, doors: [1, 5] }),
        'block-mid': K => flats(K, S, { w: 26, d: 11, n: 7, over: plain(R), balc: 2, top: 'boxes' }),
        'block-high': K =>
          flats(K, S, {
            w: 20,
            d: 16,
            n: 14,
            over: { wall: [0xd9d4c8, 3.3, RIB.y, 0.2], ...plain(R) },
            balc: 1,
            top: 'boxes',
          }),
        shop: K => shops(K, S, { n: [2, 3, 2], awn: 2 }),
        tower: K => tower(K, S, { w: 24, d: 22, floors: 34, form: 'slab', body: 0x6a7078, mast: 20 }),
      };
    },
    indian: S => {
      const R = S.rule,
        t = 0x7a2f2a,
        w = { frame: WHITE, fw: 0.08, shutters: 0x3f6b52 },
        flat = { flat: true, h: 0.7, cope: WHITE },
        stair = K => {
          K.ink(0xb9b7ae);
          bar(K, [4.6, 0.3, -5.5], [4.6, 3.3, -0.8], 0.9, 0.2);
        };
      return {
        // of concrete in colour: a flat roof one climbs to by a stair at the side, the water tank on it
        'house-a': K =>
          house(K, {
            w: 7.5,
            d: 7,
            storey: 3.2,
            wall: 'wall',
            plinth: 'wall*0.7',
            win: w,
            wh: 1.4,
            door: 0x3f6b52,
            roof: flat,
            tank: 0x1c1d1f,
            extra: stair,
          }),
        // two storeys, a balcony with a parapet, the next storey begun
        'house-b': K =>
          house(K, {
            w: 7,
            d: 8,
            n: 2,
            storey: 3.2,
            wall: 'wall',
            plinth: 'wall*0.7',
            win: w,
            wh: 1.4,
            door: 0x3f6b52,
            roof: flat,
            tank: 0x1c1d1f,
            extra: (K2, b, yt) => {
              K2.ink('wall*1.1').slab(-3.5, 3.5, Y0 + 3.1, Y0 + 4.1, 0, 1.1, { skip: '-z' });
              K2.ink(0x8f9396, KIND.metal);
              for (const [x, z] of [
                [-3, -1],
                [3, -1],
                [-3, -7],
                [3, -7],
              ])
                K2.cyl([x, yt, z], [x, yt + 1.6, z], 0.04, 0.04, 3, false);
            },
          }),
        // a bungalow with a deep veranda under tile
        'house-c': K =>
          house(K, {
            w: 11,
            d: 7.5,
            storey: 3.4,
            wall: 'wall',
            plinth: t,
            win: w,
            wh: 1.6,
            bays: 4,
            door: 0x3f6b52,
            roof: { prof: P.gable(1.8), ink: tiles(0xa8553a, 'x', 0.32, 0.7), ov: 0.6 },
            porch: { d: 2.6, col: 0xa8553a, post: WHITE, n: 5 },
          }),
        'block-low': K =>
          flats(K, S, {
            w: 22,
            d: 11,
            n: 3,
            over: { wall: 'wall', trim: WHITE },
            balc: 1,
            top: 'tanks',
            doors: [1, 5],
          }),
        'block-mid': K =>
          flats(K, S, { w: 24, d: 12, n: 6, over: { wall: 'wall', trim: WHITE, ...plain(R) }, balc: 2, top: 'tanks' }),
        'block-high': K =>
          flats(K, S, {
            w: 22,
            d: 16,
            n: 14,
            over: { wall: 0xe6e0d0, trim: WHITE, ...plain(R) },
            balc: 1,
            top: 'tanks',
          }),
        // a bazaar: the shops open to the street under their boards
        shop: K => shops(K, S, { n: [2, 3, 2], awn: 3 }),
        tower: K => tower(K, S, { w: 22, d: 22, floors: 26, form: 'slab', body: 0x7a7468, tint: 0x24363c }),
      };
    },
    arabian: S => {
      const R = S.rule,
        st = 0xf2ede0,
        w = { arch: 'pointed', frame: st, fw: 0.08 },
        flat = { flat: true, h: 0.6, cope: st },
        palm = (K, x, z) => {
          K.ink(0x6a5236).cyl([x, 0.05, z], [x + 0.4, 6.5, z], 0.22, 0.16, 6, false);
          K.ink(0x4a7a3a);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU;
            bar(K, [x + 0.4, 6.5, z], [x + 0.4 + 2.6 * Math.cos(a), 5.9, z + 2.6 * Math.sin(a)], 0.7, 0.05);
          }
        };
      return {
        // a cube of whitewash with few windows, a palm by it
        'house-a': K =>
          house(K, {
            w: 7.5,
            d: 7.5,
            storey: 3.4,
            wall: 'wall',
            win: w,
            ww: 0.7,
            wh: 1.5,
            door: 0x3a6a8a,
            roof: flat,
            len: 15,
            extra: K2 => palm(K2, 5.6, -2),
          }),
        // two storeys round a court, a small dome over its stair
        'house-b': K =>
          house(K, {
            w: 9,
            d: 9,
            n: 2,
            storey: 3.2,
            wall: 'wall',
            win: w,
            ww: 0.7,
            wh: 1.5,
            door: 0x5a3a2a,
            roof: flat,
            extra: (K2, b, yt) => {
              walls(K2, [1.5, 4, -4, -1.5], yt, yt + 2.2, 'wall');
              B.turned(K2, 2.75, -2.75, yt + 2.2, P.dome(1.3, 1.1, 4), 10, st);
            },
          }),
        // of earth, its parapet in points, a wall round its yard
        'house-c': K =>
          house(K, {
            w: 10,
            d: 7,
            storey: 3.6,
            wall: 0xc9a878,
            trim: 0xe6d8b8,
            win: w,
            ww: 0.7,
            wh: 1.4,
            bays: 4,
            door: 0x5a3a2a,
            len: 17,
            roof: { flat: true, h: 0.5, cope: 0xc9a878 },
            extra: (K2, b, yt) => {
              B.merlons(K2, b, yt + 0.5, 0xc9a878, { point: true, w: 0.6 });
              K2.ink(0xc9a878)
                .slab(-7, -1.2, 0, 2, 3, 3.35, { skip: '-y' })
                .slab(1.2, 7, 0, 2, 3, 3.35, { skip: '-y' });
              palm(K2, -5, 1.4);
            },
          }),
        'block-low': K => flats(K, S, { w: 22, d: 11, n: 3, over: { wall: 'wall' }, doors: [1, 5] }),
        'block-mid': K =>
          flats(K, S, {
            w: 26,
            d: 12,
            n: 6,
            over: { wall: 'wall', roof: { flat: true, h: 0.5 }, ...plain(R) },
            balc: 1,
            top: 'tanks',
          }),
        'block-high': K =>
          flats(K, S, {
            w: 22,
            d: 16,
            n: 12,
            over: { wall: 0xe6dcc8, roof: { flat: true, h: 0.5 }, ...plain(R) },
            balc: 2,
            top: 'boxes',
          }),
        // a souk's fronts: pointed openings, awnings
        shop: K => shops(K, S, { n: [2, 2, 2], awn: 1 }),
        // the richest cities' towers: glass that ends in a point
        tower: K => tower(K, S, { w: 26, d: 26, floors: 46, form: 'spire', body: 0x6a7480, tint: 0x1c3a48 }),
      };
    },
    african: S => {
      const R = S.rule,
        G = 0x3f6b52,
        w = { frame: WHITE, fw: 0.08, shutters: G },
        tin = (c, col = 0x9aa0a4) => tiles(col, c, 0.2, 0.9);
      return {
        // of plastered block under corrugated iron
        'house-a': K =>
          house(K, {
            w: 8,
            d: 6,
            storey: 2.7,
            wall: 'wall',
            plinth: 0x9a8a72,
            win: w,
            ww: 0.9,
            wh: 1.1,
            door: G,
            roof: { prof: P.gable(1.3), ink: tin('x'), gable: true, ridge: 'x', ov: 0.6 },
          }),
        // a round hut of earth under a cone of thatch, another beside it
        'house-b': K => {
          foot(K, [-6, 6, -7, 0], 0);
          for (const [x, z, r] of [
            [-2.6, -3.4, 2.6],
            [3.2, -3, 2],
          ]) {
            K.ink('wall').cyl([x, Y0, z], [x, Y0 + 2.3, z], r, r, 12, false);
            B.turned(K, x, z, Y0 + 2.1, P.cone(r + 0.7, r * 1.05), 12, [0xb49a5a, 0.3, RIB.y, 0.7]);
            K.at(K.frame(x, 0, z + r), () => K.ink(0x2a2622, KIND.dark).rect(-0.45, Y0, 0.45, Y0 + 1.8, 0.02));
          }
          return 16;
        },
        // a bungalow from colonial days: a veranda all along it, a roof of red iron
        'house-c': K =>
          house(K, {
            w: 13,
            d: 7.5,
            storey: 3.3,
            wall: 'wall',
            plinth: 0x9a8a72,
            win: w,
            wh: 1.5,
            bays: 5,
            door: G,
            roof: { prof: P.gable(2.4), ink: tin('x', 0x9a4a3a), ov: 0.6 },
            porch: { d: 2.8, col: 0x9a4a3a, post: WHITE, n: 6 },
          }),
        'block-low': K =>
          flats(K, S, {
            w: 22,
            d: 10,
            n: 2,
            over: { wall: 'wall', roof: { prof: P.gable(2), ink: tin('x'), ov: 0.6 } },
            doors: [1, 5],
          }),
        'block-mid': K =>
          flats(K, S, {
            w: 22,
            d: 11,
            n: 4,
            over: { wall: 'wall', roof: { flat: true, h: 0.5 } },
            balc: 1,
            top: 'tanks',
          }),
        'block-high': K =>
          flats(K, S, {
            w: 22,
            d: 14,
            n: 9,
            over: { wall: 0xe0d8c4, roof: { flat: true, h: 0.5 }, ...plain(R) },
            balc: 2,
            top: 'tanks',
          }),
        // market fronts under iron roofs
        shop: K =>
          shops(K, S, { n: [1, 2, 1], over: { roof: { prof: P.gable(1.2), ink: tin('x'), ov: 0.5 } }, awn: 2 }),
        tower: K => tower(K, S, { w: 20, d: 20, floors: 18, form: 'slab', body: 0x7a7468, tint: 0x243a3a }),
      };
    },
    turan: S => {
      const T = B.TILE,
        BLUE = 0x2f7fb0,
        WOOD = 0x8a5a34,
        TC = 0xb4603c,
        CREAM = 0xf0e4c8,
        w = { frame: BLUE, fw: 0.12, bars: [2, 2], barCol: WHITE },
        tin = col => tiles(col, 'x', 0.5, 0.5),
        // a lean-to roof of sheets along x from its wall at (z0, y0) down to (z1, y1)
        lean = (K, col, x0, x1, z0, y0, z1, y1) =>
          K.ribs(col, 0.5, RIB.x, 0.5).prism(
            [
              [y0, z0],
              [y0 + 0.1, z0],
              [y1 + 0.1, z1],
              [y1, z1],
            ],
            x0,
            x1
          ),
        // a post of a gallery: slim, carved, a wide head
        post = (K, x, z, y0, y1) => {
          K.ink(WOOD).cyl([x, y0 + 0.3, z], [x, y1 - 0.2, z], 0.08, 0.11, 6, false);
          K.slab(x - 0.14, x + 0.14, y0, y0 + 0.3, z - 0.14, z + 0.14, { skip: '-y' });
          K.slab(x - 0.42, x + 0.42, y1 - 0.2, y1, z - 0.1, z + 0.1);
        },
        // a court's wall to the street, x0 to x1 at z, h high; at xg a carved gate under a little roof
        street = (K, x0, x1, z, h, xg, col) => {
          for (const [a, b] of [
            [x0, xg - 1.35],
            [xg + 1.35, x1],
          ]) {
            K.ink('wall').slab(a, b, 0, h, z - 0.32, z, { skip: '-y' });
            K.ink('wall*0.78').slab(a, b, h, h + 0.12, z - 0.4, z + 0.08);
          }
          K.ink('wall*1.08');
          for (const s of [-1, 1])
            K.slab(xg + s * 1.2 - 0.22, xg + s * 1.2 + 0.22, 0, h + 0.55, z - 0.5, z + 0.1, { skip: '-y' });
          K.ink(col).prism(
            [
              [h + 0.5, z - 0.8],
              [h + 0.5, z + 0.5],
              [h + 1, z - 0.15],
            ],
            xg - 1.75,
            xg + 1.75
          );
          K.at(K.frame(xg, 0, z - 0.2), () => {
            K.ribs(WOOD, 0.42, RIB.y, 0.8).slab(-1, 1, 0.1, h + 0.5, -0.1, 0);
            K.ink(0x5a3820).rect(-0.03, 0.1, 0.03, h + 0.3, 0.012);
            K.ink(T.gold);
            for (const x of [-0.5, 0.5]) K.poly(B.rhomb(x, h * 0.6, 0.24, 0.34), 0.014);
          });
        },
        // a vine over a court: leaves on a trellis
        vine = (K, x0, x1, z0, z1, y) => {
          K.ink(0x6a5a48);
          for (const x of [x0, x1])
            for (const z of [z0, z1]) K.slab(x - 0.05, x + 0.05, 0, y, z - 0.05, z + 0.05, { skip: '-y' });
          const n = Math.max(2, Math.round((x1 - x0) / 1.5)),
            dx = (x1 - x0) / n,
            dz = (z1 - z0) / 2;
          for (let i = 0; i < n; i++)
            for (const j of [0, 1]) {
              const x = x0 + i * dx,
                z = z0 + j * dz,
                up = ((i * 5 + j * 3) % 4) * 0.13;
              K.leaf((i + j) % 2 ? 0x4f8a34 : 0x5f9a3c);
              K.slab(x - 0.25, x + dx + 0.25, y - 0.25 - up, y + 0.2 + up, z - 0.2, z + dz + 0.2, { t: [0.3, 0.3] });
            }
        },
        // a fruit tree by the house, its crown r wide from y up
        fruit = (K, x, z, y, r) => {
          K.ink(0x5a4634).cyl([x, 0.05, z], [x, y + 0.3, z], 0.13, 0.09, 5, false);
          K.leaf(0x5d8f3c);
          B.turned(
            K,
            x,
            z,
            y,
            [
              [r * 0.4, 0],
              [r, r * 0.6],
              [r * 0.8, r * 1.4],
              [0, r * 1.9],
            ],
            7,
            null
          );
        },
        /* against the sun: pierced concrete before a bay from y0 to y1 — uprights as ribs, bars across them, a rhomb of
           tiles on every storey */
        screen = (K, x, wd, y0, y1) => {
          const col = 0xf0e8d6,
            n = Math.round((y1 - y0) / 0.93);
          K.ribs(col, 0.4, RIB.x, 1).slab(x - wd / 2, x + wd / 2, y0, y1, 0, 0.42, { skip: '-y-z' });
          K.at(K.frame(0, 0, 0.42), () => {
            K.ink(col);
            for (let i = 1; i < n; i++) {
              const y = y0 + ((y1 - y0) * i) / n;
              K.rect(x - wd / 2, y - 0.09, x + wd / 2, y + 0.09, 0.012);
            }
            K.ink(T.turq);
            for (let y = y0 + 1.4; y < y1; y += 2.8) K.poly(B.rhomb(x, y, wd * 0.3, 0.75), 0.03);
          });
        },
        // the blind ends of a block: a carpet of tiles from bottom to top, the ram's horns on it
        ends = (K, b, y0, y1, bg) => {
          for (const f of 'lr')
            face(K, b, f, wd => {
              const e = wd * 0.34,
                n = Math.max(1, Math.round((y1 - y0 - 1.6) / (e * 1.5))),
                h = (y1 - y0 - 2.6) / n;
              K.ink(T.pale).rect(-e, y0, e, y1, 0.02);
              K.ink(bg).rect(-e + 0.22, y0 + 0.22, e - 0.22, y1 - 0.22, 0.034);
              for (const y of [y0 + 0.35, y1 - 1.05])
                B.frieze(K, -e + 0.35, e - 0.35, y, y + 0.7, bg, [T.pale, T.turq], 0.04);
              for (let i = 0; i < n; i++) B.horns(K, 0, y0 + 1.4 + i * h, Math.min(h * 0.86, e * 1.25), T.pale, 0.05);
            });
        };
      return {
        // of clay round a court: to the street a blind wall and a carved gate; within, a gallery on wooden posts, a vine
        'house-a': K => {
          const a = [-7, 7, -12.5, -8.4],
            c = [3.2, 7, -8.4, 0];
          K.ink(0xa8926c).slab(-7.15, 7.15, 0, Y0, -12.65, 0.15, { skip: '-y' });
          for (const [q, y] of [
            [a, 3.4],
            [c, 3],
          ]) {
            walls(K, q, Y0, y, 'wall');
            B.parapet(K, q, y, 0.22, 'wall', 'wall*0.8');
          }
          face(K, a, 'f', () =>
            row(-6.6, 3, 4, (x, i) =>
              i === 2 ? door(K, x, Y0, 1, 2.1, { col: WOOD, frame: BLUE, fw: 0.1 }) : win(K, x, 1.05, 1.1, 1.4, w)
            )
          );
          face(K, c, 'l', () => {
            for (const x of [-2, 1.4]) win(K, x, 1.05, 1.1, 1.3, w);
          });
          // (blind to the street but for two niches)
          face(K, c, 'f', () => {
            for (const x of [-0.95, 0.95]) K.ink('wall*0.86').poly(B.outline(x, 0.7, 1.2, 1.8, 'pointed'), 0.02);
          });
          K.ink(0xb0885a).slab(-6.7, 3.2, 3.02, 3.2, -8.4, -6.1);
          K.ink(WOOD).slab(-6.7, 3.2, 2.84, 3.02, -6.35, -6.2);
          for (const x of [-6.4, -3.3, -0.2, 2.9]) post(K, x, -6.28, Y0, 2.84);
          K.ink('wall*0.94').slab(-7, -6.7, Y0, 2.5, -8.4, -0.3, { skip: '-y-z' });
          street(K, -7, 3.2, 0, 2.5, -4.4, 0x9aa4a8);
          vine(K, -2.4, 2.7, -5.2, -1.8, 2.75);
          fruit(K, -5, -3.4, 2, 1.35);
          return 17;
        },
        // painted, under a hipped roof of tin: blue frames and shutters, a porch of glass, a low fence (Kazakhstan's)
        'house-b': K =>
          house(K, {
            w: 10.5,
            d: 8,
            wall: 'wall',
            corner: true,
            plinth: 0x7f8f98,
            win: { ...w, fw: 0.15, pediment: BLUE, shutters: BLUE, sill: BLUE },
            roof: { prof: P.gable(2.5), ink: tin(0xaab4b9), ov: 0.55 },
            chimney: [-1.8, -4, 2.3],
            fence: BLUE,
            bays: 3,
            doorAt: 9,
            extra: (K2, b, yt) => {
              const p = [2, 5.1, 0, 1.9];
              foot(K2, p);
              walls(K2, p, Y0, yt - 0.5, boards(BLUE, 0.2));
              for (const f of 'flr')
                face(K2, p, f, wd =>
                  K2.pane(-wd / 2 + 0.2, 1.25, wd / 2 - (f === 'f' ? 1.3 : 0.2), 2.3, {
                    mode: GLASS.room,
                    frame: WHITE,
                    fw: 0.07,
                    off: 0.02,
                  })
                );
              face(K2, p, 'f', () => door(K2, 0.95, Y0, 0.9, 2.05, { col: WHITE, leaves: 1 }));
              lean(K2, 0xaab4b9, 1.8, 5.3, -0.02, yt - 0.1, 2.2, yt - 0.62);
              fruit(K2, -6.4, -3, 1.7, 1.5);
            },
          }),
        // two storeys of pale brick, a gallery on carved posts before the upper one, a court behind its wall
        'house-c': K =>
          house(K, {
            w: 10.5,
            d: 7.5,
            n: 2,
            storey: 2.75,
            wall: [0xd6b684, 0.25, RIB.y, 0.3],
            win: w,
            bays: 3,
            doorAt: 1,
            door: WOOD,
            len: 17,
            roof: { prof: P.gable(1.5), ink: tin(0x4f7f9c), ov: 0.5 },
            extra: (K2, b, yt) => {
              const yd = Y0 + 2.75,
                zp = 1.75;
              K2.ink(0xa8926c).slab(-5.4, 5.4, 0.02, Y0 - 0.04, 0, 5.2, { skip: '-y' });
              K2.ink(WOOD).slab(-5.25, 5.25, yd - 0.2, yd, 0, zp + 0.2);
              for (const x of [-5, -2.5, 0, 2.5, 5]) {
                K2.ink('wall').slab(x - 0.17, x + 0.17, Y0, yd - 0.2, zp - 0.17, zp + 0.17, { skip: '-y+y' });
                post(K2, x, zp, yd, yt - 0.5);
              }
              K2.ribs(0x9a6a40, 0.2, RIB.x, 1).slab(-5, 5, yd + 0.1, yd + 0.85, zp - 0.03, zp + 0.03);
              lean(K2, 0x4f7f9c, -5.6, 5.6, -0.02, yt - 0.08, zp + 0.5, yt - 0.52);
              street(K2, -5.6, 5.6, 5.3, 1.9, 1.8, 0x4f7f9c);
              vine(K2, -4.9, -0.6, 2.6, 4.5, 2.35);
            },
          }),
        // four storeys of panels: screens against the sun before the stairs, balconies in colour, tiles on the ends
        'block-low': K =>
          flats(K, S, {
            w: 46,
            d: 12,
            n: 4,
            over: panel(0xe4dcc8, { frame: 0xf4f0e6 }),
            faces: 'f',
            balc: 2,
            doors: [2, 6, 10],
            extra: (K2, b, yt) => {
              for (const i of [2, 6, 10]) {
                const x = -22.5 + (45 * (i + 0.5)) / 14;
                screen(K2, x, 2.9, Y0 + 2.8, yt - 0.3);
                K2.ink(0xc9bfa8).slab(x - 1.5, x + 1.5, Y0 + 2.45, Y0 + 2.65, 0, 1.6);
              }
              face(K2, b, 'f', wd => B.frieze(K2, -wd / 2, wd / 2, yt - 0.02, yt + 0.42, T.clay, [T.pale]));
              ends(K2, b, Y0 + 1.2, yt - 0.5, T.clay);
            },
          }),
        // nine storeys: the balconies in columns between fins of concrete, the ram's horns up the blind ends
        'block-mid': K =>
          flats(K, S, {
            w: 48,
            d: 12.5,
            n: 9,
            over: panel(0xece4d2, { frame: 0xf4f0e6 }),
            faces: 'f',
            balc: 2,
            doors: [2, 6, 10],
            top: 'boxes',
            extra: (K2, b, yt) => {
              const bay = i => -23.5 + (47 * (i + 0.5)) / 15;
              for (const i of [2, 6, 10]) screen(K2, bay(i), 2.8, Y0 + 3.1, yt - 0.3);
              K2.ink(0xf4eee0);
              for (const i of [4, 8, 12])
                for (const s of [-1, 1])
                  K2.slab(bay(i) + s * 1.5 - 0.1, bay(i) + s * 1.5 + 0.1, Y0 + 2.8, yt + 0.3, 0, 1.15, { skip: '-z' });
              face(K2, b, 'f', wd => B.frieze(K2, -wd / 2, wd / 2, yt - 0.1, yt + 0.42));
              ends(K2, b, Y0 + 1.4, yt - 0.6, T.deep);
            },
          }),
        // new: cream and terracotta, its loggias under arches as tall as the house, pavilions with blue roofs on it
        'block-high': K =>
          flats(K, S, {
            w: 34,
            d: 16,
            n: 13,
            over: {
              ...panel(CREAM),
              storey: 3,
              ground: 4.2,
              bay: 3.4,
              base: TC,
              win: { w: 1.7, h: 1.6, y: 0.9, o: { frame: 0xfaf4e4, fw: 0.08 } },
              winG: { w: 2.3, h: 2.9, y: 0.5, o: { arch: 'round', frame: 0xfaf4e4, fw: 0.12 } },
              roof: { flat: true, h: 0.9 },
            },
            doors: [2, 7],
            extra: (K2, b, yt) => {
              const y0 = Y0 + 4.2;
              for (const x of [-10.2, 0, 10.2]) {
                const top = x ? yt + 1.4 : yt + 3.4,
                  r = x ? 3.7 : 3.3;
                B.arcade(K2, x - r, x + r, 1.5, y0, top, 1, TC, { pw: 0.8, ya: top - 1.1, th: 1.5 });
                K2.ink(0xfaf4e4).slab(x - r - 0.2, x + r + 0.2, top, top + 0.35, -0.6, 1.8);
                K2.ink(TC).slab(x - r, x + r, y0 - 0.25, y0, 0, 1.5);
                K2.ink('wall');
                for (let y = y0; y < yt - 1; y += 3)
                  K2.slab(x - r + 0.8, x + r - 0.8, y - 0.1, y + 0.95, 0.2, 1.15, { skip: '-z-x+x' });
              }
              // (a gable behind the middle arch, which stands higher than the roof)
              walls(K2, [-3.3, 3.3, -0.6, -0.02], yt, yt + 3.4, CREAM);
              for (const f of 'flr')
                face(K2, b, f, wd => {
                  K2.ink(TC);
                  for (const s of [-1, 1])
                    K2.rect(s * (wd / 2 - 0.45) - 0.45, y0, s * (wd / 2 - 0.45) + 0.45, yt, 0.03);
                });
              for (const x of [-10.2, 10.2]) {
                const p = [x - 3, x + 3, -9, -3];
                walls(K2, p, yt + 0.1, yt + 3.2, CREAM);
                face(K2, p, 'f', () =>
                  row(-2.6, 2.6, 3, q => win(K2, q, yt + 1, 1.1, 1.7, { arch: 'round', frame: TC }))
                );
                roof(K2, p, yt + 3.2, P.gable(2.6), [0x2f7f98, 0.4, RIB.y, 0.4], { ov: 0.5 });
              }
            },
          }),
        // a covered bazaar: pointed arches along the street, a dome over each of them, a portal in the middle
        shop: K => {
          const col = 0xd2ae78,
            br = [col, 0.28, RIB.y, 0.3],
            h = 4.8,
            GOODS = [0xc8402c, 0xe0a030, 0x4f8a3a, 0xd9762c, 0x8a3a6a, 0xe6d9b0],
            room = x =>
              K.at(K.frame(x, 0, -2.8), () =>
                K.pane(-1.05, 0.9, 1.05, 2.9, { mode: GLASS.room, frame: WOOD, fw: 0.08 })
              );
          foot(K, [-10.5, 10.5, -9, 0.9]);
          walls(K, [-10.5, 10.5, -9, -2.8], Y0, h, br);
          K.ink('wall').slab(-10.5, 10.5, h - 0.3, h, -2.8, -0.02);
          for (const s of [-1, 1]) walls(K, [s * 10.35 - 0.15, s * 10.35 + 0.15, -2.8, -0.45], Y0, h - 0.3, br);
          B.arcade(K, -10.5, 10.5, 0, Y0, h, 7, br, { arch: 'pointed', pw: 0.5, ya: 3.9, th: 0.45 });
          B.parapet(K, [-10.5, 10.5, -9, 0], h, 0.6, 'wall', T.pale);
          for (const [a, b] of [
            [-10.5, -2.6],
            [2.6, 10.5],
          ])
            B.frieze(K, a, b, h + 0.02, h + 0.52, T.turq, [T.pale, T.deep]);
          row(-10.25, 10.25, 7, (x, i) => {
            room(x);
            if (i === 3) return;
            // a stall: a lit room, goods in heaps before it, an awning in the arch
            K.ink(WOOD).slab(x - 1.1, x + 1.1, Y0, 0.95, -1.5, -0.5, { skip: '-y' });
            for (let g = 0; g < 4; g++) {
              const xg = x - 0.81 + g * 0.54;
              K.ink(GOODS[(i * 5 + g) % 6]).slab(xg - 0.25, xg + 0.25, 0.95, 1.3, -1.45, -0.52, {
                t: [0.12, 0.15],
                skip: '-y',
              });
            }
            if (i % 2)
              K.ink([0xb23b2a, 0x2c6d9a, 0xd0a040][(i >> 1) % 3]).prism(
                [
                  [2.75, 0.02],
                  [2.82, 0.02],
                  [2.3, 1.5],
                  [2.23, 1.5],
                ],
                x - 1.2,
                x + 1.2
              );
            K.ink('wall').cyl([x, h + 0.1, -3], [x, h + 0.65, -3], 1.3, 1.3, 10, false);
            B.turned(K, x, -3, h + 0.65, P.dome(1.28, 1.25, 4), 10, i % 2 ? T.turq : 'wall*0.9');
          });
          B.portal(K, 0.8, { w: 5, h: 7.4, ow: 2.6, oh: 4.7, d: 1.25, y0: Y0, open: true, wall: col });
          B.ribbed(K, 0, -4.6, h + 0.1, 2.5, 1.7, T.turq, { wall: col, n: 10 });
          return 25;
        },
        // of glass under a crown that draws in: a blue core between golden fins
        tower: K =>
          tower(K, S, {
            w: 26,
            d: 24,
            floors: 21,
            form: 'hat',
            body: 0x7f949e,
            tint: 0x1a4a68,
            hat: (K2, b, y) => {
              const cz = (b[2] + b[3]) / 2,
                G = 'crown',
                y1 = y + 15,
                fin = (x, z, tx, tz) => bar(K2, [x, y + 0.9, cz + z], [tx, y1 + 0.3, cz + tz], 0.55, 0.55);
              K2.ink(G, KIND.metal).slab(b[0] - 0.4, b[1] + 0.4, y, y + 1, b[2] - 0.4, b[3] + 0.4);
              K2.glass(GLASS.dark, 0, 0x1f6f9a).slab(-11, 11, y + 1, y1, cz - 10, cz + 10, { t: [5, 4.6], skip: '-y' });
              K2.ink(G, KIND.metal);
              for (const u of [-1, -0.33, 0.33, 1])
                for (const s of [-1, 1]) {
                  fin(u * 11.4, s * 10.5, u * 6.3, s * 5.7);
                  if (Math.abs(u) < 1) fin(s * 11.5, u * 10.4, s * 6.3, u * 5.7);
                }
              K2.slab(-6.7, 6.7, y1, y1 + 0.9, cz - 6.1, cz + 6.1);
              B.turned(K2, 0, cz, y1 + 0.9, P.cone(6.6, 8), 4, null, { facet: true });
              K2.cyl([0, y1 + 8, cz], [0, y1 + 15, cz], 0.22, 0.04, 5, false);
              K2.lampInk(0xffd890, LAMP.night, 0.9).slab(-6.8, 6.8, y1 - 0.25, y1, cz - 6.2, cz + 6.2);
            },
          }),
      };
    },
    tropical: S => {
      const CREAM = 0xf4ecd8,
        TEAL = 0x3f7a70,
        LEAF = 0x4a8a3c,
        PLASTER = 0xbfb8a8, // a side wall nobody has painted
        TILE = 0xa04a32,
        CLOTH = [0xe9e6dc, 0xc24a3a, 0x3a6a9a, 0xe0b040, 0x5a9a7a, 0xd98aa0],
        AWN = [0xb8402e, 0x2f7a5a, 0x2f6a9a, 0xd99a3a],
        timber = [0x7d5638, 0.2, RIB.y, 0.45],
        dark = 0x5a3c28;
      /* what hangs and stands on the fronts, in a wall's frame: an air conditioner's box, a plant, a line of washing
         of `n` pieces from x on */
      const cooler = (K, x, y) => {
          K.ink(0xd9d7cf).slab(x - 0.42, x + 0.42, y, y + 0.56, 0, 0.36, { skip: '-z' });
          K.ink(0x5a5d60).rect(x - 0.32, y + 0.08, x + 0.12, y + 0.48, 0.37);
        },
        plant = (K, x, y, z, h = 0.6) => {
          K.ink(0xa05a3c).slab(x - 0.13, x + 0.13, y, y + 0.2, z - 0.13, z + 0.13, { skip: '-y-z+y' });
          K.ink(x * 7 + y > Math.round(x * 7 + y) ? LEAF : 0x6a9f42).slab(
            x - 0.27,
            x + 0.27,
            y + 0.16,
            y + h,
            z - 0.2,
            z + 0.2,
            {
              t: [0.09, 0.07],
              skip: '-y',
            }
          );
        },
        wash = (K, x, y, z, n, rnd) => {
          for (let i = 0; i < n; i++) {
            const w = 0.34 + rnd() * 0.22;
            K.ink(CLOTH[Math.floor(rnd() * CLOTH.length)]).rect(x, y - 0.5 - rnd() * 0.4, x + w, y, z);
            x += w + 0.08;
          }
        },
        /* a tank of steel on its frame */
        steel = (K, x, z, y) => {
          K.ink(0x7a7d80).slab(x - 0.7, x + 0.7, y, y + 0.9, z - 0.7, z + 0.7, { t: [0.05, 0.05], skip: '-y' });
          B.tank(K, x, z, y + 0.9, 0.7, 1.3, 0xc3c9cd);
        },
        /* a roof or an awning in one slope: from (ya, za) to (yb, zb) */
        lean = (K, x0, x1, ya, za, yb, zb, th = 0.08) =>
          K.prism(
            [
              [ya, za],
              [ya + th, za],
              [yb + th, zb],
              [yb, zb],
            ],
            x0,
            x1
          );
      /* A tube house: narrow, deep, wall to wall with the next — its painted front on a box of bare plaster. In its
         own frame x = 0 its middle, z = 0 its front. o: { w, d, n (storeys), col, trim, shut (its shutters), front: an
         upper storey's dress each ('balcony' | 'pair' | 'wide'), top: 'gable' | 'tiled' | 'pediment' | 'flat', side:
         its sides' ink, faces: which of them are seen, arcade: how deep the pavement runs under the upper floors,
         arch, awn: a colour, board: [ground, letters], seed } */
      const H0 = 3.6,
        SH = 3.3;
      function tube(K, o) {
        const { w, d, n, col } = o,
          h = w / 2,
          trim = o.trim ?? WHITE,
          a = o.arcade || 0,
          rnd = seeded(o.seed ?? 5),
          y1 = Y0 + H0,
          yt = y1 + (n - 1) * SH,
          side = o.side ?? PLASTER,
          shut = o.shut ?? TEAL;
        if (a) walls(K, [-h, h, -d, -a], Y0, y1, side);
        walls(K, [-h, h, -d, 0], a ? y1 - 0.1 : Y0, yt, side, a ? '' : '-y');
        K.ink(col).slab(-h, h, y1 - (a ? 0.1 : 0.55), yt, 0, 0.1, { skip: '-z' });
        // the ground floor: open to the street, what is sold there, half of it behind glass
        K.at([0, 0, -a], () => {
          K.ink(0x221f1c, KIND.dark).rect(-h + 0.25, Y0, h - 0.25, Y0 + 2.75, 0.02);
          K.pane(-h + 0.45, Y0 + 0.75, h * 0.25, Y0 + 2.45, { mode: GLASS.room, off: 0.03 });
          for (let i = 0, x = -h + 0.55; x < h - 0.9; x += 0.85, i++)
            K.ink(CLOTH[(i * 2 + (o.seed ?? 0)) % CLOTH.length]).slab(
              x,
              x + 0.65,
              Y0,
              Y0 + 0.5 + 0.25 * (i % 2),
              0.1,
              0.65,
              { skip: '-y-z' }
            );
          if (o.board) B.board(K, 0, Y0 + 3.05, w - 0.7, 0.5, o.board[0], o.board[1], 0.03);
        });
        if (a) B.arcade(K, -h, h, 0.1, Y0, y1, 1, col, { arch: o.arch ?? 'none', pw: 0.42, ya: y1 - 0.55, th: 0.42 });
        else {
          K.ink(col);
          for (const s of [-1, 1])
            K.slab(s * (h - 0.13) - 0.13, s * (h - 0.13) + 0.13, Y0, y1 - 0.5, 0, 0.12, { skip: '-y-z' });
        }
        if (o.awn != null) lean(K.ink(o.awn), -h + 0.15, h - 0.15, y1 - 0.6, 0.1, y1 - 1.2, 1.5, 0.07);
        for (let l = 1; l < n; l++) {
          const y = y1 + (l - 1) * SH,
            k = o.front[l - 1];
          K.ink(trim).slab(-h - 0.02, h + 0.02, y - 0.1, y + 0.1, 0.1, 0.2, { skip: '-z' });
          K.at([0, 0, 0.1], () => {
            if (k === 'balcony') {
              // (a rail of iron bars, plants on it)
              const rail = o.rail ?? 0x4a5250;
              K.ink(trim).slab(-h + 0.1, h - 0.1, y - 0.1, y + 0.08, 0, 1.0, { skip: '-z' });
              win(K, -0.25, y + 0.12, w * 0.34, 2.3, { frame: trim, fw: 0.08, bars: [2, 3], shutters: shut });
              K.ribs(rail, 0.16, RIB.x, 1).slab(-h + 0.14, h - 0.14, y + 0.08, y + 0.95, 0.9, 0.96, { skip: '-y' });
              for (const s of [-1, 1])
                K.ribs(rail, 0.16, RIB.z, 1).slab(
                  s * (h - 0.17) - 0.03,
                  s * (h - 0.17) + 0.03,
                  y + 0.08,
                  y + 0.95,
                  0,
                  0.9,
                  { skip: '-y-z+z' }
                );
              for (const x of [-h + 0.5, h - 0.5]) if (rnd() < 0.8) plant(K, x, y + 0.7, 0.84, 0.5 + rnd() * 0.5);
              if (rnd() < 0.55) cooler(K, h - 0.6, y + 2.2);
              if (rnd() < 0.4) wash(K, -h + 0.9, y + 2.2, 0.7, 3, rnd);
            } else if (k === 'pair') {
              for (const s of [-1, 1])
                win(K, s * w * 0.235, y + 0.85, w * 0.19, 1.75, {
                  arch: o.arch,
                  frame: trim,
                  fw: 0.09,
                  bars: [2, 2],
                  shutters: shut,
                  sill: trim,
                });
              if (rnd() < 0.5) cooler(K, 0, y + 0.25);
            } else {
              win(K, 0, y + 0.8, w * 0.68, 1.7, { frame: trim, fw: 0.08, bars: [4, 2] });
              K.ink(trim).slab(-w * 0.4, w * 0.4, y + 2.62, y + 2.72, 0, 0.6, { skip: '-z' });
              for (const x of [-w * 0.26, w * 0.2]) plant(K, x, y + 0.72, 0.16, 0.45);
            }
          });
        }
        // on top
        const box = [-h, h, -d, 0.1];
        if (o.top === 'gable')
          roof(K, box, yt, P.gable(1.5), tiles(TILE, 'z'), { gable: true, ridge: 'z', wall: col, ov: 0.12, ovg: 0.35 });
        else if (o.top === 'tiled')
          roof(K, box, yt, P.gable(2.3), tiles(TILE, 'x'), { gable: true, ridge: 'x', wall: side, ov: 0.45, ovg: 0 });
        else {
          B.parapet(K, box, yt, 0.75, side);
          if (o.top === 'pediment') {
            K.ink(col).plate(
              [
                [-h, yt],
                [h, yt],
                [h, yt + 0.95],
                [h * 0.55, yt + 1.05],
                [h * 0.38, yt + 1.75],
                [-h * 0.38, yt + 1.75],
                [-h * 0.55, yt + 1.05],
                [-h, yt + 0.95],
              ],
              -0.16,
              0.14
            );
            K.ink(trim).slab(-h * 0.46, h * 0.46, yt + 1.75, yt + 1.9, -0.22, 0.26);
            K.at([0, 0, 0.14], () => K.ink(trim).circ(0, yt + 1.05, 0.42, 0.012, 10));
          } else {
            // a roof of iron over the terrace, plants along its edge
            K.ink(col).slab(-h, h, yt, yt + 0.8, 0.02, 0.12, { skip: '-y-z' });
            K.ink(trim).slab(-h - 0.04, h + 0.04, yt + 0.78, yt + 0.92, -0.16, 0.2);
            lean(K.ribs(0x9aa3a6, 0.2, RIB.x, 0.9), -h + 0.15, h - 0.15, yt + 2.7, -4.6, yt + 2.3, -0.7);
            K.ink(0x6a6e70);
            for (const x of [-h + 0.35, h - 0.35])
              K.slab(x - 0.05, x + 0.05, yt, yt + 2.35, -1.0, -0.9, { skip: '-y+y' });
            K.ink(side).slab(-h + 0.2, h - 0.2, yt, yt + 2.6, -7.2, -4.6, { skip: '-y' });
            for (const x of [-h * 0.6, 0.1, h * 0.55]) plant(K, x, yt + 0.6, -0.35, 0.55 + rnd() * 0.5);
          }
          steel(K, h * 0.25, -d * 0.66, yt + 0.05);
        }
        // (a few small windows down the sides that are seen)
        for (const f of o.faces ?? '')
          face(K, [-h, h, -d, 0], f, () => {
            for (let l = 1; l < n; l++)
              for (const x of [-d * 0.2, d * 0.22])
                win(K, x, y1 + (l - 1) * SH + 1.1, 0.8, 1.0, { frame: 0xa8a294, fw: 0.07 });
          });
      }
      /* the houses of a row, wall to wall */
      function terrace(K, list) {
        const W = list.reduce((s, h) => s + h.w, 0);
        foot(K, [-W / 2, W / 2, -Math.max(...list.map(h => h.d)), 0.3]);
        let x = -W / 2;
        for (const h of list) {
          K.at([x + h.w / 2, 0, 0], () => tube(K, h));
          x += h.w;
        }
        return W + 1;
      }
      /* what people have hung on a block's front, bay by bay: washing and plants on the balconies (every other bay,
         z out), an air conditioner under the windows between them */
      function lived(K, w, n, h0, storey, bay, z) {
        const rnd = seeded(w * 31 + n),
          nb = Math.max(1, Math.round((w - 1) / bay));
        row(-w / 2 + 0.5, w / 2 - 0.5, nb, (x, i) => {
          for (let l = 1; l < n; l++) {
            const y = Y0 + h0 + (l - 1) * storey,
              u = rnd();
            if (i % 2 === 0) {
              if (u < 0.34) wash(K, x - bay * 0.34, y + 2.15, z - 0.06, 3, rnd);
              else if (u < 0.6) plant(K, x + (u - 0.45) * 6, y + 0.98, z - 0.2, 0.55);
            } else if (u < 0.55) cooler(K, x + 0.55, y + 0.16);
          }
        });
      }
      /* the bargeboards of a gable: its half-width hw, h high, its bend at (share k, kh); horns where they cross */
      function barge(K, hw, y, h, k, kh, col) {
        K.ink(col);
        for (const s of [-1, 1]) {
          const m = [s * hw * (1 - k), y + kh, 0];
          bar(K, [s * hw, y - 0.03, 0], m, 0.08, 0.2);
          bar(K, m, [-s * 0.16, y + h + 0.24, 0], 0.08, 0.2);
        }
      }
      return {
        // of timber on piles, a steep roof of tiles that comes down over its veranda; jars for the rain below
        'house-a': K => {
          const yf = 1.95,
            ye = 4.15,
            bend = [0.42, 0.62],
            top = 3.0,
            b = [-4, 4, -7.2, -1.7],
            sh = { frame: CREAM, fw: 0.07, bars: [2, 1], shutters: 'wall*0.85' };
          K.ink(0x9a8868).slab(-4.6, 4.6, 0, 0.1, -7.8, 0.4, { skip: '-y' });
          K.ink(dark);
          for (const x of [-3.8, -1.3, 1.3, 3.8])
            for (const z of [-7, -4.4, -1.6, -0.15])
              K.slab(x - 0.11, x + 0.11, 0.1, z > -0.5 ? ye : yf, z - 0.11, z + 0.11, { skip: '-y+y' });
          B.ink(K, timber).slab(-4.2, 4.2, yf - 0.2, yf, -7.3, 0);
          walls(K, b, yf, ye + 0.5, timber);
          roof(K, [-4, 4, -7.2, 0], ye, [[0, 0], bend, [1, top]], tiles(TILE, 'x', 0.3, 0.75), {
            gable: true,
            ridge: 'x',
            wall: 'wall',
            ov: 0.55,
            ovg: 0.45,
          });
          for (const s of [-1, 1])
            K.at(K.frame(s * 4.5, 0, -3.6, (s * Math.PI) / 2), () => barge(K, 4.15, ye, top, ...bend, 'wall*1.15'));
          face(K, b, 'f', () => {
            door(K, 1.75, yf, 1.0, 2.0, { col: 'wall*0.75', frame: dark, fw: 0.08 });
            for (const x of [-2.6, -0.45]) win(K, x, yf + 0.75, 0.85, 1.15, sh);
          });
          for (const f of 'lr')
            face(K, b, f, () => {
              for (const x of [-1.4, 1.4]) win(K, x, yf + 0.75, 0.8, 1.15, sh);
            });
          K.ribs('wall', 0.24, RIB.x, 0.9)
            .slab(-4.1, 1.05, yf, yf + 0.8, -0.1, -0.03, { skip: '-y' })
            .slab(2.45, 4.1, yf, yf + 0.8, -0.1, -0.03, { skip: '-y' });
          // the stair, straight up to the door
          lean(K.ribs(0x7d5638, 0.3, RIB.z, 0.9), 1.2, 2.3, yf - 0.16, 0, 0, 2.3, 0.14);
          for (const x of [-3.2, -2.3])
            B.turned(
              K,
              x,
              0.7,
              0.05,
              [
                [0.22, 0],
                [0.42, 0.35],
                [0.38, 0.7],
                [0.26, 0.85],
              ],
              7,
              0x8a5a3e,
              { caps: 'both' }
            );
          K.at([-0.8, 0, -1.2], () => wash(K, -1.6, 1.62, 0, 5, seeded(3)));
          return 13;
        },
        // smaller, of woven bamboo under thatch: the house and its kitchen side by side, their gables to the street
        'house-b': K => {
          const thatch = [0xa98c54, 0.34, RIB.y, 0.8],
            weave = [0xc0a472, 0.42, RIB.x, 0.35],
            yf = 1.35,
            w = { frame: dark, fw: 0.07, shutters: 'wall' };
          K.ink(0x9a8868).slab(-5.4, 5.6, 0, 0.1, -8, 0.6, { skip: '-y' });
          for (const [x0, x1, z0, z1, h, zp] of [
            [-4.6, 1.2, -7.4, -1.4, 3.0, 0],
            [1.9, 4.9, -6.8, -2.6, 2.0, -2.6],
          ]) {
            const xm = (x0 + x1) / 2,
              ye = yf + (zp ? 1.75 : 2.05),
              b = [x0, x1, z0, z1];
            K.ink(dark);
            for (const x of [x0 + 0.15, xm, x1 - 0.15])
              for (const z of zp ? [z0 + 0.2, z1 - 0.15] : [z0 + 0.2, z1, -0.15])
                K.slab(x - 0.1, x + 0.1, 0.1, z > -0.5 && x !== xm ? ye : yf, z - 0.1, z + 0.1, { skip: '-y+y' });
            B.ink(K, timber).slab(x0 - 0.15, x1 + 0.15, yf - 0.16, yf, z0 - 0.1, zp);
            walls(K, b, yf, ye + 0.05, weave);
            roof(K, [x0, x1, z0, zp], ye, P.bell(h, 0.3), thatch, {
              gable: true,
              ridge: 'z',
              wall: weave,
              ov: 0.65,
              ovg: 0.4,
            });
            K.at(K.frame(xm, 0, zp + 0.46), () => barge(K, (x1 - x0) / 2 + 0.65, ye, h, 0.3, h * 0.16, dark));
            face(K, b, 'f', () => {
              if (zp) return void win(K, 0, yf + 0.7, 0.8, 0.8, w);
              door(K, 1.2, yf, 0.95, 1.85, { col: 'wall', frame: dark, fw: 0.07, leaves: 1 });
              win(K, -1.2, yf + 0.65, 1.0, 1.0, { ...w, bars: [2, 1], barCol: dark });
            });
            face(K, b, zp ? 'r' : 'l', () => win(K, 0, yf + 0.65, 0.9, 0.95, w));
          }
          K.ribs(0x7d5638, 0.24, RIB.x, 0.9).slab(-4.6, -1.0, yf, yf + 0.75, -0.12, -0.05, { skip: '-y' });
          lean(K.ribs(0x7d5638, 0.28, RIB.z, 0.9), -0.9, 0.1, yf - 0.16, 0, 0, 1.6, 0.14);
          return 13;
        },
        // two tube houses wall to wall, of four storeys and of three
        'house-c': K =>
          terrace(K, [
            {
              w: 4.6,
              d: 14,
              n: 4,
              col: 'wall',
              front: ['balcony', 'balcony', 'wide'],
              top: 'flat',
              faces: 'l',
              seed: 7,
              awn: AWN[1],
            },
            {
              w: 4.4,
              d: 13,
              n: 3,
              col: CREAM,
              front: ['wide', 'balcony'],
              top: 'gable',
              faces: 'r',
              seed: 12,
              shut: 0x9a5a3a,
              awn: AWN[0],
            },
          ]),
        // a walk-up of flats over shops: painted, patched, every balcony in use
        'block-low': K =>
          flats(K, S, {
            w: 27,
            d: 11,
            n: 4,
            over: { ...panel('wall', { frame: CREAM }), storey: 3.1, ground: 3.6, trim: CREAM, bay: 3.3 },
            balc: 1,
            doors: [],
            extra: (K2, b, yt) => {
              face(K2, b, 'f', wd =>
                row(-wd / 2 + 0.5, wd / 2 - 0.5, 8, (x, i) => {
                  K2.ink(0x221f1c, KIND.dark).rect(x - 1.4, Y0, x + 1.4, Y0 + 2.6, 0.06);
                  if (i % 3 !== 1) K2.pane(x - 1.2, Y0 + 0.7, x + 0.5, Y0 + 2.3, { mode: GLASS.room, off: 0.08 });
                  else K2.ribs(0x8f9a98, 0.14, RIB.y, 0.8).rect(x - 1.4, Y0, x + 1.4, Y0 + 2.6, 0.08);
                  if (i % 4 !== 3)
                    lean(K2.ink(AWN[(i * 3) % 4]), x - 1.5, x + 1.5, Y0 + 3.0, 0.03, Y0 + 2.4, 1.6, 0.07);
                })
              );
              lived(K2, 27, 4, 3.6, 3.1, 3.3, 0.9);
              K2.ink(PLASTER).slab(2.2, 8.8, yt, yt + 2.3, -6.8, -3, { skip: '-y' });
              lean(K2.ribs(0x9aa3a6, 0.2, RIB.x, 0.9), 2, 9, yt + 2.5, -7, yt + 2, -1.5, 0.1);
              for (const x of [-9, -7, -3]) steel(K2, x, -5.5, yt + 0.1);
            },
          }),
        // flats along open galleries, a floor over the other
        'block-mid': K => {
          const n = 9,
            w = 36;
          return flats(K, S, {
            w,
            d: 11,
            n,
            over: { ...panel(0xe9e2d0, { frame: 0x6a7a80, ww: 1.3 }), trim: WHITE },
            doors: [2, 8],
            extra: (K2, b, yt) => {
              const rnd = seeded(91);
              for (let l = 1; l < n; l++) {
                const y = Y0 + 2.8 * l;
                K2.ink(WHITE).slab(-w / 2 + 3.2, w / 2, y - 0.14, y + 0.06, 0, 1.3, { skip: '-z' });
                K2.ink('wall').slab(-w / 2 + 3.2, w / 2, y + 0.06, y + 1.0, 1.18, 1.3, { skip: '-y' });
                for (let x = -w / 2 + 4.5 + rnd() * 3; x < w / 2 - 3; x += 3 + rnd() * 6)
                  if (rnd() < 0.62) wash(K2, x, y + 2.2, 1.1, 3 + Math.floor(rnd() * 3), rnd);
                  else plant(K2, x, y + 0.9, 1.06, 0.5);
              }
              // (the piers that carry the galleries, the stair tower at their end)
              K2.ink(WHITE);
              for (let i = 0; i <= 6; i++) {
                const x = -w / 2 + 3.2 + (i * (w - 3.4)) / 6;
                K2.slab(x - 0.14, x + 0.14, Y0, yt, 1.0, 1.36, { skip: '-y' });
              }
              K2.ink('wall*0.9').slab(-w / 2 - 0.4, -w / 2 + 3.2, Y0, yt + 3, -4, 1.7, { skip: '-y' });
              K2.at(K2.frame(-w / 2 + 1.4, 0, 1.7), () => {
                for (let l = 0; l <= n; l++) K2.pane(-1, Y0 + 1 + 2.8 * l, 1, Y0 + 2.2 + 2.8 * l, { mode: GLASS.room });
              });
              for (const x of [-6, 4, 6.2, 12]) steel(K2, x, -5.5, yt + 0.1);
            },
          });
        },
        // a slab of flats of the nineties: tiers of balconies, the box of an air conditioner by the windows
        'block-high': K =>
          flats(K, S, {
            w: 25,
            d: 17,
            n: 21,
            over: { ...panel(0xeee7d8, { frame: 0x7a8a8e, ww: 1.5 }), trim: WHITE },
            balc: 1,
            extra: (K2, b, yt) => {
              lived(K2, 25, 21, 2.8, 2.8, 3.2, 0.9);
              K2.ink('wall*0.92').slab(-6.5, 1.5, yt, yt + 3.4, -12, -4, { skip: '-y' });
              K2.ink(WHITE).slab(-7, 2, yt + 3.4, yt + 3.7, -12.6, -3.2);
              for (const x of [5, 7, 9.6]) steel(K2, x, -7, yt + 0.1);
            },
          }),
        // four shophouses of an old street: the pavement under their upper floors, shutters, moulded fronts
        shop: K => {
          const o = { d: 13, arcade: 2.2 };
          return terrace(K, [
            {
              ...o,
              w: 5,
              n: 3,
              col: 'wall',
              front: ['pair', 'pair'],
              top: 'pediment',
              arch: 'round',
              faces: 'l',
              seed: 3,
              board: [0x9a2f24, 0xf0d890],
            },
            {
              ...o,
              w: 4.8,
              n: 2,
              col: 0xe9d9a8,
              front: ['pair'],
              top: 'tiled',
              seed: 8,
              shut: 0x7a4a34,
              awn: AWN[1],
              board: [WHITE, 0x2f5a8a],
            },
            {
              ...o,
              w: 4.8,
              n: 4,
              col: 'wall*0.84',
              front: ['balcony', 'wide', 'balcony'],
              top: 'flat',
              seed: 21,
              awn: AWN[3],
              board: [0x2f6a5a, WHITE],
            },
            {
              ...o,
              w: 5,
              n: 3,
              col: 0xd8b0a0,
              front: ['pair', 'balcony'],
              top: 'tiled',
              arch: 'round',
              faces: 'r',
              seed: 14,
              shut: 0x5a7a8a,
              board: [0xe0b040, 0x7a2418],
            },
          ]);
        },
        // a condominium of glass on a podium: white balconies up its front, a garden under a frame on its roof
        tower: K => {
          const floors = 34,
            w = 21,
            d = 20;
          tower(K, S, {
            w,
            d,
            floors,
            form: 'hat',
            body: 0x8fa3a6,
            tint: 0x1f4a4e,
            hat: (K2, b, y) => {
              K2.ink(LEAF).slab(b[0] + 1, b[1] - 1, y, y + 1.4, b[2] + 1, b[3] - 1, { t: [0.5, 0.5], skip: '-y' });
              K2.ink(WHITE);
              for (const z of [b[2] + 0.4, b[3] - 0.4]) {
                for (const x of [b[0] + 0.4, 0, b[1] - 0.4])
                  K2.slab(x - 0.35, x + 0.35, y, y + 6, z - 0.35, z + 0.35, { skip: '-y+y' });
                K2.slab(b[0], b[1], y + 6, y + 6.8, z - 0.5, z + 0.5);
              }
              for (const x of [b[0] + 0.5, b[1] - 0.5])
                K2.slab(x - 0.5, x + 0.5, y + 6, y + 6.8, b[2] + 0.9, b[3] - 0.9);
              K2.ink('wall').slab(-4, 4, y, y + 4.2, -14, -6, { skip: '-y' });
            },
          });
          for (let l = 0; l < floors; l++) {
            const y = Y0 + 5 + l * 3.6;
            K.ink(WHITE);
            for (const x of [-5.4, 5.4]) K.slab(x - 2.3, x + 2.3, y, y + 0.95, 0, 1.3, { skip: '-z' });
            if (l % 5 === 3) plant(K, l % 2 ? 5.4 : -5.4, y + 0.9, 0.9, 1.3);
          }
          // (blades of white from the podium to the frame, either side of the balconies)
          K.ink(WHITE);
          for (const x of [-7.9, -2.9, 2.9, 7.9])
            K.slab(x - 0.16, x + 0.16, Y0 + 5, Y0 + 5 + floors * 3.6, 0, 1.45, { skip: '-y-z' });
          for (const x of [-10, -6.5, 0, 6.5, 10])
            K.ink(LEAF).slab(x - 1.2, x + 1.2, Y0 + 5, Y0 + 6.4, 0.5, 1.4, { t: [0.4, 0.2], skip: '-y' });
          return w + 10;
        },
      };
    },
    brazilian: () => {
      const w = { arch: 'segment', frame: WHITE, fw: 0.14, bars: [2, 3], barCol: WHITE, sill: WHITE },
        tile = (h, ov = 0.5, o = {}) => ({ prof: P.gable(h), ink: tiles(0xb5563a, 'x', 0.32, 0.75), ov, ...o }),
        GREEN = 0x2f6a52,
        // the rule of the old streets (what is public there is modern: `STYLE.brazilian.rule`)
        old = {
          storey: 3.4,
          ground: 3.6,
          bay: 2.6,
          wall: 'wall',
          trim: WHITE,
          cornice: 0.2,
          win: { w: 1.05, h: 2.1, y: 0.35, o: { ...w, sill: undefined } },
        };
      return {
        // a low house of the old towns: tall windows and a door in white frames, straight on the street, under tile
        'house-a': K =>
          house(K, {
            w: 8,
            d: 8.5,
            storey: 3.4,
            wall: 'wall',
            plinth: 'wall*0.62',
            corner: true,
            win: w,
            ww: 0.95,
            wh: 1.7,
            bays: 3,
            doorAt: 0,
            door: 0x2c5d8a,
            roof: tile(2, 0.45, { gable: true, ridge: 'x' }),
            extra: (K2, b, yt) => band(K2, b, yt - 0.28, 0.3, WHITE, 0.14),
          }),
        // two storeys, a balcony of iron before every window of the upper one
        'house-b': K =>
          house(K, {
            w: 8.5,
            d: 8.5,
            n: 2,
            storey: 3.4,
            wall: 'wall',
            plinth: 'wall*0.62',
            corner: true,
            win: { ...w, sill: undefined },
            ww: 1.05,
            wh: 1.95,
            bays: 3,
            door: GREEN,
            roof: tile(2.1, 0.6),
            extra: (K2, b, yt) => {
              band(K2, b, yt - 0.28, 0.3, WHITE, 0.16);
              row(b[0] + 0.3, b[1] - 0.3, 3, x => iron(K2, x - 0.95, x + 0.95, Y0 + 4.3, 0.7));
            },
          }),
        // a long white house behind its veranda, doors and shutters in colour; what flowers climbs a post of it
        'house-c': K =>
          house(K, {
            w: 13,
            d: 7.5,
            storey: 3.1,
            wall: WHITE,
            plinth: 'wall',
            win: { frame: 'wall', fw: 0.14, shutters: 'wall' },
            wh: 1.4,
            bays: 5,
            door: 'wall*0.8',
            roof: { prof: P.bell(2.6, 0.35), ink: tiles(0xb5563a, 'x', 0.32, 0.75), ov: 0.4 },
            porch: { d: 2.6, col: tiles(0xa94f35, 'x', 0.32, 0.75), post: 'wall*0.8', n: 6 },
            extra: K2 => {
              K2.ink(0x5a4a36).slab(5.95, 6.1, Y0, 2.5, 2.75, 2.9, { skip: '-y+y' });
              K2.leaf(0x3f7a38).slab(4.1, 6.9, 2.2, 2.85, 2.1, 3.2, { t: [0.35, 0.3] });
              K2.leaf(0xc23a86).slab(3.6, 6.5, 2.6, 3.4, 1.1, 2.9, { t: [0.6, 0.6] });
            },
          }),
        // flats of four storeys in coloured tiles, on columns, with white balconies
        'block-low': K =>
          verandas(K, {
            w: 21,
            d: 11,
            n: 4,
            g: 2.9,
            body: ['wall', 0.26, RIB.y, 0.12],
            stacks: [
              [-9.4, -4.2],
              [4.2, 9.4],
            ],
            small: [-2.7, 0, 2.7],
          }),
        // a slab of ten storeys behind its sun-breakers
        'block-mid': K => brise(K, { w: 30, d: 11, n: 10 }),
        // a white point of twenty
        'block-high': K =>
          verandas(K, {
            w: 18,
            d: 15,
            n: 19,
            stacks: [
              [-8.6, -2.2],
              [2.2, 8.6],
            ],
            strips: [[-0.75, 0.75]],
            small: [-1.4, 1.4],
            top: 'house',
          }),
        // the old main street: three fronts in three colours under tile, iron balconies over the awnings
        shop: K => {
          const over = { roof: tile(1.9, 0.3) },
            len = shops(K, { rule: old }, { n: [2, 2, 2], walls: ['wall', WHITE, 'wall*0.8'], over });
          for (const x of [-7, 0, 7]) iron(K, x - 2.9, x + 2.9, Y0 + 3.8, 0.7);
          return len;
        },
        tower: K => finned(K, { w: 22, d: 20, n: 25 }),
        // two more, so that no row of them ends at one height: a broad one of thirteen in cream, a slim one of
        // twenty-four with its balconies the width of the front
        'point-b': K =>
          verandas(K, {
            w: 21,
            d: 14,
            n: 13,
            body: 0xe9dfca,
            stacks: [[-4.4, 4.4]],
            strips: [
              [-10.2, -8.9],
              [8.9, 10.2],
            ],
            small: [-7.6, -5.8, 5.8, 7.6],
            top: 'house',
          }),
        'point-c': K => verandas(K, { w: 14, d: 14, n: 24, g: 4.2, stacks: [[-6.6, 6.6]], strips: [], top: 'house' }),
        // a quarter that climbs a slope, twice: no two pieces of a hillside alike
        hill: K => morro(K, { w: 25, d: 17, tiers: 5, rise: 2.5 }),
        'hill-b': K => morro(K, { w: 21, d: 17, tiers: 5, rise: 2.3, seed: 12, at: -0.2 }),
      };
    },
    british: () => {
      /* (brick in fine courses: at the kit's usual pitch a wall looks built of logs) */
      const brick = c => [c, 0.15, RIB.y, 0.16],
        wall = brick('wall'),
        STONE = 0xe4dcc6,
        slate = slates(0x4b5260, 0.3),
        POT = 0xb5673f,
        DOOR = [0xa3271f, 0x1f4a38, 0x24447a, 0x23262a, 0xd2a22e, 0x2f7a86],
        IRON = 0x23262a;
      /* a sash window: two panes one over the other in white, a pale lintel and a sill (o.trim: null: none); n: panes
         across */
      const sash = (K, x, y, w, h, n = 1, o = {}) => {
        const off = o.off ?? 0.02,
          l = x - w / 2,
          r = x + w / 2,
          m = y + h * 0.5;
        if (o.trim !== null) {
          K.ink(STONE).rect(l - 0.14, y + h, r + 0.14, y + h + 0.24, off);
          K.rect(l - 0.12, y - 0.15, r + 0.12, y, off);
        }
        K.ink(WHITE).rect(l, y, r, y + h, off);
        K.glass(GLASS.room, y).rect(l + 0.08, y + 0.08, r - 0.08, m - 0.03, off + 0.012);
        K.rect(l + 0.08, m + 0.03, r - 0.08, y + h - 0.08, off + 0.012);
        if (n > 1) K.ink(WHITE);
        for (let i = 1; i < n; i++) K.rect(l + (w * i) / n - 0.025, y, l + (w * i) / n + 0.025, y + h, off + 0.024);
      };
      /* a bay window of three sides at x on the wall's foot, `w` wide, `out` deep: a storey each of `ys` (its sill's
         height and its head's), walls of `col` between them; a little roof of slate over it, or none (o.roof: false) */
      const bay = (K, x, w, out, ys, col, o = {}) => {
        const c = 0.6,
          p = [
            [x - w / 2, 0],
            [x - w / 2 + c, out],
            [x + w / 2 - c, out],
            [x + w / 2, 0],
          ],
          top = ys[ys.length - 1][1] + 0.28;
        for (let i = 0; i < 3; i++) {
          const [a, b] = [p[i], p[i + 1]],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
          K.at(K.frame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0])), () => {
            let y = 0;
            for (const [s, h] of ys) {
              B.ink(K, col).rect(-L, y, L, s);
              K.ink(WHITE).rect(-L, s, L, h);
              K.glass(GLASS.room, s).rect(-L + 0.1, s + 0.1, L - 0.1, s + (h - s) * 0.58, 0.012);
              K.rect(-L + 0.1, s + (h - s) * 0.58 + 0.07, L - 0.1, h - 0.08, 0.012);
              y = h;
            }
            K.ink(o.trim ?? STONE).rect(-L, y, L, top);
          });
        }
        if (o.roof === false) return;
        const e = [
            [p[0][0] - 0.1, top, 0],
            [p[1][0] - 0.06, top, out + 0.12],
            [p[2][0] + 0.06, top, out + 0.12],
            [p[3][0] + 0.1, top, 0],
          ],
          q = [p[1], p[2]].map(v => [v[0], top + 0.75, 0]);
        B.ink(K, slate);
        K.tri(e[0], e[1], q[0]).quad(e[1], e[2], q[1], q[0]).tri(e[2], e[3], q[1]);
      };
      /* a stack of brick `d` deep with a row of clay pots; `s`: does it smoke */
      const stack = (K, x, z, y0, y1, d, pots, col = wall, s = true) => {
        B.ink(K, col).slab(x - 0.28, x + 0.28, y0, y1, z - d / 2, z + d / 2, { skip: '-y' });
        K.slab(x - 0.35, x + 0.35, y1 - 0.3, y1, z - d / 2 - 0.07, z + d / 2 + 0.07);
        K.ink(POT);
        row(z - d / 2, z + d / 2, pots, pz =>
          K.slab(x - 0.12, x + 0.12, y1, y1 + 0.5, pz - 0.12, pz + 0.12, { t: [0.03, 0.03], skip: '-y' })
        );
        if (s) K.smoke(x, y1 + 0.55, z, 'hearth', 0.3);
      };
      /* a garden's low wall along the pavement from x0 to x1 at z, a hedge behind it */
      const garden = (K, x0, x1, z, hedge, col = wall) => {
        B.ink(K, col).slab(x0, x1, 0, 0.72, z - 0.11, z + 0.11, { skip: '-y' });
        if (hedge)
          K.leaf(0x41682f).slab(x0 + 0.05, x1 - 0.05, 0, 1.2, z - 0.75, z - 0.15, { skip: '-y', t: [0.05, 0.1] });
      };
      /* a front door on the floor, a light over it, a step before it */
      const front = (K, x, col, h = 2.1) => {
        K.ink(WHITE).rect(x - 0.61, Y0, x + 0.61, Y0 + h + 0.6, 0.02);
        K.ink(col).rect(x - 0.47, Y0, x + 0.47, Y0 + h, 0.034);
        K.glass(GLASS.room, Y0 + h).rect(x - 0.47, Y0 + h + 0.08, x + 0.47, Y0 + h + 0.48, 0.034);
        K.ink(0xb9b3a4).slab(x - 0.67, x + 0.67, 0, Y0 + 0.02, 0, 0.55, { skip: '-y-z' });
      };
      const flat = { trim: null, off: 0.05 },
        rail = (K, x0, x1, y, z, h = 0.95) => {
          const n = Math.round((x1 - x0) / 0.34);
          K.ink(IRON).slab(x0, x1, y + h, y + h + 0.07, z - 0.05, z + 0.05);
          K.rect(x0, y + 0.08, x1, y + 0.14, z);
          for (let i = 0; i <= n; i++) {
            const x = x0 + 0.04 + ((x1 - x0 - 0.08) * i) / n;
            K.rect(x - 0.035, y, x + 0.035, y + h, z);
          }
        };
      return {
        // a terrace: six houses in one row, built in pairs — door beside door —, a bay to each, a stack of pots on
        // every party wall, two of them painted, a strip of garden behind a low wall
        'house-a': K => {
          const W = 4.9,
            b = [-3 * W, 3 * W, -8.4, 0],
            sh = 2.8,
            yt = Y0 + 2 * sh,
            RH = 3.1;
          foot(K, b);
          walls(K, b, Y0, yt, wall);
          band(K, b, yt - 0.24, 0.24, STONE, 0.1);
          roof(K, b, yt, P.gable(RH), slate, { gable: true, ridge: 'x', wall, ov: 0.35, ovg: 0.12 });
          for (let i = 0; i <= 6; i++) {
            const x = clamp(-3 * W + i * W, b[0] + 0.32, b[1] - 0.32);
            stack(K, x, -4.2, yt + RH - 0.75, yt + RH + 1.35, 1.7, i % 2 ? 3 : 4, wall, i % 3 === 1);
          }
          for (let i = 0; i < 6; i++) {
            const cx = -3 * W + (i + 0.5) * W,
              m = i % 2 ? -1 : 1,
              xd = cx + m * 1.5,
              xb = cx - m * 0.85,
              paint = [0, 0xe9e2d0, 0, 0, 0xa9bcc4, 0][i];
            if (paint) K.ink(paint).rect(cx - W / 2 + 0.03, Y0, cx + W / 2 - 0.03, yt - 0.24, 0.01);
            front(K, xd, DOOR[(i * 5 + 2) % 6]);
            sash(K, xd, Y0 + sh + 0.75, 0.95, 1.5);
            sash(K, xb, Y0 + sh + 0.75, 1.25, 1.5);
            bay(K, xb, 2.5, 0.75, [[Y0 + 0.75, Y0 + 2.35]], paint || wall);
            garden(K, m > 0 ? cx - W / 2 : xd + 0.75, m > 0 ? xd - 0.75 : cx + W / 2, 2.6, i % 3 !== 1);
            B.ink(K, wall).slab(cx - W / 2 - 0.08, cx - W / 2 + 0.08, 0, 0.72, 0, 2.6, { skip: '-y-z' });
          }
          return 34;
        },
        // a pair of semi-detached villas under one hipped roof of tiles: a bay of two storeys under a gable to each,
        // the doors in the middle, a garage at the side, a hedge
        'house-b': K => {
          const b = [-6.7, 6.7, -8.2, 0],
            sh = 2.75,
            yt = Y0 + 2 * sh,
            red = brick(0x98523f),
            tl = c => tiles(0x86503f, c, 0.3, 0.6);
          foot(K, b);
          walls(K, b, Y0, Y0 + sh, red);
          walls(K, b, Y0 + sh, yt, wall, '-y+y');
          band(K, b, Y0 + sh - 0.1, 0.16, STONE, 0.05);
          roof(K, b, yt, P.gable(3.4), tl('x'), { ridge: 'x', ov: 0.5 });
          stack(K, 0, -4.1, yt + 2.6, yt + 4.7, 1.8, 4, red);
          for (const s of [-1, 1]) {
            const x = s * 4.1,
              g = [x - 1.95, x + 1.95, -3.4, 0.95];
            stack(K, s * 6.5, -5.2, yt - 0.5, yt + 3.1, 1, 2, red, false);
            bay(
              K,
              x,
              3.3,
              0.85,
              [
                [Y0 + 0.75, Y0 + 2.4],
                [Y0 + sh + 0.75, Y0 + 2 * sh - 0.25],
              ],
              red,
              { roof: false, trim: WHITE }
            );
            // the gable over it: boards of black on white
            K.ink(0xefe9db).slab(g[0], g[1], yt - 0.02, yt + 0.1, 0, g[3], { skip: '+y-z' });
            roof(K, g, yt + 0.1, P.gable(2.1), tl('z'), {
              gable: true,
              ridge: 'z',
              wall: 0xefe9db,
              ov: 0.3,
              ovg: 0.12,
            });
            K.at(K.frame(x, yt + 0.1, g[3] + 0.12), () => {
              K.ink(0x33302c);
              for (const u of [-1.2, -0.6, 0, 0.6, 1.2])
                K.rect(u - 0.07, 0.1, u + 0.07, 1.9 - Math.abs(u) * 0.95, 0.012);
              K.rect(-1.9, 0.02, 1.9, 0.2, 0.014);
            });
            front(K, s * 1.05, DOOR[s > 0 ? 1 : 0], 2);
            sash(K, s * 1.1, Y0 + sh + 0.95, 0.85, 1.15);
            // a hood over the door
            B.ink(K, tl('x')).prism(
              [
                [Y0 + 2.62, 0],
                [Y0 + 2.62, 0.9],
                [Y0 + 2.72, 0.9],
                [Y0 + 3.2, 0],
              ],
              s * 1.05 - 0.9,
              s * 1.05 + 0.9
            );
            face(K, b, s < 0 ? 'l' : 'r', () => {
              sash(K, 2.4 * s, Y0 + sh + 0.9, 0.9, 1.2);
              sash(K, 2.4 * s, Y0 + 0.9, 0.9, 1.3);
            });
            garden(K, Math.min(s * 1.8, s * 6.7), Math.max(s * 1.8, s * 6.7), 4.2, true, red);
          }
          // the garage, its doors, the drive
          walls(K, [7.3, 10.2, -7.6, -1.6], 0, 2.4, red);
          K.ink(STONE).slab(7.2, 10.3, 2.4, 2.58, -7.7, -1.5);
          K.ribs(0x2f6a4a, 0.3, RIB.x, 0.6).rect(7.6, 0, 9.9, 2.05, -1.58);
          K.ink(0x9a958a).quadO([7.5, 0.05, 4.2], [10, 0.05, 4.2], [10, 0.05, -1.6], [7.5, 0.05, -1.6], [0, 1, 0]);
          return 21;
        },
        // a cottage of stone, its upper windows in gables that break the eaves, a lower one beside it in colour, roses
        // round the door, a dry-stone wall
        'house-c': K => {
          const st = [0xb9ad91, 0.22, RIB.y, 0.16],
            sl = slates(0x76705f, 0.24),
            b = [-6.6, 2.6, -6, 0],
            w = [2.6, 7.6, -5.4, -0.3];
          foot(K, b);
          foot(K, w);
          walls(K, b, Y0, 3, st);
          roof(K, b, 3, P.gable(3), sl, { gable: true, ridge: 'x', wall: st, ov: 0.3, ovg: 0.1 });
          walls(K, w, Y0, 2.5, wall);
          roof(K, w, 2.5, P.gable(2.5), slate, { gable: true, ridge: 'x', wall, ov: 0.3, ovg: 0.1 });
          stack(K, -6.2, -3, 5.2, 6.9, 0.95, 2, st);
          stack(K, 2.2, -3, 5.2, 6.9, 0.95, 2, st, false);
          for (const x of [-4.6, 0.6]) {
            const g = [x - 1, x + 1, -2.6, 0.36];
            walls(K, g, 2.7, 4.2, st);
            roof(K, g, 4.2, P.gable(1.1), sl, { gable: true, ridge: 'z', wall: st, ov: 0.2, ovg: 0.1 });
            face(K, g, 'f', () => sash(K, 0, 3.1, 1, 1.05, 2, { trim: null }));
            sash(K, x, Y0 + 0.75, 1.15, 1.2, 2);
          }
          // the door under leaves and roses
          front(K, -2, DOOR[1], 1.95);
          K.leaf(0x4a7034);
          for (const s of [-1, 1])
            K.slab(-2 + s * 0.95 - 0.28, -2 + s * 0.95 + 0.28, 0, 2.6, 0, 0.3, { t: [0.12, 0.08], skip: '-y-z' });
          K.slab(-3.2, -0.8, 2.6, 3, 0, 0.4, { t: [0.3, 0.08], skip: '-z' });
          K.ink(0xd06a7a);
          for (let i = 0; i < 9; i++) {
            const y = 2.62 + ((i * 5) % 4) * 0.06;
            K.rect(-3 + i * 0.23, y, -2.86 + i * 0.23, y + 0.14, 0.41);
          }
          face(K, b, 'l', () => sash(K, 0.6, Y0 + 0.75, 1, 1.2, 2));
          face(K, w, 'f', wd => {
            front(K, -wd / 2 + 1, DOOR[2], 1.7);
            sash(K, 0.9, Y0 + 0.7, 1.3, 1.1, 2);
          });
          // the wall before it, what flowers behind it
          B.ink(K, [0xa0967d, 0.2, RIB.y, 0.3]);
          K.slab(-7.6, -2.7, 0, 0.9, 3.6, 4, { skip: '-y', t: [0, 0.05] });
          K.slab(-1.3, 7.8, 0, 0.9, 3.6, 4, { skip: '-y', t: [0, 0.05] });
          K.ink(0xb0a68c).quadO([-2.6, 0.05, 4], [-1.4, 0.05, 4], [-1.4, 0.05, 0.4], [-2.6, 0.05, 0.4], [0, 1, 0]);
          [0xc95a6a, 0xe2c44a, 0x7a6ab0, 0xe9e4e0].forEach((c, i) => {
            const x = [-6.2, -4.2, 0.2, 5.9][i];
            K.leaf(0x4f7a38).slab(x - 0.8, x + 0.8, 0, 0.6, 0.45, 1.3, { t: [0.12, 0.12], skip: '-y' });
            K.leaf(c).slab(x - 0.62, x + 0.62, 0.6, 0.78, 0.6, 1.15, { t: [0.1, 0.08], skip: '-y' });
          });
          return 19;
        },
        // a Georgian terrace: five houses of four storeys, the lowest of stucco, sashes that grow lower floor by
        // floor, a balcony of iron along the first, a parapet, railings to the street
        'block-low': K => {
          const W = 6.3,
            n = 5,
            b = [(-n * W) / 2, (n * W) / 2, -11, 0],
            Y = [Y0, Y0 + 3.6, Y0 + 7.2, Y0 + 10.2, Y0 + 12.8],
            yt = Y[4],
            pale = 0xeae4d4;
          foot(K, b);
          walls(K, b, Y0, yt, wall);
          walls(K, [b[0] - 0.03, b[1] + 0.03, b[2], 0.04], Y0, Y[1], [pale, 0.45, RIB.y, 0.2]);
          band(K, b, Y[1] - 0.1, 0.28, pale, 0.14);
          band(K, b, yt - 0.5, 0.4, pale, 0.28);
          B.parapet(K, b, yt - 0.1, 1, wall, pale);
          roof(K, [b[0] + 0.4, b[1] - 0.4, -10.4, -0.6], yt, P.gable(1.7), slate, {
            gable: true,
            ridge: 'x',
            wall,
            ov: 0,
            ovg: 0,
          });
          for (let i = 0; i <= n; i++) {
            const x = clamp(b[0] + i * W, b[0] + 0.32, b[1] - 0.32);
            stack(K, x, -5.5, yt + 0.6, yt + 3.1, 3, 6, wall, i % 3 === 1);
          }
          for (let i = 0; i < n; i++) {
            const x0 = b[0] + i * W,
              own = i % 2 ? 2 : 0, // which of its three bays the door is in
              xd = x0 + (W * (own + 0.5)) / 3;
            row(x0, x0 + W, 3, (x, j) => {
              if (j !== own) sash(K, x, Y0 + 0.75, 1.1, 2.1, 3, { trim: null, off: 0.06 });
              sash(K, x, Y[1] + 0.35, 1.15, 2.55, 3);
              sash(K, x, Y[2] + 0.55, 1.1, 1.8, 3);
              sash(K, x, Y[3] + 0.55, 1.05, 1.2, 3);
            });
            K.ink(WHITE).poly(B.outline(xd, Y0, 1.5, 3.1, 'round', 0.12), 0.055);
            door(K, xd, Y0, 1.25, 2.95, {
              arch: 'round',
              col: DOOR[(i * 5 + 3) % 6],
              fan: 0.75,
              leaves: 1,
              off: 0.06,
            });
            K.ink(0xb9b3a4).slab(xd - 0.85, xd + 0.85, 0, Y0 + 0.05, 0, 1.7, { skip: '-y-z' });
            if (own) rail(K, x0, xd - 0.9, 0, 1.62, 1.1);
            else rail(K, xd + 0.9, x0 + W, 0, 1.62, 1.1);
          }
          K.ink(pale).slab(b[0] + 0.3, b[1] - 0.3, Y[1] + 0.02, Y[1] + 0.16, 0, 0.75, { skip: '-z' });
          rail(K, b[0] + 0.3, b[1] - 0.3, Y[1] + 0.16, 0.7, 0.8);
          for (const f of 'lr')
            face(K, b, f, () => {
              for (const x of [-2.4, 2.4])
                for (let l = 1; l < 4; l++) sash(K, x, Y[l] + 0.55, 1.1, l < 3 ? 1.8 : 1.2, 3);
            });
          return n * W + 5;
        },
        // mansion flats: six storeys of brick striped with stone, bays the height of the front under gables, balconies
        // between them, dormers in a tall roof of slate
        'block-mid': K => {
          const b = [-18, 18, -13, 0],
            g = 4.2,
            sh = 3.3,
            y = l => (l ? Y0 + g + (l - 1) * sh : Y0),
            yt = y(6),
            HB = 2.6,
            ground = [STONE, 0.5, RIB.y, 0.25],
            stripes = q => {
              for (let l = 1; l < 6; l++) for (const dy of [0.72, 2.75]) band(K, q, y(l) + dy, 0.2, STONE, 0.025);
            };
          foot(K, b);
          walls(K, b, Y0, yt, wall);
          walls(K, [b[0] - 0.04, b[1] + 0.04, b[2], 0.04], Y0, y(1), ground);
          band(K, b, yt - 0.3, 0.4, STONE, 0.3);
          roof(K, b, yt + 0.1, P.mansard(3.2, 1), slate, { ov: 0.2 });
          stripes(b);
          for (const x of [-15.6, -6.3, 6.3, 15.6]) stack(K, x, -6.5, yt + 2.8, yt + 6.2, 2.6, 5, wall, x > 0);
          for (const x of [-12.5, 0, 12.5]) {
            const q = [x - HB, x + HB, -1.5, 1.1],
              up = yt + 0.6,
              // its gable: shoulders, a curve, a little pediment
              half = [
                [1, 0],
                [1, 0.9],
                [0.72, 1.3],
                [0.6, 2.3],
                [0.34, 2.8],
                [0.34, 3.5],
              ],
              pts = [...half, [0, 4.1], ...half.map(p => [-p[0], p[1]]).reverse()];
            walls(K, q, Y0, up, wall);
            walls(K, [q[0] - 0.04, q[1] + 0.04, 0, q[3] + 0.04], Y0, y(1), ground);
            stripes(q);
            band(K, q, yt + 0.35, 0.3, STONE, 0.16);
            K.ink(STONE).plate(
              pts.map(p => [x + p[0] * HB * 1.06, up + p[1] * 1.05]),
              0.55,
              0.98
            );
            K.at(K.frame(x, up, 1), () => {
              B.ink(K, wall).poly(pts.map(p => [p[0] * HB * 0.9, p[1] * 0.94]));
              sash(K, 0, 0.5, 1.2, 1.5, 2);
            });
            K.at(K.frame(x, 0, 1.1), () => {
              for (let l = 0; l < 6; l++)
                for (const s of [-1, 1]) sash(K, s * 1.15, y(l) + 0.95, 1.35, l ? 1.75 : 2.2, 2, flat);
            });
            for (const f of 'lr')
              face(K, [q[0], q[1], 0, 1.1], f, () => {
                for (let l = 0; l < 6; l++) K.glass(GLASS.room, y(l)).rect(-0.25, y(l) + 1, 0.25, y(l) + 2.6, 0.045);
              });
          }
          for (const x of [-6.25, 6.25]) {
            // a door between the bays, windows and balconies over it
            door(K, x, Y0, 1.7, 3.3, {
              arch: 'round',
              col: DOOR[x < 0 ? 1 : 0],
              frame: WHITE,
              fw: 0.2,
              fan: 0.9,
              off: 0.06,
            });
            for (const s of [-1, 1]) sash(K, x + s * 2.3, Y0 + 1, 1.1, 2.2, 2, flat);
            for (let l = 1; l < 6; l++) {
              for (const s of [-1, 1]) sash(K, x + s * 2.3, y(l) + 0.95, 1.15, 1.75, 2, flat);
              sash(K, x, y(l) + 0.1, 1.2, 2.6, 2, flat);
              K.ink(STONE).slab(x - 1.4, x + 1.4, y(l) - 0.12, y(l) + 0.04, 0, 1, { skip: '-z' });
              rail(K, x - 1.4, x + 1.4, y(l) + 0.04, 0.95);
            }
            for (const s of [-1, 1]) {
              const q = [x + s * 1.9 - 0.8, x + s * 1.9 + 0.8, -2.6, -0.4];
              K.ink(WHITE).slab(q[0], q[1], yt + 0.6, yt + 2.7, q[2], q[3], { skip: '-y' });
              K.ink(0x5a616c).slab(q[0] - 0.15, q[1] + 0.15, yt + 2.7, yt + 2.85, q[2], q[3] + 0.15);
              K.at(K.frame(x + s * 1.9, 0, q[3]), () => sash(K, 0, yt + 0.95, 1.15, 1.6, 2, { trim: null }));
            }
          }
          for (const x of [-16.6, 16.6])
            for (let l = 0; l < 6; l++) sash(K, x, y(l) + 0.95, 1.1, l ? 1.75 : 2.2, 2, flat);
          for (const f of 'lr')
            face(K, b, f, wd =>
              row(-wd / 2 + 1, wd / 2 - 1, 4, x => {
                for (let l = 0; l < 6; l++) sash(K, x, y(l) + 0.95, 1.1, l ? 1.75 : 2.2, 2, flat);
              })
            );
          return 42;
        },
        // a council slab: twelve storeys of concrete, a gallery along every floor behind panels in colour, walls
        // between the flats, the stair and the lifts in a tower of their own at its end
        'block-high': K => {
          const b = [-21, 21, -11, 0],
            sh = 2.75,
            n = 12,
            nb = 12,
            bw = 42 / nb,
            fl = l => (l ? Y0 + 3.4 + (l - 1) * sh : Y0),
            yt = fl(n),
            conc = 0xbab5a8,
            t = [21, 26.5, -8.6, -1.2];
          foot(K, [-21, 26.5, -11, 1.4]);
          walls(K, b, Y0, yt, [0xa9a497, sh, RIB.y, 0.2]);
          K.ink(conc).slab(-21.3, 21, yt, yt + 0.9, -11.2, 1.5);
          for (let l = 0; l < n; l++) {
            const y = fl(l);
            if (l) {
              K.ink(conc).slab(-21, 21, y - 0.22, y, 0, 1.4, { skip: '-z' });
              K.ink('wall').slab(-21, 21, y, y + 1.05, 1.28, 1.4, { skip: '-y' });
            }
            row(-21, 21, nb, (x, i) => {
              if (!l && i % 4 === 2) return door(K, x, Y0, 1.8, 2.5, { col: 0x3a4a55, frame: conc });
              K.glass(GLASS.room, y + 0.85).rect(x - 1.35, y + 0.85, x + 0.35, y + 2.25, 0.02);
              K.ink([0x2f5f7a, 0xa85a32, 0x7a7f52, 0xd6d0c0][(i + l * 3) % 4]);
              K.rect(x + 0.6, y, x + 1.4, y + 2.15, 0.02);
            });
          }
          K.ink(conc);
          for (let i = 2; i < nb; i += 2)
            K.slab(-21 + i * bw - 0.15, -21 + i * bw + 0.15, Y0, yt, 0, 1.5, { skip: '-y+y-z' });
          walls(K, [-21.4, -21, -11.1, 1.5], Y0, yt + 0.9, wall);
          face(K, [-21.4, 0, -11, 0], 'l', () => {
            for (let l = 0; l < n; l++) K.glass(GLASS.room, fl(l)).rect(-0.5, fl(l) + 1, 0.5, fl(l) + 2.1, 0.02);
          });
          // the tower: a slit of light up it, the tank room on top
          walls(K, t, Y0, yt + 4.6, [conc, 1.4, RIB.x, 0.25]);
          K.ink(0x8a867a).slab(t[0] - 0.2, t[1] + 0.2, yt + 4.6, yt + 4.9, t[2] - 0.2, t[3] + 0.2);
          face(K, t, 'f', () => {
            door(K, 0, Y0, 1.8, 2.4, { col: 0x3a4a55, frame: 0xd6d0c0 });
            for (let l = 1; l < n; l++) K.glass(GLASS.room, 3).rect(-0.45, fl(l), 0.45, fl(l + 1) - 0.35, 0.02);
          });
          face(K, t, 'r', () => {
            for (let l = 1; l < n; l++) K.glass(GLASS.room, 3).rect(-0.4, fl(l) + 0.8, 0.4, fl(l + 1) - 0.5, 0.02);
          });
          K.ink(0x9a9890).slab(-9, -5, yt + 0.9, yt + 2.8, -8, -4, { skip: '-y' });
          return 53;
        },
        // the high street: three shops of painted wood under upper floors of brick, each its own height, and the pub
        // on the corner with gold letters, lanterns, its sign on an arm and flowers over the door
        shop: K => {
          const g = 3.9,
            sh = 3,
            // (its left end, width, storeys, wall, the shop's paint, its letters)
            U = [
              [-14.2, 6.2, 3, wall, 0x24447a, 0xf0eee4],
              [-8, 5.8, 3, 0xe9e2d0, 0x1f2224, 0xd8b23a],
              [-2.2, 6.4, 2, brick('wall*0.86'), 0x8f2a24, 0xf0eee4],
            ];
          foot(K, [-14.2, 14.2, -10, 0]);
          U.forEach(([x0, w, n, wl, col, fg], i) => {
            const b = [x0, x0 + w, -10, 0],
              yt = Y0 + g + (n - 1) * sh;
            walls(K, b, Y0, yt, wl);
            if (i === 1) {
              // a gable to the street
              roof(K, b, yt, P.gable(3), slate, { gable: true, ridge: 'z', wall: wl, ov: 0.06, ovg: 0.1 });
              face(K, b, 'f', () => sash(K, 0, yt + 0.55, 0.9, 1.15, 2, { off: 0.12 }));
            } else {
              band(K, b, yt - 0.26, 0.3, STONE, 0.12);
              roof(K, b, yt, P.gable(2.8), slate, { gable: true, ridge: 'x', wall: wl, ov: 0.3, ovg: 0.02 });
            }
            stack(K, x0 + 0.35, -5.4, yt + 1.9, yt + 4.2, 2, 4, i === 1 ? wall : wl, i !== 1);
            face(K, b, 'f', wd => {
              for (let l = 1; l < n; l++)
                row(-wd / 2 + 0.3, wd / 2 - 0.3, i === 1 ? 2 : 3, x =>
                  sash(K, x, Y0 + g + (l - 1) * sh + 0.75, 1, 1.6, 2)
                );
              // the shop: a riser, two panes and a door set between pilasters, the fascia with its letters
              K.ink(col).slab(-wd / 2 + 0.08, wd / 2 - 0.08, Y0, Y0 + g - 0.35, 0, 0.24, { skip: '-y-z' });
              const s = i % 2 ? 1 : -1, // (which way from the door its windows lie)
                xd = -s * (wd / 2 - 1.25),
                xe = s * (wd / 2 - 0.45),
                xi = xd + s * 0.75,
                xm = (xi + xe) / 2;
              K.glass(GLASS.room, Y0 + 0.7);
              for (const [a, c] of [
                [xi, xm - s * 0.05],
                [xm + s * 0.05, xe],
              ])
                K.rect(Math.min(a, c), Y0 + 0.65, Math.max(a, c), Y0 + 2.75, 0.255);
              K.ink(KIT.shade(col, 0.6)).rect(xd - 0.6, Y0, xd + 0.6, Y0 + 2.75, 0.255);
              K.glass(GLASS.room, Y0 + 1).rect(xd - 0.4, Y0 + 0.9, xd + 0.4, Y0 + 2.5, 0.267);
              K.ink(col).slab(-wd / 2, wd / 2, Y0 + 2.9, Y0 + 3.62, 0, 0.42, { skip: '-z' });
              K.ink(fg).greek(-wd * 0.34, Y0 + 3.06, wd * 0.68, 0.62, 1, 0.435);
              K.ink(KIT.shade(col, 1.25)).slab(-wd / 2, wd / 2, Y0 + 3.62, Y0 + 3.74, 0, 0.55, { skip: '-z' });
              if (i !== 1)
                K.ribs(i ? 0xd9d2bf : 0x3f6fa8, 0.5, RIB.x, 0.5).prism(
                  [
                    [Y0 + 2.88, 0.42],
                    [Y0 + 2.94, 0.42],
                    [Y0 + 2.3, 1.75],
                    [Y0 + 2.24, 1.75],
                  ],
                  Math.min(xi, xe),
                  Math.max(xi, xe)
                );
            });
          });
          // the pub: green tiles below, cream above, two gables of black and white over its front
          const b = [4.2, 14.2, -10, 0],
            yt = Y0 + g + sh,
            GN = 0x1d4736,
            GOLD = 0xd8b23a,
            cream = 0xe9e0c6;
          walls(K, b, Y0, yt, cream);
          roof(K, b, yt, P.gable(3.3), slate, { gable: true, ridge: 'x', wall: cream, ov: 0.35, ovg: 0.12 });
          stack(K, 13.8, -5, yt + 2, yt + 5, 2.2, 5);
          stack(K, 4.6, -5, yt + 2, yt + 5, 2.2, 5, wall, false);
          for (const x of [6.5, 11.9]) {
            const q = [x - 1.7, x + 1.7, -4, 0.35];
            walls(K, q, Y0 + g - 0.1, yt + 0.4, cream);
            roof(K, q, yt + 0.4, P.gable(2.1), slate, {
              gable: true,
              ridge: 'z',
              wall: cream,
              ov: 0.2,
              ovg: 0.14,
            });
            face(K, q, 'f', () => {
              for (const s of [-1, 1]) sash(K, s * 0.62, Y0 + g + 0.7, 1.1, 1.7, 2, { trim: null });
              K.ink(0x33302c);
              for (const u of [-0.95, -0.32, 0.32, 0.95])
                K.rect(u - 0.06, yt + 0.5, u + 0.06, yt + 2.3 - Math.abs(u) * 1.1, 0.155);
              K.rect(-1.75, yt + 0.42, 1.75, yt + 0.58, 0.157);
            });
          }
          for (const f of 'fr')
            face(K, b, f, wd => {
              K.ribs(GN, 0.3, RIB.y, 0.25).slab(-wd / 2 - 0.02, wd / 2 + 0.02, Y0, Y0 + g - 0.7, 0, 0.14, {
                skip: '-y-z',
              });
              K.ink(GN).slab(-wd / 2 - 0.05, wd / 2 + 0.05, Y0 + g - 0.75, Y0 + g - 0.1, 0, 0.28, { skip: '-z' });
              K.ink(GOLD).greek(-2.6, Y0 + g - 0.6, 5.2, 0.6, 1, 0.295);
              for (const x of f === 'f' ? [-3.7, -1.9, 1.9, 3.7] : [-3, 0, 3]) {
                K.ink(GOLD).rect(x - 0.72, Y0 + 0.95, x + 0.72, Y0 + 2.85, 0.155);
                K.glass(GLASS.room, Y0 + 1, 0x2a2010).rect(x - 0.65, Y0 + 1.02, x + 0.65, Y0 + 2.78, 0.167);
                K.ink(GN).rect(x - 0.03, Y0 + 1.02, x + 0.03, Y0 + 2.78, 0.179);
              }
              sash(K, 0, Y0 + g + 0.75, 1.1, 1.55, 2);
              if (f === 'r') return;
              K.ink(0x5a2a1e).rect(-0.8, Y0, 0.8, Y0 + 2.4, 0.155);
              K.glass(GLASS.room, Y0 + 1.2, 0x2a2010);
              for (const s of [-1, 1]) K.rect(s * 0.4 - 0.27, Y0 + 1.1, s * 0.4 + 0.27, Y0 + 2.2, 0.167);
              // baskets of flowers, lanterns
              [-4.6, -2.8, -1.1, 1.1, 2.8, 4.6].forEach((x, i) => {
                K.leaf(0x4a7a34).slab(x - 0.34, x + 0.34, Y0 + 2.5, Y0 + 2.98, 0.3, 0.85, { t: [0.05, 0.05] });
                K.leaf([0xd0405a, 0xe9e0e6, 0x9a5ab0][i % 3]).slab(
                  x - 0.29,
                  x + 0.29,
                  Y0 + 2.98,
                  Y0 + 3.14,
                  0.35,
                  0.8,
                  { t: [0.08, 0.08], skip: '-y' }
                );
              });
              for (const x of [-4.4, 4.4])
                K.lampInk(0xffdf9e, LAMP.night, 1.8).slab(x - 0.12, x + 0.12, Y0 + 3.85, Y0 + 4.2, 0.1, 0.35);
            });
          // its sign on an arm
          K.ink(IRON).slab(4.62, 4.7, Y0 + 5.9, Y0 + 5.98, 0, 1.7);
          K.ink(GOLD).slab(4.6, 4.72, Y0 + 4.4, Y0 + 5.85, 0.55, 1.6);
          for (const s of [-1, 1])
            K.at(K.frame(4.66 + s * 0.06, Y0 + 5.12, 1.075, (s * Math.PI) / 2), () => {
              K.ink(0x7a231d).rect(-0.45, -0.62, 0.45, 0.62, 0.012);
              K.ink(0xe9e0c6).circ(0, 0.1, 0.3, 0.024, 8);
            });
          return 32;
        },
        tower: K =>
          tower(K, STYLE.british, {
            w: 26,
            d: 24,
            floors: 30,
            form: 'step',
            band: 0xc4c9c8,
            body: 0x6f7f86,
            tint: 0x24485a,
            mast: 8,
          }),
      };
    },
  };
  /* what the high houses of a style are walled with, far off, where that is not its palette, and their flat roofs */
  const FLATS = { brazilian: { walls: [0xf2efe6, 0xe3e0d6, 0xeeeae0, 0xd6dad8], top: 0xaaa69a } };
  /* the kinds a style has over the nine: js/city.js lays them where its table `OWN` says */
  const MORE = { brazilian: ['hill', 'hill-b', 'point-b', 'point-c'] };
  const PALETTE = {
    russian: [0x5f8f72, 0x4f7396, 0xc79a4a, 0x8a5a3a],
    northern: [0xe6dcc0, 0xc9a070, 0xb9c0b4, 0xd9b48a],
    mediterranean: [0xe8c98a, 0xf2e8d2, 0xe0a070, 0xd9b48a],
    american: [0xf0eee4, 0xd9c27a, 0x8fa3b0, 0xb0b89a],
    latin: [0xe0a93f, 0x3a8fa8, 0xd9705a, 0x7fb07a],
    chinese: [0xdedad0, 0xc9b9a0, 0xb9c4c4, 0xd9c8b8],
    japanese: [0xe9e4d6, 0xc9b99a, 0xb4b0a6, 0xd9d4c8],
    indian: [0xead4a8, 0x7fb4c9, 0xe0a0a0, 0xa8d0a0],
    arabian: [0xf2ede0, 0xdcc7a0, 0xe6d8b8, 0xd9c4a8],
    african: [0xe6dcc0, 0xc9905a, 0x8fb0b8, 0xd9c08a],
    turan: [0xf0e9da, 0xd4b588, 0xa9cad4, 0xcf9468],
    tropical: [0xead09a, 0xb6d2bf, 0xe6bcae, 0xb3cbd9],
    brazilian: [0xe8b23a, 0x3f94b4, 0xd96a5a, 0x5fae8c],
    british: [0x9e5240, 0xc4a873, 0xe6dfcd, 0x7e4537],
  };
  /* a second colour of a style's liveries: the metal of its towers' heads — gold, steel, blue */
  const CROWN = { turan: [0xdcae42, 0xc4cdd2, 0x2a6fa0, 0xdcae42] };
  const BUDGET = { house: 1500, block: 6500, shop: 2500, landmark: 3000, tower: 3500, hill: 2000, point: 2000 };
  for (const k of STYLES) {
    const S = STYLE[k],
      kinds = { ...TABLE[k](S), landmark: K => LANDMARK[k](K, S) };
    INFRA.def('town-' + k, {
      group: 'town',
      title: S.title + ' town',
      place: 'side',
      z: 16,
      variants: [...KINDS, ...(MORE[k] || [])],
      liveries: Object.fromEntries(
        PALETTE[k].map((c, i) => ['abcd'[i], { wall: c, ...(CROWN[k] && { crown: CROWN[k][i] }) }])
      ),
      budget: 6500,
      len: 20,
      clean: 1,
      build: (K, o) => ({ len: kinds[o.variant](K) }),
    });
  }
  /* What stands behind a town's streets, as far as one sees: houses and blocks in a few faces each — a box under
     its roof, a pane or two that light by night. The generator (js/city.js) scatters them behind the rows it builds
     in full, thinning out with the distance: a town does not end at its second street. Liveries: a style's four
     wall colours under its roof (`<style>-a` … `-d`) */
  const ROOFS = {
    russian: 0x7d848a,
    northern: 0x3d4350,
    mediterranean: 0xb8603c,
    american: 0x5a5c60,
    latin: 0xb2643c,
    chinese: 0x4d5863,
    japanese: 0x414c5c,
    indian: 0xb5ab9a,
    arabian: 0xd2c6aa,
    african: 0x9a5a3c,
    turan: 0xa3adb1,
    tropical: 0x96695a,
    brazilian: 0xb8643e,
    british: 0x474d59,
  };
  INFRA.def('town-far', {
    group: 'town',
    title: 'A building far off',
    place: 'side',
    z: 30,
    variants: ['house', 'house-b', 'block', 'tall', 'lane', 'track', 'hill', 'point'],
    // (`high`, `top`: the walls and the roof of a block or a tower)
    liveries: Object.fromEntries(
      STYLES.flatMap(k =>
        PALETTE[k].map((c, i) => [
          k + '-' + 'abcd'[i],
          { wall: c, roof: ROOFS[k], high: FLATS[k]?.walls[i] ?? c, top: FLATS[k]?.top ?? ROOFS[k] },
        ])
      )
    ),
    len: 30,
    budget: 180, // (a hill of houses, a point; the others under 80)
    clean: 1,
    build(K, o) {
      const v = o.variant;
      // (100 m of a road in two triangles — asphalt, or a village's earth: what runs between the far houses)
      if (v === 'lane' || v === 'track') {
        K.road(v === 'lane' ? 0x55575a : 0x8f7f62, 2.6).slab(-50, 50, 0, 0.07, -2.6, 2.6, { skip: '-y' });
        return { len: 100 };
      }
      // (z = 0 its front, toward the line)
      if (v === 'house' || v === 'house-b') {
        const [w, d, h, rh] = v === 'house' ? [9, 7, 3.2, 2.6] : [8, 10, 5.8, 3];
        K.ink('wall').slab(-w / 2, w / 2, 0, h, -d, 0, { skip: '-y+y' });
        if (v === 'house') {
          K.ink('roof').prism(
            [
              [h, -d - 0.5],
              [h, 0.5],
              [h + rh, -d / 2],
            ],
            -w / 2 - 0.4,
            w / 2 + 0.4
          );
        } else {
          K.ink('roof').slab(-w / 2 - 0.4, w / 2 + 0.4, h, h + rh, -d - 0.4, 0.4, { t: [w / 2, 0] });
        }
        K.glass(GLASS.room, 1.2);
        for (const x of [-w / 4, w / 4]) K.rect(x - 0.7, 1.2, x + 0.7, 2.4, 0.02);
        if (v === 'house-b') {
          K.glass(GLASS.room, 4);
          K.rect(-0.7, 4, 0.7, 5.2, 0.02);
        }
        return { len: 12 };
      }
      // (a quarter on a slope, `morro` in little: four steps of houses)
      if (v === 'hill') {
        const rnd = seeded(77);
        for (let t = 0; t < 4; t++)
          for (let i = 0; i < 4; i++) {
            const x = -11 + i * 5.5,
              y = t * 2.7 + 2.8 + rnd() * 3.4,
              z = -t * 4.6 - rnd() * 1.2;
            K.ink(['wall', 0xa8603f, 0xd2cabb, 0xb57a58][(i + t * 3) % 4]);
            K.slab(x, x + 5.3, 0, y, z - 4.6, z, { skip: '-y-z' });
            if ((i + t) % 2)
              K.glass(GLASS.room, y - 1.8).at([x + 2.6, 0, z], () => K.rect(-0.9, y - 1.8, 0.9, y - 0.7, 0.03));
            if (rnd() < 0.4) K.ink(0x2f6fb0).slab(x + 1, x + 2, y, y + 0.9, z - 2, z - 1, { skip: '-y-z-x+x' });
          }
        return { len: 22 };
      }
      // (a white point of twenty storeys, a strip in the palette's colour up its middle)
      if (v === 'point') {
        const [w, d, h] = [18, 15, 58];
        K.ink('high').slab(-w / 2, w / 2, 0, h, -d, 0, { skip: '-y-z' });
        K.slab(-w / 2 + 2.4, w / 2 - 2.4, h, h + 3, -d + 1, -3, { skip: '-y-z' });
        K.slab(-3, 3, h + 3, h + 7, -d + 3, -5, { skip: '-y-z' });
        K.ink('wall').rect(-0.8, 3.6, 0.8, h, 0.03);
        for (const s of [-1, 1])
          K.at(K.frame((s * w) / 2, 0, -d / 2, (s * Math.PI) / 2), () => K.rect(-1, 3.6, 1, h, 0.03));
        for (let f = 0; f < 19; f++)
          for (const s of [-1, 1]) {
            const y = 4.6 + f * 2.8;
            K.glass(GLASS.room, y).rect(s < 0 ? -w / 2 + 0.6 : 1.8, y, s < 0 ? -1.8 : w / 2 - 0.6, y + 1.5, 0.03);
          }
        return { len: 20 };
      }
      const [w, d, n] = v === 'block' ? [34, 12, 5] : [20, 18, 14];
      K.ribs('high', 3, RIB.y, 0.5).slab(-w / 2, w / 2, 0, n * 3, -d, 0, { skip: '-y+y' });
      K.ink('top').slab(-w / 2 - 0.2, w / 2 + 0.2, n * 3, n * 3 + 0.5, -d - 0.2, 0.2);
      for (let f = 0; f < n; f++) {
        K.glass(GLASS.room, f * 3 + 1.2);
        for (const s of [-1, 1]) K.rect(s < 0 ? -w / 2 + 1 : 1, f * 3 + 1.2, s < 0 ? -1 : w / 2 - 1, f * 3 + 2.4, 0.02);
      }
      return { len: w + 2 };
    },
  });
  /* A quarter of a town a long way off, 100 m by 100 (its middle at the origin) — always seen out of focus: a dozen
     boxes with a front, two ends and a roof, a few trees of four faces, windows as whole bands of light.
     <style>-low: houses, -mid: blocks of flats, -high: towers among them, each in two layouts; -hill
     (a style that has it, `MORE`): houses up a slope of its own, under 420 triangles; `green`: a boulevard
     (what leads on to a landmark), `lawn`: what one stands on. js/city.js `far` lays thousands */
  INFRA.def('town-quarter', {
    group: 'town',
    title: 'A quarter far off, 100 m',
    place: 'side',
    z: 80,
    variants: [
      ...STYLES.flatMap(k =>
        ['low', 'mid', 'high', ...(MORE[k]?.includes('hill') ? ['hill'] : [])].flatMap(q => [
          k + '-' + q + '-a',
          k + '-' + q + '-b',
        ])
      ),
      'green',
      'lawn',
    ],
    len: 100,
    budget: 420,
    clean: 1,
    build(K, o) {
      const [style, kind, lay] = o.variant.split('-'),
        rnd = seeded(lay === 'b' ? 911 : 407),
        ground = (col, y = 0.9) => K.ink(col).quadO([-50, y, 50], [50, y, 50], [50, y, -50], [-50, y, -50], [0, 1, 0]),
        tree = (x, z, h, col = 0x4c7a36) =>
          K.ink(col).slab(x - h * 0.36, x + h * 0.36, 0.9, h, z - h * 0.36, z + h * 0.36, {
            skip: '-y-z',
            t: [h * 0.2, h * 0.2],
          });
      if (style === 'green' || style === 'lawn') {
        ground(0x6d9a45);
        if (style === 'lawn') {
          // (beds down its sides)
          K.ink(0x4c7a36);
          for (const s of [-1, 1])
            for (const z of [-26, 26]) K.slab(s * 40 - 3, s * 40 + 3, 0.9, 1.9, z - 16, z + 16, { skip: '-y-z' });
        }
        if (style === 'green') {
          K.ink(0xcbb994).quadO([-7, 1.2, 50], [7, 1.2, 50], [7, 1.2, -50], [-7, 1.2, -50], [0, 1, 0]);
          for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tree(s * (24 + rnd() * 3), 42 - i * 17, 8 + rnd() * 2);
        }
        return { len: 100 };
      }
      if (kind === 'hill') {
        const col = [...PALETTE[style], 0xa8603f, 0xb57a58, 0xd2cabb, 0xa8603f];
        for (let t = 0; t < 6; t++) {
          const z = 46 - t * 16,
            y = 0.9 + t * 4.6;
          K.ink(t % 2 ? 0x6f8a48 : 0x8a7a54).slab(-50, 50, 0.9, y + 0.6, z - 16, z, { skip: '-y-z' });
          for (let i = 0; i < 6; i++) {
            const x = -49 + i * 16.4 + rnd() * 2,
              zf = z - 1 - rnd() * 5,
              h = y + 3 + rnd() * 6;
            K.ink(col[Math.floor(rnd() * 8)]).slab(x, x + 10.5 + rnd() * 4.5, y, h, zf - 9, zf, { skip: '-y-z' });
            if ((i + t) % 3 === 0)
              K.glass(GLASS.room, h - 2.6).at([x, 0, zf], () => K.rect(1, h - 2.6, 9, h - 1.2, 0.2));
          }
        }
        // (trees on the steps, between the houses)
        for (let i = 0; i < 5; i++) {
          const x = -40 + i * 19 + rnd() * 6,
            y = 0.9 + (i + 1) * 4.6;
          K.ink(i % 2 ? 0x4c7a36 : 0x5d8a3c);
          K.slab(x - 3, x + 3, y, y + 9, 25 - i * 16, 31 - i * 16, { skip: '-y-z', t: [1.6, 1.6] });
        }
        return { len: 100 };
      }
      const flat = kind !== 'low' && FLATS[style],
        wall = flat ? flat.walls : PALETTE[style],
        roof = flat ? flat.top : ROOFS[style],
        // (z: its front) a body of three faces and a roof; `bands`: rows of windows lit by night
        body = (x, z, w, d, h, col, bands, pitch) => {
          K.ink(wall[col % 4]).slab(x - w / 2, x + w / 2, 0.9, h, z - d, z, { skip: '-y-z' + (pitch ? '+y' : '') });
          if (pitch)
            K.ink(roof).slab(x - w / 2, x + w / 2, h, h + pitch, z - d, z, { skip: '-y-z', t: [w * 0.12, d * 0.42] });
          else
            K.ink(roof).quadO(
              [x - w / 2, h + 0.1, z],
              [x + w / 2, h + 0.1, z],
              [x + w / 2, h + 0.1, z - d],
              [x - w / 2, h + 0.1, z - d],
              [0, 1, 0]
            );
          for (let b = 0; b < bands; b++) {
            const y = 3 + ((h - 5) * (b + 0.4)) / bands,
              s = b % 2 ? 1 : -1;
            K.glass(GLASS.room, y).at(K.frame(x, 0, z), () =>
              K.rect(s < 0 ? -w / 2 + 1 : 1, y, s < 0 ? -1 : w / 2 - 1, y + 1.7, 0.2)
            );
          }
        };
      ground(kind === 'low' ? 0x74884c : 0x85876c);
      if (kind === 'low')
        for (let i = 0; i < 9; i++)
          body(
            -34 + (i % 3) * 34 + rnd() * 10 - 5,
            40 - Math.floor(i / 3) * 34 + rnd() * 6,
            10 + rnd() * 7,
            9,
            4 + rnd() * 3,
            i + Math.floor(rnd() * 2),
            i % 2,
            3
          );
      else if (kind === 'mid')
        for (let i = 0; i < 6; i++)
          body(
            (i % 2 ? 25 : -25) + rnd() * 6 - 3,
            44 - Math.floor(i / 2) * 34 + rnd() * 5,
            30 + rnd() * 14,
            13,
            11 + rnd() * 7,
            i + Math.floor(rnd() * 3),
            2
          );
      else {
        body(-24, 34, 20, 18, 36 + rnd() * 10, 0, 5);
        body(20 + rnd() * 8, -8, 24, 18, 46 + rnd() * 14, 2, 6);
        body(24, 44, 36, 13, 15, 1, 2);
        body(-22, -26, 38, 13, 17, 3, 2);
      }
      for (let i = 0; i < 6; i++)
        tree(-43 + i * 16 + rnd() * 6, 46 - (i % 3) * 34, 6 + rnd() * 4, i % 2 ? 0x4c7a36 : 0x5d8a3c);
      return { len: 100 };
    },
  });
  /* a pavement laid in a pattern: the two stones of the waves along it; the others' are plain */
  const PAVES = { brazilian: [0xcbc7ba, 0x4a4a48] };
  /* 100 m of a street along the line (z = 0 its middle): the roadway, a kerb and a pavement each side as high as
     the buildings' floors, the style's lamps along the far pavement. The generator (js/city.js) lays one before
     every row of buildings */
  INFRA.def('town-street', {
    group: 'town',
    title: 'Street, 100 m',
    place: 'side',
    z: 16,
    variants: STYLES,
    len: 100,
    budget: 1200,
    clean: 1,
    build(K, o) {
      K.road(0x4a4b4d).slab(-50, 50, 0, 0.07, -3.4, 3.4, { skip: '-y-x+x' });
      K.ink(0xd9d6c8);
      for (let x = -49; x < 46; x += 8)
        K.quadO([x, 0.075, -0.07], [x + 3, 0.075, -0.07], [x + 3, 0.075, 0.07], [x, 0.075, 0.07], [0, 1, 0]);
      for (const s of [-1, 1]) {
        /* (Central Asia's: water runs along the street in its channel, brimful, a slab over it here and there; the
           trees js/city.js plants stand on its bank) */
        const aryk = s > 0 && o.variant === 'turan';
        if (aryk) {
          K.ink(0xb9b5a8).slab(-50, 50, 0, Y0, 3.4, 3.54, { skip: '-y-x+x' });
          K.glass(GLASS.dark, 0, 0x4d7f88).quadO(
            [-50, 0.165, 4.36],
            [50, 0.165, 4.36],
            [50, 0.165, 3.54],
            [-50, 0.165, 3.54],
            [0, 1, 0]
          );
          K.ink(0xa8a498);
          for (const x of [-37.5, -12.5, 12.5, 37.5])
            K.slab(x - 1.1, x + 1.1, 0.12, Y0 + 0.06, 3.4, 4.4, { skip: '-y' });
        }
        const z0 = s < 0 ? -5.5 : 3.4,
          pv = PAVES[o.variant],
          y = Y0 + 0.01;
        K.ink(pv ? pv[0] : 0x9a988f).slab(-50, 50, 0, Y0, s < 0 ? -5.5 : aryk ? 4.36 : 3.4, s < 0 ? -3.4 : 5.5, {
          skip: '-y-x+x',
        });
        if (pv) K.ink(pv[1]);
        for (let i = 0; pv && i < 80; i++) {
          const x = -50 + i * 1.25,
            [za, zb] = i % 2 ? [z0 + 1.1, z0 + 0.35] : [z0 + 0.35, z0 + 1.1];
          K.quadO([x, y, za], [x + 1.25, y, zb], [x + 1.25, y, zb + 0.6], [x, y, za + 0.6], [0, 1, 0]);
        }
      }
      for (const x of [-37.5, -12.5, 12.5, 37.5]) B.lamp(K, x, -4.1, Y0, STYLE[o.variant].lamp);
      return { len: 100 };
    },
  });
  return { KINDS, MORE, PALETTE, BUDGET, house, flats, shops, tower, kind: n => n.split('-')[0] };
})();
