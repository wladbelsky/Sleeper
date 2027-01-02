// The country between the towns, the line strip and the departure board (stage 4, part 3)
const { test, expect } = require('./support/harness');

test('the country is laid ahead and let go behind: fields on the land, nothing tall before the train, none of it in a town; a crossing shuts for a train', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=1&from=Tver,RU' });
  const r = await wp.eval(() => {
    const out = {
        kinds: {},
        tall: [],
        inTown: [],
        off: [],
        most: 0,
        draws: 0,
        cars: 0,
        noRoad: 0,
        crossings: 0,
        shutAt: [],
        opened: 0,
      },
      seen = new Set(),
      M = new THREE.Matrix4(),
      B = new THREE.Box3();
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    for (let k = 0; k < 1100; k++) {
      __t.sim(1);
      const st = COUNTRY.stats();
      out.most = Math.max(out.most, st.made);
      out.laid = st.laid;
      out.draws = Math.max(out.draws, st.draws);
      for (const c of COUNTRY.cars) {
        if (!c.on) continue;
        out.cars++;
        if (c.off == null && !COUNTRY.roadAt(Math.floor(c.x / COUNTRY.LEN))) out.noRoad++;
      }
      for (const s of COUNTRY.stretches.values()) {
        if (!s.made) continue;
        const c = s.made.cross;
        if (c) {
          // the train is on it: shut; it has been gone for a while: open
          const T0 = TRAIN.st;
          if (c.x < T0.x && c.x > T0.x - TRAIN.length()) out.shutAt.push(c.u.st.open);
          if (c.x < T0.x - TRAIN.length() - 150 && !TRAFFIC.st.on && c.u.st.open === 1) out.opened++;
        }
        if (seen.has(s.k)) continue;
        seen.add(s.k);
        out.kinds[s.kind] = (out.kinds[s.kind] || 0) + 1;
        if (c) out.crossings++;
        for (const m of s.made.meshes) {
          if (!m.isInstancedMesh) continue;
          const t = m.userData.tpl;
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, M);
            B.min.set(...t.min);
            B.max.set(...t.max);
            B.applyMatrix4(M);
            const x0 = s.x0 + B.min.x,
              x1 = s.x0 + B.max.x;
            // (under the line of sight from the camera, at its lowest, to our rails)
            if (B.max.z > 8 && B.max.y > 0.9 + 0.14 * (B.min.z - 2)) out.tall.push([s.k, B.max.y, B.max.z]);
            // (on the far side a town keeps its own ground to itself)
            if (B.max.z < 0 && LINE.places.some(p => x1 > p.x - p.half + 6 && x0 < p.x + p.half - 6))
              out.inTown.push([s.k, x0, x1]);
            // (it lies on the ground: a corner of its foot neither deep under it nor high above)
            const g = LAND.height((x0 + x1) / 2, (B.min.z + B.max.z) / 2);
            if (
              B.max.x - B.min.x < 60 &&
              Math.abs((B.min.y + (B.max.y - (t.max[1] - t.min[1]) * M.elements[5])) / 2 - g) > 1.2
            )
              out.off.push([s.kind, B.min.y, B.max.y, g, B.min.z]);
          }
        }
      }
    }
    __t.render();
    out.geometries = renderer.info.memory.geometries;
    __t.sim(400);
    __t.render();
    out.later = renderer.info.memory.geometries;
    COUNTRY.reset();
    out.left = COUNTRY.stats();
    out.zones = LAND.zones.length === LINE.places.length;
    return out;
  });
  expect(Object.keys(r.kinds).length).toBeGreaterThan(3);
  expect(r.tall).toEqual([]);
  expect(r.inTown).toEqual([]);
  expect(r.off).toEqual([]);
  expect(r.most).toBeLessThan(6);
  expect(r.laid).toBeLessThan(16);
  expect(r.cars).toBeGreaterThan(500);
  expect(r.noRoad).toBe(0);
  expect(r.crossings).toBeGreaterThan(0);
  expect(r.shutAt.length).toBeGreaterThan(0);
  expect(Math.max(...r.shutAt)).toBe(0);
  expect(r.opened).toBeGreaterThan(0);
  expect(r.left).toEqual({ laid: 0, made: 0, draws: 0 });
  expect(r.zones).toBe(true);
});

