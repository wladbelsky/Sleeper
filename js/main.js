'use strict';
/* Start-up, Wallpaper Engine properties, the renderer and its warm-up, the frame loop. */

let T = 0; // sim time, advanced only in step()
let paused = false;
let ready = false,
  shadersReady = false;
let renderer, scene;
let lastSave = 0;

/* where a journey begins when none is kept: a city of the hemisphere drawn by chance among those of 300 000 people
   and more (the user, 2026-12-22: "not Moscow every time"); ?from=Name,CC a given one, ?from=default the old two
   (tests and review sheets) */
const START = { E: ['Moscow', 'RU'], W: ['Chicago', 'US'] };
function startCity() {
  const f = URLQ.get('from'),
    [n, cc] = f && f !== 'default' ? f.split(',') : START[CFG.hemi],
    c = f ? WORLD.byName(n, cc) : null;
  if (c && c.hemi === CFG.hemi) return c.id;
  const all = WORLD.cities.filter(k => k.hemi === CFG.hemi && k.pop >= 300000);
  return all[Math.floor(seeded((Date.now() >>> 0) ^ (CFG.seed * 2654435761))() * all.length)].id;
}

/* ---------- Wallpaper Engine properties ---------- */
let codeGiven = '';
/* the room at the foot for Windows' taskbar: the map, the books, the buttons end above it, the picture stays whole (style.css
   `--tb`). Wallpaper Engine's alone; `?tb=48` shows it in a browser */
function setTaskbar(v) {
  const px = clamp(+v || 0, 0, 200) + 'px',
    s = document.documentElement.style;
  if (s.getPropertyValue('--tb') === px) return;
  s.setProperty('--tb', px);
  UI.fit();
  if (ready) MAP.rebuild();
}
if (URLQ.has('tb')) setTaskbar(URLQ.get('tb'));
const PROP = {
  schemecolor: () => {},
  hemisphere: v => setHemi(hemiOf(v)),
  // (240× was there before the release: who has it kept runs at 60×)
  timescale: v => {
    CFG.timeScale = clamp(+v || 1, 1, 60);
  },
  maxaway: v => {
    CFG.maxAway = Math.max(0, +v || 0);
  },
  timemode: v => {
    CFG.timeMode = v === 'pc' ? 'pc' : 'local';
    sunAt = -1;
  },
  zoom: v => {
    CFG.zoom = clamp(+v || 100, 50, 200);
  },
  autonext: v => {
    CFG.autoNext = !!v;
  },
  degrees: v => {
    CFG.degrees = v === 'F' ? 'F' : 'C';
  },
  units: v => {
    CFG.units = v === 'mi' ? 'mi' : 'km';
  },
  interface: v => {
    CFG.face = v === 'click' ? 'click' : 'always';
  },
  uisize: v => {
    CFG.uiSize = clamp(+v || 1, 1, 2);
    if (ready) resized();
  },
  /* (the renderer is made for one of them: the page begins again) */
  quality: v => {
    const q = v === 'high' || v === 'low' ? v : 'auto';
    if (q === CFG.quality) return;
    CFG.quality = q;
    if (!ready || URLQ.has('q')) return;
    JOURNEY.save();
    location.reload();
  },
  weather: v => {
    CFG.weather = String(v);
    WEATHER.reset();
    sunAt = -1;
  },
  reaction: v => {
    CFG.reaction = !!v;
  },
  nowplaying: v => {
    CFG.nowPlaying = !!v;
  },
  /* (a browser's own: js/settings.js `OWN`) */
  music: v => {
    CFG.music = !!v;
    if (ready) MUSIC.heed();
  },
  musicvolume: v => {
    CFG.musicVolume = clamp(+v || 0, 0, 100);
    if (ready) MUSIC.heed();
  },
  sounds: v => {
    CFG.sounds = !!v;
    if (ready) SOUND.heed();
  },
  soundsvolume: v => {
    CFG.soundsVolume = clamp(+v || 0, 0, 100);
    if (ready) SOUND.heed();
  },
  awake: v => {
    CFG.awake = !!v;
    if (ready) APP.wake();
  },
  postcards: v => {
    CFG.postcards = !!v;
    if (!v && ready) BOOK.hide();
  },
  linestrip: v => {
    CFG.strip = !!v;
  },
  taskbar: v => {
    if (CFG.we && !URLQ.has('tb')) setTaskbar(v);
  },
  /* another computer's log (js/save.js): the listener is called before the page is ready, a code waits for it */
  savecode: v => {
    if (ready) SAVE.offer(v);
    else codeGiven = v;
  },
  mapview: v => {
    CFG.mapView = v === 'hidden' ? 'hidden' : 'mini';
    if (ready && document.body.dataset.map !== 'full') HUD.mapView(CFG.mapView);
  },
};
/* the interface has another size, or the window: what is drawn on canvases of its own goes with it */
function resized() {
  // (another screen, perhaps: with a rhythm and a pixel ratio of its own)
  VSYNC.top = 0;
  if (renderer) RES.fit();
  UI.fit();
  MAP.resize();
  DEPOT.resize();
  BOOK.resize();
}
function applyUserProperties(p) {
  for (const k in p) if (PROP[k] && p[k] && 'value' in p[k]) PROP[k](p[k].value);
  if (ready) HUD.update(true);
}
/* WE hands its properties over once: a reloaded page gets none, so the last ones are kept and replayed at start */
window.wallpaperPropertyListener = {
  applyUserProperties(p) {
    const keep = STORE.get('we') || {};
    // (a save code is loaded once and not kept here as well)
    for (const k in p) if (p[k] && 'value' in p[k] && k !== 'savecode') keep[k] = { value: p[k].value };
    STORE.set('we', keep);
    applyUserProperties(p);
  },
  applyGeneralProperties(p) {
    // (as the others: given once, a reloaded page is not told)
    if (p.fps) STORE.set('fps', (FRAME.fps = p.fps));
  },
  setPaused(p) {
    paused = p;
    if (p) JOURNEY.save();
  },
};

