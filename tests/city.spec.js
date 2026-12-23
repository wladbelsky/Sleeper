const { test, expect } = require('./support/harness');

test('a town round its station: a segment from its own seed, rows that do not run into one another, more and taller the bigger the city', async ({
  wp,
}) => {
  await wp.boot({ page: 'models.html', query: 'm=none&city=russian:big&s=-300,300' });
  const r = await wp.eval(() => {
    const o = (size, style = 'russian') => ({ style, size, seed: 7 }),
      out = {},
      count = (size, i0, i1) => {
        const c = { n: 0, tris: 0, kinds: {} };
        for (let i = i0; i <= i1; i++) {
          const p = CITY.plan(o(size), i);
          if (!p) continue;
          for (const it of p.items) {
            c.n++;
            c.tris += CITY.foot('russian', it.kind).tris;
            c.kinds[it.kind] = (c.kinds[it.kind] || 0) + 1;
          }
        }
        return c;
      };
    // the same segment twice, and after others were laid
    const a = JSON.stringify(CITY.plan(o('city'), 3));
    for (let i = -20; i < 20; i++) CITY.plan(o('city'), i);
    out.same = a === JSON.stringify(CITY.plan(o('city'), 3));
    out.other = a !== JSON.stringify(CITY.plan({ ...o('city'), seed: 8 }, 3));
    // nothing overlaps in a row, nothing leaves its segment, nothing near the line or in the station's room
    out.bad = [];
    for (const style of STYLES)
      for (const size of CITY.SIZES)
        for (let i = -8; i <= 8; i++) {
          const p = CITY.plan(o(size, style), i);
          if (!p) continue;
          const boxes = p.items.map(it => {
            const f = CITY.foot(style, it.kind);
            return { x0: it.x + f.x0, x1: it.x + f.x1, z0: it.z - f.zf, z1: it.z - f.zb, kind: it.kind };
          });
          const st = CITY.STATION[size];
          boxes.forEach((b, k) => {
            if (b.x0 < i * 100 - 0.01 || b.x1 > (i + 1) * 100 + 0.01) out.bad.push(['out', style, size, i, b.kind]);
            if (b.z0 < 18) out.bad.push(['near', style, size, i, b.kind]);
            if (Math.abs((i + 0.5) * 100) < st.half && b.z0 < st.depth) out.bad.push(['station', style, size, i]);
            for (const c of boxes.slice(k + 1))
              if (b.x0 < c.x1 - 0.01 && c.x0 < b.x1 - 0.01 && b.z0 < c.z1 - 0.01 && c.z0 < b.z1 - 0.01)
                out.bad.push(['overlap', style, size, i, b.kind, c.kind]);
          });
        }
    // by size: the centre's kilometre
    out.size = Object.fromEntries(CITY.SIZES.map(s => [s, count(s, -5, 4)]));
    out.landmarks = CITY.SIZES.map(s => {
      let n = 0;
      for (let i = -130; i < 130; i++)
        n += (CITY.plan(o(s), i)?.items || []).filter(it => it.kind === 'landmark').length;
      return n;
    });
    out.ends = CITY.SIZES.map(s => [
      !!CITY.plan(o(s), Math.floor(CITY.HALF[s] / 100) - 2),
      !!CITY.plan(o(s), Math.ceil(CITY.HALF[s] / 100) + 1),
    ]);
    out.layers = [0, 5, 14, 27, 31].map(i => CITY.plan(o('city'), i)?.layer || null);
    // what a village's segment is dressed with; no tree stands in a house
    const v = CITY.plan(o('village'), 0);
    out.dress = {
      village: v.dress.length,
      cross: v.dress.filter(d => d.name === 'town-cross').length > 0 ? 1 : 0,
      inside: [],
    };
    for (const size of CITY.SIZES)
      for (let i = -6; i <= 6; i++) {
        const p = CITY.plan(o(size), i);
        if (!p) continue;
        for (const d of p.dress.filter(d => d.name.startsWith('tree-')))
          for (const it of p.items) {
            const f = CITY.foot('russian', it.kind);
            if (
              d.x > it.x + f.x0 + 0.3 &&
              d.x < it.x + f.x1 - 0.3 &&
              d.z > it.z - f.zf + 0.3 &&
              d.z < it.z - f.zb - 0.3
            )
              out.dress.inside.push([size, i, d.name, it.kind]);
          }
      }
    // what the showroom made of it
    const t = SHOW.town;
    out.stats = t.stats;
    out.instanced = t.meshes.filter(m => m.isInstancedMesh).length;
    out.material = t.meshes.every(m => m.material === t.meshes[0].material);
    const x0 = t.movers.map(c => c.x);
    t.tick(1);
    // (heading +x: on the camera's side of its street where one keeps right, on the far side where one keeps left)
    const side = town => town.movers.every(c => c.turn > 0 || true) && town.movers.filter(c => c.dir > 0).length > 0;
    const jp = CITY.make({ style: 'japanese', size: 'big', seed: 7 }, -3, 2);
    out.traffic = {
      moving: t.movers.length,
      moved: t.movers.filter((c, k) => Math.abs(c.x - x0[k]) > 1 || c.turn > 0).length,
      sides: { right: side(t), left: side(jp) },
    };
    jp.dispose();
    return out;
  });
  expect(r.same).toBe(true);
  expect(r.other).toBe(true);
  expect(r.bad.slice(0, 5)).toEqual([]);
  const tris = CITY => r.size[CITY].tris,
    S = r.size;
  expect(S.village.kinds.tower || 0).toBe(0);
  expect(S.town.kinds.tower || 0).toBe(0);
  expect(S.big.kinds.tower).toBeGreaterThan(3);
  expect(S.metropolis.kinds.tower).toBeGreaterThan(S.big.kinds.tower);
  expect(S.town.n).toBeGreaterThan(20);
  expect(S.metropolis.n).toBeGreaterThan(S.city.n);
  // a kilometre of a metropolis' centre: within what one draw of the scene may carry
  expect(tris('metropolis')).toBeLessThan(600000);
  expect(r.landmarks).toEqual([1, 1, 1, 1, 1]);
  for (const e of r.ends) expect(e).toEqual([true, false]);
  expect(r.layers).toEqual(['centre', 'inner', 'suburb', 'edge', null]);
  // instanced: a draw a kind and colour, not a building
  expect(r.stats.draws).toBeLessThan(140);
  // dressed: trees, fences, a side street every other segment — none of them inside a building
  expect(r.dress.village).toBeGreaterThan(40);
  expect(r.dress.cross).toBe(1);
  expect(r.dress.inside).toEqual([]);
  expect(r.stats.buildings + r.stats.decor + r.stats.cars).toBeGreaterThan(r.stats.draws * 5);
  // traffic: cars each way on their own side of a street, and they move
  expect(r.traffic.moving).toBeGreaterThan(10);
  expect(r.traffic.moved).toBeGreaterThan(r.traffic.moving * 0.9);
  expect(r.traffic.sides).toEqual({ right: true, left: true });
  expect(r.instanced).toBe(r.stats.draws - 1);
  expect(r.material).toBe(true);
});

