// Borders (stage 6): a flag for every country, which borders the train is looked at at, and the post on the line — the
// train stops before the barrier, is walked along, the barrier lifts, it goes on, and nothing is left behind
const { test, expect } = require('./support/harness');

test('every country of the map has its flag, and its three colours', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const iso = new Set(WORLD.cities.map(c => (WORLD.countries[c.country] || {}).iso));
    for (const e of WORLD.edges) for (const [, a, b] of e.bx) for (const c of [a, b]) iso.add(WORLD.countries[c].iso);
    iso.delete(undefined);
    const cv = Object.assign(document.createElement('canvas'), { width: 30, height: 20 }),
      g = cv.getContext('2d', { willReadFrequently: true }),
      seen = new Map(),
      twins = [],
      holes = [];
    for (const c of Object.keys(FLAGS.SPEC)) {
      g.clearRect(0, 0, 30, 20);
      FLAGS.paint(g, c, 0, 0, 30, 20);
      const d = g.getImageData(0, 0, 30, 20).data,
        k = d.join();
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) (holes.push(c), (i = d.length));
      if (seen.has(k)) twins.push(seen.get(k) + '=' + c);
      seen.set(k, c);
    }
    return {
      n: iso.size,
      without: [...iso].filter(c => !FLAGS.SPEC[c]),
      trio: Object.keys(FLAGS.SPEC).filter(c => {
        const t = FLAGS.trio(c);
        return t.length !== 3 || t.some(q => !(q >= 0));
      }),
      twins,
      holes,
    };
  });
  expect(r.n).toBeGreaterThan(160);
  expect(r.without).toEqual([]);
  expect(r.trio).toEqual([]);
  expect(r.holes).toEqual([]);
  // (Monaco's and Indonesia's are the same at 3 : 2)
  expect(r.twins).toEqual(['ID=MC']);
});

test('which borders the train is stopped at', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const id = c => WORLD.countries.findIndex(q => q.iso === c),
      kind = (a, b) => [WORLD.borderKind(id(a), id(b)), WORLD.borderKind(id(b), id(a))],
      route = WORLD.route(WORLD.byName('Paris', 'FR').id, WORLD.byName('Minsk', 'BY').id),
      sea = WORLD.route(WORLD.byName('Fuzhou', 'CN').id, WORLD.byName('Hsinchu', 'TW').id),
      under = WORLD.route(WORLD.byName('London', 'GB').id, WORLD.byName('Paris', 'FR').id);
    return {
      kinds: [kind('FR', 'DE'), kind('BY', 'PL'), kind('KP', 'CN'), kind('KZ', 'CN'), kind('IN', 'NP')],
      route: route.events
        .filter(e => e.kind === 'border')
        .map(e => WORLD.countries[e.to].iso + (e.check ? '!' : '') + (e.land ? '' : '~')),
      sea: sea.events.filter(e => e.kind === 'border').map(e => [e.check, e.land]),
      under: under.events.filter(e => e.kind === 'border').map(e => [e.check, e.land, e.km > under.seas[0].km1]),
    };
  });
  expect(r.kinds).toEqual([
    ['open', 'open'],
    ['gate', 'gate'],
    ['gate', 'gate'],
    ['post', 'post'],
    ['open', 'open'],
  ]);
  expect(r.route[r.route.length - 1]).toBe('BY!');
  expect(r.route.slice(0, -1).some(c => c.endsWith('!'))).toBe(false);
  // (in the middle of a sea there is nothing to stop at)
  expect(r.sea).toEqual([[false, false]]);
  // (… nor in a tunnel: it is looked at where it comes out)
  expect(r.under).toEqual([[true, true, true]]);
});

