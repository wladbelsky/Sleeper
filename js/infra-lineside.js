'use strict';
/* What stands beside the line (see js/infra.js): distance and gradient posts, a telegraph pole, relay cabinets,
   fences and a noise wall by the panel, a pylon of the power line that crosses the railway. Each stands at its own
   foot on the far side of the line, its face toward +Z (the track and the camera). */
(() => {
  const { lattice, insulator } = INFRA,
    WHITE = 0xe6e6e0,
    BLACK = 0x1c1d1f,
    CONCRETE = 0xa9a79f;
  const side = (name, title, len, budget, variants, build) =>
    INFRA.def(name, { group: 'lineside', title, place: 'side', len, budget, ...(variants ? { variants } : {}), build });
  /* figures too small to read on a plate facing +Z at (x, y) */
  const figures = (K, x, y, w, h, z, col = BLACK) =>
    K.ink(col).at([0, 0, z], () => K.greek(x - w / 2, y - h / 2, w, h, 1, 0));

  side('side-post', 'Distance post', 2, 500, ['striped', 'plate', 'board', 'stone', 'stub'], (K, o) => {
    const v = o.variant;
    if (v === 'striped') {
      // a post in black and white bands, a blue plate of figures to each side of its head
      for (let k = 0; k < 6; k++)
        K.ink(k % 2 ? BLACK : WHITE).slab(-0.07, 0.07, k * 0.4, k * 0.4 + 0.4, -0.07, 0.07, { skip: k ? '-y' : '' });
      for (const s of [-1, 1])
        K.at(K.frame(s * 0.07, 2.2, 0.08, s * 0.5), () => {
          K.ink(0x1f4f9c).slab(s > 0 ? 0 : -0.42, s > 0 ? 0.42 : 0, -0.16, 0.16, -0.012, 0.012);
          figures(K, s * 0.21, 0, 0.26, 0.18, 0.014, WHITE);
        });
    } else if (v === 'plate') {
      // a white plate on a short post: the kilometre over the hundred metres
      K.ink(0x8f9396, KIND.metal).cyl([0, 0, 0], [0, 1.5, 0], 0.03, 0.03, 5, true);
      K.ink(WHITE).slab(-0.2, 0.2, 1.1, 1.75, 0.03, 0.05);
      figures(K, 0, 1.56, 0.26, 0.2, 0.052);
      figures(K, 0, 1.28, 0.14, 0.2, 0.052);
    } else if (v === 'board') {
      // a mile board: a white post with its figures down it
      K.ink(WHITE).slab(-0.09, 0.09, 0, 2.3, -0.05, 0.05, { t: [0, 0], skip: '-y' });
      K.slab(-0.2, 0.2, 1.6, 2.3, 0.05, 0.07);
      figures(K, 0, 2.08, 0.26, 0.26, 0.072);
      figures(K, 0, 1.78, 0.26, 0.2, 0.072);
    } else if (v === 'stone') {
      // a milestone: a round-headed stone, its head in yellow
      K.ink(WHITE).slab(-0.24, 0.24, 0, 0.62, -0.12, 0.12, { skip: '-y' });
      K.ink(0xe6c84a).slab(-0.24, 0.24, 0.62, 0.86, -0.12, 0.12, { t: [0.1, 0], skip: '-y' });
      figures(K, 0, 0.4, 0.3, 0.22, 0.122);
    } else {
      // a stub of concrete with a sloping face
      K.ink(WHITE).slab(-0.1, 0.1, 0, 1.1, -0.1, 0.1, { t: [0, 0.05], skip: '-y' });
      figures(K, 0, 0.8, 0.14, 0.3, 0.09);
    }
  });

  /* the red lamp hung on a train's last wagon (the user, 2026-12-23): a lantern of red glass that is seen from every
     side, on a bracket over the coupler (js/stock.js `consist` hangs it) */
  side('tail-lamp', 'Tail lamp', 1, 200, null, K => {
    K.ink(0x2a2c2e, KIND.metal).slab(-0.03, 0.03, 0, 0.2, -0.05, 0.05, { skip: '-y' });
    K.ink(0xd8a82a).cyl([0, 0.2, 0], [0, 0.26, 0], 0.13, 0.13, 8, true);
    K.lampInk(0xff2a1a, LAMP.rr, 1.6).cyl([0, 0.26, 0], [0, 0.48, 0], 0.11, 0.11, 8, false);
    K.ink(0xd8a82a).cyl([0, 0.48, 0], [0, 0.56, 0], 0.13, 0.06, 8, true);
    K.ink(0x2a2c2e, KIND.metal).slab(-0.012, 0.012, 0.56, 0.68, -0.05, 0.05, { skip: '-y' });
  });

  side('side-gradient', 'Gradient post', 2, 300, null, K => {
    // a post with two arms: each leans the way the line does on its side, the figure on it
    K.ink(WHITE).slab(-0.05, 0.05, 0, 1.7, -0.05, 0.05, { skip: '-y' });
    for (const [s, a] of [
      [-1, 0.16],
      [1, -0.1],
    ])
      K.at(K.frame(0, 1.5, 0.06, 0, s * a), () => {
        K.ink(WHITE).slab(s > 0 ? 0.03 : -0.75, s > 0 ? 0.75 : -0.03, -0.09, 0.09, -0.012, 0.012);
        figures(K, s * 0.4, 0, 0.4, 0.1, 0.014);
      });
  });

  side('side-pole', 'Telegraph pole', 2, 500, null, K => {
    K.ink(0x5a4634).cyl([0, 0, 0], [0, 8.2, 0], 0.13, 0.09, 7, true);
    for (const [y, w] of [
      [7.7, 1.9],
      [7.2, 1.5],
    ]) {
      K.ink(0x5a4634).slab(-0.05, 0.05, y - 0.05, y + 0.05, -w / 2, w / 2);
      for (let k = 0; k < 4; k++) {
        const z = -w / 2 + 0.12 + (k * (w - 0.24)) / 3;
        K.ink(0xd9d6cc).cyl([0, y + 0.05, z], [0, y + 0.17, z], 0.035, 0.025, 5, true);
      }
    }
    K.ink(0x5a4634).cyl([0, 6.2, 0], [0, 7.2, 0.6], 0.03, 0.03, 4, false);
  });

  side('side-cabinet', 'Relay cabinet', 3, 500, ['small', 'large'], (K, o) => {
    const big = o.variant === 'large',
      w = big ? 1.1 : 0.45,
      h = big ? 1.9 : 1.3;
    // a box of bright metal on a concrete foot, doors with a louvre, the cable trough beside it
    K.ink(0x8a8a84).slab(-w - 0.1, w + 0.1, 0, 0.25, -0.4, 0.4, { skip: '-y' });
    K.ink(0xb4b8ba, KIND.metal).slab(-w, w, 0.25, h, -0.32, 0.32, { t: [0, 0], skip: '-y' });
    K.ink(0x9a9ea1).slab(-w - 0.05, w + 0.05, h, h + 0.06, -0.38, 0.38);
    K.at([0, 0, 0.32], () => {
      for (let k = 0; k < (big ? 2 : 1); k++) {
        const x0 = big ? -w + 0.04 + k * w : -w + 0.04,
          x1 = big ? x0 + w - 0.08 : w - 0.04;
        K.ink(0xa6aaac).rect(x0, 0.32, x1, h - 0.08, 0.012);
        K.ribs(0x6f7477, 0.05, RIB.y, 1).rect(x0 + 0.08, h - 0.5, x1 - 0.08, h - 0.2, 0.022);
      }
    });
    K.ribs(CONCRETE, 0.5, RIB.x, 0.5).slab(-w - 1.6, w + 1.6, 0, 0.14, 0.5, 0.9, { skip: '-y' });
    return { len: 2 * (w + 1.7) };
  });

  side('side-fence', 'Fence, 25 m', 25, 1500, ['concrete', 'mesh', 'rail', 'wall'], (K, o) => {
    const v = o.variant,
      L = 12.5;
    if (v === 'concrete') {
      // slabs of concrete with a pressed pattern between posts, 2.5 m each
      for (let k = 0; k < 10; k++) {
        const x = -L + k * 2.5;
        K.ribs(CONCRETE, 0.42, RIB.x, 0.6).slab(x + 0.08, x + 2.42, 0.15, 2.2, -0.04, 0.04);
        K.ink(0x9a9890).slab(x - 0.1, x + 0.1, 0, 2.35, -0.1, 0.1, { skip: '-y' });
      }
      K.ink(0x9a9890).slab(L - 0.1, L + 0.1, 0, 2.35, -0.1, 0.1, { skip: '-y' });
    } else if (v === 'mesh') {
      // green welded mesh: posts, and the mesh as a few wires
      K.ink(0x3f6b52);
      for (let k = 0; k <= 10; k++) K.cyl([-L + k * 2.5, 0, 0], [-L + k * 2.5, 1.9, 0], 0.03, 0.03, 4, true);
      for (let j = 0; j < 7; j++) K.cyl([-L, 0.2 + j * 0.27, 0], [L, 0.2 + j * 0.27, 0], 0.012, 0.012, 3, false);
    } else if (v === 'rail') {
      // wooden posts and three rails
      K.ink(0x6a5a48);
      for (let k = 0; k <= 8; k++)
        K.slab(-L + k * 3.125 - 0.06, -L + k * 3.125 + 0.06, 0, 1.3, -0.06, 0.06, { skip: '-y' });
      for (const y of [0.45, 0.8, 1.15]) K.slab(-L, L, y - 0.05, y + 0.05, 0.06, 0.09);
    } else {
      // a noise wall: ribbed panels between steel posts, a band of glass along the top
      for (let k = 0; k < 5; k++) {
        const x = -L + k * 5;
        K.ribs(0x8fa39a, 0.25, RIB.y, 0.6).slab(x + 0.1, x + 4.9, 0.1, 2.9, -0.07, 0.07);
        K.glass(GLASS.dark, 2.9, 0x2a3c40).slab(x + 0.1, x + 4.9, 2.9, 3.9, -0.02, 0.02);
        K.ink(0x55595c).slab(x - 0.1, x + 0.1, 0, 4.0, -0.11, 0.11, { skip: '-y' });
      }
      K.ink(0x55595c).slab(L - 0.1, L + 0.1, 0, 4.0, -0.11, 0.11, { skip: '-y' });
      K.slab(-L, L, 3.9, 3.98, -0.05, 0.05);
    }
    return { len: 25 };
  });

  side('side-pylon', 'Power line pylon', 12, 2600, null, K => {
    // four legs drawn in to a waist, three arms each side, a string of insulators under every arm's end
    K.ink(0x8a8a84);
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      K.slab(sx * 3.2 - 0.5, sx * 3.2 + 0.5, 0, 0.4, sz * 3.2 - 0.5, sz * 3.2 + 0.5, { skip: '-y' });
    K.ink(0x9aa0a4, KIND.metal);
    lattice(K, 0, 0, 0.4, 18, 6.4, 1.8, 6, 0.07);
    lattice(K, 0, 0, 18, 33, 1.8, 0.7, 7, 0.05);
    for (const [y, w] of [
      [20, 6.5],
      [24.5, 5.2],
      [29, 4.0],
    ])
      for (const s of [-1, 1]) {
        K.ink(0x9aa0a4, KIND.metal);
        K.cyl([-0.4, y, s * 0.6], [0, y + 0.1, s * w], 0.05, 0.03, 4, false);
        K.cyl([0.4, y, s * 0.6], [0, y + 0.1, s * w], 0.05, 0.03, 4, false);
        K.cyl([0, y + 1.5, s * 0.5], [0, y + 0.1, s * w], 0.04, 0.03, 4, false);
        insulator(K, [0, y + 0.1, s * w], [0, y - 1.5, s * w], 0.1, 0x6a8a84);
      }
    K.ink(0x9aa0a4, KIND.metal).cyl([0, 33, 0], [0, 34.6, 0], 0.04, 0.02, 4, true);
    return { len: 12 };
  });
})();
