'use strict';
/* Shared helpers, the configuration, storage. Classic script: everything is global. */

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
/* is it in the scene still, whatever it is a part of (its own `parent` stays when the group round it is let go) */
const inScene = o => {
  while (o.parent) o = o.parent;
  return !!o.isScene;
};
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* a seeded random stream (mulberry32): generation never uses Math.random, and every kind of thing drawn has a stream
   of its own, so a new feature never shifts what an old one draws */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* real time in seconds (audio, frame pacing); the sim's own time is T, advanced only in step() */
const RT = () => performance.now() / 1000;

const URLQ = new URLSearchParams(location.search);
/* now; ?month=1 … 12: the middle of that month (review sheets: the seasons) */
const dateNow = () => {
  const d = new Date();
  if (URLQ.has('month')) d.setUTCMonth(+URLQ.get('month') - 1, 15);
  return d;
};

const CFG = {
  we: !!window.wallpaperRegisterAudioListener,
  hemi: 'E', // 'E' Eurasia, Africa, Oceania; 'W' the Americas
  timeScale: 1, // geographic progress × this
  maxAway: 8, // hours: how much of a closed or hidden wallpaper's time the train makes up at most
  seed: 1,
  timeMode: 'local', // the sky's hour: 'local' where the train is, 'pc' the PC's clock
  weather: 'auto', // by the climate, or always one kind (js/weather.js: `KINDS`)
  // the next destination is chosen by itself, as soon as the train has arrived: in Wallpaper Engine unless one turns it
  // off, in a browser only if one asks for it (the user, 2026-12-31; js/settings.js `HERE`)
  autoNext: !!window.wallpaperRegisterAudioListener,
  degrees: 'C', // the temperature in the bar (js/hud.js): C | F
  units: 'km', // distances: km | mi
  face: 'always', // the interface: always | click (it is hidden till one clicks: js/hud.js `bare`)
  uiSize: 1, // … and how large it is (`UI`)
  zoom: 100, // % (the camera's distance)
  quality: 'auto', // auto | high | low (js/quality.js)
  dof: true, // the lens's blur of the distance (js/lens.js); ?dof=0
  mapView: 'mini', // the map over the scene: mini | hidden (the full map opens on a click)
  reaction: true, // the scene answers to the music that plays (js/audio.js)
  nowPlaying: true, // the track that plays is on the station's board and on the hoardings (js/media.js)
  music: true, // the radio, in a browser only (js/music.js), and how loud, %
  musicVolume: 60,
  sounds: true, // … and the sounds of the train and of the land (js/sound.js)
  soundsVolume: 50,
  awake: true, // the screen stays on, in the installed app only (js/app.js)
  postcards: true, // one slides in when the train stops somewhere (js/book.js)
  strip: true, // the line strip over the scene (js/strip.js)
  // js/consist.js; `auto`: the train is the country's (js/rails.js, js/train.js); `second`: what stands in for one's own
  // locomotive where there are no wires ('': whatever its railways have)
  train: {
    theme: 'soviet',
    preset: 'express',
    cars: 9,
    custom: null,
    made: false,
    auto: true,
    second: '',
    paint: '',
    deco: {},
  },
};
if (URLQ.has('hemi')) CFG.hemi = URLQ.get('hemi').toUpperCase() === 'W' ? 'W' : 'E';
if (URLQ.has('ts')) CFG.timeScale = Math.max(0.1, +URLQ.get('ts') || 1);
if (URLQ.has('seed')) CFG.seed = +URLQ.get('seed') || 1;
if (URLQ.get('dof') === '0') CFG.dof = false;
// ?train=theme:preset:cars (review sheets, tests)
if (URLQ.has('train')) {
  const [theme, preset, cars] = URLQ.get('train').split(':');
  Object.assign(CFG.train, { theme, preset: preset || 'express', cars: +cars || 9, auto: false });
}

/* localStorage, prefixed (file:// pages share one origin with the sibling wallpapers), never throwing: storage throws
   in private mode, is per monitor in Wallpaper Engine and wiped by its screensaver mode */
