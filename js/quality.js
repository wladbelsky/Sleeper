'use strict';
/* How good the picture is, and how fast it comes (stage 13; the scheme is Fishy's and Pit Wall's).
   - `QUALITY`: two presets. **high** is the picture as it was made; **low** is for a card built into the processor (the
     user's Intel UHD 770: 30 frames a second is the target): what each leaves out is the table `PRESET`, read by whoever
     draws (`QUALITY.p`). `auto` goes by the card's name where the browser tells it, a card it does not know starts on high
     and is measured a minute in (`AUTOQ`): too slow, and it gets low from the next start on, kept by the card's name.
     Property `quality`, `?q=low|high|auto`; a change loads the page again.
   - `RES`: on low the resolution follows the frame rate, down to half (`?res=0.7` holds it).
   - `VSYNC`: the limit of frames a second falls on whole frames of the screen.
   - `PERF`, `perfReport(60)`: how fast it runs. In Wallpaper Engine: Settings → General → "CEF devtools port", open it in
     Chrome, pick the wallpaper; `perfFlags({ gputime: true })` once, and a reload, for the card's own time (`?gputime=1`). */
const QUALITY = {
  /* samples: of the scene pass; dpr: the most the device's pixel ratio is taken as; fps: the most frames a second, 0 any;
     gloss: light glances off things (three's full model; else only what they scatter); soft: shadows' edges are soft
     (five readings of each map, not one); shadow: the maps' size, × the full one; still: s between two looks at the
     shadows of what stands, while the train does too; lamps: of the eight in a square of js/lamps.js how many are
     looked at, the strongest first; sparks: points of light in the pool of js/spark.js */
  PRESET: {
    high: { samples: 4, dpr: 1.5, fps: 0, gloss: 1, soft: 1, shadow: 1, still: 0.04, lamps: 8, sparks: 5000 },
    low: { samples: 1, dpr: 1, fps: 30, gloss: 0, soft: 0, shadow: 0.6, still: 0.5, lamps: 6, sparks: 1600 },
  },
  p: null, // the one that holds: the high one till `init` (js/show.js never asks for another)
  low: false,
  gpu: '',
  /* the card's name, by WebGL (WebGPU tells the maker and the family only) */
  name() {
    try {
      const g = document.createElement('canvas').getContext('webgl2'),
        e = g && g.getExtension('WEBGL_debug_renderer_info'),
        n = g ? String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : '',
        x = g && g.getExtension('WEBGL_lose_context');
      if (x) x.loseContext();
      return n;
    } catch (e) {
      return '';
    }
  },
  weak(n) {
    return (
      // (Intel's newest are called by no name at all, or Arc like its cards: those have a letter and three figures)
      (/Intel/i.test(n) &&
        /(UHD|HD Graphics|Iris|Intel\(R\) Graphics|Arc)/i.test(n) &&
        !/Arc(\(TM\))? (Pro )?[AB]\d/i.test(n)) ||
      /Radeon RX Vega \d+ Graphics|Radeon Graphics \((radeonsi|RADV)/i.test(n) ||
      (/AMD|ATI/i.test(n) &&
        /Radeon/i.test(n) &&
        /(Radeon\(TM\) (R\d |Vega \d+ )?Graphics|Vega \d+|\b\d{3}M\b)/i.test(n) &&
        !/\bRX\b|\bPro\b/i.test(n)) ||
      /Mali|Adreno|PowerVR|Apple GPU/i.test(n) ||
      (!navigator.webdriver && /SwiftShader|llvmpipe|softpipe|Basic Render/i.test(n))
    );
  },
  /* before the renderer is made, once the settings are read */
  init() {
    const q = URLQ.get('q') || CFG.quality;
    this.gpu = q === 'auto' || PERF.flags.gputime ? this.name() : '';
    const m = STORE.get('autoq'),
      // (what was measured counts for that card, and a slow one is tried afresh after three days: the PC may have been busy)
      known = m && m.gpu === this.gpu && !(m.q === 'low' && Date.now() - m.at > 3 * 864e5) ? m : null;
    AUTOQ.on = q === 'auto' && !known;
    this.low = q === 'low' || (q === 'auto' && (known ? known.q === 'low' : this.weak(this.gpu)));
    this.p = { ...this.PRESET[this.low ? 'low' : 'high'] };
    for (const k in this.p) if (URLQ.has('q-' + k)) this.p[k] = +URLQ.get('q-' + k); // (one thing at a time, to measure)
    if (URLQ.has('fps')) this.p.fps = +URLQ.get('fps') || 0;
    if (this.low) AUTOQ.on = false;
    // (every lit material is a standard one: they all take the plain light)
    if (!this.p.gloss)
      THREE.MeshStandardNodeMaterial.prototype.setupLightingModel =
        THREE.MeshLambertNodeMaterial.prototype.setupLightingModel;
  },
  /* frames a second at most: Wallpaper Engine's own limit, the preset's */
  fps() {
    const a = FRAME.fps > 0 ? FRAME.fps : Infinity,
      b = this.p.fps > 0 ? this.p.fps : Infinity,
      f = Math.min(a, b);
    return f === Infinity ? 0 : f;
  },
};

QUALITY.p = QUALITY.PRESET.high;

/* the screen's own rhythm, and which of its frames are left out to keep to the limit */
const VSYNC = {
  last: 0,
  d: [],
  hz: 60,
  top: 0, // … the fastest it has been: a card that cannot keep up shows the page fewer than the screen has
  due: 0,
  tick(ms) {
    const d = ms - this.last;
    this.last = ms;
    if (!(d > 2 && d < 50)) return;
    this.d.push(d);
    if (this.d.length < 90) return;
    // the mean of the usual ones, not their median: the browser gives tenths of a millisecond
    const m = [...this.d].sort((a, b) => a - b)[45],
      u = this.d.filter(x => Math.abs(x - m) < m * 0.25);
    this.hz = 1000 / (u.reduce((a, x) => a + x, 0) / u.length);
    this.top = Math.max(this.top, this.hz);
    this.d = [];
  },
  /* a limit of `fps` on a screen of `hz`: ms from frame to frame, and whether those are whole frames of it */
  gap(fps, hz) {
    const vs = 1000 / hz,
      want = 1000 / fps,
      snap = Math.max(1, Math.round(want / vs)) * vs,
      whole = !CFG.we && snap >= want * 0.95 && snap <= want * 1.2501;
    return { whole, gap: whole ? snap : want };
  },
  /* how many frames a second there are at the most, by the limit and by the screen: 30 on a screen of 75 are 25 */
  gives() {
    const fps = QUALITY.fps(),
      hz = this.top || 60;
    return fps ? Math.min(hz, 1000 / this.gap(fps, hz).gap) : hz;
  },
  skip(ms) {
    const fps = QUALITY.fps();
    if (!fps) return false;
    const vs = 1000 / this.hz,
      { whole, gap } = this.gap(fps, this.hz);
    if (ms < this.due - vs * 0.5) return true;
    // (whole frames are counted from the one just shown: added up, the least error left one out every few seconds)
    if (whole) this.due = ms + gap;
    else if ((this.due += gap) <= ms) this.due = ms + gap;
    return false;
  },
};

/* the resolution, on low: less when the frames come late, a little more after a calm spell */
const RES = {
  MIN: 0.5,
  k: 1,
  base: 1,
  d: [],
  t: 0,
  age: 0,
  wait: 6,
  calm: 0,
  up: -1e9,
  hz: 60,
  auto: !URLQ.has('res'),
  init() {
    this.fit();
    if (!this.auto) this.set(clamp(+URLQ.get('res') || 1, 0.3, 1));
  },
  /* the screen's own pixels, as the page is zoomed and on the screen it is on now */
  fit() {
    const b = Math.min(devicePixelRatio || 1, QUALITY.p.dpr);
    if (b === this.base && ready) return;
    this.base = b;
    renderer.setPixelRatio(b * this.k);
  },
  set(k) {
    k = Math.round(k * 20) / 20;
    if (k === this.k) return;
    this.k = k;
    renderer.setPixelRatio(this.base * k);
    if (ready) resize();
  },
  tick(dt) {
    if (!this.auto || !QUALITY.low || !(dt > 0)) return;
    dt = Math.min(dt, 0.25);
    if ((this.age += dt) < 4) return;
    this.d.push(dt);
    if ((this.t += dt) < 1) return;
    this.t = 0;
    const D = this.d.sort((a, b) => a - b),
      // (the mean, but for the one longest: 30 frames on a screen of 75 are long and short ones by turns)
      n = Math.max(1, D.length - 1),
      fps = n / D.slice(0, n).reduce((a, x) => a + x, 0),
      best = 1 / D[Math.floor(D.length * 0.1)];
    this.d = [];
    if (this.k === 1 && best > 40 && best < 58) this.hz = lerp(this.hz, best, 0.3);
    else if (best >= 58) this.hz = 60;
    const want = Math.min(this.hz, QUALITY.fps() ? VSYNC.gives() : 60);
    if (fps < want * 0.8 && this.k > this.MIN) {
      if (this.age - this.up < 5) this.wait = Math.min(120, this.wait * 2);
      this.set(Math.max(this.MIN, this.k - (fps < want * 0.55 ? 0.2 : 0.1)));
      this.calm = 0;
    } else if (fps > want * 0.93 && this.k < 1) {
      if (++this.calm >= this.wait) {
        this.set(Math.min(1, this.k + 0.1));
        this.up = this.age;
        this.calm = 0;
      }
    } else this.calm = 0;
  },
};

/* a card not known by its name, on high: a minute in, windows of 20 s; three slow ones running, by its own fault and not
   a busy processor's, and it is `low` from the next start on */
const AUTOQ = {
  WARM: 5,
  WIN: 20,
  STALL: 0.5,
  LATE: 0.15,
  AFTER: 60,
  OWN: 0.6,
  TIMES: 3,
  AGAIN: 60,
  on: false,
  d: [],
  age: 0,
  bad: 0,
  card: [],
  work: [],
  n: 0,
  reset() {
    this.age = 0;
    this.d.length = this.card.length = this.work.length = 0;
  },
  live: () => AUTOQ.on && T > AUTOQ.AFTER && (!navigator.webdriver || URLQ.has('autoq')),
  /* a frame drawn: what it cost the page, and every tenth time the card */
  probe(ms) {
    if (!this.live() || this.age < this.WARM) return;
    this.work.push(ms);
    const d = renderer.backend.device;
    if (!d || this.n++ % 10) return;
    const t = performance.now();
    d.queue.onSubmittedWorkDone().then(() => this.card.push(performance.now() - t));
  },
  tick(dt) {
    if (!this.live()) return;
    if (document.hidden || !(dt > 0) || dt > this.STALL) return this.reset();
    if ((this.age += dt) < this.WARM) return;
    this.d.push(dt);
    if (this.age < this.WARM + this.WIN) return;
    // (late against what the screen can give at the limit)
    const step = 1 / (QUALITY.fps() || 60),
      hz = VSYNC.hz > 0 ? VSYNC.hz : 60,
      beat = Math.max(step, Math.ceil(step * hz - 0.05) / hz),
      late = this.d.filter(x => x > beat * 1.5).length / this.d.length,
      part = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)] || 0,
      card = part(this.card, 0.2),
      work = part(this.work, 0.5),
      slow = late > this.LATE && (!this.card.length || Math.max(card, work) > step * 1000 * this.OWN);
    if (slow ? ++this.bad < this.TIMES : late > this.LATE) {
      if (!slow) this.bad = 0;
      this.reset();
      this.age = -this.AGAIN;
      return;
    }
    this.on = false;
    const rec = {
      gpu: QUALITY.gpu,
      q: slow ? 'low' : 'high',
      late: +late.toFixed(3),
      card: +card.toFixed(1),
      at: Date.now(),
    };
    console.info('auto quality: ' + JSON.stringify(rec));
    STORE.set('autoq', rec);
  },
};