test('at a border post: a stand before the barrier, the guards along the train, up it goes, and on', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=20&from=Warsaw,PL&train=european:night:9' });
  const o = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Minsk', 'BY').id);
    const ev = JOURNEY.route.events.find(e => e.kind === 'border'),
      out = { eta: JOURNEY.eta() * 3600, run: 0 };
    for (const l of JOURNEY.route.legs) out.run += (l.e.km / (70 * 20)) * 3600;
    JOURNEY.advance(Math.max(0, ((ev.km - 5 - JOURNEY.st.km) / JOURNEY.speed()) * 3600));
    const post = () => LINE.places.find(p => p.border);
    for (let i = 0; i < 600 && !(JOURNEY.st.phase === 'dwell' && TRAIN.st.v < 0.01); i++) __t.sim(0.5);
    const p = post();
    __t.sim(6);
    out.hud = document.getElementById('phase').textContent;
    HUD.update(true);
    out.hud = document.getElementById('phase').textContent;
    out.nose = TRAIN.st.x - p.x;
    out.lift = p.lift;
    out.lamps = p.units[0].mesh.userData.kitL.toArray();
    out.sets = BORDER.used();
    out.doors = TRAIN.st.doors;
    out.mode = CAM.mode;
    // the fence: from the post over the hills, its foot on the land, no tree on it; seen in the frame far off
    const P = p.fence.flatMap(m => [...m.geometry.attributes.position.array]),
      v = new THREE.Vector3();
    out.fence = {
      far: 0,
      near: 0,
      tris: p.fence.reduce((a, m) => a + m.geometry.index.count / 3, 0),
      off: 0,
      trees: 0,
    };
    for (let i = 0; i < P.length; i += 3) {
      out.fence.far = Math.min(out.fence.far, P[i + 2]);
      out.fence.near = Math.max(out.fence.near, P[i + 2]);
      if (P[i + 2] < -1500 && P[i + 2] > -1530) {
        v.set(P[i] + p.x - ORIGIN.x, P[i + 1], P[i + 2]).project(CAM.view);
        out.fence.off = Math.max(out.fence.off, Math.abs(v.x));
      }
    }
    const M = new THREE.Matrix4();
    for (const s of LAND.slots)
      for (const t of s.trees || []) {
        if (!t.visible || s.seg === null) continue;
        for (let i = 0; i < t.count; i++) {
          t.getMatrixAt(i, M);
          v.setFromMatrixPosition(M);
          if (M.elements[0] && !BORDER.clear(v.x + s.group.position.x + ORIGIN.x, v.z, 1)) out.fence.trees++;
        }
      }
    const x0 = p.guards.map(g => g.at.x);
    __t.sim(20);
    out.walked = p.guards.map((g, i) => Math.abs(g.at.x - x0[i]));
    // a guard's legs carry it as far as it goes: a step (from one swing's end to the other) is what it covers in it
    out.steps = p.guards.map(g => {
      const leg = () => g.mesh.userData.bones[1].rx;
      let turns = 0,
        most = 0,
        was = leg(),
        m0 = null,
        m1 = 0;
      for (let i = 0; i < 400; i++) {
        __t.sim(0.05);
        const a = leg();
        if (g.at.walk < 0.99) ((turns = 0), (m0 = null), (most = 0));
        else {
          most = Math.max(most, Math.abs(a));
          if (a > 0 !== was > 0) {
            if (m0 == null) m0 = g.at.gone;
            else turns++;
            m1 = g.at.gone;
          }
          if (turns === 6) break;
        }
        was = a;
      }
      return { step: (m1 - m0) / turns, swing: 2 * 0.9 * Math.sin(most), most };
    });
    // another destination while it is held here: first on to the next city
    const next = JOURNEY.origin();
    out.origin = WORLD.cities[next].cc;
    out.held = JOURNEY.st.phase;
    while (JOURNEY.st.wait > 0.5) __t.sim(0.25);
    out.up = [p.lift, p.units[0].mesh.userData.kitL.x];
    // through: the barrier stays up over the train, and comes down behind it
    let low = 1;
    for (let i = 0; i < 900 && TRAIN.st.x - TRAIN.length() < p.x + BORDER.BOOM; i++) {
      __t.sim(0.25);
      low = Math.min(low, p.lift);
    }
    out.low = low;
    __t.sim(12);
    out.down = [p.lift, TRAFFIC.st.on];
    // (there is a hall for the bogies a little further on: past that too)
    for (let i = 0; i < 500 && LINE.places.includes(p); i++) __t.sim(2);
    out.left = [LINE.places.includes(p), BORDER.used(), p.units, p.fence, BORDER.clear(p.x, -100, 1)];
    return out;
  });
  expect(o.eta).toBeGreaterThan(o.run + 59);
  expect(o.hud).toBe('At the border: Poland → Belarus');
  expect(Math.abs(o.nose - 32)).toBeLessThan(0.5);
  expect(o.lift).toBe(0);
  expect(o.lamps[2]).toBe(1);
  expect(o.sets).toBe(1);
  expect(o.doors).toBe(0);
  expect(['high', 'view']).toContain(o.mode);
  for (const d of o.walked) expect(d).toBeGreaterThan(5);
  for (const s of o.steps) {
    expect(Math.abs(s.step - s.swing)).toBeLessThan(0.06);
    expect(s.most).toBeLessThan(0.45);
  }
  expect(o.origin).toBe('BY');
  expect(o.held).toBe('dwell');
  expect(o.up).toEqual([1, 1]);
  expect(o.low).toBe(1);
  if (!o.down[1]) expect(o.down[0]).toBe(0);
  expect(o.left).toEqual([false, 0, null, null, true]);
  expect(o.fence.far).toBeLessThan(-3000);
  expect(o.fence.near).toBeGreaterThan(130);
  expect(o.fence.off).toBeLessThan(1);
  expect(o.fence.trees).toBe(0);
  expect(o.fence.tris).toBeLessThan(30000);
});

