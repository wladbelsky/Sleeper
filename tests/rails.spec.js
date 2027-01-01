// The railways of the world and what pulls a train over them (js/rails.js), the overhead line laid (js/wires.js), the
// locomotive changed at a stop, the country's train at the start of a trip (js/train.js)
const { test, expect } = require('./support/harness');

test('wires: the shares of the countries, whole main lines; the marks of a route only where a train can stand', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const out = { off: [], marks: [], short: 0, n: 0, same: 0 },
      by = {};
    for (const e of WORLD.edges) {
      if (e.kind === 'ferry' || e.bx.length) continue;
      const c = WORLD.cities[e.a].country,
        q = (by[c] = by[c] || [0, 0]);
      q[1] += e.km;
      if (RAILS.wired(e, c)) q[0] += e.km;
    }
    for (const c in by) {
      const is = (100 * by[c][0]) / by[c][1],
        due = RAILS.WIRED[WORLD.countries[c].iso] || 0;
      if (by[c][1] > 3000 && Math.abs(is - due) > 25) out.off.push([WORLD.countries[c].iso, is, due]);
    }
    const rnd = seeded(7),
      C = WORLD.cities;
    for (let i = 0; i < 60; i++) {
      const r = WORLD.route(Math.floor(rnd() * C.length), Math.floor(rnd() * C.length));
      if (!r) continue;
      const l = RAILS.along(r);
      l.forEach((m, k) => {
        if (!k) return;
        out.n++;
        if (!(m.ev.kind === 'city' || m.ev.check || m.ev.jacks) || !r.events.includes(m.ev) || m.km !== m.ev.km)
          out.marks.push(m.km);
        if (m.wire === l[k - 1].wire && m.theme === l[k - 1].theme) out.same++;
      });
    }
    const id = (n, c) => WORLD.byName(n, c).id;
    out.siberia = RAILS.along(WORLD.route(id('Moscow', 'RU'), id('Vladivostok', 'RU'))).map(m => m.wire);
    return out;
  });
  expect(r.off).toEqual([]);
  expect(r.n).toBeGreaterThan(20);
  expect(r.marks).toEqual([]);
  expect(r.same).toBe(0);
  expect(r.siberia).toEqual([true]);
});