/* The half of the world: the property's, or the one chosen on the map since the property was last changed (Wallpaper
   Engine hands the property over at every start, and the page cannot change it) */
function hemiOf(v) {
  const h = v === 'W' ? 'W' : 'E',
    k = STORE.get('half');
  if (!k) return h;
  if (k.of === h && (k.is === 'E' || k.is === 'W')) return k.is;
  STORE.set('half', null);
  return h;
}
function chooseHemi(h) {
  if (CFG.we) {
    const p = (STORE.get('we') || {}).hemisphere;
    STORE.set('half', { of: p && p.value === 'W' ? 'W' : 'E', is: h });
    setHemi(h);
  } else SETTINGS.set('hemisphere', h);
}
function setHemi(h) {
  if (h === CFG.hemi) return;
  if (ready) JOURNEY.save();
  CFG.hemi = h;
  if (ready) {
    JOURNEY.load(startCity());
    // (what was being changed on it, a locomotive, its bogies, was changed in the other half)
    TRAIN.settle();
    TRAIN.set();
    elsewhere();
    MAP.rebuild();
  }
}

/* ---------- the renderer ---------- */
/* The card is lost — its driver is updated, it hangs and is started anew —: three draws nothing any more and says no
   word. The page starts again, where the journey is; more than MOST times within SPAN not, and from the second time on
   by WebGL 2. */
