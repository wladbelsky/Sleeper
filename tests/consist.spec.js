// The consist (stage 3): every theme has its seven trains at every length, a train is changed without a leak, the
// couplings' play stays within its bounds
const { test, expect } = require('./support/harness');

test('a consist: every theme and preset at every length, something that pulls at its head; a train changed leaves nothing behind', async ({
  wp,
}) => {
  await wp.boot({ query: 'train=soviet:express:9' });
  const r = await wp.eval(() => {
    const out = { bad: [], counts: {}, kinds: {} },
      D = STOCK.DEFS;
    for (const theme of Object.keys(CONSIST.THEMES))
      for (const preset of CONSIST.PRESETS)
        for (const cars of [2, 5, 9, 16, 30]) {
          const l = CONSIST.list({ theme, preset, cars }, 3),
            first = D[l[0].name],
            pulled = l.filter(v => D[v.name].kind !== 'loco').length;
          if (!l.every(v => D[v.name])) out.bad.push(['name', theme, preset, cars]);
          if (first.kind !== 'loco' && !first.cab) out.bad.push(['head', theme, preset, cars, l[0].name]);
          // (a set that drives itself counts its own cars)
          if (Math.abs(pulled - cars) > 1 && Math.abs(l.length - cars) > 2)
            out.bad.push(['count', theme, preset, cars, pulled]);
          if (l.some(v => v.cargo && !(D[v.name].cargo || []).includes(v.cargo)))
            out.bad.push(['cargo', theme, preset]);
          if (JSON.stringify(l) !== JSON.stringify(CONSIST.list({ theme, preset, cars }, 3)))
            out.bad.push(['seed', theme]);
          if (cars === 9) out.kinds[theme + ':' + preset] = CONSIST.kindOf(l);
        }
    out.custom = [
      CONSIST.custom([{ name: 'sov-sleeper' }, { name: 'sov-electric' }]).ok,
      CONSIST.custom([{ name: 'sov-electric' }, { name: 'nothing' }, { name: 'sov-tank' }]),
      CONSIST.custom([]).ok,
    ];
    // the train in the scene, changed again and again
    const meshes = () => {
        let n = 0;
        scene.traverse(o => (n += o.isMesh ? 1 : 0));
        return n;
      },
      first = TRAIN.vehicles().length;
    __t.sim(1);
    const geo0 = renderer.info.memory.geometries,
      m0 = meshes(),
      x0 = TRAIN.st.x;
    for (let k = 0; k < 6; k++) {
      TRAIN.set({ theme: ['european', 'asian', 'soviet'][k % 3], preset: ['bulk', 'fast', 'express'][k % 3], cars: 9 });
      __t.sim(0.5);
    }
    out.swap = {
      first,
      back: TRAIN.vehicles().length,
      meshes: [m0, meshes()],
      x: TRAIN.st.x >= x0,
      kind: TRAIN.kind(),
    };
    // (templates built for the other themes stay; a second round makes nothing new)
    const geo1 = renderer.info.memory.geometries;
    for (let k = 0; k < 6; k++) {
      TRAIN.set({ theme: ['european', 'asian', 'soviet'][k % 3], preset: ['bulk', 'fast', 'express'][k % 3], cars: 9 });
      __t.sim(0.5);
    }
    out.geo = [geo0, geo1, renderer.info.memory.geometries];
    TRAIN.set({ theme: 'soviet', preset: 'mixed', cars: 20 });
    __t.sim(60);
    out.stretch = TRAIN.st.stretch;
    out.gaps = TRAIN.vehicles().map((v, i, a) => (i ? a[i - 1].mesh.position.x - v.mesh.position.x : 0));
    return out;
  });
  expect(r.bad.slice(0, 6)).toEqual([]);
  expect(r.kinds['soviet:express']).toBe('pass');
  expect(r.kinds['american:bulk']).toBe('freight');
  expect(r.kinds['asian:fast']).toBe('pass');
  expect(r.custom[0]).toBe(false);
  expect(r.custom[1].ok).toBe(true);
  expect(r.custom[1].list.length).toBe(2);
  expect(r.custom[2]).toBe(false);
  expect(r.swap.back).toBe(r.swap.first);
  expect(r.swap.meshes[1]).toBe(r.swap.meshes[0]);
  expect(r.swap.x).toBe(true);
  expect(r.swap.kind).toBe('pass');
  expect(r.geo[2]).toBe(r.geo[1]);
  // twenty wagons and what pulls them: every coupling gives at most its play
  expect(r.stretch).toBeGreaterThanOrEqual(0);
  expect(r.stretch).toBeLessThan(0.111 * (r.gaps.length - 1) + 0.001);
  for (const g of r.gaps.slice(1)) expect(g).toBeGreaterThan(5);
});
