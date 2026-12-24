// The track that plays (stage 12, part 2): on the station's departure board and on the hoardings beside the line
const { test, expect } = require('./support/harness');

const COVER = `(() => {
  const c = document.createElement('canvas');
  c.width = 80; c.height = 60;
  const g = c.getContext('2d');
  g.fillStyle = '#c03020';
  g.fillRect(0, 0, 80, 60);
  return c.toDataURL('image/png');
})()`;

test('what Wallpaper Engine tells of a track is taken with care: cut short, no picture but a data one', async ({
  page,
  wp,
}) => {
  await page.addInitScript(() => {
    window.wallpaperMediaIntegration = { PLAYBACK_STOPPED: 0, PLAYBACK_PLAYING: 1, PLAYBACK_PAUSED: 2 };
    for (const k of ['Properties', 'Thumbnail', 'Playback'])
      window[`wallpaperRegisterMedia${k}Listener`] = f => ((window.__m ||= {})[k] = f);
  });
  const asked = [];
  page.on('request', r => asked.push(r.url()));
  await wp.boot({ query: 'from=default' });
  const r = await wp.eval(async cover => {
    const m = window.__m,
      out = { none: MEDIA.on };
    m.Properties({ title: '  A\u0000\u202e  title ', artist: '' });
    out.waits = MEDIA.on;
    m.Playback({ state: 1 });
    Object.assign(out, { on: MEDIA.on, title: MEDIA.title });
    m.Properties({ title: 'x'.repeat(5000), artist: null });
    out.long = [...MEDIA.title].length;
    const load = async url => {
      const s = MEDIA.sig;
      m.Thumbnail({ thumbnail: url });
      for (let i = 0; i < 40 && MEDIA.sig === s; i++) await new Promise(q => setTimeout(q, 25));
    };
    await load(eval(cover));
    out.cover = MEDIA.cover && [MEDIA.cover.width, MEDIA.cover.height];
    out.color = MEDIA.color;
    // (nothing after the comma: a track without a cover)
    m.Thumbnail({ thumbnail: 'data:image/png;base64,' });
    out.empty = MEDIA.cover;
    await load(eval(cover));
    m.Thumbnail({ thumbnail: 'http://example.invalid/cover.png' });
    out.web = MEDIA.cover;
    m.Thumbnail({});
    m.Properties(undefined);
    out.nothing = [MEDIA.title, MEDIA.on];
    m.Properties({ title: 'Once more', artist: 'Someone' });
    m.Playback({ state: 2 });
    out.paused = MEDIA.on;
    __t.sim(25);
    out.later = MEDIA.on;
    m.Playback({ state: 1 });
    __t.props({ nowplaying: false });
    out.off = MEDIA.on;
    return out;
  }, COVER);
  expect(r).toMatchObject({ none: false, waits: false, on: true, title: 'A title', long: 120 });
  expect(r.cover).toEqual([512, 512]);
  expect(r.color[0]).toBeGreaterThan(170);
  expect(r.color[2]).toBeLessThan(60);
  expect([r.empty, r.web]).toEqual([null, null]);
  expect(r.nothing).toEqual(['', false]);
  expect([r.paused, r.later, r.off]).toEqual([true, false, false]);
  expect(asked.filter(u => u.includes('example.invalid'))).toEqual([]);
});

test('the board gives its last row to the track while it plays, a long title in pieces, and takes it back', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Tver,RU&hour=12' });
  const r = await wp.eval(() => {
    const last = () => BOARD.text().slice(-1)[0],
      out = {};
    __t.sim(3);
    out.before = BOARD.text();
    MEDIA.playback({});
    MEDIA.properties({ title: 'A Very Long Way Home Through the Rain and the Morning After', artist: 'Kite Season' });
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      __t.sim(1);
      seen.add(last());
    }
    out.seen = [...seen];
    out.rows = BOARD.text();
    MEDIA.properties({ title: 'أغنية المساء', artist: '夜の駅' });
    const next = new Set();
    for (let i = 0; i < 14; i++) {
      __t.sim(1);
      next.add(last());
    }
    out.next = [...next];
    __t.props({ nowplaying: false });
    __t.sim(4);
    out.after = BOARD.text();
    return out;
  });
  const words = r.seen.map(s => s.replace('♪', '').trim());
  for (const s of r.seen) expect(s).toMatch(/^♪ /);
  for (const s of words) expect([...s].length).toBeLessThanOrEqual(23);
  expect(words).toContain('KITE SEASON');
  expect(words.filter(w => w !== 'KITE SEASON').join(' ')).toBe(
    'A VERY LONG WAY HOME THROUGH THE RAIN AND THE MORNING AFTER'
  );
  expect(r.rows.length).toBe(r.before.length);
  expect(r.next.join('|')).toContain('أغنية المساء');
  expect(r.next.join('|')).toContain('夜の駅');
  // (a train again, and nothing of the track left)
  expect(r.after.slice(-1)[0]).toMatch(/^\d\d:\d\d [^♪]+ \d+$/);
});

