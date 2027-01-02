// The radio of a browser (stage 12, part 3): what comes next, the decks, its switch; nothing of it in Wallpaper Engine
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('./support/harness');

/* 40 s of a quiet beat, 8 kHz, as a file of its own: the tracks themselves run for minutes */
function wav(sec = 40, sr = 8000) {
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
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    b.writeInt16LE(Math.round(14000 * Math.sin(2 * Math.PI * 70 * t) * Math.exp(-((t * 1.5) % 1) * 5)), 44 + i * 2);
  }
  return b;
}
const files = async (page, body, asked) =>
  page.route('**/music/*.mp3', r => {
    asked.push(r.request().url().split('/').pop());
    return r.fulfill({ status: 200, contentType: 'audio/wav', body });
  });

test('music/ holds the tracks js/music.js names, no more and no less', () => {
  const root = path.resolve(__dirname, '..'),
    src = fs.readFileSync(path.join(root, 'js/music.js'), 'utf8'),
    table = src.slice(src.indexOf('const TITLES = {'), src.indexOf('const LIST =')),
    named = [...table.matchAll(/^\s+'([\w-]+)':/gm)].map(m => m[1] + '.mp3').sort(),
    there = fs.readdirSync(path.join(root, 'music')).sort();
  expect(named.length).toBeGreaterThan(50);
  expect(there).toEqual(named);
  // (an mp3 begins with its tag or with a frame: never a page of text in its place)
  const bad = there.filter(f => {
    const b = fs.readFileSync(path.join(root, 'music', f));
    return b.length < 5e5 || !(b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && b[1] >= 0xe0));
  });
  expect(bad).toEqual([]);
});
test('what comes next: of the place, the sun and the season; none soon again', async ({ wp }) => {
  await wp.boot({ query: 'from=default' });
  const r = await wp.eval(() => {
    const day = { el: 40, rising: false, winter: false, newyear: false },
      night = { ...day, el: -30 },
      out = { styles: [], empty: [], wrong: [], soon: 0, few: [], only: {} };
    // (every style of a town has its region)
    for (const s of STYLES) if (!MUSIC.REGION[s]) out.styles.push(s);
    const regions = [...new Set(Object.values(MUSIC.REGION))];
    for (const region of regions)
      for (const c of [day, night, { ...day, winter: true }, { ...night, winter: true, newyear: true }]) {
        const rnd = seeded(region.length * 31 + c.el + 100),
          past = [],
          heard = new Set();
        let own = 0;
        for (let i = 0; i < 300; i++) {
          const t = MUSIC.pick({ ...c, region }, past, rnd);
          if (!t) {
            out.empty.push(region);
            break;
          }
          if (!['any', region].includes(t.region) || (t.winter && !c.winter) || (t.newyear && !c.newyear))
            out.wrong.push(t.id);
          if (t.when === (c.el < 0 ? 'day' : 'night')) out.wrong.push(t.id);
          if (past.slice(-2).includes(t.id)) out.soon++;
          past.push(t.id);
          heard.add(t.id);
          if (t.region === region) own++;
        }
        out.few.push(heard.size, own / 300);
      }
    const all = c => new Set(Array.from({ length: 400 }, (_, i) => MUSIC.pick(c, [], seeded(i)).id)),
      eu = { ...day, region: 'eu' };
    out.only = {
      rain: [all(eu).has('any-day-rain'), all({ ...eu, rain: true }).has('any-day-rain')],
      dawn: [all(eu).has('any-morning-dawn'), all({ ...eu, el: 3, rising: true }).has('any-morning-dawn')],
      dusk: [
        all({ ...eu, el: 3, rising: true }).has('any-evening-dining-car'),
        all({ ...eu, el: 3 }).has('any-evening-dining-car'),
      ],
      dates: ['2026-12-14', '2026-12-15', '2027-01-10', '2027-01-11', '2026-07-01'].map(d =>
        MUSIC.festive(new Date(d + 'T12:00'))
      ),
    };
    out.names = new Set(MUSIC.LIST.map(t => t.title)).size;
    out.n = MUSIC.LIST.length;
    out.sleeve = MUSIC.LIST.map(t => MUSIC.sleeve(t).width);
    return out;
  });
  expect(r).toMatchObject({ styles: [], empty: [], wrong: [], soon: 0, n: 62, names: 62 });
  for (let i = 0; i < r.few.length; i += 2) {
    // (by night, without snow: the region's two and three of nowhere)
    expect(r.few[i]).toBeGreaterThan(4);
    expect(r.few[i + 1]).toBeGreaterThan(0.18);
  }
  expect(r.only).toEqual({
    rain: [false, true],
    dawn: [false, true],
    dusk: [false, true],
    dates: [false, true, true, false, false],
  });
  expect(new Set(r.sleeve)).toEqual(new Set([512]));
});

