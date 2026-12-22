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
        });
      }
    }
    return out;
  });
  expect(all.length).toBeGreaterThan(20);
  for (const m of all) {
    expect(m.tris, m.id + ' triangles').toBeLessThanOrEqual(m.budget);
    expect(m.tris, m.id + ' is something').toBeGreaterThan(8);
    expect(m.bad, m.id + ' numbers and unit normals').toBe(0);
    expect(m.inward, m.id + ' faces wound against their normals').toBe(0);
    expect(m.flat, m.id + ' triangles of no area').toBe(0);
    expect(m.same, m.id + ' builds the same twice').toBe(true);
    expect(m.bones).toBeLessThanOrEqual(16);
    expect(m.min[1], m.id + ' nothing under the ground').toBeGreaterThanOrEqual(-0.001);
    // it keeps to the length it says it takes along the line (a signal's ladder, a post's plate: a little over)
    expect(m.max[0] - m.min[0], m.id + ' length').toBeLessThanOrEqual(m.len + 0.6);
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
