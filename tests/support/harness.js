/* Test harness: a `wp` fixture that boots the wallpaper deterministically and drives it.
   - Math.random is a seeded PRNG (SEED env, default 1), installed before the wallpaper's scripts run;
   - Date is fixed (21 June 2026, 12:00 UTC unless the test moves it with __t.clock);
   - requestAnimationFrame never fires: time only advances through __t.sim(sec) (step(0.05) per tick);
   - localStorage is cleared on the first load of a page (a reload keeps it — persistence tests);
   - { we: true } boots as Wallpaper Engine would (wallpaperRegisterAudioListener defined).
   Every test using `wp` fails if the page logged an error or threw. */
const base = require('@playwright/test');

const SEED = Number(process.env.SEED || 1);
if (!Number.isInteger(SEED)) throw new Error(`SEED must be an integer, got '${process.env.SEED}'`);

function initScript({ seed, we, now }) {
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    if (!sessionStorage.getItem('__t_boot')) {
      localStorage.clear();
      sessionStorage.setItem('__t_boot', '1');
    }
  } catch (e) {
    /* no storage */
  }
  // a clock the tests move: Date.now() and new Date() read it
  const RealDate = Date;
  let clock = Number(sessionStorage.getItem('__t_clock') || now);
  window.Date = class extends RealDate {
    constructor(...a) {
      super(...(a.length ? a : [clock]));
    }
    static now() {
      return clock;
    }
  };
  window.requestAnimationFrame = () => 0;
  if (we) window.wallpaperRegisterAudioListener = cb => (window.__audio = cb);
  window.__t = {
    sim(sec) {
      const n = Math.round(sec / 0.05);
      for (let i = 0; i < n; i++) step(0.05);
      return { steps: n, t: T };
    },
    /* move the wall clock (persistence, time away); it survives a reload */
    clock(ms) {
      clock += ms;
      sessionStorage.setItem('__t_clock', String(clock));
      return clock;
    },
    props(o) {
      const p = {};
      for (const k in o) p[k] = { value: o[k] };
      window.wallpaperPropertyListener.applyUserProperties(p);
    },
  };
}

const test = base.test.extend({
  wp: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const wp = {
      page,
      async boot(opts = {}) {
        await page.addInitScript(initScript, {
          seed: SEED,
          we: !!opts.we,
          now: Date.UTC(2026, 5, 21, 12, 0, 0),
        });
        await page.goto('/index.html' + (opts.query ? '?' + opts.query : ''));
        await page.waitForFunction(() => typeof JOURNEY !== 'undefined' && JOURNEY.route);
        return wp;
      },
      eval: (f, a) => page.evaluate(f, a),
      sim: sec => page.evaluate(s => __t.sim(s), sec),
    };
    await use(wp);
    base.expect(errors, 'page errors').toEqual([]);
  },
});

module.exports = { test, expect: base.expect, SEED };