test('hoardings stand clear of all else, are set down and changed as they should be; nothing is compiled for them', async ({
  wp,
}) => {
  test.setTimeout(180000);
  await wp.boot({ query: 'from=Tver,RU&hour=12&ts=1&month=6' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    TRAFFIC.st.wait = 1e9;
    __t.sim(1);
    __t.render();
    const prog = renderer.info.memory.programs,
      out = { at: [], popped: 0, bad: [], keys: new Set(), most: 0 },
      was = new Map();
    const half = () => {
      const v = CAM.view;
      return (v.position.z - ADVERT.Z) * Math.tan((v.fov * Math.PI) / 360) * v.aspect;
    };
    for (let i = 0; i < 4200; i++) {
      if (i === 2600) {
        MEDIA.playback({});
        MEDIA.properties({ title: 'Night Over the Steppe', artist: 'Paper Lanterns' });
      }
      __t.sim(0.1);
      const cx = CAM.view.position.x + ORIGIN.x;
      ADVERT.boards.forEach((b, k) => {
        if (b.on && was.get(k) !== b.x) {
          was.set(k, b.x);
          out.at.push(b.x);
          if (Math.abs(b.x - cx) < half() + 7) out.popped++;
          if (!ADVERT.room(b.x)) out.bad.push(b.x);
        }
        if (b.on && Math.abs(b.x - cx) < half()) out.keys.add(b.key.split(' ')[0]);
      });
    }
    // the picture turns in slats, from one track to the next, once the last word about it is a moment old
    const b = ADVERT.ask(TRAIN.st.x + 20);
    __t.sim(0.1);
    out.first = [b.key, b.u];
    MEDIA.properties({ title: 'Another', artist: 'One' });
    __t.sim(0.5);
    out.waits = b.u;
    __t.sim(1.3);
    out.turning = b.u;
    __t.render();
    __t.sim(1.5);
    out.done = [b.key, b.u];
    out.prog = renderer.info.memory.programs - prog;
    out.keys = [...out.keys];
    out.gaps = out.at.slice(1).map((x, i) => x - out.at[i]);
    return out;
  });
  expect(r.at.length).toBeGreaterThan(3);
  expect(r.popped).toBe(0);
  expect(r.bad).toEqual([]);
  expect(Math.min(...r.gaps)).toBeGreaterThan(640);
  expect(r.keys.sort()).toEqual(['city', 'track']);
  expect(r.first[0]).toContain('Night Over the Steppe');
  expect(r.first[1]).toBe(1);
  expect(r.waits).toBe(1);
  expect(r.turning).toBeGreaterThan(0);
  expect(r.turning).toBeLessThan(1);
  expect(r.done[0]).toContain('Another');
  expect(r.done[1]).toBe(1);
  expect(r.prog).toBe(0);
});

test('at a station a hoarding stands beside the departure board, on the platform, whatever the train', async ({
  wp,
}) => {
  test.setTimeout(240000);
  for (const query of ['from=Reims,FR', 'from=Tver,RU', 'from=Kazan,RU&train=soviet:bulk:12', 'from=Tokyo,JP']) {
    await wp.boot({ query: query + '&hour=12' });
    const r = await wp.eval(() => {
      __t.props({ nowplaying: true });
      MEDIA.playback({});
      MEDIA.properties({ title: 'Night Over the Steppe', artist: 'Paper Lanterns' });
      __t.sim(4);
      const b = ADVERT.stand,
        p = BOARD.at,
        row = p.lay.rows.find(q => q.kind === 'station'),
        half = b.face.geometry.parameters.width / 2,
        gap = Math.abs(b.x - (p.x + p.lay.board)) - half - BOARD.size.w / 2,
        out = {
          size: [b.k, p.size],
          key: b.key,
          turned: b.u,
          seen: b.mesh.visible && b.face.visible,
          gap,
          on: b.x - half > p.x + row.x0 && b.x + half < p.x + row.x1,
          same: b.mesh.position.x === b.face.position.x,
          others: Object.keys(BOARD.SIZES).length,
        };
      __t.props({ nowplaying: false });
      __t.sim(3);
      out.after = b.key;
      return out;
    });
    expect(r.size[0], query).toBe(r.size[1]);
    expect(r.key, query).toContain('track Night Over the Steppe');
    expect(r, query).toMatchObject({ turned: 1, seen: true, on: true, same: true });
    expect(r.gap, query).toBeGreaterThan(1);
    expect(r.after, query).toMatch(/^city \d+$/);
  }
});
