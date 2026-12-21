'use strict';
/* Start-up, Wallpaper Engine properties, the frame loop, the stage-0 HUD. */

let T = 0; // sim time, advanced only in step()
let paused = false;
let lastSave = 0;

const START = { E: ['Moscow', 'RU'], W: ['Chicago', 'US'] };
function startCity() {
  const [n, cc] = START[CFG.hemi],
    c = WORLD.byName(n, cc);
  if (c) return c.id;
  return WORLD.cities.filter(c => c.hemi === CFG.hemi).sort((a, b) => b.pop - a.pop)[0].id;
}

/* ---------- Wallpaper Engine properties ---------- */
const PROP = {
  schemecolor: () => {},
  hemisphere: v => setHemi(v === 'W' ? 'W' : 'E'),
  timescale: v => {
    CFG.timeScale = Math.max(1, +v || 1);
  },
  maxaway: v => {
    CFG.maxAway = Math.max(0, +v || 0);
  },
};
function applyUserProperties(p) {
  for (const k in p) if (PROP[k] && p[k] && 'value' in p[k]) PROP[k](p[k].value);
  HUD.update(true);
}
/* WE hands its properties over once: a reloaded page gets none, so the last ones are kept and replayed at start */
window.wallpaperPropertyListener = {
  applyUserProperties(p) {
    const keep = STORE.get('we') || {};
    for (const k in p) if (p[k] && 'value' in p[k]) keep[k] = { value: p[k].value };
    STORE.set('we', keep);
    if (ready) applyUserProperties(p);
  },
};
let ready = false;

function setHemi(h) {
  if (h === CFG.hemi && ready) return;
  if (ready) JOURNEY.save();
  CFG.hemi = h;
  if (ready) {
    JOURNEY.load(startCity());
    MAP.rebuild();
  }
}

/* ---------- HUD (stage 0: a strip over the map) ---------- */
const HUD = (() => {
  const SCALES = [1, 5, 20, 60, 240];
  let el,
    last = '';
  const set = (id, t) => {
    const n = document.getElementById(id);
    if (n && n.textContent !== t) n.textContent = t;
  };
  function update(force) {
    const st = JOURNEY.st,
      r = JOURNEY.route;
    if (!r) return;
    const C = WORLD.cities,
      cn = WORLD.countries[WORLD.countryAt(r, st.km)],
      ns = JOURNEY.nextStop;
    const trip = r.from === r.to ? C[r.to].name : `${C[r.from].name} → ${C[r.to].name}`;
    const phase = {
      run: 'Under way',
      dwell: 'Stopped at ' + C[JOURNEY.origin()].name,
      arrived: r.from === r.to ? 'Waiting for a destination' : 'Arrived',
      idle: 'Waiting',
    }[st.phase];
    const s = [trip, phase, cn ? cn.name : '', ns ? `Next stop ${C[ns.city].name} · ${fmtKm(ns.km - st.km)}` : ''].join(
      '|'
    );
    if (!force && s === last) return;
    last = s;
    set('trip', trip);
    set('phase', phase + (cn ? ' · ' + cn.name : ''));
    set(
      'next',
      ns ? `Next stop ${C[ns.city].name}${C[ns.city].nat ? ' · ' + C[ns.city].nat : ''} · ${fmtKm(ns.km - st.km)}` : ''
    );
    set(
      'left',
      r.legs.length
        ? `${fmtKm(Math.max(0, r.length - st.km))} to go · about ${fmtDur(JOURNEY.eta())}`
        : 'Click a city on the map'
    );
    set('hemi', CFG.hemi === 'E' ? 'East' : 'West');
    set('scale', CFG.timeScale + '×');
  }
  function init() {
    el = document.getElementById('hud');
    el.addEventListener('click', e => {
      const act = e.target.dataset.act;
      if (act === 'hemi') {
        setHemi(CFG.hemi === 'E' ? 'W' : 'E');
        STORE.set('ui', { hemi: CFG.hemi, ts: CFG.timeScale });
      }
      if (act === 'scale') {
        CFG.timeScale = SCALES[(SCALES.indexOf(CFG.timeScale) + 1) % SCALES.length];
        STORE.set('ui', { hemi: CFG.hemi, ts: CFG.timeScale });
      }
      update(true);
      MAP.dirty = true;
    });
  }
  return { init, update };
})();

/* ---------- simulation ---------- */
function step(dt) {
  T += dt;
  JOURNEY.step(dt);
}

let lastFrame = 0,
  lastDraw = 0;
function frame() {
  requestAnimationFrame(frame);
  const now = RT();
  let dt = now - lastFrame;
  lastFrame = now;
  if (paused) return;
  // a long gap (hidden, asleep, paused by WE) is made up at once, capped
  if (dt > 30) {
    JOURNEY.advance(Math.min(dt, CFG.maxAway * 3600));
    dt = 0;
  }
  dt = Math.min(dt, 0.25);
  for (let t = dt; t > 1e-6; t -= 0.05) step(Math.min(0.05, t));
  if (now - lastSave > 10) {
    lastSave = now;
    JOURNEY.save();
  }
  if (MAP.dirty || now - lastDraw > 0.25) {
    lastDraw = now;
    MAP.draw();
    HUD.update();
  }
}

function init() {
  const ui = STORE.get('ui');
  if (ui && !CFG.we) {
    if (!URLQ.has('hemi')) CFG.hemi = ui.hemi === 'W' ? 'W' : 'E';
    if (!URLQ.has('ts')) CFG.timeScale = ui.ts || 1;
  }
  const we = STORE.get('we');
  if (we) applyWeCached(we);
  const away = JOURNEY.load(startCity());
  MAP.init();
  HUD.init();
  ready = true;
  HUD.update(true);
  document.getElementById('splash').classList.add('off');
  addEventListener('pagehide', () => JOURNEY.save());
  document.addEventListener('visibilitychange', () => document.hidden && JOURNEY.save());
  window.wallpaperPropertyListener.setPaused = p => {
    paused = p;
    if (p) JOURNEY.save();
  };
  if (away > 30) console.info('made up', Math.round(away), 's away');
  lastFrame = RT();
  if (!URLQ.has('noloop')) requestAnimationFrame(frame);
}
function applyWeCached(p) {
  for (const k in p) if (PROP[k] && k !== 'hemisphere') PROP[k](p[k].value);
  if (p.hemisphere) CFG.hemi = p.hemisphere.value === 'W' ? 'W' : 'E';
}

init();
