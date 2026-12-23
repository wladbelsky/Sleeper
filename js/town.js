'use strict';
/* What a town is built of, style by style (MODELS.md §6, "Cities"): for each of the ten region styles one thing in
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
    else roof(K, b, yt, r.prof, r.ink, { ov: r.ov ?? 0.5, gable: r.gable, ridge: r.ridge, wall: h.wall, ovg: 0.25 });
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
    const yt = B.block(K, { ...S, rule: R }, b, o.n, { y0: Y0, door: (i, nb) => (o.doors ?? [nb >> 1]).includes(i) });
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
        K.ink('wall').slab(b[0] - 0.15, b[1] + 0.15, y0 + n * fh, y0 + n * fh + 0.8, b[2] - 0.15, b[3] + 0.15);
        return y0 + n * fh + 0.8;
      };
    foot(K, [-o.w / 2 - 2, o.w / 2 + 2, -o.d - 2, 2], 0);
    K.ink('wall*0.9').slab(-o.w / 2 - 1.5, o.w / 2 + 1.5, Y0, Y0 + 5, -o.d - 1.5, 1.5, { skip: '-y' });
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
    roof(K, b, y1, P.gable(o.rh ?? 4), rf, { gable: true, ridge: 'z', wall, ov: 0.4, ovg: 0.2 });
    face(K, b, 'f', () => {
      door(K, 0, Y0, 2, 3.4, { arch: o.arch ?? 'round', col: 0x5a4634, frame: o.trim ?? WHITE, fw: 0.2 });
      if (o.rose) K.glass(GLASS.room, y1 - 1).circ(0, y1 + 0.2, 1.1, 0.03, 12);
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
            extra: (K2, b, yt) => face(K2, b, 'f', () => win(K2, 0, yt + 0.5, 0.9, 1, { frame: WHITE, off: 0.06 })),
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
            extra: (K2, b, yt) => face(K2, b, 'f', () => win(K2, 0, yt + 0.9, 0.9, 1.2, { ...w, off: 0.06 })),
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
    brazilian: [0xe8b23a, 0x3f94b4, 0xd96a5a, 0x5fae8c],
  };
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
      liveries: Object.fromEntries(PALETTE[k].map((c, i) => ['abcd'[i], { wall: c }])),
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
    brazilian: 0xb8643e,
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
        const z0 = s < 0 ? -5.5 : 3.4;
        const pv = PAVES[o.variant],
          y = Y0 + 0.01;
        K.ink(pv ? pv[0] : 0x9a988f).slab(-50, 50, 0, Y0, z0, z0 + 2.1, { skip: '-y-x+x' });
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
