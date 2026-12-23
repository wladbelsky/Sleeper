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
  // the frame goes down while the panel is open; a vehicle picked in the row is looked at
  await click('#depot .car[data-arg="4"]');
  const cam = await wp.eval(() => {
    __t.sim(6);
    return { low: CAM.cur.low, shift: CAM.cur.shift, focused: CAM.focused, x: TRAIN.vehicles()[4].mesh.position.x };
  });
  expect(cam.low).toBeGreaterThan(5);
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
  await click('#depot button[data-act="tab"][data-arg="american"]');
  await click('#depot button[data-act="preset"][data-arg="express"]');
  const d = await state();
  expect(d.train[0]).toBe('am-streamliner');
  expect(d.train.every(n => n.startsWith('am-'))).toBe(true);
  // the locomotives taken out: nothing pulls it — the panel says so and the train stays
  await click('#depot .car[data-arg="0"]');
  for (let k = 0; k < 2; k++) await click('#depot button[data-act="remove"]');
  const e = await state();
  expect(e.why).toContain('pulls');
  // (with one of its two it still ran; without both it stays as it last ran)
  expect(e.train).toEqual(d.train.slice(1));
  // a locomotive of another theme at the head: mixed trains are allowed
  await click('#depot button[data-act="tab"][data-arg="indian"]');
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
  expect(at.low).toBeLessThan(0.5);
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