test('what pulls: never an electric without wires, the cars as they were; its own locomotives left alone where they can run', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const D = STOCK.DEFS,
      bad = [],
      themes = Object.keys(CONSIST.THEMES);
    for (const theme of themes)
      for (const preset of Object.keys(CONSIST.TITLES)) {
        const list = CONSIST.list({ theme, preset, cars: 9 }, 3);
        for (const T of themes)
          for (const wire of [true, false])
            for (const auto of [true, false]) {
              const l = RAILS.dress(list, { wire, theme: T }, { auto, made: false, seed: 5 }),
                eng = l.filter(q => q.eng),
                say = [theme, preset, T, wire, auto].join(' ');
              if (!wire && !l.some(q => D[q.name].power === 'diesel')) bad.push('electric ' + say);
              if (!l.some(q => D[q.name].power)) bad.push('nothing pulls ' + say);
              if (l.findIndex(q => !q.eng) >= 0 && l.slice(eng.length).some(q => q.eng)) bad.push('order ' + say);
              for (const q of l) if (!q.eng && list[q.item].name !== q.name) bad.push('cars ' + say);
              const pre = CONSIST.THEMES[auto ? T : theme].prefix;
              // (a suburban set's own diesel car goes with it into any country)
              const own = CONSIST.TWIN[list[0].name] && !CONSIST.THEMES[theme].prefix.startsWith(pre);
              if (
                own
                  ? CONSIST.themeBy(eng[0].name) !== theme
                  : eng.some(q => !q.name.startsWith(pre) && CONSIST.themeBy(q.name) !== (auto ? T : theme))
              )
                bad.push('theme ' + say);
            }
      }
    // one's own, put together by hand: a diesel under the wires stays, an electric without them does not
    const own = [{ name: 'sov-freight-diesel' }, { name: 'sov-sleeper' }],
      el = [{ name: 'sov-electric' }, { name: 'sov-sleeper' }],
      o = { auto: false, made: true, seed: 1 };
    return {
      bad,
      own: RAILS.headKey(RAILS.dress(own, { wire: true, theme: 'soviet' }, o)),
      el: RAILS.headKey(RAILS.dress(el, { wire: false, theme: 'asian' }, o)),
      goods: RAILS.headKey(
        RAILS.dress([{ name: 'sov-freight-electric' }, { name: 'sov-tank' }], { wire: false, theme: 'soviet' }, o)
      ),
      // (the one chosen in the depot to stand in: where there are no wires, for one's own train, if it is one that can)
      second: ['asia-diesel', 'am-road', 'eur-electric', 'sov-shunter', 'gone'].map(second =>
        RAILS.headKey(RAILS.dress(el, { wire: false, theme: 'asian' }, { ...o, second }))
      ),
      wired: RAILS.headKey(RAILS.dress(el, { wire: true, theme: 'asian' }, { ...o, second: 'asia-diesel' })),
      country: RAILS.headKey(
        RAILS.dress(el, { wire: false, theme: 'indian' }, { ...o, auto: true, second: 'asia-diesel' })
      ),
      // (a diesel in the train: it pulls on alone, wherever it is)
      mixed: [
        [{ name: 'sov-electric' }, { name: 'sov-freight-diesel' }, { name: 'sov-sleeper' }],
        [{ name: 'sov-freight-diesel' }, { name: 'sov-electric' }, { name: 'sov-sleeper' }],
        [{ name: 'sov-electric' }, { name: 'sov-sleeper' }, { name: 'sov-freight-diesel' }],
      ].map(
        l =>
          RAILS.dress(l, { wire: false, theme: 'asian' }, o)
            .map(q => q.name)
            .join() === l.map(q => q.name).join()
      ),
      stay: RAILS.headKey(RAILS.dress(el, { wire: true, theme: 'asian' }, o)),
      // (a suburban electric: the car at its head, in its paint; the rest stays; a locomotive chosen for it pulls it all)
      sub: [
        [{ wire: true }, o],
        [{ wire: false }, o],
        [{ wire: false }, { ...o, second: 'asia-diesel' }],
      ].map(([s, o]) =>
        RAILS.dress(
          [{ name: 'sov-emu-end', livery: 'red' }, { name: 'sov-emu-motor' }, { name: 'sov-emu-end', flip: true }],
          { theme: 'soviet', ...s },
          o
        ).map(q => [q.name, q.item, !!q.eng, q.livery || ''].join())
      ),
      // (one put together with a diesel car stays as it is under the wires)
      dmu: RAILS.dress([{ name: 'sov-dmu-end' }, { name: 'sov-emu-motor' }], { wire: true, theme: 'soviet' }, o).map(
        q => q.name
      ),
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.own).toBe('sov-freight-diesel');
  // (a passenger train's own diesel; a goods train's has two sections)
  expect(r.el).toBe('sov-diesel');
  expect(r.goods).toBe('sov-freight-diesel');
  expect(r.second.slice(0, 2)).toEqual(['asia-diesel', 'am-road+am-road~']);
  expect(r.second.slice(2)).toEqual([r.el, r.el, r.el]);
  expect(r.wired).toBe('sov-electric');
  expect(r.country).toContain('ind-diesel');
  expect(r.stay).toBe('sov-electric');
  expect(r.sub[0]).toEqual(['sov-emu-end,0,true,red', 'sov-emu-motor,1,false,', 'sov-emu-end,2,false,']);
  expect(r.sub[1]).toEqual(['sov-dmu-end,0,true,red', 'sov-emu-motor,1,false,', 'sov-emu-end,2,false,']);
  expect(r.sub[2].map(q => q.split(',')[0])).toEqual(['asia-diesel', 'sov-emu-end', 'sov-emu-motor', 'sov-emu-end']);
  expect(r.dmu).toEqual(['sov-dmu-end', 'sov-emu-motor']);
  expect(r.mixed).toEqual([true, true, true]);
});

