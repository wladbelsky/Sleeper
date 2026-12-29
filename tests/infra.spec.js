// The infrastructure (stage 2.4): every thing the register knows, in every variant — its budget, clean geometry, the
// same build twice; one mesh a thing and no shader of its own; what moves moves, what lights lights
const { test, expect } = require('./support/harness');

test('every thing: budget, clean geometry, nothing under the ground, the same twice', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=sig-three' });
  const all = await wp.eval(() => {
    const out = [];
    for (const name of INFRA.names()) {
      const d = INFRA.DEFS[name];
      for (const variant of d.variants || ['']) {
        const t = INFRA.template(name, variant),
          t2 = INFRA.template(name, variant, true),
          p = t.attr.position.array,
          n = t.attr.normal.array,
          ix = t.index.array;
        let bad = 0,
          inward = 0,
          flat = 0,
          same = t.verts === t2.verts && t.tris === t2.tris;
        for (let i = 0; i < p.length; i++) {
          if (!Number.isFinite(p[i]) || !Number.isFinite(n[i])) bad++;
          if (same && p[i] !== t2.attr.position.array[i]) same = false;
        }
        for (let i = 0; i < t.verts; i++)
          if (Math.abs(Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) - 1) > 0.01) bad++;
        for (let f = 0; f < ix.length; f += 3) {
          const [a, b, c] = [ix[f] * 3, ix[f + 1] * 3, ix[f + 2] * 3],
            u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
            v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]],
            fx = u[1] * v[2] - u[2] * v[1],
            fy = u[2] * v[0] - u[0] * v[2],
            fz = u[0] * v[1] - u[1] * v[0];
          if (Math.hypot(fx, fy, fz) / 2 < 5e-9) {
            flat++;
            continue;
          }
          if (
            fx * (n[a] + n[b] + n[c]) + fy * (n[a + 1] + n[b + 1] + n[c + 1]) + fz * (n[a + 2] + n[b + 2] + n[c + 2]) <=
            0
          )
            inward++;
        }
        out.push({
          id: name + (variant ? ':' + variant : ''),
          group: d.group,
          budget: d.budget,
          tris: t.tris,
          bones: t.bones.length,
          bad,
          inward,
          flat,
          same,
          min: t.min,
          max: t.max,
          len: t.meta.len ?? d.len,
          over: t.meta.over ?? d.over ?? 0,
          under: t.meta.under ?? d.under ?? 0,
        });
      }
    }
    return out;
  });
  expect(all.length).toBeGreaterThan(60);
  for (const m of all) {
    expect(m.tris, m.id + ' triangles').toBeLessThanOrEqual(m.budget);
    // (a side street's mouth is a strip of asphalt)
    expect(m.tris, m.id + ' is something').toBeGreaterThan(m.id.startsWith('town-mouth') ? 1 : 8);
    expect(m.bad, m.id + ' numbers and unit normals').toBe(0);
    expect(m.inward, m.id + ' faces wound against their normals').toBe(0);
    expect(m.flat, m.id + ' triangles of no area').toBe(0);
    expect(m.same, m.id + ' builds the same twice').toBe(true);
    expect(m.bones).toBeLessThanOrEqual(16);
    // nothing under the ground but what says so (a bridge: `under`)
    expect(m.min[1], m.id + ' nothing under the ground').toBeGreaterThanOrEqual(-m.under - 0.001);
    // it keeps to the length it says it takes along the line (a signal's ladder, a post's plate: a little over; a
    // span's pier, a portal's lip: `over`)
    expect(m.max[0] - m.min[0], m.id + ' length').toBeLessThanOrEqual(m.len + 0.6 + m.over);
  }
});

