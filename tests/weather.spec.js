// The weather and what only some countries have beside the line (stage 5, part 3)
const { test, expect } = require('./support/harness');

test('it rains as often as the climate says; the same place at the same time has the same weather', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const K = n => BIOME.KOPPEN.indexOf(n),
      run = (k, lat, lon, day, flakes = 0) => {
        let wet = 0,
          fog = 0,
          storm = 0,
          jump = 0,
          last = null;
        const N = 6000,
          bad = [];
        for (let i = 0; i < N; i++) {
          // (far apart: each a weather of its own)
          const w = WEATHER.sky(K(k), lat, lon, i * 5.3 * 86400e3, day, (i * 7) % 24, flakes);
          for (const n in w) if (!(w[n] >= 0 && w[n] < 12)) bad.push([n, w[n]]);
          wet += w.rain > 0;
          fog += w.fog > 0.35;
          storm += w.storm > 0.3;
        }
        // (and a week of it by the quarter of an hour: nothing jumps)
        for (let i = 0; i < 700; i++) {
          const w = WEATHER.sky(K(k), lat, lon, i * 900e3, day, 13, flakes);
          if (last) jump = Math.max(jump, Math.abs(w.cover - last.cover), Math.abs(w.rain - last.rain));
          last = w;
        }
        return { wet: wet / N, says: WEATHER.climate(K(k), lat, day).wet, fog: fog / N, storm: storm / N, jump, bad };
      },
      a = WEATHER.sky(K('Dfb'), 56, 37, 1.7e12, 100, 15),
      b = WEATHER.sky(K('Dfb'), 56, 37, 1.7e12, 100, 15);
    return {
      same: JSON.stringify(a) === JSON.stringify(b),
      sahara: run('BWh', 24, 10, 200),
      moscow: run('Dfb', 56, 37, 15, 1),
      bergen: run('Cfb', 60, 5, 300),
      delhiDry: run('Cwa', 28, 77, 15),
      delhiWet: run('Cwa', 28, 77, 200),
      congo: run('Af', 0, 20, 100),
    };
  });
  expect(r.same).toBe(true);
  for (const k of ['sahara', 'moscow', 'bergen', 'delhiDry', 'delhiWet', 'congo']) {
    expect(r[k].bad, k).toEqual([]);
    expect(Math.abs(r[k].wet - r[k].says), k).toBeLessThan(0.05);
    expect(r[k].jump, k).toBeLessThan(0.35);
  }
  expect(r.sahara.wet).toBeLessThan(0.05);
  expect(r.delhiWet.wet).toBeGreaterThan(3 * r.delhiDry.wet);
  expect(r.congo.storm).toBeGreaterThan(0.05);
  expect(r.moscow.storm).toBe(0); // (no thunder in the snow)
});

test('every kind is shown by what the warm-up made; Siberia has snow for rain; lightning keeps its distance', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&from=Omsk,RU&month=1&ts=1' });
  const r = await wp.eval(() => {
    const out = { words: {}, falls: {}, see: {}, sun: {}, flashes: [] };
    __t.sim(1);
    __t.render();
    const p0 = renderer.info.memory.programs,
      g0 = renderer.info.memory.geometries;
    out.snowy = CLIME.here.S.flakes;
    for (const k of Object.keys(WEATHER.KINDS)) {
      // (as the property would: the review's own parameters do not hold it)
      URLQ.set('weather', k);
      WEATHER.reset();
      __t.sim(2);
      __t.render();
      HUD.update(true);
      out.words[k] = WEATHER.text();
      out.falls[k] = WEATHER.fall.visible;
      out.see[k] = WEATHER.cur.see;
      out.sun[k] = WEATHER.cur.sun;
      if (k === 'rain') out.hud = document.getElementById('sky').textContent;
    }
    URLQ.set('weather', 'storm');
    WEATHER.reset();
    let was = 0;
    for (let i = 0; i < 4000; i++) {
      __t.sim(0.05);
      if (WEATHER.flash > was + 0.3) out.flashes.push(i * 0.05);
      was = WEATHER.flash;
    }
    __t.render();
    out.compiled = renderer.info.memory.programs - p0;
    out.made = renderer.info.memory.geometries - g0;
    return out;
  });
  expect(r.snowy).toBeGreaterThan(0.9);
  expect(r.words).toMatchObject({ clear: 'clear', fair: 'fair', cloudy: 'cloudy', rain: 'snow', fog: 'fog' });
  expect(r.falls).toMatchObject({ clear: false, cloudy: false, rain: true, storm: true, fog: false, dust: false });
  expect(r.see.fog).toBeLessThan(0.1);
  expect(r.see.clear).toBe(1);
  expect(r.sun.rain).toBeLessThan(0.2);
  expect(r.hud).toContain('snow');
  expect(r.flashes.length).toBeGreaterThan(4);
  for (let i = 1; i < r.flashes.length; i++) expect(r.flashes[i] - r.flashes[i - 1]).toBeGreaterThan(7.9);
  expect(r.compiled).toBe(0);
  expect(r.made).toBeLessThan(40);
});

