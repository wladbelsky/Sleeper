// The models (stage 2): every vehicle the register knows, with every cargo — its budget, its geometry (numbers,
// normals, faces wound outward), its envelope, the same build twice; one mesh a vehicle, no geometry for a second one
// of a kind, no shader after the first frame; what moves moves; the windows light up at night
const { test, expect } = require('./support/harness');

/* triangles after the merge: MODELS.md §2 */
const BUDGET = { loco: 8000, pass: 5000, freight: 4500, special: 6000 };
/* the gauge's envelope, m: half-width, height (what is bound to a bone — a pantograph up — is not counted) */
const ENVELOPE = {
  soviet: [1.7, 5.3],
  european: [1.62, 4.7],
  american: [1.65, 6.2],
  asian: [1.7, 4.8],
  indian: [1.72, 4.7],
  special: [1.72, 5.5],
};

test('every vehicle: budget, clean geometry, faces wound outward, inside its envelope, the same twice', async ({
  wp,
}) => {
  await wp.boot({ page: 'models.html', query: 'm=sov-sleeper' });
  const all = await wp.eval(() => {
    const out = [];
    for (const name of STOCK.names()) {
      const d = STOCK.DEFS[name];
      for (const cargo of d.cargo || ['']) {
        const t = STOCK.template(name, cargo),
          t2 = STOCK.template(name, cargo, true),
          p = t.attr.position.array,
          n = t.attr.normal.array,
          k = t.attr.kit.array,
          ix = t.index.array;
        let bad = 0,
          inward = 0,
          flat = 0,
          hw = 0,
          top = 0,
          low = Infinity,
          same = t.verts === t2.verts && t.tris === t2.tris;
        for (let i = 0; i < p.length; i++) {
          if (!Number.isFinite(p[i]) || !Number.isFinite(n[i])) bad++;
          if (same && p[i] !== t2.attr.position.array[i]) same = false;
        }
        for (let i = 0; i < t.verts; i++) {
          const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
          if (Math.abs(l - 1) > 0.01) bad++;
          if (Math.floor(k[i * 4] / 16) === 0) {
            hw = Math.max(hw, Math.abs(p[i * 3 + 2]));
            top = Math.max(top, p[i * 3 + 1]);
            low = Math.min(low, p[i * 3 + 1]);
          }
        }
        for (let f = 0; f < ix.length; f += 3) {
          const [a, b, c] = [ix[f] * 3, ix[f + 1] * 3, ix[f + 2] * 3],
            u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
            v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]],
            fx = u[1] * v[2] - u[2] * v[1],
            fy = u[2] * v[0] - u[0] * v[2],
            fz = u[0] * v[1] - u[1] * v[0],
            area = Math.hypot(fx, fy, fz) / 2;
          if (area < 5e-9) {
            flat++;
            continue;
          }
          const dot =
            fx * (n[a] + n[b] + n[c]) + fy * (n[a + 1] + n[b + 1] + n[c + 1]) + fz * (n[a + 2] + n[b + 2] + n[c + 2]);
          if (dot <= 0) inward++;
        }
        out.push({
          id: name + (cargo ? ':' + cargo : ''),
          kind: d.kind,
          theme: d.theme,
          tris: t.tris,
          verts: t.verts,
          bones: t.bones.length,
          bad,
          inward,
          flat,
          hw,
          top,
          low,
          same,
          couplers: t.meta.couplers,
          bogies: t.meta.bogies,
          max: t.max,
          min: t.min,
        });
      }
    }
    return out;
  });
  expect(all.length).toBeGreaterThan(10);
  for (const m of all) {
    expect(m.tris, m.id + ' triangles').toBeLessThanOrEqual(BUDGET[m.kind]);
    expect(m.tris, m.id + ' is not a stand-in').toBeGreaterThan(1500);
    expect(m.bad, m.id + ' numbers and unit normals').toBe(0);
    expect(m.inward, m.id + ' faces wound against their normals').toBe(0);
    expect(m.flat, m.id + ' triangles of no area').toBe(0);
    expect(m.same, m.id + ' builds the same twice').toBe(true);
    expect(m.bones).toBeLessThanOrEqual(16);
    const [hw, top] = ENVELOPE[m.theme];
    expect(m.hw, m.id + ' half-width').toBeLessThanOrEqual(hw);
    expect(m.top, m.id + ' height').toBeLessThanOrEqual(top);
    expect(m.low, m.id + ' nothing under the rail top').toBeGreaterThanOrEqual(-0.001);
    // the couplers reach past everything else, the same at both ends; the bogies stand under the body
    expect(m.couplers[1]).toBeCloseTo(-m.couplers[0], 5);
    expect(m.couplers[1]).toBeGreaterThan(m.max[0] - 0.2);
    expect(Math.max(...m.bogies.map(Math.abs))).toBeLessThan(m.couplers[1] - 1.5);
  }
});

