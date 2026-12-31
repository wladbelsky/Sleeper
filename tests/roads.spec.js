// The roads (stage 11, part 1): none ends in nothing — each piece of a road or a street ends at another, at a turning
// place, or out of sight —, and what drives on them
const { test, expect } = require('./support/harness');

/* the pieces of road that are laid now, and the ends of them that lead nowhere (in the page) */
const ends = () => {
  const LEN = { 'road-country': 50, 'road-bend': 10.5, 'town-street': 50, 'town-cross': 5, 'town-far': 50 },
    WIDE = { 'road-country': 3.4, 'road-bend': 3.4, 'town-street': 5.5, 'town-cross': 5.5, 'town-far': 2.6 },
    names = new Map();
  for (const k in INFRA.DEFS)
    for (const v of INFRA.DEFS[k].variants || [''])
      if (
        /^(road-|town-(street|cross|turn)|front-yard|cross-)/.test(k) ||
        (k === 'town-far' && ['lane', 'track'].includes(v))
      )
        names.set(INFRA.template(k, v), k);
  window.__ends = () => {
    const P = [],
      M = new THREE.Matrix4(),
      G = new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      const k = o.isMesh && names.get(o.userData.tpl);
      if (!k) return;
      const t = o.userData.tpl,
        own = LEN[k];
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        if (o.isInstancedMesh) G.multiplyMatrices(o.matrixWorld, (o.getMatrixAt(i, M), M));
        else G.copy(o.matrixWorld);
        const e = G.elements,
          sx = Math.hypot(e[0], e[2]),
          sz = Math.hypot(e[8], e[10]),
          ox = own ? 0 : (t.max[0] + t.min[0]) / 2,
          oz = own ? 0 : (t.max[2] + t.min[2]) / 2;
        P.push({
          k,
          x: e[12] + e[0] * ox + e[8] * oz + ORIGIN.x,
          z: e[14] + e[2] * ox + e[10] * oz,
          ux: e[0] / sx,
          uz: e[2] / sx,
          l: (own || (t.max[0] - t.min[0]) / 2) * sx,
          w: (WIDE[k] || (t.max[2] - t.min[2]) / 2) * sz,
        });
      }
    });
    const cx = CAM.view.position.x + ORIGIN.x,
      // (what is built: whole stretches of 400 m)
      lo = Math.floor((cx - 450) / 400) * 400 + 60,
      hi = Math.floor((cx + 750) / 400) * 400 + 340,
      dead = [];
    for (const q of P)
      for (const d of LEN[q.k] ? [-1, 1] : []) {
        const x = q.x + d * q.ux * (q.l + 1.5),
          z = q.z + d * q.uz * (q.l + 1.5);
        if (x < lo || x > hi || z > 120 || z < -345) continue;
        const leads = P.some(o => {
          if (o === q) return false;
          if (o.k === 'town-turn') return Math.hypot(o.x - x, o.z - z) < 9;
          // (another goes on there; one across it lies over its end, or comes in at its side close to it)
          const across = Math.abs(o.ux * q.ux + o.uz * q.uz) < 0.7,
            over = l => {
              const a = q.x + d * q.ux * (q.l + l) - o.x,
                b = q.z + d * q.uz * (q.l + l) - o.z;
              return Math.abs(a * o.ux + b * o.uz) < o.l + 0.9 && Math.abs(b * o.ux - a * o.uz) < o.w + 0.9;
            };
          if (over(1.5) || (across && [-1, -4, -7].some(over))) return true;
          if (!across) return false;
          return [-1, 1].some(e => {
            const m = o.x + e * o.ux * (o.l + 1.5) - q.x,
              n = o.z + e * o.uz * (o.l + 1.5) - q.z,
              u = (m * q.ux + n * q.uz) * d;
            return Math.abs(n * q.ux - m * q.uz) < q.w + 0.5 && u > q.l - 12 && u < q.l + 2;
          });
        });
        if (!leads) dead.push([q.k, Math.round(x), Math.round(z)].join(' '));
      }
    return { n: P.length, dead };
  };
};