test('the property picks a kind; on its own the weather is the climate’s', async ({ wp }) => {
  await wp.boot({ query: 'from=Omsk,RU&ts=1' });
  const r = await wp.eval(() => {
    const say = v => {
      CFG.weather = v;
      WEATHER.reset();
      __t.sim(1);
      return WEATHER.want;
    };
    const auto = say('auto'),
      P = CLIME.here,
      ms = Date.now();
    return { fog: say('fog').fog, clear: say('clear').cover, auto, k: P.k >= 0, ms };
  });
  expect(r.fog).toBe(0.85);
  expect(r.clear).toBe(0.04);
  expect(r.auto.wind).toBeGreaterThan(0);
});

/* each on a stretch of its own land: laid, on the ground, let go */
test('terraces, oases, camps, mesas, reeds and termites stand where they belong and nowhere else', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&from=Guilin,CN&ts=20&month=7' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      out = {},
      M = new THREE.Matrix4(),
      tag = new Map(
        ['dress-reeds', 'dress-termites', 'tree-date'].flatMap(n => ['a', 'b'].map(v => [INFRA.template(n, v), n]))
      ),
      ride = (a, c, b, d, km, secs, till) => {
        STORE.set('journey.E', null);
        JOURNEY.load(id(a, c));
        JOURNEY.go(id(b, d));
        __t.sim(5);
        // (as the wallpaper makes up a gap: far enough for the scene to be laid anew)
        skip((km / JOURNEY.speed()) * 3600);
        const kinds = {},
          names = {},
          seen = new Set();
        let mesas = 0,
          karst = 0,
          wetFeet = 0,
          reeds = [1e9, -1e9];
        for (let i = 0; i < secs && !(till && kinds[till]); i++) {
          __t.sim(1);
          for (const [col, S] of DRESS.sets)
            for (const m of S) {
              const n = m.visible ? m.count : 0;
              if (col === 'karst') karst = Math.max(karst, n);
              else mesas = Math.max(mesas, n);
            }
          for (const s of COUNTRY.stretches.values()) {
            if (!s.made || seen.has(s.k)) continue;
            seen.add(s.k);
            kinds[s.kind] = (kinds[s.kind] || 0) + 1;
            for (const m of s.made.meshes) {
              if (!m.isInstancedMesh) continue;
              const n = tag.get(m.userData.tpl);
              names[n] = (names[n] || 0) + m.count;
              for (let j = 0; j < m.count; j++) {
                m.getMatrixAt(j, M);
                const h = LAND.height(s.x0 + M.elements[12], M.elements[14]);
                if (n === 'dress-reeds') reeds = [Math.min(reeds[0], h), Math.max(reeds[1], h)];
                else if (h < -4) wetFeet++;
              }
            }
          }
        }
        return { kinds, names, mesas, karst, wetFeet, reeds };
      };
    __t.render();
    const p0 = renderer.info.memory.programs;
    out.china = ride('Guilin', 'CN', 'Liuzhou', 'CN', 40, 260);
    out.arabia = ride('Riyadh', 'SA', 'Buraydah', 'SA', 60, 1600, 'oasis');
    out.steppe = ride('Karagandy', 'KZ', 'Taldykorgan', 'KZ', 200, 900, 'camp');
    out.russia = ride('Tver', 'RU', 'Saint Petersburg', 'RU', 60, 260);
    out.africa = ride('Dodoma', 'TZ', 'Tabora', 'TZ', 60, 200);
    __t.render();
    out.compiled = renderer.info.memory.programs - p0;
    return out;
  });
  const own = ['terraces', 'oasis', 'camp'],
    only = (q, k) => expect(own.filter(n => q.kinds[n])).toEqual(k ? [k] : []);
  only(r.china, 'terraces');
  only(r.arabia, 'oasis');
  only(r.steppe, 'camp');
  only(r.russia, '');
  only(r.africa, '');
  expect(r.arabia.names['tree-date']).toBeGreaterThan(50);
  expect(r.africa.names['dress-termites']).toBeGreaterThan(3);
  expect(r.russia.names['dress-reeds']).toBeGreaterThan(10);
  // (at the water's edge, neither on the meadow nor in the deep)
  expect(r.russia.reeds[0]).toBeGreaterThan(-10);
  expect(r.russia.reeds[1]).toBeLessThan(-8);
  expect(r.china.mesas + r.russia.mesas + r.steppe.mesas).toBe(0);
  // (the towers of the south of China, there alone)
  expect(r.china.karst).toBeGreaterThan(2);
  expect(r.arabia.karst + r.russia.karst + r.steppe.karst + r.africa.karst).toBe(0);
  for (const k of ['china', 'arabia', 'steppe', 'russia', 'africa']) expect(r[k].wetFeet, k).toBe(0);
  expect(r.compiled).toBeLessThanOrEqual(0);
});