const LOST = {
  MOST: 4,
  SPAN: 600e3,
  WAIT: 2000, // ms: the card needs a moment
  times() {
    try {
      const l = JSON.parse(sessionStorage.getItem('sleeper.lost')) || [];
      return l.filter(t => Math.abs(Date.now() - t) < this.SPAN);
    } catch (e) {
      return [];
    }
  },
  now(info) {
    renderer._onDeviceLost(info);
    if (URLQ.has('noloop')) return;
    const l = this.times();
    if (l.length >= this.MOST) return;
    try {
      sessionStorage.setItem('sleeper.lost', JSON.stringify([...l, Date.now()]));
    } catch (e) {
      // (it could not be counted: not again and again)
      return;
    }
    const again = () => {
      if (document.hidden) return void document.addEventListener('visibilitychange', again, { once: true });
      if (ready) JOURNEY.save();
      location.reload();
    };
    setTimeout(again, this.WAIT);
  },
};
const GL = URLQ.get('gl') || (LOST.times().length > 1 ? 'webgl2' : null);
function initRenderer() {
  const canvas = document.getElementById('c');
  renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: false,
    trackTimestamp: PERF.timing(),
    powerPreference: 'high-performance',
    forceWebGL: GL === 'webgl2',
  });
  renderer.onDeviceLost = info => LOST.now(info);
  RES.init();
  // (no multisampling: open ironwork is dithered whole, or it closes up)
  KIT.U.cut.value = QUALITY.p.samples > 1 ? 0.25 : 1;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = QUALITY.p.soft ? THREE.PCFShadowMap : THREE.BasicShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
}

/* the scene pass (multisampled), then a guard against a pixel that is not a number (bloom, later, would spread it) */
const PIPE = { rp: null, scene: null, fall: null };
function initPipeline() {
  const { Fn, vec3, vec4, select, min, max, dot, mix, smoothstep: smooth } = THREE.TSL;
  PIPE.scene = THREE.TSL.pass(scene, CAM.view, { samples: QUALITY.p.samples });
  PIPE.rp = new THREE.RenderPipeline(renderer);
  // the lens (js/lens.js): the distance out of focus
  // … and over it what falls (js/weather.js), which the lens must not see
  const pic = CFG.dof ? LENS.build(PIPE.scene) : PIPE.scene;
  PIPE.fall = WEATHER.over(PIPE.scene);
  PIPE.rp.outputNode = Fn(() => {
    const under = pic.rgb.toVar(),
      fall = PIPE.fall.getTextureNode(),
      c = under.mul(fall.a.oneMinus()).add(fall.rgb).toVar(),
      bad = LENS.bad(c);
    // (by night an eye sees few colours in the dark: what no lamp lights is paler and bluer)
    const p = select(bad, SKY.U.hor, min(max(c, 0), 1000)).toVar(),
      l = dot(p, vec3(0.2, 0.7, 0.1)),
      dim = smooth(0.02, 0.22, l).oneMinus().mul(KIT.U.night).mul(0.62);
    return vec4(mix(p, vec3(1.05, 1.35, 1.85).mul(l), dim), 1);
  })();
}

/* the only place a frame is drawn (the tests' harness uses it too) */
function renderFrame() {
  PIPE.scene.camera = CAM.view;
  // (in focus: the train and the first streets behind it; the blur grows beyond)
  // (great mountains, like a landmark, are seen through a lighter blur)
  LENS.set(
    CAM.cur.dist * 1.1 + 35,
    0.8,
    Math.max(LINE.markNear(CAM.view.position.x), 0.9 * smoothstep(400, 1300, CLIME.here.far)),
    WONDER.clear,
    FIREWORKS.seen
  );
  SKY.place(CAM.view, CAM.target);
  LAMPS.update(CAM.view);
  SPARKS.place(CAM.view);
  PIPE.rp.render();
}

/* a mesh that is gone for good: three keeps a record of every object it ever drew until its material is disposed
   (Fishy: 5 MB an hour). The land reuses its slots, so nothing calls this yet; whatever drops a mesh for good must. */
function forget(mesh) {
  const all = renderer._objects && renderer._objects._renderObjects;
  if (all) for (const r of all) if (r.object === mesh) r.dispose();
}

/* Every shader before the splash goes: hidden objects shown, empty instanced meshes given one, culling off, compile,
   one whole frame — then put back. Anything that appears later must exist, hidden, by now. */
