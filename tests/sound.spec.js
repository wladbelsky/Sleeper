// The sounds of the train and of the land in a browser (stage 12, part 4): when what is heard; none in Wallpaper Engine
const { test, expect } = require('./support/harness');

/* 15 s of a hum in place of every recording: the tests' browser reads no mp3 */
function wav(sec = 15, sr = 8000) {
  const n = sec * sr,
    b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin((2 * Math.PI * 200 * i) / sr)), 44 + i * 2);
  return b;
}
async function begin(page, wp, query) {
  const asked = [],
    body = wav();
  await page.route('**/sounds/*.mp3', r => {
    asked.push(r.request().url().split('/').pop().replace('.mp3', ''));
    return r.fulfill({ status: 200, contentType: 'audio/wav', body });
  });
  await wp.boot({ query: query + '&sound=1' });
  await page.waitForTimeout(400);
  expect(asked).toEqual([]);
  await page.mouse.click(400, 500);
  await expect.poll(() => wp.eval(() => SOUND.whole), { timeout: 30000 }).toBe(true);
  return asked;
}

test('at a station, on leaving, under way, coming to a stand: each is heard when it is there', async ({ page, wp }) => {
  test.setTimeout(240000);
  const asked = await begin(page, wp, 'from=Tver,RU&hour=12&month=6&weather=fair&ts=60');
  const all = await wp.eval(() => [...SOUND.LOOPS, ...SOUND.ONCE].sort());
  expect(asked.sort()).toEqual(all);
  for (const n of all)
    expect(require('fs').existsSync(require('path').join(__dirname, '../sounds', n + '.mp3')), n).toBe(true);
  const r = await wp.eval(() => {
    const out = {};
    // (every wheel on a joint is a sound of its own: they are the short ones)
    let n = 0;
    const make = SOUND.ctx.createBufferSource.bind(SOUND.ctx);
    SOUND.ctx.createBufferSource = () => {
      const s = make(),
        start = s.start.bind(s);
      s.start = (...a) => {
        if (s.buffer && s.buffer.duration < 0.35) n++;
        return start(...a);
      };
      return s;
    };
    __t.sim(4);
    out.stand = SOUND.levels();
    out.still = n;
    TRAFFIC.st.wait = 1e9;
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    for (let i = 0; i < 300 && TRAIN.st.v < 0.5; i++) __t.sim(1);
    __t.sim(3);
    out.left = SOUND.log.slice();
    out.slow = SOUND.levels().roll;
    __t.sim(30);
    n = 0;
    const x = TRAIN.st.x;
    __t.sim(20);
    out.fast = SOUND.levels().roll;
    out.knocks = n / (TRAIN.st.x - x);
    out.v = TRAIN.st.v;
    SOUND.log.length = 0;
    for (let i = 0; i < 600 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); i++) __t.sim(1);
    out.phase = JOURNEY.st.phase;
    __t.sim(4);
    out.stop = SOUND.log.slice();
    // … and the same in the small steps of a fast screen
    JOURNEY.go(WORLD.byName('Tver', 'RU').id);
    for (let i = 0; i < 400 && TRAIN.st.v < 12; i++) __t.sim(1);
    for (let i = 0; i < 6000 && TRAIN.st.v > 7.4; i++) __t.sim(0.2);
    SOUND.log.length = 0;
    for (let i = 0; i < 12000 && TRAIN.st.v > 0; i++) step(1 / 144);
    out.fine = SOUND.log.filter(k => k === 'hiss').length;
    out.end = SOUND.levels();
    return out;
  });
  expect(r.stand.station).toBeGreaterThan(0.004);
  expect(r.stand.roll || 0).toBe(0);
  expect(r.still).toBe(0);
  expect(r.left).toContain('door-shut');
  expect(r.left.filter(k => k === 'clank').length).toBeGreaterThan(1);
  expect(r.fast).toBeGreaterThan(r.slow * 3);
  // (a joint each 25 m, a few of them near the ear, two bogies a vehicle, two axles)
  expect(r.knocks).toBeGreaterThan(0.08);
  expect(r.knocks).toBeLessThan(0.8);
  expect(r.phase).toBe('arrived');
  expect(r.stop.filter(k => k.startsWith('groan')).length).toBeGreaterThan(0);
  expect(r.stop.filter(k => k === 'hiss').length).toBeGreaterThan(0);
  expect(r.stop.lastIndexOf('door-open')).toBeGreaterThan(r.stop.lastIndexOf('hiss'));
  // (the brakes' air, and all of it let go as it stands)
  expect(r.fine).toBe(2);
  expect(r.end.roll || 0).toBe(0);
});

