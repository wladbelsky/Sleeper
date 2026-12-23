'use strict';
/* The high-speed set of the European / 1435 mm theme (stage 11, part 3; see js/stock-european.js for the theme):
   `eur-hs-end` with its cab in a wedge of a nose five metres long, `eur-hs-car`, `eur-hs-panto` under the pantograph,
   `eur-hs-bistro`. Low and smooth: one dark belt of windows from end to end, a thin line of colour under it that rises
   over the nose, skirts down to the bogies. An original design: no class, works or operator is copied. */
(() => {
  const G = EUR.G,
    hw = 1.47,
    GAP = 0.24,
    X = 12.2,
    BOG = 8.7,
    Y = { f: 0.92, sole: 1.2, b0: 1.84, b1: 1.95, w0: 2.08, w1: 2.98, cant: 3.2, top: 3.86 },
    GASKET = 0x15171a;
  const LIVERIES = {
    silver: { body: 0xc9cdd0, belt: 0x1d2126, band: 0x8e1f3c, roof: 0xa9adb0, frame: 0x4a4e52, trim: 0xd8dada, panto: 0x8a8e91 },
    navy: { body: 0x1d2d52, belt: 0x10151f, band: 0xe0b23c, roof: 0x8f9498, frame: 0x34383d, trim: 0xc8cacb, panto: 0x8a8e91 },
    cream: { body: 0xe9e2cf, belt: 0x24282a, band: 0x2f6b52, roof: 0xb4b2a8, frame: 0x55575a, trim: 0xd8d4c4, panto: 0x8a8e91 },
    red: { body: 0xa3222a, belt: 0x1b1d20, band: 0xe6e3d8, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xd0d2d2, panto: 0x8a8e91 },
    graphite: { body: 0x565c62, belt: 0x14171a, band: 0xe2741c, roof: 0x7c8186, frame: 0x2c2f33, trim: 0xc8cacb, panto: 0x8a8e91 },
  }; // prettier-ignore
  const section = K =>
    K.section({
      hw,
      y0: Y.f,
      y1: Y.cant,
      y2: Y.top,
      ys: [Y.sole, Y.b0, Y.b1, Y.w0, Y.w1],
      n: 6,
      pow: 2.15,
      tumble: 0.1,
      tumbleY: Y.b0,
    });
  const paint = K => z => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else if (z === 4) K.ink('belt');
    else K.ink('body');
  };
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, ...o }));
  const panes = (K, list) => {
    for (const w of list)
      K.pane(w.x - w.w / 2, w.y0 ?? Y.w0 + 0.05, w.x + w.w / 2, Y.w1 - 0.05, {
        mode: w.mode,
        r: 0.14,
        frame: GASKET,
        fw: 0.02,
        off: 0.012,
      });
  };
  /* a plug door: the doorway, its one leaf on a bone that steps out and slides by dx */
  function door(K, s, x0, x1, dx, list) {
    const b = K.bone('door', [0, 0, 0]),
      y0 = Y.sole + 0.03,
      y1 = 3.12;
    list.push({ b, dx, dz: s * 0.06 });
    K.glass(GLASS.doorway, y0).rect(x0, y0, x1, y1, 0.008);
    K.rig(b, () => {
      K.ink('band').rect(x0, y0, x1, y1, 0.02);
      K.pane(x0 + 0.17, 2.1, x1 - 0.17, 2.94, { mode: GLASS.vestibule, r: 0.1, frame: GASKET, fw: 0.025, off: 0.022 });
    });
    K.ink('frame').slab(x0, x1, 0.62, 0.68, -0.26, 0.03);
  }
  const slide = doors => (b, st) => {
    for (const d of doors) {
      b[d.b].z = d.dz * Math.min(1, st.doors * 4);
      b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
    }
  };
  /* the bellows to the next car, round the whole of an end */
  const bellows = (K, s, x) => {
    const a = s > 0 ? x : -x - GAP + 0.03;
    K.ribs(0x191a1c, 0.07, RIB.x, 1).slab(a, a + GAP - 0.03, 1.02, 3.6, -1.24, 1.24);
    PARTS.couplerKnuckle(K, s, x + GAP, 0.86, 0);
  };
  const skirt = (K, x0, x1) => K.ink('frame').slab(x0, x1, 0.34, Y.f, -1.34, 1.34);
  /* a long low housing on the roof */
  const hump = (K, x0, x1) =>
    K.ribs('roof*0.9', 0.12, RIB.x, 0.6).slab(x0, x1, Y.top - 0.16, Y.top + 0.07, -0.7, 0.7, { t: [0.4, 0.2] });

  /* o: panto, bistro */
  function car(K, o = {}) {
    const ring = section(K),
      ink = paint(K),
      doors = [];
    PARTS.hood(K, ring, -X, X, (z, end) => (end && z !== 'roof' ? K.ink('body*0.85') : ink(z)));
    for (const s of [-1, 1]) {
      K.side(s, hw, () => {
        if (o.bistro) {
          // a bar with wide panes, lit all night; the galley behind small ones; its name in letters no one can read
          panes(K, [
            ...row(4, 2.5, 2.1, { x: 5.0, mode: GLASS.bright }),
            ...row(2, 1.8, 0.7, { x: -1.6, y0: 2.55, mode: GLASS.frosted }),
            ...row(3, 1.9, 1.4, { x: -6.4 }),
          ]);
          K.ink('trim').greek(-3.3, 1.42, 1.9, 0.22, 1, 0.012);
        } else panes(K, row(10, 1.92, 1.5));
        door(K, s, -11.45, -10.55, 0.94, doors);
        if (!o.bistro) door(K, s, 10.55, 11.45, -0.94, doors);
      });
      bellows(K, s, X);
    }
    skirt(K, -6.9, 6.9);
    K.sym(() => K.ink('frame').slab(-12.15, -10.7, 0.46, Y.f, 0.5, 1.34).slab(10.7, 12.15, 0.46, Y.f, 0.5, 1.34));
    hump(K, -8.6, -4.2);
    let p = null;
    if (o.panto) {
      p = PARTS.pantoArm(K, 4.6, Y.top - 0.05, 1);
      // a well in the roof between two low walls, the cable from it to the rear
      K.ink('roof*0.92');
      K.sym(() => K.slab(2.6, 6.8, Y.top - 0.4, Y.top + 0.2, 0.94, 1.02, { t: [0.6, 0] }));
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [7.6, 9.7, 11.7]) K.cyl([x, Y.top - 0.04, 0], [x, Y.top + 0.2, 0], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube([[5, Y.top + 0.2, 0], [7.6, Y.top + 0.22, 0], [11.7, Y.top + 0.22, 0], [12.2, Y.top + 0.1, 0]], 0.03, 4); // prettier-ignore
    } else hump(K, 4.2, 8.6);
    PARTS.bogieCoach(K, -BOG, G);
    PARTS.bogieCoach(K, BOG, G);
    const CP = X + GAP,
      move = slide(doors);
    return {
      couplers: [-CP, CP],
      bogies: [-BOG, BOG],
      pose(b, st) {
        move(b, st);
        if (p) p.set(b, st.pantograph);
      },
    };
  }

  /* the end car. The nose: its top falls in a straight slope over the windscreen and a second, flatter one below it — a
     wedge, not a beak —, its sides close late; the line of colour climbs from the belt's foot up over the lamps */
  function end(K) {
    const XR = 12.5,
      X0 = 7.0,
      LN = 5.2,
      ring = section(K),
      NS = ring.sides,
      NR = ring.length - 1 - 2 * NS,
      ink = paint(K),
      doors = [],
      // (the profile of its top: u, height)
      PROFILE = [[0, Y.top], [0.12, 3.83], [0.24, 3.66], [0.5, 2.78], [0.62, 2.36], [0.8, 1.98], [0.92, 1.66], [1, 1.3]], // prettier-ignore
      top = u => {
        const k = Math.max(
            1,
            PROFILE.findIndex(p => p[0] >= u)
          ),
          [a, b] = [PROFILE[k - 1], PROFILE[k]];
        return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0]));
      },
      low = u => Y.f - 0.42 * smoothstep(0.62, 0.72, u) + 0.12 * smoothstep(0.86, 1, u),
      // (what is above the sole sinks with the top: each band keeps its share of the height)
      up = (u, y) => {
        const b = Y.f - 0.2 * u;
        return b + ((y - Y.f) / (Y.top - Y.f)) * (top(u) - b);
      },
      wide = u => (1 - Math.pow(u, 3.2) * 0.62) * (1 - 0.1 * smoothstep(0.2, 0.6, u)),
      at = u => ring.map(([y, z]) => [X0 + LN * u, y <= Y.f ? low(u) : up(u, y), z * wide(u)]),
      US = [0, 0.12, 0.24, 0.37, 0.5, 0.62, 0.72, 0.8, 0.86, 0.92, 0.97, 1],
      st = [{ pts: ring.map(([y, z]) => [-XR, y, z]) }, ...US.map(u => ({ pts: at(u) }))];
    K.loft(st, {
      crease: 34,
      cell(i, j) {
        const z = ring.zone(j),
          e = z === 'roof' ? Math.min(j - NS, NR - 1 - (j - NS)) : -1;
        // (i: 0 the body; then the nose's strips: the windscreen the third and the fourth, a window beside it, the lamps
        // low by the tip)
        if ((i === 3 || i === 4) && e >= 1) K.glass(GLASS.cab, Y.cant);
        else if ((i === 3 || i === 4) && z === 'roof') K.ink('belt');
        else if (i === 2 && z === 4) K.glass(GLASS.cab, Y.w0);
        else if (i === 8 && z === 4) K.lampInk(0xfff1cf, LAMP.fw, 1.3);
        else if (i === 9 && z === 4) K.lampInk(0xff2a1a, LAMP.fr, 1);
        else if (i >= 5 && z === 'roof') K.ink('body');
        else ink(z);
      },
    });
    K.capSym(st[st.length - 1].pts, [1, 0, 0], [0, 1], { cell: k => (K.ink(k === 0 ? 'frame' : 'body'), true) });
    K.capSym(st[0].pts, [-1, 0, 0], [0, 1], { cell: k => (K.ink(k < NS ? 'body*0.85' : 'roof'), true) });
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        panes(K, row(8, 1.92, 1.5, { x: -3.2 }));
        door(K, s, -11.75, -10.85, 0.94, doors);
        // the driver's own door, close behind the nose
        K.ink('body*0.95').rect(5.9, Y.sole + 0.03, 6.5, 3.05, 0.012);
        K.ink('band').rect(5.9, Y.b0, 6.5, Y.b1, 0.014);
        K.pane(6.02, 2.14, 6.38, 2.86, { mode: GLASS.cab, r: 0.08, frame: GASKET, fw: 0.02, off: 0.014 });
      });
    bellows(K, -1, XR);
    skirt(K, -7.1, 5.6);
    K.sym(() => K.ink('frame').slab(-12.45, -11, 0.46, Y.f, 0.5, 1.34));
    hump(K, -8.6, -4.2);
    hump(K, -0.4, 4.4);
    PARTS.bogieCoach(K, -9, G);
    PARTS.bogieCoach(K, 7.75, G);
    const CP = XR + GAP;
    return { couplers: [-CP, CP], bogies: [-9, 7.75], pose: slide(doors) };
  }
  const def = (name, title, kind, build) =>
    STOCK.def('eur-hs-' + name, {
      theme: 'european',
      kind,
      // (it drives itself: nothing is uncoupled from it)
      ...(kind === 'loco' ? { power: 'electric', set: true } : {}),
      title,
      gauge: G,
      liveries: LIVERIES,
      build,
    });
  def('end', 'High-speed end car', 'loco', end);
  def('car', 'High-speed car', 'pass', K => car(K));
  def('panto', 'High-speed car with the pantograph', 'pass', K => car(K, { panto: true }));
  def('bistro', 'High-speed bistro car', 'pass', K => car(K, { bistro: true }));
})();