test('one mesh a thing, the kit’s one material: nothing compiles for infrastructure', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=sov-electric&hour=12' });
  const r = await wp.eval(() => {
    __t.render();
    const p0 = renderer.info.memory.programs,
      d0 = renderer.info.render.drawCalls;
    SHOW.ispec = 'cat-portal,sig-three,sig-semaphore,track-crossover,side-fence:wall,side-pylon';
    SHOW.build();
    __t.render();
    const meshes = SHOW.things.map(t => t.mesh),
      geo0 = renderer.info.memory.geometries;
    // a second of each makes no geometry
    const again = SHOW.things.map(t => INFRA.make(t.name, { variant: t.variant }));
    return {
      things: meshes.length,
      oneMaterial: meshes.every(m => m.material === SHOW.row.vehicles[0].mesh.material),
      prog: renderer.info.memory.programs - p0,
      draws: renderer.info.render.drawCalls - d0,
      shared: again.every((a, i) => a.mesh.geometry === meshes[i].geometry),
      geo: renderer.info.memory.geometries - geo0,
    };
  });
  expect(r.things).toBe(6);
  expect(r.oneMaterial).toBe(true);
  expect(r.prog).toBe(0);
  expect(r.draws).toBeGreaterThanOrEqual(6);
  expect(r.draws).toBeLessThanOrEqual(12);
  expect(r.shared).toBe(true);
  expect(r.geo).toBe(0);
});

test('what moves moves and what lights lights: points, a semaphore’s arm, a signal’s aspects', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=track-crossover,sig-semaphore,sig-three,sig-twin&hour=12' });
  const r = await wp.eval(() => {
    const [cross, sema, three, twin] = SHOW.things,
      snap = t => Array.from(t.mesh.userData.kitB),
      diff = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0),
      rest = [cross, sema].map(snap),
      lamps = t => t.mesh.userData.kitL.toArray();
    SHOW.aspect = 'stop';
    __t.sim(0.2);
    const stop = [three, twin, sema].map(lamps);
    SHOW.aspect = 'clear';
    SHOW.open = 1;
    __t.sim(4);
    const clear = [three, twin, sema].map(lamps),
      moved = [cross, sema].map((t, i) => diff(rest[i], snap(t)));
    SHOW.aspect = 'double';
    __t.sim(0.2);
    return { stop, clear, double: lamps(three), moved };
  });
  expect(r.stop).toEqual([
    [0, 0, 1, 0],
    [0, 0, 1, 1],
    [0, 0, 1, 0],
  ]);
  expect(r.clear).toEqual([
    [1, 0, 0, 0],
    [1, 0, 0, 1],
    [1, 0, 0, 0],
  ]);
  expect(r.double).toEqual([0, 1, 0, 1]);
  for (const m of r.moved) expect(m).toBeGreaterThan(0.01);
});

test('no red lamp of a crossing merely burns: on the signals and on the booms they flash in turn', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none' });
  const r = await wp.eval(() => {
    const out = {};
    for (const [name, v] of [
      ['cross-half', 'red'],
      ['cross-half', 'american'],
      ['cross-half', 'yellow'],
      ['cross-manned', 'plates'],
      ['cross-manned', 'lifting'],
    ]) {
      const a = INFRA.make(name, { variant: v }).mesh.geometry.attributes,
        n = {};
      for (let i = 0; i < a.kit.count; i++) {
        if (Math.round(a.kit.getX(i) % 16) !== KIND.lamp) continue;
        // (red: hardly any green in it — the arrow is amber)
        if (a.kitc.getY(i) < a.kitc.getX(i) * 0.35) n[a.kit.getY(i)] = (n[a.kit.getY(i)] || 0) + 1;
      }
      out[name + ':' + v] = [n[LAMP.fw] > 0, n[LAMP.fr] > 0, n[LAMP.rw] || 0];
    }
    return out;
  });
  for (const k in r) expect([k, ...r[k]]).toEqual([k, true, true, 0]);
});

