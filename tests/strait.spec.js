// The straits (js/world.js `seas`, js/strait.js): the shores of a route; the ferry — the train rolls aboard, stands,
// is carried, rolls ashore —; the bridge — its spans under the train, the sea on both sides
const { test, expect } = require('./support/harness');

test('the shores of a route: in pairs, the same from either end, a ferry’s are ports', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [],
      kinds = { bridge: 0, ferry: 0, tunnel: 0 };
    for (const e of WORLD.edges) {
      const w = DATA_WATER.sea[e.id];
      if ((e.kind !== 'land') !== !!w) bad.push('sea ' + e.id);
      if (!w) continue;
      if (w.length % 2 || w.some((k, i) => k < 0 || k > e.km || (i && k <= w[i - 1]))) bad.push('spans ' + e.id);
      if (e.kind === 'ferry' && w.length !== 2) bad.push('ferry ' + e.id);
      const there = WORLD.route(e.a, e.b),
        back = WORLD.route(e.b, e.a);
      if (!there || !there.seas.some(s => s.edge === e.id)) continue;
      kinds[e.kind]++;
      for (const r of [there, back]) {
        const ev = r.events.filter(q => q.kind === 'shore');
        if (ev.length !== r.seas.length * 2) bad.push('count ' + e.id);
        ev.forEach((q, i) => {
          const s = r.seas[i >> 1];
          if (q.sea !== s || q.way !== (i % 2 ? 'off' : 'on') || q.km !== (i % 2 ? s.km1 : s.km0))
            bad.push('pair ' + e.id);
          if (q.port !== (s.kind === 'ferry') || JOURNEY.halts.call(null, q) !== q.port) bad.push('port ' + e.id);
        });
        for (const s of r.seas) {
          if (WORLD.seaAt(r, (s.km0 + s.km1) / 2) !== s || WORLD.seaAt(r, s.km0 - 0.1) === s || WORLD.seaAt(r, s.km1))
            bad.push('at ' + e.id);
          if (r.rivers.some(q => q.km > s.km0 && q.km < s.km1)) bad.push('river ' + e.id);
        }
      }
      if (Math.abs(there.length - back.length) < 1e-6 && there.seas.length === back.seas.length)
        there.seas.forEach((s, i) => {
          const q = back.seas[back.seas.length - 1 - i];
          if (Math.abs(s.km0 + q.km1 - there.length) > 0.01) bad.push('mirror ' + e.id);
        });
    }
    return { bad, kinds };
  });
  expect(r.bad).toEqual([]);
  expect(r.kinds.bridge).toBeGreaterThan(12);
  expect(r.kinds.ferry).toBeGreaterThan(10);
  expect(r.kinds.tunnel).toBe(1);
});