test('it begins with a click, one track fades into the next, the scene hears it; its button and the settings turn it off', async ({
  page,
  wp,
}) => {
  const asked = [];
  await files(page, wav(), asked);
  await wp.boot({ query: 'from=Tver,RU&hour=12&radio=1&weather=fair' });
  const state = () =>
    wp.eval(() => ({
      decks: MUSIC.decks.map(d => [d.a.paused, d.gain.gain.value]),
      on: MEDIA.on,
      title: MEDIA.title,
      cur: MUSIC.cur && MUSIC.cur.title,
      button: document.getElementById('notebtn').title,
      mute: document.getElementById('notebtn').classList.contains('mute'),
    }));
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  expect(await state()).toMatchObject({ decks: [], on: false, cur: null });
  await page.mouse.click(400, 500);
  await expect.poll(async () => (await state()).on, { timeout: 90000 }).toBe(true);
  const first = await state();
  expect(first.title).toBe(first.cur);
  expect(first.button).toContain(first.cur);
  await page.waitForTimeout(3300);
  // it is heard: the bass moves, there are beats
  const heard = await wp.eval(async () => {
    const n = AUDIO.beats;
    let most = 0;
    for (let i = 0; i < 80; i++) {
      __t.sim(0.05);
      most = Math.max(most, AUDIO.bass);
      await new Promise(r => setTimeout(r, 50));
    }
    return { on: AUDIO.on, beats: AUDIO.beats - n, most };
  });
  expect(heard.on).toBeGreaterThan(0.8);
  expect(heard.beats).toBeGreaterThan(2);
  expect(heard.most).toBeGreaterThan(0.6);
  // the next: both are heard for a while, then the new one alone
  await wp.eval(() => MUSIC.decks.find(d => !d.a.paused).a.dispatchEvent(new Event('ended')));
  await page.waitForTimeout(1500);
  const mid = await state();
  expect(mid.cur).not.toBe(first.cur);
  expect(mid.decks.every(d => !d[0] && d[1] > 0.1 && d[1] < 0.95)).toBe(true);
  await page.waitForTimeout(4500);
  const after = await state();
  expect(after.decks.filter(d => !d[0]).length).toBe(1);
  expect(after.decks.find(d => !d[0])[1]).toBeCloseTo(1, 1);
  expect(new Set(asked).size).toBe(2);
  // off by its button, on again where it was; off by the settings
  await page.click('#notebtn');
  await page.waitForTimeout(900);
  const off = await state();
  expect(off).toMatchObject({ on: false, mute: true, button: 'Music is off' });
  expect(off.decks.every(d => d[0])).toBe(true);
  await page.click('#notebtn');
  await expect.poll(async () => (await state()).on, { timeout: 90000 }).toBe(true);
  expect((await state()).cur).toBe(after.cur);
  await page.click('#gear');
  await page.click('#set-music');
  await page.waitForTimeout(700);
  expect((await state()).mute).toBe(true);
  // (and the page opens so the next time)
  await wp.boot({ query: 'from=Tver,RU&hour=12&radio=1' });
  await page.mouse.click(400, 500);
  await page.waitForTimeout(500);
  expect(await state()).toMatchObject({ mute: true, cur: null, on: false });
});

test('in fog it is dull; without its files it is silent and says so', async ({ page, wp }) => {
  const asked = [];
  let body = wav();
  await page.route('**/music/*.mp3', r => {
    asked.push(1);
    return r.fulfill({ status: 200, contentType: 'audio/wav', body });
  });
  await wp.boot({ query: 'from=Tver,RU&hour=12&radio=1&weather=fog' });
  await page.mouse.click(400, 500);
  await expect.poll(() => wp.eval(() => MEDIA.on), { timeout: 90000 }).toBe(true);
  await wp.eval(() => __t.sim(2));
  await expect.poll(() => wp.eval(() => MUSIC.fog), { timeout: 60000 }).toBeLessThan(2500);
  body = Buffer.from('nothing of the kind');
  asked.length = 0;
  await wp.boot({ query: 'from=Tver,RU&hour=12&radio=1&weather=fair' });
  await page.mouse.click(400, 500);
  await expect
    .poll(() => wp.eval(() => document.getElementById('notebtn').title), { timeout: 90000 })
    .toBe('The music could not be loaded');
  await page.waitForTimeout(700);
  expect(asked.length).toBeLessThanOrEqual(8);
  expect(await wp.eval(() => [MEDIA.on, MUSIC.cur])).toEqual([false, null]);
});

test('in Wallpaper Engine there is none of it', async ({ page, wp }) => {
  const asked = [];
  await files(page, wav(1), asked);
  await page.addInitScript(() => {
    window.wallpaperRegisterAudioListener = () => {};
  });
  await wp.boot({ query: 'from=Tver,RU&radio=1' });
  await page.mouse.click(400, 500);
  await page.waitForTimeout(600);
  expect(asked).toEqual([]);
  expect(await wp.eval(() => [document.getElementById('notebtn').hidden, MUSIC.decks.length])).toEqual([true, 0]);
  const props = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../project.json'), 'utf8'));
  expect(Object.keys(props.general.properties).filter(k => k.startsWith('music'))).toEqual([]);
});

test.describe('a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 860 } });
  test('the first tap on the scene is enough: the music plays, the sounds are heard', async ({ page, wp }) => {
    await files(page, wav(), []);
    await wp.boot({ query: 'from=Tver,RU&hour=12&radio=1&sound=1&weather=fair' });
    await page.touchscreen.tap(200, 400);
    await expect
      .poll(() => wp.eval(() => [MUSIC.decks.some(d => !d.a.paused), !!SOUND.ctx && SOUND.ctx.state]), {
        timeout: 60000,
      })
      .toEqual([true, 'running']);
  });
});