test('mesas stand in the American south-west, few at a time, and are let go beyond it', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&hemi=W&from=Albuquerque,US&ts=1&month=6' });
  const r = await wp.eval(() => {
    const all = () => [...DRESS.sets.values()].flat().reduce((n, m) => n + (m.visible ? m.count : 0), 0);
    JOURNEY.go(WORLD.byName('Mesa', 'US').id);
    __t.sim(5);
    JOURNEY.advance((150 / JOURNEY.speed()) * 3600);
    let seen = 0,
      deep = 0;
    for (let i = 0; i < 120; i++) {
      __t.sim(1);
      seen = Math.max(seen, all());
      for (const m of [...DRESS.sets.values()].flat())
        for (let j = 0; j < (m.visible ? m.count : 0); j++) {
          const e = m.instanceMatrix.array,
            o = j * 16;
          if (e[o + 14] > -700 || LAND.height(e[o + 12] + ORIGIN.x, e[o + 14]) < -4) deep++;
        }
    }
    STORE.set('journey.W', null);
    JOURNEY.load(WORLD.byName('Chicago', 'US').id);
    __t.sim(20);
    return { seen, deep, left: all() };
  });
  expect(r.seen).toBeGreaterThan(1);
  expect(r.seen).toBeLessThan(40);
  expect(r.deep).toBe(0);
  expect(r.left).toBe(0);
});

test('twigs before a blurred distance: no black dots run along them', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'hour=20&ts=1&month=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    TRAFFIC.st.wait = 1e9;
    __t.sim(174);
    const out = [],
      c = document.createElement('canvas'),
      own = LENS.set;
    [c.width, c.height] = [renderer.domElement.width, renderer.domElement.height];
    const g = c.getContext('2d', { willReadFrequently: true }),
      frame = () => {
        __t.render();
        g.drawImage(renderer.domElement, 0, 0);
        return g.getImageData(0, 80, c.width, Math.floor(c.height * 0.47)).data;
      };
    for (let k = 0; k < 6; k++) {
      __t.sim(0.1);
      const d = frame();
      // (a bough by night is as dark in itself: the same picture without the blur tells)
      LENS.set = () => LENS.f.value.set(1e5, 0, 0);
      const e = frame();
      LENS.set = own;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] <= 3 && e[i] + e[i + 1] + e[i + 2] > 9) n++;
      out.push(n);
    }
    return out;
  });
  expect(r).toEqual([0, 0, 0, 0, 0, 0]);
});

test('a pixel of the distance that is not a number stays one pixel: the blur makes no hole of it', async ({ wp }) => {
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&weather=clear' });
  const r = await wp.eval(() => {
    const { uniform, vec3, vec4 } = THREE.TSL,
      c = document.createElement('canvas'),
      g = c.getContext('2d', { willReadFrequently: true }),
      no = new THREE.MeshBasicNodeMaterial({ fog: false }),
      m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 1.2),
        new THREE.MeshBasicNodeMaterial({ fog: false, color: 0xff0000 })
      );
    no.fragmentNode = vec4(vec3(uniform(NaN)), 1);
    [c.width, c.height] = [renderer.domElement.width, renderer.domElement.height];
    const eye = CAM.view.position;
    m.scale.setScalar(0.35);
    scene.add(m);
    const frame = on => {
      m.visible = on;
      __t.render();
      g.drawImage(renderer.domElement, 0, 0);
      return g.getImageData(0, 0, c.width, c.height).data;
    };
    // (far beyond what is sharp, where nothing stands before it: a red one there is seen)
    const a = frame(false);
    let red = 0;
    for (let k = 0; k < 40 && red < 10; k++) {
      m.position.set(((k % 10) - 4.5) / 6, 0.6 + Math.floor(k / 10) / 10, 0.5);
      m.position.unproject(CAM.view).sub(eye).setLength(420).add(eye);
      const q = frame(true);
      red = 0;
      for (let i = 0; i < a.length; i += 4) if (q[i] > a[i] + 10) red++;
    }
    scene.remove(m);
    m.material = no;
    scene.add(m);
    const b = frame(true);
    let n = 0,
      most = 0;
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - b[i + k])));
      if (d > 6) n++;
      most = Math.max(most, d);
    }
    scene.remove(m);
    return { n, most, red, blur: LENS.f.value.z };
  });
  expect(r.red).toBeGreaterThanOrEqual(10);
  expect(r.blur).toBeGreaterThan(0.5);
  // (itself, a few pixels: a guess from those round it)
  expect(r.n).toBeLessThan(r.red * 2);
});