test('a warm night has its crickets, a storm rain and thunder after its flash; off by the settings', async ({
  page,
  wp,
}) => {
  await begin(page, wp, 'from=Tver,RU&hour=23.5&month=7&weather=fair');
  const night = await wp.eval(() => {
    __t.sim(3);
    return SOUND.levels();
  });
  expect(night.crickets).toBeGreaterThan(0.01);
  expect(night.rain || 0).toBe(0);
  await page.unroute('**/sounds/*.mp3');
  await begin(page, wp, 'from=Tver,RU&hour=23.5&month=7&weather=storm');
  const r = await wp.eval(() => {
    const out = {};
    let flash = 0;
    for (let i = 0; i < 3600; i++) {
      __t.sim(0.05);
      if (WEATHER.flash > 0.5 && !flash) flash = T;
      const k = SOUND.log.findIndex(q => q.startsWith('thunder'));
      if (k >= 0) {
        out.after = T - flash;
        break;
      }
    }
    out.rain = SOUND.levels().rain;
    __t.props({ sounds: false });
    const n = SOUND.log.length;
    __t.sim(30);
    out.off = SOUND.log.length - n;
    return out;
  });
  expect(r.after).toBeGreaterThan(1);
  expect(r.after).toBeLessThan(6);
  expect(r.rain).toBeGreaterThan(0.05);
  expect(r.off).toBe(0);
});

test('a page opened from the disk has them all, out of a script made of the very files', async ({ page, wp }) => {
  const fs = require('fs'),
    path = require('path'),
    dir = path.join(__dirname, '../sounds'),
    D = new Function(fs.readFileSync(path.join(__dirname, '../js/data/sounds.js'), 'utf8') + ';return DATA_SOUNDS')();
  // (else: python tools/gen_sounds.py)
  expect(Object.keys(D).map(k => k + '.mp3')).toEqual(
    fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.mp3'))
      .sort()
  );
  for (const k in D) expect(D[k] === fs.readFileSync(path.join(dir, k + '.mp3')).toString('base64'), k).toBe(true);
  await wp.boot({ disk: true, query: 'from=Tver,RU&hour=12&month=6&weather=fair&sound=1' });
  // (the tests' browser reads no mp3: a hum for each)
  await wp.eval(() => {
    window.__bytes = [];
    BaseAudioContext.prototype.decodeAudioData = async function (raw) {
      window.__bytes.push(raw.byteLength);
      const b = this.createBuffer(1, 15 * this.sampleRate, this.sampleRate);
      b.getChannelData(0).fill(0.1);
      return b;
    };
  });
  await page.mouse.click(400, 500);
  await expect.poll(() => wp.eval(() => SOUND.whole), { timeout: 30000 }).toBe(true);
  const names = await wp.eval(() => [...SOUND.LOOPS, ...SOUND.ONCE]);
  expect(await wp.eval(() => window.__bytes)).toEqual(names.map(n => fs.statSync(path.join(dir, n + '.mp3')).size));
});

test('in Wallpaper Engine there are none', async ({ page, wp }) => {
  const asked = [];
  page.on('request', q => q.url().includes('/sounds/') && asked.push(q.url()));
  await page.addInitScript(() => {
    window.wallpaperRegisterAudioListener = () => {};
  });
  await wp.boot({ query: 'from=Tver,RU&sound=1' });
  await page.mouse.click(400, 500);
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  expect(await wp.eval(() => SOUND.ctx)).toBe(null);
  const props = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../project.json'), 'utf8'));
  expect(Object.keys(props.general.properties).filter(k => k.startsWith('sound'))).toEqual([]);
});

test('a set that drives itself is heard: its engines without wires, its motors under them', async ({ page, wp }) => {
  test.setTimeout(240000);
  await begin(page, wp, 'from=Tver,RU&hour=12&month=6&weather=fair');
  const r = await wp.eval(() => {
    const heard = (...names) => {
      TRAIN.set({ custom: names.map((name, i) => ({ name, flip: i === names.length - 1 })), auto: false });
      __t.sim(3);
      const { diesel = 0, hum = 0 } = SOUND.levels();
      return [diesel > 0.01, hum > 0.01];
    };
    return {
      european: heard('eur-dmu-end', 'eur-dmu-end'),
      asian: heard('asia-dmu', 'asia-dmu'),
      soviet: heard('sov-dmu-end', 'sov-emu-car', 'sov-dmu-end'),
    };
  });
  expect(r).toEqual({ european: [true, false], asian: [true, false], soviet: [true, false] });
});
