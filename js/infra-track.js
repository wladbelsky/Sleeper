'use strict';
/* The track kit (see js/infra.js): a panel of plain track on wooden or concrete sleepers or on a slab, the track that
   joins two parallel ones — a crossover between the main tracks, a turnout to a siding — with its points, crossings,
   check rails and point machines, and what ends a siding. The line's own two tracks are the land's (js/land.js);
   these are what is laid beside and across them. */
(() => {
  const { RT, BT, TZ, G } = INFRA,
    RAIL = 0x7d838a,
    HEAD = 0xb8bec4,
    WOOD = 0x4a3c30,
    CONCRETE = 0x9a9890,
    BALLAST = 0x7a7266,
    SHOULDER = 0x6d665c;
  /* a rail from (x0, z0) to (x1, z1): its web, and the bright running surface on top */
  function rail(K, x0, z0, x1, z1, h0 = BT + 0.08, h1 = RT) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    return K.at(K.frame((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)), () => {
      K.ink(RAIL).slab(-l / 2, l / 2, h0, h1 - 0.02, -0.04, 0.04, { skip: '-y' });
      K.ink(HEAD, KIND.metal).slab(-l / 2, l / 2, h1 - 0.02, h1, -0.0375, 0.0375, { skip: '-y' });
    });
  }
  /* sleepers under one track from x0 to x1, `pitch` apart, `w` long */
  function sleepers(K, x0, x1, z, col, pitch = 0.6, w = 2.6) {
    K.ink(col);
    for (let x = x0 + pitch / 2; x < x1; x += pitch)
      K.slab(x - 0.12, x + 0.12, BT - 0.06, BT + 0.1, z - w / 2, z + w / 2, { skip: '-y' });
  }
  /* a bed of ballast under one track, x0…x1 */
  function bed(K, x0, x1, z = 0, wt = 1.9, wb = 3.3) {
    K.ballast(BALLAST).quad([x0, BT, z + wt], [x1, BT, z + wt], [x1, BT, z - wt], [x0, BT, z - wt]);
    K.ballast(SHOULDER)
      .quad([x0, 0, z + wb], [x1, 0, z + wb], [x1, BT, z + wt], [x0, BT, z + wt])
      .quad([x1, 0, z - wb], [x0, 0, z - wb], [x0, BT, z - wt], [x1, BT, z - wt])
      .quad([x0, 0, z - wb], [x0, 0, z + wb], [x0, BT, z + wt], [x0, BT, z - wt])
      .quad([x1, 0, z + wb], [x1, 0, z - wb], [x1, BT, z - wt], [x1, BT, z + wt]);
  }

  /* ---------- fifty metres of plain track ---------- */
  INFRA.def('track-panel', {
    group: 'track',
    title: 'Plain track, 50 m',
    place: 'track',
    variants: ['wood', 'concrete', 'slab'],
    len: 50,
    budget: 2600,
    build(K, o) {
      const L = 25;
      if (o.variant === 'slab') {
        // no ballast: a slab of concrete, low blocks under the rails, a drain each side
        K.ink(0xa6a49c).slab(-L, L, 0, BT - 0.1, -1.6, 1.6, { skip: '-y' });
        K.ink(0x8f8d86).slab(-L, L, 0, 0.2, -2.3, 2.3, { skip: '-y' });
        K.ink(0xb4b2aa);
        for (let x = -L + 0.325; x < L; x += 0.65)
          K.sym(() => K.slab(x - 0.14, x + 0.14, BT - 0.1, BT + 0.08, G / 2 - 0.3, G / 2 + 0.3, { skip: '-y' }));
      } else {
        bed(K, -L, L);
        sleepers(K, -L, L, 0, o.variant === 'wood' ? WOOD : CONCRETE, 0.6, o.variant === 'wood' ? 2.7 : 2.6);
      }
      for (const s of [-1, 1]) rail(K, -L, (s * G) / 2, L, (s * G) / 2);
      return { len: 50 };
    },
  });

  /* The track that leaves the main track at zA and joins the track at zB, over `len` metres: an S of two curves.
     At a main track (`mainB`: zB is one too — a crossover; else zB is a siding that this track simply becomes):
     - its rail on the side it turns to is the curved stock rail, laid whole;
     - its other rail starts as a blade, BL long, on a bone about its heel: thrown, its toe lies against the main
       track's far rail; set for the main line it stands a hand's breadth off (`open` 0);
     - where that rail crosses the main track's near rail there is a crossing, and a check rail opposite;
     - long timbers carry both tracks while they are close; a point machine with its lamp stands by the toe. */
  function join(K, zA, zB, len, mainB = true) {
    const N = 26,
      BL = 7.5,
      h = len / 2,
      d = Math.sign(zB - zA),
      z = x => zA + (zB - zA) * smoothstep(-h, h, x),
      ends = mainB ? [-1, 1] : [-1],
      blades = [];
    K.ink(WOOD);
    for (let x = -h + 0.3; x < h; x += 0.6) {
      const zc = z(x),
        zm = Math.abs(zc - zA) < 3.0 ? zA : mainB && Math.abs(zc - zB) < 3.0 ? zB : zc;
      K.slab(x - 0.13, x + 0.13, BT - 0.05, BT + 0.115, Math.min(zm, zc) - 1.35, Math.max(zm, zc) + 1.35, {
        skip: '-y',
      });
    }
    // its two rails, piece by piece — but not where a blade takes their place
    for (const s of [-1, 1])
      for (let i = 0; i < N; i++) {
        const x0 = -h + (len * i) / N,
          x1 = -h + (len * (i + 1)) / N;
        if (s === -d && x1 <= -h + BL + 0.01) continue;
        if (mainB && s === d && x0 >= h - BL - 0.01) continue;
        rail(K, x0, z(x0) + (s * G) / 2, x1, z(x1) + (s * G) / 2);
      }
    for (const e of ends) {
      const zm = e < 0 ? zA : zB,
        // which way the joining track lies from this main track
        din = -e * d,
        xt = e * h,
        xh = e * (h - BL),
        zr = x => z(x) - (din * G) / 2,
        b = K.bone('points', [xh, 0, zr(xh)]);
      blades.push(b);
      K.rig(b, () => {
        for (let k = 0; k < 3; k++) {
          const x0 = xh + ((xt - xh) * k) / 3,
            x1 = xh + ((xt - xh) * (k + 1)) / 3;
          rail(K, Math.min(x0, x1), zr(Math.min(x0, x1)), Math.max(x0, x1), zr(Math.max(x0, x1)), BT + 0.1, RT - 0.005);
        }
      });
      // the point machine outside the far rail by the toe, its rod under the rails, the lamp on its post
      const zp = zm - din * (G / 2 + 1.15),
        xp = xt - e * 0.5;
      K.ink(0x3a3c3e).slab(xp - 0.45, xp + 0.45, BT, BT + 0.32, zp - 0.3, zp + 0.3);
      K.ink(0x8a8e91, KIND.metal).cyl([xp, BT + 0.14, zp], [xp, BT + 0.14, zm + (din * G) / 2], 0.025, 0.025, 4, false);
      K.ink(0x2a2c2e).cyl([xp, BT + 0.32, zp], [xp, BT + 1.0, zp], 0.03, 0.03, 5, true);
      K.ink(0x17181a).slab(xp - 0.1, xp + 0.1, BT + 1.0, BT + 1.24, zp - 0.1, zp + 0.1);
      K.at(K.frame(xp, BT + 1.12, zp + 0.1), () =>
        K.lampInk(0xeef2ff, LAMP.night, 0.9).rect(-0.06, -0.08, 0.06, 0.08, 0.004)
      );
      // the crossing: where the blade's rail meets the main track's near rail, z(x) = zm + din · G
      let lo = -h,
        hi = h;
      for (let k = 0; k < 30; k++) {
        const m = (lo + hi) / 2;
        if ((z(m) - (zm + din * G)) * d < 0) lo = m;
        else hi = m;
      }
      const xc = (lo + hi) / 2,
        zn = zm + (din * G) / 2;
      K.ink(0x5f6468, KIND.metal).at(K.frame(xc, 0, zn, -Math.atan2(z(xc + 0.5) - z(xc - 0.5), 1) / 2), () =>
        K.slab(-1.7, 1.7, BT + 0.08, RT - 0.004, -0.13, 0.13, { t: [1.3, 0.02], skip: '-y' })
      );
      const zk = zm - (din * G) / 2 + din * 0.1;
      rail(K, xc - 2.2, zk, xc + 2.2, zk, BT + 0.1, RT - 0.006);
    }
    return (bones, st) => {
      for (const b of blades) bones[b].ry = (d * 0.1 * (1 - (st.open ?? 0))) / BL;
    };
  }

  INFRA.def('track-crossover', {
    group: 'track',
    title: 'Crossover between the main tracks',
    place: 'line',
    len: 62,
    budget: 3000,
    build(K) {
      return { len: 62, pose: join(K, TZ, -TZ, 62) };
    },
  });
  INFRA.def('track-turnout', {
    group: 'track',
    title: 'Turnout to a siding',
    place: 'line',
    variants: ['far', 'near'],
    len: 62,
    budget: 4200,
    build(K, o) {
      // from the main track on that side out to a siding 4.1 m beyond it, over a throat of ballast
      const s = o.variant === 'far' ? -1 : 1,
        zS = s * (TZ + 4.1),
        pose = join(K, s * TZ, zS, 62, false);
      // (its edge follows the track: out of the main line's ballast into the siding's own)
      const N = 10,
        y = BT - 0.004,
        inn = s * 2.6,
        z = x => s * TZ + (zS - s * TZ) * smoothstep(-31, 31, x);
      for (let i = 0; i < N; i++) {
        const a = -31 + (62 * i) / N,
          b = -31 + (62 * (i + 1)) / N,
          za = z(a),
          zb = z(b);
        K.ballast(BALLAST).quadO([a, y, inn], [b, y, inn], [b, y, zb + s * 1.9], [a, y, za + s * 1.9], [0, 1, 0]);
        K.ballast(SHOULDER).quadO(
          [a, y, za + s * 1.9],
          [b, y, zb + s * 1.9],
          [b, 0, zb + s * 3.3],
          [a, 0, za + s * 3.3],
          [0, 0.7, s]
        );
      }
      K.quadO([31, y, inn], [31, y, zS + s * 1.9], [31, 0, zS + s * 3.3], [31, 0, inn], [1, 0, 0]);
      return { len: 62, pose };
    },
  });

  /* ---------- the end of a siding ---------- */
  INFRA.def('track-buffer', {
    group: 'track',
    title: 'Buffer stop',
    place: 'track',
    variants: ['frame', 'prism', 'post', 'mound', 'striped'],
    len: 4,
    budget: 900,
    build(K, o) {
      // (the track comes from −X and ends at x = 0)
      const v = o.variant,
        red = 0xb9261f,
        white = 0xe6e6e0;
      if (v === 'frame') {
        // a frame of old rail bolted to the track: a beam across at buffer height, striped, toward the train; its
        // struts behind it
        K.ink(0x3a3c3e);
        K.sym(() => {
          K.tube(
            [
              [-0.3, RT, G / 2],
              [-0.3, RT + 1.05, G / 2],
              [1.6, RT, G / 2],
            ],
            0.07,
            4
          );
        });
        for (let k = 0; k < 6; k++)
          K.ink(k % 2 ? white : red).slab(-0.42, -0.24, RT + 0.86, RT + 1.2, -1.2 + k * 0.4, -0.8 + k * 0.4);
        K.at(K.frame(-0.42, RT + 1.5, 0, -Math.PI / 2), () => K.lamp(0, 0, 0.09, 0xff2a1a, LAMP.night, 1.2));
        K.ink(0x3a3c3e).cyl([-0.36, RT + 1.2, 0], [-0.36, RT + 1.4, 0], 0.03, 0.03, 5, true);
      } else if (v === 'prism') {
        // a block of concrete with a striped face, a red lamp over it
        K.ink(0x9a9890).slab(-1.5, 0.3, 0, RT + 1.5, -1.3, 1.3, { t: [0, 0.2], skip: '-y' });
        K.at(K.frame(-1.5, 0, 0, -Math.PI / 2), () => {
          for (let k = 0; k < 5; k++)
            K.ink(k % 2 ? white : red).rect(-1.0 + k * 0.4, RT + 0.5, -0.6 + k * 0.4, RT + 1.2, 0.012);
        });
        K.ink(0x3a3c3e).cyl([-0.6, RT + 1.5, 0], [-0.6, RT + 2.1, 0], 0.035, 0.035, 5, true);
        K.at(K.frame(-0.65, RT + 2.2, 0, -Math.PI / 2), () => K.lamp(0, 0, 0.1, 0xff2a1a, LAMP.night, 1.2));
      } else if (v === 'post') {
        // a bumping post: two legs of steel on the rails, braced from behind, a striker with a pad
        K.ink(0xd3a21f);
        K.sym(() =>
          K.plate(
            [
              [-0.5, RT],
              [1.9, RT],
              [-0.2, RT + 1.0],
              [-0.5, RT + 1.0],
            ],
            G / 2 - 0.05,
            G / 2 + 0.05
          )
        );
        K.slab(-0.5, -0.2, RT + 0.7, RT + 1.05, -G / 2, G / 2);
        K.ink(0x17181a, KIND.dark).slab(-0.62, -0.5, RT + 0.72, RT + 1.03, -0.25, 0.25);
      } else {
        // a bank of earth and sand behind the track's end, a wall of old sleepers holding its back; before it a
        // beam on two posts with a pair of sprung buffers toward the train (`striped`: the beam in red and white)
        K.ink(0x8c7a58).slab(-0.1, 3.3, 0, RT + 0.9, -1.8, 1.8, { t: [1.3, 0.7], skip: '-y' });
        K.ink(WOOD);
        for (let k = 0; k < 7; k++) K.slab(3.28, 3.42, 0, RT + 1.1, -1.4 + k * 0.42, -1.4 + k * 0.42 + 0.34);
        K.slab(3.42, 3.5, RT + 0.6, RT + 0.82, -1.5, 1.5);
        K.ink(0x3a3c3e);
        K.sym(() => K.slab(-0.3, -0.1, BT, RT + 1.3, 0.78, 0.98, { skip: '-y' }));
        if (v === 'striped')
          for (let k = 0; k < 6; k++)
            K.ink(k % 2 ? white : red).slab(-0.44, -0.3, RT + 0.85, RT + 1.25, -1.2 + k * 0.4, -0.8 + k * 0.4);
        else K.ink(0x4a4d50).slab(-0.44, -0.3, RT + 0.85, RT + 1.25, -1.2, 1.2);
        K.sym(() => {
          K.ink(0x2a2c2e).cyl([-0.44, RT + 1.05, 0.875], [-0.72, RT + 1.05, 0.875], 0.13, 0.13, 8, false);
          K.ink(0xb8bec4, KIND.metal).cyl([-0.72, RT + 1.05, 0.875], [-1.0, RT + 1.05, 0.875], 0.07, 0.07, 6, false);
          K.ink(0x2a2c2e).cyl([-1.0, RT + 1.05, 0.875], [-1.07, RT + 1.05, 0.875], 0.22, 0.22, 10, true);
        });
        return { len: 7.2 };
      }
      return { len: 4 };
    },
  });
})();
