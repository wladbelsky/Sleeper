'use strict';
/* Pictures and lettering on a painted train (the user, 2026-12-23: "a palm for Tropics, waves along the foot for Sea
   Breeze, EXPRESS for Express, a picture for Moon"): what a paint of `AWARDS.PAINTS` has besides its colours.
   - `SETS[paint]` — `draw`: its pictures, { key: [w, h in metres, fn(g, w, h)] } on a 2D canvas in metres, y up, the
     train running to the right; `lay(q, loco, i)`: where they go on a vehicle, the i-th of the train — a list of
     { k: a picture, x, y: its lower left corner (the train's frame), s: its scale, tile: laid on over and over from one
     end of the vehicle to the other, text: reads the right way on the far side too }; `glow`: how much it shines by night.
   - **A picture lies on the wall itself**: the triangles of a vehicle's painted walls (`WALLS`) are cut to its
     rectangle and drawn once more, a hair further out (`cut`). Windows, grilles, handrails and lamps stay as they are,
     a door takes its part of the picture along when it opens. A new vehicle needs nothing.
   - A canvas for each paint the train wears (`use`, `tend`). A mesh a vehicle, a draw call. */
const ART = (() => {
  const W = 4096,
    H = 1024,
    PX = 144, // pixels a metre
    GAP = 8, // px between two pictures
    OFF = 0.006, // m over the wall
    SOLE = 0.4, // m a picture's lowest row goes on down
    WALLS = ['body', 'belt', 'band', 'wall', 'face', 'art1', 'art2', 'art3'],
    TAU = Math.PI * 2;

  /* ---------- drawing ---------- */
  const poly = (g, l) => {
      g.beginPath();
      for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]);
      g.closePath();
      g.fill();
    },
    disc = (g, x, y, r) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    },
    /* what lies under y = f(x), 0 … w */
    under = (g, w, f, foot = 0) => {
      const l = [0, foot];
      for (let i = 0; i <= 160; i++) l.push((i / 160) * w, f((i / 160) * w));
      poly(g, [...l, w, foot]);
    },
    text = (g, s, x, y, w, h, lean = 0) => {
      g.save();
      g.translate(x, y);
      g.transform(1, 0, lean, 1, 0, 0);
      g.scale(1, -1);
      g.font = `800 100px "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif`;
      g.textBaseline = 'alphabetic';
      const m = g.measureText(s),
        up = m.actualBoundingBoxAscent || 72;
      g.scale((w - lean * h) / m.width, h / up);
      g.fillText(s, 0, 0);
      g.restore();
    };

  /* the Moon's ground: a horizon that comes back to itself after w, craters lit from the left */
  const HORIZON = (x, w) =>
    0.78 +
    0.12 * Math.sin((x / w) * TAU * 2) +
    0.06 * Math.sin((x / w) * TAU * 5 + 1) +
    0.025 * Math.sin((x / w) * TAU * 13 + 2);
  function ground(g, w, h) {
    const r = seeded(384);
    const c = g.createLinearGradient(0, h, 0, 0);
    c.addColorStop(0, '#e4e3de');
    c.addColorStop(0.45, '#b5b4b0');
    c.addColorStop(1, '#7d7d7c');
    g.fillStyle = c;
    under(g, w, x => HORIZON(x, w));
    // (plains of a darker stone)
    g.save();
    g.beginPath();
    g.moveTo(0, 0);
    for (let i = 0; i <= 160; i++) g.lineTo((i / 160) * w, HORIZON((i / 160) * w, w) - 0.015);
    g.lineTo(w, 0);
    g.clip();
    g.fillStyle = 'rgba(96,97,102,0.34)';
    for (let i = 0; i < 9; i++) {
      const x = r() * w,
        y = 0.1 + 0.4 * r(),
        a = 0.5 + r();
      for (const d of [-w, 0, w]) {
        g.beginPath();
        g.ellipse(x + d, y, a, a * 0.16, 0, 0, TAU);
        g.fill();
      }
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * w,
        y = 0.04 + 0.62 * r(),
        a = (0.05 + 0.3 * r() ** 2.4) * (1.25 - y),
        b = a * 0.42;
      for (const d of [-w, 0, w]) {
        const e = (dx, dy, k, col) => {
          g.fillStyle = col;
          g.beginPath();
          g.ellipse(x + d + dx * a, y + dy * b, a * k, b * k, 0, 0, TAU);
          g.fill();
        };
        e(0, 0, 1.16, '#efeeea');
        e(0, 0, 1, '#5b5c60');
        e(0.16, -0.14, 0.84, '#94948f');
      }
    }
    g.restore();
  }
  /* the Earth as it rises there */
  function earth(g, w, h) {
    const R = w / 2 - 0.1,
      x = w / 2,
      y = h / 2;
    const halo = g.createRadialGradient(x, y, R * 0.97, x, y, R + 0.1);
    halo.addColorStop(0, 'rgba(130,190,255,0.75)');
    halo.addColorStop(1, 'rgba(130,190,255,0)');
    g.fillStyle = halo;
    disc(g, x, y, R + 0.1);
    g.save();
    g.beginPath();
    g.arc(x, y, R, 0, TAU);
    g.clip();
    g.fillStyle = '#1c66c4';
    g.fillRect(0, 0, w, h);
    g.translate(x, y);
    g.scale(R, R);
    // (Africa and Arabia, Europe, the corner of South America, the ice of the south)
    g.fillStyle = '#4f9a4c';
    poly(
      g,
      [
        -0.42, 0.42, -0.2, 0.52, 0.1, 0.46, 0.26, 0.4, 0.36, 0.2, 0.52, 0.14, 0.4, -0.06, 0.28, -0.22, 0.26, -0.42, 0.1,
        -0.62, 0, -0.6, -0.08, -0.36, -0.06, -0.12, -0.2, -0.04, -0.42, 0.02, -0.56, 0.2,
      ]
    );
    poly(
      g,
      [
        -0.3, 0.6, -0.34, 0.7, -0.14, 0.78, -0.1, 0.92, 0.2, 0.96, 0.5, 0.8, 0.44, 0.62, 0.2, 0.6, 0.02, 0.64, -0.12,
        0.58,
      ]
    );
    poly(g, [-1, 0.1, -0.82, 0.02, -0.76, -0.14, -0.86, -0.36, -1, -0.5]);
    g.fillStyle = '#d9b66a';
    poly(g, [-0.46, 0.38, -0.2, 0.48, 0.12, 0.42, 0.24, 0.36, 0.3, 0.2, 0, 0.18, -0.5, 0.2]);
    poly(g, [0.32, 0.42, 0.5, 0.42, 0.66, 0.26, 0.56, 0.16, 0.42, 0.18]);
    g.fillStyle = '#f4f8fb';
    g.beginPath();
    g.ellipse(0, -1, 0.6, 0.2, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.lineCap = 'round';
    for (const [a, b, c, d, e, f, l] of [
      [-0.95, 0.3, -0.6, 0.5, -0.4, 0.28, 0.07],
      [-0.7, -0.1, -0.4, -0.28, -0.2, -0.18, 0.08],
      [-0.6, -0.5, -0.1, -0.76, 0.5, -0.56, 0.1],
      [0.34, -0.3, 0.6, -0.36, 0.86, -0.2, 0.08],
      [0.5, 0.02, 0.7, 0.1, 0.9, 0, 0.06],
      [-0.7, 0.72, -0.4, 0.82, -0.1, 0.7, 0.05],
      [-0.1, 0.1, 0.1, 0.06, 0.3, 0.12, 0.05],
    ]) {
      g.lineWidth = l;
      g.beginPath();
      g.moveTo(a, b);
      g.quadraticCurveTo(c, d, e, f);
      g.stroke();
    }
    // (its night side)
    const s = g.createLinearGradient(-0.5, 0.6, 0.75, -0.75);
    s.addColorStop(0.45, 'rgba(4,8,20,0)');
    s.addColorStop(1, 'rgba(4,8,20,0.93)');
    g.fillStyle = s;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function lander(g) {
    g.strokeStyle = '#d8b04a';
    g.lineWidth = 0.055;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.75 + s * 0.3, 0.55);
      g.lineTo(0.75 + s * 0.62, 0.06);
      g.moveTo(0.75 + s * 0.3, 0.32);
      g.lineTo(0.75 + s * 0.56, 0.16);
      g.stroke();
      g.fillStyle = '#d8b04a';
      g.fillRect(0.75 + s * 0.62 - 0.11, 0.02, 0.22, 0.05);
    }
    g.fillStyle = '#d8a32e';
    poly(g, [0.36, 0.3, 1.14, 0.3, 1.2, 0.42, 1.14, 0.64, 0.36, 0.64, 0.3, 0.42]);
    g.fillStyle = '#8f6a1c';
    poly(g, [0.62, 0.3, 0.88, 0.3, 0.96, 0.16, 0.54, 0.16]);
    g.fillStyle = '#e9ebee';
    poly(g, [0.42, 0.66, 1.08, 0.66, 1.16, 0.9, 1.02, 1.16, 0.52, 1.16, 0.36, 0.92]);
    g.fillStyle = '#20252e';
    poly(g, [0.92, 0.88, 1.08, 0.88, 0.98, 1.06, 0.92, 1.06]);
    g.fillRect(0.56, 0.74, 0.22, 0.24);
    g.strokeStyle = '#e9ebee';
    g.lineWidth = 0.035;
    g.beginPath();
    g.moveTo(0.6, 1.14);
    g.lineTo(0.6, 1.36);
    g.moveTo(0.46, 1.42);
    g.quadraticCurveTo(0.6, 1.28, 0.74, 1.42);
    g.stroke();
  }
  function rover(g) {
    for (const x of [0.3, 1.3]) {
      g.fillStyle = '#e9ebee';
      disc(g, x, 0.22, 0.2);
      g.fillStyle = '#4c5058';
      disc(g, x, 0.22, 0.1);
    }
    g.fillStyle = '#d8a32e';
    g.fillRect(0.14, 0.38, 1.36, 0.09);
    g.fillStyle = '#e9ebee';
    poly(g, [0.42, 0.47, 0.78, 0.47, 0.72, 0.53, 0.52, 0.53, 0.42, 0.86, 0.35, 0.86]);
    poly(g, [0.86, 0.47, 1.22, 0.47, 1.16, 0.53, 0.96, 0.53, 0.86, 0.86, 0.79, 0.86]);
    g.strokeStyle = '#e9ebee';
    g.lineWidth = 0.035;
    g.beginPath();
    g.moveTo(1.44, 0.45);
    g.lineTo(1.44, 1.04);
    g.moveTo(1.26, 1.1);
    g.quadraticCurveTo(1.44, 0.92, 1.62, 1.1);
    g.stroke();
  }
  /* a palm, leaning ahead, of one colour */
  function palm(g, w, h, col) {
    const cx = w * 0.56,
      cy = h * 0.72;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(w * 0.3, 0);
    g.quadraticCurveTo(w * 0.36, h * 0.45, cx - 0.035, cy);
    g.lineTo(cx + 0.035, cy);
    g.quadraticCurveTo(w * 0.46, h * 0.42, w * 0.41, 0);
    g.fill();
    // its leaves: crescents from the crown; [where the tip is, how high it bends]
    for (const [x, y, b] of [
      [-0.98, -0.42, 0.72],
      [-0.84, 0.16, 0.6],
      [-0.34, 0.6, 0.42],
      [0.44, 0.56, 0.42],
      [0.92, 0.08, 0.6],
      [0.94, -0.5, 0.72],
    ]) {
      const k = w * 0.45,
        tx = cx + x * k,
        ty = cy + y * k * 0.95,
        mx = (cx + tx) / 2,
        my = (cy + ty) / 2;
      g.beginPath();
      g.moveTo(cx, cy - 0.02);
      g.quadraticCurveTo(mx - (y > 0.4 ? Math.sign(x) * b * k * 0.4 : 0), my + b * k * 0.95, tx, ty);
      g.quadraticCurveTo(mx + (y > 0.4 ? Math.sign(x) * 0.1 : 0), my + b * k * 0.34, cx, cy - 0.02);
      g.fill();
    }
    disc(g, cx - 0.05, cy - 0.06, 0.055);
    disc(g, cx + 0.06, cy - 0.05, 0.055);
  }
  /* the sun going down behind bars of haze */
  function sundown(g, w, h) {
    g.fillStyle = '#ff8a5c';
    g.beginPath();
    g.arc(w / 2, 0, w / 2, 0, Math.PI);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (const [y, t] of [
      [0.14, 0.1],
      [0.36, 0.075],
      [0.56, 0.05],
      [0.74, 0.03],
    ])
      g.fillRect(0, y * h, w, t * h);
    g.globalCompositeOperation = 'source-over';
  }
  /* rolling waves in three rows, each with its white crest */
  function waves(g, w, h) {
    for (const [col, at, k, n, ph, foam] of [
      ['#8cc4e2', 0.74, 0.1, 4, 0.6, 0.035],
      ['#3f8fc4', 0.5, 0.11, 3, 0.15, 0.04],
      ['#17538a', 0.24, 0.12, 4, 0, 0.045],
    ]) {
      // (steeper ahead of the crest than behind it)
      const f = x => {
        const a = ((x / w) * n + ph) * TAU;
        return h * (at + k * Math.sin(a + 0.55 * Math.sin(a)) + 0.02);
      };
      g.fillStyle = '#ffffff';
      under(g, w, x => f(x) + foam);
      g.fillStyle = col;
      under(g, w, f);
    }
  }
  function gulls(g, w, h) {
    g.strokeStyle = '#1f5f93';
    g.lineCap = 'round';
    for (const [x, y, k] of [
      [0.24, 0.45, 1],
      [0.55, 0.72, 0.72],
      [0.8, 0.35, 0.6],
    ]) {
      g.lineWidth = 0.075 * k;
      g.beginPath();
      g.moveTo(x * w - 0.42 * k, y * h - 0.02);
      g.quadraticCurveTo(x * w - 0.22 * k, y * h + 0.3 * k, x * w, y * h);
      g.quadraticCurveTo(x * w + 0.24 * k, y * h + 0.34 * k, x * w + 0.46 * k, y * h + 0.06);
      g.stroke();
    }
  }
  function sail(g) {
    g.fillStyle = '#f26b3a';
    poly(g, [0.52, 0.3, 0.52, 1.36, 0.08, 0.3]);
    g.fillStyle = '#ffd36b';
    poly(g, [0.58, 0.3, 0.58, 1.2, 1.04, 0.3]);
    g.fillStyle = '#143f6b';
    poly(g, [0.02, 0.24, 1.18, 0.24, 0.98, 0.02, 0.2, 0.02]);
  }
  /* the seventies: three stripes side by side */
  const BANDS = ['#e8a92c', '#dd5f27', '#7c2f1c'],
    BAR = 0.19; // m, a stripe
  function stripes(g, w) {
    BANDS.forEach((c, i) => ((g.fillStyle = c), g.fillRect(0, (2 - i) * BAR, w, BAR + 0.004)));
  }
  /* … that climb by `up` m */
  function rise(g, w, h) {
    const up = h - 3 * BAR,
      R = 0.75;
    BANDS.forEach((c, i) => {
      const y = (2.5 - i) * BAR,
        x0 = w / 2 - up / 2,
        x1 = w / 2 + up / 2;
      g.strokeStyle = c;
      g.lineWidth = BAR + 0.004;
      g.beginPath();
      // (side by side on the slope as well: each a little further along)
      const d = -(1 - i) * BAR * (Math.SQRT2 - 1);
      g.moveTo(-0.1, y);
      g.arcTo(x0 + d, y, x1 + d, y + up, R + (1 - i) * BAR);
      g.arcTo(x1 + d, y + up, w + 0.1, y + up, R - (1 - i) * BAR);
      g.lineTo(w + 0.1, y + up);
      g.stroke();
    });
  }
  /* … and stand as half a sun */
  function rings(g, w) {
    BANDS.forEach((c, i) => {
      g.strokeStyle = c;
      g.lineWidth = BAR + 0.004;
      g.beginPath();
      g.arc(w / 2, 0, w / 2 - (i + 0.5) * BAR, 0, Math.PI);
      g.stroke();
    });
    g.fillStyle = BANDS[0];
    g.beginPath();
    g.arc(w / 2, 0, w / 2 - 4 * BAR, 0, Math.PI);
    g.fill();
  }
  /* EXPRESS with the wind behind it */
  const express = col => (g, w, h) => {
    g.fillStyle = col;
    text(g, 'EXPRESS', 1.75, 0, w - 1.8, h, 0.24);
    [0.02, 0.29, 0.56, 0.83].forEach((y, i) => {
      const a = [0.5, 0, 0.75, 0.3][i],
        b = 1.62 + y * h * 0.24;
      g.fillStyle = i % 2 ? '#d9a441' : col;
      poly(g, [a, y * h, b, y * h, b + 0.03, (y + 0.15) * h, a + 0.12, (y + 0.15) * h]);
    });
  };

  /* ---- the mail ---- */
  const NAVY = '#1c2740';
  /* a letter with wings */
  function letter(g, w, h) {
    const x = w / 2 - 0.62,
      y = 0.12;
    g.fillStyle = NAVY;
    for (const s of [-1, 1])
      for (const [l, a, b] of [
        [0.95, 0.72, 0.5],
        [0.76, 0.46, 0.22],
        [0.54, 0.22, -0.02],
      ]) {
        // (a feather: out and up from the letter's edge)
        const x0 = w / 2 + s * 0.68;
        g.beginPath();
        g.moveTo(x0, y + a);
        g.quadraticCurveTo(x0 + s * l * 0.6, y + a + 0.02, x0 + s * l, y + a + 0.34);
        g.quadraticCurveTo(x0 + s * l * 0.95, y + b + 0.12, x0, y + b + 0.02);
        g.fill();
      }
    g.fillRect(x - 0.04, y - 0.04, 1.32, 0.96);
    g.fillStyle = '#fbf6e6';
    g.fillRect(x, y, 1.24, 0.88);
    g.strokeStyle = NAVY;
    g.lineWidth = 0.045;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 0.46, y + 0.44);
    g.moveTo(x + 1.24, y);
    g.lineTo(x + 0.78, y + 0.44);
    g.moveTo(x, y + 0.88);
    g.lineTo(x + 0.62, y + 0.34);
    g.lineTo(x + 1.24, y + 0.88);
    g.stroke();
    g.fillStyle = '#c4271f';
    disc(g, x + 0.62, y + 0.38, 0.13);
  }
  /* the edge of an air mail letter */
  function airmail(g, w, h) {
    g.fillStyle = '#fbf6e6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i * 0.5 < w; i++) {
      g.fillStyle = i % 2 ? '#c4271f' : NAVY;
      const x = i * 0.5;
      poly(g, [x, 0, x + 0.3, 0, x + 0.45, h, x + 0.15, h]);
    }
  }
  /* a stamp, its edge torn along the holes; `fn` draws what is on it, 1.1 × 0.72 */
  const stamp = fn => (g, w, h) => {
    g.fillStyle = '#fffdf4';
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(0.1, 0.1, w - 0.2, h - 0.2);
    g.clip();
    g.translate(0.1, 0.1);
    fn(g, w - 0.2, h - 0.2);
    g.restore();
    g.globalCompositeOperation = 'destination-out';
    const n = Math.round(w / 0.13),
      m = Math.round(h / 0.13);
    for (let i = 0; i <= n; i++) for (const y of [0, h]) disc(g, (i / n) * w, y, 0.035);
    for (let i = 0; i <= m; i++) for (const x of [0, w]) disc(g, x, (i / m) * h, 0.035);
    g.globalCompositeOperation = 'source-over';
  };
  const PEAKS = (g, w, h) => {
      g.fillStyle = '#7fc3dd';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd36b';
      disc(g, w * 0.76, h * 0.74, 0.1);
      g.fillStyle = '#2f5f86';
      poly(g, [0, 0, 0, 0.22, 0.34, 0.6, 0.6, 0.3, 0.78, 0.46, w, 0.2, w, 0]);
      g.fillStyle = '#ffffff';
      poly(g, [0.34, 0.6, 0.22, 0.465, 0.3, 0.49, 0.36, 0.44, 0.42, 0.5, 0.455, 0.465]);
      g.fillStyle = '#3f8a4f';
      poly(g, [0, 0, 0, 0.14, w * 0.5, 0.08, w, 0.16, w, 0]);
    },
    ISLE = (g, w, h) => {
      g.fillStyle = '#ff9a5c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe08a';
      disc(g, w * 0.32, h * 0.5, 0.17);
      g.fillStyle = '#1f7f96';
      g.fillRect(0, 0, w, h * 0.3);
      g.fillStyle = '#f3d28a';
      g.beginPath();
      g.ellipse(w * 0.66, h * 0.24, 0.3, 0.08, 0, 0, TAU);
      g.fill();
      g.translate(w * 0.42, h * 0.28);
      palm(g, 0.52, 0.5, '#174a3a');
    },
    TRAINLET = (g, w, h) => {
      g.fillStyle = '#b8442f';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f6ecd0';
      poly(g, [0.1, 0.2, 0.92, 0.2, 1.02, 0.32, 0.9, 0.52, 0.1, 0.52]);
      g.fillStyle = '#b8442f';
      for (let i = 0; i < 4; i++) g.fillRect(0.17 + i * 0.16, 0.35, 0.1, 0.1);
      poly(g, [0.83, 0.35, 0.955, 0.35, 0.89, 0.46, 0.83, 0.46]);
      g.fillStyle = '#2a1a16';
      for (const x of [0.24, 0.38, 0.68, 0.82]) disc(g, x, 0.16, 0.055);
      g.fillRect(0, 0.07, w, 0.03);
    };
  /* a postmark: two rings, and waves that cancel the stamp beside it */
  function postmark(g, w, h) {
    const r = h / 2 - 0.05;
    g.strokeStyle = NAVY;
    g.lineWidth = 0.045;
    for (const k of [1, 0.66]) {
      g.beginPath();
      g.arc(r + 0.05, h / 2, r * k, 0, TAU);
      g.stroke();
    }
    g.fillStyle = NAVY;
    g.fillRect(0.12, h / 2 - 0.035, 2 * r - 0.14, 0.07);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      disc(g, r + 0.05 + 0.83 * r * Math.cos(a), h / 2 + 0.83 * r * Math.sin(a), 0.028);
    }
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const x = 2 * r + 0.08 + (i / 40) * (w - 2 * r - 0.14);
        g.lineTo(x, h * (0.2 + 0.2 * j) + 0.045 * Math.sin((i / 40) * TAU * 2.5));
      }
      g.stroke();
    }
  }
  /* ---- the north ---- */
  function curtain(g, w, h) {
    const at = (x, n, p) => Math.sin((x / w) * TAU * n + p);
    for (const [y0, dy, tall, c0, c1, c2, p] of [
      [0.75, 0.25, 1.5, '96,120,255', '176,84,235', '176,84,235', 2.1],
      [0.42, 0.24, 1.7, '70,245,160', '60,205,190', '150,96,235', 0],
    ])
      for (let x = 0; x < w; x += 0.025) {
        const y = y0 + dy * at(x, 2, p) + 0.1 * at(x, 5, p * 2),
          // (rays: a fine grain that wanders, and folds that shine more)
          ray = 0.55 + 0.25 * at(x, 37, 3 * at(x, 3, p)) + 0.2 * at(x, 71, 1),
          fold = 0.5 + 0.5 * at(x, 3, p + 1),
          t = tall * (0.45 + 0.35 * fold + 0.2 * ray),
          a = (0.3 + 0.7 * fold) * (0.5 + 0.5 * ray),
          l = g.createLinearGradient(0, y - 0.12, 0, Math.min(h, y + t));
        l.addColorStop(0, `rgba(${c0},0)`);
        l.addColorStop(0.09, `rgba(${c0},${a.toFixed(3)})`);
        l.addColorStop(0.4, `rgba(${c1},${(a * 0.6).toFixed(3)})`);
        l.addColorStop(1, `rgba(${c2},0)`);
        g.fillStyle = l;
        g.fillRect(x, y - 0.12, 0.026, Math.min(h, y + t) - y + 0.12);
      }
  }
  function forest(g, w, h) {
    const r = seeded(66);
    for (const [col, base, n, k] of [
      ['#0d3140', 0.3, 44, 0.9],
      ['#04090f', 0.14, 40, 0.72],
    ]) {
      g.fillStyle = col;
      g.fillRect(0, 0, w, base);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.7 * r()) / n) * w,
          t = k * h * (0.45 + 0.5 * r()),
          b = 0.1 + 0.13 * t;
        for (const d of [-w, 0, w])
          for (let j = 0; j < 4; j++) {
            const y = base - 0.05 + (j / 4) * t,
              q = b * (1 - j * 0.21);
            poly(g, [x + d - q, y, x + d + q, y, x + d, Math.min(h, y + t * 0.42)]);
          }
      }
    }
  }
  /* ---- a town that sleeps ---- */
  function skyline(g, w, h) {
    const r = seeded(24);
    for (const [col, n, lo, hi, share] of [
      ['#2b3a78', 22, 0.65, 1, 0.3],
      ['#070a16', 26, 0.3, 0.68, 0.46],
    ]) {
      let x = 0;
      const wide = Array.from({ length: n }, () => 0.6 + 0.9 * r()),
        sum = wide.reduce((a, b) => a + b, 0);
      for (const q of wide) {
        const b = (q / sum) * w,
          t = h * (lo + (hi - lo) * r() ** 1.4),
          roof = r();
        g.fillStyle = col;
        g.fillRect(x, 0, b + 0.01, t);
        // (a mast, a step, a gable)
        if (roof < 0.25 && t < h - 0.25) g.fillRect(x + b * 0.48, t, 0.03, 0.24);
        else if (roof < 0.5 && t < h - 0.12) g.fillRect(x + b * 0.2, t, b * 0.5, 0.1);
        else if (roof < 0.65 && t < h - 0.2) poly(g, [x, t, x + b, t, x + b / 2, t + 0.18]);
        const nx = Math.max(1, Math.floor((b - 0.06) / 0.135)),
          px = (b - 0.05) / nx;
        for (let i = 0; i < nx; i++)
          for (let y = 0.1; y < t - 0.12; y += 0.17)
            if (r() < share) {
              g.fillStyle = r() < 0.8 ? '#ffce5c' : r() < 0.5 ? '#fff1c0' : '#ff9d4a';
              g.fillRect(x + 0.05 + i * px, y, 0.07, 0.095);
            }
        x += b;
      }
    }
  }
  function crescent(g, w, h) {
    g.fillStyle = '#ffe9ae';
    disc(g, w / 2, h / 2, w / 2 - 0.02);
    g.globalCompositeOperation = 'destination-out';
    disc(g, w * 0.7, h * 0.62, w * 0.4);
    g.globalCompositeOperation = 'source-over';
  }
  /* ---- the map of the world ---- */
  const LAT = [-56, 76];
  /* the open sea: meridians and parallels, a wave here and there */
  function sea(g, w, h) {
    g.strokeStyle = 'rgba(239,226,191,0.34)';
    g.lineWidth = 0.016;
    g.beginPath();
    for (let x = 0.4; x < w; x += 0.8) (g.moveTo(x, 0), g.lineTo(x, h));
    for (let y = 0.52; y < h; y += 0.6) (g.moveTo(0, y), g.lineTo(w, y));
    g.stroke();
    g.strokeStyle = 'rgba(239,226,191,0.6)';
    g.lineWidth = 0.022;
    const r = seeded(17);
    for (let i = 0; i < 14; i++) {
      const x = 0.2 + r() * (w - 0.8),
        y = 0.15 + r() * (h - 0.3);
      g.beginPath();
      for (let j = 0; j <= 16; j++) g.lineTo(x + j * 0.025, y + 0.035 * Math.abs(Math.sin((j / 16) * TAU)));
      g.stroke();
    }
  }
  /* a rose of the winds */
  function rose(g, w) {
    const c = w / 2;
    g.strokeStyle = '#efe2bf';
    g.lineWidth = 0.03;
    for (const r of [0.94, 0.62]) {
      g.beginPath();
      g.arc(c, c, c * r * 0.8, 0, TAU);
      g.stroke();
    }
    for (const [n, off, r] of [
      [4, TAU / 8, 0.62],
      [4, 0, 0.98],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + off,
          p = (l, t) => [c + l * c * Math.cos(a + t), c + l * c * Math.sin(a + t)];
        g.fillStyle = i === 1 && !off ? '#e2582a' : '#efe2bf';
        poly(g, [c, c, ...p(0.2, TAU / 8), ...p(r, 0)]);
        g.fillStyle = i === 1 && !off ? '#a83a18' : '#c4a96a';
        poly(g, [c, c, ...p(r, 0), ...p(0.2, -TAU / 8)]);
      }
  }
  /* a ship under full sail */
  function ship(g) {
    g.fillStyle = '#efe2bf';
    for (const [x, y, w, h] of [
      [0.36, 0.38, 0.3, 0.34],
      [0.4, 0.76, 0.22, 0.26],
      [0.76, 0.38, 0.34, 0.4],
      [0.8, 0.82, 0.25, 0.3],
    ]) {
      g.beginPath();
      g.moveTo(x - w * 0.5, y);
      g.lineTo(x + w * 0.5, y);
      g.quadraticCurveTo(x + w * 0.95, y + h * 0.5, x + w * 0.4, y + h);
      g.lineTo(x - w * 0.4, y + h);
      g.quadraticCurveTo(x, y + h * 0.5, x - w * 0.5, y);
      g.fill();
    }
    poly(g, [1.12, 0.36, 1.42, 0.42, 1.02, 0.9]);
    g.fillStyle = '#c4a96a';
    poly(g, [0.08, 0.38, 0.2, 0.1, 1.04, 0.1, 1.26, 0.34, 1.02, 0.3, 0.3, 0.3]);
    g.fillStyle = '#e2582a';
    poly(g, [0.8, 1.14, 0.8, 1.26, 1.02, 1.2]);
  }
  function world(g, w, h) {
    const at = (la, lo) => [((lo + 180) / 360) * w, ((la - LAT[0]) / (LAT[1] - LAT[0])) * h];
    g.beginPath();
    for (const country of DATA_OUTLINES)
      for (const p of country) {
        let la = 0,
          lo = 0;
        for (let i = 0; i < p.length; i += 2) {
          la += p[i];
          lo += p[i + 1];
          const q = at(la / 100, lo / 100);
          if (i) g.lineTo(...q);
          else g.moveTo(...q);
        }
        g.closePath();
      }
    g.fillStyle = '#efe2bf';
    g.fill();
    g.strokeStyle = 'rgba(120,92,50,0.35)';
    g.lineWidth = 0.008;
    g.stroke();
    // (a way round it, and where one gets off)
    const WAY = [
      [38.7, -9.1],
      [48.8, 2.3],
      [55.7, 37.6],
      [43.2, 76.9],
      [39.9, 116.4],
      [13.7, 100.5],
      [19, 72.8],
      [30, 31.2],
      [-1.3, 36.8],
      [-33.9, 18.4],
    ];
    const WEST = [
      [61.2, -149.9],
      [49.3, -123.1],
      [40.7, -74],
      [19.4, -99.1],
      [-12, -77],
      [-34.6, -58.4],
      [-22.9, -43.2],
    ];
    g.strokeStyle = '#d2491f';
    g.lineWidth = 0.04;
    g.setLineDash([0.11, 0.06]);
    for (const l of [WAY, WEST]) {
      g.beginPath();
      l.forEach((q, i) => (i ? g.lineTo(...at(...q)) : g.moveTo(...at(...q))));
      g.stroke();
    }
    g.setLineDash([]);
    g.fillStyle = '#d2491f';
    for (const q of [...WAY, ...WEST]) disc(g, ...at(...q), 0.05);
  }
  /* ---- greetings from … ---- */
  function greetings(g, w, h) {
    // (the two of them in the middle of the piece, however long the city's name)
    const c = city().toUpperCase(),
      a = 2.9,
      l = Math.min(w - a - 0.35, 0.66 * c.length * h * 0.86),
      x = (w - a - 0.2 - l) / 2;
    g.fillStyle = '#1d7a75';
    text(g, 'Greetings from', x, 0.1, a, h * 0.5, 0.2);
    // (big letters with their shade behind them)
    g.fillStyle = '#7f1f12';
    text(g, c, x + a + 0.2, 0.02, l, h * 0.86);
    g.fillStyle = '#e4532f';
    text(g, c, x + a + 0.15, 0.08, l, h * 0.86);
  }
  /* the city the route begins in (the user, 2026-12-23: not the one it has last stopped in) */
  const city = () => (JOURNEY.route ? WORLD.cities[JOURNEY.route.from].name : 'Far Away');
  /* ---- a river ---- */
  const BEND = (x, w) => 0.62 + 0.2 * Math.sin((x / w) * TAU * 2) + 0.07 * Math.sin((x / w) * TAU * 5 + 1);
  function stream(g, w, h) {
    const half = (x, k) => (0.2 + 0.06 * Math.sin((x / w) * TAU * 3 + 2)) * k,
      band = (col, k, dy = 0) => {
        const l = [];
        for (let i = 0; i <= 200; i++) l.push((i / 200) * w, BEND((i / 200) * w, w) + half((i / 200) * w, 1) * k + dy);
        for (let i = 200; i >= 0; i--) l.push((i / 200) * w, BEND((i / 200) * w, w) - half((i / 200) * w, 1) * k + dy);
        g.fillStyle = col;
        poly(g, l);
      };
    band('#e9dca6', 1.38);
    band('#2f7fb5', 1.1);
    band('#4fa3d1', 0.72, 0.03);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 0.028;
    g.lineCap = 'round';
    const r = seeded(5);
    for (let i = 0; i < 34; i++) {
      const x = 0.3 + r() * (w - 1),
        d = (r() - 0.5) * 0.24,
        l = 0.12 + 0.3 * r();
      g.beginPath();
      for (let j = 0; j <= 6; j++) g.lineTo(x + (j / 6) * l, BEND(x + (j / 6) * l, w) + d);
      g.stroke();
    }
  }
  function reeds(g, w, h) {
    const r = seeded(9);
    g.fillStyle = '#2f5f36';
    under(g, w, x => 0.12 + 0.04 * Math.sin((x / w) * TAU * 3));
    g.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      // (in clumps)
      const x = (0.5 + Math.floor(r() * 6) * (w / 6) + 0.95 * (r() + r() - 1)) % w,
        t = 0.35 + 0.6 * r(),
        lean = (r() - 0.35) * 0.22,
        tail = r() < 0.4;
      for (const d of [-w, 0, w]) {
        g.strokeStyle = r() < 0.5 ? '#2f5f36' : '#47804a';
        g.lineWidth = tail ? 0.025 : 0.045;
        g.beginPath();
        g.moveTo(x + d, 0.05);
        g.quadraticCurveTo(x + d, t * 0.6, x + d + lean, t);
        g.stroke();
        if (tail) {
          g.strokeStyle = '#7a4a24';
          g.lineWidth = 0.075;
          g.beginPath();
          g.moveTo(x + d + lean * 0.75, t - 0.17);
          g.lineTo(x + d + lean * 0.95, t - 0.03);
          g.stroke();
        }
      }
    }
  }
  function heron(g) {
    g.scale(1.3, 1.3);
    g.strokeStyle = '#d98a2b';
    g.lineWidth = 0.04;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0.5, 0);
    g.lineTo(0.52, 0.62);
    g.moveTo(0.62, 0);
    g.lineTo(0.64, 0.34);
    g.lineTo(0.56, 0.62);
    g.stroke();
    // its body, the tail behind; the neck an S; the head, the bill ahead
    g.fillStyle = '#7f95a8';
    g.beginPath();
    g.moveTo(0.02, 0.56);
    g.quadraticCurveTo(0.3, 0.52, 0.62, 0.62);
    g.quadraticCurveTo(0.86, 0.76, 0.76, 0.98);
    g.quadraticCurveTo(0.4, 1.02, 0.02, 0.56);
    g.fill();
    g.fillStyle = '#34475a';
    g.beginPath();
    g.moveTo(0.02, 0.56);
    g.quadraticCurveTo(0.36, 0.6, 0.62, 0.82);
    g.quadraticCurveTo(0.32, 0.86, 0.02, 0.56);
    g.fill();
    g.strokeStyle = '#f4f7f8';
    g.lineWidth = 0.1;
    g.beginPath();
    g.moveTo(0.72, 0.88);
    g.bezierCurveTo(1.02, 1.08, 0.58, 1.24, 0.8, 1.5);
    g.stroke();
    g.fillStyle = '#f4f7f8';
    disc(g, 0.84, 1.52, 0.09);
    g.fillStyle = '#e8a02c';
    poly(g, [0.9, 1.57, 1.28, 1.47, 0.9, 1.47]);
    g.fillStyle = '#26303c';
    poly(g, [0.88, 1.6, 0.6, 1.5, 0.5, 1.4, 0.8, 1.55]);
    disc(g, 0.87, 1.54, 0.018);
  }
  function duck(g) {
    for (const [x, k] of [
      [0.72, 1],
      [0.05, 0.62],
    ]) {
      g.save();
      g.translate(x, 0.02);
      g.scale(k, k);
      g.fillStyle = k === 1 ? '#8a6a4c' : '#e9c65a';
      g.beginPath();
      g.moveTo(0, 0.26);
      g.quadraticCurveTo(0.08, 0, 0.36, 0.01);
      g.quadraticCurveTo(0.62, 0.02, 0.6, 0.2);
      g.quadraticCurveTo(0.3, 0.3, 0, 0.26);
      g.fill();
      g.fillStyle = k === 1 ? '#1f6b46' : '#e9c65a';
      disc(g, 0.57, 0.35, 0.1);
      g.fillRect(0.5, 0.16, 0.12, 0.18);
      if (k === 1) {
        g.fillStyle = '#f4f7f8';
        g.fillRect(0.5, 0.2, 0.12, 0.035);
      }
      g.fillStyle = '#e8902c';
      poly(g, [0.65, 0.39, 0.82, 0.33, 0.65, 0.31]);
      g.restore();
    }
  }

  /* ---------- where it goes ---------- */
  const SETS = {
    moon: {
      glow: 0.16,
      draw: {
        ground: [14, 1.05, ground],
        earth: [2.5, 2.5, earth],
        lander: [1.5, 1.5, lander],
        rover: [1.7, 1.15, rover],
        far: [3.4, 0.34, (g, w, h) => ((g.fillStyle = '#24262c'), text(g, '384 400 KM', 0, 0.02, w, h - 0.04))],
        stars: [
          12,
          1.9,
          (g, w, h) => {
            const r = seeded(11);
            for (let i = 0; i < 70; i++) {
              g.fillStyle = i % 5 ? '#c9d2e2' : '#ffffff';
              disc(g, 0.05 + r() * (w - 0.1), 0.05 + r() * (h - 0.1), 0.012 + 0.018 * r() ** 2);
            }
          },
        ],
      },
      lay(q, loco, i) {
        const out = [
          { k: 'stars', y: q.foot + 0.85, tile: 3.1 * i },
          { k: 'ground', y: q.foot, tile: 5.3 * i },
        ];
        if (loco) {
          // (it stands half risen; the horizon hides its foot)
          const e = spot(q, 2.3, 1.5, q.half * 0.25, { y: q.foot + 1.55, off: 0.1, reach: 0.5 });
          out.splice(1, 0, { k: 'earth', x: e.x - 1.25, y: Math.min(q.foot + 0.35, top(q, e.x) - 2.4) });
          const t = spot(q, 3.4, 0.34, -q.half * 0.5, {
            y: q.foot + 0.3,
            off: 0,
            min: 0.6,
            lo: q.foot + 0.1,
            flat: true,
          });
          out.push({ k: 'far', x: t.x - 1.7 * t.s, y: t.y - 0.17 * t.s, s: t.s, text: true });
        } else if (i % 3 !== 2) {
          const k = i % 3 ? 'lander' : 'rover',
            [w, h] = this.draw[k],
            // (on the near ground, so that it is whole under the windows' sills)
            e = spot(q, w, h, q.half * (i % 2 ? 0.5 : -0.4), { y: q.foot + 0.2 + h / 2, min: 0.5, lo: q.foot + 0.12 });
          out.push({ k, x: e.x - (w * e.s) / 2, y: e.y - (h * e.s) / 2, s: e.s });
        }
        return out;
      },
    },
    express: {
      draw: { word: [7.2, 0.95, express('#f6ecd0')], red: [7.2, 0.95, express('#9c1f26')] },
      lay(q, loco, i) {
        if (!loco && i % 2 === 0) return [];
        // (cream on the red walls; where there is no room there, red on the cream ones)
        let k = 'word',
          e = spot(q, 7.2, 0.95, 0, { on: ['body', 'wall', 'band', 'art1'], min: 0.5, off: 0.01 });
        if (e.bad) ((k = 'red'), (e = spot(q, 7.2, 0.95, 0, { on: ['belt', 'art3'], min: 0.4, off: 0 })));
        // (a bonnet with a handrail along it)
        if (e.bad)
          ((k = 'word'),
            (e = spot(q, 7.2, 0.95, 0, { on: ['body', 'wall', 'band'], min: 0.5, off: 0.02, flat: true })));
        if (e.bad) return [];
        return [{ k, x: e.x - 3.6 * e.s, y: e.y - 0.475 * e.s, s: e.s, text: true }];
      },
    },
    tropics: {
      draw: {
        palm: [2, 2.3, (g, w, h) => palm(g, w, h, '#fff3cf')],
        sun: [2.6, 1.3, sundown],
        sand: [
          10,
          0.42,
          (g, w, h) => {
            g.fillStyle = '#ffdf9a';
            under(g, w, x => h * (0.62 + 0.3 * Math.sin((x / w) * TAU * 2) * Math.sin((x / w) * TAU + 1)));
          },
        ],
      },
      lay(q, loco, i) {
        const y = q.foot + 0.2,
          top = Math.min(1.25, (q.eave - y - 0.05) / 2.3),
          p = (x, s, o) => ({ k: 'palm', x: x - s, y, s, ...o }),
          e = spot(q, 2.4, 2.1, loco ? q.half * 0.1 : q.half * (i % 2 ? -0.8 : 0.8), { off: 0.2 }),
          out = [{ k: 'sand', y: q.foot, tile: 3.7 * i }];
        if (loco)
          out.unshift({ k: 'sun', x: e.x - 1.9, y: q.foot + 0.3, s: 1.1 }, p(e.x - 1.3, top * 0.8), p(e.x + 0.7, top));
        else out.unshift(p(e.x, top), ...(i % 3 ? [p(e.x - 1.4 * Math.sign(e.x || 1), top * 0.7)] : []));
        return out;
      },
    },
    breeze: {
      draw: { waves: [9, 0.95, waves], gulls: [3, 1, gulls], sail: [1.2, 1.4, sail] },
      lay(q, loco, i) {
        const out = [{ k: 'waves', y: q.foot, tile: 2.9 * i }];
        if (loco) {
          const e = spot(q, 3, 0.9, q.half * 0.2, { y: q.eave - 0.8, min: 0.5, off: 0, lo: q.foot + 1 });
          out.push({ k: 'gulls', x: e.x - 1.5 * e.s, y: e.y - 0.5 * e.s, s: e.s });
        } else if (i % 2) {
          const e = spot(q, 1.2, 1.4, q.half * 0.55, { y: q.foot + 1, min: 0.5, lo: q.foot + 0.35 });
          out.push({ k: 'sail', x: e.x - 0.6 * e.s, y: e.y - 0.7 * e.s, s: e.s });
        }
        return out;
      },
    },
    mail: {
      draw: {
        letter: [3.3, 1.25, letter],
        word: [5.6, 0.62, (g, w, h) => ((g.fillStyle = NAVY), text(g, 'NIGHT MAIL', 0, 0.02, w, h - 0.04))],
        edge: [8, 0.24, airmail],
        stamp0: [1.3, 0.92, stamp(PEAKS)],
        stamp1: [1.3, 0.92, stamp(TRAINLET)],
        mark: [2, 0.92, postmark],
      },
      lay(q, loco, i) {
        const y = q.foot + 0.34,
          out = [{ k: 'edge', y: q.foot, tile: 0 }];
        if (loco) {
          const [w, h] = this.draw.letter,
            e = spot(q, w, h, q.half * 0.42, { min: 0.5, lo: y, off: 0.02, reach: 0.55 }),
            t = spot(q, 5.6, 0.62, -q.half * 0.32, {
              min: 0.5,
              lo: y,
              off: 0,
              flat: true,
              clear: [e.x, (w * e.s) / 2 + 0.2],
            });
          out.push({ k: 'letter', x: e.x - (w * e.s) / 2, y: e.y - (h * e.s) / 2, s: e.s });
          if (!t.bad) out.push({ k: 'word', x: t.x - 2.8 * t.s, y: t.y - 0.31 * t.s, s: t.s, text: true });
        } else if (i % 2) out.push(...posted(q, i, y, ['stamp0', 'stamp1'][(i >> 1) % 2]));
        else {
          const t = spot(q, 5.6, 0.62, 0, {
            min: 0.5,
            lo: y,
            off: 0,
            on: ['body', 'wall', 'band', 'art1'],
            flat: true,
          });
          if (!t.bad) out.push({ k: 'word', x: t.x - 2.8 * t.s, y: t.y - 0.31 * t.s, s: t.s, text: true });
        }
        return out;
      },
    },
    postcard: {
      says: () => city(),
      draw: {
        word: [8.4, 0.95, greetings],
        stamp0: [1.3, 0.92, stamp(PEAKS)],
        stamp1: [1.3, 0.92, stamp(ISLE)],
        stamp2: [1.3, 0.92, stamp(TRAINLET)],
        mark: [2, 0.92, postmark],
      },
      lay(q, loco, i) {
        const y = q.foot + 0.12;
        if (!loco) return posted(q, i, y, 'stamp' + (i % 3));
        const e = spot(q, 8.4, 0.95, 0, { min: 0.5, lo: y, off: 0.02, flat: true });
        return [{ k: 'word', x: e.x - 4.2 * e.s, y: e.y - 0.475 * e.s, s: e.s, text: true }];
      },
    },
    aurora: {
      glow: 0.5,
      draw: { curtain: [16, 2.5, curtain], forest: [11, 1, forest] },
      lay: (q, loco, i) => [
        { k: 'curtain', y: q.foot + 0.15, tile: 4.3 * i, s: (q.eave - q.foot - 0.12) / 2.5 },
        { k: 'forest', y: q.foot, tile: 3.1 * i },
      ],
    },
    midnight: {
      glow: 0.75,
      draw: { town: [16, 1.55, skyline], moon: [0.8, 0.8, crescent] },
      lay(q, loco, i) {
        const out = [{ k: 'town', y: q.foot, tile: 4.7 * i }];
        if (loco) {
          const e = spot(q, 0.9, 0.9, q.half * 0.3, { y: q.eave - 0.55, min: 0.6, off: 0, lo: q.foot + 1.1 });
          out.push({ k: 'moon', x: e.x - 0.4 * e.s, y: e.y - 0.4 * e.s, s: e.s });
        }
        return out;
      },
    },
    atlas: {
      // (one world a vehicle, a little drawn out: over and over it was a camouflage)
      draw: { sea: [8, 2.6, sea], world: [8.6, 2.6, world], rose: [1.5, 1.5, rose], ship: [1.5, 1.35, ship] },
      lay(q, loco, i) {
        const s = Math.min(1.45, (q.eave - q.foot - 0.06) / 2.6),
          x = loco ? 0 : q.half * (i % 2 ? 0.3 : -0.3),
          out = [
            { k: 'sea', y: q.foot, tile: 1.6 * i, s },
            { k: 'world', x: x - 4.3 * s, y: q.foot + 0.03, s },
          ],
          put = (k, x0) => {
            const [w, h] = this.draw[k],
              e = spot(q, w, h, x0, { min: 0.5, off: 0.02, clear: [x, 4.1 * s] });
            if (!e.bad) out.push({ k, x: e.x - (w * e.s) / 2, y: e.y - (h * e.s) / 2, s: e.s });
          };
        put(i % 2 ? 'rose' : 'ship', -Math.sign(x || 1) * q.half * 0.7);
        return out;
      },
    },
    river: {
      draw: { stream: [12, 1.1, stream], reeds: [9, 1, reeds], heron: [1.75, 2.2, heron], duck: [1.6, 0.5, duck] },
      lay(q, loco, i) {
        const out = [{ k: 'stream', y: q.foot, tile: 3.7 * i }];
        if (loco) {
          const e = spot(q, 1.75, 2.2, q.half * 0.3, {
            y: q.foot + 1.25,
            min: 0.8,
            off: 0.1,
            reach: 0.6,
            lo: q.foot + 0.1,
          });
          out.push({ k: 'heron', x: e.x - 0.875 * e.s, y: e.y - 1.1 * e.s, s: e.s });
        } else if (i % 2) {
          // (on the water, wherever that is just there)
          const x = q.half * (i % 4 > 1 ? -0.45 : 0.4),
            u = (((x + q.half + ((3.7 * i) % 12)) % 12) + 12) % 12;
          out.push({ k: 'duck', x: x - 0.8, y: q.foot + BEND(u, 12) - 0.08 });
        }
        out.push({ k: 'reeds', y: q.foot, tile: 2.3 * i });
        return out;
      },
    },
    retro: {
      draw: {
        run: [6, 3 * BAR, stripes],
        rise: [4.6, 3 * BAR + 1.15, rise],
        sun: [3, 1.5, rings],
      },
      lay(q, loco, i) {
        const y = q.foot + 0.12;
        if (!loco) {
          const e = spot(q, 2.6, 1.3, q.half * (i % 2 ? 0.75 : -0.75), { y: y + 1.2, off: 0.2 });
          return [{ k: 'run', y, tile: 0 }, ...(i % 2 ? [{ k: 'sun', x: e.x - 1.5, y: y + 3 * BAR + 0.09 }] : [])];
        }
        const x = -q.half * 0.12 - 2.3;
        return [
          { k: 'run', y, tile: 0, to: x + 0.01 },
          { k: 'rise', x, y },
          { k: 'run', y: y + 1.15, tile: 0, from: x + 4.59 },
        ];
      },
    },
  };

  /* a stamp with its postmark, under the windows by one end of a coach */
  function posted(q, i, lo, k) {
    const e = spot(q, 2.9, 0.92, q.half * (i % 2 ? 0.5 : -0.5), { min: 0.5, lo, off: 0 }),
      y = e.y - 0.46 * e.s,
      x = e.x - 1.45 * e.s;
    return [
      { k, x: x + 1.6 * e.s, y, s: e.s },
      { k: 'mark', x, y, s: e.s },
    ];
  }
  /* how high the wall is at x (a bonnet is lower than a cab) */
  function top(q, x) {
    let y = q.eave;
    while (y > q.foot + 1 && !q.at(x, y, 1)) y -= 0.1;
    return y;
  }
  /* the best place for a picture w × h that would be at x (and y): clear of glass and grilles; made smaller, down to
     `min`, until no more than `off` of it is over them. `on`: only over walls of these slots; `lo`: not under this;
     `flat`: on one wall, not from a bonnet onto a cab, but behind a handrail; `reach`: no further from the middle than this share of the half length
     → { x, y: its middle, s: its scale } */
  function spot(
    q,
    w,
    h,
    x0,
    {
      y: y0 = q.foot + 0.8,
      off = 0.03,
      min = 1,
      on = null,
      lo = q.foot + 0.06,
      reach = 1,
      flat = false,
      clear = null,
    } = {}
  ) {
    let best = null;
    for (let s = 1; s >= min - 1e-6; s -= 0.1) {
      const a = w * s,
        b = h * s,
        m = Math.max(0, Math.min(q.half - a / 2 - 0.5, q.half * reach)),
        ni = Math.ceil(a / 0.25),
        nj = Math.ceil(b / 0.2);
      for (let x = -m; x <= m + 1e-6; x += 0.25) {
        // (`clear`: not over what is there already, [its middle, half its length])
        if (clear && Math.abs(x - clear[0]) < clear[1] + a / 2) continue;
        for (let y = lo + b / 2; y <= Math.max(lo + b / 2, q.eave - b / 2); y += 0.1) {
          const o = flat ? (q.at(x, y, 1) || { o: 0 }).o : 0;
          let n = 0,
            bad = 0;
          for (let i = 0; i <= ni; i++)
            for (let j = 0; j <= nj; j++) {
              const px = x + (i / ni - 0.5) * a,
                py = y + (j / nj - 0.5) * b,
                c = q.at(px, py, 1);
              n++;
              if (q.taken.some(t => Math.abs(px - t.x) < t.w / 2 + 0.1 && Math.abs(py - t.y) < t.h / 2 + 0.05)) {
                bad++;
                continue;
              }
              if (flat && c && c.ink >= 0 && !c.slot) continue;
              if (!c || c.ink < 0 || (on && !on.includes(c.slot)) || (flat && Math.abs(c.o - o) > 0.12)) bad++;
            }
          bad = Math.max(0, bad / n - off);
          const cost = 40 * bad + 0.12 * Math.abs(x - x0) + 0.5 * Math.abs(y - y0) + 5 * (1 - s);
          if (!best || cost < best.cost) best = { x, y, s, cost, bad };
        }
      }
      if (best && !best.bad) break;
    }
    return best || { x: x0, y: y0, s: min, bad: 1 };
  }

  /* ---------- on the walls ---------- */
  /* the painted walls of a vehicle's two sides, in the train's frame: { tris: [side, three corners { p: x, y, z; n; b:
     its bone }], foot, eave: from … to where most of its length is wall } */
  const WALL = new Map();
  function walls(v) {
    const f = v.flip ? -1 : 1,
      key = [v.name, v.cargo, f].join('|');
    if (WALL.has(key)) return WALL.get(key);
    const t = v.mesh.userData.tpl,
      P = t.attr.position.array,
      N = t.attr.normal.array,
      kit = t.attr.kit.array,
      I = t.index.array,
      tris = [];
    for (let i = 0; i < I.length; i += 3) {
      const q = I[i];
      if (!WALLS.includes(t.slots[t.slot[q]]) || Math.round(kit[q * 4] % 16) !== KIND.paint) continue;
      const c = [0, 1, 2].map(k => {
          const j = I[i + k];
          return {
            p: [f * P[j * 3], P[j * 3 + 1], f * P[j * 3 + 2]],
            n: [f * N[j * 3], N[j * 3 + 1], f * N[j * 3 + 2]],
            b: Math.floor(kit[j * 4] / 16),
          };
        }),
        [a, b, d] = c.map(e => e.p),
        nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
        ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
        nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (Math.abs(nz) < 0.4 * Math.hypot(nx, ny, nz)) continue;
      tris.push([Math.sign(nz), c]);
    }
    const half = Math.max(t.max[0], -t.min[0]),
      rows = [];
    for (let y = 0.55; y < t.max[1]; y += 0.05) {
      let l = 0;
      for (const [s, c] of tris) {
        if (s < 0) continue;
        const x = [];
        for (let k = 0; k < 3; k++) {
          const a = c[k].p,
            b = c[(k + 1) % 3].p;
          if (a[1] <= y !== b[1] <= y) x.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        if (x.length === 2) l += Math.abs(x[1] - x[0]);
      }
      if (l > half * 0.9) rows.push(y);
    }
    const w = { tris, half, foot: rows[0] ?? 1.2, eave: rows[rows.length - 1] ?? 3.2 };
    WALL.set(key, w);
    return w;
  }
  const mix = (a, b, k) => a + (b - a) * k,
    between = (a, b, k) => ({
      p: a.p.map((v, i) => mix(v, b.p[i], k)),
      n: a.n.map((v, i) => mix(v, b.n[i], k)),
      b: a.b,
    });
  /* a polygon's part where axis `i` is over `at` (s = 1) or under it (−1) */
  function half(l, i, at, s) {
    const out = [];
    for (let k = 0; k < l.length; k++) {
      const a = l[k],
        b = l[(k + 1) % l.length],
        da = s * (a.p[i] - at),
        db = s * (b.p[i] - at);
      if (da >= 0) out.push(a);
      if (da > 0 !== db > 0 && da !== db && da * db < 0) out.push(between(a, b, da / (da - db)));
    }
    return out;
  }
  /* the walls cut to rectangles of pictures [{ k, x, y, w, h, text, x0, x1, y0: no further than; sole: only its lowest
     row }] → a geometry in the
     vehicle's own frame */
  function cut(q, list, f, AREA) {
    const P = [],
      N = [],
      U = [],
      B = [],
      I = [];
    for (const r of list) {
      const [ax, ay, aw, ah] = AREA[r.k],
        x0 = Math.max(r.x, r.x0 ?? -1e9),
        x1 = Math.min(r.x + r.w, r.x1 ?? 1e9),
        y0 = Math.max(r.y, r.y0 ?? -1e9);
      if (x1 <= x0) continue;
      for (const [s, c] of q.tris) {
        if (Math.max(c[0].p[0], c[1].p[0], c[2].p[0]) <= x0 || Math.min(c[0].p[0], c[1].p[0], c[2].p[0]) >= x1)
          continue;
        if (Math.max(c[0].p[1], c[1].p[1], c[2].p[1]) <= y0) continue;
        if (Math.min(c[0].p[1], c[1].p[1], c[2].p[1]) >= r.y + r.h) continue;
        let l = half(c, 0, x0, 1);
        l = half(l, 0, x1, -1);
        l = half(l, 1, y0, 1);
        l = half(l, 1, r.y + r.h, -1);
        if (l.length < 3) continue;
        const i = P.length / 3;
        for (const e of l) {
          const L = Math.hypot(...e.n) || 1,
            n = e.n.map(v => v / L);
          P.push(f * (e.p[0] + n[0] * OFF), e.p[1] + n[1] * OFF, f * (e.p[2] + n[2] * OFF));
          N.push(f * n[0], n[1], f * n[2]);
          let u = (e.p[0] - r.x) / r.w;
          if (r.text && s < 0) u = 1 - u;
          U.push((ax + u * aw) / W, 1 - (ay + (1 - (r.sole ? 0.012 : (e.p[1] - r.y) / r.h)) * ah) / H);
          B.push(e.b);
        }
        for (let k = 2; k < l.length; k++) I.push(i, i + k - 1, i + k);
      }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    o.setAttribute('bone', new THREE.Float32BufferAttribute(B, 1));
    o.setIndex(I);
    return o;
  }
  /* the pictures of a paint on a vehicle, the i-th of the train, as one geometry; `side`: FLAIR.shape of it; `taken`: what
     hangs there [{ x, y, w, h }] (js/flair.js) */
  function geometry(v, i, side, taken, paint) {
    const S = SETS[paint],
      AREA = use(paint).AREA;
    const w = walls(v),
      loco = v.def.kind === 'loco',
      q = { at: (x, y, s) => side.at(x, y, s), half: w.half, foot: w.foot, eave: w.eave, taken },
      list = [];
    for (const p of S.lay(q, loco, i)) {
      const [w0, h0] = S.draw[p.k],
        s = p.s || 1,
        r = { k: p.k, y: p.y, w: w0 * s, h: h0 * s, text: p.text, y0: w.foot };
      if (p.tile === undefined) list.push({ ...r, x: p.x });
      else
        for (let x = -w.half - (p.tile % r.w); x < w.half; x += r.w) {
          const t = { ...r, x, x0: p.from ?? -1e9, x1: p.to ?? 1e9 };
          list.push(t);
          // (what stands on the wall's foot goes on down where the wall does: its lowest row)
          if (p.y <= w.foot) list.push({ ...t, y: w.foot - SOLE, h: SOLE, y0: -1e9, sole: true });
        }
    }
    return cut(w, list, v.flip ? -1 : 1, AREA);
  }

  /* ---------- the canvases and their materials ---------- */
  /* a sheet: the pictures of one paint on a canvas, with a material of its own: { k: the paint, g, tex, mat, glow, AREA:
     where each is on it, said }. A train may wear several paints (the user, 2026-12-23): `tend` lets go of those it wears
     no more, one is kept to be painted over */
  const SHEETS = new Map(),
    spare = [];
  let scene;
  function sheet() {
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }),
      tex = new THREE.CanvasTexture(cv),
      glow = THREE.TSL.uniform(0);
    tex.colorSpace = THREE.NoColorSpace;
    tex.premultiplyAlpha = true;
    tex.anisotropy = 4;
    return { k: '', g: cv.getContext('2d'), tex, mat: material(tex, glow), glow, AREA: {}, said: '' };
  }
  const saysOf = k => (SETS[k].says ? SETS[k].says() : '');
  /* the sheet of a paint; null: it has no pictures */
  function use(k) {
    if (!SETS[k] || !scene) return null;
    let q = SHEETS.get(k);
    if (q) return q;
    q = spare.pop() || sheet();
    SHEETS.set(k, q);
    q.k = k;
    draw(q);
    return q;
  }
  function draw(q) {
    const { k, g } = q,
      D = SETS[k].draw;
    q.said = saysOf(k);
    q.AREA = {};
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    let x = GAP,
      y = GAP,
      row = 0;
    for (const p of Object.keys(D).sort((a, b) => D[b][1] - D[a][1])) {
      const [w, h, fn] = D[p],
        [pw, ph] = [Math.round(w * PX), Math.round(h * PX)];
      if (x + pw + GAP > W) ((x = GAP), (y += row + GAP), (row = 0));
      q.AREA[p] = [x, y, pw, ph];
      g.save();
      g.beginPath();
      g.rect(x, y, pw, ph);
      g.clip();
      g.setTransform(pw / w, 0, 0, -ph / h, x, y + ph);
      fn(g, w, h);
      g.restore();
      // (its first and last columns go on into the gap: no line where one is laid beside another)
      for (const [a, b] of [
        [x, x - GAP / 2],
        [x + pw - 1, x + pw],
      ])
        g.drawImage(g.canvas, a, y, 1, ph, b, y, GAP / 2, ph);
      x += pw + GAP;
      row = Math.max(row, ph);
    }
    q.glow.value = SETS[k].glow || 0;
    q.tex.needsUpdate = true;
  }
  /* only these are worn now */
  function tend(keys) {
    for (const [k, q] of SHEETS) {
      if (keys.has(k)) continue;
      SHEETS.delete(k);
      if (!spare.length) spare.push(q);
      else {
        q.tex.dispose();
        q.mat.dispose();
      }
    }
  }
  /* what is written on one is another now (Postcard's city): painted anew */
  function tick() {
    for (const [k, q] of SHEETS) if (q.said !== saysOf(k)) draw(q);
  }
  function material(tex, glow) {
    const T3 = THREE.TSL,
      { Fn, attribute, referenceBuffer, texture, vec3, vec4, int, max, min, mix, pow, step } = T3,
      { normalize, positionLocal, normalLocal, positionWorld, normalWorld, cameraPosition, diffuseColor } = T3,
      m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 0.55, metalness: 0 }),
      B = referenceBuffer('userData.kitB', 'mat4', KIT.NB);
    // (a door moves: its part of the picture with it, js/kit.js)
    m.positionNode = Fn(() => {
      const M = B.element(int(attribute('bone', 'float').add(0.5)));
      normalLocal.assign(normalize(M.mul(vec4(normalLocal, 0)).xyz.add(vec3(0, 1e-7, 0))));
      return M.mul(vec4(positionLocal, 1)).xyz;
    })();
    // (the canvas comes in with its alpha multiplied in, so that no dark edge is mixed in from what is empty)
    const t = texture(tex),
      raw = min(t.rgb.div(max(t.a, 0.004)), vec3(1));
    m.colorNode = mix(raw.div(12.92), pow(raw.add(0.055).div(1.055), vec3(2.4)), step(vec3(0.04045), raw));
    m.opacityNode = t.a;
    m.emissiveNode = Fn(() => {
      const V = normalize(cameraPosition.sub(positionWorld));
      return diffuseColor.rgb.mul(LAMPS.shine(positionWorld, normalWorld, V).d.add(KIT.U.night.mul(glow)));
    })();
    return m;
  }
  /* a mesh of a geometry, to hang on a vehicle's own (its bones are the vehicle's), with the sheet of paint `k` */
  function mesh(o, v, k) {
    const m = new THREE.Mesh(o, use(k).mat);
    m.receiveShadow = true;
    m.userData.kitB = v ? v.mesh.userData.kitB : new Float32Array(16 * KIT.NB);
    m.userData.from = o;
    return m;
  }
  function init(sc) {
    scene = sc;
    // (for the warm-up)
    const q = sheet(),
      p = (x, y) => ({ p: [x, y, 0], n: [0, 0, 1], b: 0 }),
      o = cut({ tris: [[1, [p(0, 1), p(1, 1), p(0, 2)]]] }, [{ k: 'x', x: 0, y: 1, w: 1, h: 1 }], 1, {
        x: [0, 0, 8, 8],
      }),
      m = new THREE.Mesh(o, q.mat);
    m.receiveShadow = true;
    m.userData.kitB = new Float32Array(16 * KIT.NB);
    m.visible = false;
    scene.add(m);
    spare.push(q);
  }
  return {
    init,
    use,
    tend,
    tick,
    says: k => (SHEETS.has(k) ? SHEETS.get(k).said : ''),
    geometry,
    mesh,
    has: k => !!SETS[k],
    SETS,
    SHEETS,
    // (for the sets of other files: js/art-lands.js)
    PEN: { poly, disc, under, top, WALLS },
    walls,
  };
})();