test('a crossing shuts and opens, its two reds flash in turn; the white winks while it is open', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=cross-half,cross-manned:plates,cross-manned:gates&hour=12' });
  const r = await wp.eval(() => {
    const snap = t => Array.from(t.mesh.userData.kitB),
      diff = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0),
      lamps = t => t.mesh.userData.kitL.toArray();
    SHOW.open = 0;
    __t.sim(3);
    const shut = SHOW.things.map(snap),
      seen = [0, 0, 0, 0],
      gates = [];
    for (let i = 0; i < 20; i++) {
      __t.sim(0.15);
      const l = lamps(SHOW.things[0]);
      l.forEach((v, k) => (seen[k] += v));
      if (l[0] + l[1] !== 1) seen.bad = 1;
      gates.push(...lamps(SHOW.things[2]));
    }
    SHOW.open = 1;
    __t.sim(4);
    const open = [0, 0, 0, 0];
    for (let i = 0; i < 20; i++) {
      __t.sim(0.15);
      lamps(SHOW.things[1]).forEach((v, k) => (open[k] += v));
    }
    return {
      seen,
      bad: seen.bad || 0,
      open,
      gates: Math.max(...gates),
      moved: SHOW.things.map((t, i) => diff(shut[i], snap(t))),
    };
  });
  // shut: one red or the other, never both, each its share of the time; the boom's lamps burn; no white
  expect(r.bad).toBe(0);
  expect(r.seen[0]).toBeGreaterThan(4);
  expect(r.seen[1]).toBeGreaterThan(4);
  expect(r.seen[2]).toBe(20);
  expect(r.seen[3]).toBe(0);
  // open: no red, the white winks
  expect(r.open.slice(0, 3)).toEqual([0, 0, 0]);
  expect(r.open[3]).toBeGreaterThan(4);
  expect(r.open[3]).toBeLessThan(16);
  // gates have no lamps to flash; booms, plates and gates all moved
  expect(r.gates).toBe(0);
  for (const m of r.moved) expect(m).toBeGreaterThan(0.1);
});

test('a bridge: the abutment takes the first pier’s place, the piers follow the valley’s depth', async ({ wp }) => {
  await wp.boot({
    page: 'models.html',
    query: 'm=none&i=bridge-abutment,bridge-girder,bridge-girder,bridge-abutment~&hour=12',
  });
  const r = await wp.eval(() => {
    const [a0, g0, g1, a1] = SHOW.things,
      bone = (t, name) => t.mesh.userData.bones[t.mesh.userData.tpl.bones.findIndex(b => b.name === name)],
      at = d => {
        SHOW.depthNow = d;
        __t.sim(0.1);
        return {
          cap0: bone(g0, 'cap').sx,
          cap1: bone(g1, 'cap').sx,
          shaft: bone(g1, 'shaft').sy,
          foot: bone(g1, 'foot').y,
          body: bone(a0, 'body').sy,
          wing: bone(a0, 'wing').sz,
          seat: bone(a0, 'seat').y,
          afoot: bone(a1, 'foot').y,
        };
      };
    __t.sim(0.1);
    return {
      joined: [a0, g0, g1, a1].map(t => t.mesh.position.x),
      lens: [a0, g0, g1, a1].map(t => t.len),
      turned: [a0.mesh.rotation.y, a1.mesh.rotation.y],
      st: [a0.st, g0.st, g1.st, a1.st],
      seat: g0.seat,
      drawn: SHOW.depthNow,
      pit: !!SHOW.pit && SHOW.pit.material === g0.mesh.material,
      land: LAND.slots.filter(s => s.band.key === 'near' && s.ground.visible).length,
      shallow: at(9),
      deep: at(21),
    };
  });
  // end to end, no gap; the far abutment turned round
  for (let i = 0; i < 3; i++) expect(r.joined[i + 1] - r.joined[i]).toBeCloseTo((r.lens[i] + r.lens[i + 1]) / 2, 5);
  expect(r.turned[0]).toBe(0);
  expect(r.turned[1]).toBeCloseTo(Math.PI, 5);
  expect(r.st[0].seat).toBe(r.seat);
  expect(r.st[3].seat).toBe(r.seat);
  expect(r.st[1].pier).toBe(0);
  expect(r.st[2].pier).toBeUndefined();
  // the valley: drawn as deep as the deepest thing shown is drawn for, in the kit's one material, the land hidden
  expect(r.drawn).toBe(12);
  expect(r.pit).toBe(true);
  expect(r.land).toBe(0);
  // the first span's pier is gone, the second's stands; deeper: its shaft longer, its foot lower, the abutment taller
  expect(r.shallow.cap0).toBe(0);
  expect(r.shallow.cap1).toBe(1);
  expect(r.shallow.shaft).toBeCloseTo(1, 5);
  expect(r.shallow.foot).toBeCloseTo(0, 5);
  expect(r.deep.shaft).toBeGreaterThan(2.5);
  expect(r.deep.foot).toBeCloseTo(-12, 5);
  expect(r.deep.body).toBeCloseTo(21.5 / 12.5, 5);
  expect(r.deep.wing).toBeCloseTo(r.deep.body, 5);
  expect(r.deep.seat).toBeCloseTo(1.6 - r.seat, 5);
  expect(r.deep.afoot).toBeCloseTo(-9, 5);
});

