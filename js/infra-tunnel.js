'use strict';
/* Tunnels (see js/infra.js): the portal the line goes into a hill through, and the tunnel behind it as the camera
   sees it — cut open along its length: the far wall and the vault to a little past the crown, so that the train
   stays in sight (CONCEPT §5: the hill in front is cut away).
   - `tunnel-portal` stands across the line and looks toward −X (at the train that comes to it), its back at
     x = +len / 2 where the tunnel begins; turned round (π about y) it is the way out. Five kinds: dressed stone,
     brick, plain concrete, a square mouth (cut and cover), and the fast line's hood — the tube itself, cut on the
     slant;
   - `tunnel-lining`: 50 m of the cut-open tunnel, unit after unit: its lamps burn by day too (channel `fw`), a
     walkway, cable trays and refuges along the far wall. */
(() => {
  const { bar, archWall, MASONRY } = INFRA,
    R = 5, // the bore: upright to the springing, a half circle over it
    YC = 3.4,
    CONC = { wall: 0xa6a49c, trim: 0xb9b7ae, pitch: 1.25, depth: 0.18 };
  /* a wall across the line with the bore through it: its top at H, L each way, T thick each way from x = 0 */
  const face = (K, H, L, T, c, r = R) =>
    K.at(K.frame(0, H, 0, -Math.PI / 2), () => archWall(K, L, T, r, YC - H, -H, c, 16));
  /* a wing each side, in the wall's plane: from L out by `w`, its top going down from y1 to y2 */
  function wings(K, L, T, w, y1, y2, c) {
    K.sym(() => {
      K.ribs(c.wall, c.pitch, RIB.y, c.depth ?? 0.5).prism(
        [
          [0, L],
          [0, L + w],
          [y2, L + w],
          [y1, L],
        ],
        -T + 0.25,
        T - 0.25
      );
      K.ink(c.trim);
      bar(K, [0, y1 + 0.15, L], [0, y2 + 0.15, L + w], 2 * T - 0.1, 0.3);
    });
  }
  /* a fence along the top of a wall */
  function fence(K, x, y, L) {
    K.ink(0x55595c, KIND.metal);
    for (let z = -L; z <= L + 0.01; z += (2 * L) / 8) K.slab(x - 0.03, x + 0.03, y, y + 1.1, z - 0.03, z + 0.03);
    for (const h of [0.55, 1.1]) K.slab(x - 0.025, x + 0.025, y + h - 0.03, y + h + 0.03, -L, L);
  }
  /* a plate on the wall's face at height y: the tunnel's name and year, too small to read */
  const plate = (K, x, y, c) =>
    K.at(K.frame(x, y, 0, -Math.PI / 2), () => {
      K.ink(c.trim).rect(-1.0, -0.32, 1.0, 0.32, 0.03);
      K.ink(0x3a3a38).greek(-0.7, -0.16, 1.4, 0.32, 1, 0.04);
    });

  INFRA.def('tunnel-portal', {
    group: 'tunnel',
    clean: 0.8,
    title: 'Tunnel portal',
    place: 'line',
    variants: ['stone', 'brick', 'concrete', 'box', 'hood'],
    len: 2.2,
    budget: 1800,
    over: 1.6,
    build(K, o) {
      const v = o.variant;
      if (v === 'stone' || v === 'brick') {
        // a dressed face: the ring of arch stones and its keystone, a pilaster each side, a coping, stepped wings
        const c = MASONRY[v],
          H = 10.4,
          L = 7.6,
          T = 1.1;
        face(K, H, L, T, c);
        wings(K, L, T, 6.5, 8.6, 5.2, c);
        K.ink(c.trim).slab(-T - 0.15, T + 0.15, H, H + 0.35, -L - 0.15, L + 0.15);
        K.sym(() => {
          K.ribs(c.wall, c.pitch, RIB.y, 0.5).slab(-T - 0.3, -T, 0, H, 5.9, 7.0, { skip: '-y+x' });
          K.ink(c.trim);
          K.slab(-T - 0.38, -T, H - 0.5, H, 5.8, 7.1, { skip: '+x' });
          K.slab(-T - 0.38, -T, 0, 0.6, 5.8, 7.1, { skip: '+x-y' });
        });
        K.ink(c.trim).slab(-T - 0.14, -T, YC + R - 0.15, YC + R + 1.05, -0.42, 0.42, { skip: '+x' });
        plate(K, -T, 9.55, c);
        return { len: 2.2 };
      }
      if (v === 'concrete') {
        // a plain face, a lip over the mouth, a fence along its top
        const H = 9.8,
          L = 9.4,
          T = 0.9;
        face(K, H, L, T, CONC);
        wings(K, L, T, 5.5, H - 0.8, 3.2, CONC);
        K.ink(CONC.trim).slab(-T - 1.1, -T, H - 0.55, H, -L, L, { skip: '+x' });
        fence(K, -T - 0.9, H, L - 0.2);
        plate(K, -T, YC + R + 0.75, CONC);
        return { len: 1.8, over: 2.2 };
      }
      if (v === 'box') {
        // cut and cover: a square mouth under a deep lintel, the street's fence over it
        const H = 9.0,
          L = 7.2,
          T = 0.9,
          HO = 7.4;
        K.ribs(CONC.wall, CONC.pitch, RIB.y, CONC.depth);
        K.slab(-T, T, HO, H, -L, L);
        K.sym(() => K.slab(-T, T, 0, HO, R, L, { skip: '-y+y' }));
        wings(K, L, T, 4.5, H - 0.6, 4.0, CONC);
        K.ink(CONC.trim).slab(-T - 0.12, T + 0.12, H, H + 0.3, -L - 0.12, L + 0.12);
        K.ink(0x8f8d86).slab(-T - 0.1, -T, HO, HO + 0.45, -R - 0.3, R + 0.3, { skip: '+x' });
        fence(K, 0, H + 0.3, L - 0.2);
        plate(K, -T, HO + 1.0, CONC);
        return { len: 1.8, over: 0.8 };
      }
      // the hood: the tube stands out of the hill and is cut on the slant — its floor reaches furthest
      const RO = R + 0.6,
        N = 16,
        X1 = 5.6,
        XT = -7.6,
        ring = r => {
          const p = [[0, -r]];
          for (let k = 0; k <= N; k++) {
            const a = Math.PI * (1 - k / N);
            p.push([YC + r * Math.sin(a), r * Math.cos(a)]);
          }
          p.push([0, r]);
          return p;
        },
        cut = y => XT + (X1 - 2 - XT) * (y / (YC + RO)),
        skin = r =>
          ring(r).map(([y, z]) => [
            [cut(y), y, z],
            [X1, y, z],
          ]),
        outer = skin(RO),
        inner = skin(R);
      K.ink(0xb9b7ae).surf(outer, { out: [0, 1, 0], crease: 40 });
      K.ink(0x4a4a46).surf(inner, { out: [0, -1, 0], crease: 40 });
      K.ink(0xd2d0c7);
      for (let j = 0; j < outer.length - 1; j++)
        K.quadO(inner[j][0], inner[j + 1][0], outer[j + 1][0], outer[j][0], [-1, 0.6, 0]);
      // the collar where it comes out of the slope
      K.at(K.frame(X1 + 0.5, 9.6, 0, -Math.PI / 2), () => archWall(K, 8.6, 0.5, RO, YC - 9.6, -9.6, CONC, 16));
      K.ink(CONC.trim).slab(X1 - 0.1, X1 + 1.6, 9.6, 9.9, -8.7, 8.7);
      return { len: 15.2, over: 2.6 };
    },
  });

  INFRA.def('tunnel-lining', {
    group: 'tunnel',
    clean: 0.8,
    title: 'Tunnel, cut open, 50 m',
    place: 'line',
    variants: ['stone', 'concrete', 'box'],
    len: 50,
    budget: 900,
    build(K, o) {
      const v = o.variant,
        L = 25,
        TH = 0.7,
        ins = [],
        outs = [];
      if (v === 'box') {
        ins.push([0, -R], [7.4, -R], [7.4, 3.2]);
        outs.push([0, -R - TH], [7.4 + TH, -R - TH], [7.4 + TH, 3.2]);
      } else {
        // up the far wall, over the crown, 40° down the camera's side of it
        for (const [r, to] of [
          [R, ins],
          [R + TH, outs],
        ]) {
          to.push([0, -r]);
          for (let k = 0; k <= 10; k++) {
            const a = Math.PI - (k / 10) * ((130 * Math.PI) / 180);
            to.push([YC + r * Math.sin(a), r * Math.cos(a)]);
          }
        }
      }
      const g = pts =>
          pts.map(([y, z]) => [
            [-L, y, z],
            [L, y, z],
          ]),
        crease = v === 'box' ? 1 : 30;
      if (v === 'stone') K.ribs(0x4d473f, 0.5, RIB.y, 0.5);
      else K.ribs(0x56554f, 1.25, RIB.x, 0.35);
      K.surf(g(ins), { out: [0, -1, 1], crease });
      K.ink(0x38352f).surf(g(outs), { out: [0, 1, -1], crease });
      // the cut through the lining, pale
      K.ink(0xcfcac0).quadO(
        [-L, ...ins[ins.length - 1]],
        [L, ...ins[ins.length - 1]],
        [L, ...outs[outs.length - 1]],
        [-L, ...outs[outs.length - 1]],
        [0, 0.3, 1]
      );
      // along the far wall: a walkway, two cable trays, a lamp every 12.5 m, a refuge every 25 m, the way out in green
      K.ink(0x6a6862).slab(-L, L, 0, 0.75, -R, -R + 0.9, { skip: '-y-z' });
      K.ink(0x242526);
      for (const y of [2.25, 2.55]) K.slab(-L, L, y, y + 0.07, -R, -R + 0.22, { skip: '-z' });
      K.at(K.frame(0, 0, -R), () => {
        for (let x = -18.75; x < L; x += 12.5) {
          K.ink(0x242526).rect(x - 0.42, 2.98, x + 0.42, 3.2, 0.04);
          K.lampInk(0xffdf9a, LAMP.fw, 1.8).rect(x - 0.36, 3.02, x + 0.36, 3.16, 0.06);
        }
        for (const x of [-12.5, 12.5]) {
          K.ink(0xd8d8d0).rrect(x - 0.98, 0.75, x + 0.98, 2.2, 0.3, 0.012);
          K.ink(0x141413, KIND.dark).rrect(x - 0.9, 0.75, x + 0.9, 2.12, 0.26, 0.02);
        }
        K.lampInk(0x35e07a, LAMP.fw, 1.2).rect(-0.3, 1.72, 0.3, 1.98, 0.05);
      });
      return { len: 50, lamps: () => [1, 0, 0, 0] };
    },
  });
})();