const STORE = {
  get(k) {
    try {
      const v = localStorage.getItem('sleeper.' + k);
      return v == null ? null : JSON.parse(v);
    } catch (e) {
      return null;
    }
  },
  shut: false, // (another log has just been written: nothing more, the page starts again)
  set(k, v) {
    if (this.shut) return;
    try {
      localStorage.setItem('sleeper.' + k, JSON.stringify(v));
    } catch (e) {
      /* full or forbidden: the wallpaper runs on without it */
    }
  },
  /* Two pages of one storage — a tab and the app, two monitors — hold a log each and would write over one another's: one
     of them keeps it ('owner': who, and when last), the others look on. May this one write? When the one that kept it is
     gone and has written since this page read it, this page knows less than what is kept: it starts again. */
  me: Math.random().toString(36).slice(2),
  was: '', // the owner's mark when this page read the log
  LEASE: 30e3, // ms after which an owner that says nothing is gone
  mine() {
    if (this.shut) return false;
    const o = this.get('owner'),
      now = Date.now();
    if (o && o.id !== this.me) {
      if (!o.gone && Math.abs(now - o.t) < this.LEASE) return false;
      if (this.mark() !== this.was) {
        if (!document.hidden) this.again();
        return false;
      }
    }
    this.set('owner', { id: this.me, t: now });
    return true;
  },
  mark() {
    const o = this.get('owner');
    return o ? o.id + o.t : '';
  },
  /* the page goes, or is hidden: another may write at once */
  leave() {
    const o = this.get('owner');
    if (!this.shut && o && o.id === this.me) this.set('owner', { ...o, gone: 1 });
  },
  /* what is kept is another log now (js/save.js): nothing more is written, whoever has a page open reads it anew */
  again(fresh) {
    if (fresh) this.set('owner', { id: this.me + '+', t: Date.now(), gone: 1 });
    this.shut = true;
    location.reload();
  },
};
STORE.was = STORE.mark();

/* a file of data that is asked for only when something needs it (`js/data/…`): → a promise, true once it is there. With no
   network just now it is asked for again the next time */
const LATER = new Map();
function later(file) {
  if (!LATER.has(file))
    LATER.set(
      file,
      new Promise(done => {
        const s = document.createElement('script'),
          own = document.querySelector('script[src*="js/core.js"]');
        s.src = file + ((own && own.getAttribute('src').match(/\?.*$/)) || [''])[0];
        s.onload = () => done(true);
        s.onerror = () => {
          LATER.delete(file);
          s.remove();
          done(false);
        };
        document.head.append(s);
      })
    );
  return LATER.get(file);
}

/* A browser makes no sound before one has done something on the page: `fn` at every click, tap and key from now on, till
   what comes back is called. (Not at a touch's `pointerdown`: that is no such thing yet, only a mouse's is.) */
function onGesture(fn) {
  const on = ['pointerup', 'click', 'keydown'];
  for (const k of on) addEventListener(k, fn);
  return () => {
    for (const k of on) removeEventListener(k, fn);
  };
}

/* a distance in the unit asked for (property `units`), as a number and in words; `fmtM`: metres, or feet */
const inUnit = km => (CFG.units === 'mi' ? km * 0.621371 : km);
const fmtKm = km => Math.round(inUnit(km)).toLocaleString('en-US') + ' ' + CFG.units;
const fmtM = m =>
  CFG.units === 'mi'
    ? Math.round(m * 3.28084).toLocaleString('en-US') + ' ft'
    : Math.round(m).toLocaleString('en-US') + ' m';
/* … and a sentence that names kilometres (js/awards.js `how`) */
const saidIn = s =>
  CFG.units === 'mi'
    ? s.replace(/([\d,]+) (km|m)\b/g, (_, n, u) => (u === 'km' ? fmtKm : fmtM)(+n.replace(/,/g, '')))
    : s;

/* How large the interface is (property `uisize`): `small` — the bar, the buttons, the cards —, `big` — the depot and the
   log, which want room: no larger than leaves them the 1280 × 720 they are laid out for. style.css lays both on by
   `zoom` ("the size of the interface"); in there a length of the window is `--vw`, `--vh`, never vw or vh: whether those
   grow with `zoom` as well is another thing in every browser. The mini map is a canvas and grows by itself.
   What goes by the room there is, and not by the window, is a class of the page: `narrow`, `tight`, `low`. */
const UI = {
  small: 1,
  big: 1,
  phone: () => innerWidth <= 760 || innerHeight <= 480,
  fit() {
    const w = innerWidth,
      h = innerHeight,
      phone = this.phone(),
      s = document.documentElement.style,
      tb = parseFloat(s.getPropertyValue('--tb')) || 0,
      // (as asked for, while there are a × b px for it)
      upTo = (a, b) => clamp(Math.min(w / a, (h - tb) / b), 1, CFG.uiSize),
      c = document.body.classList;
    // (a window of no size: as it was)
    if (!(w > 0 && h > 0)) return;
    this.small = phone ? (w < h ? upTo(360, 1) : upTo(700, 340)) : upTo(900, 620);
    this.big = phone ? this.small : upTo(1280, 712);
    for (const [k, z] of [
      ['s', this.small],
      ['b', this.big],
    ]) {
      s.setProperty('--ui-' + k, z);
      s.setProperty('--tb-' + k, tb / z + 'px');
      s.setProperty('--vw-' + k, w / 100 / z + 'px');
      s.setProperty('--vh-' + k, h / 100 / z + 'px');
    }
    c.toggle('narrow', w / this.small <= 1500);
    c.toggle('tight', w / this.small <= 1080);
    c.toggle('low', !phone && h / this.big <= 960);
  },
};
function fmtDur(h) {
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  const m = Math.round(h * 60);
  if (h < 48) return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min';
  return (h / 24).toFixed(1) + ' days';
}
