const { test, expect } = require('./support/harness');

test('the clocks show the time where the train is; no dial is drawn mirrored; nothing is compiled for them', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=1&from=Warsaw,PL' });
  const r = await wp.eval(() => {
    const TAU = Math.PI * 2,
      out = { bad: [], hm: [] },
      utc = () => new Date().getUTCHours() * 60 + new Date().getUTCMinutes();
    for (const [n, cc, tz] of [
      ['Warsaw', 'PL', 'Europe/Warsaw'],
      ['Delhi', 'IN', 'Asia/Kolkata'],
      ['Kathmandu', 'NP', 'Asia/Kathmandu'],
    ]) {
      const c = WORLD.byName(n, cc);
      const [h, m] = new Date()
        .toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz })
        .split(':');
      out.hm.push([n, (((utc() + zoneOf(c, new Date())) % 1440) + 1440) % 1440, h * 60 + +m]);
    }
    __t.sim(1.5);
    const h = dials(),
      v = KIT.U.clock.value;
    out.here = [WORLD.cities[DIAL.city].name, h];
    out.hands = [v.x / TAU, v.y / TAU, (h % 12) / 12, h % 1];
    // every corner of a dial: its place to the right and up as it is looked at
    const look = (name, t) => {
      const { position: P, normal: N, kit: Q } = t.attr;
      let n = 0;
      for (let i = 0; i < P.count; i++) {
        if (Math.round(Q.getX(i)) % 16 !== KIND.dial) continue;
        n++;
        for (let j = i + 1; j < Math.min(P.count, i + 16); j++) {
          if (Math.round(Q.getX(j)) % 16 !== KIND.dial || N.getX(j) !== N.getX(i) || N.getZ(j) !== N.getZ(i)) continue;
          const right = (P.getX(j) - P.getX(i)) * N.getZ(i) - (P.getZ(j) - P.getZ(i)) * N.getX(i),
            du = Q.getY(j) - Q.getY(i),
            dv = Q.getZ(j) - Q.getZ(i);
          if (Math.hypot(du, dv) < 2.1 && (right * du < -1e-4 || (P.getY(j) - P.getY(i)) * dv < -1e-4))
            return out.bad.push(name);
        }
      }
      return n;
    };
    KIT.open('t', 1);
    KIT.dial(0, 5, 1);
    KIT.side(-1, 3, () => KIT.dial(0, 5, 1));
    KIT.end(1, 6, () => KIT.dial(0, 5, 1));
    out.corners = look('all ways', KIT.close());
    const p0 = renderer.info.memory.programs;
    __t.render();
    out.prog = renderer.info.memory.programs - p0;
    return out;
  });
  console.log(JSON.stringify(r));
  for (const [n, a, b] of r.hm) expect(a, n).toBe(b);
  expect(r.here[0]).toBe('Warsaw');
  expect(r.hands[0]).toBeCloseTo(r.hands[2], 5);
  expect(r.hands[1]).toBeCloseTo(r.hands[3], 5);
  expect(r.corners).toBe(48);
  expect(r.bad).toEqual([]);
  expect(r.prog).toBe(0);
});

test('the day on a postcard is the city’s own, on either side of midnight', async ({ wp }) => {
  await wp.boot();
  const bad = await wp.eval(() => {
    const out = [];
    for (const [n, cc] of [
      ['Tokyo', 'JP'],
      ['Chicago', 'US'],
      ['New York', 'US'],
      ['Moscow', 'RU'],
      ['Auckland', 'NZ'],
      ['Honolulu', 'US'],
      ['Almaty', 'KZ'],
    ]) {
      const c = WORLD.cities.find(q => q.cc === cc && (q.key === n || q.key.startsWith(n)));
      if (!c) continue;
      for (const month of [0, 6])
        for (let h = 0; h < 24; h += 3) {
          const ms = Date.UTC(2026, month, 10, h, 20),
            is = new Date(ms).toLocaleDateString('en-GB', { timeZone: c.tz }),
            f = CARD.facts(c.id, { n: 1, t: ms, l: ms, no: 1, at: 0, tr: '', w: '', h: -1 }),
            d = f.date,
            said = [d.getUTCDate(), d.getUTCMonth() + 1].map(v => String(v).padStart(2, '0')).join('/');
          if (!is.startsWith(said)) out.push([n, h, is, said].join(' '));
        }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test.describe('a PC far east of Greenwich', () => {
  test.use({ timezoneId: 'Asia/Almaty' });
  test('by its own clock the sky’s day is the PC’s: New Year’s night does not end at midnight', async ({ wp }) => {
    await wp.boot();
    const r = await wp.eval(() => {
      CFG.timeMode = 'pc';
      // (one minute past midnight there, still yesterday in Greenwich)
      __t.clock(Date.UTC(2026, 11, 31, 19, 1) - Date.now());
      const lon = 76.9,
        d = new Date(skyMs(lon) + (lon / 15) * 3600e3);
      return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours()];
    });
    expect(r).toEqual([2027, 0, 1, 0]);
  });
});