test('one mesh a vehicle; a second of a kind makes no geometry, a new livery only its colours, nothing compiles', async ({
  wp,
}) => {
  await wp.boot({ page: 'models.html', query: 'm=sov-electric,sov-sleeper,sov-gondola,sov-flat:logs&hour=12' });
  const r = await wp.eval(() => {
    __t.render();
    const meshes = [];
    SHOW.row.group.traverse(o => o.isMesh && meshes.push(o));
    const own = meshes.filter(m => m.parent === SHOW.row.group).length;
    // (the draws are the vehicles' alone: the lamp at the tail is in the frame with four of them, not with eight)
    const bare = () => ((SHOW.row.lamp.visible = false), __t.render());
    bare();
    const g0 = renderer.info.memory.geometries,
      p0 = renderer.info.memory.programs,
      d0 = renderer.info.render.drawCalls,
      buffers = Object.keys(meshes[0].geometry.attributes).length;
    // the same four again, behind them
    SHOW.spec += ',sov-electric,sov-sleeper,sov-gondola,sov-flat:logs';
    SHOW.build();
    bare();
    const g1 = renderer.info.memory.geometries,
      p1 = renderer.info.memory.programs,
      d1 = renderer.info.render.drawCalls;
    // and in other liveries, another cargo
    SHOW.spec = 'sov-electric@blue,sov-sleeper@maroon,sov-gondola:ore@brown,sov-flat:pipes@grey';
    SHOW.build();
    __t.render();
    const a = SHOW.row.vehicles[0].mesh.geometry,
      b = STOCK.make('sov-electric', { livery: 'green' }).mesh.geometry;
    return {
      meshes: own,
      all: meshes.length,
      buffers,
      geo: g1 - g0,
      prog: [p1 - p0, renderer.info.memory.programs - p0],
      draws: d1 - d0,
      shared: a.attributes.position === b.attributes.position && a.attributes.kitc !== b.attributes.kitc,
    };
  });
  expect(r.meshes).toBe(4);
  // (and the red lamp hung on the last wagon: one a train)
  expect(r.all).toBe(5);
  expect(r.buffers).toBeLessThanOrEqual(8);
  expect(r.geo).toBe(0);
  expect(r.prog).toEqual([0, 0]);
  // four more vehicles: four more draws in the scene pass and four in the shadow pass at most
  expect(r.draws).toBeGreaterThanOrEqual(4);
  expect(r.draws).toBeLessThanOrEqual(8);
  expect(r.shared).toBe(true);
});

test('what moves moves: doors, the pantograph, a load, the wheels, the lamps of a train', async ({ wp }) => {
  await wp.boot({ page: 'models.html', query: 'm=sov-electric,sov-sleeper,sov-gondola,sov-flat:c20x2&hour=12' });
  const r = await wp.eval(() => {
    const [loco, car, gon, flat] = SHOW.row.vehicles,
      snap = v => Array.from(v.mesh.userData.kitB),
      diff = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0),
      rest = [loco, car, gon, flat].map(snap);
    __t.sim(1);
    const still = [loco, car, gon, flat].map((v, i) => diff(rest[i], snap(v)));
    SHOW.doorsTo = 1;
    SHOW.pantoTo = 0;
    SHOW.loadTo = 0;
    SHOW.st.v = 20;
    __t.sim(6);
    __t.render();
    return {
      still,
      moved: [loco, car, gon, flat].map((v, i) => diff(rest[i], snap(v))),
      rolled: [loco, car].map(v => v.mesh.userData.kitA.x),
      head: loco.mesh.userData.kitL.toArray(),
      mid: car.mesh.userData.kitL.toArray(),
      tail: flat.mesh.userData.kitL.toArray(),
      heapFlat: gon.mesh.userData.bones[1].sy,
      boxGone: flat.mesh.userData.bones[1].sx,
    };
  });
  expect(r.still).toEqual([0, 0, 0, 0]);
  for (const m of r.moved) expect(m).toBeGreaterThan(0.5);
  expect(r.rolled[0]).toBeGreaterThan(100);
  expect(r.rolled[1]).toBeCloseTo(r.rolled[0], 3);
  // white ahead on the locomotive, red behind on the last wagon, nothing in between
  expect(r.head).toEqual([1, 0, 0, 0]);
  expect(r.mid).toEqual([0, 0, 0, 0]);
  expect(r.tail).toEqual([0, 0, 0, 1]);
  expect(r.heapFlat).toBeLessThan(0.01);
  expect(r.boxGone).toBe(0);
});

test('by night the windows are lit and the land is dark', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1280, height: 720 });
  await wp.boot({ page: 'models.html', query: 'm=sov-sleeper,sov-sleeper&hour=23&view=side' });
  const night = await wp.eval(() => {
    __t.render();
    const cv = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }),
      g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(renderer.domElement, 0, 0, 320, 180);
    const b = g.getImageData(0, 0, 320, 180).data;
    let warm = 0,
      dark = 0;
    for (let i = 0; i < b.length; i += 4) {
      if (b[i] > 170 && b[i] > b[i + 2] * 1.3) warm++;
      if (b[i] + b[i + 1] + b[i + 2] < 120) dark++;
    }
    return { warm: warm / (b.length / 4), dark: dark / (b.length / 4) };
  });
  // lit panes are about a hundredth of this frame, most of the rest is night
  expect(night.warm).toBeGreaterThan(0.004);
  expect(night.dark).toBeGreaterThan(0.6);
});
