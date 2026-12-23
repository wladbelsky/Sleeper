// Junctions (js/junction.js): which of a city's other lines is seen to leave or join, that the town keeps clear of it,
// and that nothing of it is left behind
const { test, expect } = require('./support/harness');

test('the line that leaves is one of the map’s, and lies to the left of the way', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [],
      rnd = seeded(7),
      wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
    let n = 0,
      cities = 0;
    for (let k = 0; k < 40; k++) {
      const some = () => WORLD.cities[Math.floor(rnd() * WORLD.cities.length)].id,
        r = WORLD.route(some(), some());
      if (!r || !r.legs.length) continue;
      const at = [r.from, ...r.legs.map(l => l.to)];
      at.forEach((c, i) => {
        const { out, in: came } = JUNCTION.of(r, c),
          mine = [r.legs[i - 1], r.legs[i]].filter(Boolean).map(l => l.e);
        cities++;
        if (out && out === came) bad.push('both ' + c);
        for (const [e, l, s] of [
          [out, r.legs[i], 1],
          [came, r.legs[i - 1], -1],
        ]) {
          if (!e) continue;
          n++;
          if (!l) bad.push('no way there ' + c);
          else if (mine.includes(e)) bad.push('our own line ' + c);
          else if (e.a !== c && e.b !== c) bad.push('not of this city ' + c);
          else if (e.kind !== 'land') bad.push('over the sea ' + c);
          else if (s * wrap(JUNCTION.bearing(e, c) - JUNCTION.bearing(l.e, c)) >= 0) bad.push('on the right ' + c);
        }
      });
    }
    return { bad, n, cities };
  });
  expect(r.bad.slice(0, 10)).toEqual([]);
  expect(r.n).toBeGreaterThan(r.cities * 0.2);
});

// on from a to b, to `m` metres before (or past) the junction of the city c
const to = ([b, c, way, m]) => {
  const id = s => WORLD.byName(...s.split(',')).id;
  if (!JOURNEY.route || JOURNEY.route.to !== id(b)) JOURNEY.go(id(b));
  const end = way === 'in' ? JOURNEY.route.length - 9 : 0;
  for (let i = 0; i < 9000 && JOURNEY.st.km < end; i++)
    skip(Math.max(1, Math.min(600, ((end + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
  const P = () => LINE.places.find(q => q.city === id(c)),
    Q = () => P() && P().forks && P().forks[way];
  for (let i = 0; i < 6000 && !(Q() && TRAIN.st.x - P().x - Q().x >= m); i++) __t.sim(0.25);
  return !!Q();
};

for (const [name, a, b, c, way] of [
  ['one that leaves', 'Dijon,FR', 'Lyon,FR', 'Dijon,FR', 'out'],
  ['one that joins', 'Lyon,FR', 'Grenoble,FR', 'Grenoble,FR', 'in'],
])
  test(`${name}: built, named, the camera over it, the town clear of it`, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.boot({ query: 'hour=13&ts=1&from=' + a });
    expect(await wp.eval(to, [b, c, way, way === 'out' ? 30 : -150])).toBe(true);
    const r = await wp.eval(
      ([c, way]) => {
        const id = WORLD.byName(...c.split(',')).id,
          p = LINE.places.find(q => q.city === id),
          q = p.forks[way],
          foul = [];
        // (what the plan of the town has in the branch's bed)
        for (let i = Math.floor(q.x0 / 100); i <= Math.floor(q.x1 / 100); i++) {
          const s = CITY.plan(p.o, i);
          // (the town ends here: it gave way to a river, a hill)
          if (!s) continue;
          for (const d of s.dress)
            if (!d.name.startsWith('town-far') && !d.name.startsWith('works-') && JUNCTION.near(p.o.cuts, d.x, d.z, 2))
              foul.push(d.name + ' ' + Math.round(d.x) + ' ' + Math.round(d.z));
          for (const t of s.items)
            for (let x = i * 100 + t.x0; x <= i * 100 + t.x1; x += 5)
              if (JUNCTION.near(p.o.cuts, x, t.front, 2)) {
                foul.push(t.kind + ' ' + x);
                break;
              }
        }
        return {
          foul,
          units: q.units && q.units.map(u => u.name),
          signal: q.units && q.units[1].st.aspect,
          inTown: Math.abs(q.x0) <= p.half && Math.abs(q.x1) <= p.half,
          rows: p.lay.rows.some(w => w.x0 < q.x1 && w.x1 > q.x0),
          text: JUNCTION.text(),
          name: WORLD.cities[q.city].name,
          shown: JUNCTION.shown(),
          gl: __t.glError ? __t.glError() : 0,
        };
      },
      [c, way]
    );
    expect(r.foul).toEqual([]);
    expect(r.units).toHaveLength(3);
    expect(r.units[0]).toBe('junction-throat');
    expect(r.inTown).toBe(true);
    expect(r.rows).toBe(false);
    expect(r.text).toContain(r.name);
    expect(r.shown).toBe(true);
    expect(r.gl).toBeFalsy();
  });

test('left behind it is gone, and the camera comes down', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Dijon,FR' });
  await wp.eval(to, ['Lyon,FR', 'Dijon,FR', 'out', 0]);
  const r = await wp.eval(() => {
    const p = LINE.places.find(q => q.forks && q.forks.out),
      q = p.forks.out,
      was = q.units.map(u => u.mesh);
    for (let i = 0; i < 4000 && q.units; i++) __t.sim(0.5);
    return {
      gone: !q.units,
      held: was.filter(m => m.parent).length,
      shown: JUNCTION.shown(),
      text: JUNCTION.text(),
    };
  });
  expect(r).toEqual({ gone: true, held: 0, shown: false, text: '' });
});