async function warm() {
  const H = [],
    C = [],
    F = [];
  const each = o => {
    if (!o.visible) (H.push(o), (o.visible = true));
    if (o.isInstancedMesh && o.count === 0) (C.push(o), (o.count = 1));
    if (o.frustumCulled) (F.push(o), (o.frustumCulled = false));
  };
  for (const s of [scene, PIPE.fall.scene]) s.traverse(each);
  try {
    await PIPE.scene.compileAsync(renderer);
    await PIPE.fall.compileAsync(renderer);
    renderFrame();
  } catch (e) {
    console.warn('shader warm-up failed', e);
  } finally {
    for (const o of H) o.visible = false;
    for (const o of C) o.count = 0;
    for (const o of F) o.frustumCulled = true;
  }
}
/* a few more frames, each waited for (WebGPU only): the card catches up before the picture shows */
async function settle() {
  const d = renderer.backend.device;
  if (!d) return;
  for (let i = 0; i < 4; i++) {
    renderFrame();
    await d.queue.onSubmittedWorkDone();
  }
}

function resize() {
  FRAME.stale = true;
  const de = document.documentElement,
    w = de.clientWidth || innerWidth,
    h = de.clientHeight || innerHeight;
  // a window of no size: the last good one is kept
  if (!(w > 0 && h > 0)) return;
  renderer.setSize(w, h, false);
  CAM.resize(w, h);
}

/* the floating origin: the scene moved back under the train by whole steps; everything with a place in it is told */
function rebase() {
  const dx = Math.floor((TRAIN.st.x - ORIGIN.x) / ORIGIN.STEP) * ORIGIN.STEP;
  if (!dx) return;
  ORIGIN.x += dx;
  LAND.rebase(dx);
  TRAIN.rebase();
  CAM.rebase(dx);
  TRAFFIC.rebase();
  SMOKE.rebase(dx);
  SPARKS.rebase(dx);
}

/* ---------- simulation ---------- */
/* the time the sky shows (property `timemode`):
   - local: now, where the train is — the sun as it really stands there;
   - pc: the hour of the PC's clock, wherever the train is (evening on the desk, evening on the line);
   ?hour=H: H o'clock local solar time where the train is (review sheets, tests) */
function skyMs(lon) {
  const h = URLQ.has('hour') ? +URLQ.get('hour') : CFG.timeMode === 'pc' ? pcHour() : null;
  if (h === null) return Date.now();
  const d = dateNow();
  // (the PC's hour is of the PC's day: New Year's night went out at the stroke of midnight)
  const day =
    h !== null && !URLQ.has('hour')
      ? Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
      : Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return day + (h - lon / 15) * 3600e3;
}
function pcHour() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
/* minutes a city's clocks are ahead of UTC (a zone the browser does not know: the sun's own time there) */
function zoneOf(c, d) {
  try {
    const [h, m] = d.toLocaleTimeString('en-GB', { ...HM, timeZone: c.tz }).split(':');
    // (across midnight too: from −10 hours to +13, never the other way round the day)
    const z = h * 60 + +m - d.getUTCHours() * 60 - d.getUTCMinutes();
    return ((((z + 630) % 1440) + 1440) % 1440) - 630;
  } catch (e) {
    return c.lon * 4;
  }
}
/* the clocks on stations and steeples (the user, 2026-12-23; `KIT.dial`): the time of the city nearest on the route —
   not of the last one passed, as in the HUD: a clock must not leap an hour as the train draws in —, or the PC's, or
   the hour asked for (?hour=) */
