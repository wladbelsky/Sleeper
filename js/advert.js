'use strict';
/* The hoardings beside the line (stage 12, part 2; the user's favourite): a large board on two posts beyond the far track,
   its foot over a train's roofs, so that nothing hides it. While music plays it shows the album's cover with the track's
   title (js/media.js); with none, or none told of, posters of the railway's own: a city the train is going to.

   There are two, for as long as the wallpaper runs: one that has left the frame is set down again ahead of it, out of
   sight, where there is room (`room`): not in a town, a village at the line, by a road, a river, a loop. The face is a
   canvas; its picture is changed as such boards do it — in upright slats that turn one after another.

   A third stands at the station, beside the departure board and of its height (`stand`; the user, 2026-12-24): a train is there for
   a long time, on the line a hoarding goes by in seconds. */
const ADVERT = (() => {
  const W = 14.4, // m: the face
    H = 7.2,
    FOOT = 5.5, // m: its lower edge over the ground
    Z = -18.4, // between the meadows' fences and the first fields
    PX = 512, // the canvas is 2 PX by PX
    GAP = [650, 1050], // m between two
    OUT = 40, // m beyond the frame's edge one is set down, and let go
    SLATS = 32,
    TURN = 1.1, // s a slat takes to the next, all of them
    ONE = 0.45, // … and one
    WAIT = 1.2; // s after the last word about a track: its cover comes a little later than its title
  /* at a station, by its size (js/board.js `SIZES`): its foot over the ground, its height; it is twice as wide */
  const STAND = {
    metropolis: { y: 6.8, h: 7.6 },
    big: { y: 6.8, h: 6.8 },
    city: { y: 6.8, h: 5.6 },
    town: { y: 4.5, h: 5 },
  };
  let scene,
    stand = null,
    boards = [],
    last = -1e9, // where the last one was set down
    gap = GAP[0],
    rnd = null;

  INFRA.def('side-hoarding', {
    group: 'lineside',
    title: 'Hoarding',
    place: 'side',
    len: W + 1,
    budget: 500,
    clean: 1,
    variants: ['', ...Object.keys(STAND)],
    build(K, { variant }) {
      const o = STAND[variant],
        w = o ? o.h : W / 2,
        foot = o ? o.y : FOOT,
        top = foot + (o ? o.h : H),
        STEEL = 0x4a5054;
      for (const s of [-1, 1]) {
        const x = s * (w - (o ? 1.4 : 2.6));
        K.ink(0x8a8a84).slab(x - 0.6, x + 0.6, o ? 0 : -1.6, o ? 0.35 : 0.25, -1.0, o ? -0.2 : 0.2, { skip: '-y' });
        K.ink(STEEL, KIND.metal).slab(x - 0.17, x + 0.17, 0.25, top - 0.4, -0.75, -0.4, { skip: '-y' });
        for (let y = foot + 0.9; y < top; y += 2.2) K.slab(x - 0.1, x + 0.1, y, y + 0.16, -0.42, -0.2);
      }
      // the case, its rim, the walk under it with its rail
      K.ink(0x2a2e31).slab(-w - 0.18, w + 0.18, foot - 0.18, top + 0.18, -0.24, -0.02);
      K.ink(0xc9ccca);
      K.slab(-w - 0.18, w + 0.18, top, top + 0.18, -0.02, 0.08);
      K.slab(-w - 0.18, w + 0.18, foot - 0.18, foot, -0.02, 0.08);
      for (const s of [-1, 1]) K.slab(s * (w + 0.09) - 0.09, s * (w + 0.09) + 0.09, foot, top, -0.02, 0.08);
      // (at a station it is lit from within, and nobody climbs it over a platform)
      if (o) return { len: 2 * w + 1 };
      K.ink(STEEL, KIND.metal).slab(-w, w, FOOT - 0.62, FOOT - 0.54, -0.2, 0.85);
      // the lamps on their arms, over the walk, looking up at the face
      for (const x of [-5, 0, 5]) {
        K.ink(STEEL, KIND.metal).slab(x - 0.04, x + 0.04, FOOT - 0.54, FOOT - 0.32, 0.72, 0.8);
        K.ink(0x2a2e31).slab(x - 0.45, x + 0.45, FOOT - 0.34, FOOT - 0.24, 0.6, 0.86);
        K.lampInk(0xfff0d0, LAMP.night, 0.7).slab(x - 0.4, x + 0.4, FOOT - 0.24, FOOT - 0.2, 0.64, 0.82, {
          skip: '-y',
        });
      }
      return { len: W + 1, under: 1.6 }; // (its feet go down: the land is not level)
    },
  });

  /* ---------- the pictures ---------- */
  const FONT = '"Segoe UI", "Noto Sans", system-ui, sans-serif',
    css = c => `rgb(${c.map(v => Math.round(v)).join()})`,
    mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function sheet() {
    const cv = document.createElement('canvas');
    cv.width = 2 * PX;
    cv.height = PX;
    return cv;
  }
  /* writing in lines no wider than w, as large as fits in `rows` lines (size: px, the largest and the least) → its height */
  function lines(g, text, x, y, w, rows, size, weight) {
    let out = [];
    // (words, or — where a script has no spaces — letters)
    const parts = /\s/.test(text) ? text.split(/\s+/).map((s, i) => (i ? ' ' : '') + s) : [...text];
    for (let px = size[0]; ; px -= 4) {
      g.font = `${weight} ${px}px ${FONT}`;
      out = [''];
      for (const p of parts) {
        const was = out[out.length - 1];
        if (was && g.measureText(was + p).width > w) out.push(p.trimStart());
        else out[out.length - 1] = was + p;
      }
      if (px <= size[1] || (out.length <= rows && out.every(l => g.measureText(l).width <= w))) {
        if (out.length > rows) out = [...out.slice(0, rows - 1), out[rows - 1] + '…'];
        out.forEach((l, i) => g.fillText(l, x, y + px * (0.95 + i * 1.16), w));
        return px * 1.16 * out.length;
      }
    }
  }
  /* a record, for a track that came without its cover: its label of a colour by the title */
  function record(g, hue) {
    g.fillStyle = '#15171a';
    g.fillRect(0, 0, PX, PX);
    const m = PX / 2;
    for (let r = 220; r > 80; r -= 7) {
      g.beginPath();
      g.arc(m, m, r, 0, 7);
      g.fillStyle = (r / 7) % 2 < 1 ? '#24282c' : '#1c1f23';
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.07)';
    for (const a of [-0.9, 2.24]) {
      g.beginPath();
      g.moveTo(m, m);
      g.arc(m, m, 220, a, a + 0.42);
      g.fill();
    }
    g.fillStyle = css(hue);
    g.beginPath();
    g.arc(m, m, 80, 0, 7);
    g.fill();
    g.fillStyle = '#15171a';
    g.beginPath();
    g.arc(m, m, 9, 0, 7);
    g.fill();
  }
  const hash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7);
  const HUES = [
    [214, 92, 62],
    [226, 168, 62],
    [72, 148, 124],
    [84, 128, 192],
    [158, 98, 168],
  ];
  function track(cv) {
    const g = cv.getContext('2d'),
      hue = MEDIA.color || HUES[hash(MEDIA.title) % HUES.length],
      // (the ground: the cover's colour, dark enough for white letters)
      lum = 0.3 * hue[0] + 0.59 * hue[1] + 0.11 * hue[2],
      dark = mix([14, 16, 20], hue, Math.min(0.72, 62 / Math.max(20, lum)));
    const fill = g.createLinearGradient(PX, 0, 2 * PX, PX);
    fill.addColorStop(0, css(dark));
    fill.addColorStop(1, css(mix(dark, [10, 11, 14], 0.55)));
    g.fillStyle = fill;
    g.fillRect(0, 0, 2 * PX, PX);
    if (MEDIA.cover) g.drawImage(MEDIA.cover, 0, 0, PX, PX);
    else record(g, hue);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffffff';
    const h = lines(g, MEDIA.title, PX + 36, 60, PX - 66, 4, [84, 44], 700);
    g.fillStyle = css(mix(hue, [255, 255, 255], 0.45));
    g.fillRect(PX + 38, 60 + h + 24, 72, 7);
    g.fillStyle = 'rgba(255,255,255,0.86)';
    if (MEDIA.artist) lines(g, MEDIA.artist, PX + 36, 60 + h + 44, PX - 66, 2, [52, 32], 500);
  }
  /* a poster of a city: hills in three flat tints, a low sun, a train along the foot, the name as it is written there */
  const POSTERS = [
    ['#f3c78b', '#e8743b', '#c8553d', '#7a3b4a', '#2e2a44', '#fff3dc'],
    ['#bfe0dc', '#f7e3a1', '#5fa39a', '#2f6f73', '#173f4a', '#f7fbf4'],
    ['#24304f', '#f2ecd2', '#3c5078', '#2a3a5e', '#141c33', '#f2ecd2'],
    ['#f6e2d0', '#d9534a', '#8fb08c', '#517a63', '#2b4a40', '#fffaf0'],
  ];
  function poster(cv, id) {
    const g = cv.getContext('2d'),
      c = WORLD.cities[id],
      r = seeded((id * 7919 + 13) >>> 0),
      [sky, sun, a, b, d, ink] = POSTERS[Math.floor(r() * POSTERS.length)],
      w = 2 * PX;
    g.fillStyle = sky;
    g.fillRect(0, 0, w, PX);
    g.fillStyle = sun;
    g.beginPath();
    g.arc(w * (0.62 + r() * 0.24), 170 + r() * 50, 92, 0, 7);
    g.fill();
    [a, b, d].forEach((col, i) => {
      const p = r() * 6,
        y = 265 + i * 62,
        amp = 62 - i * 20;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, PX);
      for (let x = 0; x <= w; x += 8)
        g.lineTo(x, y - amp * Math.sin(x / (170 - i * 30) + p) - amp * 0.4 * Math.sin(x / 61 + p * 2));
      g.lineTo(w, PX);
      g.fill();
    });
    // the train: a line of coaches with lit windows behind a round nose
    const y = 432;
    g.fillStyle = ink;
    for (let i = 0; i < 6; i++) g.fillRect(w - 260 - i * 150, y, 142, 38);
    g.beginPath();
    g.moveTo(w - 110, y);
    g.lineTo(w - 64, y);
    g.quadraticCurveTo(w - 22, y + 8, w - 16, y + 38);
    g.lineTo(w - 110, y + 38);
    g.fill();
    g.fillStyle = d;
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) g.fillRect(w - 250 - i * 150 + k * 21, y + 9, 13, 13);
    g.fillRect(w - 66, y + 8, 26, 13);
    g.fillStyle = ink;
    g.fillRect(0, y + 46, w, 4);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    // (the name stands on the sky: dark letters on a pale one)
    g.fillStyle = sky === '#24304f' ? ink : d;
    const h = lines(g, NAMES.upper(c.name, c.cc), 48, 34, w * 0.56, 1, [124, 52], 800);
    if (c.nat && c.nat !== c.name) lines(g, c.nat, 52, 34 + h, w * 0.5, 1, [64, 36], 600);
  }
  /* what a board is to show now: its key, and how it is drawn */
  function wanted(b) {
    if (MEDIA.on) return { key: 'track ' + MEDIA.title + '|' + MEDIA.artist + '|' + MEDIA.sig, draw: track };
    return { key: 'city ' + b.city, draw: cv => poster(cv, b.city) };
  }
  /* a city the train is going to: the next of the route, the one after, or its end */
  function someCity() {
    const r = JOURNEY.route,
      next = r ? r.events.filter(e => e.kind === 'city' && e.km > JOURNEY.st.km + 1).map(e => e.city) : [];
    if (!next.length) return JOURNEY.st.to ?? JOURNEY.st.from;
    const u = rnd();
    return u < 0.4 ? next[next.length - 1] : next[Math.min(next.length - 1, Math.floor((u - 0.4) * 6))];
  }

  /* ---------- the slats ---------- */
  function compose(b) {
    const g = b.g,
      w = (2 * PX) / SLATS;
    if (b.u >= 1) {
      g.drawImage(b.next, 0, 0);
      b.tex.needsUpdate = true;
      return;
    }
    g.fillStyle = '#0c0e10';
    g.fillRect(0, 0, 2 * PX, PX);
    for (let i = 0; i < SLATS; i++) {
      const u = clamp((b.u * TURN - (i / SLATS) * (TURN - ONE)) / ONE, 0, 1),
        k = Math.abs(Math.cos(u * Math.PI)),
        from = u < 0.5 ? b.now : b.next,
        ww = w * k;
      if (ww > 0.5) g.drawImage(from, i * w, 0, w, PX, i * w + (w - ww) / 2, 0, ww, PX);
    }
    b.tex.needsUpdate = true;
  }
  /* the board's picture is what it should be; `at once`: nobody sees it change */
  function show(b, atOnce) {
    const q = wanted(b);
    if (q.key !== b.key && b.u >= 1 && (atOnce || MEDIA.calm > WAIT)) {
      [b.now, b.next] = [b.next, b.now];
      q.draw(b.next);
      b.key = q.key;
      b.u = atOnce ? 1 : 0;
      compose(b);
    }
  }

  /* ---------- where they stand ---------- */
  function room(x) {
    const s = COUNTRY.stretches.get(Math.floor(x / COUNTRY.LEN));
    if (!s || s.river || s.sea || (s.kind === 'village' && !s.back)) return false;
    if (s.cross && Math.abs(x - s.x0 - s.cross) < 30) return false;
    if (LINE.places.some(p => Math.abs(x - p.x) < p.half + 25)) return false;
    if (LOOP.near(x, 25) || STRAIT.over(x - 60, x + 60)) return false;
    if (!BORDER.clear(x, Z, 9)) return false;
    return [-6, 0, 6].every(d => Math.abs(LAND.height(x + d, Z)) < 1.3);
  }
  function put(b, x) {
    b.x = x;
    b.on = true;
    b.city = someCity();
    b.y = LAND.height(x, Z);
    show(b, true);
    SKY.fresh();
  }
  /* the one at the station: to the right of the departure board, to its left where the platform ends there */
  function atStation(dt) {
    const p = BOARD.at,
      k = p && (STAND[p.size] ? p.size : 'town'),
      b = stand;
    if (!p) {
      b.on = b.mesh.visible = b.face.visible = false;
      b.p = null;
      return;
    }
    if (b.k !== k) {
      const o = STAND[k];
      b.k = k;
      b.mesh.visible = false;
      if (!o.mesh) {
        o.mesh = INFRA.make('side-hoarding', { variant: k }).mesh;
        o.geo = new THREE.PlaneGeometry(2 * o.h, o.h);
        scene.add(o.mesh);
      }
      b.mesh = o.mesh;
      b.face.geometry = o.geo;
    }
    const o = STAND[k],
      d = BOARD.size.w / 2 + 1.6 + o.h,
      row = p.lay.rows.find(r => r.kind === 'station'),
      at = p.x + p.lay.board,
      x = p.x + row.x1 > at + d + o.h ? at + d : at - d;
    if (b.p !== p || b.x !== x) {
      const fresh = b.p !== p;
      b.p = p;
      b.x = x;
      b.on = true;
      if (fresh) b.city = someCity();
      show(b, true);
      SKY.fresh();
    }
    b.mesh.visible = b.face.visible = true;
    b.mesh.position.set(x - ORIGIN.x, 0, BOARD.Z);
    b.face.position.set(x - ORIGIN.x, o.y + o.h / 2, BOARD.Z + 0.02);
    turning(b, dt, false);
  }
  /* its picture kept up, and turned */
  function turning(b, dt, atOnce) {
    show(b, atOnce);
    if (b.u < 1) {
      b.u = Math.min(1, b.u + dt / TURN);
      compose(b);
    }
    // (by day too: it often stands with its back to the sun)
    b.mat.emissiveIntensity = lerp(0.24, 0.62, KIT.U.night.value);
  }
  function update(dt, cam) {
    atStation(dt);
    const cx = cam.position.x + ORIGIN.x,
      half = (cam.position.z - Z) * Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect + W / 2 + OUT;
    if (last > cx + 4 * half + GAP[1]) last = cx; // (the line was laid anew)
    for (const b of boards) {
      if (b.on && (b.x < cx - half || b.x > cx + half + 700)) b.on = false;
      b.mesh.visible = b.face.visible = b.on;
      if (!b.on) continue;
      b.mesh.position.set(b.x - ORIGIN.x, b.y, Z);
      b.face.position.set(b.x - ORIGIN.x, b.y + FOOT + H / 2, Z + 0.02);
      turning(b, dt, Math.abs(b.x - cx) > half - OUT);
    }
    const b = boards.find(q => !q.on);
    if (!b) return;
    // (one place looked at a step)
    const x = Math.max(last + gap, cx + half + 5 + 10 * Math.floor(rnd() * 24));
    if (x > cx + half + 300 || !room(x)) return;
    last = x;
    gap = lerp(GAP[0], GAP[1], rnd());
    put(b, x);
    b.mesh.visible = b.face.visible = false; // (from the next step on, where it stands)
  }
  function reset() {
    last = -1e9;
    for (const b of boards) b.on = b.mesh.visible = b.face.visible = false;
  }
  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 53 + 19);
    const geo = new THREE.PlaneGeometry(W, H);
    const one = mesh => {
      const cv = sheet(),
        tex = new THREE.CanvasTexture(cv),
        mat = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.85, metalness: 0 });
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      mat.emissive = new THREE.Color(1, 1, 1);
      mat.emissiveMap = tex;
      mat.emissiveIntensity = 0;
      const b = {
        g: cv.getContext('2d'),
        now: sheet(),
        next: sheet(),
        tex,
        mat,
        mesh,
        face: new THREE.Mesh(geo, mat),
        on: false,
        x: 0,
        y: 0,
        u: 1,
        key: '',
        city: 0,
      };
      b.mesh.visible = b.face.visible = false;
      scene.add(b.mesh, b.face);
      return b;
    };
    boards = [0, 1].map(() => one(INFRA.make('side-hoarding').mesh));
    STAND.metropolis.mesh = INFRA.make('side-hoarding', { variant: 'metropolis' }).mesh;
    STAND.metropolis.geo = new THREE.PlaneGeometry(2 * STAND.metropolis.h, STAND.metropolis.h);
    stand = one(STAND.metropolis.mesh);
    stand.face.geometry = STAND.metropolis.geo;
    stand.k = 'metropolis';
  }
  return {
    init,
    update,
    reset,
    room,
    Z,
    /* one is set down at x (tests, previews) */
    ask(x) {
      const b = boards.find(q => !q.on) || boards[0];
      put(b, x);
      return b;
    },
    get boards() {
      return boards;
    },
    /* the one at the station */
    get stand() {
      return stand;
    },
  };
})();