test('snow lies on a meadow whichever way its numbers are rounded, and not on a road', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&ts=1&month=1&from=Tver,RU' });
  const r = await wp.eval(() => {
    // (a value a pixel gets interpolated may be a hair off the one that was written)
    const m = KIT.instances(INFRA.template('field', 'hay'), {}, 1),
      kit = m.geometry.attributes.kit,
      c = document.createElement('canvas'),
      g = c.getContext('2d', { willReadFrequently: true }),
      p = new THREE.Vector3(),
      out = [];
    [c.width, c.height] = [renderer.domElement.width, renderer.domElement.height];
    m.setMatrixAt(0, new THREE.Matrix4());
    m.position.set(CAM.view.position.x, 12, 20);
    scene.add(m);
    const own = Float32Array.from(kit.array);
    for (const by of [0, -1e-6, 1e-6]) {
      for (let i = 0; i < kit.count; i++) if (own[i * 4 + 3] > 0) kit.setW(i, own[i * 4 + 3] + by);
      kit.needsUpdate = true;
      __t.render();
      g.drawImage(renderer.domElement, 0, 0);
      p.set(m.position.x + 4, 12.12, 12).project(CAM.view);
      const d = g.getImageData(((p.x + 1) / 2) * c.width, ((1 - p.y) / 2) * c.height, 8, 4).data;
      let green = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i + 2] * 1.15) green++;
      out.push(green);
    }
    scene.remove(m);
    return { snow: KIT.U.snow.value, out };
  });
  expect(r).toEqual({ snow: 1, out: [0, 0, 0] });
});

test('how warm it is: as it is there in January and in July, by day and by night; no snow in the warm, no rain in a frost', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const out = { off: [], swing: [], bad: [], jump: 0 },
      // (the mean of January, of July)
      REAL = {
        'Moscow,RU': [-6.5, 19],
        'London,GB': [5.5, 19],
        'Madrid,ES': [6.5, 25.5],
        'Rome,IT': [8, 25],
        'Oslo,NO': [-4, 17],
        'Cairo,EG': [14, 28.5],
        'Lagos,NG': [27.5, 25.5],
        'Delhi,IN': [14, 31],
        'Beijing,CN': [-3, 27],
        'Tokyo,JP': [5, 26],
        'Harbin,CN': [-18, 23],
        'Yakutsk,RU': [-38, 19],
        'Novosibirsk,RU': [-17, 19.5],
        'Sydney,AU': [23, 12.5],
        'Cape Town,ZA': [21, 12.5],
        'Singapore,SG': [26.5, 28],
        // (by a cold sea, or a mild one)
        'Lima,PE': [23, 17],
        'Antofagasta,CL': [20, 14],
        'Dakar,SN': [21.5, 27],
        'Anchorage,US': [-8, 15],
        'Petropavlovsk-Kamchatsky,RU': [-7, 12],
        'Jeddah,SA': [23.5, 33],
      },
      temp = (c, day, hour, w, snow, ms = 1.75e12) => {
        const e = WORLD.adj[c.id][0],
          q = BIOME.at(WORLD.route(c.id, e.a === c.id ? e.b : e.a), 0);
        return WEATHER.degrees(q.k, c.lat, c.lon, q.elev, ms, day, hour, w, snow, q.wet);
      };
    for (const k in REAL) {
      const c = WORLD.byName(...k.split(','));
      for (const [i, day] of [15, 196].entries()) {
        let s = 0;
        const N = 40;
        for (let n = 0; n < N; n++)
          s += temp(c, day, (n * 5) % 24, { cover: 0.4, rain: 0, flakes: 0, dust: 0 }, 0, 1.7e12 + n * 3.1e9);
        if (Math.abs(s / N - REAL[k][i]) > 6.5) out.off.push([k, day, Math.round(s / N), REAL[k][i]].join());
      }
      const w = { cover: 0, rain: 0, flakes: 0, dust: 0 };
      if (!(temp(c, 196, 15, w, 0) > temp(c, 196, 4, w, 0) + 3)) out.swing.push(k);
      if (temp(c, 15, 12, { ...w, rain: 1, flakes: 1 }, 1) > 0) out.bad.push('snow ' + k);
      if (temp(c, 15, 4, { ...w, rain: 1 }, 0) < 1) out.bad.push('rain ' + k);
    }
    for (let h = 0; h < 48; h += 0.25) {
      const c = WORLD.byName('Moscow', 'RU'),
        a = temp(c, 100, h % 24, { cover: 0.3, rain: 0, flakes: 0, dust: 0 }, 0, 1.7e12 + h * 3.6e6),
        b = temp(c, 100, (h + 0.25) % 24, { cover: 0.3, rain: 0, flakes: 0, dust: 0 }, 0, 1.7e12 + (h + 0.25) * 3.6e6);
      out.jump = Math.max(out.jump, Math.abs(a - b));
    }
    return out;
  });
  expect(r.off).toEqual([]);
  expect(r.swing).toEqual([]);
  expect(r.bad).toEqual([]);
  expect(r.jump).toBeLessThan(0.8);
});