const DIAL = { at: -1, city: null, zone: 0 };
function dials() {
  const d = new Date(),
    r = JOURNEY.route;
  let h;
  if (URLQ.has('hour')) h = +URLQ.get('hour');
  else if (CFG.timeMode === 'pc' || !r) h = pcHour() + d.getSeconds() / 3600;
  else {
    if (DIAL.at < 0 || T - DIAL.at > 1) {
      DIAL.at = T;
      const km = JOURNEY.st.km;
      let best = km;
      DIAL.city = r.from;
      for (const e of r.events)
        if (e.kind === 'city' && Math.abs(e.km - km) < best) {
          best = Math.abs(e.km - km);
          DIAL.city = e.city;
        }
      DIAL.zone = zoneOf(WORLD.cities[DIAL.city], d);
    }
    h = d.getUTCHours() + (d.getUTCMinutes() + DIAL.zone) / 60 + d.getSeconds() / 3600;
  }
  h = ((h % 24) + 24) % 24;
  KIT.U.clock.value.set(((h % 12) / 12) * 2 * Math.PI, (h % 1) * 2 * Math.PI);
  return h;
}
/* the clock in the HUD: the time in the zone of the last city passed, or the PC's */
const HM = { hour: '2-digit', minute: '2-digit' };
function clockText() {
  const d = new Date(),
    r = JOURNEY.route;
  if (CFG.timeMode === 'pc' || !r) return d.toLocaleTimeString('en-GB', HM) + ' your time';
  const c = WORLD.cities[WORLD.lastCity(r, JOURNEY.st.km)];
  try {
    return d.toLocaleTimeString('en-GB', { ...HM, timeZone: c.tz }) + ' local time';
  } catch (e) {
    // (a zone the browser does not know: the sun's own time there)
    const h = (d.getUTCHours() + d.getUTCMinutes() / 60 + c.lon / 15 + 24) % 24,
      m = Math.floor((h % 1) * 60);
    return String(Math.floor(h)).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' local time';
  }
}
/* The sun never jumps (the user, 2026-12-22): when the hour the sky is drawn for changes at once — the property, a
   zone —, what is shown goes over to it in EASE.LONG s. `EASE.off`: how far off it still is, in hours */
const EASE = {
  LONG: 60,
  s: null,
  off: 0,
  from: 0,
  at: 0,
  /* nor when the line turns (the user, 2026-12-23): the route is a line of straight pieces, and where two of them meet
     its heading — and with it the sun's place over the scene — leapt; the train goes round a bend in half a minute */
  BEND: 0.11, // 1/s
  h: null, // the heading shown, how fast it turns (degrees), when it was looked at
  v: 0,
  t: 0,
  heading(to) {
    const dt = Math.min(1, Math.max(0, T - this.t));
    this.t = T;
    if (to === null) to = this.h ?? 90;
    if (this.h === null) this.h = to;
    const d = ((((to - this.h) % 360) + 540) % 360) - 180;
    this.v += (d * this.BEND * this.BEND - 2 * this.BEND * this.v) * dt;
    this.h += this.v * dt;
    if (Math.abs(d) < 0.05 && Math.abs(this.v) < 0.01) [this.h, this.v] = [to, 0];
    return this.h;
  },
  get busy() {
    return !!this.off || this.v !== 0;
  },
  hour(ms, lon) {
    const s = ms / 3600e3 + lon / 15;
    if (this.s === null) this.from = 0;
    else {
      const d = s - this.s,
        jump = d - 24 * Math.round(d / 24);
      if (Math.abs(jump) > 0.15) Object.assign(this, { from: this.off - jump, at: T });
    }
    this.s = s;
    this.off = this.from * (1 - smoothstep(0, this.LONG, T - this.at));
    if (!this.off) this.from = 0;
    return ms + this.off * 3600e3;
  },
  /* the journey itself jumped: the sky with it */
  reset() {
    Object.assign(this, { s: null, off: 0, from: 0, h: null, v: 0 });
  },
};
/* the hour where the train is → the sky, and the models' lamps and windows by it */
function setSky(p) {
  const ms = EASE.hour(skyMs(p.lon), p.lon),
    heading = EASE.heading(p.heading);
  SKY.update(ms, p.lat, p.lon, heading);
  WONDER.sky(ms, p.lat, p.lon, heading);
  KIT.light(1 - smoothstep(-5, 3, SKY.state.el), SKY.P.zen, SKY.P.hor, SKY.sun);
}
/* the scene laid anew where the train is; `towns`: its places too (the town it was in is far behind) */
function anew(towns) {
  TUBE.reset();
  WATER.reset();
  WEATHER.reset();
  LAND.renew();
  if (towns) LINE.reset();
  COUNTRY.reset();
  ADVERT.reset();
  DRESS.reset();
  TRAFFIC.reset();
  LOOP.reset();
  SMOKE.reset();
  HERD.reset();
  ALOFT.reset();
  WONDER.reset();
  SPARKS.reset();
  FIREWORKS.reset();
}
/* the train is at once somewhere else: a gap was made up, the other half of the world chosen. Nothing of what was round it
   goes over into what is: not the sun, the snow, the sea, nor how fast it ran — where the journey stands it stands, at
   the mark, and does not run past it */