/* on to `short` km before the route's mark `n` at which the locomotive is changed */
const TO = `(n, short) => {
  const ev = RAILS.along(JOURNEY.route).filter(m => m.ev && JOURNEY.swap(m.ev))[n].ev;
  for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - short - 0.5; i++)
    skip(Math.max(1, Math.min(600, ((ev.km - short - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
  return ev;
}`;

test('where the wires end: the electric runs out ahead, a diesel backs on, the coaches stand; the wires end beyond', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60' });
  const o = await wp.eval(TO => {
    JOURNEY.go(WORLD.byName('Beijing', 'CN').id);
    const ev = eval(TO)(0, 2.6),
      out = { at: WORLD.cities[ev.city].name, stages: [], still: 0, held: true, high: [] };
    out.first = TRAIN.headKey();
    for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
    out.phase = JOURNEY.st.phase;
    HUD.update(true);
    out.hud = document.getElementById('phase').textContent;
    const last = () => TRAIN.st.x + TRAIN.vehicles().at(-1).mesh.position.x,
      x0 = last(),
      cam0 = CAM.view.position.x + ORIGIN.x;
    let km = JOURNEY.st.km,
      cam = cam0;
    out.cam = 0;
    for (let i = 0; i < 800 && TRAIN.shunting; i++) {
      const s = TRAIN.shunting.stage;
      if (out.stages.at(-1) !== s) out.stages.push(s);
      __t.sim(0.25);
      out.still = Math.max(out.still, Math.abs(last() - x0));
      if (JOURNEY.st.km !== km || JOURNEY.st.wait < 7) out.held = false;
      // (the frame goes along, it does not jump)
      out.cam = Math.max(out.cam, Math.abs(CAM.view.position.x + ORIGIN.x - cam));
      cam = CAM.view.position.x + ORIGIN.x;
    }
    out.key = TRAIN.headKey();
    out.panto = TRAIN.vehicles()
      .map(v => v.panto)
      .filter(Boolean).length;
    const p = LINE.places.find(q => q.wire);
    out.wire = p && [p.wire.before, p.wire.after, p.wire.x - TRAIN.st.x > 300];
    out.over = [WIRES.at(TRAIN.st.x), WIRES.at(p.wire.x + 10)];
    // away from there: the end of the wires is passed, none after it
    let ends = 0;
    for (let i = 0; i < 1600 && TRAIN.st.x < p.wire.x + 700; i++) {
      __t.sim(0.25);
      ends = Math.max(ends, WIRES.list().filter(q => q.k.startsWith('cat-end')).length);
    }
    out.ends = ends;
    out.beyond = WIRES.list().filter(q => q.x > p.wire.x + 60).length;
    out.places = LINE.places.length;
    return out;
  }, TO);
  expect(o.at).toBe('Ulan-Ude');
  expect(o.first).toBe('sov-electric');
  expect(o.phase).toBe('dwell');
  expect(o.hud).toContain('Changing locomotives at Ulan-Ude');
  expect(o.stages).toEqual(['wait', 'off', 'gap', 'on', 'couple']);
  expect(o.still).toBeLessThan(0.05);
  expect(o.held).toBe(true);
  expect(o.cam).toBeLessThan(12);
  expect(o.key).toBe('sov-diesel');
  expect(o.panto).toBe(0);
  expect(o.wire).toEqual([true, false, true]);
  expect(o.over).toEqual([true, false]);
  expect(o.ends).toBe(1);
  expect(o.beyond).toBe(0);
});