test('a great journey at 240×: the places stand in the order of the route, every post is stopped at', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=240&from=Vienna,AT' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Istanbul', 'TR').id);
    const route = JOURNEY.route,
      checks = route.events.filter(e => e.check).map(e => BORDER.idOf(e)),
      met = new Set(),
      bad = [];
    let used = 0;
    for (let i = 0; i < 12000 && JOURNEY.st.phase !== 'arrived'; i++) {
      __t.sim(0.25);
      used = Math.max(used, BORDER.used());
      const q = LINE.border();
      if (q && JOURNEY.st.phase === 'dwell' && TRAIN.st.v < 0.01 && Math.abs(TRAIN.st.x - LINE.stopX()) < 1)
        met.add(q.id);
      const l = LINE.places.filter(p => p.of === route).sort((a, b) => a.km - b.km);
      for (let k = 1; k < l.length; k++) {
        if (l[k].x <= l[k - 1].x) bad.push(['order', l[k - 1].id, l[k].id]);
        if ((l[k].border || l[k - 1].border) && l[k].x - l[k].half < l[k - 1].x + l[k - 1].half - 1)
          bad.push(['over', l[k - 1].id, l[k].id, Math.round(l[k].x - l[k - 1].x)]);
      }
    }
    return { checks, met: [...met], bad: [...new Set(bad.map(b => b.join(' ')))], end: JOURNEY.st.phase, used };
  });
  expect(r.end).toBe('arrived');
  expect(r.checks.length).toBeGreaterThan(0);
  expect(r.met.sort()).toEqual(r.checks.sort());
  expect(r.bad).toEqual([]);
  expect(r.used).toBeLessThanOrEqual(4);
});

for (const [name, query, to, kind] of [
  ['a border post', 'ts=20&from=Warsaw,PL&train=european:night:9', ['Minsk', 'BY'], 'border'],
  ['a border post, a goods train', 'ts=20&from=Warsaw,PL&train=european:box:14', ['Minsk', 'BY'], 'border'],
  ['the hall where the gauge changes', 'ts=20&from=Warsaw,PL&train=european:night:9', ['Minsk', 'BY'], 'gauge'],
  ['a terminal', 'ts=20&from=Lyon,FR&train=european:box:14', ['Paris', 'FR'], 'city'],
])
  test(`coming to ${name} the train stays in the frame: the camera never flies ahead of it`, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.boot({ query });
    const r = await wp.eval(
      ([to, kind]) => {
        JOURNEY.go(WORLD.byName(...to).id);
        const ev = JOURNEY.route.events.find(e => e.kind === kind && e.km > 50),
          v = new THREE.Vector3(),
          out = { left: 1, right: -1, far: 0, n: 0 };
        JOURNEY.advance(Math.max(0, ((ev.km - 60 - JOURNEY.st.km) / JOURNEY.speed()) * 3600));
        __t.sim(1);
        CAM.update(0, true); // (as `skip` does: at once after the leap)
        for (let i = 0; i < 9000; i++) {
          __t.sim(0.1);
          const sx = LINE.stopX(),
            b = LINE.border();
          if (kind !== (b ? (b.gauge ? 'gauge' : 'border') : 'city')) continue;
          // (the stop it sets out from is not the one it comes to)
          if (sx == null || sx < TRAIN.st.x - 5 || (out.far < 100 && sx - TRAIN.st.x < 100)) continue;
          out.far = Math.max(out.far, sx - TRAIN.st.x);
          CAM.view.updateMatrixWorld();
          const x = v.set(TRAIN.head(), 2, LAND.TRACKS.ours).project(CAM.view).x;
          out.left = Math.min(out.left, x);
          out.right = Math.max(out.right, x);
          out.n++;
          if (sx - TRAIN.st.x < 1 && TRAIN.st.v < 0.01) break;
        }
        return out;
      },
      [to, kind]
    );
    expect(r.far).toBeGreaterThan(450);
    expect(r.left).toBeGreaterThan(-0.75);
    // (at its terminal a goods train stands with the crane in the middle, its head may be out of the picture)
    if (kind !== 'city') expect(r.right).toBeLessThan(1);
  });

