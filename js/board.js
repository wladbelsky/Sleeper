'use strict';
/* The departure board of a station (stage 4): split flaps, large enough to be read from the camera. It stands on two
   posts at the far platform's edge, behind the line's two tracks, ahead of where a train's nose stops. One board for
   the whole wallpaper: it is where the station nearest to the train is — as large as that station is (`SIZES`; the
   user, 2026-12-22: the hub's at a small one looked comical), so with fewer rows, and shorter ones, at a small one.

   What it says is true as far as the world goes: the station's name — by turns in Latin letters and in the
   country's own —, the hour there; then the departures: one's own train, if it carries passengers, in yellow, to
   where it goes, and trains to
   the cities the line's graph really joins to this one (their hours from a stream of the city's own, so that a
   train is there till it has left).

   While music plays the last row is the track's (js/media.js; stage 12): its title and its artist by turns, a long one
   in pieces.

   The flaps are drawn on a canvas: a cell that is to change turns through a few letters, one flap falling after
   another; writing whose letters join (Arabic, the scripts of India, Thai…) is on one long flap for the whole name.
   The model of the posts and the case is a thing in the register (`station-flap`); the face is a plane before it. */
const BOARD = (() => {
  const COLS = 26,
    ROWS = 6, // the head's one (tall), then the departures
    CW = 32,
    CH = 46, // a cell on the canvas, px
    CM = 24 / COLS, // a cell's width in metres on the largest
    FLIP = 0.07, // s a flap takes
    TURNS = 6, // flaps at most before a cell shows what it is to
    SWAP = 9, // s between the two scripts
    JOINED = /[֐-ࣿऀ-႟ក-៿יִ-ﻼ]/,
    ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    INK = '#f3f1e6',
    OWN = '#ffd23f',
    TUNE = '#8fd6ff', // the track that plays
    PAGE = 6; // s each piece of it is shown
  /* by the station (js/city.js: a town's size): its columns and rows, its scale, its foot over the ground; `name`: the columns
     of the station's name, `to`: of a train's destination; `tracks`: how many the station has — the line's two and its own
     (the user, 2026-12-23: a small one with two sent a train from its sixth) */
  const SIZES = {
    metropolis: { cols: 26, rows: 6, k: 1, y: 6.8, name: 20, to: 17, tracks: 12 },
    big: { cols: 26, rows: 6, k: 0.85, y: 6.8, name: 20, to: 17, tracks: 8 },
    city: { cols: 26, rows: 5, k: 0.7, y: 6.8, name: 20, to: 17, tracks: 4 },
    town: { cols: 20, rows: 3, k: 0.58, y: 4.5, name: 14, to: 11, tracks: 2 },
  };
  for (const k in SIZES) {
    const o = SIZES[k];
    o.w = o.cols * CM * o.k;
    o.h = (o.rows * CM * o.k * CH) / CW;
  }
  let size = SIZES.metropolis,
    mesh,
    face,
    scene,
    tex,
    cv,
    g,
    cells = [],
    plates = [],
    at = null,
    t = 0,
    asked = '',
    native = false,
    swapAt = 0,
    tune = false, // the last row is the track's
    tuneAt = 0,
    tuneSig = -1,
    drawAt = 0,
    rnd = null;

  INFRA.def('station-flap', {
    group: 'station',
    title: 'Departure board, split flaps',
    place: 'side',
    z: 8,
    len: 26,
    budget: 400,
    clean: 1,
    variants: Object.keys(SIZES),
    build(K, { variant }) {
      const o = SIZES[variant] || SIZES.metropolis,
        q = o.k,
        w = o.w / 2,
        y0 = o.y,
        top = y0 + o.h,
        // (two pairs of posts; under a small one, two)
        pairs = o.cols > 20 ? [0, 1.4 * q] : [0],
        m = w - 1.2 * q - pairs[pairs.length - 1] / 2,
        half = pairs[pairs.length - 1] / 2 + 0.4 * q;
      // the posts, the case, a rim, a lamp's trough along the top
      K.ink(0x33383c, KIND.metal);
      for (const s of [-1, 1]) {
        for (const d of pairs)
          K.slab(s * (w - 1.2 * q - d) - 0.14, s * (w - 1.2 * q - d) + 0.14, 0, top, -0.75, -0.45, { skip: '-y' });
        if (pairs.length > 1)
          for (let y = 1.6; y < y0 - 0.6; y += 1.5)
            K.slab(s * m - pairs[1] / 2, s * m + pairs[1] / 2, y, y + 0.12, -0.68, -0.52);
        K.ink(0x8a8a84).slab(s * m - half, s * m + half, 0, 0.35, -1.0, -0.2, { skip: '-y' });
        K.ink(0x33383c, KIND.metal);
      }
      const e = 0.35 * q;
      K.ink(0x1d2124).slab(-w - e, w + e, y0 - e, top + e, -0.45, -0.02);
      K.ink(0x4a5054);
      K.slab(-w - e, w + e, top + e, top + e + 0.15 * q, -0.6, 0.45 * q);
      K.slab(-w - e, w + e, y0 - e - 0.1, y0 - e, -0.5, 0.1);
      return { len: o.w + 2 };
    },
  });

  /* ---------- the flaps ---------- */
  const cell = (r, c) => cells[r * COLS + c];
  /* what a row is to show: text from column c, in colour col; `w`: the field's width (joined writing: one flap) */
  function write(r, c, w, text, col = INK, right = false) {
    const joined = JOINED.test(text),
      key = r * COLS + c,
      chars = joined ? [] : [...text].slice(0, w);
    let p = plates.find(q => q.key === key);
    if (!p) plates.push((p = { key, r, c, w, to: '', now: '', col, n: 0, u: 0 }));
    const to = joined ? text : '';
    if (p.to !== to) Object.assign(p, { to, n: 2, u: 0 });
    p.col = col;
    const off = right ? w - chars.length : 0;
    for (let i = 0; i < w; i++) {
      const q = cell(r, c + i),
        ch = (joined ? ' ' : chars[i - off]) || ' ';
      if (q.to === ch && q.col === col) continue;
      q.to = ch;
      q.col = col;
      // (each a few flaps on: the row ripples)
      q.n = 2 + Math.floor(rnd() * (TURNS - 1));
      q.wait = i * 0.025 + r * 0.06;
      q.u = 0;
    }
  }
  function drawCell(q, r, c) {
    const x = c * CW,
      y = r * CH;
    g.fillStyle = '#101315';
    g.fillRect(x, y, CW, CH);
    g.fillStyle = '#23282b';
    g.fillRect(x + 1.5, y + 3, CW - 3, CH - 6);
    const glyph = (ch, sy = 1) => {
      if (ch === ' ') return;
      g.save();
      g.translate(x + CW / 2, y + CH / 2);
      g.scale(1, sy);
      g.fillStyle = q.col;
      g.fillText(ch, 0, 2, CW - 3);
      g.restore();
    };
    // (a falling flap: the letter squeezed toward the hinge)
    if (q.n > 0 && q.wait <= 0) glyph(q.now, Math.max(0.15, Math.abs(Math.cos((q.u / FLIP) * Math.PI))));
    else glyph(q.now);
    g.fillStyle = '#0b0d0e';
    g.fillRect(x + 1.5, y + CH / 2 - 0.75, CW - 3, 1.5);
  }
  function drawPlate(p) {
    if (!p.now && !p.to) return;
    const x = p.c * CW,
      y = p.r * CH;
    g.fillStyle = '#23282b';
    g.fillRect(x + 1.5, y + 3, p.w * CW - 3, CH - 6);
    g.save();
    g.beginPath();
    g.rect(x, y, p.w * CW, CH);
    g.clip();
    g.translate(x + 8, y + CH / 2);
    if (p.n > 0) g.scale(1, Math.max(0.12, Math.abs(Math.cos((p.u / 0.16) * Math.PI))));
    g.textAlign = 'left';
    g.fillStyle = p.col;
    g.fillText(p.now, 0, 2, p.w * CW - 16);
    g.restore();
    g.fillStyle = '#0b0d0e';
    g.fillRect(x + 1.5, y + CH / 2 - 0.75, p.w * CW - 3, 1.5);
  }
  /* dt on: every cell that turns; drawn at 20 frames a second while any does */
  function turn(dt) {
    let any = false;
    for (const q of cells) {
      if (!(q.n > 0)) continue;
      any = true;
      if (q.wait > 0) {
        q.wait -= dt;
        continue;
      }
      q.u += dt;
      while (q.u >= FLIP && q.n > 0) {
        q.u -= FLIP;
        q.n--;
        q.now = q.n > 0 ? ALPHA[Math.floor(rnd() * ALPHA.length)] : q.to;
      }
      q.dirty = true;
    }
    for (const p of plates) {
      if (!(p.n > 0)) continue;
      any = true;
      p.u += dt;
      if (p.u >= 0.16) {
        p.u = 0;
        p.n--;
        p.now = p.to;
      }
      for (let i = 0; i < p.w; i++) cell(p.r, p.c + i).dirty = true;
    }
    drawAt -= dt;
    if (!any && !cells.some(q => q.dirty)) return;
    if (any && drawAt > 0) return;
    drawAt = 0.05;
    paint();
  }
  function paint(all) {
    g.font = `600 ${Math.round(CH * 0.72)}px "Segoe UI", "Noto Sans", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    cells.forEach((q, i) => {
      if (!q.dirty && !all) return;
      q.dirty = false;
      drawCell(q, Math.floor(i / COLS), i % COLS);
    });
    for (const p of plates) drawPlate(p);
    tex.needsUpdate = true;
  }

  /* ---------- what it says ---------- */
  /* the trains leaving a city from `now` on: [{ ms, to: a city, track, own }] — its neighbours in the graph and
     theirs, the bigger the likelier; a train every 6–40 minutes, the same whenever one looks; from one of `tracks` */
  function departures(id, now, n, tracks = 8) {
    const C = WORLD.cities,
      seen = new Set([id]),
      cand = [];
    let ring = [id];
    for (let d = 0; d < 3 && cand.length < 14; d++) {
      const next = [];
      for (const a of ring)
        for (const e of WORLD.adj[a]) {
          const b = e.a === a ? e.b : e.a;
          if (seen.has(b)) continue;
          seen.add(b);
          next.push(b);
          cand.push([b, Math.sqrt(C[b].pop) / (d + 1)]);
        }
      ring = next;
    }
    const out = [];
    if (!cand.length) return out;
    const sum = cand.reduce((a, c) => a + c[1], 0),
      SLOT = 23 * 60e3,
      k0 = Math.floor(now / SLOT);
    for (let k = k0; out.length < n && k < k0 + 40; k++) {
      const r = seeded((id * 7919 + k * 104729) >>> 0),
        ms = k * SLOT + Math.floor(r() * 18) * 60e3;
      let x = r() * sum,
        to = cand[0][0];
      for (const [b, w] of cand)
        if ((x -= w) <= 0) {
          to = b;
          break;
        }
      if (ms >= now && !out.some(o => o.to === to)) out.push({ ms, to, track: 1 + Math.floor(r() * tracks) });
    }
    return out;
  }
  function lines(p) {
    const C = WORLD.cities,
      now = Date.now(),
      js = JOURNEY.st,
      r = JOURNEY.route,
      list = departures(p.city, now, size.rows - 1, size.tracks);
    // one's own train: from here to where it goes, when its stop is over (a goods train is not for those who wait on
    // the platforms: the user, 2026-12-23)
    if (TRAIN.kind() !== 'pass') return { city: C[p.city], list };
    if (r && p.stops && js.to !== p.city) {
      const ev = r.events.find(e => e.kind === 'city' && e.city === p.city),
        ms = js.phase === 'dwell' ? now + Math.max(0, js.wait) * 1000 : now + (ev ? JOURNEY.eta(ev.km) : 0) * 3600e3;
      list.unshift({ ms, to: js.to, track: 1, own: true });
    } else if (r && r.legs.length && js.to === p.city)
      // (the end of its journey: where it has come from)
      list.unshift({
        ms: now + (js.phase === 'run' ? JOURNEY.eta(r.length) : 0) * 3600e3,
        to: r.from,
        own: true,
        end: true,
      });
    return { city: C[p.city], list: list.slice(0, size.rows - 1) };
  }
  const name = (c, w) => {
    const s = native && c.nat ? c.nat : c.name;
    if (JOINED.test(s) || s.length <= w) return s.toUpperCase();
    // (too long for the row: whole words, as many as fit)
    const cut = s.lastIndexOf(' ', w);
    return s.slice(0, cut > 5 ? cut : w).toUpperCase();
  };
  /* the track in pieces no longer than w: its title, then its artist; words whole where they fit */
  function pages(w) {
    const out = [];
    for (const text of [MEDIA.title, MEDIA.artist]) {
      if (!text) continue;
      if (JOINED.test(text)) {
        out.push(text);
        continue;
      }
      let line = '';
      for (const word of text.toUpperCase().split(/\s+/)) {
        let rest = [...word];
        const long = [...line].length;
        if (line && long + 1 + rest.length <= w) {
          line += ' ' + word;
          continue;
        }
        if (line) out.push(line);
        while (rest.length > w) {
          out.push(rest.slice(0, w).join(''));
          rest = rest.slice(w);
        }
        line = rest.join('');
      }
      if (line) out.push(line);
    }
    return out;
  }
  /* the row the track has, or gives back to the trains; → is it the track's */
  function playing() {
    const r = size.rows - 1,
      on = MEDIA.on;
    if (on !== tune) {
      tune = on;
      if (on)
        for (const [c, w] of [
          [0, 5],
          [6, size.to],
          [size.cols - 3, 3],
        ])
          write(r, c, w, '');
      else
        for (const [c, w] of [
          [0, 2],
          [3, size.cols - 3],
        ])
          write(r, c, w, '');
    }
    if (!on) return false;
    if (tuneSig !== MEDIA.sig) {
      tuneSig = MEDIA.sig;
      tuneAt = t;
    }
    const l = pages(size.cols - 3);
    write(r, 0, 2, '♪', TUNE);
    write(r, 3, size.cols - 3, l[Math.floor((t - tuneAt) / PAGE) % l.length], TUNE);
    return true;
  }
  function say(p) {
    const { city, list } = lines(p),
      tz = city.tz;
    write(0, 0, size.name, name(city, size.name));
    write(0, size.cols - 5, 5, STRIP.hour(Date.now(), tz), INK, true);
    const n = size.rows - (playing() ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const o = list[i],
        col = o && o.own ? OWN : INK;
      write(i + 1, 0, 5, o ? STRIP.hour(o.ms, tz) : '', col);
      write(i + 1, 6, size.to, o ? name(WORLD.cities[o.to], size.to) : '', col);
      write(i + 1, size.cols - 3, 3, o ? (o.end ? 'ARR' : String(o.track)) : '', col, true);
    }
  }

  /* ---------- where it stands ---------- */
  /* the place whose station it is to be at: the nearest to the train that is built */
  function where() {
    let best = null,
      d = Infinity;
    for (const p of LINE.places) {
      if (!p.units || p.lay.board == null) continue;
      const q = Math.abs(p.x + p.lay.board - TRAIN.st.x);
      if (q < d) ((d = q), (best = p));
    }
    return best;
  }
  /* the board of a size: its posts and case, its face — the corner of the canvas it needs —, all flaps blank */
  function become(o) {
    size = o;
    if (mesh) mesh.visible = false;
    if (!o.mesh) {
      o.mesh = INFRA.make('station-flap', { variant: Object.keys(SIZES).find(k => SIZES[k] === o) }).mesh;
      o.mesh.position.z = Z;
      o.face = new THREE.PlaneGeometry(o.w, o.h);
      const uv = o.face.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * o.cols) / COLS, 1 - ((1 - uv.getY(i)) * o.rows) / ROWS);
      scene.add(o.mesh);
    }
    mesh = o.mesh;
    face.geometry = o.face;
    face.position.y = o.y + o.h / 2;
    plates = [];
    tune = false;
    for (const q of cells) Object.assign(q, { now: ' ', to: ' ', n: 0 });
    paint(true);
  }
  function update(dt) {
    t += dt;
    const p = where();
    const as = p && (SIZES[p.size] || SIZES.town);
    if (p && at !== p && as !== size) become(as);
    mesh.visible = face.visible = !!p;
    if (!p) {
      at = null;
      return;
    }
    const x = p.x + p.lay.board - ORIGIN.x;
    if (mesh.position.x !== x) {
      mesh.position.x = face.position.x = x;
      SKY.fresh();
    }
    if (at !== p) {
      at = p;
      native = false;
      swapAt = t + SWAP;
      asked = '';
    }
    if (t >= swapAt) {
      swapAt = t + SWAP;
      native = !native;
    }
    // (what it says is looked at again once a second)
    const sig = Math.floor(t) + '|' + native;
    if (sig !== asked) {
      asked = sig;
      say(p);
    }
    turn(dt);
  }

  const Z = -(STATION.PE + 0.75);
  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 31 + 77);
    cv = document.createElement('canvas');
    cv.width = COLS * CW;
    cv.height = ROWS * CH;
    g = cv.getContext('2d');
    cells = Array.from({ length: COLS * ROWS }, () => ({
      now: ' ',
      to: ' ',
      col: INK,
      n: 0,
      u: 0,
      wait: 0,
      dirty: true,
    }));
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    paint(true);
    const mat = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.8, metalness: 0 });
    // (its own lamps: the letters are read by night, and in the shadow of a roof)
    mat.emissive = new THREE.Color(1, 1, 1);
    mat.emissiveMap = tex;
    mat.emissiveIntensity = 0.7;
    face = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    face.position.z = Z + 0.02;
    scene.add(face);
    become(SIZES.metropolis);
    mesh.visible = face.visible = false;
  }

  return {
    init,
    update,
    departures,
    SIZES,
    /* its rows as they read when every flap has fallen (tests) */
    text: () =>
      Array.from({ length: size.rows }, (_, r) => {
        const joined = plates.filter(p => p.r === r && p.to).map(p => p.to);
        return (
          Array.from({ length: size.cols }, (_, c) => cell(r, c).to)
            .join('')
            .trimEnd() + (joined.length ? ' ' + joined.join(' ') : '')
        );
      }),
    turning: () => cells.some(q => q.n > 0) || plates.some(p => p.n > 0),
    Z,
    get at() {
      return at;
    },
    get size() {
      return size;
    },
    get mesh() {
      return mesh;
    },
  };
})();
