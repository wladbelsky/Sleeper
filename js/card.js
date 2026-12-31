'use strict';
/* Postcards (stage 8): one of every city the train has stopped in. A card is not kept as a picture: it is drawn anew
   from what the log knows (js/log.js: the city, the hour it was, the train) and from what the wallpaper knows anyway —
   the sun over that city at that hour, its weather then (js/weather.js, the same numbers the scene had), the lie of its
   land and the season (js/biome.js) — on a 2D canvas, `W` × `H` units.
   Its landmark, its streets and the train are cut-outs baked by tools/cards.spec.js (js/data/cards.js, some MB): the
   file is fetched when the first card is drawn, not at start. Without it a card has its sky and hills only.
   `draw(canvas, city, record, width)` → a promise; `show(city)`: the card slid in at the lower right for a while after
   an arrival (property `postcards`). */
const CARD = (() => {
  const W = 600,
    H = 400,
    PIC = [16, 16, 568, 302], // the picture on it
    FACE = '"Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    INK = '#22303f',
    DIM = '#6d7480',
    PAPER = '#f5eddb';

  /* ---------- the cut-outs ---------- */
  let data = null;
  function fetchData() {
    if (!data)
      data = new Promise(done => {
        if (typeof DATA_CARDS !== 'undefined') return done(DATA_CARDS);
        const s = document.createElement('script'),
          own = document.querySelector('script[src*="js/card.js"]');
        s.src = 'js/data/cards.js' + ((own && own.getAttribute('src').match(/\?.*$/)) || [''])[0];
        s.onload = () => done(typeof DATA_CARDS === 'undefined' ? {} : DATA_CARDS);
        s.onerror = () => {
          // (no network just now: asked for again by the next card)
          data = null;
          s.remove();
          done({});
        };
        document.head.append(s);
      });
    return data;
  }
  const IMG = new Map(), // the last few, decoded
    KEEP = 24;
  async function image(key) {
    const D = await fetchData();
    if (!D[key]) return null;
    let i = IMG.get(key);
    if (!i) {
      i = new Image();
      i.src = D[key][2];
      IMG.set(key, i);
      if (IMG.size > KEEP) IMG.delete(IMG.keys().next().value);
    }
    try {
      await i.decode();
    } catch (e) {
      return null;
    }
    return i;
  }

  /* ---------- what is on it ---------- */
  const sizeOf = pop => (pop >= 1e6 ? 'big' : pop >= 3e5 ? 'city' : 'town');
  /* all of it by the log's record q: { t: ms, h: the hour the sky showed, if not its own, w: the weather, if set } */
  function facts(id, q) {
    const c = WORLD.cities[id],
      cn = WORLD.countries[c.country] || {},
      known = q.t > 0,
      ms = known ? q.t : Date.UTC(dateNow().getUTCFullYear(), 5, 21) + (15 - c.lon / 15) * 3600e3,
      d = new Date(ms),
      y0 = Date.UTC(d.getUTCFullYear(), 0, 1),
      day = (ms - y0) / 864e5,
      P = BIOME.mix(BIOME.at(WORLD.route(id, id), 0), day),
      zone = zoneOf(c, d),
      set = q.h >= 0,
      hour = set ? q.h : (((ms / 3600e3 + c.lon / 15) % 24) + 24) % 24, // by the sun
      sunMs = set ? Math.floor(ms / 864e5) * 864e5 + (hour - c.lon / 15) * 3600e3 : ms,
      sun = SUN.at(sunMs, c.lat, c.lon),
      min = set ? Math.round(q.h * 60) : (((Math.floor(ms / 6e4) + zone) % 1440) + 1440) % 1440,
      w = WEATHER.KINDS[q.w]
        ? { cover: 0, rain: 0, storm: 0, fog: 0, dust: 0, flakes: P.S.flakes, ...WEATHER.KINDS[q.w] }
        : known
          ? WEATHER.sky(P.k, c.lat, c.lon, ms, day, hour, P.S.flakes)
          : { cover: 0.3, rain: 0, storm: 0, fog: 0, dust: 0, flakes: 0 };
    return {
      c,
      cn,
      P,
      sun,
      hour,
      w,
      known,
      date: new Date(ms + zone * 6e4),
      clock: `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`,
    };
  }

  /* ---------- colours: [r, g, b] 0 … 255 ---------- */
  const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t),
    css = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join(',')},${a})`,
    hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255],
    // (the land's colours are linear: js/biome.js)
    srgb = c => c.map(v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)),
    times = (a, b) => a.map((v, i) => (v * b[i]) / 255);
  // the sun's height → the sky above, at the horizon; the light on things
  const SKIES = [
    [-14, hex(0x0a1230), hex(0x1d2a52), hex(0x3c4a7c)],
    [-6, hex(0x1b2350), hex(0x6a4f7c), hex(0x5a5f92)],
    [-1, hex(0x34457e), hex(0xe08a68), hex(0xa88796)],
    [5, hex(0x4d7fb2), hex(0xf6c48c), hex(0xf6d2a6)],
    [16, hex(0x3f86c4), hex(0xc4e0ea), hex(0xfff4e0)],
    [50, hex(0x2f78bd), hex(0xb9dcec), hex(0xffffff)],
  ];
  function skyOf(el) {
    let i = 0;
    while (i < SKIES.length - 2 && el > SKIES[i + 1][0]) i++;
    const [a, b] = [SKIES[i], SKIES[i + 1]],
      t = clamp((el - a[0]) / (b[0] - a[0]), 0, 1);
    return [1, 2, 3].map(k => mix(a[k], b[k], t));
  }

  /* ---------- the picture ---------- */
  /* a cut-out under the light there is: `tint` over all of it, `haze` [colour, how much]; `lamps`: windows lit */
  const off = document.createElement('canvas');
  function lit(img, w, h, k, tint, haze, lamps, rnd) {
    const g = off.getContext('2d');
    off.width = Math.max(1, Math.ceil(w * k));
    off.height = Math.max(1, Math.ceil(h * k));
    g.imageSmoothingQuality = 'high';
    const put = () => g.drawImage(img, 0, 0, off.width, off.height);
    put();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = css(tint);
    g.fillRect(0, 0, off.width, off.height);
    g.globalCompositeOperation = 'destination-in';
    put();
    g.globalCompositeOperation = 'source-atop';
    if (haze && haze[1] > 0) {
      g.fillStyle = css(haze[0], haze[1]);
      g.fillRect(0, 0, off.width, off.height);
    }
    for (let i = 0; i < lamps; i++) {
      g.fillStyle = css(mix([255, 196, 108], [255, 232, 180], rnd()), 0.55 + 0.45 * rnd());
      g.fillRect(rnd() * off.width, off.height * (0.25 + 0.72 * rnd()), 1.7 * k, 2.1 * k);
    }
    g.globalCompositeOperation = 'source-over';
    return off;
  }
  /* a ridge of hills: its outline from a few waves, `rough` 0 … 1 */
  function ridge(g, rnd, y, h, rough, col, cap) {
    const w = [1, 2.3, 4.9, 10.7, 23].map((f, i) => [f, rnd() * 7, Math.pow(0.55, i) * (i > 1 ? rough : 1)]),
      sum = w.reduce((a, q) => a + q[2], 0),
      at = u => {
        const s = w.reduce((a, [f, p, m]) => a + m * Math.sin(u * f * 2.6 + p), 0) / sum;
        // (mountains come to a point, hills are round)
        return y - h * (0.55 + 0.45 * lerp(s, 1 - 1.7 * Math.abs(s), rough));
      };
    const path = () => {
      g.beginPath();
      g.moveTo(PIC[0], y + 60);
      for (let x = 0; x <= PIC[2]; x += 2) g.lineTo(PIC[0] + x, at(x / PIC[2]));
      g.lineTo(PIC[0] + PIC[2], y + 60);
      g.closePath();
    };
    path();
    g.fillStyle = css(col);
    g.fill();
    if (cap && cap.y < y) {
      g.save();
      g.clip();
      g.beginPath();
      g.moveTo(PIC[0], y - h * 1.2);
      for (let x = 0; x <= PIC[2]; x += 5)
        g.lineTo(PIC[0] + x, cap.y + 5 * Math.sin(x * 0.31 + w[0][1]) + 5 * Math.sin(x * 0.13 + w[1][1]));
      g.lineTo(PIC[0] + PIC[2], y - h * 1.2);
      g.closePath();
      g.fillStyle = css(cap.col);
      g.fill();
      g.restore();
    }
  }
  /* a heap of cloud in one piece, flat below */
  function cloud(g, x, y, r, col, a) {
    g.save();
    g.beginPath();
    g.rect(x - 2 * r, y - 2 * r, 4 * r, 2 * r + r * 0.12);
    g.clip();
    g.beginPath();
    for (const [dx, dy, k] of [
      [-0.95, 0.06, 0.3],
      [-0.5, -0.06, 0.42],
      [0.05, -0.16, 0.52],
      [0.55, -0.02, 0.38],
      [0.98, 0.08, 0.26],
    ]) {
      g.moveTo(x + dx * r + r * k, y + dy * r);
      g.ellipse(x + dx * r, y + dy * r, r * k, r * k * 0.62, 0, 0, 2 * Math.PI);
    }
    g.fillStyle = css(col, a);
    g.fill();
    g.restore();
  }
  function picture(g, F, id, q, pics, k) {
    const { P, w, sun } = F,
      rnd = seeded(id * 7919 + 17),
      [X, Y, PW, PH] = PIC,
      base = Y + PH, // the picture's foot
      ground = Y + PH - 74, // where the land meets the hills
      grey = smoothstep(0.4, 1, w.cover),
      el = sun.el,
      day = smoothstep(-8, 9, el);
    let [zen, hor, light] = skyOf(el);
    const l = 0.3 * hor[0] + 0.6 * hor[1] + 0.1 * hor[2],
      dull = [l * 0.93, l * 0.97, l * 1.02];
    zen = mix(zen, mix(dull, [40, 48, 66], 0.35 + 0.35 * w.storm), 0.85 * grey);
    hor = mix(hor, dull, 0.85 * grey);
    light = mix(light, mix(light, [150, 160, 178], 0.6), grey * day);
    if (w.dust > 0) [zen, hor] = [zen, hor].map(c => mix(c, times([226, 180, 118], light), 0.75 * w.dust));

    g.save();
    g.beginPath();
    g.rect(X, Y, PW, PH);
    g.clip();
    // the sky
    const s = g.createLinearGradient(0, Y, 0, ground);
    s.addColorStop(0, css(zen));
    s.addColorStop(1, css(hor));
    g.fillStyle = s;
    g.fillRect(X, Y, PW, PH);
    const clear = 1 - grey;
    if (el < -5)
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(255,255,255,${(0.25 + 0.6 * rnd()) * clear * smoothstep(-5, -11, el)})`;
        const r = 0.5 + 0.7 * rnd() ** 3;
        g.fillRect(X + rnd() * PW, Y + rnd() * (PH - 120), r * 2, r * 2);
      }
    // the sun: in the morning at the left, in the evening at the right (the moon by night, rather high)
    if (clear > 0.15) {
      const up = el > -3,
        sx = up ? X + PW * (0.5 + clamp((F.hour - 12) / 15, -0.42, 0.3)) : X + PW * 0.62,
        sy = up ? ground - 24 - Math.min(170, el * 4.6) : Y + 58,
        r = up ? 17 : 13,
        glow = g.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * (up ? 7 : 4)),
        c = up ? mix([255, 214, 150], [255, 250, 226], smoothstep(2, 25, el)) : [236, 238, 226];
      glow.addColorStop(0, css(c, (up ? 0.6 : 0.3) * clear));
      glow.addColorStop(1, css(c, 0));
      g.fillStyle = glow;
      g.fillRect(X, Y, PW, PH);
      g.beginPath();
      g.arc(sx, sy, r, 0, 7);
      g.fillStyle = css(c, clear);
      g.fill();
    }
    const white = mix(times([255, 255, 255], light), hor, 0.25),
      n = Math.round(2 + 9 * w.cover);
    for (let i = 0; i < n; i++)
      cloud(
        g,
        X + rnd() * PW,
        Y + 24 + rnd() * 110,
        26 + 44 * rnd() + 30 * grey,
        mix(white, mix(zen, [90, 98, 112], 0.4), grey * 0.6),
        0.5 + 0.35 * rnd()
      );
    // the mountains, the hills
    const veil = 0.25 + 0.5 * Math.max(w.fog, w.dust, w.rain * 0.6),
      snowy = smoothstep(0.1, 0.7, P.S.snow),
      SNOW = times([240, 245, 252], light),
      tone = c => times(srgb(c), light),
      grass = [0, 1, 2].map(i => lerp(lerp(P.grass[i], P.dry[i], P.S.dry * 0.9), P.soil[i], clamp(P.bare, 0, 1) * 0.8)),
      far = clamp(P.far, 0, 3200),
      near = clamp(P.near, 0, 900),
      tall = 12 + 118 * Math.pow(far / 3200, 0.62),
      line = P.S.line - P.elev; // the snow line over the town, m
    if (far > 120)
      ridge(g, rnd, ground + 6, tall, smoothstep(300, 1500, far), mix(tone(P.rock), hor, 0.42 + veil * 0.7), {
        y: ground + 6 - tall * clamp(line / far, 0, 2),
        col: mix(SNOW, hor, 0.25 + veil * 0.5),
      });
    const wooded = mix(tone(P.woods), tone(grass), 1 - clamp(P.wood + 0.2, 0, 1)),
      hills = 10 + 52 * Math.pow(near / 900, 0.6);
    ridge(g, rnd, ground + 8, hills, 0.25, mix(mix(wooded, SNOW, snowy * 0.75), hor, 0.24 + veil * 0.6));
    // the sea, the ground
    const wet = smoothstep(0.12, 0.35, P.wet || 0);
    if (wet > 0) {
      g.fillStyle = css(mix(times([64, 120, 150], light), hor, 0.35), 0.9 * wet);
      g.fillRect(X, ground - 7, PW, 16);
      g.fillStyle = css(white, 0.35 * wet);
      for (let i = 0; i < 26; i++) g.fillRect(X + rnd() * PW, ground - 5 + rnd() * 11, 6 + 14 * rnd(), 0.8);
    }
    const lawn = mix(tone(grass), SNOW, snowy * 0.95),
      f = g.createLinearGradient(0, ground, 0, base);
    f.addColorStop(0, css(mix(lawn, hor, 0.2)));
    f.addColorStop(1, css(mix(lawn, [0, 0, 0], 0.14)));
    g.fillStyle = f;
    g.fillRect(X, ground + 3, PW, PH);

    // the town, the landmark before it
    const tint = mix(light, [255, 255, 255], 0.35 * day),
      dark = 1 - day,
      foot = base - 40;
    const lamps = smoothstep(0.35, 0.8, dark),
      /* a row of houses across the picture, `w` units wide, its height × `low` */
      row = (img, tw, low, haze, n) => {
        const th = ((tw * img.height) / img.width) * low,
          x = X - rnd() * (tw - PW);
        g.drawImage(
          lit(img, tw, th, k, tint, [hor, haze + veil * 0.4], Math.round(n * lamps), rnd),
          x,
          foot - th,
          tw,
          th
        );
      };
    // (a landmark stands in its town, not in a field before it — the user, 2026-12-23 —: the town behind it lower and
    // paler, a row of houses before its foot; one on a hill looks over the roofs)
    if (pics.town && !(pics.mark && pics.hill))
      row(pics.town, pics.mark ? 640 : 760, pics.mark ? 0.72 : 1, pics.mark ? 0.46 : 0.12, 130);
    if (pics.mark) {
      const i = pics.mark,
        wideOne = i.width > i.height * 4,
        h = Math.min(
          lerp(118, 216, smoothstep(10, 320, INFRA.DEFS[pics.name].h || 60)) + (pics.hill ? 40 : 0),
          ((wideOne || pics.hill ? 500 : 330) * i.height) / i.width
        ),
        mw = (h * i.width) / i.height,
        cx = X + PW * (0.34 + 0.1 * rnd()),
        up = pics.hill ? 16 : pics.row && !wideOne ? 5 : -4;
      g.drawImage(
        lit(
          i,
          mw,
          h,
          k,
          mix(tint, [255, 236, 200], 0.35 * dark),
          [hor, (pics.hill ? 0.14 : 0) + veil * 0.22],
          Math.round(26 * lamps),
          rnd
        ),
        clamp(cx - mw / 2, X + 8, X + PW - mw - 8),
        foot - up - h,
        mw,
        h
      );
      if (pics.hill && pics.low) row(pics.low, 640, 0.8, 0.08, 90);
      else if (pics.row && !wideOne) row(pics.row, 640, 1, 0.05, 40);
    }
    // the line and the train on it
    const rail = base - 15;
    g.fillStyle = css(mix(times([122, 112, 100], light), SNOW, snowy * 0.5));
    g.beginPath();
    g.moveTo(X, base);
    g.lineTo(X, rail - 1);
    g.lineTo(X + PW, rail - 1);
    g.lineTo(X + PW, base);
    g.fill();
    g.fillStyle = css(times([74, 60, 50], light));
    for (let x = X; x < X + PW; x += 5) g.fillRect(x, rail + 1.5, 2.6, 2);
    g.fillStyle = css(times([188, 192, 196], light));
    g.fillRect(X, rail, PW, 1.4);
    let x = X + PW * 0.74;
    for (let i = 0; x > X && pics.train.length && i < 20; i++) {
      const v = pics.train[Math.min(i, pics.train.length - 1)];
      if (!v) break;
      const L = v.len * 4.1,
        h = (L * v.img.height) / v.img.width;
      x -= L;
      g.drawImage(lit(v.img, L, h, k, tint, null, 0, rnd), x, rail + 0.6 - h, L, h);
      // (its windows, its headlight)
      if (dark > 0.4) {
        g.fillStyle = `rgba(255,220,150,${0.8 * dark})`;
        if (i === 0) {
          const b = g.createLinearGradient(x + L, 0, x + L + 90, 0);
          b.addColorStop(0, `rgba(255,240,200,${0.55 * dark})`);
          b.addColorStop(1, 'rgba(255,240,200,0)');
          g.fillStyle = b;
          g.beginPath();
          g.moveTo(x + L - 2, rail - 7);
          g.lineTo(x + L + 90, rail - 16);
          g.lineTo(x + L + 90, rail + 6);
          g.lineTo(x + L - 2, rail - 4);
          g.fill();
        } else if (v.pass) for (let u = 5; u < L - 6; u += 5.4) g.fillRect(x + u, rail - 10.6, 3.4, 2.8);
      }
    }
    // what falls, what hangs in the air
    if (w.fog > 0.05 || w.dust > 0.05) {
      const m = g.createLinearGradient(0, Y, 0, base);
      m.addColorStop(0, css(hor, 0.1));
      m.addColorStop(0.75, css(hor, 0.72 * Math.max(w.fog, 0.6 * w.dust)));
      m.addColorStop(1, css(hor, 0.3 * w.fog));
      g.fillStyle = m;
      g.fillRect(X, Y, PW, PH);
    }
    if (w.rain > 0.04) {
      const snow = w.flakes > 0.5,
        N = Math.round((snow ? 260 : 220) * (0.35 + 0.65 * w.rain));
      g.strokeStyle = css(mix(white, [255, 255, 255], 0.4), 0.34);
      g.fillStyle = css(mix(white, [255, 255, 255], 0.6), 0.85);
      g.lineWidth = 0.8;
      g.beginPath();
      for (let i = 0; i < N; i++) {
        const px = X + rnd() * PW,
          py = Y + rnd() * PH;
        if (snow) g.fillRect(px, py, 1 + 1.6 * rnd(), 1 + 1.6 * rnd());
        else {
          g.moveTo(px, py);
          g.lineTo(px - 3, py + 11 + 6 * rnd());
        }
      }
      g.stroke();
    }
    g.restore();
  }

  /* ---------- the stamp, the postmark, the writing ---------- */
  function spaced(g, text, x, y, by) {
    for (const ch of text) {
      g.fillText(ch, x, y);
      x += g.measureText(ch).width + by;
    }
    return x;
  }
  const wide = (g, text, by) => [...text].reduce((a, ch) => a + g.measureText(ch).width + by, -by);
  const MON = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
  function stamp(g, F, k) {
    const w = 78,
      h = 62;
    g.save();
    g.translate(W - 30 - w, 28);
    g.rotate(0.022);
    g.shadowColor = 'rgba(0,0,0,.35)';
    g.shadowBlur = 5 * k;
    g.shadowOffsetY = 1.5 * k;
    // (its edge: teeth)
    g.beginPath();
    const N = [13, 10],
      r = 1.9;
    g.moveTo(0, 0);
    for (let i = 0; i < N[0]; i++) g.arc((w * (i + 0.5)) / N[0], 0, r, Math.PI, 0, true);
    g.lineTo(w, 0);
    for (let i = 0; i < N[1]; i++) g.arc(w, (h * (i + 0.5)) / N[1], r, -Math.PI / 2, Math.PI / 2, true);
    g.lineTo(w, h);
    for (let i = N[0] - 1; i >= 0; i--) g.arc((w * (i + 0.5)) / N[0], h, r, 0, Math.PI, true);
    g.lineTo(0, h);
    for (let i = N[1] - 1; i >= 0; i--) g.arc(0, (h * (i + 0.5)) / N[1], r, Math.PI / 2, -Math.PI / 2, true);
    g.closePath();
    g.fillStyle = '#fbf8ef';
    g.fill();
    g.shadowColor = 'transparent';
    FLAGS.paint(g, F.cn.iso, 7, 7, w - 14, 39);
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 0.6;
    g.strokeRect(7, 7, w - 14, 39);
    g.fillStyle = INK;
    g.font = `600 6.6px ${FACE}`;
    spaced(g, 'SLEEPER POST', 7, 55, 0.7);
    g.restore();
  }
  function postmark(g, F) {
    const R = 32;
    g.save();
    g.translate(W - 118, 92);
    g.rotate(-0.2);
    g.globalAlpha = 0.82;
    g.strokeStyle = g.fillStyle = F.sun.el < -4 ? '#aebbd6' : '#1e2a44';
    g.lineWidth = 1.5;
    for (const r of [R, R - 11]) {
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    g.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      for (let x = 0; x <= 62; x += 2) g.lineTo(-R - 4 - x, -12 + i * 8 + 2 * Math.sin(x * 0.21));
      g.stroke();
    }
    g.textAlign = 'center';
    g.font = `600 9.4px ${FACE}`;
    const d = F.date;
    if (F.known) {
      g.fillText(`${d.getUTCDate()} ${MON[d.getUTCMonth()]}`, 0, -2);
      g.fillText(String(d.getUTCFullYear()), 0, 9);
    } else g.fillText(F.cn.iso || '', 0, 3.5);
    // the city's name round it
    const name = NAMES.upper(NAMES.fit(F.c.name, 20), F.c.cc),
      a = Math.min(0.29, 5.4 / name.length);
    g.font = `600 ${Math.min(7.6, a * 27)}px ${FACE}`;
    [...name].forEach((ch, i) => {
      g.save();
      g.rotate((i - (name.length - 1) / 2) * a);
      g.fillText(ch, 0, -R + 8.6);
      g.restore();
    });
    g.restore();
  }
  /* what is to be seen on it: a golden crown and its name, on a slip of paper in the sky */
  function sight(g, c) {
    const t = LANDMARKS.title(c);
    if (!t) return;
    g.save();
    g.font = `600 12px ${FACE}`;
    g.textAlign = 'left';
    const w = Math.min(300, g.measureText(t).width) + 40,
      x = PIC[0] + 10,
      y = PIC[1] + 10;
    g.shadowColor = 'rgba(0,0,0,.35)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 1;
    g.fillStyle = PAPER;
    g.fillRect(x, y, w, 22);
    g.shadowColor = 'transparent';
    LANDMARKS.crown(g, x + 16, y + 13.4, 4.4, '#d39a1e');
    g.fillStyle = INK;
    g.fillText(t, x + 29, y + 15.3, 300);
    g.restore();
  }
  function words(g, F, q) {
    const c = F.c,
      title = NAMES.upper(c.name, c.cc),
      y = 356;
    let size = 31;
    for (; size > 12; size--) {
      g.font = `600 ${size}px ${FACE}`;
      if (wide(g, title, size * 0.09) <= 330) break;
    }
    g.fillStyle = INK;
    g.textAlign = 'left';
    spaced(g, title, 18, y, size * 0.09);
    g.fillStyle = '#c23b26';
    g.fillRect(18, y + 7, 34, 2.4);
    g.fillStyle = DIM;
    g.font = `400 12.5px ${FACE}`;
    g.fillText([c.nat, F.cn.name].filter(Boolean).join(' · '), 18, y + 25, 330);
    sight(g, c);
    g.textAlign = 'right';
    const pop =
        c.pop >= 999500
          ? (c.pop / 1e6).toFixed(1).replace('.0', '') + ' million'
          : (Math.round(c.pop / 1000) * 1000).toLocaleString('en-US'),
      d = F.date;
    g.fillStyle = INK;
    g.font = `400 13px ${FACE}`;
    g.fillText(
      F.known
        ? `${d.getUTCDate()} ${MON[d.getUTCMonth()].replace(/\B\w+/, s => s.toLowerCase())} ${d.getUTCFullYear()}, ${F.clock}`
        : 'Before the log began',
      W - 18,
      344
    );
    g.fillStyle = DIM;
    g.font = `400 12px ${FACE}`;
    if (F.known)
      g.fillText(
        WEATHER.words(F.w).replace(/^./, s => s.toUpperCase()),
        W - 18,
        362
      );
    g.fillText(`${pop} people`, W - 18, F.known ? 380 : 362);
    if (q.no) {
      g.textAlign = 'center';
      g.font = `400 11px ${FACE}`;
      g.fillText(`No. ${q.no}`, W * 0.63, 381);
    }
  }

  /* the card of a city by its record in the log, `width` CSS px across */
  async function draw(cv, id, q, width) {
    const F = facts(id, q),
      size = sizeOf(F.c.pop),
      style = LINE.styleOf(F.c.cc, F.cn.cont),
      name = LANDMARKS.of(F.c),
      snow = F.P.S.snow > 0.35 ? ':snow' : '',
      D = await fetchData(),
      house = what => {
        const key = `town:${style}:${what}`;
        return image(D[key + snow] ? key + snow : key);
      },
      cars = (q.tr || '').split(',').filter(n => STOCK.DEFS[n]),
      mark = name && (await image(name)),
      row = [];
    for (const n of cars)
      row.push({ img: await image('car:' + n), len: (D['car:' + n] || [])[3] || 20, pass: TRACTION.isPass(n) });
    const pics = {
        name,
        mark,
        hill: !!(D[name] || [])[3],
        town: await house(size),
        low: mark && (await house('town')),
        row: mark && (await house('row')),
        train: row.filter(v => v.img),
      },
      k = (width / W) * Math.min(2, window.devicePixelRatio || 1),
      g = cv.getContext('2d');
    cv.width = Math.round(W * k);
    cv.height = Math.round(H * k);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W, H);
    picture(g, F, id, q, pics, k);
    g.strokeStyle = 'rgba(34,48,63,.35)';
    g.lineWidth = 0.8;
    g.strokeRect(...PIC);
    postmark(g, F);
    stamp(g, F, k);
    words(g, F, q);
    return cv;
  }
  return { draw, facts, W, H, ready: fetchData };
})();