test('the ferry: aboard at a walk, the ramps up, carried with its wheels still, ashore, nothing left behind', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=20&from=Hakodate,JP' });
  const o = await wp.eval(() => {
    CFG.autoNext = true;
    JOURNEY.go(WORLD.byName('Aomori', 'JP').id);
    const s = JOURNEY.route.seas[0],
      out = { states: [], jump: 0, drawn: 0, fast: 0, open: 0, wheels: 0, back: 0, tide: 0, held: true },
      body = () => TRAIN.vehicles()[0].mesh.parent,
      hull = () => STRAIT.ship.group.children.length,
      spin = () => TRAIN.vehicles().map(v => v.mesh.userData.kitA.x);
    let x = TRAIN.st.x,
      L = null,
      ship = null;
    for (let i = 0; i < 40000; i++) {
      const w0 = STRAIT.aboard() ? spin() : null,
        carried = STRAIT.aboard();
      __t.sim(0.1);
      const st = TRAIN.st,
        S = STRAIT.ship,
        js = JOURNEY.st;
      L = STRAIT.list[0] || L;
      if (S) ship = S.group;
      out.jump = Math.max(out.jump, Math.abs(st.x - x));
      // (another locomotive, longer or shorter: its nose is somewhere else, the train is not)
      if (!TRAIN.shunting) out.back = Math.max(out.back, x - st.x);
      x = st.x;
      // (where it is drawn is where it is: the ship's motion is a few cm, the origin's a jump of 2 km)
      out.drawn = Math.max(out.drawn, Math.abs(body().position.x + ORIGIN.x - st.x));
      const k = (S ? S.at : '-') + (STRAIT.aboard() ? '+' : '');
      if (out.states.at(-1) !== k) out.states.push(k);
      if (S && S.at === 'sea' && S.v > 0.2) {
        out.open = Math.max(out.open, S.open);
        out.tide = Math.max(out.tide, Math.abs(body().position.y - LAND.RAIL_Y));
      }
      if (carried && STRAIT.aboard()) {
        spin().forEach((q, i) => (out.wheels = Math.max(out.wheels, Math.abs(q - w0[i]))));
        out.fast = Math.max(out.fast, st.v);
      }
      // (it rolls over the slip and the ship only while they are joined)
      if (
        S &&
        S.at !== 'sea' &&
        !STRAIT.aboard() &&
        st.v > 0.3 &&
        st.x > S.x + 2 &&
        st.x - TRAIN.length() < S.x + S.len - 2 &&
        S.open < 0.9
      )
        out.held = false;
      if (S && !out.ship) out.ship = [hull(), S.len > TRAIN.length() + 30];
      if (S && S.at === 'sea' && js.km > s.km0 + 20 && !out.mid) {
        out.mid = [LAND.height(st.x, 60), LAND.height(st.x, -60), LAND.height(st.x, -900)].map(h => h < WATER.LEVEL);
        out.wires = WIRES.at(st.x);
        out.track = LAND.slots
          .filter(q => q.track && q.seg !== null)
          .every(q => q.track.visible === !STRAIT.ferry((q.seg + 0.5) * q.band.len));
        HUD.update(true);
        out.hud = document.getElementById('phase').textContent;
      }
      if (S && S.at === 'b' && !out.slip) out.slip = [S.x + S.len - (L.x1 - 60), st.x - STRAIT.ship.x - STRAIT.berth()];
      if (js.phase === 'arrived' && LINE.standing()) break;
    }
    out.dryAt = LAND.height(L.x1 + 60, LAND.TRACKS.ours);
    out.end = JOURNEY.st.phase;
    // (… and on: the ship and the harbours are let go)
    const kids = scene.children.length;
    for (let i = 0; i < 8000 && STRAIT.list.some(q => q.sea === s); i++) __t.sim(0.5);
    out.gone = [!STRAIT.list.some(q => q.sea === s), !ship.parent, LINE.places.filter(p => p.sea === s).length];
    out.kids = scene.children.length - kids;
    return out;
  });
  // (the ship may be let go before the train is in the town)
  expect(o.states.slice(0, 5)).toEqual(['-', 'a', 'a+', 'sea+', 'b']);
  expect(o.states.slice(5).filter(k => k !== '-')).toEqual([]);
  expect(o.jump).toBeLessThan(35 * 0.1);
  expect(o.back).toBeLessThan(0.02);
  expect(o.drawn).toBeLessThan(0.5);
  expect(o.ship).toEqual([expect.any(Number), true]);
  expect(o.open).toBeLessThan(0.02);
  expect(o.tide).toBeGreaterThan(0.02);
  expect(o.tide).toBeLessThan(1.5);
  expect(o.wheels).toBeLessThan(1e-6);
  expect(o.fast).toBeLessThan(0.01);
  expect(o.held).toBe(true);
  expect(o.mid).toEqual([true, true, true]);
  expect(o.wires).toBe(false);
  expect(o.track).toBe(true);
  expect(o.hud).toContain('aboard the ferry');
  expect(Math.abs(o.slip[0])).toBeLessThan(0.3);
  expect(Math.abs(o.slip[1])).toBeLessThan(0.3);
  expect(o.dryAt).toBeGreaterThan(-1);
  expect(o.end).toBe('arrived');
  expect(o.gone).toEqual([true, true, 0]);
  // (from a town into the open country, where 30 to 55 more things stand, now more, now fewer: watched for 50 minutes)
  expect(o.kids).toBeLessThan(80);
});