test('a ferry: one hull of joined units at the slip, the ramps and the link span move, the radar turns', async ({
  wp,
}) => {
  await wp.boot({
    page: 'models.html',
    query:
      'm=none&i=ferry-slip,ferry-end:stern@blue,ferry-deck@blue,ferry-bridge@blue,ferry-deck:open@blue,ferry-end:bow@blue&hour=12',
  });
  const r = await wp.eval(() => {
    const T = SHOW.things,
      bone = (t, name) => t.mesh.userData.bones[t.mesh.userData.tpl.bones.findIndex(b => b.name === name)],
      at = open => {
        SHOW.open = open;
        __t.sim(4);
        return {
          span: bone(T[0], 'span').rz,
          stern: bone(T[1], 'ramp').rz,
          bow: bone(T[5], 'ramp').rz,
          lamps: T[0].mesh.userData.kitL.toArray(),
          radar: bone(T[3], 'radar').ry,
        };
      };
    __t.render();
    const ships = INFRA.names().filter(n => INFRA.DEFS[n].group === 'ferry' && INFRA.DEFS[n].liveries),
      tracks = LAND.slots.filter(s => s.track && s.group.visible).map(s => [s.group.position.x, s.track.visible]);
    return {
      x: T.map(t => t.mesh.position.x),
      lens: T.map(t => t.len),
      cut: SHOW.cut,
      sea: SHOW.depthNow,
      tracks,
      liveries: ships.map(n => Object.keys(INFRA.DEFS[n].liveries).join()),
      slots: ships.map(n => Object.keys(Object.values(INFRA.DEFS[n].liveries)[0]).join()),
      colours: T.slice(1).map(t => t.livery),
      up: at(0),
      down: at(1),
    };
  });
  // end to end; the land's track ends where the slip begins, at the end of one of its segments
  for (let i = 0; i < 5; i++) expect(r.x[i + 1] - r.x[i]).toBeCloseTo((r.lens[i] + r.lens[i + 1]) / 2, 5);
  expect(r.cut[0]).toBeCloseTo(r.x[0] - r.lens[0] / 2, 5);
  expect(Math.abs(r.cut[0] % 100)).toBeLessThan(1e-6);
  expect(r.sea).toBe(9);
  expect(r.tracks.length).toBeGreaterThan(3);
  for (const [x, seen] of r.tracks) expect(seen, 'the track at ' + x).toBe(x + 100 <= r.cut[0] + 0.01);
  // one set of liveries, the same slots, for every unit of a ship
  expect(new Set(r.liveries).size).toBe(1);
  expect(new Set(r.slots).size).toBe(1);
  expect(r.colours).toEqual(['blue', 'blue', 'blue', 'blue', 'blue']);
  // free of the shore: the span raised, both ramps up (the bow's the other way round), red to the train
  expect(r.up.span).toBeGreaterThan(0.05);
  expect(r.up.stern).toBeLessThan(-1);
  expect(r.up.bow).toBeGreaterThan(1);
  expect(r.up.lamps).toEqual([0, 0, 1, 0]);
  // made fast: all of them down, green
  expect(r.down.span).toBeCloseTo(0, 5);
  expect(r.down.stern).toBeCloseTo(0, 5);
  expect(r.down.bow).toBeCloseTo(0, 5);
  expect(r.down.lamps).toEqual([1, 0, 0, 0]);
  expect(r.down.radar).not.toBeCloseTo(r.up.radar, 2);
});

