// The consist (stage 3): every theme has its seven trains at every length, a train is changed without a leak, the
// couplings' play stays within its bounds
const { test, expect } = require('./support/harness');

test('a consist: every theme and preset at every length, something that pulls at its head; a train changed leaves nothing behind', async ({
  wp,
}) => {
  await wp.boot({ query: 'train=soviet:express:9' });
  const r = await wp.eval(async () => {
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
    await later('js/data/thumbs.js');
    out.thumbs = STOCK.names().filter(n => !D[n].part && !(THUMBS[n] || '').startsWith('data:image/'));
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
    // (what is counted is ours: nothing flies over, no herd comes by)
    HERD.rest();
    ALOFT.rest();
    // (till the camera has settled and the town in its view is built)
    __t.sim(10);
    const geo0 = renderer.info.memory.geometries,
      x0 = TRAIN.st.x;
    for (let k = 0; k < 6; k++) {
      TRAIN.set({ theme: ['european', 'asian', 'soviet'][k % 3], preset: ['bulk', 'fast', 'express'][k % 3], cars: 9 });
      __t.sim(0.5);
    }
    out.swap = {
      first,
      back: TRAIN.vehicles().length,
      meshes: [meshes()],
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
    out.swap.meshes.push(meshes());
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
  // every vehicle of the register has its baked thumbnail
  expect(r.thumbs).toEqual([]);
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

test('the depot: a vehicle added from the catalogue, moved, turned, taken out; a train nothing pulls is not set; kept', async ({
  wp,
  page,
}) => {
  await wp.boot({});
  const click = sel => page.click(sel),
    state = () =>
      wp.eval(() => ({
        ...DEPOT.state(),
        train: TRAIN.vehicles().map(v => v.name),
        kept: (STORE.get('train') || {}).custom || null,
        hidden: document.getElementById('depot').hidden,
      }));
  await click('#trainbtn');
  const a = await state();
  expect(a.hidden).toBe(false);
  expect(a.list.length).toBeGreaterThan(5);
  // the picture goes up while the book is open: the train over it; a vehicle picked in the row is looked at
  await click('#depot .car[data-arg="4"]');
  const cam = await wp.eval(() => {
    __t.sim(6);
    const v = TRAIN.vehicles()[4],
      p = new THREE.Vector3(TRAIN.head() + v.mesh.position.x, LAND.RAIL_Y, LAND.TRACKS.ours).project(CAM.view);
    return { low: CAM.cur.low, shift: CAM.cur.shift, focused: CAM.focused, x: v.mesh.position.x, y: (1 - p.y) / 2 };
  });
  expect(cam.low).toBeGreaterThan(0.95);
  expect(cam.y).toBeGreaterThan(0.16);
  expect(cam.y).toBeLessThan(0.26);
  expect(cam.focused).toBe(4);
  expect(cam.shift).toBeLessThan(cam.x + 1);
  await click('#depot .car[data-arg="4"]');
  // a tank wagon from the Soviet tab goes to the tail, and into the train at once
  await click('#depot button[data-act="add"][data-arg="sov-tank"]');
  const b = await state();
  expect(b.list.length).toBe(a.list.length + 1);
  expect(b.train[b.train.length - 1]).toBe('sov-tank');
  expect(b.kept[b.kept.length - 1].name).toBe('sov-tank');
  // toward the head, turned round, its next paint
  await click('#depot button[data-act="left"]');
  await click('#depot button[data-act="turn"]');
  const c = await state();
  expect(c.list[c.sel].name).toBe('sov-tank');
  expect(c.sel).toBe(b.list.length - 2);
  expect(c.list[c.sel].flip).toBe(true);
  // another theme's tab: its express in place of the whole train
  await click('#depot button[data-act="tab"][data-arg="whole"]');
  await click('#depot button[data-act="whole"][data-arg="american"]');
  await click('#depot button[data-act="preset"][data-arg="express"]');
  const d = await state();
  expect(d.train[0]).toBe('am-streamliner');
  expect(d.train.every(n => n.startsWith('am-'))).toBe(true);
  await click('#depot button[data-act="tab"][data-arg="train"]');
  // the locomotives taken out: nothing pulls it — the panel says so and the train stays
  await click('#depot .car[data-arg="0"]');
  for (let k = 0; k < 2; k++) await click('#depot button[data-act="remove"]');
  const e = await state();
  expect(e.why).toContain('pulls');
  // (with one of its two it still ran; without both it stays as it last ran)
  expect(e.train).toEqual(d.train.slice(1));
  // a locomotive of another theme at the head: mixed trains are allowed
  await click('#depot button[data-act="theme"][data-arg="indian"]');
  await click('#depot button[data-act="add"][data-arg="ind-diesel"]');
  await click('#depot button[data-act="left"]');
  const f = await state();
  expect(f.why).toBe('');
  expect(f.train[0]).toBe('ind-diesel');
  await click('#depot button[data-act="close"]');
  expect((await state()).hidden).toBe(true);
  // a click on a vehicle in the scene: the camera goes to it
  const at = await wp.eval(() => {
    __t.sim(6);
    const v = TRAIN.vehicles()[1],
      p = new THREE.Vector3(TRAIN.head() + v.mesh.position.x, LAND.RAIL_Y + 2.5, LAND.TRACKS.ours).project(CAM.view);
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight, low: CAM.cur.low };
  });
  expect(at.low).toBeLessThan(0.01);
  await page.mouse.click(at.x, at.y);
  expect(await wp.eval(() => CAM.focused)).toBe(1);
  // (a click beside the train changes nothing; on the vehicle again too; on the locomotive: back)
  await page.mouse.click(at.x, at.y - 200);
  expect(await wp.eval(() => CAM.focused)).toBe(1);
  await page.mouse.click(at.x, at.y);
  expect(await wp.eval(() => CAM.focused)).toBe(1);
  const nose = await wp.eval(() => {
    CAM.focus(null);
    __t.sim(8);
    CAM.focus(1);
    const v = TRAIN.vehicles()[0],
      p = new THREE.Vector3(TRAIN.head() + v.mesh.position.x, LAND.RAIL_Y + 2.5, LAND.TRACKS.ours).project(CAM.view);
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
  });
  await page.mouse.click(nose.x, nose.y);
  expect(await wp.eval(() => CAM.focused)).toBeFalsy();
  // kept: the page loaded again starts with the same train
  await wp.boot({});
  expect((await state()).train).toEqual(f.train);
});

test('the depot’s book: a paint for one vehicle from a list, replaced, its cargo; a train of one’s own kept and taken; what pulls it abroad', async ({
  wp,
  page,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'train=soviet:express:6&from=Tver,RU' });
  const click = (act, arg) =>
      page.click(`#depot [data-act="${act}"]` + (arg === undefined ? '' : `[data-arg="${arg}"]`)),
    state = () =>
      wp.eval(() => ({
        list: DEPOT.state().list,
        coats: TRAIN.vehicles().map(v => v.coat),
        names: TRAIN.vehicles().map(v => v.name),
        auto: CFG.train.auto,
      }));
  await wp.eval(() => {
    for (const k of ['equator1', 'aurora1']) LOG.S.awards[k] = 1;
  });
  await page.click('#trainbtn');
  await click('pick', 2);
  // from the list: its own liveries, what was earned; what was not is there, and gives nothing
  await click('win', 'paint');
  expect(await page.locator('#depot .win [data-arg="own:green"]').count()).toBe(1);
  expect(await page.locator('#depot .win .p.no').count()).toBeGreaterThan(3);
  await click('coat', 'tropics');
  expect(await page.locator('#depot .win').count()).toBe(0);
  const a = await state();
  expect(a.coats.filter(Boolean)).toEqual(['tropics']);
  expect(a.coats[2]).toBe('tropics');
  // the whole train: every one of them, that one too
  // (a vehicle is chosen still: the page is about that one until the whole train is asked for)
  await click('tab', 'paints');
  await click('target', 'all');
  await page.click('#depot .paints [data-arg="aurora"]');
  expect(new Set((await state()).coats)).toEqual(new Set(['aurora']));
  await click('target', 'loco');
  await page.click('#depot .paints [data-arg="own:green"]');
  const b = await state();
  expect(b.coats[0]).toBe('');
  expect(b.coats[1]).toBe('aurora');
  // replaced by one from the catalogue: it keeps its place; its cargo
  await click('tab', 'train');
  await click('swap');
  await click('add', 'sov-flat');
  await click('cargo', 'logs');
  const c = await state();
  expect(c.names.length).toBe(b.names.length);
  expect(c.names[2]).toBe('sov-flat');
  expect(c.list[2].cargo).toBe('logs');
  // kept, another taken, the first again
  await click('tab', 'whole');
  await click('keep');
  await click('preset', 'tank');
  expect((await state()).names).toContain('sov-tank');
  await click('take', 0);
  expect((await state()).names).toEqual(c.names);
  await click('drop', 0);
  expect(await page.locator('#depot .kept').count()).toBe(0);
  await click('auto', 'on');
  expect((await state()).auto).toBe(true);
  expect(await page.locator('#depot [data-act="win"][data-arg="second"]').count()).toBe(0);
  await click('auto', 'off');
  expect((await state()).auto).toBe(false);
  // the pictures come, and the picture of the scene is drawn as before
  await wp.eval(() => __t.sim(4));
  await page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
  const d = await wp.eval(() => {
    const was = renderer.getRenderTarget();
    __t.render();
    return {
      wait: document.querySelectorAll('#depot img[data-key]').length,
      empty: [...document.querySelectorAll('#depot img')].filter(i => !i.src.startsWith('data:image/')).length,
      sheets: [...ART.SHEETS.keys()],
      target: was,
    };
  });
  expect(d.wait).toBe(0);
  expect(d.empty).toBe(0);
  // (the train's, and the one the studio drew last: its shaders are kept)
  expect(d.sheets).toContain('aurora');
  expect(d.sheets.length).toBeLessThanOrEqual(2);
  expect(d.target).toBe(null);
});

test('the page of paints: the colours each vehicle was built in, for it alone or for the whole train; picking a vehicle there is to paint it', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&train=soviet:express:9' });
  const page = wp.page,
    click = (act, arg) => page.click(`#depot [data-act="${act}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`),
    on = () => page.getAttribute('#depot [data-act="target"].on', 'data-arg'),
    own = () =>
      page.$$eval('#depot .paints [data-act="paint"]', l =>
        l.map(b => b.dataset.arg).filter(k => k.startsWith('own:'))
      ),
    liveries = () => wp.eval(() => TRAIN.vehicles().map(v => v.livery));
  await wp.eval(() => (__t.sim(2), DEPOT.open(true)));
  await click('tab', 'paints');
  expect(await on()).toBe('all');
  // (the locomotive's and the coaches': maroon is the coaches' alone, red the locomotive's)
  expect(await own()).toEqual(['own:green', 'own:blue', 'own:red', 'own:grey', 'own:maroon']);
  await click('paint', 'own:blue');
  expect(new Set(await liveries())).toEqual(new Set(['blue']));
  await click('paint', 'own:maroon');
  const l = await liveries();
  expect([l[0], new Set(l.slice(1))]).toEqual(['blue', new Set(['maroon'])]);
  // a vehicle picked there: the paint is for it, its own colours are offered
  await click('pick', 2);
  expect(await on()).toBe('car');
  expect(await own()).toEqual(['own:green', 'own:blue', 'own:maroon', 'own:grey']);
  await click('paint', 'own:grey');
  expect((await liveries()).map((k, i) => (k === 'grey' ? i : -1)).filter(i => i >= 0)).toEqual([2]);
  expect(await page.$$eval('#depot .paints .sel', l => l.map(b => b.dataset.arg))).toEqual(['own:grey']);
  // (picked again it is let go: the whole train once more)
  await click('pick', 2);
  expect(await on()).toBe('all');
});

test('the locomotive that stands in for one’s own electric without wires: chosen from a list in the depot, kept', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Tver,RU&train=soviet:express:6' });
  const page = wp.page,
    click = (act, arg) => page.click(`#depot [data-act="${act}"][data-arg="${arg}"]`);
  await page.click('#trainbtn');
  await click('tab', 'whole');
  if (await wp.eval(() => CFG.train.auto)) await click('auto', 'off');
  await click('win', 'second');
  const names = await page.$$eval('#depot .win [data-act="second"]', l => l.map(b => b.dataset.arg));
  expect(names[0]).toBe('');
  expect(names.slice(1, 3)).toEqual(['sov-diesel', 'sov-freight-diesel']);
  expect(names).toContain('asia-diesel');
  expect(names.filter(n => /electric|shunter|switcher/.test(n))).toEqual([]);
  await click('second', 'asia-diesel');
  expect(await page.locator('#depot .win').count()).toBe(0);
  const r = await wp.eval(() => ({
    kept: STORE.get('train').second,
    dry: TRAIN.headIn({ wire: false, theme: 'soviet' }),
    wet: TRAIN.headIn({ wire: true, theme: 'soviet' }),
  }));
  expect(r).toEqual({ kept: 'asia-diesel', dry: 'asia-diesel', wet: 'sov-electric' });
  // (a diesel in the train needs none)
  await click('tab', 'train');
  await click('theme', 'european');
  await click('add', 'eur-diesel');
  await click('tab', 'whole');
  expect(await page.locator('#depot [data-act="win"][data-arg="second"]').count()).toBe(0);
});

/* (the user, 2026-12-30: the train runs to the right and its pages are counted from the head) */
test('the depot: the few vehicles of the last page stand at the right, next to those before them', async ({ wp }) => {
  await wp.boot({ query: 'train=soviet:mixed:28&from=Tver,RU' });
  for (const [w, h] of [
    [1920, 1080],
    [1280, 720],
    [390, 844],
  ]) {
    await wp.page.setViewportSize({ width: w, height: h });
    const r = await wp.eval(() => {
      resize();
      resized();
      DEPOT.open(false);
      DEPOT.open(true);
      const next = () => document.querySelector('#depot .row [data-act="next"]'),
        cars = () => [...document.querySelectorAll('#depot .cars .car')].map(c => c.getBoundingClientRect()),
        full = cars();
      for (let i = 0; i < 40 && !next().disabled; i++) next().click();
      const box = document.querySelector('#depot .cars').getBoundingClientRect(),
        last = cars();
      return {
        n: [full.length, last.length],
        gap: box.right - Math.max(...last.map(b => b.right)),
        wide: [full[0].width, last[0].width],
      };
    });
    expect(r.n[1], `${w}: a page that is not full`).toBeLessThan(r.n[0]);
    expect(Math.abs(r.gap), `${w}: at the right`).toBeLessThan(2);
    expect(Math.abs(r.wide[1] - r.wide[0]), `${w}: as wide as on the other pages`).toBeLessThan(2);
  }
});

test('the depot: a train nothing pulls is not kept; a set that drives itself keeps its length; what a terminal did stands', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'from=Madrid,ES' });
  const r = await wp.eval(() => {
    const out = {},
      act = (k, arg = '') =>
        document.querySelector(`#depot [data-act="${k}"]${arg === '' ? '' : `[data-arg="${arg}"]`}`).click();
    // the length of every preset, chosen, the depot shut and opened again
    out.cars = [];
    for (const theme of Object.keys(CONSIST.THEMES))
      for (const preset of ['fast', 'local', 'express', 'bulk']) {
        DEPOT.open(true);
        act('tab', 'whole');
        act('whole', theme);
        act('preset', preset);
        const n = +document.querySelector('#depot .many .n').textContent.match(/\d+/)[0];
        DEPOT.open(false);
        DEPOT.open(true);
        act('tab', 'whole');
        const m = +document.querySelector('#depot .many .n').textContent.match(/\d+/)[0];
        if (m !== n) out.cars.push([theme, preset, n, m].join());
        DEPOT.open(false);
      }
    // its locomotive taken out: nothing to keep
    DEPOT.open(true);
    act('tab', 'whole');
    act('whole', 'soviet');
    act('preset', 'bulk');
    act('tab', 'train');
    while (CONSIST.custom(DEPOT.state().list).ok) {
      if (DEPOT.state().sel !== 0) act('pick', '0');
      act('remove');
    }
    act('tab', 'whole');
    out.keep = document.querySelector('#depot [data-act="keep"]').disabled;
    out.kept = (STORE.get('stable') || []).length;
    // a terminal unloads the train while the book lies open: the next click does not load it again
    act('preset', 'bulk');
    CFG.train.custom = TRAIN.list().map(v => (v.cargo ? { ...v, cargo: 'none' } : v));
    act('tab', 'train');
    act('pick', '1');
    act('turn');
    out.load = [...new Set(CFG.train.custom.map(v => v.cargo).filter(Boolean))];
    // nor does a step back make the country's train one's own
    return out;
  });
  expect(r).toEqual({ cars: [], keep: true, kept: 0, load: ['none'] });
});