test('the road beside the line never breaks off: it bends away out of the frame, and the cars go with it', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=1&from=Yazd,IR' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Kāshmar', 'IR').id);
    // (no other trains: ours is not to stand in a loop meanwhile — it has a way to go)
    TRAFFIC.st.wait = 1e9;
    const out = { bends: 0, broken: [], gaps: [], off: 0, astray: [], jumps: [], onRoad: [] },
      seen = new Set(),
      M = new THREE.Matrix4(),
      piece = INFRA.template('road-bend'),
      was = new Map();
    for (let k = 0; k < 1800; k++) {
      __t.sim(0.5);
      for (const s of COUNTRY.stretches.values()) {
        if (!s.made || s.x0 + COUNTRY.LEN < CAM.view.position.x + ORIGIN.x - 450) continue;
        // where the road ends there is a bend in the next stretch, or a corner by a river
        for (const d of [-1, 1])
          if (COUNTRY.roadAt(s.k) && COUNTRY.stretches.has(s.k + d) && !COUNTRY.roadAt(s.k + d))
            if (!COUNTRY.bends(s.k + d).includes(d) && !COUNTRY.corner(s.k, d)) out.broken.push(s.k);
        const n = COUNTRY.bends(s.k).length;
        if (!n || seen.has(s.k + s.sig)) continue;
        seen.add(s.k + s.sig);
        out.bends += n;
        const m = s.made.meshes.find(q => q.userData.tpl === piece),
          p = [];
        for (let i = 0; i < m.count; i++) (m.getMatrixAt(i, M), p.push([M.elements[12], M.elements[14]]));
        // (it starts at the stretch's edge on the road's line and leaves the frame)
        if (Math.max(...p.map(q => q[1])) < 130 || Math.min(...p.map(q => q[1])) > 24.5) out.gaps.push(p);
      }
      for (const c of COUNTRY.cars) {
        const q = c.u.mesh.position,
          b = was.get(c);
        if (c.on && c.off != null) {
          out.off++;
          // on its lane all the way round
          if (c.r > 100) {
            const x = Math.abs(q.x + ORIGIN.x - c.x0),
              R = Math.hypot(x, 24 + c.r - q.z);
            if (Math.abs(Math.abs(R - c.r) - 1.7) > 0.01) out.astray.push([x, q.z]);
          }
        }
        if (c.on && b && Math.hypot(q.x + ORIGIN.x - b[0], q.z - b[1]) > 12) out.jumps.push([b, q.x + ORIGIN.x, q.z]);
        if (c.on) was.set(c, [q.x + ORIGIN.x, q.z]);
        else was.delete(c);
      }
    }
    return out;
  });
  expect(r.bends).toBeGreaterThan(1);
  expect(r.broken).toEqual([]);
  expect(r.gaps).toEqual([]);
  expect(r.off).toBeGreaterThan(5);
  expect(r.astray).toEqual([]);
  expect(r.jumps).toEqual([]);
});