function elsewhere() {
  if (JOURNEY.st.phase !== 'run') TRAIN.st.v = 0;
  EASE.reset();
  CLIME.reset(true);
  anew(true);
  // (the frame is there at once, it does not go there)
  CAM.update(0, true);
}
/* a gap made up at once: `sec` seconds of the journey. When it has gone further than the scene is laid, nothing of
   the scene is true any more */
function skip(sec) {
  const km = JOURNEY.st.km,
    r = JOURNEY.route;
  const was = JOURNEY.st.phase;
  JOURNEY.advance(sec);
  EASE.reset();
  // (it is no longer where a locomotive or its bogies were being changed)
  if (JOURNEY.route !== r || JOURNEY.st.km !== km || JOURNEY.st.phase !== was) TRAIN.settle();
  // (nor when it went aboard a ship meanwhile, or ashore)
  const ports = r && r.events.some(e => e.port && e.km > km - 1e-6 && e.km < JOURNEY.st.km + 1e-6);
  // (… and it may run on to the place where the journey stands, if that is laid: if it is not, it is no more ahead)
  if (JOURNEY.route === r && !ports && LINE.metres(JOURNEY.st.km - km) < 3000 && LINE.awaits()) return;
  elsewhere();
}
const SUN_EVERY = 1; // s between sun updates
let sunAt = -1;
/* what is seen on the way goes into the log (js/log.js), and what that earns (js/awards.js); twice a second */
const NOTE = { at: -1, km: 0, sec: 0, seen: {} };
function notice(dt) {
  NOTE.km += (TRAIN.st.v * dt) / 1000;
  NOTE.sec += dt;
  if (T - NOTE.at < 0.5 && T >= NOTE.at) return;
  NOTE.at = T;
  LOG.road(NOTE.km, SKY.state.el < -4);
  NOTE.km = 0;
  const day = new Date(),
    feast = AWARDS.feast(day.getMonth() + 1, day.getDate());
  if (feast && JOURNEY.st.phase === 'run') LOG.fest(feast, NOTE.sec);
  NOTE.sec = 0;
  for (const n of LINE.sights(CAM.view.position.x + ORIGIN.x)) LOG.sight(n);
  // (each once as it appears)
  const now = WONDER.seen();
  for (const k in now) {
    if (now[k] && !NOTE.seen[k]) LOG.met(k);
    NOTE.seen[k] = now[k];
  }
  const won = AWARDS.check(Date.now());
  if (won.length) BOOK.won(won);
}
/* the people of the towns put their lamps on and out: a window or two in the frame every few seconds, as many on
   as out (`KIT.U.turn`). By themselves: to the beat of the music they flickered (the user, 2026-12-26) */
