'use strict';
/* What the wallpaper hears (stage 12): the music the user plays, as Wallpaper Engine tells it — 128 numbers some thirty
   times a second, 64 a channel from the low notes to the high —, made into a few that the scene is moved by.
   Music is a mood, not a meter: it decides when and how much of what was coming anyway, and with none everything goes at
   its own pace. So whoever listens writes `AUDIO.mix(lo, hi, x)`: 1 while nothing plays, lo … hi by x while it does.
   - `on` 0 … 1: something plays (it fades in and out);
   - `bass`, `high`, `loud` 0 … 1: each against its own loudest of late, so a quiet player moves as much as a loud one;
     quick to rise, slow to fall; `calm`: the loudness of the last seconds (the wind goes by it);
   - for one step each: `beat` (how hard, 0: none), `strong` (the few hard ones), `tick` (a high note struck).
   `feed(bins)` takes the numbers — Wallpaper Engine's, or whoever plays music in a browser —, `step(dt)` goes first in
   main.js's step. `?music=demo`: a tune of its own making, the same every time (tests, previews). Property `reaction`. */
const AUDIO = (() => {
  const QUIET = 0.012, // the loudest of late counts as at least this: noise is no music
    HEARD = 0.004, // … and what is under this is silence
    AGE = 14, // s: how long the loudest is remembered
    REST = 0.26, // s between two beats at the least
    HARD = 2.4, // s between two strong ones
    LOST = 0.8; // s without a word from the player: it is silent
  const demo = URLQ.get('music') === 'demo';
  const band = () => ({ raw: 0, was: 0, top: QUIET, flux: 0, rise: 0.02 });
  const B = band(),
    H = band(),
    L = band(),
    S = { on: 0, bass: 0, high: 0, loud: 0, calm: 0, beat: 0, strong: 0, tick: 0 };
  let heard = -1e9, // T when something was last heard
    fed = -1e9,
    beatAt = -1e9,
    strongAt = -1e9,
    hit = 0,
    struck = 0,
    n = 0; // beats so far

  const mean = (a, i, j) => {
    let s = 0;
    for (let k = i; k < j; k++) s += Math.min(1.5, (a[k] || 0) + (a[k + 64] || 0)) / 2;
    return s / (j - i);
  };
  /* a band's rise since the last word, against how it rises as a rule → how hard it was struck, 0 … 1 (0: it was not) */
  function rises(b, v, over) {
    b.was = b.raw;
    b.raw = v;
    b.top = Math.max(b.top, v, QUIET);
    const f = Math.max(0, v - b.was),
      hard = f > over * b.flux + 0.07 * b.top;
    b.flux += (f - b.flux) * 0.07;
    b.rise = Math.max(b.rise * 0.995, f, 0.02);
    return hard ? clamp(f / b.rise, 0.05, 1) : 0;
  }
  function feed(a) {
    if (!a || !(a.length >= 64)) return;
    const two = a.length >= 128 ? a : Float32Array.from({ length: 128 }, (_, i) => a[i % 64] || 0);
    fed = T;
    const low = rises(B, mean(two, 0, 5), 1.7),
      top = rises(H, mean(two, 34, 62), 1.8);
    rises(L, mean(two, 0, 64), 2);
    if (L.raw > HEARD) heard = T;
    // (kept till the next step takes them)
    if (low) hit = Math.max(hit, low);
    if (top) struck = Math.max(struck, top);
  }

  /* a tune to try it with: four to a bar at 84 a minute, a hat on the halves, a pad that swells and dies away, and every
     48 s a rest */
  const bins = new Float32Array(128);
  let played = -1e9;
  function play() {
    if (T - played < 1 / 31) return;
    played = T;
    const b = (T * 84) / 60,
      f = b % 1,
      h = (b * 2) % 1,
      rest = T % 48 > 42,
      pad = 0.25 + 0.2 * Math.sin(T * 0.26);
    for (let i = 0; i < 64; i++) {
      const kick = i < 6 ? (Math.floor(b) % 4 === 0 ? 0.95 : 0.6) * Math.exp(-f * 6) : 0,
        hat = i > 32 ? 0.4 * Math.exp(-h * 14) : 0,
        v = rest ? 0 : kick + hat + (pad * 20) / (20 + i);
      bins[i] = bins[i + 64] = v;
    }
    feed(bins);
  }

  /* toward `to`, up in `a` seconds, down in `b` */
  const go = (x, to, dt, a, b) => x + (to - x) * (1 - Math.exp(-dt / (to > x ? a : b)));
  function step(dt) {
    if (demo) play();
    if (T < fed) fed = heard = beatAt = strongAt = -1e9;
    const live = CFG.reaction && T - fed < LOST && T - heard < 2;
    S.on = go(S.on, live ? 1 : 0, dt, 0.8, 2);
    if (S.on < 0.005) S.on = 0;
    const old = Math.exp(-dt / AGE);
    for (const b of [B, H, L]) {
      b.top = Math.max(QUIET, b.top * old);
      if (T - fed >= LOST) b.raw = b.was = 0;
    }
    S.bass = go(S.bass, live ? clamp(B.raw / B.top, 0, 1) : 0, dt, 0.03, 0.24);
    S.high = go(S.high, live ? clamp(H.raw / H.top, 0, 1) : 0, dt, 0.03, 0.3);
    S.loud = go(S.loud, live ? clamp(L.raw / L.top, 0, 1) : 0, dt, 0.1, 0.8);
    S.calm = go(S.calm, S.loud, dt, 1.3, 3.5);
    S.beat = S.strong = 0;
    S.tick = live ? struck : 0;
    if (live && hit && T - beatAt > REST) {
      S.beat = hit;
      beatAt = T;
      n++;
      if (hit > 0.6 && T - strongAt > HARD) {
        S.strong = hit;
        strongAt = T;
      }
    }
    hit = struck = 0;
  }

  function init() {
    if (window.wallpaperRegisterAudioListener) window.wallpaperRegisterAudioListener(feed);
  }
  return {
    init,
    feed,
    step,
    /* 1 with no music; lo … hi by x (0 … 1) with it */
    mix: (lo, hi, x) => lerp(1, lerp(lo, hi, x), S.on),
    /* s since the last beat, and how many there were */
    since: () => T - beatAt,
    get beats() {
      return n;
    },
    get on() {
      return S.on;
    },
    get bass() {
      return S.bass;
    },
    get high() {
      return S.high;
    },
    get loud() {
      return S.loud;
    },
    get calm() {
      return S.calm;
    },
    get beat() {
      return S.beat;
    },
    get strong() {
      return S.strong;
    },
    get tick() {
      return S.tick;
    },
  };
})();