test('setting out from its terminal: the frame goes along the train to the locomotive, it does not fly there', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=1&hemi=W&from=Baltimore,US&train=american:mixed:24' });
  const r = await wp.eval(() => {
    CFG.autoNext = true;
    JOURNEY.go(WORLD.byName('Philadelphia', 'US').id);
    const d = JOURNEY.route.length - 3,
      at = () => CAM.target.x + ORIGIN.x,
      out = { most: 0, stood: 0, off: 0, end: 0 };
    while (JOURNEY.st.km < d) skip(Math.max(1, Math.min(600, ((d - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
    let x = at(),
      left = 0;
    for (let i = 0; i < 9000 && left < 600; i++) {
      __t.sim(0.05);
      out.most = Math.max(out.most, Math.abs(at() - x) / 0.05);
      x = at();
      if (LINE.standing() && JOURNEY.st.phase !== 'run') {
        out.stood++;
        out.off = TRAIN.st.x - x;
      } else if (out.stood) left++;
    }
    CAM.view.updateMatrixWorld();
    out.end = new THREE.Vector3(TRAIN.head(), 2, LAND.TRACKS.ours).project(CAM.view).x;
    return out;
  });
  expect(r.stood).toBeGreaterThan(100);
  // (at the terminal the nose is far out of the frame)
  expect(r.off).toBeGreaterThan(200);
  expect(r.most).toBeLessThan(75);
  expect(Math.abs(r.end + 1 / 3)).toBeLessThan(0.1);
});

test('at its terminal a click on the locomotive leads to it, not to the cranes; it stays so till the train is away', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=1&hemi=W&from=Baltimore,US&train=american:mixed:24' });
  const r = await wp.eval(() => {
    CFG.autoNext = true;
    JOURNEY.go(WORLD.byName('Philadelphia', 'US').id);
    const d = JOURNEY.route.length - 3,
      nose = () => {
        CAM.view.updateMatrixWorld();
        return new THREE.Vector3(TRAIN.head(), 2, LAND.TRACKS.ours).project(CAM.view).x;
      },
      out = {};
    while (JOURNEY.st.km < d) skip(Math.max(1, Math.min(600, ((d - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
    for (let i = 0; i < 9000 && !(LINE.standing() && JOURNEY.st.phase !== 'run'); i++) __t.sim(0.05);
    __t.sim(20);
    out.usual = nose();
    // (what a click on it does)
    CAM.focus(0);
    __t.sim(8);
    out.clicked = nose();
    __t.sim(4);
    out.stays = nose();
    for (let i = 0; i < 9000 && CAM.focused != null; i++) __t.sim(0.25);
    out.away = CAM.focused;
    return out;
  });
  expect(r.usual).toBeGreaterThan(1);
  expect(Math.abs(r.clicked + 1 / 3)).toBeLessThan(0.05);
  expect(Math.abs(r.stays + 1 / 3)).toBeLessThan(0.05);
  expect(r.away).toBe(null);
});

test('a gap made up that ends just before a border, at full speed: the train still stops at the barrier', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=20&from=Burgas,BG&train=european:mixed:20' });
  const r = await wp.eval(() => {
    STORE.get = () => null;
    const out = [];
    for (const left of [3, 12, 25]) {
      JOURNEY.load(WORLD.byName('Burgas', 'BG').id);
      CLIME.reset();
      anew(true);
      JOURNEY.go(WORLD.byName('Istanbul', 'TR').id);
      const ev = JOURNEY.route.events.find(e => e.kind === 'border' && e.check),
        o = { v: 0, over: -Infinity, cam: 0, stood: false };
      for (let i = 0; i < 400 && TRAIN.st.v < 30 && JOURNEY.st.km < ev.km - 27; i++) __t.sim(0.5);
      o.v = TRAIN.st.v;
      skip(((ev.km - left - JOURNEY.st.km) / JOURNEY.speed()) * 3600);
      for (let i = 0; i < 1600 && !o.stood; i++) {
        __t.sim(0.25);
        o.stood = LINE.standing() && JOURNEY.st.phase === 'dwell' && !!LINE.border();
        if (LINE.stopX() == null) continue;
        o.over = Math.max(o.over, TRAIN.st.x - LINE.stopX());
        o.cam = Math.max(o.cam, Math.abs(CAM.target.x + ORIGIN.x - TRAIN.st.x));
      }
      out.push(o);
    }
    return out;
  });
  for (const o of r) {
    expect(o.v).toBeGreaterThan(25);
    expect(o.stood).toBe(true);
    expect(o.over).toBeLessThan(1);
    expect(o.cam).toBeLessThan(60);
  }
});