test('two pages: the one that looks on does not write its train over the other’s; one built by hand goes to both', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'from=Madrid,ES' });
  const r = await wp.eval(() => {
    TRAIN.set({ custom: [{ name: 'eur-electric' }, { name: 'eur-coach' }], auto: false });
    TRAIN.keep(true);
    const mine = STORE.get('train');
    // (another page keeps the log)
    STORE.set('owner', { id: 'another', t: Date.now() });
    CFG.train.custom = null;
    TRAIN.keep();
    const same = JSON.stringify(STORE.get('train')) === JSON.stringify(mine);
    // … and one is put together there
    const raw = { ...mine, custom: [{ name: 'eur-diesel' }, { name: 'eur-tank' }], hand: mine.hand + 5000 };
    localStorage.setItem('sleeper.train', JSON.stringify(raw));
    dispatchEvent(new StorageEvent('storage', { key: 'sleeper.train' }));
    return [same, TRAIN.list().map(v => v.name)];
  });
  expect(r).toEqual([true, ['eur-diesel', 'eur-tank']]);
});

test('pictures for the depot: the shaders of one serve the next; none is taken once the depot is shut', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Madrid,ES' });
  const r = await wp.eval(async () => {
    const P = () => renderer.info.memory.programs;
    await PHOTO.shoot({ name: 'eur-coach', paint: 'moon' });
    await PHOTO.shoot({ name: 'eur-electric' });
    const a = P();
    let most = 0,
      least = Infinity;
    for (const q of [
      { name: 'eur-couchette', paint: 'moon' },
      { name: 'eur-tank' },
      { name: 'sov-sleeper', paint: 'moon' },
      { name: 'eur-flat' },
    ]) {
      await PHOTO.shoot(q);
      most = Math.max(most, P());
      least = Math.min(least, P());
    }
    const out = { grown: most - a, lost: a - least };
    for (let i = 0; i < 20; i++) PHOTO.of({ name: 'eur-coach', livery: 'x' + i });
    PHOTO.drop();
    await new Promise(r => setTimeout(r, 1500));
    out.idle = PHOTO.idle();
    return out;
  });
  expect(r.idle).toBe(true);
  expect(r.grown).toBeLessThanOrEqual(0);
  expect(r.lost).toBeLessThanOrEqual(0);
});