test('nothing that stands on the line stands in a train’s way; every style has its station', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=station-platform:russian' });
  const r = await wp.eval(() => {
    const foul = [],
      RT = INFRA.RT,
      TZ = INFRA.TZ;
    for (const name of INFRA.names()) {
      const d = INFRA.DEFS[name];
      if (d.place !== 'line') continue;
      for (const variant of d.variants || ['']) {
        const p = INFRA.template(name, variant).attr.position.array;
        let n = 0;
        // (the room a vehicle takes: 1.75 m each way from its track's middle, from just over the rail up 4.8 m)
        for (let i = 0; i < p.length; i += 3)
          if (
            p[i + 1] > RT + 0.05 &&
            p[i + 1] < RT + 4.8 &&
            Math.min(Math.abs(p[i + 2] - TZ), Math.abs(p[i + 2] + TZ)) < 1.75
          )
            n++;
        if (n) foul.push(name + ':' + variant + ' ' + n);
      }
    }
    return {
      foul,
      styles: STYLES,
      small: INFRA.DEFS['station-small'].variants,
      plat: INFRA.DEFS['station-platform'].variants,
      city: [
        'station-city',
        'station-wide',
        'station-cross',
        'station-people',
        'station-big',
        'station-hub',
        'station-big-hall',
        'station-hub-hall',
      ].map(n => INFRA.DEFS[n].variants),
      rooms: STYLES.map(k => {
        // a station's windows are rooms: lit by night by their own chance
        const t = INFRA.template('station-small', k),
          kit = t.attr.kit.array;
        let n = 0;
        for (let i = 0; i < kit.length; i += 4)
          if (kit[i] % 16 === KIND.glass && Math.round(kit[i + 2]) === GLASS.room) n++;
        return n;
      }),
    };
  });
  expect(r.foul).toEqual([]);
  expect(r.styles.length).toBeGreaterThan(10);
  expect(r.small).toEqual(r.styles);
  expect(r.plat).toEqual(r.styles);
  for (const v of r.city) expect(v).toEqual(r.styles);
  // (at least three windows a station)
  for (const n of r.rooms) expect(n).toBeGreaterThanOrEqual(12);
});

test('a city’s station: its units join, people are laid over a platform and come and go, the canopy can be taken away', async ({
  wp,
}) => {
  await wp.boot({
    page: 'models.html',
    query:
      'm=none&i=station-cross:northern,station-city:northern,station-wide:northern,.station-people:northern&hour=12',
  });
  const r = await wp.eval(() => {
    // (a buffer stop at every end of its tracks beside them)
    const [cross, city, wide, people] = SHOW.things.filter(t => !t.auto),
      bones = (t, re) =>
        t.mesh.userData.tpl.bones
          .map((b, i) => (re.test(b.name) ? t.mesh.userData.bones[i].sx : null))
          .filter(v => v !== null),
      at = (crowd, canopy) => {
        SHOW.crowd = crowd;
        SHOW.canopy = canopy;
        __t.sim(0.1);
        return { people: bones(people, /^people/), roof: bones(wide, /^canopy/).concat(bones(city, /^canopy/)) };
      };
    __t.sim(0.1);
    return {
      x: [cross, city, wide, people].map(t => t.mesh.position.x),
      lens: [cross, city, wide].map(t => t.len),
      full: at(1, 1),
      few: at(0.2, 1),
      none: at(0, 0),
    };
  });
  for (let i = 0; i < 2; i++) expect(r.x[i + 1] - r.x[i]).toBeCloseTo((r.lens[i] + r.lens[i + 1]) / 2, 5);
  // the people stand where the platform unit before them does
  expect(r.x[3]).toBe(r.x[2]);
  expect(r.full).toEqual({ people: [1, 1, 1], roof: [1, 1] });
  expect(r.few.people).toEqual([1, 0, 0]);
  expect(r.none).toEqual({ people: [0, 0, 0], roof: [0, 0] });
});

test('a great station: the roof’s ends are closed where its row of units ends, and nowhere between', async ({ wp }) => {
  await wp.boot({
    page: 'models.html',
    query:
      'm=none&i=station-big-hall:northern,station-big:northern,station-big-hall:northern,station-hub:chinese&hour=12',
  });
  const r = await wp.eval(() => {
    __t.sim(0.1);
    return SHOW.things.map(t => ({
      end: t.st.end,
      screens: t.mesh.userData.tpl.bones
        .map((b, i) => (/^end/.test(b.name) ? b.name + t.mesh.userData.bones[i].sx : ''))
        .filter(Boolean),
      tris: t.tris,
    }));
  });
  // three units of one style in a row: the first closes its west end, the last its east; the middle neither
  expect(r.map(t => t.end)).toEqual(['w', '', 'e', 'we']);
  expect(r[0].screens).toEqual(['endW1', 'endE0']);
  expect(r[1].screens).toEqual(['endW0', 'endE0']);
  expect(r[2].screens).toEqual(['endW0', 'endE1']);
  // (a flat roof has no screens)
  expect(r[3].screens).toEqual([]);
  expect(r[1].tris).toBeGreaterThan(4000);
});