test('snow is laid over the blurred distance, not blurred with it; nothing of it is left when it stops', async ({
  wp,
}) => {
  await wp.boot({ query: 'weather=rain&hour=12&ts=1&month=1&from=Tver,RU' });
  const r = await wp.eval(() => {
    __t.sim(2);
    const c = document.createElement('canvas'),
      g = c.getContext('2d', { willReadFrequently: true });
    [c.width, c.height] = [renderer.domElement.width, renderer.domElement.height];
    // flakes over the distance, the upper third: what is brighter with them than without
    const look = () => {
        __t.render();
        g.drawImage(renderer.domElement, 0, 0);
        return g.getImageData(0, 0, c.width, Math.floor(c.height * 0.33)).data;
      },
      flakes = () => {
        const a = look();
        WEATHER.fall.visible = false;
        const b = look(),
          again = look();
        WEATHER.fall.visible = true;
        let n = 0,
          left = 0;
        for (let i = 1; i < a.length; i += 4) {
          if (a[i] > b[i] + 14) n++;
          if (Math.abs(b[i] - again[i]) > 3) left++;
        }
        return [n, left];
      };
    const own = LENS.set,
      out = { snow: WEATHER.fall.visible && WEATHER.cur.flakes, soft: flakes() };
    LENS.set = () => LENS.f.value.set(1e5, 0, 0);
    out.sharp = flakes();
    LENS.set = own;
    return out;
  });
  expect(r.snow).toBeGreaterThan(0.5);
  expect(r.sharp[0]).toBeGreaterThan(300);
  expect(Math.abs(r.soft[0] / r.sharp[0] - 1)).toBeLessThan(0.15);
  expect([r.soft[1], r.sharp[1]], 'the frame after the last flake is empty').toEqual([0, 0]);
});

test('rain falls in all of the picture: from twice as far off, on an upright phone, on a wide screen', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'weather=rain&hour=12&from=Tver,RU' });
  for (const [zoom, width, height] of [
    [50, 1280, 720],
    [100, 390, 844],
    [100, 1920, 540],
  ]) {
    await page.setViewportSize({ width, height });
    const r = await wp.eval(zoom => {
      CFG.zoom = zoom;
      resize();
      __t.sim(4);
      const c = document.createElement('canvas'),
        [W, H] = [(c.width = renderer.domElement.width), (c.height = renderer.domElement.height)],
        g = c.getContext('2d', { willReadFrequently: true }),
        look = () => {
          __t.render();
          g.drawImage(renderer.domElement, 0, 0);
          return g.getImageData(0, 0, W, H).data;
        },
        a = look();
      WEATHER.fall.visible = false;
      look();
      const b = look(),
        col = Array(12).fill(0),
        row = Array(6).fill(0);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (Math.abs(a[(y * W + x) * 4] - b[(y * W + x) * 4]) > 4) {
            col[Math.floor((x / W) * 12)]++;
            row[Math.floor((y / H) * 6)]++;
          }
      return Math.min(...col, ...row);
    }, zoom);
    expect([width, height, zoom, r > 60]).toEqual([width, height, zoom, true]);
  }
});
