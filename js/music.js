'use strict';
/* The radio (stage 12, part 3): quiet music in a browser — never in Wallpaper Engine, where the user's own plays. Sixty-two
   tracks of ours (lo-fi with the instruments of where the train is), a file each in `music/`: in the repository, never in
   the Workshop's package; without them nothing is heard and nothing is said.
   - **What comes next** (`pick`, pure): of the region the train is in, or of none (`any`); by the sun there — day, night, and
     one for a dawn, one for an evening —; winter's where snow lies, New Year's from the 15th of December to the 10th of
     January; some that go with rain, a ferry, mountains, a great city. Not one of the last heard. What plays is played out:
     a border changes what comes after it.
   - **How it plays**: two decks, one fading into the other; in fog all of it is dull (a low-pass filter). A browser lets no
     page make a sound by itself: it begins with the first click. In a page that is hidden it plays on.
   - The scene answers to it as to any music (js/audio.js `feed`), the boards show it (js/media.js), its sleeve drawn here.
   A file's name says all: region-when-…, `winter` and `newyear` in it. `?radio=0` never, `?radio=1` in a test too. */
const MUSIC = (() => {
  const BASE = 'music/',
    BY = 'Sleeper Radio',
    IN = 3, // s a track takes to come in
    OUT = 5, // … and the one before it to go, before its end
    PAST = 24, // how many are remembered
    TRIES = 3; // files that cannot be read one after another: there are none
  const TITLES = {
    'ru-day-1': 'Birches in Between',
    'ru-day-2': 'Tea at Forty Below',
    'ru-night-1': 'Lamps of the Volga',
    'ru-night-2': 'The Conductor Hums',
    'ru-any-winter': 'Snow on the Sleepers',
    'ru-any-newyear-1': 'Tangerines',
    'ru-any-newyear-2': 'Lights in the Yard',
    'eu-day-1': 'Rooftops, Slowly',
    'eu-day-2': 'A Café by the Platform',
    'eu-night-1': 'Rain on Cobbles',
    'eu-night-2': 'Last Tram Home',
    'eu-any-winter': 'Woollen Scarf',
    'eu-any-newyear': 'Market Square',
    'md-day-1': 'Lemon Trees',
    'md-day-2': 'Harbour at Noon',
    'md-night-1': 'Warm Stones',
    'md-night-2': 'Terrace Lights',
    'na-day-1': 'Long Horizon',
    'na-day-2': 'Porch Radio',
    'na-night-1': 'Neon Diner',
    'na-night-2': 'Freight Yard Blues',
    'na-any-winter': 'Lake Effect',
    'na-any-newyear': 'Midnight in Union Station',
    'la-day-1': 'Red Earth',
    'la-day-2': 'Hammock Weather',
    'la-night-1': 'Balcony Songs',
    'la-night-2': 'Late Bus Up the Hill',
    'la-night-3': 'Palms After Dark',
    'me-day-1': 'Dust and Mint',
    'me-day-2': 'The Long Bazaar',
    'me-night-1': 'Dunes by Starlight',
    'me-night-2': 'Courtyard Fountain',
    'af-day-1': 'Acacia Shade',
    'af-day-2': 'Morning by the River',
    'af-night-1': 'Embers',
    'af-night-2': 'Crickets and Strings',
    'in-day-1': 'Monsoon Letters',
    'in-day-2': 'Platform Chai',
    'in-night-1': 'Night Mail South',
    'in-night-2': 'Lotus Pond',
    'ea-day-1': 'Paper Umbrella',
    'ea-day-2': 'Rice Terraces',
    'ea-night-1': 'Vending Machine Glow',
    'ea-night-2': 'Moon Over the Strait',
    'ea-any-winter': 'Snow Country',
    'ea-any-newyear': 'First Sunrise',
    'any-day-departure': 'Departure',
    'any-day-ferry': 'Ferry',
    'any-day-junction': 'Junction',
    'any-day-mountain-pass': 'Mountain Pass',
    'any-day-noon': 'Noon',
    'any-day-rain': 'Rain on the Window',
    'any-day-frost-winter': 'Frost Flowers',
    'any-day-snowfall-winter': 'Snowfall',
    'any-morning-dawn': 'Dawn',
    'any-evening-dining-car': 'Dining Car',
    'any-night-city': 'City Lights Passing',
    'any-night-lullaby': 'Lullaby for a Sleeper',
    'any-night-stars': 'Stars Over the Line',
    'any-night-winter': 'White Night Train',
    'any-any-newyear-road': 'New Year on the Road',
    'any-any-newyear-waltz': 'Carriage Waltz',
  };
  const LIST = Object.keys(TITLES).map(id => {
    const [region, when] = id.split('-');
    return { id, region, when, winter: id.includes('winter'), newyear: id.includes('newyear'), title: TITLES[id] };
  });
  /* a region by the style of its country's towns (js/line.js `styleOf`) */
  const REGION = {
    russian: 'ru',
    turan: 'ru',
    northern: 'eu',
    british: 'eu',
    mediterranean: 'md',
    american: 'na',
    latin: 'la',
    brazilian: 'la',
    arabian: 'me',
    african: 'af',
    indian: 'in',
    tropical: 'in',
    chinese: 'ea',
    japanese: 'ea',
  };
  /* tracks that go with something: how much likelier while it is so, and what is left of them while it is not */
  const WITH = {
    'any-day-rain': ['rain', 5, 0],
    'any-day-ferry': ['sea', 8, 0.4],
    'any-day-mountain-pass': ['hills', 4, 0.4],
    'any-night-city': ['city', 4, 0.4],
    'any-night-stars': ['clear', 2, 0.3],
  };

  /* ---------- what comes next ---------- */
  const festive = d => (d.getMonth() === 11 && d.getDate() >= 15) || (d.getMonth() === 0 && d.getDate() <= 10);
  /* may a track be played there and then */
  function fits(t, c) {
    if (t.region !== 'any' && t.region !== c.region) return false;
    if (t.newyear && !c.newyear) return false;
    if (t.winter && !c.winter) return false;
    if (t.when === 'morning') return c.rising && c.el > -6 && c.el < 14;
    if (t.when === 'evening') return !c.rising && c.el > -8 && c.el < 12;
    return t.when === 'any' || t.when === (c.el < -4 ? 'night' : 'day');
  }
  /* have: a Set of ids there is a choice of (no network: those that are kept), or none.
     c: { region, el (the sun's elevation), rising, winter, newyear, and what WITH names }; past: ids, the last one heard
     at the end; rnd: 0 … 1 → a track */
  function pick(c, past, rnd, have) {
    const all = LIST.filter(t => fits(t, c) && (!have || have.has(t.id))).map(t => {
      const w = WITH[t.id];
      return [t, (t.region === 'any' ? 1 : 3) * (t.newyear || t.winter ? 1.6 : 1) * (w ? (c[w[0]] ? w[1] : w[2]) : 1)];
    });
    const can = all.filter(q => q[1] > 0),
      // (none of the last ones: two thirds of what there is are heard before one comes again)
      rest = Math.floor((can.length * 2) / 3),
      late = new Set(rest ? past.filter(id => can.some(q => q[0].id === id)).slice(-rest) : []),
      of = can.filter(q => !late.has(q[0].id));
    let v = rnd() * of.reduce((s, q) => s + q[1], 0);
    for (const [t, w] of of) if ((v -= w) <= 0) return t;
    return of.length ? of[of.length - 1][0] : null;
  }
  /* how it is where the train is */
  function now() {
    const r = JOURNEY.route,
      cn = r ? WORLD.countries[WORLD.countryAt(r, JOURNEY.st.km)] : null,
      s = SKY.state,
      P = CLIME.here,
      at = LINE.places.find(p => !p.border && Math.abs(TRAIN.st.x - p.x) < p.half);
    return {
      region: REGION[cn ? LINE.styleOf(cn.iso, cn.cont) : 'northern'],
      el: s.el,
      rising: s.az < 180,
      winter: P.S.snow > 0.35,
      newyear: festive(dateNow()),
      rain: WEATHER.cur.wet > 0.4,
      sea: STRAIT.shown(),
      hills: P.far > 600,
      city: !!at && ['big', 'metropolis'].includes(at.size),
      clear: WONDER.clear > 0.5,
    };
  }

  /* ---------- its sleeves ---------- */
  // sky, disc, the far tint, the near one, the foot; by night the sky is dark
  const INKS = {
    ru: ['#cfe0dc', '#e2574c', '#8fb0a4', '#3f6b5e', '#1f3a38'],
    eu: ['#f1dcc2', '#d9704a', '#c0937b', '#7d5a5c', '#3a3040'],
    md: ['#bfe3ea', '#f4b23e', '#4fa3b8', '#e9dcc0', '#2d6277'],
    na: ['#f6d9a8', '#e5673c', '#d08a5a', '#9a4f3c', '#40303a'],
    la: ['#f8e0a0', '#e84f5e', '#58a884', '#2c7a66', '#1d4a4a'],
    me: ['#f3d6a4', '#c9573c', '#dba765', '#b87a45', '#5a3b36'],
    af: ['#f7c873', '#d8432f', '#c98a3e', '#7d4a2c', '#33241f'],
    in: ['#f9d5b8', '#e4572e', '#7fb39a', '#3d7f78', '#4a2745'],
    ea: ['#f3e6dc', '#d23c3c', '#a9b8c4', '#5d7488', '#28364a'],
    any: ['#d9dfe6', '#e9a23b', '#92a5b8', '#54697f', '#26323f'],
  };
  function sleeve(t) {
    const N = 512,
      cv = document.createElement('canvas'),
      g = cv.getContext('2d'),
      r = seeded([...t.id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)),
      night = t.when === 'night' || t.newyear,
      [sky, disc, far, near, foot] = INKS[t.region];
    cv.width = cv.height = N;
    const fill = (c, f) => {
      g.fillStyle = c;
      g.beginPath();
      f();
      g.fill();
    };
    // (a tint gone toward night)
    const dim = hex => {
      if (!night) return hex;
      const n = parseInt(hex.slice(1), 16),
        q = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * 0.22 + [12, 20, 50][i]));
      return `rgb(${q.join()})`;
    };
    fill(dim(sky), () => g.rect(0, 0, N, N));
    if (night) for (let i = 0; i < 40; i++) fill('#fff6da', () => g.arc(r() * N, r() * 260, 0.8 + r() * 1.6, 0, 7));
    const dx = 130 + r() * 250,
      dy = 130 + r() * 70;
    fill(night ? '#f5ecd0' : disc, () => g.arc(dx, dy, night ? 46 : 74, 0, 7));
    if (night) fill(dim(sky), () => g.arc(dx + 20, dy - 10, 40, 0, 7));
    const ridge = (c, y, a, l, p) =>
      fill(c, () => {
        g.moveTo(0, N);
        for (let x = 0; x <= N; x += 6)
          g.lineTo(x, y - a * Math.sin(x / l + p) - a * 0.35 * Math.sin(x / (l * 0.37) + p));
        g.lineTo(N, N);
      });
    const p = r() * 6;
    if (t.region === 'eu' || t.region === 'any') {
      // roofs one behind another
      for (const [c, y, w] of [
        [far, 300, 58],
        [near, 350, 76],
      ])
        for (let x = -20 - r() * 30; x < N; x += w) {
          const h = r() * 50;
          fill(dim(c), () => {
            g.moveTo(x, N);
            g.lineTo(x, y - h);
            g.lineTo(x + w / 2, y - h - 34);
            g.lineTo(x + w, y - h);
            g.lineTo(x + w, N);
          });
          if (night && r() < 0.7) fill('#ffd27a', () => g.rect(x + w * 0.4, y - h + 14, 11, 15));
        }
    } else if (t.region === 'na') {
      // table mountains
      for (const [c, y, w] of [
        [far, 290, 190],
        [near, 345, 250],
      ])
        for (let x = -60 + r() * 60; x < N; x += w + 30 + r() * 60)
          fill(dim(c), () => {
            g.moveTo(x - 30, N);
            g.lineTo(x + 24, y - r() * 30);
            g.lineTo(x + w - 24, y - r() * 10);
            g.lineTo(x + w + 30, N);
          });
    } else {
      ridge(dim(far), 330, t.region === 'ea' || t.region === 'ru' ? 46 : 26, t.region === 'me' ? 120 : 74, p);
      ridge(dim(near), 380, t.region === 'me' ? 34 : 20, t.region === 'me' ? 150 : 110, p * 2);
    }
    // what grows before them, but where nothing does
    for (let i = 0; i < 7; i++) {
      const x = 24 + i * 76 + r() * 30,
        h = 80 + r() * 70,
        y = 432;
      if (t.region === 'ru' || t.winter || t.newyear) {
        for (let k = 0; k < 3; k++)
          fill(t.winter ? (night ? '#8fa3b8' : '#f4f8fa') : dim(foot), () => {
            g.moveTo(x - 30 + k * 7, y - k * h * 0.27);
            g.lineTo(x, y - h * 0.5 - k * h * 0.25);
            g.lineTo(x + 30 - k * 7, y - k * h * 0.27);
          });
        if (t.newyear)
          for (let k = 0; k < 6; k++)
            fill(['#ff5a4a', '#ffd23f', '#6fd3ff'][k % 3], () =>
              g.arc(x + (r() - 0.5) * 26, y - 8 - r() * h * 0.7, 4, 0, 7)
            );
      } else if (['md', 'la', 'in', 'me'].includes(t.region) && i % 2 === 0) {
        g.strokeStyle = dim(foot);
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 8, y - h * 0.6, x + 18, y - h);
        g.stroke();
        g.lineWidth = 5;
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI + (k / 6) * Math.PI;
          g.beginPath();
          g.moveTo(x + 18, y - h);
          g.quadraticCurveTo(
            x + 18 + Math.cos(a) * 26,
            y - h + Math.sin(a) * 22,
            x + 18 + Math.cos(a) * 44,
            y - h + 12
          );
          g.stroke();
        }
      } else if (t.region === 'af' && i % 3 === 0) {
        fill(dim(foot), () => g.rect(x - 3, y - h * 0.7, 6, h));
        fill(dim(foot), () => g.ellipse(x, y - h * 0.75, 62, 17, 0, 0, 7));
      }
    }
    // the line along the foot, the train on it
    fill(dim(foot), () => g.rect(0, 430, N, 82));
    fill(t.winter ? '#e9f0f4' : 'rgba(255,255,255,0.82)', () => g.rect(0, 446, N, 3));
    fill(night ? '#ffdf9a' : 'rgba(255,255,255,0.9)', () => {
      for (let i = 0; i < 11; i++) g.rect(150 + i * 27, 419, 17, 13);
    });
    if (t.winter)
      for (let i = 0; i < 90; i++) fill('rgba(255,255,255,0.85)', () => g.arc(r() * N, r() * N, 1.5 + r() * 2.5, 0, 7));
    return cv;
  }

  /* ---------- the player ---------- */
  let decks = [],
    on = 0, // the deck that plays
    cur = null,
    ctx = null,
    G = null, // what the sound goes through: { bus, fog, master, ear }
    failed = 0,
    begun = false,
    fedAt = -1e9,
    fogAt = -1e9,
    fogged = 0,
    past = [];
  // (none in Wallpaper Engine; in a page a test drives only when it asks)
  const can = !CFG.we && URLQ.get('radio') !== '0' && (!URLQ.has('noloop') || URLQ.has('radio')),
    // (a page opened from the disk may play a file, not listen to it)
    plain = location.protocol === 'file:';

  const level = () => (CFG.music ? Math.pow(clamp(CFG.musicVolume / 100, 0, 1), 1.6) : 0);
  function ramp(param, to, sec) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + sec);
  }
  function build() {
    if (!plain) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
      G = {
        bus: ctx.createGain(),
        fog: ctx.createBiquadFilter(),
        master: ctx.createGain(),
        ear: ctx.createAnalyser(),
      };
      G.fog.type = 'lowpass';
      G.fog.frequency.value = 19000;
      G.fog.Q.value = 0.4;
      G.master.gain.value = 0;
      G.ear.fftSize = 4096;
      G.ear.smoothingTimeConstant = 0.35;
      G.ear.minDecibels = -85;
      G.ear.maxDecibels = -22;
      G.bus.connect(G.fog).connect(G.master).connect(ctx.destination);
      G.bus.connect(G.ear);
    }
    decks = [0, 1].map(i => {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('timeupdate', () => {
        // (by its own clock, not by the frames: a hidden page draws none)
        if (i === on && a.duration > 30 && a.duration - a.currentTime < OUT) next();
      });
      a.addEventListener('ended', () => i === on && next());
      a.addEventListener('playing', () => {
        failed = 0;
        const { t, src } = { t: cur, src: a.src };
        // (kept for a day without a network, once it is listened to)
        setTimeout(() => t && t === cur && APP.track(src), 20e3);
        if (i === on && CFG.music) MEDIA.own({ title: cur.title, artist: BY, cover: sleeve(cur) });
      });
      a.addEventListener('error', () => {
        if (i !== on || !a.getAttribute('src')) return;
        if (++failed < TRIES) next();
        else hush();
      });
      const d = { a, gain: null };
      if (ctx) {
        d.gain = ctx.createGain();
        d.gain.gain.value = 0;
        ctx.createMediaElementSource(a).connect(d.gain).connect(G.bus);
      }
      return d;
    });
  }
  /* there is nothing to play */
  const AGAIN = 90; // s
  let tried = 0;
  function hush() {
    tried = T;
    cur = null;
    MEDIA.own(null);
    button();
  }
  function next() {
    const t = pick(now(), past, Math.random, APP.only);
    if (!t) return hush();
    const old = decks[on];
    on = 1 - on;
    const d = decks[on];
    cur = t;
    past = past.concat(t.id).slice(-PAST);
    STORE.set('radio', past);
    d.a.src = BASE + t.id + '.mp3';
    if (ctx) {
      d.gain.gain.cancelScheduledValues(ctx.currentTime);
      d.gain.gain.setValueAtTime(0, ctx.currentTime);
      ramp(d.gain.gain, 1, IN);
      ramp(old.gain.gain, 0, OUT);
      setTimeout(() => old !== decks[on] && old.a.pause(), OUT * 1000 + 200);
    } else {
      d.a.volume = level();
      old.a.pause();
    }
    play(d);
    button();
  }
  /* (the browser would not yet: at the next click, then) */
  function play(d) {
    d.a.play().catch(e => {
      if (!e || e.name !== 'NotAllowedError' || !begun) return;
      begun = false;
      listen();
    });
  }
  let deaf = null;
  const listen = () => void (deaf ??= onGesture(begin)),
    heard = () => void (deaf && deaf(), (deaf = null));
  /* it is to play, or not: by the setting; the first time by a click */
  function heed() {
    if (!can || !begun) return button();
    if (!decks.length) {
      if (!CFG.music) return button();
      build();
    }
    if (CFG.music) {
      if (ctx && ctx.state !== 'running') ctx.resume();
      if (!cur && failed < TRIES) next();
      else if (cur && decks[on].a.paused) play(decks[on]);
    } else {
      MEDIA.own(null);
      const d = decks;
      setTimeout(() => !CFG.music && d.forEach(q => q.a.pause()), ctx ? 450 : 0);
    }
    if (ctx) ramp(G.master.gain, level(), 0.4);
    else for (const d of decks) d.a.volume = level();
    button();
  }
  function begin(e) {
    if (begun || !can || !ready) return;
    // (the button's own click says what it wants)
    if (e && e.target.closest && e.target.closest('#notebtn')) return;
    begun = true;
    heard();
    heed();
  }

  function button() {
    const b = document.getElementById('notebtn');
    if (!b) return;
    b.classList.toggle('mute', !CFG.music);
    const t = !CFG.music
      ? 'Music is off'
      : cur
        ? `${cur.title} · ${BY}`
        : failed >= TRIES
          ? 'The music could not be loaded'
          : 'Music begins with a click';
    if (b.title !== t) b.title = t;
  }
  function click() {
    if (!begun) {
      begun = true;
      heard();
      if (!CFG.music) SETTINGS.set('music', true);
      return heed();
    }
    failed = 0;
    SETTINGS.set('music', !CFG.music);
  }
  function init() {
    if (!can) return;
    const kept = STORE.get('radio');
    if (Array.isArray(kept)) past = kept.filter(id => TITLES[id]).slice(-PAST);
    const b = document.getElementById('notebtn');
    b.hidden = false;
    b.onclick = click;
    listen();
    // (the network is back, there is something to play again)
    addEventListener('online', () => ((failed = 0), !cur && heed()));
    button();
  }

  /* what is heard, as Wallpaper Engine would tell it (js/audio.js): 64 numbers from the low notes to the high; the fog */
  const LOW = 40, // Hz
    HIGH = 14000;
  const bins = new Float32Array(64);
  let raw = null;
  function step() {
    // (it fell silent: nothing there is fits this hour, or no file came. Now and then it is tried again)
    if (begun && decks.length && CFG.music && !cur && Math.abs(T - tried) > AGAIN) {
      tried = T;
      failed = 0;
      next();
    }
    if (!ctx || !cur || !CFG.music) return;
    if (T < fedAt) fedAt = fogAt = -1e9;
    if (T - fedAt > 1 / 31) {
      fedAt = T;
      raw ||= new Uint8Array(G.ear.frequencyBinCount);
      G.ear.getByteFrequencyData(raw);
      const hz = ctx.sampleRate / G.ear.fftSize;
      for (let i = 0; i < 64; i++) {
        const a = Math.floor((LOW * Math.pow(HIGH / LOW, i / 64)) / hz),
          b = Math.max(a + 1, Math.floor((LOW * Math.pow(HIGH / LOW, (i + 1) / 64)) / hz));
        let m = 0;
        for (let k = a; k < b; k++) m = Math.max(m, raw[k]);
        bins[i] = (m / 255) ** 2;
      }
      AUDIO.feed(bins);
    }
    if (T - fogAt > 0.5) {
      fogAt = T;
      const f = smoothstep(0.15, 0.85, WEATHER.cur.fog);
      if (Math.abs(f - fogged) > 0.01) {
        fogged = f;
        G.fog.frequency.setTargetAtTime(19000 * Math.pow(1100 / 19000, f), ctx.currentTime, 1.5);
      }
    }
  }

  return {
    LIST,
    REGION,
    pick,
    fits,
    festive,
    now,
    sleeve,
    init,
    step,
    heed,
    /* another one, now */
    next: () => decks.length && next(),
    get cur() {
      return cur;
    },
    get decks() {
      return decks;
    },
    get fog() {
      return G && G.fog.frequency.value;
    },
  };
})();
