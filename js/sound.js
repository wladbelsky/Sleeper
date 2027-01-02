'use strict';
/* The sounds of the train and of the land (stage 12, part 4), in a browser only — Wallpaper Engine has none of ours. They come
   from where a thing is: `ear` is the middle of the frame, what is far from it is quiet and to its side.
   - **Loops** (`sounds/*.mp3`, cut out of CC0 recordings: sounds/sources.md), each with a loudness and a speed a few times a
     second (`mix`): our train rolling, the one on the other track, a diesel by how hard it works, an electric's hum, the bell of
     a crossing, a station's people, crickets, rain, wind, the sea.
   - **Once**: the brakes as it comes to a stand, their air, the doors, a horn now and then as it leaves or before a road,
     thunder some seconds after its flash, a ship.
   - **Made here** (`make`): a bogie over a rail's joint — so each is heard when a wheel really is there, at any speed —,
     couplings drawn out one after another, an electric's hum, the doors.
   A page opened from the disk may not fetch the recordings: there they come as a script (js/data/sounds.js, `packed`).
   Nothing is asked for before the first click; the page hidden, they are silent. `?sound=0` never, `?sound=1` in a test too. */
const SOUND = (() => {
  const LOOPS = ['roll', 'pass-freight', 'pass-fast', 'diesel', 'bell', 'station', 'crickets', 'rain', 'wind', 'sea'],
    ONCE = ['groan-1', 'groan-2', 'hiss', 'horn', 'thunder-1', 'thunder-2', 'thunder-3', 'ship-horn'],
    JOINT = 25, // m between two joints of the rails
    NEAR = 48, // m from the frame's middle a joint is heard
    EVERY = 0.12, // s between two looks at the scene
    BLEND = 0.5, // s a loop's end lies over its beginning
    LOUD = 2.7; // all of it, at the settings' most (measured beside the radio: some 8 dB under it as both are at first)
  const can = !CFG.we && URLQ.get('sound') !== '0' && (!URLQ.has('noloop') || URLQ.has('sound'));
  let ctx = null,
    master = null,
    begun = false,
    at = -1e9,
    ear = 0,
    lastX = null,
    v0 = 0,
    ran = false,
    doors0 = 0,
    shut = true, // the doors were heard shutting
    stage0 = '',
    ship0 = false,
    flash0 = 0,
    braked = 0, // at this stop: 1 the brakes are on, 2 the iron has groaned
    hornAt = -1e9;
  const B = {}, // decoded
    L = {}, // the loops that play: { src, gain, pan, g, idle }
    later = [], // [T, what is to be done then]
    log = []; // what was played once (tests)
  const rnd = seeded(CFG.seed * 101 + 31);

  const level = () => (CFG.sounds ? LOUD * Math.pow(clamp(CFG.soundsVolume / 100, 0, 1), 1.6) : 0);
  /* how loud a thing d metres from the ear is */
  const far = (d, r = 42) => 1 / (1 + (d / r) * (d / r));
  const side = d => clamp(d / 70, -0.8, 0.8);

  /* ---------- what is heard ---------- */
  function out(gain, pan) {
    const g = ctx.createGain(),
      p = ctx.createStereoPanner();
    g.gain.value = gain;
    p.pan.value = pan;
    g.connect(p).connect(master);
    return { g: g.gain, pan: p.pan, node: g };
  }
  function once(name, gain, o = {}) {
    if (!ctx || !B[name] || gain < 0.004) return null;
    const src = ctx.createBufferSource(),
      to = out(gain, o.pan || 0);
    src.buffer = B[name];
    src.playbackRate.value = o.rate || 1;
    src.connect(to.node);
    src.start(ctx.currentTime + (o.wait || 0), o.from || 0);
    if (name !== 'knock') {
      log.push(name);
      if (log.length > 60) log.shift();
    }
    return { src, g: to.g };
  }
  /* a loop is to be so loud (0: let it go), so fast, on that side */
  function loop(name, gain, rate = 1, pan = 0) {
    let q = L[name];
    if (gain < 0.003) {
      if (!q) return;
      q.g.setTargetAtTime(0, ctx.currentTime, 0.4);
      q.is = 0;
      if (++q.idle > 25) {
        q.src.stop();
        delete L[name];
      }
      return;
    }
    if (!B[name]) return;
    if (!q) {
      const src = ctx.createBufferSource(),
        to = out(0, pan);
      src.buffer = B[name];
      src.loop = true;
      src.connect(to.node);
      src.start(0, rnd() * B[name].duration);
      q = L[name] = { src, g: to.g, pan: to.pan, idle: 0, is: 0 };
    }
    q.idle = 0;
    q.is = gain;
    q.g.setTargetAtTime(gain, ctx.currentTime, 0.18);
    q.pan.setTargetAtTime(pan, ctx.currentTime, 0.18);
    q.src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.35);
  }

  /* ---------- made here ---------- */
  function noise(sec, f) {
    const b = ctx.createBuffer(1, Math.floor(sec * ctx.sampleRate), ctx.sampleRate),
      d = b.getChannelData(0),
      r = seeded(97);
    for (let i = 0; i < d.length; i++) d[i] = f(i / ctx.sampleRate, r() * 2 - 1);
    return b;
  }
  const ring = (t, hz, die) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t * die);
  /* noise with nothing over f Hz, twice filtered: dull, as from far off */
  function dull(f) {
    const k = 1 - Math.exp((-2 * Math.PI * f) / ctx.sampleRate);
    let a = 0,
      b = 0;
    return n => {
      a += (n - a) * k;
      b += (a - b) * k;
      return b / Math.sqrt(k);
    };
  }
  /* (the user, 2026-12-24, of the first ones: the wheels too high, no weight in the train; the motor loud and squeaky; the doors
     too loud, as from inside a coach; a coupling like nothing known. So all of it is low, dull and quiet) */
  function make() {
    const thud = dull(170),
      iron = dull(420),
      fan = dull(260),
      air = dull(1500),
      air2 = dull(1500),
      soft = (t, a, b) => smoothstep(0, a, t) * (1 - smoothstep(b * 0.35, b, t));
    // a bogie over a joint: tons, not a click
    B.knock = noise(0.3, (t, n) => {
      const on = Math.min(1, t / 0.004);
      return (
        on *
        (0.5 * ring(t, 56, 17) + 0.42 * ring(t, 97, 21) + 0.13 * ring(t, 158, 30) + 0.5 * thud(n) * Math.exp(-t * 24))
      );
    });
    // couplings drawn out: a dull blow
    B.clank = noise(0.45, (t, n) => {
      const on = Math.min(1, t / 0.006);
      return (
        on *
        (0.4 * ring(t, 71, 14) + 0.2 * ring(t, 143, 17) + 0.06 * ring(t, 236, 24) + 0.5 * iron(n) * Math.exp(-t * 26))
      );
    });
    // an electric: its transformer's hum and its fans (whole waves in two seconds: it goes round without a seam)
    B.hum = round(
      noise(4.62, (t, n) => {
        const w = f => Math.sin(2 * Math.PI * f * t);
        return 0.12 * w(50) + 0.2 * w(100) + 0.07 * w(150) + 0.08 * w(200) + 0.035 * w(300) + 0.34 * fan(n);
      })
    );
    // doors from across the platform: air, then a dull stop
    B['door-open'] = noise(
      1.3,
      (t, n) => 0.35 * air(n) * soft(t, 0.05, 0.9) + (t > 0.1 ? 0.2 * ring(t - 0.1, 88, 26) : 0)
    );
    B['door-shut'] = noise(
      1.5,
      (t, n) => 0.28 * air2(n) * soft(t, 0.08, 0.95) + (t > 0.9 ? 0.5 * ring(t - 0.9, 84, 20) : 0)
    );
  }
  /* the ends of a recording laid over each other, so that it goes round without a seam (an mp3 has a rest at either end) */
  function round(b) {
    const sr = b.sampleRate,
      cut = Math.floor(0.06 * sr),
      k = Math.floor(BLEND * sr),
      s = b.getChannelData(0),
      n = s.length - 2 * cut - k,
      o = ctx.createBuffer(1, n, sr),
      d = o.getChannelData(0);
    for (let i = 0; i < n; i++) {
      d[i] = s[cut + i];
      if (i < k) d[i] = d[i] * Math.sqrt(i / k) + s[cut + n + i] * Math.sqrt(1 - i / k);
    }
    return o;
  }
  /* all the recordings as one script: { name: base64 } */
  const packed = () =>
    new Promise(done => {
      const s = document.createElement('script'),
        own = document.querySelector('script[src*="js/sound.js"]');
      s.src = 'js/data/sounds.js' + ((own && own.getAttribute('src').match(/\?.*$/)) || [''])[0];
      s.onload = () => done(typeof DATA_SOUNDS === 'undefined' ? {} : DATA_SOUNDS);
      s.onerror = () => done({});
      document.head.append(s);
    });
  /* the bytes of one, null if there is none; `D`: the script's, where there is no fetching */
  async function bytes(name, D) {
    if (D) {
      if (!D[name]) return null;
      const b = Uint8Array.from(atob(D[name]), c => c.charCodeAt(0)).buffer;
      delete D[name];
      return b;
    }
    const r = await fetch(`sounds/${name}.mp3`);
    return r.ok ? r.arrayBuffer() : null;
  }
  async function load() {
    const D = location.protocol === 'file:' ? await packed() : null;
    for (const name of [...LOOPS, ...ONCE]) {
      try {
        const raw = await bytes(name, D);
        if (!raw) continue;
        const b = await ctx.decodeAudioData(raw);
        B[name] = LOOPS.includes(name) ? round(b) : b;
      } catch (e) {
        /* (a browser that cannot read it does without) */
      }
    }
  }

  /* ---------- the scene ---------- */
  function knocks(v, dx) {
    if (Math.abs(dx) > 8 || v < 0.6) return;
    let n = 0;
    for (const q of TRAIN.vehicles()) {
      const c = TRAIN.st.x + q.mesh.position.x;
      if (Math.abs(c - ear) > NEAR + 20 || !q.bogies) continue;
      for (const b of q.bogies) {
        const x = c + (q.flip ? -b : b),
          k = Math.floor(x / JOINT);
        if (k === Math.floor((x - dx) / JOINT)) continue;
        const d = k * JOINT - ear;
        if (Math.abs(d) > NEAR || ++n > 6) continue;
        const g = 0.3 * far(d, 20) * Math.min(1, 0.4 + v / 28) * (0.85 + 0.3 * rnd()),
          rate = 0.92 + 0.16 * rnd();
        once('knock', g, { pan: side(d), rate });
        once('knock', g * 0.85, { pan: side(d), rate: rate * 0.97, wait: Math.min(0.9, 2.3 / v) });
      }
    }
  }
  /* couplings drawn out one after another, from the locomotive back */
  function drawn(n) {
    for (let i = 0; i < n; i++)
      once('clank', 0.09 * (0.6 + 0.6 * rnd()) * Math.pow(0.86, i), {
        wait: 0.25 + i * (0.22 + 0.08 * rnd()),
        rate: 0.85 + 0.3 * rnd(),
        pan: clamp(0.2 - i * 0.12, -0.8, 0.8),
      });
  }
  const groan = g =>
    once(rnd() < 0.5 ? 'groan-1' : 'groan-2', g * (0.7 + 0.5 * rnd()), { rate: 0.72 + 0.2 * rnd(), pan: rnd() - 0.5 });
  function horn(g) {
    if (T - hornAt < 70) return;
    hornAt = T;
    once('horn', g, { rate: 0.94 + 0.12 * rnd(), pan: 0.2 });
  }
  /* what happens in a step, not a few times a second */
  function events(dt) {
    const st = TRAIN.st,
      v = st.v,
      a = (v - v0) / dt,
      goods = TRAIN.kind() !== 'pass';
    // coming to a stand: the brakes' air, short and soft; in the last seconds iron that groans; once a stop. (No rubbing of the
    // blocks: the recording was a noise nobody could tell, one made here was the sea — the user, 2026-12-24)
    if (v > 8) braked = 0;
    if (!braked && a < -0.1 && v < 7 && v > 1.2 && v / -a < 11) {
      braked = 1;
      once('hiss', 0.045, { rate: 0.85 });
    }
    if (braked === 1 && a < -0.05 && v / -a < 3.4) {
      braked = 2;
      groan(0.1);
    }
    // (by whether it ran, not by its last step: at 60 frames a second that one is next to nothing)
    if (v > 0.5) ran = true;
    if (ran && v < 0.005) {
      ran = false;
      once('hiss', 0.13, { pan: -0.1 });
    }
    if (v0 < 0.005 && v > 0.005) braked = 0;
    if (v0 < 0.005 && v > 0.005 && !TRAIN.shunting) {
      drawn(goods ? 8 : 2);
      if (rnd() < (goods ? 0.7 : 0.35)) later.push([T + 1.5 + 2 * rnd(), () => groan(0.05)]);
      if (rnd() < 0.7) horn(0.16);
    }
    if (st.doors > doors0 && doors0 < 0.01 && !goods) {
      once('door-open', 0.045);
      shut = false;
    }
    if (st.doors < doors0 && !shut) {
      once('door-shut', 0.05);
      shut = true;
    }
    const stage = TRAIN.shunting ? TRAIN.shunting.stage : TRAIN.exchanging ? TRAIN.exchanging.stage : '';
    if (stage !== stage0 && ['couple', 'tie', 'untie'].includes(stage)) once('clank', 0.22, { rate: 0.8 });
    stage0 = stage;
    if (WEATHER.flash > 0.5 && flash0 <= 0.5) {
      const wait = 1.2 + 4 * rnd(),
        n = 1 + Math.floor(rnd() * 3);
      later.push([T + wait, () => once('thunder-' + n, 0.5 - 0.06 * wait, { pan: rnd() - 0.5 })]);
    }
    flash0 = WEATHER.flash;
    const ship = STRAIT.shown();
    if (ship && !ship0) later.push([T + 5, () => once('ship-horn', 0.22, { pan: 0.3 })]);
    ship0 = ship;
    for (let i = later.length - 1; i >= 0; i--) if (T >= later[i][0]) later.splice(i, 1)[0][1]();
    v0 = v;
    doors0 = st.doors;
  }
  /* the loops, by what is in the frame */
  function mix() {
    const st = TRAIN.st,
      v = st.v,
      W = WEATHER.cur,
      reach = (a, b) => (ear < a ? a - ear : ear > b ? ear - b : 0),
      own = reach(st.x - TRAIN.length(), st.x);
    loop(
      'roll',
      v < 0.3 ? 0 : 0.6 * Math.pow(Math.min(1.2, v / 28), 0.9) * far(own),
      0.7 + 0.26 * Math.min(1.3, v / 28)
    );
    // the locomotives
    let diesel = 0,
      hum = 0,
      dp = 0,
      load = 0;
    for (const q of TRAIN.vehicles()) {
      // (a set that drives itself has no locomotive: its motors, or its engines, are under its cars)
      if (!q.eng && !q.electric && !(q.engine && q.def.power === 'diesel')) continue;
      const d = st.x + q.mesh.position.x - ear,
        w = clamp(q.work ?? 0.1, 0, 1);
      if (q.electric) {
        if (q.panto > 0.5) hum = Math.max(hum, (0.045 + 0.15 * w) * far(d));
      } else diesel = Math.max(diesel, (0.13 + 0.26 * Math.sqrt(w)) * far(d, 50));
      load = Math.max(load, w);
      dp = side(d);
    }
    loop('diesel', diesel, 0.82 + 0.5 * Math.sqrt(load), dp);
    loop('hum', hum, 0.96 + 0.1 * Math.min(1.2, v / 28), dp);
    // the train on the other track
    const o = TRAFFIC.span(),
      ov = o ? Math.abs(o[2]) : 0,
      od = o ? reach(o[0], o[1]) : 1e4,
      og = ov < 0.5 ? 0 : 0.5 * Math.min(1.2, ov / 26) * far(od, 38),
      op = o ? side(ear < o[0] ? od : -od) : 0,
      fast = ov > 34;
    loop('pass-freight', fast ? 0 : og, 0.8 + 0.3 * Math.min(1.2, ov / 26), op);
    loop('pass-fast', fast ? og : 0, 0.75 + 0.25 * Math.min(1.5, ov / 45), op);
    // the nearest crossing that is shut
    let bell = 0,
      bp = 0;
    for (const s of COUNTRY.stretches.values()) {
      const c = s.made && s.made.cross;
      if (!c || c.u.name === 'cross-open') continue;
      const d = c.x - ear;
      if (c.held && far(d, 55) * 0.16 > bell) ((bell = far(d, 55) * 0.16), (bp = side(d)));
      // (a horn before it, now and then)
      if (c.held && v > 8 && c.x > st.x + 60 && c.x - st.x < 230 && T - hornAt > 70) {
        if (rnd() < 0.5) horn(0.13);
        else hornAt = T - 40;
      }
    }
    loop('bell', bell < 0.012 ? 0 : bell, 1, bp);
    // the land, the hour, the weather
    const quiet = 1 - 0.75 * Math.min(1, v / 18),
      p = LINE.places.find(q => !q.border && Math.abs(ear - q.x) < q.half),
      big = p ? { town: 0.35, city: 0.6, big: 0.85, metropolis: 1 }[p.size] || 0 : 0,
      night = KIT.U.night.value,
      rain = W.flakes < 0.5 ? W.rain || 0 : 0,
      warm = CLIME.here.S.snow < 0.1 && WEATHER.here() > 11,
      sea = STRAIT.shown() || (COUNTRY.stretches.get(Math.floor(ear / COUNTRY.LEN)) || {}).sea;
    loop(
      'station',
      p && Math.abs(ear - p.x) < 350 ? 0.05 * big * lerp(1, 0.4, night) * quiet * far(ear - p.x, 160) : 0
    );
    loop('crickets', warm ? 0.09 * night * (1 - 0.7 * big) * (1 - Math.min(1, 3 * rain)) * quiet : 0);
    loop('rain', 0.3 * Math.sqrt(rain) * (rain > 0.02));
    loop('wind', 0.3 * clamp((WEATHER.wind - 0.9) / 1.7, 0, 1) * lerp(0.7, 1, quiet));
    loop('sea', sea ? 0.16 * quiet : 0);
  }
  function step(dt) {
    if (!ctx || !CFG.sounds || !(dt > 0) || ctx.state !== 'running') return;
    if (T < at) at = hornAt = -1e9;
    ear = CAM.target.x + ORIGIN.x;
    const x = TRAIN.st.x,
      dx = lastX === null ? 0 : x - lastX;
    lastX = x;
    knocks(TRAIN.st.v, dx);
    events(dt);
    if (T - at < EVERY) return;
    at = T;
    mix();
  }

  /* ---------- on and off ---------- */
  let rest = 0;
  function heed() {
    if (!can || !begun) return;
    if (!ctx) {
      if (!CFG.sounds) return;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0;
      const soft = ctx.createDynamicsCompressor();
      soft.threshold.value = -16;
      soft.ratio.value = 4;
      master.connect(soft).connect(ctx.destination);
      make();
      load();
    }
    const quiet = document.hidden || !CFG.sounds;
    clearTimeout(rest);
    // (nobody hears it: once it has faded nothing is reckoned either)
    if (quiet) rest = setTimeout(() => ctx.suspend(), 1500);
    else if (ctx.state !== 'running') ctx.resume();
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(document.hidden ? 0 : level(), t, 0.15);
  }
  function init() {
    if (!can) return;
    const off = onGesture(() => {
      if (!ready) return;
      begun = true;
      heed();
      // (till it is heard, or there is to be none)
      if (ctx) ctx.resume().then(off, () => {});
    });
    document.addEventListener('visibilitychange', heed);
  }
  return {
    init,
    step,
    heed,
    LOOPS,
    ONCE,
    /* what is heard now: { loop: how loud }; what was played once */
    levels: () => Object.fromEntries(Object.entries(L).map(([k, q]) => [k, q.is])),
    log,
    /* have all its files been read */
    get whole() {
      return [...LOOPS, ...ONCE].every(n => B[n]);
    },
    get loaded() {
      return Object.keys(B);
    },
    get ctx() {
      return ctx;
    },
  };
})();