const LODGERS = { wait: 5, rnd: seeded(61), n: 0 };
function lodgers(dt) {
  LODGERS.wait -= dt;
  if (LODGERS.wait > 0) return;
  LODGERS.wait = 4 + 5 * LODGERS.rnd();
  LODGERS.n++;
  KIT.U.turn.value = (KIT.U.turn.value + 0.004) % 1;
}
const AGE = 20000 * Math.PI; // s, 17 hours
function step(dt) {
  T += dt;
  // (a float has no room for days: after a week the leaves moved in jerks. What goes by it is back where it was then,
  // or as good as)
  KIT.U.time.value = T % AGE;
  MUSIC.step();
  AUDIO.step(dt);
  MEDIA.step();
  lodgers(dt);
  dials();
  JOURNEY.step(dt);
  TRAIN.update(dt);
  KIT.U.run.value = Math.abs(TRAIN.st.v) / 60;
  rebase();
  STRAIT.step(dt);
  // (the train is somewhere else than the land shows: the land is laid anew)
  if (CLIME.update(dt)) anew(JOURNEY.st.phase === 'run');
  // (… or it has stood there since another season)
  else if (CLIME.aged()) elsewhere();
  CAM.update(dt);
  WEATHER.update(dt, CAM.view, CAM.target);
  WATER.update(dt, CAM.view);
  // (one stretch built a step: a town's first, the country's when no town wants one)
  COUNTRY.update(dt, CAM.view, LINE.update(dt, CAM.view));
  DRESS.update(CAM.view);
  WIRES.update(dt, CAM.view);
  BOARD.update(dt);
  ADVERT.update(dt, CAM.view);
  BOOK.update();
  FLAIR.update();
  notice(dt);
  TRAFFIC.update(dt, CAM.view);
  HERD.update(dt, CAM.view);
  ALOFT.update(dt, CAM.view);
  WONDER.update(dt, CAM.view);
  FIREWORKS.update(dt, CAM.view);
  SPARKS.step(dt, CAM.view);
  SMOKE.step(dt, CAM.view);
  LAND.update(CAM.view, 1);
  LAND.regauge();
  SOUND.step(dt);
  if (T - sunAt >= SUN_EVERY || sunAt < 0 || EASE.busy) {
    sunAt = T;
    const p = JOURNEY.where();
    if (p) setSky(p);
  }
}

/* the full map lies over all of the scene: nothing is drawn under it. The scene lives on; `stale`: the canvas has another
   size, and what was on it is gone (Windows' taskbar shows a strip of it) */
const FRAME = { fps: 0, last: 0, wall: 0, map: 0, stale: false };
const covered = () => document.body.dataset.map === 'full';
function frame(ms) {
  const now = RT();
  VSYNC.tick(ms);
  if (VSYNC.skip(ms)) return;
  // (paused by Wallpaper Engine: that time is made up when it goes on)
  if (paused) return;
  let dt = now - FRAME.last;
  const wall = Date.now(),
    slept = (wall - FRAME.wall) / 1000 - dt;
  FRAME.last = now;
  FRAME.wall = wall;
  const under = covered();
  // (frames that cost nothing say nothing of the card)
  if (under) AUTOQ.reset();
  else {
    AUTOQ.tick(dt);
    RES.tick(dt);
  }
  // (while a computer sleeps the page's own clock stands, but on Windows)
  if (slept > 30) dt += slept;
  // a long gap (hidden, asleep, paused by WE) is made up at once, capped
  if (dt > 30) {
    skip(Math.min(dt, CFG.maxAway * 3600));
    dt = 0;
  }
  dt = Math.min(dt, 0.25);
  const t0 = performance.now();
  for (let t = dt; t > 1e-6; t -= 0.05) step(Math.min(0.05, t));
  if (now - lastSave > 10) {
    lastSave = now;
    JOURNEY.save();
  }
  const t1 = performance.now();
  if (!under || FRAME.stale) renderFrame();
  FRAME.stale = false;
  const bare = HUD.bare(),
    map = document.body.dataset.map !== 'hidden' && !bare;
  if (!bare) STRIP.draw();
  HUD.flip(now);
  if ((MAP.dirty && map) || now - FRAME.map > 0.25) {
    FRAME.map = now;
    if (map) MAP.draw();
    HUD.update();
  }
  const t2 = performance.now();
  if (!under) AUTOQ.probe(t2 - t0);
  if (PERF.recs.length) PERF.sample(ms, t1 - t0, t2 - t1);
  PERF.read(ms);
}