// (a journey is kept from boot to boot: a page of its own for every town)
for (const from of ['Tver,RU', 'Berlin,DE', 'Osaka,JP', 'Delhi,IN', 'Nairobi,KE', 'Milan,IT', 'Birmingham,GB'])
  test(`by a town the camera’s side is more than fields, all of it under the line of sight: ${from}`, async ({
    wp,
  }) => {
    await wp.boot({ query: 'hour=12&ts=1&from=' + from });
    const r = await wp.eval(() => {
      const out = { names: {}, tall: [], draws: 0 },
        M = new THREE.Matrix4(),
        B = new THREE.Box3(),
        of = new Map();
      __t.sim(6);
      for (const n of Object.keys(INFRA.DEFS))
        if (['front', 'town', 'field', 'road', 'flora'].includes(INFRA.DEFS[n].group))
          for (const v of INFRA.DEFS[n].variants || ['']) of.set(INFRA.template(n, v), n);
      out.draws = COUNTRY.stats().draws;
      for (const s of COUNTRY.stretches.values())
        for (const m of s.made ? s.made.meshes : []) {
          if (!m.isInstancedMesh) continue;
          const t = m.userData.tpl,
            n = of.get(t);
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, M);
            B.min.set(...t.min);
            B.max.set(...t.max);
            B.applyMatrix4(M);
            if (B.max.z < 8) continue;
            out.names[n] = (out.names[n] || 0) + 1;
            // (what lies flat may reach under the line: a road, a yard)
            if (B.max.y > 0.9 + 0.14 * (B.min.z - 2)) out.tall.push([n, B.max.y, B.min.z]);
          }
        }
      return out;
    });
    expect(r.tall).toEqual([]);
    expect(r.names['road-country']).toBeGreaterThan(3);
    expect(
      Object.keys(r.names).filter(n => /^front-|^town-(?!fence|garden|cross|street)/.test(n)).length
    ).toBeGreaterThan(1);
    expect(r.draws).toBeLessThan(420);
  });

test('the line strip: the route’s cities in order, the hour at each stop, gone with its setting and under the full map', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=20' });
  const r = await wp.eval(() => {
    const out = {},
      cv = document.getElementById('strip');
    STRIP.draw();
    out.idle = cv.hidden;
    JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
    __t.sim(2);
    STRIP.draw();
    const R = JOURNEY.route,
      n = STRIP.nodes();
    out.shown = !cv.hidden;
    out.cities = n.filter(q => q.ev.kind === 'city').map(q => q.ev.city);
    out.route = R.cities;
    out.borders = n.filter(q => q.ev.kind === 'border').length;
    out.rising = n.every((q, i) => !i || q.x > n[i - 1].x);
    out.ends = [STRIP.unit(0), STRIP.unit(R.length), R.cities.length - 1];
    const e = R.events.filter(q => q.kind === 'city').map(q => JOURNEY.eta(q.km));
    out.eta = e.every((h, i) => !i || h >= e[i - 1]) && e[e.length - 1] === JOURNEY.eta();
    out.again = STRIP.draw();
    const ink = () => {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let k = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200) k++;
      return k;
    };
    out.ink = ink();
    __t.props({ linestrip: false });
    STRIP.draw();
    out.off = cv.hidden;
    __t.props({ linestrip: true });
    STRIP.draw();
    out.on = !cv.hidden;
    HUD.mapView('full');
    STRIP.draw();
    out.full = cv.hidden;
    return out;
  });
  expect(r.idle).toBe(true);
  expect(r.shown).toBe(true);
  expect(r.cities).toEqual(r.route);
  expect(r.borders).toBeGreaterThan(0);
  expect(r.rising).toBe(true);
  expect(r.ends[0]).toBe(0);
  expect(r.ends[1]).toBeCloseTo(r.ends[2], 6);
  expect(r.eta).toBe(true);
  expect(r.again, 'nothing has moved: not drawn again').toBe(false);
  expect(r.ink).toBeGreaterThan(500);
  expect([r.off, r.on, r.full]).toEqual([true, true, true]);
});