test('the railway places: every cargo has its terminal, what loads moves with the work, the border and the jacks', async ({
  wp,
}) => {
  await wp.boot({
    page: 'models.html',
    query:
      'm=none&i=freight-container,freight-grain:silo,freight-oil,freight-goods:yard,border-post,gauge-shed:jacks,gauge-shed:jacks,yard-hump:8,yard-tracks:8,depot-shed:round&work=0&lift=0&open=0&turn=0',
  });
  const r = await wp.eval(() => {
    const [crane, grain, oil, yard, border, g1, g2, hump, bowl, round] = SHOW.things,
      bone = (t, name) => t.mesh.userData.bones[t.mesh.userData.tpl.bones.findIndex(b => b.name === name)],
      snap = () => ({
        box: bone(crane, 'box').sx,
        top: bone(crane, 'top').sx,
        trolley: bone(crane, 'trolley').z,
        craneX: bone(crane, 'crane').x,
        hoist: bone(crane, 'hoist').y,
        rope: bone(crane, 'rope').sy,
        spout: bone(grain, 'spout').sy,
        arms: bone(oil, 'arms').rx,
        hook: bone(yard, 'hook').y,
        load: bone(yard, 'load').sx,
        boom: bone(border, 'boom').rx,
        lamps: border.mesh.userData.kitL.toArray(),
        flags: !!border.flags && border.flags.mesh.visible,
        near: [bone(g1, 'near').y, bone(g1, 'near').sz, bone(g1, 'mid').y],
        ends: [g1, g2].map(t => [bone(t, 'endW').sx, bone(t, 'endE').sx]),
        table: bone(round, 'table').ry,
      }),
      out = { rest: snap() };
    SHOW.work = 0.2;
    __t.sim(0.1);
    out.lifting = snap();
    SHOW.work = 2.5;
    SHOW.lift = 1;
    SHOW.open = 1;
    __t.sim(3);
    out.over = snap();
    SHOW.work = 2.64;
    __t.sim(0.1);
    out.down = snap();
    out.groups = {};
    for (const n of INFRA.names()) {
      const g = INFRA.DEFS[n].group;
      if (['freight', 'yard', 'depot', 'border'].includes(g)) (out.groups[g] = out.groups[g] || []).push(n);
    }
    // the yard's units and the hall's stand end to end
    out.joined = [
      [hump, bowl],
      [g1, g2],
    ].map(([a, b]) => b.mesh.position.x - b.len / 2 - (a.mesh.position.x + a.len / 2));
    out.offices = INFRA.DEFS['yard-office'].variants.length - STYLES.length;
    return out;
  });
  expect(r.groups.freight.sort()).toEqual(
    ['container', 'grain', 'coal', 'oil', 'timber', 'cars', 'goods'].map(k => 'freight-' + k).sort()
  );
  // (a station's throat and a wagon with the yard's three)
  expect(r.groups.yard.length).toBe(5);
  expect(r.groups.depot.length).toBe(5);
  expect(r.groups.border.sort()).toEqual([
    'border-guard',
    'border-land',
    'border-open',
    'border-post',
    'gauge-shed',
    'gauge-tug',
  ]);
  // (an office for every style)
  expect(r.offices).toBe(0);
  for (const d of r.joined) expect(Math.abs(d)).toBeLessThan(0.01);
  // at rest: the container on its stack, nothing let down, the barrier across the line and its lamp red
  expect([r.rest.box, r.rest.top, r.rest.trolley, r.rest.hoist]).toEqual([0, 1, 0, -0]);
  expect(r.rest.spout).toBe(1);
  expect(r.rest.arms).toBe(0);
  expect(r.rest.boom).toBeCloseTo(Math.PI / 2, 5);
  expect(r.rest.lamps[2]).toBe(1);
  expect(r.rest.near).toEqual([0, 1, 0]);
  // taken off the stack: it hangs from the spreader, which is on its way up; the spouts and the arms are down
  expect([r.lifting.box, r.lifting.top]).toEqual([1, 0]);
  expect(r.lifting.hoist).toBeLessThan(-0.5);
  expect(r.lifting.rope).toBeGreaterThan(1.1);
  expect(r.lifting.spout).toBeGreaterThan(1.9);
  expect(r.lifting.arms).toBeGreaterThan(0.4);
  expect(r.lifting.load).toBe(1);
  // over the train (the third cycle: the crane has run along to another wagon), then down onto it
  expect(r.over.trolley).toBeGreaterThan(20);
  expect(Math.abs(r.over.craneX)).toBeGreaterThan(10);
  expect(r.over.hoist).toBeCloseTo(0, 5);
  expect(r.down.hoist).toBeLessThan(-8);
  expect(r.down.box).toBe(0);
  expect(r.down.hook).toBeLessThan(-1.5);
  // the border is open, the flags fly, the jacks have come in under the train and lifted, the table has turned
  expect(r.over.boom).toBeCloseTo(0, 5);
  expect(r.over.lamps[0]).toBe(1);
  expect(r.over.flags).toBe(true);
  expect(r.over.near[0]).toBeCloseTo(1.7, 5);
  expect(r.over.near[1]).toBeCloseTo(1.8, 5);
  expect(r.over.near[2]).toBeCloseTo(1.7, 5);
  expect(r.over.ends).toEqual([
    [1, 0],
    [0, 1],
  ]);
  expect(r.rest.table).toBeCloseTo(0.35, 5);
  expect(r.over.table).toBe(0);
});