const PERF = {
  recs: [],
  flags: STORE.get('perf') || {},
  gpu: 0, // ms of the card, the last frame asked about
  at: 0,
  timing: () => URLQ.get('gputime') === '1' || PERF.flags.gputime === true,
  sample(ms, sim, draw) {
    const I = renderer.info.render;
    for (const r of this.recs) {
      if (r.last) r.frame.push(ms - r.last);
      r.last = ms;
      r.sim.push(sim);
      r.draw.push(draw);
      r.calls.push(I.drawCalls || 0);
      r.tris.push(I.triangles || 0);
      r.res.push(RES.k);
      if (this.gpu) r.gpu.push(this.gpu);
    }
  },
  read(ms) {
    if (!this.timing() || ms - this.at < 250 || !renderer.backend.isWebGPUBackend) return;
    this.at = ms;
    renderer
      .resolveTimestampsAsync(THREE.TimestampQuery.RENDER)
      .then(v => v > 0 && (this.gpu = v))
      .catch(() => {});
  },
};
/* eslint-disable-next-line no-unused-vars -- called from the console */
function perfFlags(f) {
  STORE.set('perf', f || {});
  return 'kept, reload to apply: ' + JSON.stringify(f || {});
}
function perfReport(sec = 30) {
  const r = { frame: [], sim: [], draw: [], calls: [], tris: [], res: [], gpu: [], last: 0 };
  PERF.recs.push(r);
  return new Promise(done =>
    setTimeout(() => {
      PERF.recs.splice(PERF.recs.indexOf(r), 1);
      const avg = a => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null),
        p95 = a => (a.length ? +[...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(2) : null),
        out = {
          backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2',
          gpu: QUALITY.gpu || QUALITY.name(),
          low: QUALITY.low,
          size: `${renderer.domElement.width}x${renderer.domElement.height}`,
          resolution: avg(r.res),
          limit: QUALITY.fps(),
          fps: r.frame.length ? +(1000 / avg(r.frame)).toFixed(1) : 0,
          frameMs: avg(r.frame),
          frameMsP95: p95(r.frame),
          simMs: avg(r.sim),
          simMsP95: p95(r.sim),
          drawMs: avg(r.draw),
          drawMsP95: p95(r.draw),
          gpuMs: PERF.timing() ? avg(r.gpu) : 'perfFlags({ gputime: true }) and a reload',
          gpuMsP95: p95(r.gpu),
          drawCalls: avg(r.calls),
          triangles: avg(r.tris),
          programs: renderer.info.memory.programs,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
        };
      console.info('perfReport ' + JSON.stringify(out));
      done(out);
    }, sec * 1000)
  );
}
