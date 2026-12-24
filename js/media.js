'use strict';
/* What is playing (stage 12, part 2): the track's title, its artist and its cover, as Wallpaper Engine's media integration
   tells them — for the departure board (js/board.js) and the hoardings beside the line (js/advert.js). A player may send all of
   it, some or none: whoever shows it needs something of its own then. All of it comes from outside: writing is cut short and
   only ever drawn on a canvas, a cover is taken from nothing but a `data:` picture.
   - `on`: a track is to be shown (it plays, or was paused a moment ago; property `nowplaying`);
   - `title`, `artist`; `cover`: a square canvas, or null; `color`: [r, g, b] 0 … 255, the cover's own, or null;
   - `sig` grows with every change, `calm` is s since the last one: the title comes first, the cover after it.
   `?media=demo`: three tracks of nobody's by turns, their covers drawn here (tests, previews). */
const MEDIA = (() => {
  const LONG = 120, // letters of a title that are kept
    BIG = 12e6, // a picture's text longer than this is no cover
    SIDE = 512, // px of the cover's canvas
    HOLD = 20, // s a paused track is still shown
    TURN = 45; // s a track of the demo lasts
  const demo = URLQ.get('media') === 'demo';
  const S = { title: '', artist: '', cover: null, color: null, playing: false, sig: 0, at: -1e9, stopped: -1e9 };
  let asked = 0, // the picture last asked for: one that comes late is not taken
    shown = -1;

  const clean = s =>
    typeof s === 'string'
      ? [
          ...s
            .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim(),
        ]
          .slice(0, LONG)
          .join('')
      : '';
  function changed() {
    S.sig++;
    S.at = T;
  }
  function properties(e) {
    const title = clean(e && e.title),
      artist = clean(e && (e.artist || e.albumArtist));
    if (title === S.title && artist === S.artist) return;
    S.title = title;
    S.artist = artist;
    changed();
  }
  /* the state is a number of Wallpaper Engine's own; one it does not name is taken for playing */
  function playback(e) {
    const I = window.wallpaperMediaIntegration || {},
      is = k => I[k] !== undefined && e && e.state === I[k],
      playing = !(is('PLAYBACK_PAUSED') || is('PLAYBACK_STOPPED'));
    if (playing === S.playing) return;
    S.playing = playing;
    if (!playing) S.stopped = T;
    changed();
  }
  /* the colour a cover is known by: its mean, where what is colourful counts the most */
  function hue(cv) {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(cv, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data,
      s = [0, 0, 0];
    let w = 0;
    for (let i = 0; i < d.length; i += 4) {
      const top = Math.max(d[i], d[i + 1], d[i + 2]),
        low = Math.min(d[i], d[i + 1], d[i + 2]),
        k = 0.02 + ((top - low) / 255) ** 2;
      for (let j = 0; j < 3; j++) s[j] += d[i + j] * k;
      w += k;
    }
    return s.map(v => Math.round(v / w));
  }
  function setCover(cv) {
    S.cover = cv;
    S.color = cv ? hue(cv) : null;
    changed();
  }
  /* (without a cover Wallpaper Engine sends a data URL with nothing after its comma) */
  function thumbnail(e) {
    const url = e && e.thumbnail,
      n = ++asked;
    if (typeof url !== 'string' || !/^data:image\/[^,]*,./.test(url) || url.length > BIG) {
      if (S.cover) setCover(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (n !== asked || !img.width || !img.height) return;
      const cv = document.createElement('canvas'),
        q = Math.min(img.width, img.height);
      cv.width = cv.height = SIDE;
      cv.getContext('2d').drawImage(img, (img.width - q) / 2, (img.height - q) / 2, q, q, 0, 0, SIDE, SIDE);
      setCover(cv);
    };
    img.onerror = () => {
      if (n === asked && S.cover) setCover(null);
    };
    img.src = url;
  }

  /* ---------- the demo's ---------- */
  const TRACKS = [
    { title: 'Night Over the Steppe', artist: 'Paper Lanterns', ink: ['#1b2a52', '#f0b04a', '#d8574a'], kind: 0 },
    { title: 'Тихая станция', artist: 'Снег и провода', ink: ['#0f5a5c', '#f4ead0', '#e88a3c'], kind: 1 },
    { title: 'A Very Long Way Home Through the Rain and the Morning After', artist: 'Kite Season', kind: 2 },
  ];
  function sleeve(o) {
    const cv = document.createElement('canvas'),
      g = cv.getContext('2d'),
      [a, b, c] = o.ink;
    cv.width = cv.height = SIDE;
    g.fillStyle = a;
    g.fillRect(0, 0, SIDE, SIDE);
    g.fillStyle = b;
    if (o.kind === 0) {
      g.beginPath();
      g.arc(256, 230, 120, 0, 7);
      g.fill();
      g.fillStyle = c;
      for (let i = 0; i < 6; i++) g.fillRect(0, 300 + i * 38, SIDE, 10 + i * 4);
    } else {
      for (let i = 0; i < 9; i++) g.fillRect(40 + i * 50, 420 - 38 * (1 + ((i * 5) % 8)), 32, 38 * (1 + ((i * 5) % 8)));
      g.fillStyle = c;
      g.beginPath();
      g.arc(380, 120, 60, 0, 7);
      g.fill();
    }
    return cv;
  }
  function play() {
    const k = Math.floor(T / TURN) % TRACKS.length;
    if (k === shown) return;
    shown = k;
    S.playing = true;
    properties(TRACKS[k]);
    // (the last one has no cover)
    setCover(TRACKS[k].ink ? sleeve(TRACKS[k]) : null);
  }

  /* a track of the wallpaper's own (js/music.js: { title, artist, cover: a canvas }), or none */
  function own(o) {
    if (!o) return properties({});
    properties(o);
    setCover(o.cover || null);
    playback({});
  }

  function init() {
    const on = (name, f) => typeof window[name] === 'function' && window[name](f);
    on('wallpaperRegisterMediaPropertiesListener', properties);
    on('wallpaperRegisterMediaThumbnailListener', thumbnail);
    on('wallpaperRegisterMediaPlaybackListener', playback);
  }
  return {
    init,
    properties,
    thumbnail,
    playback,
    own,
    step() {
      if (demo) play();
    },
    get on() {
      return CFG.nowPlaying && !!S.title && (S.playing || T - S.stopped < HOLD);
    },
    get title() {
      return S.title;
    },
    get artist() {
      return S.artist;
    },
    get cover() {
      return S.cover;
    },
    get color() {
      return S.color;
    },
    get sig() {
      return S.sig;
    },
    get calm() {
      return T - S.at;
    },
  };
})();