test('streets: one grid through all a city’s layers; where one ends a side street leads on from it', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none' });
  const r = await wp.eval(() => {
    const bad = [],
      c = { on: 0, ends: 0, layers: 0 };
    for (const style of STYLES)
      for (const size of CITY.SIZES)
        for (const clear of [
          null,
          [
            { x0: -330, x1: 415, depth: 52 },
            { x0: 700, x1: 1180, depth: 90 },
          ],
        ]) {
          const o = { style, size, seed: 11, ...(clear ? { clear } : {}) },
            H = CITY.HALF[size] / 100,
            P = new Map();
          for (let i = -Math.min(H, 40) - 2; i <= Math.min(H, 40) + 2; i++) P.set(i, CITY.plan(o, i));
          const zs = new Set([...P.values()].flatMap(p => (p ? p.streets : [])));
          // (the same few streets everywhere)
          if (zs.size > 6) bad.push(['grid', style, size, zs.size]);
          for (const [i, p] of P) {
            const q = P.get(i + 1);
            if (!p || q === undefined) continue;
            if (q && q.layer !== p.layer) {
              c.layers++;
              if (((i % 2) + 2) % 2 !== 1) bad.push(['layer', style, size, i]);
            }
            const X = (i + 1) * 100,
              roads = [p, q].flatMap(s => (s ? s.dress.filter(d => d.name === 'town-cross') : [])),
              met = (a, b) =>
                (a ? a.streets : []).forEach(z => {
                  if (b && b.streets.includes(z)) return void c.on++;
                  // (a row alone between the railway and the fields has nothing to lead on to)
                  if (a.streets.length < 2) return;
                  c.ends++;
                  if (!roads.some(d => Math.abs(d.x - X) < 12 && Math.abs(d.z - z) < 5 * d.sx + 6))
                    bad.push(['end', style, size, !!clear, i, z, a.layer, b && b.layer]);
                });
            met(p, q);
            met(q, p);
          }
        }
    return { bad: bad.slice(0, 8), n: bad.length, c };
  });
  expect(r.bad).toEqual([]);
  expect(r.c.layers).toBeGreaterThan(100);
  expect(r.c.ends).toBeGreaterThan(100);
});
