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
    // what the showroom made of it
    const t = SHOW.town;
    out.stats = t.stats;
    out.instanced = t.meshes.filter(m => m.isInstancedMesh).length;
    out.material = t.meshes.every(m => m.material === t.meshes[0].material);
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
  expect(r.stats.draws).toBeLessThan(50);
  expect(r.stats.buildings).toBeGreaterThan(r.stats.draws);
  expect(r.instanced).toBe(r.stats.draws - 1);
  expect(r.material).toBe(true);
});