for (const [from, to, hemi] of [
  ['Tver,RU', 'Moscow,RU', 'E'],
  ['Kano,NG', 'Abuja,NG', 'E'],
  ['Denver,US', 'Chicago,US', 'W'],
  ['Birmingham,GB', 'Manchester,GB', 'E'],
])
  test('no road and no street ends in nothing: ' + from, async ({ wp }) => {
    await wp.boot({ query: `hour=12&weather=clear&ts=20&hemi=${hemi}&from=${from}` });
    await wp.eval(ends);
    const r = await wp.eval(to => {
      JOURNEY.go(WORLD.byName(...to.split(',')).id);
      const dead = new Set();
      let n = 0;
      for (let i = 0; i < 22; i++) {
        __t.sim(10);
        const e = __ends();
        n = Math.max(n, e.n);
        for (const d of e.dead) dead.add(d);
      }
      return { n, dead: [...dead] };
    }, to);
    expect(r.n).toBeGreaterThan(150);
    expect(r.dead).toEqual([]);
  });

test('a police car and an ambulance: the blue light burns in turns when it is called, else it is dark', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const u = INFRA.make('car-police', {}),
      lamps = t => (u.tick(0, { call: true, t }), u.mesh.userData.kitL.toArray().slice(0, 2)),
      seen = Array.from({ length: 40 }, (_, i) => lamps(i / 40));
    u.tick(0, {});
    return {
      left: seen.some(l => l[0] && !l[1]),
      right: seen.some(l => l[1] && !l[0]),
      both: seen.some(l => l[0] && l[1]),
      off: u.mesh.userData.kitL.toArray().slice(0, 2),
      fleets: Object.values(ROADS.FLEET).every(f => Object.keys(f).every(k => INFRA.DEFS['car-' + k])),
      // (as stiff as one piece: never sent round a street's corner)
      long: Object.values(ROADS.FLEET).some(f => 'semi' in f),
    };
  });
  expect(r).toEqual({ left: true, right: true, both: false, off: [0, 0], fleets: true, long: false });
});

test('the cars beside the line are the country’s, not the same for ever; one lorry with a trailer at a time; nothing grows on the road', async ({
  wp,
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'from=Jaipur,IN&ts=1&hour=12' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Agra', 'IN').id);
    TRAFFIC.st.wait = 1e9;
    const kinds = {},
      seen = new Set(),
      M = new THREE.Matrix4();
    let semis = 0,
      grown = 0;
    const plants = new Set();
    for (const n in INFRA.DEFS)
      if (/^tree-(tussock|flower|fern|sage|agave|heather|shrub)$/.test(n))
        for (const v of INFRA.DEFS[n].variants) plants.add(INFRA.template(n, v));
    for (let i = 0; i < 500; i++) {
      __t.sim(1);
      const on = COUNTRY.cars.filter(c => c.on);
      semis = Math.max(semis, on.filter(c => c.u.name === 'car-semi').length);
      for (const c of on) if (!seen.has(c.u)) (seen.add(c.u), (kinds[c.u.name] = (kinds[c.u.name] || 0) + 1));
      if (i % 50 === 49) {
        scene.updateMatrixWorld(true);
        scene.traverse(o => {
          if (!o.isInstancedMesh || !plants.has(o.userData.tpl)) return;
          for (let k = 0; k < o.count; k++) {
            o.getMatrixAt(k, M);
            const e = M.premultiply(o.matrixWorld).elements;
            // (the road's middle is at z 24, 6.8 m wide; where it bends away it is not looked at)
            if (e[14] > 21 && e[14] < 27 && COUNTRY.roadAt(Math.floor((e[12] + ORIGIN.x) / COUNTRY.LEN))) grown++;
          }
        });
      }
    }
    const fleet = new Set(Object.keys(ROADS.FLEET.indian).map(k => 'car-' + k));
    return {
      n: seen.size,
      kinds: Object.keys(kinds),
      semis,
      grown,
      foreign: Object.keys(kinds).filter(k => k !== 'car-semi' && !fleet.has(k)),
    };
  });
  expect(r.n).toBeGreaterThan(20);
  expect(r.kinds).toContain('car-rickshaw');
  expect(r.foreign).toEqual([]);
  expect(r.semis).toBeLessThanOrEqual(1);
  expect(r.grown).toBe(0);
});