test('a suburban electric: where the wires end a diesel car for the one at its head, its pantographs down', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60&train=soviet:local:6' });
  const o = await wp.eval(TO => {
    JOURNEY.go(WORLD.byName('Beijing', 'CN').id);
    for (let i = 0; i < 2000 && (TRAIN.shunting || JOURNEY.st.phase !== 'run'); i++) __t.sim(0.25);
    const names = () => TRAIN.vehicles().map(v => v.name),
      up = () =>
        TRAIN.vehicles()
          .filter(v => /motor/.test(v.name))
          .map(v => v.panto);
    __t.sim(4);
    const out = { before: names(), up: up(), stages: [] };
    eval(TO)(0, 2.6);
    for (let i = 0; i < 2400 && !TRAIN.shunting; i++) __t.sim(0.25);
    for (let i = 0; i < 2400 && TRAIN.shunting; i++) {
      const s = TRAIN.shunting.stage;
      if (out.stages.at(-1) !== s) out.stages.push(s);
      __t.sim(0.25);
    }
    out.after = names();
    // on, and the whole of it past the end of the wires
    const p = LINE.places.find(q => q.wire);
    for (let i = 0; i < 2000 && TRAIN.st.x - TRAIN.length() < p.wire.x + 60; i++) __t.sim(0.25);
    out.down = up();
    out.v = TRAIN.st.v;
    return out;
  }, TO);
  expect(o.before[0]).toBe('sov-emu-end');
  expect(o.up).toEqual([1, 1]);
  expect(o.stages).toEqual(['wait', 'off', 'gap', 'on', 'couple']);
  expect(o.after).toEqual(['sov-dmu-end', ...o.before.slice(1)]);
  expect(o.down).toEqual([0, 0]);
  expect(o.v).toBeGreaterThan(4);
});

test('at a border where the wires begin: an electric for the diesel, under the barrier that is up', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60&from=Budapest,HU' });
  const o = await wp.eval(TO => {
    const out = { seen: [], lift: 0 };
    JOURNEY.go(WORLD.byName('Belgrade', 'RS').id);
    for (let i = 0; i < 2000 && (TRAIN.shunting || JOURNEY.st.phase !== 'run'); i++) __t.sim(0.25);
    eval(TO)(0, 2.6);
    const post = LINE.places.find(p => p.border);
    for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
    out.nose = TRAIN.st.x - post.x;
    for (let i = 0; i < 800 && TRAIN.shunting; i++) {
      __t.sim(0.25);
      out.lift = Math.max(out.lift, post.lift);
      // no locomotive through a barrier that is down
      const v = TRAIN.vehicles()[0],
        x = TRAIN.st.x + v.mesh.position.x - post.x;
      if (Math.abs(x - BORDER.BOOM) < v.length / 2 && post.lift < 0.9) out.seen.push('barrier');
    }
    const power = () => STOCK.DEFS[TRAIN.headKey().replace(/[~+].*/, '')].power;
    out.power = power();
    return out;
  }, TO);
  expect(o.nose).toBeCloseTo(15, 0);
  expect(o.lift).toBe(1);
  expect(o.seen).toEqual([]);
  expect(o.power).toBe('electric');
});

