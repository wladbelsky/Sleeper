'use strict';
/* The station of a city (300k–1M people; see js/station.js, js/build.js). More of it than a town's:
     camera · near platform · our track · the far track · the island platform · tracks 3 and 4 · the side platform ·
     the building
   The two more tracks are the station's own (their rails are written here; the line's two stay the land's). The
   units, all `place: 'line'`, one style each, joined end to end:
   - `station-city`, 75 m: the three platforms, tracks 3 and 4, the building put together from blocks by the
     style's rule (`BUILD.block`) with what marks the style — a portico and a spire, a clock gable, a campanile, a
     dome — the island's canopy, the departure board, name boards, benches;
   - `station-wide`, 25 m: the platforms and tracks, the canopy (`st.canopy: 0` takes it away);
   - `station-cross`, 25 m: the same without a canopy, and the way across — a footbridge from the station's side
     to the island (lattice, concrete or covered, by the style) or a subway's stair wells; to the near platform
     never a bridge (nothing tall stands on the camera's side): a subway, or boards across the rails where
     platforms are low;
   - `station-people`, 25 m: people waiting on the near platform and across the line, laid over any platform unit
     of the style (`st.crowd` 0–1: how many of them). */
(() => {
  const { RT, BT, G, bar } = INFRA,
    B = BUILD,
    { face, walls, band, win, door, roof, P, block, tower } = B,
    { platform, lampAt, base, glazing, valance, glassCanopy, PE, PN } = STATION,
    IB = PE + 7.5, // the island's far edge
    IM = (PE + IB) / 2, // its middle
    Z3 = IB + 1.9, // tracks 3 and 4
    Z4 = Z3 + 4.1,
    SF = Z4 + 1.9, // the side platform's edge and its back
    SB = SF + 5.5,
    DECK = RT + 6.4, // a footbridge's floor: over what stands on tracks 3 and 4
    WHITE = 0xf0eee4,
    DARK = 0x2a2c2e,
    IRON = 0x2f4f3f;

  /* Beyond the line's two tracks a station has `n` more pairs of them, an island platform before each pair and the
     side platform after the last: island k begins `isl(k)` from the line's middle, its own middle is at `mid(k)`,
     the side platform's edge at `sideF(n)` and its back at `sideB(n)` (all as distances toward −z) */
  const PITCH = 15.4, // an island (7.5 m) and two tracks
    isl = k => PE + k * PITCH,
    mid = k => isl(k) + 3.75,
    sideF = n => PE + n * PITCH,
    sideB = n => sideF(n) + 5.5,
    // the z of the tracks a station has of its own, nearest first
    lines = n => Array.from({ length: 2 * n }, (_, i) => -isl(i >> 1) - (i % 2 ? 13.5 : 9.4));
  /* the platforms and the tracks between them, x0 to x1: the near platform, n islands, n pairs of tracks (their
     rails are the station's own), the side platform */
  function yard(K, S, x0, x1, n = 1) {
    platform(K, S, x0, x1, PE, PN, -1);
    for (let k = 0; k < n; k++) {
      const zi = isl(k) + 7.5;
      platform(K, S, x0, x1, -zi, -isl(k), 0);
      K.ballast(0x7a7266).slab(x0, x1, 0, BT, -isl(k + 1), -zi, { skip: '-y' });
      for (const z of [-zi - 1.9, -zi - 6.0]) {
        K.ties(0x4a3c30).slab(x0, x1, BT, BT + 0.1, z - 1.3, z + 1.3, { skip: '-y' });
        K.ink(0x7d838a, KIND.metal);
        for (const s of [-1, 1])
          K.slab(x0, x1, BT + 0.1, RT, z + (s * G) / 2 - 0.0375, z + (s * G) / 2 + 0.0375, { skip: '-y' });
      }
    }
    return platform(K, S, x0, x1, -sideB(n), -sideF(n), 1);
  }
  /* the roof over island k from x0 to x1, by the style's kind; a lamp under it in every bay */
  function canopy(K, S, x0, x1, y, k = 0) {
    const zc = -mid(k),
      n = Math.round((x1 - x0) / 6.25),
      at = i => x0 + ((x1 - x0) * (i + 0.5)) / n;
    let yl = y + 3.6;
    if (S.canopy === 'butterfly') {
      // a row of columns that fork, two wings of roof rising outward from a gutter
      for (let i = 0; i < n; i++) {
        K.ink(0xb9b7ae).slab(at(i) - 0.22, at(i) + 0.22, y, y + 3.7, zc - 0.22, zc + 0.22, { skip: '-y+y' });
        for (const s of [-1, 1]) bar(K, [at(i), y + 3.2, zc], [at(i), y + 4.42, zc + s * 2.6], 0.3, 0.26);
      }
      K.ink(0xb9b7ae).slab(x0, x1, y + 3.7, y + 3.95, zc - 0.25, zc + 0.25);
      for (const s of [-1, 1])
        K.ink(0xd6d4cc).prism(
          [
            [y + 3.95, zc],
            [y + 4.1, zc],
            [y + 4.75, zc + s * 3.3],
            [y + 4.6, zc + s * 3.3],
          ],
          x0,
          x1
        );
    } else if (S.canopy === 'iron') {
      // two rows of iron columns with brackets, a low gable over them, a board hung along each edge
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1]) {
          K.ink(IRON).cyl([at(i), y, zc + s * 1.7], [at(i), y + 4.0, zc + s * 1.7], 0.1, 0.08, 6, false);
          for (const e of [-1, 1])
            bar(K, [at(i), y + 3.3, zc + s * 1.7], [at(i) + e * 0.8, y + 3.98, zc + s * 1.7], 0.07, 0.07, {
              skip: '-x+x',
            });
          bar(K, [at(i), y + 3.3, zc + s * 1.7], [at(i), y + 3.98, zc + s * 2.6], 0.07, 0.07, { skip: '-x+x' });
        }
      for (const s of [-1, 1]) K.ink(IRON).slab(x0, x1, y + 3.9, y + 4.1, zc + s * 1.7 - 0.08, zc + s * 1.7 + 0.08);
      roof(K, [x0, x1, zc - 3.2, zc + 3.2], y + 4.1, P.gable(0.9), [0x6f7a76, 0.6, RIB.x, 0.5], {
        gable: true,
        ridge: 'x',
        ov: 0.1,
        ovg: 0,
        wall: 0x4a5450,
      });
      for (const s of [-1, 1])
        K.ink(0xe6dcc0).slab(x0, x1, y + 3.76, y + 4.1, zc + s * 3.3 - 0.03, zc + s * 3.3 + 0.03);
      yl = y + 3.8;
    } else if (S.canopy === 'tiled') {
      // two rows of white columns under a roof of tiles in two tiers, a gap for the air between them
      // (a yard of them in a row: weathered, not as red as the building's)
      const tile = [0x8c5642, 0.3, RIB.x, 0.7],
        slope = (za, ya, zb, yb) => {
          B.ink(K, tile).prism(
            [
              [ya, za],
              [ya + 0.14, za],
              [yb + 0.14, zb],
              [yb, zb],
            ],
            x0,
            x1
          );
        };
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1]) {
          K.ink(0xf2ead6).slab(at(i) - 0.15, at(i) + 0.15, y, y + 4.0, zc + s * 1.7 - 0.15, zc + s * 1.7 + 0.15, {
            skip: '-y+y',
          });
          K.ink(S.trim).slab(at(i) - 0.2, at(i) + 0.2, y, y + 0.7, zc + s * 1.7 - 0.2, zc + s * 1.7 + 0.2, {
            skip: '-y',
          });
          bar(K, [at(i), y + 3.2, zc + s * 1.75], [at(i), y + 3.75, zc + s * 2.8], 0.09, 0.09, { skip: '-x+x' });
        }
      for (const s of [-1, 1]) {
        slope(zc + s * 3.5, y + 3.62, zc + s * 1.3, y + 4.5);
        K.ink(S.trim).slab(x0, x1, y + 3.5, y + 3.8, zc + s * 3.5 - 0.04, zc + s * 3.5 + 0.04);
        slope(zc + s * 1.9, y + 4.6, zc, y + 5.2);
        K.ink(S.trim).slab(x0, x1, y + 4.5, y + 4.74, zc + s * 1.9 - 0.04, zc + s * 1.9 + 0.04);
        K.ink(0xf2ead6).slab(x0, x1, y + 3.86, y + 4.04, zc + s * 1.7 - 0.12, zc + s * 1.7 + 0.12);
      }
      K.ink(KIT.shade(S.roof, 0.7)).slab(x0, x1, y + 5.26, y + 5.42, zc - 0.12, zc + 0.12);
    } else if (S.canopy === 'glazed') {
      // two rows of iron columns, a ridge of glass over them, boards cut to points along each edge
      const iron = 0x7a2a26,
        cream = 0xeee8d6;
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1]) {
          const z = zc + s * 1.75;
          K.ink(iron).slab(at(i) - 0.16, at(i) + 0.16, y, y + 0.5, z - 0.16, z + 0.16, { skip: '-y' });
          K.cyl([at(i), y + 0.5, z], [at(i), y + 4, z], 0.1, 0.08, 6, false);
          K.ink(cream);
          for (const e of [-1, 1]) {
            bar(K, [at(i), y + 2.9, z], [at(i) + e * 0.45, y + 3.6, z], 0.07, 0.07, { skip: '-x+x' });
            bar(K, [at(i) + e * 0.45, y + 3.6, z], [at(i) + e * 1.3, y + 3.95, z], 0.07, 0.07, { skip: '-x+x' });
          }
          bar(K, [at(i), y + 3.2, z], [at(i), y + 4, z + s * 1.2], 0.07, 0.07, { skip: '-x+x' });
        }
      for (const s of [-1, 1]) {
        K.ink(iron).slab(x0, x1, y + 3.92, y + 4.1, zc + s * 1.75 - 0.08, zc + s * 1.75 + 0.08);
        glazing(K, x0, x1, [y + 5.1, zc], [y + 4.1, zc + s * 3.3]);
        valance(K, x0, x1, zc + s * 3.3, y + 4.16, s);
      }
      K.ink(0x5a616c).slab(x0, x1, y + 5.06, y + 5.2, zc - 0.16, zc + 0.16);
      for (const [x, s] of [
        [x0, -1],
        [x1, 1],
      ])
        K.ribs(cream, 0.24, RIB.z, 0.8).tri(
          [x + s * 0.02, y + 4.0, zc + s * 3.3],
          [x + s * 0.02, y + 4.0, zc - s * 3.3],
          [x + s * 0.02, y + 5.1, zc]
        );
      yl = y + 3.8;
    } else {
      // one row of timber posts with brackets, a shallow roof
      for (let i = 0; i < n; i++) {
        K.ink(0x6a5a48).slab(at(i) - 0.09, at(i) + 0.09, y, y + 3.5, zc - 0.09, zc + 0.09, { skip: '-y+y' });
        for (const s of [-1, 1]) bar(K, [at(i), y + 2.7, zc], [at(i), y + 3.48, zc + s * 1.5], 0.12, 0.12);
      }
      K.ink(0x6a5a48).slab(x0, x1, y + 3.4, y + 3.56, zc - 0.1, zc + 0.1);
      roof(K, [x0, x1, zc - 2.7, zc + 2.7], y + 3.56, P.gable(0.7), S.rule.roof.ink ?? [0x8f9396, 0.2, RIB.x, 0.9], {
        gable: true,
        ridge: 'x',
        ov: 0.15,
        ovg: 0,
        wall: 0x5a5348,
      });
      yl = y + 3.3;
    }
    for (let i = 0; i < n; i++)
      K.lampInk(0xffe9c0, LAMP.night, 1.6).slab(at(i) + 2.6, at(i) + 3.4, yl, yl + 0.07, zc - 0.12, zc + 0.12);
  }

  /* ---------- the way across ---------- */
  /* a stair along x from (x0, y0) up to (x1, y1) at z, `w` wide: a slope with its steps as ribs; a rail each side,
     or a wall (o.solid) */
  function stair(K, x0, x1, y0, y1, z, w, col, o = {}) {
    K.ribs(col, 0.3, RIB.x, 0.9).plate(
      [
        [x0, y0 - 0.02],
        [x1, y1],
        [x1, y1 - 0.4],
        [x0, y0 - 0.42],
      ],
      z - w / 2,
      z + w / 2
    );
    for (const s of [-1, 1]) {
      const zs = z + (s * w) / 2;
      if (o.solid)
        K.ink(o.solid).plate(
          [
            [x0, y0],
            [x1, y1],
            [x1, y1 + 1.1],
            [x0, y0 + 1.1],
          ],
          zs - 0.07,
          zs + 0.07
        );
      else {
        K.ink(o.rail ?? DARK, KIND.metal);
        bar(K, [x0, y0 + 1.0, zs], [x1, y1 + 1.0, zs], 0.05, 0.05);
        for (let k = 0; k <= 4; k++) {
          const x = x0 + ((x1 - x0) * k) / 4,
            yy = y0 + ((y1 - y0) * k) / 4;
          K.slab(x - 0.025, x + 0.025, yy, yy + 1.0, zs - 0.025, zs + 0.025, { skip: '-y+y' });
        }
      }
    }
  }
  /* the mouth of a subway's stair in a platform at (x, z), 4.4 m along x: a rail round three sides of a dark well */
  function well(K, x, z, y) {
    K.ink(0x141413, KIND.dark).quadO(
      [x - 2.2, y + 0.04, z - 0.75],
      [x + 2.2, y + 0.04, z - 0.75],
      [x + 2.2, y + 0.04, z + 0.75],
      [x - 2.2, y + 0.04, z + 0.75],
      [0, 1, 0]
    );
    K.ribs(0x55544f, 0.3, RIB.x, 0.9).quadO(
      [x - 2.0, y + 0.05, z - 0.7],
      [x + 2.2, y - 0.6, z - 0.7],
      [x + 2.2, y - 0.6, z + 0.7],
      [x - 2.0, y + 0.05, z + 0.7],
      [0, 1, 0.01]
    );
    K.ink(0x8f9396, KIND.metal);
    for (const s of [-1, 1]) {
      K.slab(x - 2.2, x + 2.2, y + 0.95, y + 1.02, z + s * 0.8 - 0.03, z + s * 0.8 + 0.03);
      K.slab(x - 2.2, x + 2.2, y + 0.5, y + 0.55, z + s * 0.8 - 0.02, z + s * 0.8 + 0.02);
      for (const dx of [-2.2, 0, 2.2])
        K.slab(x + dx - 0.03, x + dx + 0.03, y, y + 1.0, z + s * 0.8 - 0.03, z + s * 0.8 + 0.03, { skip: '-y+y' });
    }
    K.slab(x + 2.17, x + 2.23, y + 0.95, y + 1.02, z - 0.8, z + 0.8);
    K.slab(x + 2.18, x + 2.22, y + 0.5, y + 0.55, z - 0.8, z + 0.8);
  }
  /* the footbridge from the station's side to the island at x, of `kind`, and its two stairs */
  function footbridge(K, kind, x, y) {
    const zA = -IM,
      zB = -(SF + 2.3),
      y1 = DECK,
      run = (y1 - y) * 1.7,
      steel = 0x6f7a76,
      conc = 0xb0aea6;
    if (kind === 'lattice') {
      // a deck between two girders of lattice on braced trestles
      K.ink(0x4a5560).slab(x - 1.4, x + 1.4, y1 - 0.25, y1, zB - 1.2, zA + 1.2);
      K.ink(steel, KIND.metal);
      for (const sx of [-1, 1]) {
        const xs = x + sx * 1.4,
          n = 7;
        for (const yy of [y1, y1 + 1.5]) bar(K, [xs, yy, zB - 1.2], [xs, yy, zA + 1.2], 0.08, 0.1);
        for (let k = 0; k < n; k++) {
          const z0 = zB - 1.2 + ((zA - zB + 2.4) * k) / n,
            z1 = zB - 1.2 + ((zA - zB + 2.4) * (k + 1)) / n;
          bar(K, [xs, y1, z0], [xs, y1 + 1.5, z1], 0.05, 0.05, { skip: '-x+x' });
          bar(K, [xs, y1 + 1.5, z0], [xs, y1, z1], 0.05, 0.05, { skip: '-x+x' });
        }
      }
      for (const zc of [zA, zB]) {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            K.slab(x + sx * 1.3 - 0.07, x + sx * 1.3 + 0.07, y, y1 - 0.25, zc + sz * 1.0 - 0.07, zc + sz * 1.0 + 0.07, {
              skip: '-y+y',
            });
        for (const sz of [-1, 1]) {
          bar(K, [x - 1.3, y, zc + sz], [x + 1.3, y1 - 0.3, zc + sz], 0.05, 0.05, { skip: '-x+x' });
          bar(K, [x + 1.3, y, zc + sz], [x - 1.3, y1 - 0.3, zc + sz], 0.05, 0.05, { skip: '-x+x' });
        }
        stair(K, x + 1.4 + run, x + 1.4, y, y1, zc, 2.0, 0x55595c, { rail: steel });
      }
    } else {
      // a deck of concrete between walls, on a pier each end; `covered`: walls up to a roof, a band of glass
      const h = kind === 'covered' ? 2.5 : 1.1;
      K.ink(conc).slab(x - 1.5, x + 1.5, y1 - 0.4, y1, zB - 1.2, zA + 1.2);
      for (const sx of [-1, 1]) {
        K.ink(conc).slab(x + sx * 1.5 - 0.1, x + sx * 1.5 + 0.1, y1, y1 + 1.1, zB - 1.2, zA + 1.2, { skip: '-y' });
        if (kind === 'covered') {
          K.glass(GLASS.vestibule, y1 + 1.1, 0x2a3c40).slab(
            x + sx * 1.5 - 0.04,
            x + sx * 1.5 + 0.04,
            y1 + 1.1,
            y1 + 2.1,
            zB - 1.2,
            zA + 1.2,
            { skip: '-y+y' }
          );
          K.ink(conc).slab(x + sx * 1.5 - 0.1, x + sx * 1.5 + 0.1, y1 + 2.1, y1 + h, zB - 1.2, zA + 1.2, {
            skip: '-y',
          });
        }
      }
      if (kind === 'covered') K.ink(0x8f9396).slab(x - 1.8, x + 1.8, y1 + h, y1 + h + 0.15, zB - 1.4, zA + 1.4);
      for (const zc of [zA, zB]) {
        K.ink(0x9a988f).slab(x - 1.2, x + 1.2, y, y1 - 0.4, zc - 0.5, zc + 0.5, { skip: '-y+y' });
        stair(K, x + 1.5 + run, x + 1.5, y, y1, zc, 2.0, 0x8f8d86, { solid: conc });
      }
    }
  }
  /* boards across the line's two tracks at x: where platforms are low one walks over the rails */
  function boards(K, x) {
    K.ribs(0x6a5846, 0.24, RIB.z, 0.6);
    for (const [z0, z1] of [
      [-PE + 0.1, -2.87],
      [-2.7, -1.4],
      [-1.23, 1.23],
      [1.4, 2.7],
      [2.87, PE - 0.1],
    ])
      K.slab(x - 1.5, x + 1.5, BT - 0.02, RT - 0.005, z0, z1, { skip: '-y' });
  }

  /* ---------- the building ---------- */
  /* the body of a city's station by the style's rule: a middle block and a wing each side.
     d: { cx: half the middle's length, wx: a wing's, D: the depth, nc, nw: storeys, fwd: how far the middle stands
     forward, doors: how many of its bays are doors, attic, croof, wroof: roofs to use instead of the rule's (false:
     none) } → { C, L, R, yc, yw: their boxes and eaves } */
  function body(K, S, Y, d) {
    const C = [-d.cx, d.cx, -d.D, d.fwd ?? 0.6],
      L = [-d.cx - d.wx, -d.cx, -d.D + 0.6, 0],
      R = [d.cx, d.cx + d.wx, -d.D + 0.6, 0];
    base(K, [L[0], R[1], -d.D, C[3]], Y, S.rule.plinthCol ?? 0x8a857a);
    const yw = block(K, S, L, d.nw, { faces: 'fl', roof: d.wroof });
    block(K, S, R, d.nw, { faces: 'fr', roof: d.wroof });
    const yc = block(K, S, C, d.nc, {
      roof: d.croof,
      attic: d.attic,
      door: (i, n) => Math.abs(i - (n - 1) / 2) < (d.doors ?? 3) / 2,
    });
    return { C, L, R, yc, yw };
  }
  /* a gable that looks toward +z on a roof: a little house x0…x1 from z0 forward to z1, its eaves at y, `h` up
     to the ridge; a clock in it */
  function clockGable(K, S, x0, x1, z0, z1, y, h, o = {}) {
    const R = S.rule,
      wall = o.wall ?? R.wall;
    walls(K, [x0, x1, z0, z1], y - 0.6, y + (o.up ?? 0.9), wall);
    roof(K, [x0, x1, z0, z1], y + (o.up ?? 0.9), P.gable(h), o.ink ?? R.roof.ink ?? 0x5a5d60, {
      gable: true,
      ridge: 'z',
      wall,
      ov: 0.35,
      ovg: 0.03,
    });
    K.at(K.frame((x0 + x1) / 2, 0, z1), () =>
      B.clock(K, 0, y + (o.up ?? 0.9) + h * 0.3, Math.min(0.85, (x1 - x0) * 0.16), 0.06)
    );
  }
  /* a gable of brick over the front at x, `w` half its width, on the eaves at y: stone along its edges, a round-headed
     window in it (the British style's) */
  function gabled(K, S, x, w, z1, y, h = w * 1.05) {
    const R = S.rule;
    roof(K, [x - w, x + w, -4, z1 + 0.05], y - 0.05, P.gable(h), R.roof.ink, {
      gable: true,
      ridge: 'z',
      wall: R.wall,
      ov: 0.06,
      ovg: 0.06,
    });
    K.ink(R.trim);
    for (const s of [-1, 1]) bar(K, [x + s * (w + 0.1), y - 0.1, z1 + 0.14], [x, y + h, z1 + 0.14], 0.16, 0.26);
    K.at(K.frame(x, 0, z1 + 0.1), () =>
      win(K, 0, y + h * 0.14, w * 0.36, h * 0.46, { arch: 'round', frame: R.trim, fw: 0.14, off: 0.03 })
    );
  }
  /* a stack of brick with `n` clay pots in a row across the ridge */
  function potted(K, S, x, z, y0, y1, n) {
    const d = n * 0.26;
    B.ink(K, S.rule.wall).slab(x - 0.4, x + 0.4, y0, y1, z - d, z + d, { skip: '-y' });
    K.ink(S.rule.trim).slab(x - 0.5, x + 0.5, y1 - 0.3, y1, z - d - 0.1, z + d + 0.1);
    K.ink(0xb5673f);
    B.row(z - d, z + d, n, pz => K.cyl([x, y1, pz], [x, y1 + 0.65, pz], 0.16, 0.12, 6, true));
    K.smoke(x, y1 + 0.7, z, 'hearth', 0.4);
  }
  /* a rail of balusters along x at z on y */
  const balusters = (K, x0, x1, z, y, col) => {
    B.ink(K, col).slab(x0, x1, y + 0.82, y + 0.92, z - 0.09, z + 0.09);
    K.ribs(typeof col === 'number' ? col : WHITE, 0.24, RIB.x, 0.9).slab(x0, x1, y, y + 0.82, z - 0.04, z + 0.04, {
      skip: '-y+y',
    });
  };

  /* South-East Asia's: tiers of upturned roofs over box b from y, each standing on a low storey of louvred windows on
     the one below (`hs`: how high each is), a finial at each end of the last one's ridge */
  function tiers(K, S, b, y, hs, ov) {
    const tile = S.rule.roof.ink,
      T = S.trim;
    let at = { y, b };
    hs.forEach((h, i) => {
      const last = i === hs.length - 1;
      if (i) {
        const q = at.b;
        walls(K, q, at.y - 0.5, at.y + 0.95, S.wall);
        face(K, q, 'f', wd => {
          const n = Math.max(3, Math.round(wd / 1.7));
          B.row(-wd / 2 + 0.3, wd / 2 - 0.3, n, x => win(K, x, at.y + 0.12, 1.15, 0.5, { frame: T, fw: 0.07 }));
        });
        at = { y: at.y + 0.9, b: q };
      }
      at = B.tier(K, at.b, at.y, h, tile, {
        ov: ov * (1 - 0.18 * i),
        up: 0.55 - 0.08 * i,
        k: last ? 1 : 0.5,
        edge: T,
      });
    });
    const z = (at.b[2] + at.b[3]) / 2,
      [xa, xb] = [at.b[0], at.b[1]];
    K.ink(KIT.shade(S.roof, 0.7)).slab(xa, xb, at.y - 0.1, at.y + 0.2, z - 0.13, z + 0.13);
    for (const [x, s] of [
      [xa, -1],
      [xb, 1],
    ])
      bar(K, [x - s * 0.1, at.y + 0.05, z], [x + s * 0.55, at.y + 1.05, z], 0.13, 0.2);
    return at.y;
  }
  /* an arcade of round arches from xa to xb, `d` deep, under a lean-to of tiles */
  function veranda(K, S, xa, xb, d) {
    B.arcade(K, xa, xb, d, 0, 3.7, Math.round((xb - xa) / 3.1), S.wall, { pw: 0.55, ya: 3.2, th: 0.4 });
    K.ink(S.trim).slab(xa - 0.1, xb + 0.1, 3.6, 3.82, d - 0.42, d + 0.1);
    B.ink(K, S.rule.roof.ink).prism(
      [
        [3.66, d + 0.75],
        [3.82, d + 0.75],
        [4.95, 0],
        [4.79, 0],
      ],
      xa - 0.3,
      xb + 0.3
    );
  }
  /* the way in: a gable on four columns, `hw` each way and `d` deep, its eaves at y, the clock in it, the name */
  function gate(K, S, hw, d, y) {
    const T = S.trim,
      rh = hw * 0.95,
      ys = y + 0.5;
    B.columns(K, [-hw + 0.35, -hw * 0.42, hw * 0.42, hw - 0.35], d - 0.35, 0, y, 0.24, 0xf6f2e6, { taper: 1, cap: T });
    K.ink(0xf6f2e6).slab(-hw, hw, y, ys, 0, d);
    roof(K, [-hw, hw, -2.5, d], ys, P.bell(rh, 0.4), S.rule.roof.ink, {
      gable: true,
      ridge: 'z',
      wall: S.wall,
      ov: 0.7,
      ovg: 0.35,
    });
    K.at(K.frame(0, 0, d + 0.35), () => {
      B.clock(K, 0, ys + rh * 0.4, hw * 0.2, 0.05);
      K.ink(T);
      for (const s of [-1, 1]) {
        const e = [s * (hw + 0.72), ys - 0.04, 0.05],
          k = [s * (hw + 0.7) * 0.6, ys + rh * 0.16 + 0.05, 0.05],
          t = [-s * 0.18, ys + rh + 0.3, 0.05];
        bar(K, e, k, 0.12, 0.22);
        bar(K, k, t, 0.12, 0.22);
        bar(K, e, [e[0] + s * 0.4, e[1] + 0.5, 0.05], 0.12, 0.16);
      }
    });
    K.at(K.frame(0, 0, d), () => B.board(K, 0, y + 0.25, hw * 1.5, 0.42, S.sign[0], S.sign[1], 0.02));
  }
  /* sun-breakers before a wall of box q: fins of thin concrete from y0 to y1, a ledge under and over them */
  function breakers(K, q, y0, y1, out = 0.7, pitch = 1.07) {
    const n = Math.round((q[1] - q[0] - 0.4) / pitch);
    K.ink(0xeceae0);
    for (let i = 0; i <= n; i++) {
      const x = q[0] + 0.2 + ((q[1] - q[0] - 0.4) * i) / n;
      K.slab(x - 0.06, x + 0.06, y0, y1, q[3] + 0.12, q[3] + out, { skip: '-z-y+y' });
    }
    for (const y of [y0 - 0.14, y1]) K.slab(q[0], q[1], y, y + 0.16, q[3], q[3] + out + 0.06, { skip: '-z' });
  }

  /* style by style: (K, S, Y) writes the building in its own frame (y = 0 the platform, z = 0 the side platform's
     back, the front toward +z) */
  const CITY = {
    // plaster in pale yellow and white: a portico of six columns under a pediment, a tower with a clock and a spire
    russian(K, S, Y) {
      const t = S.rule.trim,
        { yc } = body(K, S, Y, { cx: 10, wx: 14, D: 11, nc: 2, nw: 2, fwd: 0.8, attic: 1.4, doors: 3 });
      B.columns(K, [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5], 3.0, 0, 8.4, 0.42, t);
      K.ink(t).slab(-7.3, 7.3, 8.4, 9.3, 0.8, 3.5);
      K.ink(S.rule.wall).plate(
        [
          [-7.3, 9.3],
          [7.3, 9.3],
          [0, 11.7],
        ],
        0.8,
        3.4
      );
      K.ink(t);
      for (const s of [-1, 1]) bar(K, [s * 7.4, 9.36, 3.44], [0, 11.82, 3.44], 0.14, 0.26);
      K.at(K.frame(0, 0, 3.5), () => B.board(K, 0, 8.85, 8.4, 0.6, S.sign[0], S.sign[1]));
      tower(K, S, [-2.6, 2.6, -7.6, -2.4], yc, 18.5, {
        clock: 16.3,
        head: { kind: 'spire', h: 8, ink: 0x6f7477, finial: 1.3 },
      });
    },
    // brick and stone under mansards of slate: the middle a storey higher with the clock in a gable, an iron and
    // glass roof along the platform, chimneys
    northern(K, S, Y) {
      const { C, L, R, yc, yw } = body(K, S, Y, { cx: 9, wx: 15, D: 11, nc: 3, nw: 2, fwd: 0.7, doors: 3 });
      clockGable(K, S, -3.2, 3.2, -3.5, C[3], yc, 2.6);
      B.canopy(K, [L[0] + 1, R[1] - 1, C[3], 4.3], 0, 4.3, {
        col: [0x8fa6a6, 0.8, RIB.x, 0.5],
        post: IRON,
        brackets: true,
        valance: 0xe6dcc0,
        slope: 0.6,
        pr: 0.09,
      });
      for (const x of [-20, -12, 12, 20]) B.chimney(K, x, -5.5, yw + 1.5, yw + 5.4, 0.9, S.rule.wall);
      for (const x of [-6, 6]) B.chimney(K, x, -5.5, yc + 1.5, yc + 5.6, 0.9, S.rule.wall);
    },
    // stucco and red tile: a loggia of five arches with a terrace over it, a campanile with the clock
    mediterranean(K, S, Y) {
      const Rl = S.rule,
        { R } = body(K, S, Y, { cx: 8, wx: 13, D: 10, nc: 2, nw: 1, fwd: 0, doors: 3 });
      B.arcade(K, -8, 8, 2.7, 0, 4.3, 5, Rl.wall, { pw: 0.7, ya: 3.7, th: 0.5 });
      K.ink(Rl.wall).slab(-8, 8, 3.9, 4.3, 0, 2.2);
      balusters(K, -8, 8, 2.6, 4.3, Rl.trim);
      const b = [R[1] + 0.3, R[1] + 4.3, -5.2, -1.2];
      base(K, b, Y, 0x8a857a);
      tower(K, S, b, 0, 15.5, {
        clock: 10.8,
        belfry: 2.3,
        head: { kind: 'pyramid', h: 1.9, ink: Rl.roof.ink, finial: 0.7 },
      });
    },
    // brick on limestone: tall arched windows, a clock tower over the middle, wings under wide eaves, a platform
    // roof of sheds
    american(K, S, Y) {
      const { C, L, R, yc } = body(K, S, Y, { cx: 9, wx: 13, D: 11, nc: 2, nw: 1, fwd: 0.6, doors: 3 });
      tower(K, S, [-2.8, 2.8, -7.2, -1.6], yc, yc + 9.5, {
        clock: yc + 6.6,
        head: { kind: 'pyramid', h: 4.6, finial: 1.0 },
      });
      B.canopy(K, [L[0] + 1, R[1] - 1, C[3], 3.9], 0, 4.4, {
        col: S.rule.roof.ink,
        post: IRON,
        brackets: true,
        slope: 0.5,
        pr: 0.1,
      });
    },
    // stucco in yellow and white: an arcade with a terrace, a gable of curves with the clock, a belfry with a dome
    // at each corner of the middle
    latin(K, S, Y) {
      const Rl = S.rule,
        { yc } = body(K, S, Y, { cx: 8, wx: 12, D: 10, nc: 2, nw: 1, fwd: 0, doors: 3 });
      B.arcade(K, -8, 8, 2.6, 0, 4.4, 5, Rl.wall, { pw: 0.7, ya: 3.8, th: 0.5 });
      K.ink(Rl.wall).slab(-8, 8, 4.0, 4.4, 0, 2.1);
      balusters(K, -8, 8, 2.5, 4.4, Rl.trim);
      const y = yc + 0.7;
      K.ink(Rl.wall).plate(
        [
          [-4.2, y],
          [4.2, y],
          [4.2, y + 1.0],
          [3.0, y + 1.4],
          [2.6, y + 2.6],
          [1.4, y + 3.0],
          [1.0, y + 4.0],
          [-1.0, y + 4.0],
          [-1.4, y + 3.0],
          [-2.6, y + 2.6],
          [-3.0, y + 1.4],
          [-4.2, y + 1.0],
        ],
        -0.5,
        0.02
      );
      K.at(K.frame(0, 0, 0.02), () => B.clock(K, 0, y + 2.0, 0.8, 0.03));
      for (const s of [-1, 1])
        tower(K, S, [s * 6.7 - 1.3, s * 6.7 + 1.3, -2.8, -0.2], yc, yc + 3.6, {
          belfry: 1.5,
          head: { kind: 'dome', h: 1.4, ink: 0x3a8fa8, finial: 0.6 },
        });
    },
    // red columns the height of the front, a sweeping roof, a second tier over the middle
    chinese(K, S, Y) {
      const Rl = S.rule,
        red = 0xa8322a,
        { yc } = body(K, S, Y, { cx: 10, wx: 13, D: 11, nc: 2, nw: 1, fwd: 0.4, doors: 3, croof: false });
      B.columns(K, [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5], 1.9, 0, yc - 0.4, 0.3, red, {
        taper: 1,
        cap: KIT.shade(red, 0.7),
      });
      K.ink(red).slab(-10.2, 10.2, yc - 0.4, yc, 1.6, 2.2);
      const y1 = roof(K, [-10.4, 10.4, -11, 2.2], yc, Rl.roof.prof, Rl.roof.ink, { ov: 1.3, crease: 30 }),
        u = [-5.6, 5.6, -8, -1.4];
      walls(K, u, yc + 0.8, y1 + 1.2, Rl.wall);
      band(K, u, y1 + 0.9, 0.3, red, 0.05);
      face(K, u, 'f', () =>
        B.row(-4.8, 4.8, 4, x => win(K, x, y1 - 0.3, 1.9, 0.95, { frame: red, fw: 0.08, bars: [4, 2], barCol: red }))
      );
      const top = roof(K, u, y1 + 1.2, P.sweep(2.2), Rl.roof.ink, { ov: 1.3, crease: 30 }),
        zr = (u[2] + u[3]) / 2;
      K.ink(KIT.shade(Rl.roof.ink[0], 0.75)).slab(-4.4, 4.4, top - 0.1, top + 0.24, zr - 0.14, zr + 0.14);
      for (const s of [-1, 1]) bar(K, [s * 4.3, top + 0.1, zr], [s * 5.2, top + 0.95, zr], 0.16, 0.24);
      K.at(K.frame(0, 0, 2.2), () => B.board(K, 0, yc - 0.2, 5, 0.66, 0x1f3f66, 0xd8b23a, 0.02));
    },
    // plain and of its time: tiled walls, bands of window, a slab of roof over the doors on round columns, a tower
    // with the clock, the name in great letters on the roof
    japanese(K, S, Y) {
      const Rl = S.rule,
        { R, yc, yw } = body(K, S, Y, { cx: 9, wx: 14, D: 10, nc: 3, nw: 2, fwd: 0, doors: 4 });
      K.ink(0xc9c5ba).slab(-7.5, 7.5, 3.5, 3.8, 0, 3.6);
      B.columns(K, [-6.8, -2.3, 2.3, 6.8], 3.2, 0, 3.5, 0.2, 0xb9b7ae, { taper: 1 });
      const b = [R[0] + 1.2, R[0] + 4.2, -4.6, -1.4];
      walls(K, b, yw, 17, Rl.wall);
      K.ink(0x8f9396).slab(b[0] - 0.3, b[1] + 0.3, 17, 17.25, b[2] - 0.3, b[3] + 0.3);
      face(K, b, 'f', () => B.clock(K, 0, 14.8, 0.95));
      K.at(K.frame(0, 0, 0.3), () => {
        K.ink(0x6a6e72, KIND.metal);
        for (const x of [-4.6, 0, 4.6]) K.rect(x - 0.06, yc + 0.5, x + 0.06, yc + 1.0, -0.2);
        B.board(K, 0, yc + 1.8, 10, 1.6, 0x2f6b4a, WHITE, 0);
      });
    },
    // cream and maroon: a veranda of pointed arches the length of the front, a dome on its drum, domed kiosks at
    // the corners, a clock tower at one end
    indian(K, S, Y) {
      const Rl = S.rule,
        W = S.roof,
        { L, R, yc, yw } = body(K, S, Y, { cx: 9, wx: 14, D: 11, nc: 2, nw: 1, fwd: 0, doors: 3 });
      B.arcade(K, L[0], R[1], 2.8, 0, 4.3, 15, Rl.wall, { arch: 'pointed', pw: 0.55, ya: 3.7, th: 0.5 });
      K.ink(Rl.wall).slab(L[0], R[1], 3.9, 4.3, 0, 2.3);
      B.ink(K, Rl.trim).slab(L[0] - 0.1, R[1] + 0.1, 4.3, 4.5, 2.2, 2.9);
      B.turned(
        K,
        0,
        -5.5,
        yc + 0.6,
        [
          [4.2, 0],
          [4.2, 1.7],
        ],
        8,
        Rl.wall,
        { facet: true }
      );
      B.turned(K, 0, -5.5, yc + 2.3, P.dome(4.0, 3.8), 14, W);
      K.ink(0xd8b23a, KIND.metal).cyl([0, yc + 6.0, -5.5], [0, yc + 7.4, -5.5], 0.09, 0.01, 4, false);
      for (const s of [-1, 1]) {
        B.kiosk(K, s * 7.8, -1.4, yc + 0.7, 1.2, Rl.wall, W);
        B.kiosk(K, s * 21.6, -1.6, yw + 0.7, 1.1, Rl.wall, W);
      }
      const b = [L[0] - 4, L[0] - 0.3, -5.2, -1.5];
      base(K, b, Y, 0x9a8f80);
      tower(K, S, b, 0, 15, {
        clock: 11.6,
        arch: 'pointed',
        belfry: 1.8,
        head: { kind: 'dome', h: 2.3, ink: W, finial: 0.9 },
      });
    },
    // sand-coloured walls with merlons: a great gate of turquoise tiles, a pointed dome behind it, a slim tower
    // each side
    arabian(K, S, Y) {
      const Rl = S.rule,
        tq = S.roof,
        { yc } = body(K, S, Y, { cx: 9, wx: 13, D: 11, nc: 2, nw: 1, fwd: 0, doors: 0 });
      K.ribs(tq, 0.32, RIB.y, 0.3).slab(-4.6, 4.6, 0, 11.6, -0.3, 0.9, { skip: '-y' });
      K.at(K.frame(0, 0, 0.9), () => {
        K.ink(Rl.trim).poly(B.outline(0, 0, 6.0, 9.6, 'pointed', 0.22), 0.012);
        K.ink(KIT.shade(Rl.wall, 0.5)).poly(B.outline(0, 0, 6.0, 9.6, 'pointed'), 0.024);
        door(K, 0, 0, 2.4, 3.6, { arch: 'pointed', col: 0x5a3a2a, off: 0.03 });
        win(K, 0, 4.4, 1.6, 2.6, { arch: 'pointed', frame: Rl.trim, bars: [3, 5], barCol: 0x6a4a34, off: 0.03 });
        B.board(K, 0, 10.7, 6, 0.6, S.sign[0], S.sign[1]);
      });
      B.turned(
        K,
        0,
        -5.5,
        yc + 0.5,
        [
          [4.7, 0],
          [4.7, 1.5],
        ],
        8,
        Rl.trim,
        { facet: true }
      );
      B.turned(
        K,
        0,
        -5.5,
        yc + 2.0,
        [
          [4.6, 0],
          [4.5, 1.2],
          [3.8, 2.6],
          [2.6, 3.8],
          [1.2, 4.7],
          [0, 5.3],
        ],
        16,
        tq
      );
      K.ink(0xd8b23a, KIND.metal).cyl([0, yc + 7.2, -5.5], [0, yc + 8.8, -5.5], 0.09, 0.01, 4, false);
      for (const s of [-1, 1]) {
        const x = s * 6.3,
          shaft = [
            [1.15, 0],
            [0.95, 0.4],
            [0.85, 13],
            [1.35, 13.3],
            [1.35, 13.6],
            [0.7, 13.7],
            [0.7, 16.2],
          ];
        B.turned(
          K,
          x,
          0.3,
          -Y,
          [
            [1.15, 0],
            [1.15, Y],
          ],
          8,
          0xb4a88e,
          { facet: true }
        );
        B.turned(K, x, 0.3, 0, shaft, 8, Rl.wall, { facet: true, caps: 'both' });
        B.turned(
          K,
          x,
          0.3,
          16.2,
          [
            [0.8, 0],
            [0.75, 0.5],
            [0.45, 1.1],
            [0, 1.6],
          ],
          8,
          tq
        );
        K.ink(0xd8b23a, KIND.metal).cyl([x, 17.7, 0.3], [x, 18.5, 0.3], 0.05, 0.01, 4, false);
      }
    },
    // a house of two storeys with a veranda on both under one roof of corrugated iron, a clock in a gable, wings
    // behind lean-to verandas, the water tank
    african(K, S, Y) {
      const Rl = S.rule,
        iron = Rl.roof.ink,
        { L, R, yc } = body(K, S, Y, { cx: 8, wx: 12, D: 9, nc: 2, nw: 1, fwd: 0, doors: 1, croof: false });
      roof(K, [-8.4, 8.4, -9, 2.7], yc, P.gable(2.9), iron, { ov: 0.4 });
      K.ink(0x9a8a72).slab(-8.4, 8.4, 3.62, 3.8, 0, 2.6);
      K.ink(WHITE);
      for (let x = -8.1; x <= 8.11; x += 2.7) {
        K.slab(x - 0.08, x + 0.08, 0, yc, 2.42, 2.58, { skip: '-y+y' });
        for (const s of [-1, 1]) bar(K, [x, yc - 0.7, 2.5], [x + s * 0.6, yc - 0.02, 2.5], 0.1, 0.1, { skip: '-x+x' });
      }
      balusters(K, -8.1, 8.1, 2.5, 3.8, WHITE);
      clockGable(K, S, -2.4, 2.4, -1, 2.7, yc + 0.5, 1.7, { up: 0.5, ink: iron });
      for (const q of [L, R])
        B.canopy(K, [q[0] + 0.2, q[1] - 0.2, 0, 2.3], 0, 3.2, {
          col: iron,
          post: WHITE,
          slope: 0.55,
          pr: 0.07,
          ov: 0.3,
          brackets: true,
        });
      K.ink(0x6a6e72, KIND.metal);
      INFRA.lattice(K, R[1] + 3.5, -5, -Y + 0.06, 6.4, 3.2, 2.8, 5, 0.06);
      K.ink(0x6a6e72).slab(R[1] + 1.6, R[1] + 5.4, 6.4, 6.56, -6.9, -3.1);
      B.tank(K, R[1] + 3.5, -5, 6.56, 1.75, 2.4, 0xa9adaf);
    },
    // pale plaster with strips of tiles: a deep portal between two turrets, a ribbed turquoise dome on a high drum,
    // pointed arches along the wings, a clock tower under a small dome
    turan(K, S, Y) {
      const Rl = S.rule,
        { C, L, R, yc, yw } = body(K, S, Y, { cx: 9, wx: 14, D: 11, nc: 2, nw: 2, fwd: 0, doors: 0, attic: 1.2 });
      for (const [q, y] of [
        [L, yw],
        [R, yw],
        [C, yc],
      ])
        face(K, q, 'f', wd => B.frieze(K, -wd / 2, wd / 2, y - 0.95, y - 0.3));
      for (const [x0, x1] of [
        [L[0], -7.4],
        [7.4, R[1]],
      ]) {
        B.arcade(K, x0, x1, 2.7, 0, 4.4, 5, Rl.wall, { arch: 'pointed', pw: 0.55, ya: 3.8, th: 0.5 });
        K.ink(Rl.wall).slab(x0, x1, 4.0, 4.4, 0, 2.2);
        balusters(K, x0, x1, 2.6, 4.4, Rl.trim);
      }
      B.portal(K, 3, { w: 12, h: 13.4, ow: 6.4, oh: 9.4, d: 2.9, wall: Rl.wall, sign: S.sign });
      for (const s of [-1, 1]) B.turret(K, s * 6.7, 2, 0, 14.6, 0.75, Rl.wall);
      B.ribbed(K, 0, -5.4, yc + 0.5, 4.6, 3.8, S.roof, { wall: Rl.trim, wins: true, n: 16, m: 16 });
      const b = [R[1] + 0.3, R[1] + 4.3, -5.2, -1.2];
      base(K, b, Y, 0xa89a80);
      tower(K, S, b, 0, 16.5, { clock: 12.4, arch: 'pointed', belfry: 2.2, head: { kind: 'none' } });
      B.ribbed(K, R[1] + 2.3, -3.2, 16.6, 1.75, 0.7, S.roof, { wall: Rl.trim, n: 10 });
    },
    // white and ochre: an arcade the length of the front under a roof of tiles, three tiers of upturned roofs over
    // the middle, the clock in a gable toward the trains
    tropical(K, S, Y) {
      const Rl = S.rule,
        { L, R, yc } = body(K, S, Y, { cx: 9, wx: 14, D: 11, nc: 2, nw: 1, fwd: 0, doors: 3, croof: false });
      veranda(K, S, L[0], -4.2, 3.4);
      veranda(K, S, 4.2, R[1], 3.4);
      gate(K, S, 3.9, 3.9, yc - 1.9);
      tiers(K, S, [-9, 9, -11, 0], yc, [2.2, 2.0, 2.6], 1.5);
    },
    // of the modern years: thin shells of concrete on slender columns over the hall and the platform, a wall of
    // painted tiles under them, long white wings behind sun-breakers, a clock between two blades of concrete
    brazilian(K, S, Y) {
      const { C, L, R, yc } = body(K, S, Y, { cx: 10, wx: 13, D: 11, nc: 2, nw: 2, fwd: 0, doors: 3, croof: false });
      B.shells(K, C[0] - 1.5, C[1] + 1.5, 5, C[2] + 0.5, 4.4, yc + 0.5, 2.5, { post: 'thin', zg: 0.02 });
      K.ink(S.rule.trim).slab(C[0], C[1], yc, yc + 0.3, C[2], 0.1);
      face(K, C, 'f', () => {
        B.azulejo(K, -9.6, 9.6, 3.55, yc - 0.3, 0.12);
        B.board(K, 0, 5.4, 7, 0.9, S.sign[0], S.sign[1], 0.16);
      });
      for (const q of [L, R]) breakers(K, q, 0.5, yc - 0.6);
      const x = R[1] + 2.6;
      for (const s of [-1, 1])
        K.ink(0xeceae0).slab(x + s * 1.1 - 0.22, x + s * 1.1 + 0.22, -Y, 17, -4.4, -1.6, { skip: '-y', t: [0, 0.5] });
      K.ink(S.rule.trim);
      for (const y of [4, 8, 12, 16.2]) K.slab(x - 0.9, x + 0.9, y, y + 0.3, -3.8, -2.2);
      K.ink(0x35505a).slab(x - 0.9, x + 0.9, 13, 15.4, -3.6, -2.1);
      K.at(K.frame(x, 0, -2.1), () => B.clock(K, 0, 14.2, 0.85));
    },
    // brick striped with stone under slate: three gables over the doors, one at each end, a clock tower with a roof
    // like a tent, a canopy of iron and glass the length of the platform, rows of pots
    british(K, S, Y) {
      const R = S.rule,
        { C, L, R: Q, yc, yw } = body(K, S, Y, { cx: 9, wx: 15, D: 11, nc: 2, nw: 2, fwd: 0.8, doors: 3, attic: 0.9 });
      for (const [x, z1, y, w] of [
        [-5.8, C[3], yc, 2.6],
        [0, C[3], yc, 2.6],
        [5.8, C[3], yc, 2.6],
        [L[0] + 3.4, 0, yw, 3.4],
        [Q[1] - 3.4, 0, yw, 3.4],
      ])
        gabled(K, S, x, w, z1, y);
      const t = [L[1] - 5.2, L[1] - 0.6, -6.6, -2];
      const y1 = tower(K, S, t, yw, 16.5, { clock: 14.2, head: { kind: 'none' } });
      B.turned(
        K,
        (t[0] + t[1]) / 2,
        (t[2] + t[3]) / 2,
        y1,
        [
          [3.7, 0],
          [2.5, 1.5],
          [0, 7],
        ],
        4,
        R.roof.ink,
        { facet: true }
      );
      K.ink(0xd8b23a, KIND.metal).cyl(
        [(t[0] + t[1]) / 2, y1 + 6.9, -4.3],
        [(t[0] + t[1]) / 2, y1 + 8.4, -4.3],
        0.07,
        0.01,
        4,
        false
      );
      glassCanopy(K, [L[0] + 0.6, Q[1] - 0.6, C[3], 4.6], 0, 3.75);
      for (const x of [-20, 13, 20]) potted(K, S, x, -5.5, yw + 2.2, yw + 5, 4);
      for (const x of [-2.9, 2.9]) potted(K, S, x, -7, yc + 2, yc + 5, 5);
    },
  };

  /* ---------- people ---------- */
  const COAT = [0x3a4a66, 0x6a3a3a, 0x4a5a3a, 0x8a8a84, 0x2a2c2e, 0xb08d3a, 0x6a4a7a, 0xc9c5ba, 0x9a4a3a, 0x3f6b6b],
    LEGS = [0x2a2c33, 0x3a3a44, 0x5a5348, 0x1f2f4a],
    SKIN = [0xe0b99a, 0xc99a78, 0x9a6a4a, 0x6a4632],
    HAIR = [0x2a2320, 0x5a4634, 0x1c1c1c, 0x8a8a84, 0xb08d3a];
  /* one of them at (x, z) on y, looking `ry` (0: toward +z); r: a random stream */
  function person(K, x, z, y, ry, r) {
    const pick = a => a[Math.floor(r() * a.length)],
      h = 0.88 + r() * 0.2,
      long = r() < 0.35,
      bag = r();
    K.at(K.frame(x, y, z, ry, 0, 0, h), () => {
      K.ink(pick(LEGS));
      for (const s of [-1, 1]) K.slab(s * 0.1 - 0.075, s * 0.1 + 0.075, 0, 0.86, -0.09, 0.09, { skip: '-y+y' });
      K.ink(pick(COAT)).slab(-0.21, 0.21, long ? 0.42 : 0.8, 1.46, -0.125, 0.125, { t: [0.03, 0.015] });
      for (const s of [-1, 1]) K.slab(s * 0.25 - 0.045, s * 0.25 + 0.045, 0.84, 1.42, -0.07, 0.07, { skip: '+y' });
      K.ink(pick(SKIN)).slab(-0.1, 0.1, 1.48, 1.73, -0.105, 0.105, { t: [0.015, 0.015], skip: '-y' });
      K.ink(pick(HAIR)).slab(-0.108, 0.108, 1.65, 1.77, -0.115, 0.07, { skip: '-y' });
      if (bag < 0.3) K.ink(pick(COAT)).slab(0.3, 0.5, 0, 0.62, -0.13, 0.13, { skip: '-y' });
      else if (bag < 0.5) K.ink(pick(COAT)).slab(-0.17, 0.17, 0.95, 1.4, -0.27, -0.125, { skip: '+z' });
    });
  }

  /* ---------- the units ---------- */
  const unit = (name, title, len, budget, build) =>
    INFRA.def(name, {
      group: 'station',
      title,
      place: 'line',
      variants: STYLES,
      len,
      budget,
      clean: 0.6,
      ...(name.startsWith('station-people')
        ? {}
        : { join: 'station', pairs: 1, tracks: () => ({ w: lines(1), e: lines(1) }) }),
      build,
    });
  /* the canopy on a bone of its own: `st.canopy: 0` takes it away */
  function roofed(K, S, x0, x1, y, more) {
    const b = K.bone('canopy', [0, y, -IM]);
    K.rig(b, () => {
      canopy(K, S, x0, x1, y);
      if (more) more();
    });
    return (bones, st) => {
      bones[b].sx = bones[b].sy = bones[b].sz = st.canopy === 0 ? 0 : 1;
    };
  }

  unit('station-city', 'Station of a city', 75, 13000, (K, o) => {
    const S = STYLE[o.variant],
      y = yard(K, S, -37.5, 37.5),
      // (what hangs from the canopy goes with it: the departure board, a clock)
      pose = roofed(K, S, -37.5, 37.5, y, () => {
        K.ink(0x8f9396, KIND.metal);
        for (const dx of [-1.3, 1.3])
          K.slab(dx - 0.03, dx + 0.03, y + 3.3, y + 3.9, -IM - 0.03, -IM + 0.03, { skip: '-y+y' });
        K.ink(0x17181a).slab(-1.7, 1.7, y + 2.3, y + 3.35, -IM - 0.08, -IM + 0.08);
        for (const f of [0, Math.PI])
          K.at(K.frame(0, y + 2.82, -IM, f), () => {
            K.lampInk(0xffd88a, LAMP.night, 0.5).greek(-1.5, -0.42, 3.0, 0.84, 4, 0.085);
          });
        // (between two of the canopy's columns, `canopy`)
        for (const f of [0, Math.PI]) K.at(K.frame(-12.5, y + 3.1, -IM, f), () => B.clock(K, 0, 0, 0.36, 0.06));
        K.ink(0x17181a).slab(-12.54, -12.46, y + 3.1 - 0.42, y + 3.1 + 0.42, -IM - 0.05, -IM + 0.05);
      });
    K.at([0, y, -SB], () => CITY[o.variant](K, S, y));
    // the near platform: lamps, the name, benches; the island: the name, benches, the departure board and a clock
    for (let x = -31.25; x < 37; x += 12.5) lampAt(K, S, x, PN - 0.45);
    for (const x of [-34.5, 34.5]) lampAt(K, S, x, -SF - 2.6);
    for (const x of [-19, 19]) {
      B.nameSign(K, x, PN - 0.3, y, S.sign[0], S.sign[1]);
      B.nameSign(K, x + 3, -IM, y, S.sign[0], S.sign[1]);
      B.bench(K, x - 6, PN - 0.5, y, 0x6a5a48, Math.PI);
      B.bench(K, x - 4.5, -IM + 0.35, y);
      B.bench(K, x - 4.5, -IM - 0.35, y, 0x6a5a48, Math.PI);
    }
    return { len: 75, pose };
  });
  unit('station-wide', 'Platforms of a city’s station, 25 m', 25, 2600, (K, o) => {
    const S = STYLE[o.variant],
      y = yard(K, S, -12.5, 12.5),
      pose = roofed(K, S, -12.5, 12.5, y);
    for (const x of [-6.25, 6.25]) lampAt(K, S, x, PN - 0.45);
    B.bench(K, 0, -IM + 0.35, y);
    B.bench(K, 3, PN - 0.5, y, 0x6a5a48, Math.PI);
    return { len: 25, pose };
  });
  unit('station-cross', 'The way across a city’s station, 25 m', 25, 3600, (K, o) => {
    const S = STYLE[o.variant],
      y = yard(K, S, -12.5, 12.5),
      low = S.plat < 0.3;
    for (const x of [-9, 9]) lampAt(K, S, x, PN - 0.45);
    // to the near platform: boards over the rails where platforms are low, a subway where they are not
    if (low) boards(K, -9);
    else {
      well(K, -8, (PE + PN) / 2 + 0.5, y);
      well(K, -8, -PE - 1.7, y);
    }
    // from the island to the station's side
    if (S.cross === 'subway') {
      if (low) {
        K.ribs(0x6a5846, 0.24, RIB.z, 0.6);
        for (const z of [-Z3, -Z4]) K.slab(-10.5, -7.5, BT - 0.02, RT - 0.005, z - 1.9, z + 1.9, { skip: '-y' });
      } else {
        well(K, 4, -IB + 1.7, y);
        well(K, 4, -SF - 2.2, y);
      }
    } else footbridge(K, S.cross, -2, y);
    return { len: 25 };
  });
  unit('station-people', 'People waiting, 25 m', 25, 3000, (K, o) => {
    const S = STYLE[o.variant],
      y = RT + S.plat,
      r = seeded(977 + STYLES.indexOf(o.variant) * 131),
      groups = [0, 1, 2].map(i => K.bone('people' + i, [0, y, 0]));
    // (three lots of them: the first is there when anybody is, the others as the crowd grows)
    groups.forEach(b =>
      K.rig(b, () => {
        for (let i = 0; i < 4; i++) person(K, -11.5 + r() * 23, -PE - 0.9 - r() * 3.2, y, (r() - 0.5) * 1.6, r);
        for (let i = 0; i < 3; i++)
          person(K, -11.5 + r() * 23, PE + 0.9 + r() * 1.6, y, Math.PI + (r() - 0.5) * 1.6, r);
      })
    );
    return {
      len: 25,
      pose(bones, st) {
        const c = st.crowd ?? 1;
        groups.forEach((b, i) => {
          bones[b].sx = bones[b].sy = bones[b].sz = c > i / 3 + 0.001 ? 1 : 0;
        });
      },
    };
  });
  /* what the greater stations (js/station-big.js) take from here */
  Object.assign(STATION, {
    yard,
    canopy,
    well,
    body,
    clockGable,
    balusters,
    breakers,
    tiers,
    veranda,
    gate,
    gabled,
    potted,
    PITCH,
    isl,
    mid,
    sideF,
    sideB,
    lines,
  });
})();