test('what a town is built of: nine kinds in every style, a style’s own over them, each within its budget, lit windows', async ({
  wp,
}) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=town-russian:house-a' });
  const r = await wp.eval(() =>
    STYLES.map(k => {
      const d = INFRA.DEFS['town-' + k];
      return {
        k,
        variants: d.variants.filter(v => !(TOWN.MORE[k] || []).includes(v)),
        more: d.variants.length - TOWN.KINDS.length - (TOWN.MORE[k] || []).length,
        liveries: Object.keys(d.liveries).length,
        kinds: d.variants.map(v => {
          const t = INFRA.template('town-' + k, v),
            kit = t.attr.kit.array;
          let rooms = 0;
          for (let i = 0; i < kit.length; i += 4)
            if (kit[i] % 16 === KIND.glass && Math.round(kit[i + 2]) === GLASS.room) rooms++;
          return { v, tris: t.tris, budget: TOWN.BUDGET[v.split('-')[0]], rooms, top: t.max[1], slots: t.slots };
        }),
      };
    })
  );
  expect(r.length).toBeGreaterThan(10);
  for (const s of r) {
    expect(s.more).toBe(0);
    expect(s.variants).toEqual([
      'house-a',
      'house-b',
      'house-c',
      'block-low',
      'block-mid',
      'block-high',
      'shop',
      'landmark',
      'tower',
    ]);
    expect(s.liveries).toBe(4);
    const top = {};
    for (const m of s.kinds) {
      expect(m.tris, s.k + ' ' + m.v).toBeLessThanOrEqual(m.budget);
      top[m.v] = m.top;
      // a home has windows that light; a tower hundreds
      if (m.v !== 'landmark' && !(s.k === 'african' && m.v === 'house-b'))
        expect(m.rooms, s.k + ' ' + m.v).toBeGreaterThanOrEqual(12);
    }
    // the kinds rise in order: a house under a low block under a mid one under a high one under the tower
    expect(top['house-a']).toBeLessThan(top['block-mid']);
    expect(top['block-low']).toBeLessThan(top['block-mid']);
    expect(top['block-mid']).toBeLessThan(top['block-high']);
    expect(top['block-high']).toBeLessThan(top.tower);
  }
});