test('in the next theme’s country its locomotive; at the end of the trip the next one begins with its train', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60&from=Warsaw,PL' });
  const o = await wp.eval(TO => {
    const out = { theme0: CFG.train.theme };
    JOURNEY.go(WORLD.byName('Minsk', 'BY').id);
    eval(TO)(0, 2.6);
    for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
    for (let i = 0; i < 1200 && TRAIN.shunting; i++) __t.sim(0.25);
    out.key = TRAIN.headKey();
    out.coach = TRAIN.vehicles().at(-1).name;
    // on to Minsk, and back: a Soviet train then
    for (let i = 0; i < 6000 && JOURNEY.st.phase !== 'arrived'; i++) __t.sim(1);
    __t.sim(30);
    JOURNEY.go(WORLD.byName('Warsaw', 'PL').id);
    out.again = [JOURNEY.st.phase, TRAIN.wrong()];
    const kinds = [];
    for (let i = 0; i < 1200 && (TRAIN.shunting || i < 200); i++) {
      __t.sim(0.25);
      const s = TRAIN.shunting;
      if (s && kinds.at(-1) !== s.stage) kinds.push(s.stage + (s.all ? '' : '!'));
    }
    out.kinds = [...new Set(kinds)];
    out.theme = CFG.train.theme;
    out.names = [...new Set(TRAIN.vehicles().map(v => CONSIST.themeBy(v.name)))];
    out.kept = STORE.get('train').theme;
    // and it goes
    __t.sim(120);
    out.km = JOURNEY.st.km;
    return out;
  }, TO);
  expect(o.theme0).toBe('european');
  expect(o.key).toContain('sov-');
  expect(o.coach).toMatch(/^eur-/);
  expect(o.again).toEqual(['dwell', true]);
  expect(o.kinds).toEqual(['wait', 'off', 'gap', 'on', 'couple']);
  expect(o.theme).toBe('soviet');
  expect(o.names).toEqual(['soviet']);
  expect(o.kept).toBe('soviet');
  expect(o.km).toBeGreaterThan(0);
});

test('the overhead line: every stretch under wires, no support in a building; one drawing per part', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=20&from=Berlin,DE' });
  const r = await wp.eval(() => {
    const out = { holes: [], kinds: new Set(), odd: [], max: 0 };
    JOURNEY.go(WORLD.byName('Hamburg', 'DE').id);
    for (let i = 0; i < 160; i++) {
      __t.sim(1);
      const l = WIRES.list(),
        w = l
          .filter(q => /\|w|cat-end/.test(q.k))
          .map(q => q.x)
          .sort((a, b) => a - b);
      for (let k = 1; k < w.length; k++) if (w[k] - w[k - 1] !== 100) out.holes.push(w[k]);
      for (const q of l) out.kinds.add(q.k.split('|')[0]);
      out.max = Math.max(out.max, new Set(l.map(q => q.k)).size);
      const h = CAM.view.position.x + ORIGIN.x;
      if (w[0] > h - 250 || w.at(-1) < h + 250) out.holes.push('edge ' + i);
    }
    out.kinds = [...out.kinds];
    __t.render();
    const g = renderer.info.memory.geometries;
    for (let i = 0; i < 5; i++) TRAIN.set({});
    __t.render();
    out.leak = renderer.info.memory.geometries - g;
    return out;
  });
  expect(r.holes).toEqual([]);
  expect(r.kinds).toEqual(['cat-arm']);
  expect(r.max).toBeLessThanOrEqual(3);
  expect(r.leak).toBeLessThanOrEqual(0);
});

test("the country's trains: on by default, off with a train of one's own; kept over a restart", async ({ wp }) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const r = await wp.eval(() => {
    const out = [[CFG.train.auto, CFG.train.theme]];
    DEPOT.open(true);
    const press = (a, k) =>
      document.querySelector(`#depot button[data-act="${a}"]` + (k ? `[data-arg="${k}"]` : '')).click();
    press('tab', 'whole');
    press('auto', 'off');
    out.push([CFG.train.auto, STORE.get('train').auto]);
    press('auto', 'on');
    out.push([CFG.train.auto, CFG.train.theme]);
    press('preset');
    out.push([CFG.train.auto, !!CFG.train.custom]);
    press('tab', 'train');
    press('add');
    out.push([CFG.train.auto, STORE.get('train').custom.length === TRAIN.list().length]);
    return out;
  });
  expect(r).toEqual([
    [true, 'european'],
    [false, false],
    [true, 'european'],
    [true, true],
    [false, true],
  ]);
});