test('the departure board: the station’s name by turns in two scripts, one’s own train first, trains to cities near by; a near city becomes a stop', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240&from=Kyoto,JP&train=asian:express:8' });
  const r = await wp.eval(() => {
    const out = {};
    __t.sim(6);
    out.start = BOARD.text();
    out.still = !BOARD.turning();
    __t.sim(3.4);
    out.turning = BOARD.turning();
    __t.sim(4);
    out.native = BOARD.text();
    const id = WORLD.byName('Kyoto', 'JP').id,
      now = Date.now(),
      d = BOARD.departures(id, now, 5);
    out.order = d.every((o, i) => o.ms >= now && (!i || o.ms > d[i - 1].ms));
    // (the same a few minutes on, but for the trains that have left)
    const late = BOARD.departures(id, d[1].ms - 1, 4);
    out.same = late[0].to === d[1].to && late[0].ms === d[1].ms;
    out.near = d.every(
      o => WORLD.gcKm(WORLD.cities[id].lat, WORLD.cities[id].lon, WORLD.cities[o.to].lat, WORLD.cities[o.to].lon) < 1200
    );
    JOURNEY.go(WORLD.byName('Tokyo', 'JP').id);
    for (let k = 0; k < 900 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); k++) __t.sim(2);
    __t.sim(5);
    const p = LINE.places.find(q => WORLD.cities[q.city].name === 'Tokyo');
    out.end = {
      text: BOARD.text(),
      stops: p.stops,
      people: p.units.filter(u => u.row === 'people').length,
      // the board ahead of the nose, in the frame
      ahead: p.x + p.lay.board - TRAIN.st.x,
      up: BOARD.mesh.visible,
    };
    return out;
  });
  expect(r.start[0]).toMatch(/^KYOTO\s+21:00$/);
  expect(r.still).toBe(true);
  expect(r.turning).toBe(true);
  expect(r.native[0]).toMatch(/^京都/);
  for (const l of r.start.slice(1)) expect(l).toMatch(/^\d\d:\d\d [\p{L}' -]+\s+\d$/u);
  expect(r.order && r.same && r.near).toBe(true);
  expect(r.end.text[1]).toMatch(/^\d\d:\d\d (KYOTO|京都)\s+ARR$/);
  expect(r.end.stops).toBe(true);
  expect(r.end.people).toBeGreaterThan(2);
  expect(r.end.ahead).toBeGreaterThan(10);
  expect(r.end.ahead).toBeLessThan(60);
  expect(r.end.up).toBe(true);
});

test('the departure board is as large as the station: small at a small one, fewer rows, its writing whole', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const out = [],
      wrong = [];
    const near = { town: [1.2e5, 2e5], city: [4e5, 6e5], big: [1.2e6, 2e6], metropolis: [8e6, 5e7] };
    const g0 = [];
    for (let turn = 0; turn < 2; turn++)
      for (const k in near) {
        const c = WORLD.cities.find(c => c.cc === 'RU' && c.pop > near[k][0] && c.pop < near[k][1]);
        JOURNEY.load(c.id);
        anew(true);
        __t.sim(4);
        __t.render();
        const p = LINE.places[0],
          b = new THREE.Box3().setFromObject(BOARD.mesh);
        if (!turn)
          out.push({ size: p.size, k, w: b.max.x - b.min.x, top: b.max.y, text: BOARD.text(), up: BOARD.mesh.visible });
        // (no train leaves from a track the station has not got: its rails, two trains' worth, are what it is laid with)
        const pairs = Math.max(0, ...p.units.filter(u => u.row === 'station').map(u => +u.def.pairs || 0));
        if (BOARD.SIZES[k].tracks !== 2 + 2 * pairs) wrong.push([k, pairs]);
        for (const o of BOARD.departures(c.id, Date.now(), 12, BOARD.SIZES[k].tracks))
          if (o.track < 1 || o.track > BOARD.SIZES[k].tracks) wrong.push([k, o.track]);
        g0[turn] = renderer.info.memory.geometries;
      }
    return { out, wrong, leak: g0[1] - g0[0] };
  });
  expect(r.wrong).toEqual([]);
  let w = 0;
  for (const o of r.out) {
    expect(o.size).toBe(o.k);
    expect(o.up).toBe(true);
    expect(o.w).toBeGreaterThan(w);
    w = o.w;
    expect(o.text[0]).toMatch(/ \d\d:\d\d$/);
  }
  expect(r.out.map(o => o.text.length)).toEqual([3, 5, 6, 6]);
  expect(r.out[0].w).toBeLessThan(13);
  expect(r.out[0].top).toBeLessThan(8);
});