test('a yard is a row of modules: 4 to 16 tracks, and a track with nothing to run on into gets a buffer stop', async ({
  wp,
}) => {
  const count = async q => {
    await wp.boot({ page: 'models.html', query: 'm=none&i=' + q });
    return wp.eval(() => {
      const auto = SHOW.things.filter(t => t.auto);
      return {
        n: auto.length,
        z: [...new Set(auto.map(t => Math.round(t.mesh.position.z * 10) / 10))].sort((a, b) => b - a),
        faces: [...new Set(auto.map(t => Math.round(Math.cos(t.mesh.rotation.y))))].sort(),
        variants: INFRA.DEFS['yard-tracks'].variants,
      };
    });
  };
  // a whole yard: every track runs from the line and back into it
  for (const n of [4, 8, 12, 16])
    expect(
      (await count(`yard-throat:in-${n},yard-tracks:${n},yard-throat:neck-${n},yard-hump:${n},yard-throat:out-${n}`)).n
    ).toBe(0);
  // open at the west; a depot takes six of the eight and passes two on, the fuelling point ends them
  const r = await count('yard-tracks:8,depot-shed:shed,depot-fuel');
  expect(r.variants).toEqual(['4', '8', '12', '16']);
  expect(r.n).toBe(8 + 2 + 2);
  expect(r.faces).toEqual([-1, 1]);
  expect(r.z.slice(0, 2)).toEqual([-11.6, -16.2]);
  // a wider yard before a roundhouse: all but the one track to the table end
  expect((await count('yard-throat:in-12,depot-shed:round')).n).toBe(11);
});

test('the land kit: a turbine turns, a pumpjack nods, a crane slews; vehicles, boats and works are in the register', async ({
  wp,
}) => {
  await wp.boot({ page: 'models.html', query: 'm=none&i=works-turbine,works-pumpjack,port-crane,car-bus,boat-ship' });
  const r = await wp.eval(() => {
    const [turbine, jack, crane] = SHOW.things,
      bone = (t, name) => t.mesh.userData.bones[t.mesh.userData.tpl.bones.findIndex(b => b.name === name)],
      snap = () => [bone(turbine, 'rotor').rz, bone(jack, 'beam').rz, bone(jack, 'crank').rz, bone(crane, 'slew').ry],
      a = snap();
    __t.sim(2);
    const b = snap(),
      groups = {};
    for (const n of INFRA.names()) groups[INFRA.DEFS[n].group] = (groups[INFRA.DEFS[n].group] || 0) + 1;
    return { a, b, groups, fleets: Object.keys(ROADS.FLEET).sort(), styles: [...STYLES].sort() };
  });
  for (let k = 0; k < 4; k++) expect(Math.abs(r.b[k] - r.a[k])).toBeGreaterThan(0.01);
  expect(Math.abs(r.b[1])).toBeLessThan(0.3);
  expect(r.groups.flora).toBeGreaterThanOrEqual(12);
  expect(r.groups.road).toBe(18);
  expect(r.groups.works).toBe(7);
  expect(r.groups.fauna).toBe(11);
  expect(r.groups.sky).toBe(3);
  expect(r.groups.water).toBe(5);
  expect(r.groups.port).toBe(10);
  // every style has its fleet
  expect(r.fleets).toEqual(r.styles);
});

/* (the user, 2026-12-30: by night the doors alone shone in a dark bus) */
test('a bus’s windows and doors are lit together; no floodlight falls on the hill under a landmark', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=none' });
  const r = await wp.eval(() => {
    const faces = name => {
        const a = INFRA.template(name).attr.kit.array,
          out = [];
        for (let i = 0; i < a.length; i += 4) out.push([Math.round(a[i]) % 16, a[i + 1], a[i + 2]]);
        return out;
      },
      panes = name =>
        new Set(faces(name).flatMap(([k, n, b]) => (k === KIND.glass && b === GLASS.room ? [n] : []))).size,
      hill = name => faces(name).filter(([k, , b]) => k === KIND.paint && b === -1).length / faces(name).length;
    return {
      bus: panes('car-bus'),
      decker: panes('car-decker'),
      rio: hill('landmark-redeemer'),
      eiffel: hill('landmark-eiffel'),
    };
  });
  expect(r).toMatchObject({ bus: 1, decker: 1, eiffel: 0 });
  expect(r.rio).toBeGreaterThan(0.1);
  expect(r.rio).toBeLessThan(0.95);
});
