'use strict';
/* Signals (see js/infra.js): a colour-light signal after each region's kind, a ground signal for shunting, and the
   semaphore of an old branch line. A signal stands at its own foot and looks toward −X; `aspect` (clear | caution |
   stop | double | off) lights its lamps: channels green, yellow, red and one more (`INFRA.CH`). */
(() => {
  const { CH, COL, head, post } = INFRA;
  const g = (u, v, r) => ({ u, v, r, col: COL.green, ch: CH.green }),
    y = (u, v, r, ch = CH.yellow) => ({ u, v, r, col: COL.yellow, ch }),
    r = (u, v, rr, ch = CH.red) => ({ u, v, r: rr, col: COL.red, ch }),
    dummy = (u, v, rr) => ({ u, v, r: rr });
  const sig = (name, title, len, budget, build, o = {}) =>
    INFRA.def(name, { group: 'signal', title, place: 'side', len, budget, ...o, build });

  // three lamps one over another on a board with a round top: yellow, green, red; a white-banded concrete post
  sig('sig-three', 'Signal: three lamps on a tall post', 3, 900, K => {
    post(K, 0, 0, 5.6, 0xb4b2aa, 0.1);
    K.ink(0x17181a);
    for (const yy of [1.4, 2.6]) K.cyl([0, yy, 0], [0, yy + 0.5, 0], 0.104, 0.1, 8, false);
    head(K, -0.16, 5.3, 0, 0.44, 1.5, [y(0, 0.45, 0.11), g(0, 0, 0.11), r(0, -0.45, 0.11)], { round: 0.2 });
    K.ink(0xe6e6e0).at(K.frame(-0.12, 3.6, 0, -Math.PI / 2), () => K.rect(-0.14, -0.2, 0.14, 0.2, 0.004));
  });
  // a wide dark board: green and red side by side over a yellow, and the striped plate under it on the post
  sig('sig-board', 'Signal: lamps on a wide board, a striped plate', 3, 900, K => {
    post(K, 0, 0, 5.0, 0x8f9396, 0.08);
    head(
      K,
      -0.14,
      4.7,
      0,
      0.72,
      1.2,
      [g(-0.18, 0.3, 0.09), r(0.18, 0.3, 0.09), y(0, -0.1, 0.09), dummy(-0.18, -0.4, 0.05), dummy(0.18, -0.4, 0.05)],
      {
        round: 0.1,
      }
    );
    K.at(K.frame(-0.1, 3.3, 0, -Math.PI / 2), () => {
      K.ink(0xe6e6e0).rect(-0.11, -0.3, 0.11, 0.3, 0.004);
      K.ink(0xb9261f).rect(-0.11, -0.1, 0.11, 0.1, 0.014);
    });
  });
  // two round heads on one post: the upper one speaks, the lower holds red
  sig('sig-twin', 'Signal: two heads on one post', 3, 1200, K => {
    post(K, 0, 0, 6.4, 0xc9cccd, 0.09);
    head(K, -0.15, 6.0, 0, 0.5, 1.3, [g(0, 0.4, 0.1), y(0, 0, 0.1), r(0, -0.4, 0.1)], { round: 0.25 });
    head(K, -0.15, 4.2, 0, 0.5, 1.3, [dummy(0, 0.4, 0.1), dummy(0, 0, 0.1), r(0, -0.4, 0.1, CH.extra)], {
      round: 0.25,
    });
    K.ink(0xe6e6e0).at(K.frame(-0.11, 2.9, 0, -Math.PI / 2), () => K.rect(-0.2, -0.12, 0.2, 0.12, 0.004));
    return {
      lamps(st) {
        const a = INFRA.ASPECT[st.aspect] || INFRA.ASPECT.off;
        return st.aspect && st.aspect !== 'off' ? [a[0], a[1], a[2], 1] : a;
      },
    };
  });
  // a long narrow board with a pale rim, four lamps: yellow, red, green, yellow
  sig('sig-four', 'Signal: four lamps on a long rimmed board', 3, 1000, K => {
    post(K, 0, 0, 5.4, 0xdcdedd, 0.08);
    head(
      K,
      -0.14,
      5.0,
      0,
      0.46,
      1.9,
      [y(0, 0.66, 0.1), r(0, 0.22, 0.1), g(0, -0.22, 0.1), y(0, -0.66, 0.1, CH.extra)],
      { round: 0.23, rim: true }
    );
    K.ink(0x17181a).at(K.frame(-0.1, 3.4, 0, -Math.PI / 2), () => K.rect(-0.13, -0.16, 0.13, 0.16, 0.004));
  });
  // three lamps and, over them, a slanting row of white ones that points to the route set
  sig('sig-route', 'Signal: three lamps and a route arm of white ones', 3, 1300, K => {
    post(K, 0, 0, 5.2, 0xe6e6e0, 0.09);
    K.ink(0x17181a).cyl([0, 0.26, 0], [0, 1.2, 0], 0.094, 0.092, 8, false);
    head(K, -0.15, 4.7, 0, 0.46, 1.4, [g(0, 0.42, 0.1), y(0, 0, 0.1), r(0, -0.42, 0.1)], { round: 0.2 });
    K.at(K.frame(-0.15, 5.6, -0.1, -Math.PI / 2, 0, 0), () =>
      K.at(K.frame(0, 0, 0, 0, Math.PI / 4), () => {
        K.ink(0x17181a).slab(-0.08, 1.2, -0.11, 0.11, -0.08, 0);
        for (let k = 0; k < 5; k++)
          K.lampInk(KIT.shade(COL.white, INFRA.DIM), CH.extra, 1.2 / INFRA.DIM).circ(
            0.12 + k * 0.24,
            0,
            0.065,
            0.012,
            8
          );
      })
    );
  });
  // a ground signal for shunting: two lamps on a low box
  sig('sig-dwarf', 'Shunting signal on the ground', 2, 400, K => {
    K.ink(0x8a8a84).slab(-0.25, 0.25, 0, 0.2, -0.25, 0.25);
    K.ink(0x3a3c3e).cyl([0, 0.2, 0], [0, 0.7, 0], 0.05, 0.05, 6, true);
    head(
      K,
      -0.08,
      1.0,
      0,
      0.36,
      0.62,
      [
        { u: 0, v: 0.14, r: 0.085, col: COL.white, ch: CH.green },
        { u: 0, v: -0.14, r: 0.085, col: COL.blue, ch: CH.red },
      ],
      { round: 0.12 }
    );
  });
  // the semaphore: a lattice post, an arm that drops to show the line is clear, coloured glasses before a lamp
  sig('sig-semaphore', 'Semaphore', 3, 1600, K => {
    K.ink(0x8a8a84).slab(-0.4, 0.4, 0, 0.25, -0.4, 0.4);
    K.ink(0xe6e6e0);
    INFRA.lattice(K, 0, 0, 0.25, 7.2, 0.5, 0.22, 9, 0.025);
    K.ink(0x2a2c2e, KIND.metal).at(K.frame(0.3, 0, 0, Math.PI / 2), () =>
      PARTS.ladder(K, -0.15, 0.15, 0.4, 7.0, 20, 0.02, 0.012)
    );
    K.ink(0xb9261f).cyl([0, 7.2, 0], [0, 7.5, 0], 0.07, 0.01, 6, true);
    // the arm, hinged at the post: red with a white band, the spectacle of two glasses on its short end
    const arm = K.bone('arm', [-0.16, 6.6, 0]);
    K.rig(arm, () =>
      K.at(K.frame(-0.16, 6.6, 0, -Math.PI / 2), () => {
        K.ink(0xb9261f).slab(0.1, 1.6, -0.12, 0.12, -0.02, 0.02);
        K.ink(0xe6e6e0).rect(1.1, -0.12, 1.3, 0.12, 0.03);
        K.ink(0x17181a).slab(-0.5, 0.1, -0.2, 0.2, -0.02, 0.02);
        K.lampInk(KIT.shade(COL.red, 0.45), CH.red, 2.6).circ(-0.2, 0.05, 0.085, 0.03, 8);
        K.lampInk(KIT.shade(COL.green, 0.45), CH.green, 2.6).circ(-0.4, 0.05, 0.085, 0.03, 8);
      })
    );
    // the lamp behind the glasses, the weight and its rod down the post
    K.ink(0x17181a).slab(-0.12, 0.04, 6.5, 6.74, -0.42, -0.2);
    K.ink(0x3a3c3e, KIND.metal).cyl([0.12, 6.4, 0], [0.12, 1.2, 0], 0.012, 0.012, 3, false);
    K.ink(0x2a2c2e).slab(0.06, 0.3, 1.0, 1.2, -0.1, 0.1);
    return {
      // clear: the arm drops 45°
      pose: (b, st) => (b[arm].rx = st.aspect === 'clear' ? Math.PI / 4 : 0),
      lamps: st =>
        st.aspect === 'clear' ? [1, 0, 0, 0] : st.aspect === 'off' || !st.aspect ? [0, 0, 0, 0] : [0, 0, 1, 0],
    };
  });
})();