test('the quay: paved far to both sides of the line, all of it set out, nothing grows on it, the sea at its wall', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=20&from=Hakodate,JP' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Aomori', 'JP').id);
    let p = null;
    for (let i = 0; i < 9000 && !(p && TRAIN.st.x > p.shore - 60); i++) {
      __t.sim(0.25);
      p = LINE.places.find(q => q.port);
    }
    const dry = [],
      wet = [];
    for (const z of [-120, -80, -40, -20, 20, 40, 80, 120]) {
      // (the quay's wall is 22 m out: before it there is water, behind it the land that carries it)
      if (LAND.height(p.shore + 24, z) > WATER.LEVEL - 0.3) wet.push(z);
      for (const x of [-190, -100, -5]) if (Math.abs(LAND.height(p.shore + x, z)) > 0.3) dry.push([x, z]);
    }
    // (`n` of a kind may be one draw)
    const names = p.units.flatMap(u => Array(u.n).fill(u.name)),
      n = k => names.filter(q => q === k).length,
      box = p.units
        .filter(u => u.name === 'quay-apron')
        .map(u => u.mesh.userData.tpl)
        .map(t => [t.min[2], t.max[2]]);
    return {
      todo: p.todo.length,
      all: names.length,
      apron: n('quay-apron'),
      hall: n('port-terminal'),
      mole: n('port-mole'),
      light: n('port-light'),
      box,
      dry,
      wet,
    };
  });
  expect(r.todo).toBe(0);
  expect(r.all).toBeGreaterThan(60);
  expect(r.apron).toBe(3);
  expect([r.hall, r.light]).toEqual([1, 1]);
  expect(r.mole).toBeGreaterThan(5);
  for (const [a, b] of r.box) expect([a <= -120, b >= 120]).toEqual([true, true]);
  expect(r.dry).toEqual([]);
  expect(r.wet).toEqual([]);
});

test('laid anew in the middle of the sea, the train is aboard, and comes ashore on the other side', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=60&from=Glasgow,GB&train=european:box:30' });
  const o = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Belfast', 'GB').id);
    const s = JOURNEY.route.seas[0],
      out = {};
    for (let i = 0; i < 40000 && JOURNEY.st.km < (s.km0 + s.km1) / 2; i++) skip(60);
    __t.sim(1);
    out.at = [STRAIT.ship && STRAIT.ship.at, STRAIT.aboard(), STRAIT.list.length, STRAIT.ship.v > 0];
    out.wet = LAND.height(TRAIN.st.x, 60) < WATER.LEVEL;
    out.fits = STRAIT.ship.len > TRAIN.length() + 30;
    for (let i = 0; i < 20000 && JOURNEY.st.phase !== 'arrived'; i++) __t.sim(0.25);
    out.end = [JOURNEY.st.phase === 'run', !STRAIT.aboard(), STRAIT.list[0].x1 < Infinity];
    return out;
  });
  expect(o.at).toEqual(['sea', true, 1, true]);
  expect(o.wet).toBe(true);
  expect(o.fits).toBe(true);
  expect(o.end.slice(1)).toEqual([true, true]);
});