function init() {
  const we = STORE.get('we');
  if (CFG.we && !FRAME.fps) FRAME.fps = +STORE.get('fps') || 0;
  if (we) for (const k in we) if (PROP[k] && k !== 'hemisphere') PROP[k](we[k].value);
  if (we && !URLQ.has('hemi')) CFG.hemi = hemiOf(we.hemisphere ? we.hemisphere.value : 'E');
  SETTINGS.preload();
  UI.fit();
  addEventListener('resize', resized);
  QUALITY.init();
  // (the train put together in the depot panel is kept; ?train= wins)
  if (!URLQ.has('train')) TRAIN.recall();
  LOG.load();
  const away = JOURNEY.load(startCity());
  // (stopped in before a stop counted as seeing its landmark: v=131)
  for (const id of LOG.cities.keys()) {
    const n = LANDMARKS.of(WORLD.cities[id]);
    if (n) LOG.sight(n);
  }
  initRenderer();
  SKY.init(scene);
  LAMPS.init(scene);
  LAND.init(scene);
  WATER.init(scene);
  WEATHER.init(scene);
  TRAIN.init(scene);
  LOOP.init(scene);
  TRAFFIC.init(scene);
  BORDER.init(scene);
  WIRES.init(scene);
  STRAIT.init(scene);
  LINE.init(scene);
  COUNTRY.init(scene);
  DRESS.init(scene);
  BOARD.init(scene);
  ADVERT.init(scene);
  FLAIR.init(scene);
  SMOKE.init(scene);
  HERD.init(scene);
  ALOFT.init(scene);
  WONDER.init(scene);
  SPARKS.init(scene);
  AUDIO.init();
  MEDIA.init();
  CAM.init();
  MAP.init();
  HUD.init();
  STRIP.init();
  SETTINGS.init();
  MUSIC.init();
  SOUND.init();
  resize();
  TRAIN.update(0);
  CLIME.update(0);
  CAM.update(0, true);
  WEATHER.update(0, CAM.view, CAM.target);
  // (the town the train starts in: all of it that is in sight, at once)
  LINE.update(0, CAM.view, Infinity);
  COUNTRY.update(0, CAM.view, Infinity);
  DRESS.update(CAM.view);
  WIRES.update(0, CAM.view);
  BOARD.update(0);
  const p = JOURNEY.where();
  if (p) setSky(p);
  LAND.update(CAM.view, Infinity);
  LAND.regauge();
  initPipeline();
  ready = true;
  HUD.update(true);
  SPLASH.say(document.getElementById('hud').title, 0.55);
  addEventListener('resize', resize);
  addEventListener('pagehide', () => {
    JOURNEY.save();
    STORE.leave();
  });
  // (seen again: if another page has kept the log meanwhile, this one reads it anew — `STORE.mine`)
  document.addEventListener('visibilitychange', () => {
    JOURNEY.save();
    if (document.hidden) STORE.leave();
  });
  SAVE.offer(codeGiven);
  if (away > 30) console.info('made up', Math.round(away), 's away');
  renderer
    .init()
    // (now it is known which backend it is)
    .then(() => (KIT.thrift(renderer.backend), SPLASH.say('', 0.65)))
    .then(warm)
    .then(() => SPLASH.say('', 0.9))
    // (the depot's pictures have shaders of their own, over a second the first time: js/photo.js)
    .then(() => renderer.backend.device && PHOTO.shoot({ name: 'eur-coach', paint: 'moon' }))
    .then(settle)
    .then(() => SPLASH.say('', 1))
    .then(
      () => {
        shadersReady = true;
        SPLASH.off();
        FRAME.last = RT();
        FRAME.wall = Date.now();
        // (?noloop: the tests draw their own frames)
        if (!URLQ.has('noloop')) renderer.setAnimationLoop(frame);
        APP.start();
      },
      e => {
        console.error('renderer could not start', e);
        SPLASH.say('Neither WebGPU nor WebGL 2 is available here: the scene cannot be drawn', undefined, true);
      }
    );
}

init();