test('a whole train of another country is made a model a step, while the old one leaves', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'from=Minsk,BY&ts=20' });
  const r = await wp.eval(() => {
    // (the old train is the east's, the trip begins in the west)
    JOURNEY.go(WORLD.byName('Warsaw', 'PL').id);
    for (let i = 0; i < 4000 && JOURNEY.st.phase !== 'arrived'; i++) __t.sim(1);
    __t.sim(30);
    const was = CFG.train.theme;
    // (as if none of that country's had been met yet)
    for (const k of STOCK.TPL.keys()) if (k.startsWith('eur-')) STOCK.TPL.delete(k);
    JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
    let most = 0,
      made = 0;
    for (let i = 0; i < 3000 && (TRAIN.shunting || TRAIN.wrong()); i++) {
      const n = STOCK.TPL.size;
      __t.sim(0.05);
      most = Math.max(most, STOCK.TPL.size - n);
      made += STOCK.TPL.size - n;
    }
    return { was, now: CFG.train.theme, most, made, cars: TRAIN.list().every(v => v.name.startsWith('eur-')) };
  });
  expect(r).toMatchObject({ was: 'soviet', now: 'european', cars: true });
  expect(r.made).toBeGreaterThan(2);
  // (one of ours, one of a train that comes the other way)
  expect(r.most).toBeLessThanOrEqual(2);
});

test('under a closed sky no shadow maps are drawn; under a clear one they are', async ({ wp }) => {
  const draws = {};
  for (const w of ['clear', 'rain']) {
    await wp.boot({ query: `from=Hamburg,DE&hour=13&weather=${w}` });
    draws[w] = await wp.eval(() => {
      __t.sim(2);
      __t.render();
      const a = [];
      scene.traverse(o => o.isDirectionalLight && o.castShadow && o.shadow && a.push(o));
      // (drawn with the maps and without: what they add)
      __t.render();
      return { n: renderer.info.render.drawCalls, tris: renderer.info.render.triangles };
    });
  }
  expect(draws.rain.n).toBeLessThan(draws.clear.n * 0.92);
});
