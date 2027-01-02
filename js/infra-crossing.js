'use strict';
/* Level crossings (see js/infra.js): a road across the double track at x = 0 — its surface between and beside the
   rails (the land's own rails run through it in grooves), a ramp up to them from the ground each side — and what
   guards it, after each region's kind:
   - `cross-half`: automatic half barriers and the signal whose two red lamps flash in turn;
   - `cross-manned`: a keeper's crossing — a booth, barriers and plates that rise out of the road; or swinging gates;
     or lifting booms worked by hand from a lodge;
   - `cross-open`: nothing but the signs.
   `st.open` 1: open to the road (booms up, gates swung clear); 0: shut for a train. `st.t` flashes the lamps. Lamp
   channels: A and B the two reds in turn, C what burns while it is shut (the lit arrow), D the white that winks while it is open.
   Where the road drives on the left (`lht`) the whole crossing is built mirrored. */
(() => {
  const { RT, BT, COL, DIM, head, handed } = INFRA,
    A = LAMP.fw,
    B = LAMP.fr,
    C = LAMP.rw,
    D = LAMP.rr,
    RED = 0xc2261c,
    WHITE = 0xe9e9e4,
    BLACK = 0x1c1d1f,
    YELLOW = 0xe6b422,
    ASPHALT = 0x3b3d41,
    GRAVEL = 0x8a7c64,
    YT = RT - 0.005, // the road over the rails
    Z0 = 4.3, // where its ramps begin and end
    Z1 = 12.5,
    SL = (YT - 0.03) / (Z1 - Z0),
    roadY = z => YT - Math.max(0, Math.abs(z) - Z0) * SL;
  const flash = st => {
    const t = st.t || 0,
      shut = (st.open ?? 0) < 0.97,
      ph = Math.floor(t * 1.7) % 2;
    return [shut && ph ? 1 : 0, shut && !ph ? 1 : 0, shut ? 1 : 0, !shut && t % 1.5 < 0.75 ? 1 : 0];
  };
  const dark = () => [0, 0, 0, 0];

  /* the road, `hw` each way along the line. o: { top, panel: what lies between the rails, planks, lines, lht } */
  function road(K, hw, o) {
    const ink = col => (o.planks ? K.ribs(col, 0.24, RIB.z, 0.6) : K.ink(col));
    ink(o.panel);
    for (const [z0, z1] of [
      [-2.7, -1.4],
      [-1.23, 1.23],
      [1.4, 2.7],
    ])
      K.slab(-hw, hw, BT - 0.02, YT, z0, z1, { skip: '-y' });
    K.sym(() => {
      ink(o.panel).slab(-hw, hw, BT - 0.02, YT, 2.87, Z0, { skip: '-y+z' });
      K.ink(o.top).prism(
        [
          [0, Z0],
          [YT, Z0],
          [0.03, Z1],
          [0, Z1],
        ],
        -hw,
        hw
      );
      if (o.lines) {
        K.ink(0xdcdcd4);
        for (let z = 5; z < 12; z += 2.4)
          K.quadO(
            [-0.06, roadY(z) + 0.012, z],
            [0.06, roadY(z) + 0.012, z],
            [0.06, roadY(z + 1.2) + 0.012, z + 1.2],
            [-0.06, roadY(z + 1.2) + 0.012, z + 1.2],
            [0, 1, 0]
          );
      }
    });
    // the line a car stops at, across its own lane
    if (o.lines)
      for (const s of [1, -1]) {
        const x0 = s > 0 ? 0.15 : -hw + 0.2,
          x1 = s > 0 ? hw - 0.2 : -0.15;
        K.ink(0xdcdcd4).quadO(
          [x0, roadY(6.7) + 0.012, s * 6.7],
          [x1, roadY(6.7) + 0.012, s * 6.7],
          [x1, roadY(7.1) + 0.012, s * 7.1],
          [x0, roadY(7.1) + 0.012, s * 7.1],
          [0, 1, 0]
        );
      }
  }

  /* a barrier: its machine at (x, z), the boom reaching `len` toward `dir` (±1 along x) over the road; → its bone
     (rz = dir · the angle it is raised by). o: { cols, box, lamps: [how far along], skirt, disc } */
  function barrier(K, x, z, dir, len, o = {}) {
    const y = roadY(z) + 0.95,
      b = K.bone('boom', [x, y, z]),
      cols = o.cols || [RED, WHITE],
      zb = z + 0.31,
      along = (u0, u1, y0, y1, z0, z1) =>
        K.slab(Math.min(x + dir * u0, x + dir * u1), Math.max(x + dir * u0, x + dir * u1), y0, y1, z0, z1);
    K.ink(0x8a8a84).slab(x - 0.36, x + 0.36, 0, 0.3, z - 0.36, z + 0.36, { skip: '-y' });
    K.ink(o.box ?? 0x9a9ea1).slab(x - 0.22, x + 0.22, 0.3, y + 0.28, z - 0.25, z + 0.25, { skip: '-y' });
    K.rig(b, () => {
      const n = Math.round(len / 0.6);
      for (let k = 0; k < n; k++) {
        K.ink(cols[k % 2]);
        along((len * k) / n, (len * (k + 1)) / n, y - 0.055, y + 0.055, zb - 0.04, zb + 0.04);
      }
      // the weight behind the pivot
      K.ink(0x4a4d50);
      along(-0.95, 0, y - 0.05, y + 0.05, zb - 0.04, zb + 0.04);
      along(-1.15, -0.75, y - 0.2, y + 0.2, zb - 0.1, zb + 0.1);
      // (its lamps flash in turn as the signal's do: the user, 2026-12-23)
      (o.lamps || [len * 0.5, len - 0.15]).forEach((u, i) => {
        K.ink(BLACK, KIND.dark);
        along(u - 0.07, u + 0.07, y + 0.055, y + 0.2, zb - 0.07, zb + 0.07);
        K.lampInk(KIT.shade(COL.red, DIM), i % 2 ? B : A, 1.5 / DIM);
        along(u - 0.05, u + 0.05, y + 0.075, y + 0.18, zb - 0.085, zb + 0.085);
      });
      // a skirt of rods hangs under it: a bone of its own, drawn up to the boom as that rises (o.skirt: where its
      // bone is noted)
      if (o.skirt) {
        const sk = K.bone('skirt', [x, y - 0.055, z], b);
        o.skirt.push(sk);
        K.rig(sk, () => {
          K.ink(cols[0]);
          for (let u = 0.6; u < len - 0.1; u += 0.3)
            along(u - 0.012, u + 0.012, y - 0.78, y - 0.055, zb - 0.012, zb + 0.012);
          along(0.6, len - 0.1, y - 0.8, y - 0.76, zb - 0.014, zb + 0.014);
        });
      }
      if (o.disc)
        for (const f of [1, -1])
          K.at(K.frame(x + dir * len * 0.5, y, zb + f * 0.05, f > 0 ? 0 : Math.PI), () => {
            K.ink(WHITE).circ(0, 0, 0.34, 0, 12);
            K.ink(RED).circ(0, 0, 0.29, 0.006, 12);
          });
    });
    return b;
  }

  /* the crossing's signal at (x, z), looking along z the way of `face` (±1): a post, the cross, the red lamps */
  function signal(K, x, z, face, style, o = {}) {
    const ry = face > 0 ? 0 : Math.PI,
      on = (y, fn, off = 0.075) => K.at(K.frame(x, y, z, ry), () => K.at([0, 0, off], fn)),
      /* two blades crossed, `l` long each way, leaning by `a`; their ends in another colour */
      cross = (y, l, w, a, col, tip) =>
        on(y, () => {
          for (const s of [-1, 1])
            K.at([0, 0, s * 0.012, 0, s * a], () => {
              K.ink(col).slab(-l, l, -w, w, 0, 0.02);
              K.ink(tip);
              for (const e of [-1, 1])
                K.slab(e > 0 ? l - 0.24 : -l, e > 0 ? l : -l + 0.24, -w, w, 0.02, 0.027, { skip: '-z' });
            });
        }),
      red = (u, v, r, ch) => ({ u, v, r, col: COL.red, ch });
    if (style === 'american') {
      // a silver mast: the crossbuck, a pair of lamps on round backgrounds each way, a bell on top
      K.ink(0xb9bcbb, KIND.metal).cyl([x, 0, z], [x, 4.7, z], 0.07, 0.06, 7, true);
      K.cyl([x, 4.7, z], [x, 4.95, z], 0.16, 0.05, 8, true);
      cross(4.0, 0.95, 0.1, 0.62, WHITE, WHITE);
      on(4.0, () => K.ink(BLACK).greek(-0.5, -0.06, 1.0, 0.12, 1, 0.05));
      on(3.35, () => {
        K.ink(WHITE).rect(-0.3, -0.12, 0.3, 0.12, 0);
        K.ink(BLACK).greek(-0.2, -0.05, 0.4, 0.1, 1, 0.012);
      });
      K.ink(0x55595c, KIND.metal).slab(x - 0.5, x + 0.5, 2.82, 2.9, z - 0.04, z + 0.04);
      for (const f of [1, -1])
        for (const s of [-1, 1])
          head(K, x + s * f * 0.42, 2.86, z + f * 0.1, 0.56, 0.56, [red(0, 0, 0.13, s > 0 ? A : B)], {
            ry: f > 0 ? ry : ry + Math.PI,
            round: 0.27,
          });
    } else if (style === 'yellow') {
      // a post in yellow and black: the cross, two lamps side by side, a lit arrow under them
      for (let k = 0; k < 9; k++)
        K.ink(k % 2 ? BLACK : YELLOW).cyl([x, k * 0.4, z], [x, k * 0.4 + 0.4, z], 0.07, 0.07, 7, k === 8);
      cross(3.25, 0.7, 0.075, 0.6, YELLOW, BLACK);
      for (const s of [-1, 1])
        head(K, x + s * 0.3, 2.45, z + face * 0.1, 0.46, 0.46, [red(0, 0, 0.11, s > 0 ? A : B)], { ry, round: 0.22 });
      on(1.9, () => {
        K.ink(BLACK, KIND.dark).rect(-0.32, -0.14, 0.32, 0.14, 0.03);
        K.lampInk(KIT.shade(0xff8a2a, DIM), C, 1.4 / DIM).rect(-0.22, -0.035, 0.08, 0.035, 0.04);
        K.poly(
          [
            [0.08, -0.09],
            [0.24, 0],
            [0.08, 0.09],
          ],
          0.04
        );
      });
    } else {
      // a grey post: the cross in white with red ends, two lamps side by side (o.bare: none); o.white: one more
      // that winks
      K.ink(0xb9bcbb).cyl([x, 0, z], [x, 3.7, z], 0.06, 0.05, 6, true);
      cross(3.15, 0.62, 0.065, 0.62, WHITE, RED);
      if (!o.bare)
        head(K, x, 2.25, z + face * 0.1, 0.84, 0.44, [red(-0.2, 0, 0.1, A), red(0.2, 0, 0.1, B)], { ry, round: 0.2 });
      if (o.white)
        head(K, x, 1.78, z + face * 0.1, 0.3, 0.3, [{ u: 0, v: 0, r: 0.08, col: COL.white, ch: D, gain: 1.0 }], {
          ry,
          round: 0.12,
        });
    }
  }
  /* a board on a post at (x, z): 'stop' an eight-sided red one, 'give' a white triangle edged in red */
  function board(K, x, z, face, kind = 'stop', y = 2.3) {
    K.ink(0x9aa0a4, KIND.metal).cyl([x, 0, z], [x, y + 0.2, z], 0.035, 0.035, 5, true);
    // (its back, bare metal: the far one is seen from behind)
    K.at(K.frame(x, y, z + face * 0.04, face > 0 ? Math.PI : 0), () => {
      if (kind === 'stop') K.at([0, 0, 0, 0, Math.PI / 8], () => K.circ(0, 0, 0.38, 0, 8));
      else
        K.poly(
          [
            [-0.42, 0.24],
            [0, -0.48],
            [0.42, 0.24],
          ],
          0
        );
    });
    K.at(K.frame(x, y, z + face * 0.045, face > 0 ? 0 : Math.PI), () => {
      if (kind === 'stop') {
        K.at([0, 0, 0, 0, Math.PI / 8], () => {
          K.ink(WHITE).circ(0, 0, 0.38, 0, 8);
          K.ink(RED).circ(0, 0, 0.34, 0.006, 8);
        });
        K.ink(WHITE).greek(-0.2, -0.06, 0.4, 0.12, 1, 0.012);
      } else {
        K.ink(RED).poly(
          [
            [-0.42, 0.24],
            [0, -0.48],
            [0.42, 0.24],
          ],
          0
        );
        K.ink(WHITE).poly(
          [
            [-0.3, 0.17],
            [0, -0.34],
            [0.3, 0.17],
          ],
          0.006
        );
      }
    });
  }
  /* the keeper's booth, its middle at (x, z): a wide window toward the track (+Z), the door toward the road
     (`door`: ±1 along x), a lamp over it, a stove pipe */
  function booth(K, x, z, door, o = {}) {
    const w = 1.6,
      d = 1.4,
      h = 2.6;
    K.ink(0x8a8a84).slab(x - w - 0.15, x + w + 0.15, 0, 0.3, z - d - 0.15, z + d + 0.15, { skip: '-y' });
    K.ink(o.wall ?? 0xcfc8b4).slab(x - w, x + w, 0.3, h, z - d, z + d, { skip: '-y' });
    if (o.band)
      K.ink(o.band).slab(x - w - 0.012, x + w + 0.012, 0.3, 1.0, z - d - 0.012, z + d + 0.012, { skip: '-y+y' });
    if (o.flat) K.ink(o.roof ?? 0x8f8d86).slab(x - w - 0.3, x + w + 0.3, h, h + 0.16, z - d - 0.3, z + d + 0.3);
    else
      K.ink(o.roof ?? 0x6a4a3c).prism(
        [
          [h - 0.04, z - d - 0.3],
          [h + 0.95, z],
          [h - 0.04, z + d + 0.3],
        ],
        x - w - 0.3,
        x + w + 0.3
      );
    K.at(K.frame(x, 0, z + d), () => K.pane(-1.05, 1.25, 1.05, 2.15, { frame: WHITE, mode: GLASS.vestibule }));
    K.at(K.frame(x + door * w, 0, z, (door * Math.PI) / 2), () => {
      K.ink(o.door ?? 0x5a4634).rect(-0.42, 0.3, 0.42, 2.15, 0.012);
      K.lamp(0, 2.38, 0.07, 0xffe2a8, LAMP.night, 1.3);
    });
    K.ink(0x3a3c3e).cyl([x - door * 0.9, h, z - 0.5], [x - door * 0.9, h + 1.5, z - 0.5], 0.07, 0.07, 6, true);
  }
  /* striped posts along the road's edges on the ramps */
  function guidePosts(K, hw, cols = [WHITE, BLACK]) {
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        for (let z = 8.2; z < 12.5; z += 1.4)
          for (let k = 0; k < 3; k++)
            K.ink(cols[k % 2]).slab(
              e * (hw + 0.4) - 0.06,
              e * (hw + 0.4) + 0.06,
              k * 0.3,
              k * 0.3 + 0.3,
              s * z - 0.06,
              s * z + 0.06,
              {
                skip: '-y',
              }
            );
  }
  const crossing = (name, d) => INFRA.def(name, { group: 'crossing', place: 'line', over: 0.4, clean: 0.75, ...d });

  crossing('cross-half', {
    title: 'Level crossing: half barriers',
    variants: ['red', 'american', 'yellow'],
    len: 11,
    budget: 2600,
    build(K, o) {
      const v = o.variant,
        hw = v === 'american' ? 4.0 : 3.5,
        booms = [];
      const mx = handed(K, v === 'yellow', () => {
        road(K, hw, { top: ASPHALT, panel: v === 'red' ? 0x9a9890 : 0x2b2c2e, lines: true });
        for (const s of [1, -1]) {
          const x = s * (hw + 0.9);
          booms.push([
            barrier(
              K,
              x,
              s * 5.6,
              -s,
              hw + 0.7,
              v === 'yellow'
                ? { cols: [YELLOW, BLACK], box: YELLOW }
                : v === 'american'
                  ? { box: 0xb9bcbb, lamps: [1.6, 3.0, hw + 0.5] }
                  : {}
            ),
            -s,
          ]);
          signal(K, x + s * 0.15, s * 7.3, s, v);
        }
      });
      return {
        len: 2 * hw + 4,
        lamps: flash,
        pose(bones, st) {
          for (const [b, dir] of booms) bones[b].rz = mx * dir * (st.open ?? 0) * 1.45;
        },
      };
    },
  });

  crossing('cross-manned', {
    title: 'Level crossing: a keeper’s',
    variants: ['plates', 'gates', 'lifting'],
    len: 16,
    budget: 3600,
    build(K, o) {
      const v = o.variant,
        hw = v === 'plates' ? 3.5 : 3.2,
        booms = [],
        plates = [],
        skirts = [],
        leaves = [];
      const mx = handed(K, v !== 'plates', () => {
        if (v === 'plates') {
          // barriers, the signal with its white lamp, plates that rise out of the road, a booth, striped posts
          road(K, hw, { top: ASPHALT, panel: 0x9a9890, lines: true });
          for (const s of [1, -1]) {
            const x = s * (hw + 0.9);
            booms.push([barrier(K, x, s * 5.6, -s, hw + 0.7), -s]);
            signal(K, x + s * 0.15, s * 9.4, s, 'red', { white: true });
            const zh = s * 7.6,
              b = K.bone('plate', [0, roadY(zh), zh]);
            plates.push([b, s]);
            K.rig(b, () =>
              K.at(K.frame(0, roadY(zh) + 0.004, zh, 0, 0, s * Math.atan(SL)), () => {
                for (const e of [-1, 1]) {
                  const x0 = e > 0 ? 0.15 : -hw + 0.15,
                    x1 = e > 0 ? hw - 0.15 : -0.15;
                  K.ink(0x55595c, KIND.metal).slab(x0, x1, 0, 0.05, s > 0 ? 0 : -0.9, s > 0 ? 0.9 : 0);
                  for (let k = 0; k < 6; k++)
                    K.ink(k % 2 ? WHITE : RED).slab(
                      x0 + ((x1 - x0) * k) / 6,
                      x0 + ((x1 - x0) * (k + 1)) / 6,
                      0.05,
                      0.058,
                      s > 0 ? 0.7 : -0.9,
                      s > 0 ? 0.9 : -0.7,
                      { skip: '-y' }
                    );
                }
              })
            );
          }
          booth(K, -(hw + 4.6), -9.2, 1, { band: 0x4f6b8a });
          guidePosts(K, hw);
        } else if (v === 'gates') {
          // four white gates on their posts, a red target and a lamp on each; the keeper's cabin of brick
          road(K, hw, { top: 0x4a4a48, panel: 0x6a5846, planks: true });
          for (const s of [1, -1])
            for (const e of [1, -1]) {
              const hx = e * (hw + 0.1),
                z = s * 5.4,
                y = roadY(z),
                b = K.bone('gate', [hx, y, z]);
              leaves.push([b, e * s]);
              K.ink(WHITE).slab(hx - 0.14, hx + 0.14, 0, y + 1.75, z - 0.14, z + 0.14, { skip: '-y' });
              K.cyl([hx, y + 1.75, z], [hx, y + 1.95, z], 0.16, 0.02, 6, false);
              K.rig(b, () => {
                const x0 = Math.min(hx - e * 0.16, hx - e * hw),
                  x1 = Math.max(hx - e * 0.16, hx - e * hw);
                K.ink(WHITE);
                for (const yy of [0.25, 0.55, 0.85, 1.15, 1.45])
                  K.slab(x0, x1, y + yy - 0.05, y + yy + 0.05, z - 0.035, z + 0.035);
                for (const xx of [x0 + 0.05, (x0 + x1) / 2, x1 - 0.05])
                  K.slab(xx - 0.05, xx + 0.05, y + 0.2, y + 1.5, z - 0.04, z + 0.04);
                INFRA.bar(K, [hx - e * 0.16, y + 1.45, z], [hx - e * hw, y + 0.25, z], 0.06, 0.08);
                for (const f of [1, -1])
                  K.at(K.frame((x0 + x1) / 2, y + 0.95, z + f * 0.045, f > 0 ? 0 : Math.PI), () =>
                    K.ink(RED).circ(0, 0, 0.3, 0, 12)
                  );
                K.ink(BLACK, KIND.dark).slab(
                  (x0 + x1) / 2 - 0.08,
                  (x0 + x1) / 2 + 0.08,
                  y + 1.5,
                  y + 1.72,
                  z - 0.08,
                  z + 0.08
                );
                K.lampInk(0xff2a1a, LAMP.night, 1.3).slab(
                  (x0 + x1) / 2 - 0.05,
                  (x0 + x1) / 2 + 0.05,
                  y + 1.54,
                  y + 1.68,
                  z - 0.095,
                  z + 0.095
                );
              });
              // a short white fence from the post, along the line
              K.ink(WHITE);
              for (const yy of [0.5, 0.95])
                K.slab(
                  Math.min(hx, hx + e * 2.6),
                  Math.max(hx, hx + e * 2.6),
                  yy - 0.04,
                  yy + 0.04,
                  z - 0.03,
                  z + 0.03
                );
              K.slab(hx + e * 2.6 - 0.06, hx + e * 2.6 + 0.06, 0, 1.1, z - 0.06, z + 0.06, { skip: '-y' });
            }
          booth(K, -(hw + 4.2), -8.6, 1, { wall: 0x8c4d3c, roof: 0x4a4d55, door: 0x2f4f3f });
        } else {
          // two long booms with a red disc and a hanging skirt, wound up by hand; the gate lodge
          road(K, hw, { top: 0x4a4a48, panel: 0x9a9890, lines: false });
          for (const s of [1, -1]) {
            const x = s * (hw + 0.9);
            booms.push([barrier(K, x, s * 5.6, -s, 2 * hw + 1.3, { skirt: skirts, disc: true, box: 0x5a5d60 }), -s]);
            // the post the boom's end comes down on
            K.ink(WHITE).slab(-x - 0.08, -x + 0.08, 0, roadY(5.6) + 0.85, s * 5.6 + 0.2, s * 5.6 + 0.42, {
              skip: '-y',
            });
            board(K, x + s * 0.2, s * 8.2, s, 'stop');
          }
          booth(K, -(hw + 4.4), -8.8, 1, { wall: 0xe0d2a4, band: 0x7a2f2a, flat: true, door: 0x3f6b52 });
          guidePosts(K, hw, [WHITE, RED]);
        }
      });
      return {
        len: 2 * hw + 9,
        lamps: v === 'gates' ? dark : flash,
        pose(bones, st) {
          const op = st.open ?? 0;
          for (const [b, dir] of booms) bones[b].rz = mx * dir * op * 1.45;
          for (const [b, s] of plates) bones[b].rx = -s * 0.5 * (1 - op);
          for (const b of skirts) bones[b].sy = Math.max(0.03, 1 - op);
          for (const [b, k] of leaves) bones[b].ry = mx * k * op * (Math.PI / 2);
        },
      };
    },
  });

  crossing('cross-open', {
    title: 'Level crossing: signs alone',
    variants: ['cross', 'buck'],
    len: 9,
    budget: 1200,
    build(K, o) {
      const hw = 2.6;
      // a gravel road over planks; the cross (or the crossbuck) and a board each side
      road(K, hw, { top: GRAVEL, panel: 0x6a5846, planks: true });
      for (const s of [1, -1]) {
        const x = s * (hw + 0.8);
        if (o.variant === 'buck') {
          K.ink(WHITE).slab(x - 0.06, x + 0.06, 0, 3.6, s * 6.6 - 0.06, s * 6.6 + 0.06, { skip: '-y' });
          for (const a of [-0.62, 0.62])
            K.at(K.frame(x, 3.1, s * (6.6 + 0.07), s > 0 ? 0 : Math.PI, a), () => {
              K.ink(WHITE).slab(-0.95, 0.95, -0.1, 0.1, a > 0 ? 0 : 0.022, a > 0 ? 0.02 : 0.042);
              K.ink(BLACK).greek(-0.6, -0.05, 1.2, 0.1, 1, a > 0 ? 0.03 : 0.052);
            });
          board(K, x, s * 6.6 + s * 0.16, s, 'stop', 2.0);
        } else {
          signal(K, x, s * 6.6, s, 'red', { bare: true });
          board(K, x + s * 0.9, s * 8.4, s, 'give');
        }
      }
      return { len: 2 * hw + 4, lamps: dark };
    },
  });
})();
