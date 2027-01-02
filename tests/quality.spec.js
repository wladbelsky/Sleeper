// js/quality.js: which preset a card gets, what `low` leaves out, the limit of frames, the resolution that follows them
const { test, expect } = require('./support/harness');

test('a card built into the processor gets the low preset, any other the high one', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => ({
    weak: [
      'ANGLE (Intel, Intel(R) UHD Graphics 770 (0x00004680) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'Adreno (TM) 740',
      'Mali-G78',
    ].map(n => QUALITY.weak(n)),
    strong: [
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 7800 XT (0x0000747E) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      '',
    ].map(n => QUALITY.weak(n)),
    low: QUALITY.low,
    samples: PIPE.scene.options.samples,
  }));
  expect(r.weak).toEqual(Array(5).fill(true));
  expect(r.strong).toEqual(Array(4).fill(false));
  expect(r.low).toBe(false);
  expect(r.samples).toBe(4);
});

test('low: no multisampling, plain light and shadows; by day and by night it looks much as high does', async ({
  wp,
}) => {
  test.setTimeout(300000);
  const look = {};
  for (const hour of [13, 23])
    for (const q of ['high', 'low']) {
      await wp.boot({ query: `q=${q}&hour=${hour}&weather=clear&from=Tver,RU` });
      look[q + hour] = await wp.eval(() => {
        __t.sim(1);
        __t.render();
        const W = 48,
          H = 27,
          cv = Object.assign(document.createElement('canvas'), { width: W, height: H }),
          g = cv.getContext('2d');
        g.drawImage(renderer.domElement, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data;
        return { px: [...d], samples: PIPE.scene.options.samples, fps: QUALITY.fps() };
      });
    }
  for (const hour of [13, 23]) {
    const a = look['high' + hour].px,
      b = look['low' + hour].px;
    let off = 0,
      sum = 0;
    for (let i = 0; i < a.length; i++) {
      if (i % 4 === 3) continue;
      off += Math.abs(a[i] - b[i]);
      sum += b[i];
    }
    const n = (a.length * 3) / 4;
    expect(sum / n, 'not a black picture').toBeGreaterThan(hour === 13 ? 40 : 2);
    expect(off / n, 'as high shows it').toBeLessThan(9);
  }
  expect(look.low13.samples).toBe(1);
  expect(look.low13.fps).toBe(30);
  expect(look.high13.fps).toBe(0);
});

test('the limit falls on whole frames of the screen; Wallpaper Engine’s own holds as well', async ({ wp }) => {
  await wp.boot({ query: 'q=low' });
  const r = await wp.eval(() => {
    const run = hz => {
      Object.assign(VSYNC, { last: 0, d: [], hz: 60, due: 0 });
      const at = [];
      for (let i = 0; i < hz * 6; i++) {
        const ms = 1000 + (i * 1000) / hz;
        VSYNC.tick(ms);
        if (!VSYNC.skip(ms)) at.push(ms);
      }
      // (the last two seconds: the rhythm is known by then)
      const l = at.filter(t => t > 5000);
      return l.length / 2;
    };
    const out = [run(60), run(144), run(75)];
    FRAME.fps = 15;
    out.push(run(60));
    FRAME.fps = 0;
    return out;
  });
  expect(Math.abs(r[0] - 30)).toBeLessThan(1);
  expect(r[1]).toBeGreaterThan(27);
  expect(r[1]).toBeLessThan(31.5);
  expect(r[2]).toBeGreaterThan(23);
  expect(Math.abs(r[3] - 15)).toBeLessThan(1);
});

test('on low the resolution goes down when frames come late, and up again when they do not', async ({ wp }) => {
  await wp.boot({ query: 'q=low' });
  const r = await wp.eval(() => {
    const w0 = renderer.domElement.width,
      go = (s, fps) => {
        for (let i = 0; i < s * fps; i++) RES.tick(1 / fps);
      };
    go(8, 30);
    const out = { calm: RES.k };
    go(8, 14);
    out.late = RES.k;
    out.w = renderer.domElement.width / w0;
    go(200, 30);
    out.again = RES.k;
    __t.render();
    return out;
  });
  expect(r.calm).toBe(1);
  expect(r.late).toBeLessThanOrEqual(0.7);
  expect(r.late).toBeGreaterThanOrEqual(0.5);
  expect(r.w).toBeCloseTo(r.late, 1);
  expect(r.again).toBe(1);
});

test('on low, after a slow spell, the resolution comes back on a screen of any rhythm', async ({ wp }) => {
  await wp.boot({ query: 'q=low' });
  const r = await wp.eval(() => {
    const out = {};
    for (const hz of [48, 50, 60, 72, 75, 100, 120, 144, 165, 240]) {
      Object.assign(VSYNC, { last: 0, d: [], hz: 60, due: 0, top: 0 });
      Object.assign(RES, { d: [], t: 0, age: 0, wait: 6, calm: 0, up: -1e9, hz: 60 });
      RES.set(1);
      let ms = 1000,
        last = ms;
      // (`slow`: what a frame takes at least, ms)
      const go = (s, slow) => {
        for (const end = ms + s * 1000; ms < end;) {
          const n = Math.max(1, Math.ceil((slow * hz) / 1000 - 0.01));
          ms += (n * 1000) / hz;
          VSYNC.tick(ms);
          if (VSYNC.skip(ms)) continue;
          RES.tick((ms - last) / 1000);
          last = ms;
        }
      };
      go(20, 0);
      const calm = RES.k;
      go(12, 90);
      const late = RES.k;
      go(400, 0);
      out[hz] = [calm, late < 0.75, RES.k];
    }
    return out;
  });
  for (const hz in r) expect([hz, ...r[hz]]).toEqual([hz, 1, true, 1]);
});

test('the preset is chosen in the settings: the page begins again with it, the train where it was', async ({ wp }) => {
  await wp.boot();
  const page = wp.page;
  await Promise.all([
    page.waitForEvent('load'),
    wp.eval(() => void setTimeout(() => SETTINGS.set('quality', 'low'), 0)),
  ]);
  await page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
  expect(await wp.eval(() => [CFG.quality, QUALITY.low, PIPE.scene.options.samples])).toEqual(['low', true, 1]);
});

test('a kind in several liveries is one draw, and looks as one draw a livery does', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(async () => {
    const d = INFRA.DEFS['car-sedan'],
      t = INFRA.template('car-sedan', (d.variants || [''])[0]),
      l = Object.values(d.liveries).slice(0, 4),
      M = new THREE.Matrix4(),
      cam = new THREE.PerspectiveCamera(30, 2, 1, 200),
      rt = new THREE.RenderTarget(160, 80);
    cam.position.set(12, 14, 34);
    cam.lookAt(12, 0, 0);
    cam.updateMatrixWorld();
    const shot = async meshes => {
      const s = new THREE.Scene();
      s.add(new THREE.HemisphereLight(0xffffff, 0x888888, 3), ...meshes);
      renderer.setRenderTarget(rt);
      renderer.render(s, cam);
      renderer.setRenderTarget(null);
      const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, 160, 80);
      return [...px];
    };
    const one = KIT.many(
        t,
        l.map((q, i) => [q, i === 1 ? 2 : 1])
      ),
      each = l.map((q, i) => KIT.instances(t, q, i === 1 ? 2 : 1));
    // (the second livery twice)
    const at = [0, 1, 1, 2, 3];
    at.forEach((_, i) => one.setMatrixAt(i, M.makeTranslation(i * 6, 0, 0)));
    let k = 0;
    each.forEach(m => {
      for (let i = 0; i < m.count; i++) m.setMatrixAt(i, M.makeTranslation(k++ * 6, 0, 0));
    });
    const a = await shot([one]),
      b = await shot(each);
    let off = 0,
      most = 0,
      lit = 0;
    for (let i = 0; i < a.length; i++) {
      const q = Math.abs(a[i] - b[i]);
      off += q;
      most = Math.max(most, q);
      if (i % 4 < 3 && a[i] > 20) lit++;
    }
    // the town: as many draws as kinds, not as kinds × colours
    const c = CITY.make({ style: 'russian', size: 'city', seed: 5 }, 2, 5),
      set = new Set(),
      n = c.meshes.filter(m => m.isInstancedMesh);
    for (const m of n) set.add(m.userData.tpl);
    const out = {
      off: off / a.length,
      most,
      lit,
      kinds: set.size,
      draws: n.length,
      drive: c.movers.every(q => q.mesh && q.k < q.mesh.count),
    };
    c.dispose();
    return out;
  });
  expect(r.lit).toBeGreaterThan(300);
  expect(r.off).toBeLessThan(0.6);
  // (a car kind has a mesh for those that drive and one for those that stand)
  expect(r.draws).toBeLessThanOrEqual(r.kinds * 2);
  expect(r.drive).toBe(true);
});