test('the bridge: a deck under the whole of the train, water on both sides, wires over it, spans used again', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=5&from=Copenhagen,DK' });
  const o = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Malmö', 'SE').id);
    const s = JOURNEY.route.seas[0],
      out = { bare: [], dry: 0, wires: 0, most: 0, made: new Set(), stopped: false, stayed: 0, slow: 99 };
    for (let i = 0; i < 40000 && JOURNEY.st.km < s.km0 - 1.5; i++)
      skip(Math.max(1, Math.min(600, ((s.km0 - 1.4 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
    let L = null;
    for (let i = 0; i < 6000; i++) {
      __t.sim(0.25);
      L = STRAIT.list[0] || L;
      if (!L) continue;
      const a = L.x0 + 6,
        b = L.x1 - 6,
        // (the spans standing, from their middles and lengths)
        on = x => [...L.spans.values()].some(u => Math.abs(u.x - x) <= u.len / 2 + 0.01);
      for (const x of [TRAIN.st.x + 30, TRAIN.st.x, TRAIN.st.x - TRAIN.length()])
        if (x > a && x < b) {
          if (!on(x)) out.bare.push(Math.round(x - a));
          if (!WIRES.at(x)) out.wires++;
          if (x > a + 60 && x < b - 60) for (const z of [70, -70]) if (LAND.height(x, z) > WATER.LEVEL) out.dry++;
        }
      for (const u of L.spans.values()) {
        out.made.add(u.mesh.id);
        if (u.variant === 'stayed') out.stayed++;
      }
      out.most = Math.max(out.most, L.spans.size);
      if (TRAIN.st.x > L.x0 && TRAIN.st.x < L.x1) out.slow = Math.min(out.slow, TRAIN.st.v);
      if (TRAIN.st.x - TRAIN.length() > L.x1 + 100) break;
    }
    out.n = (L.x1 - L.x0 - 12) / 60;
    out.over = TRAIN.st.x > L.x1;
    out.made = out.made.size;
    return out;
  });
  expect(o.bare).toEqual([]);
  expect(o.dry).toBe(0);
  expect(o.wires).toBe(0);
  expect(Number.isInteger(o.n)).toBe(true);
  expect(o.stayed).toBeGreaterThan(0);
  expect(o.made).toBeLessThan(40);
  expect(o.slow).toBeGreaterThan(15);
  expect(o.over).toBe(true);
});

test('the tunnel under the Channel: lined under the whole of the train, wires on its roof, dark, dry; the post beyond it', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=5&hour=12&weather=rain&from=Lille,FR' });
  const o = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('London', 'GB').id);
    const r = JOURNEY.route,
      s = r.seas[0],
      post = r.events.find(e => e.kind === 'border'),
      out = {
        kinds: r.seas.map(q => q.kind),
        bare: [],
        land: 0,
        masts: 0,
        wires: 0,
        dark: 9,
        made: new Set(),
        modes: new Set(),
        texts: new Set(),
        ships: 0,
        stood: 0,
      };
    out.post = [post.check, post.km > s.km1 && post.km < r.events.find(e => e.kind === 'city' && e.km > s.km1).km];
    for (let i = 0; i < 40000 && JOURNEY.st.km < s.km0 - 1.5; i++)
      skip(Math.max(1, Math.min(600, ((s.km0 - 1.4 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
    __t.sim(1);
    __t.render();
    const p0 = renderer.info.memory.programs;
    let L = null;
    for (let i = 0; i < 9000; i++) {
      __t.sim(0.25);
      L = STRAIT.list[0] || L;
      if (!L) continue;
      const a = L.x0 + 6,
        b = L.x1 - 6,
        nose = TRAIN.st.x,
        on = x => [...L.spans.values()].some(u => Math.abs(u.x - x) <= 25.01);
      for (const x of [nose + 30, nose, nose - TRAIN.length()])
        if (x > a && x < b) {
          if (!on(x)) out.bare.push(Math.round(x - a));
          if (!WIRES.at(x)) out.wires++;
          // (taken away before it, none of it in the tunnel)
          if (x > a + 10 && x < b - 10 && (LAND.height(x, 12) > -20 || LAND.height(x, 0) > 0.01)) out.land++;
        }
      for (const w of WIRES.list()) if (w.x > a + 60 && w.x < b - 60 && !w.k.endsWith('|w')) out.masts++;
      for (const u of L.spans.values()) out.made.add(u.mesh.id);
      out.ships = Math.max(out.ships, L.ships ? L.ships.size : 0);
      if (nose > a + 400 && nose < b - 400) {
        out.dark = Math.min(out.dark, TUBE.dark);
        out.modes.add(CAM.mode);
        out.texts.add(STRAIT.text());
      }
      if (i % 400 === 0) __t.render();
      if (nose > b && LINE.border() && LINE.standing()) {
        out.stood++;
        break;
      }
    }
    __t.render();
    out.prog = renderer.info.memory.programs - p0;
    out.made = out.made.size;
    out.modes = [...out.modes];
    out.texts = [...out.texts];
    for (let i = 0; i < 4000 && STRAIT.list.length; i++) __t.sim(0.25);
    out.left = [STRAIT.list.length, TUBE.dark, TUBE.shown];
    return out;
  });
  expect(o.kinds).toEqual(['tunnel']);
  expect(o.post).toEqual([true, true]);
  expect(o.bare).toEqual([]);
  expect(o.land).toBe(0);
  expect(o.masts).toBe(0);
  expect(o.wires).toBe(0);
  expect(o.dark).toBeGreaterThan(0.95);
  expect(o.modes).toEqual(['under']);
  expect(o.texts).toEqual(['In the tunnel under the sea']);
  expect(o.ships).toBeGreaterThan(0);
  expect(o.made).toBeLessThan(26);
  expect(o.stood).toBe(1);
  expect(o.prog).toBe(0);
  expect(o.left).toEqual([0, 0, false]);
});

for (const [a, b] of [
  ['Sapporo,JP', 'Sendai,JP'],
  ['Barcelona,ES', 'Palma,ES'],
  ['Matsuyama,JP', 'Kure,JP'],
  ['Lille,FR', 'London,GB'],
  // (over borders, with a check on both quays)
  ['Fuzhou,CN', 'Taipei,TW'],
  ['Geoje,KR', 'Fukuoka,JP'],
])
  test(`at 240× the straits are crossed one after another, in the order of the route: ${a} – ${b}`, async ({ wp }) => {
    test.setTimeout(300000);
    await wp.boot({ query: 'ts=240&train=asian:box:28&from=' + a });
    const q = await wp.eval(b => {
      const c = WORLD.byName(...b.split(','));
      JOURNEY.go(c.id);
      const route = JOURNEY.route,
        seas = route.seas.map(s => s.kind + s.edge + '@' + Math.round(s.km0)),
        met = [],
        bad = new Set();
      let x = TRAIN.st.x;
      for (let i = 0; i < 16000 && !(JOURNEY.st.phase === 'arrived' && LINE.standing()); i++) {
        __t.sim(0.25);
        // (another locomotive is longer or shorter: its nose is)
        const change = TRAIN.shunting ? 6 : 0;
        if (TRAIN.st.x < x - 1e-6 - change || TRAIN.st.x > x + 9) bad.add('jump');
        x = TRAIN.st.x;
        for (const L of STRAIT.list)
          if (L.of === route && x > L.x0 + 10 && x < L.x1) {
            const k = L.kind + L.sea.edge + '@' + Math.round(L.sea.km0);
            if (met.at(-1) !== k) met.push(k);
          }
        const S = STRAIT.ship;
        if (S && S.at === 'sea' && !STRAIT.aboard()) bad.add('adrift');
        const l = LINE.places.filter(p => p.of === route).sort((p, q) => p.km - q.km);
        for (let k = 1; k < l.length; k++) if (l[k].x <= l[k - 1].x) bad.add(['order', l[k - 1].id, l[k].id].join(' '));
      }
      return { end: JOURNEY.st.phase, seas, met, bad: [...bad] };
    }, b);
    expect(q.end).toBe('arrived');
    expect(q.seas.length).toBeGreaterThan(0);
    expect(q.met).toEqual(q.seas);
    expect(q.bad).toEqual([]);
  });

test('a ferry over a border: the train is looked at on both quays, once on each', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=20&from=Fuzhou,CN' });
  const r = await wp.eval(() => {
    const to = WORLD.byName('Hsinchu', 'TW').id,
      over = (a, b) =>
        WORLD.route(WORLD.byName(...a).id, WORLD.byName(...b).id).seas.map(s =>
          s.cross ? { from: WORLD.countries[s.cross.from].iso, to: WORLD.countries[s.cross.to].iso } : null
        ),
      out = {
        jp: over(['Hakodate', 'JP'], ['Aomori', 'JP']),
        there: over(['Fuzhou', 'CN'], ['Hsinchu', 'TW']),
        back: over(['Hsinchu', 'TW'], ['Fuzhou', 'CN']),
        open: over(['Santa Cruz de Tenerife', 'ES'], ['Funchal', 'PT']),
        same: WORLD.edges.filter(e => {
          const q = e.kind === 'ferry' && WORLD.route(e.a, e.b);
          return q && q.seas.some(s => s.cross && s.cross.from === s.cross.to);
        }).length,
        seen: [],
      };
    JOURNEY.go(to);
    const s = JOURNEY.route.seas[0];
    skip(((s.km0 - 5) / JOURNEY.speed()) * 3600);
    const L = () => STRAIT.list.find(q => q.sea === s),
      say = t => out.seen[out.seen.length - 1] !== t && out.seen.push(t);
    let sea = null,
      looks = [0, 0];
    for (let n = 0; n < 9000 && !(JOURNEY.st.km > s.km1 + 1); n++) {
      __t.sim(0.25);
      const l = L();
      if (l && l.a && sea === null) sea = LAND.height(l.x0 + 80, 60);
      if (!JOURNEY.port) continue;
      const w = JOURNEY.port.way;
      if (STRAIT.checking()) {
        const p = w === 'on' ? l.a : l.b;
        if (LINE.standing()) {
          looks[w === 'on' ? 0 : 1] += 0.25;
          say('look ' + w);
          out['at ' + w] = Math.round(TRAIN.st.x - p.post.x);
          out['text ' + w] = STRAIT.text();
          // (nothing of the train is on the ship)
          out['off ' + w] =
            w === 'on' ? TRAIN.st.x < l.x0 : TRAIN.st.x - TRAIN.length() > STRAIT.ship.x + STRAIT.ship.len;
        }
      } else if (STRAIT.aboard() && LINE.standing()) say('aboard ' + w);
    }
    return { ...out, looks, sea, ship: s.km1, km: JOURNEY.st.km, time: JOURNEY.checkTime(), nose: BORDER.NOSE };
  });
  expect(r.jp).toEqual([null]);
  expect(r.open.filter(Boolean)).toEqual([]);
  expect(r.there).toEqual([{ from: 'CN', to: 'TW' }]);
  expect(r.back).toEqual([{ from: 'TW', to: 'CN' }]);
  expect(r.same).toBe(0);
  expect(r.seen).toEqual(['look on', 'aboard on', 'aboard off', 'look off']);
  expect([r['at on'], r['at off']]).toEqual([r.nose, r.nose]);
  expect(r['off on'] && r['off off']).toBe(true);
  expect(r['text on']).toBe('Border control: China → Taiwan');
  for (const t of r.looks) {
    expect(t).toBeGreaterThan(r.time - 2);
    expect(t).toBeLessThan(r.time + 15);
  }
  expect(r.sea).toBeLessThan(-3);
  expect(r.km).toBeGreaterThan(r.ship);
});

for (const [name, query, to] of [
  ['by day', 'hour=13&from=Hakodate,JP', 'Aomori,JP'],
  ['in the rain', 'hour=16&from=Barcelona,ES&weather=rain', 'Palma,ES'],
  ['at a border', 'hour=13&from=Fuzhou,CN', 'Hsinchu,TW'],
  ['by night', 'hour=22&from=Fuzhou,CN', 'Hsinchu,TW'],
])
  test(`a harbour in one draw a kind looks as it does thing by thing: ${name}`, async ({ wp }) => {
    test.setTimeout(400000);
    await wp.boot({ query: 'ts=20&' + query });
    const r = await wp.eval(to => {
      JOURNEY.go(WORLD.byName(...to.split(',')).id);
      const port = () => LINE.places.find(q => q.port),
        c = document.createElement('canvas'),
        g = c.getContext('2d', { willReadFrequently: true }),
        [W, H] = [(c.width = renderer.domElement.width), (c.height = renderer.domElement.height)],
        // (the harbour laid anew while time stands, its post — at a border — left as it is)
        shot = on => {
          const p = port(),
            post = p.post;
          STRAIT.bunch.on = on;
          p.post = null;
          STRAIT.leave(p);
          p.post = post;
          for (let i = 0; i < 300 && (!p.units || p.todo.length); i++) STRAIT.update(p, 0);
          STRAIT.update(p, 0);
          LAMPS.again();
          for (let i = 0; i < 2; i++) __t.render();
          g.drawImage(renderer.domElement, 0, 0);
          return {
            px: g.getImageData(0, 0, W, H).data,
            calls: renderer.info.render.drawCalls,
            things: p.units.reduce((a, u) => a + u.n, 0),
            at: p.units.flatMap(u => {
              const M = new THREE.Matrix4();
              u.mesh.updateWorldMatrix(true, false);
              return Array.from({ length: u.n }, (_, k) => {
                if (u.mesh.isInstancedMesh) u.mesh.getMatrixAt(k, M);
                else M.identity();
                const e = M.premultiply(u.mesh.matrixWorld).elements;
                return [u.name, u.variant, ...[0, 2, 12, 13, 14].map(i => (e[i] + 1e-9).toFixed(2))].join();
              });
            }),
          };
        },
        out = [],
        look = () => {
          const [a, b] = [shot(false), shot(true)];
          let n = 0,
            far = 0;
          for (let i = 0; i < a.px.length; i += 4) {
            const d = Math.max(...[0, 1, 2].map(k => Math.abs(a.px[i + k] - b.px[i + k])));
            if (d > 8) n++;
            far = Math.max(far, d);
          }
          const same =
            a.at
              .sort()
              .join(';')
              .replace(/-0\.00/g, '0.00') ===
            b.at
              .sort()
              .join(';')
              .replace(/-0\.00/g, '0.00');
          out.push({ other: n / (W * H), far, calls: [a.calls, b.calls], things: [a.things, b.things], same });
        };
      // coming into it, and from aboard the ship
      for (let i = 0; i < 9000 && !(port() && TRAIN.st.x > port().shore - 60); i++) __t.sim(0.25);
      __t.sim(3);
      look();
      for (let i = 0; i < 9000 && !STRAIT.aboard(); i++) __t.sim(0.25);
      look();
      return out;
    }, to);
    for (const q of r) {
      expect(q.things[1]).toBe(q.things[0]);
      expect(q.things[0]).toBeGreaterThan(80);
      expect(q.same).toBe(true);
      // (a few points along the edges)
      expect(q.other).toBeLessThan(0.0002);
      expect(q.far).toBeLessThan(60);
      expect(q.calls[1]).toBeLessThan(q.calls[0]);
    }
    expect(r[0].calls[1]).toBeLessThan(r[0].calls[0] * 0.9);
  });
