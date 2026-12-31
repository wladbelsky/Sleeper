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
  train: { theme: 'soviet', preset: 'express', cars: 9, custom: null, auto: true, second: '', paint: '', deco: {} },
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

const fmtKm = km => (km >= 1000 ? Math.round(km).toLocaleString('en-US') : Math.round(km)) + ' km';
function fmtDur(h) {
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  const m = Math.round(h * 60);
  if (h < 48) return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min';
  return (h / 24).toFixed(1) + ' days';
}