test('the camera on a locomotive that is changed stays by the train, and is on the new one after', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60' });
  const o = await wp.eval(TO => {
    TRAIN.set({
      auto: false,
      custom: ['sov-electric', 'sov-electric', 'sov-sleeper', 'sov-sleeper'].map(name => ({ name })),
      // (two sections: the second is looked at; at the head of a train the camera has its own view)
      second: 'sov-freight-diesel',
    });
    JOURNEY.go(WORLD.byName('Beijing', 'CN').id);
    eval(TO)(0, 2.6);
    CAM.focus(1);
    for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
    const at = () => CAM.target.x + ORIGIN.x,
      car = () => TRAIN.st.x + TRAIN.vehicles().find(v => !v.eng).mesh.position.x,
      out = { far: 0, off: 0 };
    for (let i = 0; i < 800 && TRAIN.shunting; i++) {
      __t.sim(0.25);
      if (!TRAIN.shunting) break;
      out.off = Math.max(out.off, TRAIN.shunting.off);
      out.far = Math.max(out.far, Math.abs(at() - car()));
    }
    __t.sim(8);
    out.eng = CAM.focused != null && TRAIN.vehicles()[CAM.focused].eng;
    return out;
  }, TO);
  expect(o.off).toBeGreaterThan(100);
  expect(o.far).toBeLessThan(85);
  expect(o.eng).toBe(true);
});

test('a diesel beside the electric: no change where the wires end, the pantographs go down in time and up again', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=60' });
  const o = await wp.eval(() => {
    // (an electric at the head, one in the middle)
    TRAIN.set({
      auto: false,
      custom: ['sov-electric', 'sov-freight-diesel', 'sov-sleeper', 'sov-electric', 'sov-sleeper'].map(name => ({
        name,
      })),
    });
    __t.sim(3);
    const E = () => TRAIN.vehicles().filter(v => v.def.power === 'electric'),
      out = { start: E().map(v => v.panto), bare: 0, stops: [], shunt: false, seen: [] };
    JOURNEY.go(WORLD.byName('Beijing', 'CN').id);
    const marks = RAILS.along(JOURNEY.route).filter((m, i, l) => i && m.wire !== l[i - 1].wire);
    out.wires = marks.map(m => m.wire);
    out.swaps = marks.filter(m => JOURNEY.swap(m.ev)).length;
    for (const m of marks) {
      for (let i = 0; i < 40000 && JOURNEY.st.km < m.km - 3; i++)
        skip(Math.max(1, Math.min(600, ((m.km - 2.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
      const before = E().map(v => v.panto);
      let p = null;
      for (let i = 0; i < 4000; i++) {
        __t.sim(0.1);
        p = p || LINE.places.find(q => q.wire && q.wire.after === m.wire);
        if (TRAIN.shunting) out.shunt = true;
        for (const v of E()) if (v.panto > 0.02 && !WIRES.at(TRAIN.st.x + v.mesh.position.x)) out.bare++;
        if (p && TRAIN.st.x - TRAIN.length() > p.wire.x + 60) break;
      }
      __t.sim(4); // (time to go up)
      out.seen.push([before, E().map(v => v.panto)]);
    }
    out.names = TRAIN.vehicles().map(v => v.name);
    return out;
  });
  expect(o.start).toEqual([1, 1]);
  expect(o.wires).toEqual([false, true]);
  expect(o.swaps).toBe(0);
  expect(o.shunt).toBe(false);
  expect(o.bare).toBe(0);
  expect(o.seen).toEqual([
    [
      [1, 1],
      [0, 0],
    ],
    [
      [0, 0],
      [1, 1],
    ],
  ]);
  // (the diesel is of two units)
  expect([...new Set(o.names)]).toEqual(['sov-electric', 'sov-freight-diesel', 'sov-sleeper']);
  expect(o.names.length).toBe(6);
});
