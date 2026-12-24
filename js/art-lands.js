'use strict';
/* The pictures of the paints in the manner of a country (stage 11, part 9): nine more sets of js/art.js (`ART.SETS`; what
   a set is: the header there). Each is built alike, so that it sits on whatever vehicle there is:
   - a frieze along the foot, under the windows, and a narrow one under the eave, both laid on over and over;
   - one great picture on a locomotive (`hero`), and one a vehicle elsewhere (`put`): as big as there is room for clear of
     the windows — on a coach under them, on a closed wagon over most of its wall.
   Clear shapes first: from the wallpaper's distance a metre is some 25 px. All of it is drawn here, from no model. */
(() => {
  const { poly, disc, under, top, WALLS } = ART.PEN,
    TAU = Math.PI * 2;

  /* ---------- a brush ---------- */
  /* a smooth line through points [x, y, x, y, …] (Catmull–Rom) → points, n to a stretch */
  function smooth(l, shut = false, n = 8) {
    const m = l.length / 2,
      p = i => (shut ? (i + m) % m : Math.max(0, Math.min(m - 1, i))),
      out = [];
    for (let i = 0; i < (shut ? m : m - 1); i++) {
      const q = [-1, 0, 1, 2].map(d => p(i + d));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        for (const a of [0, 1]) {
          const [b, c, d, e] = q.map(j => l[j * 2 + a]);
          out.push(
            0.5 * (2 * c + (d - b) * t + (2 * b - 5 * c + 4 * d - e) * t * t + (3 * c - b - 3 * d + e) * t ** 3)
          );
        }
      }
    }
    if (!shut) out.push(l[l.length - 2], l[l.length - 1]);
    return out;
  }
  const trace = (g, l, shut) => {
      g.beginPath();
      for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]);
      if (shut) g.closePath();
    },
    /* a shape with a soft outline */
    blob = (g, l, col, rim, wide = 0.03) => {
      trace(g, smooth(l, true), true);
      if (col) ((g.fillStyle = col), g.fill());
      if (rim) ((g.strokeStyle = rim), (g.lineWidth = wide), (g.lineJoin = 'round'), g.stroke());
    },
    line = (g, l, col, wide, soft = true) => {
      trace(g, soft ? smooth(l) : l);
      g.strokeStyle = col;
      g.lineWidth = wide;
      g.lineCap = g.lineJoin = 'round';
      g.stroke();
    };
  /* a stroke of a brush along points: `wide(t)` its half width, 0 … 1 along it → what it runs through [x, y, nx, ny, t] */
  function brush(g, l, wide, col, soft = true) {
    const s = soft ? smooth(l) : l,
      n = s.length / 2,
      row = [];
    let len = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1),
        dx = s[b * 2] - s[a * 2],
        dy = s[b * 2 + 1] - s[a * 2 + 1],
        d = Math.hypot(dx, dy) || 1;
      if (i) len += Math.hypot(s[i * 2] - s[i * 2 - 2], s[i * 2 + 1] - s[i * 2 - 1]);
      row.push([s[i * 2], s[i * 2 + 1], -dy / d, dx / d, len]);
    }
    for (const q of row) q[4] /= len || 1;
    if (col) {
      const L = [],
        R = [];
      for (const [x, y, nx, ny, t] of row) {
        const w = wide(t);
        L.push(x + nx * w, y + ny * w);
        R.unshift([x - nx * w, y - ny * w]);
      }
      g.fillStyle = col;
      poly(g, [...L, ...R.flat()]);
    }
    return row;
  }
  /* pointed at both ends; from `a` to `b`; round at its far end */
  const leaf = w => t => w * Math.sin(Math.PI * Math.min(1, t) ** 0.8),
    thin = (a, b) => t => a + (b - a) * t,
    blunt =
      (w, k = 6) =>
      t =>
        w * Math.min(1, Math.sqrt(Math.max(0, (1 - t) * k)));
  /* a curl: it comes in at angle `a` on a circle r round (x, y) and winds inwards, `turn` turns (− the other way round) */
  function curl(x, y, r, a, turn, inner = 0.2) {
    const l = [],
      n = Math.ceil(Math.abs(turn) * 12);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        q = r * (1 - (1 - inner) * t ** 0.85),
        b = a + turn * TAU * t;
      l.push(x + q * Math.cos(b), y + q * Math.sin(b));
    }
    return l;
  }
  /* drawn at (x, y), s times as big, turned by a; `flip`: mirrored */
  function at(g, x, y, s, a, fn, flip) {
    g.save();
    g.translate(x, y);
    g.rotate(a || 0);
    g.scale(flip ? -s : s, s);
    fn(g);
    g.restore();
  }
  /* what is laid end to end: drawn over its own ends as well */
  const round = (g, w, fn) => {
    for (const d of [-w, 0, w]) at(g, d, 0, 1, 0, fn);
  };
  const bar = (g, w, y, h, col) => ((g.fillStyle = col), g.fillRect(-0.02, y, w + 0.04, h));
  const ring = (g, x, y, r, col, wide) => {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.stroke();
  };
  /* mirrored: a list of points with its x's turned over */
  const turned = (l, s) => l.map((v, i) => (i % 2 ? v : v * s));
  /* rings of petals from the outside in: [how many, how far out, how big, colour, the colour of its rim, turned by] */
  function bloom(g, x, y, r, rings, heart) {
    for (const [n, far, big, col, rim, off = 0] of rings)
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * TAU + 0.3,
          px = x + far * r * Math.cos(a),
          py = y + far * r * Math.sin(a);
        if (rim) ((g.fillStyle = rim), disc(g, px, py, big * r));
        g.fillStyle = col;
        disc(g, px - 0.1 * big * r * Math.cos(a), py - 0.1 * big * r * Math.sin(a), big * r * (rim ? 0.8 : 1));
      }
    if (heart) ((g.fillStyle = heart), disc(g, x, y, r * 0.2));
  }

  /* ---------- Khokhloma ---------- */
  const GOLD = '#edb93c',
    RED = '#d8291c',
    COAL = '#15100e';
  function strawberry(g) {
    blob(g, [0, -0.24, 0.17, -0.06, 0.2, 0.12, 0.08, 0.2, -0.08, 0.2, -0.2, 0.12, -0.17, -0.06], RED, GOLD);
    g.fillStyle = GOLD;
    for (const [x, y] of [
      [-0.09, 0.08],
      [0.03, 0.1],
      [0.11, 0.03],
      [-0.03, 0],
      [-0.08, -0.07],
      [0.05, -0.08],
      [0, -0.16],
    ])
      disc(g, x, y, 0.018);
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
      const s = Math.sin(a),
        c = Math.cos(a);
      brush(g, [0, 0.17, 0.12 * s, 0.17 + 0.1 * c, 0.22 * s, 0.2 + 0.05 * c], leaf(0.035), '#5f8f3a');
    }
  }
  const berries = (g, x, y, r) => {
    for (const [dx, dy] of [
      [0, 1.05],
      [-0.95, -0.55],
      [0.95, -0.55],
    ]) {
      g.fillStyle = GOLD;
      disc(g, x + dx * r, y + dy * r, r * 1.12);
      g.fillStyle = RED;
      disc(g, x + dx * r, y + dy * r, r * 0.88);
      g.fillStyle = '#ffd9a0';
      disc(g, x + (dx - 0.3) * r, y + (dy + 0.3) * r, r * 0.2);
    }
  };
  /* a golden leaf of three lobes, its ribs red */
  function lobed(g) {
    for (const [a, l, w] of [
      [0.85, 0.3, 0.075],
      [-0.85, 0.3, 0.075],
      [0, 0.44, 0.1],
    ]) {
      const c = Math.cos(a),
        s = Math.sin(a);
      brush(g, [0, 0, 0.5 * l * c, 0.5 * l * s, l * c, l * s], leaf(w), GOLD);
      line(g, [0.03 * c, 0.03 * s, 0.7 * l * c, 0.7 * l * s], RED, 0.022);
    }
  }
  /* blades of grass along one side of a stroke's stretch */
  const blades = (g, row, side, from, to, n, len, cols) => {
    for (let i = 0; i < n; i++) {
      const [x, y, nx, ny] = row[Math.round((from + ((to - from) * i) / Math.max(1, n - 1)) * (row.length - 1))],
        tx = ny,
        ty = -nx,
        l = len * (0.8 + 0.2 * ((i * 7) % 3)),
        p = (a, b) => [x + (a * nx * side + b * tx) * l, y + (a * ny * side + b * ty) * l];
      brush(g, [x, y, ...p(0.5, 0.35), ...p(0.75, 1)], leaf(0.036), cols[i % cols.length]);
    }
  };
  function scroll(g, w, h) {
    bar(g, w, 0, h, COAL);
    const n = 8,
      L = w / n,
      mid = 0.49,
      stem = [];
    for (let i = -4; i <= n * 4 + 4; i++) stem.push((i / 4) * L, mid + 0.2 * Math.sin((i / 4) * Math.PI));
    const row = brush(g, stem, () => 0.028, GOLD);
    // (each belly of the stem holds a curl with a fruit in it)
    round(g, w, g => {
      for (let i = 0; i < n; i++) {
        const up = i % 2 ? 1 : -1,
          x = (i + 0.56) * L,
          y = mid + up * 0.1,
          r = brush(g, curl(x, y, 0.27, up * -1.95, up * 0.8, 0.6), thin(0.032, 0.018), GOLD);
        blades(g, r, -up, 0.12, 0.55, 3, 0.17, [RED, GOLD]);
        if (i % 4 === 0) at(g, x, y - 0.02, 0.88, 0, strawberry);
        else if (i % 4 === 1) berries(g, x, y, 0.095);
        else if (i % 4 === 2) at(g, x, y, 0.88, 0.35, strawberry);
        else bloom(g, x, y, 0.2, [[6, 0.62, 0.42, RED, GOLD]], GOLD);
        // (a leaf on the stem's other side)
        at(g, (i + 0.98) * L, mid - up * 0.02, 0.68, -up * 1.15, lobed);
      }
    });
    blades(g, row, 1, 0.12, 0.9, 16, 0.17, [GOLD, RED]);
    for (const y of [0, h - 0.07]) bar(g, w, y, 0.07, GOLD);
    bar(g, w, h - 0.115, 0.022, RED);
    bar(g, w, 0.093, 0.022, RED);
  }
  /* a border: a golden wave with a berry in each hollow */
  function berrywave(g, w, h) {
    bar(g, w, 0, h, COAL);
    const l = [];
    for (let i = -1; i <= 65; i++) l.push((i / 64) * w, h / 2 + h * 0.2 * Math.sin((i / 64) * TAU * 8));
    brush(g, l, () => 0.022, GOLD);
    g.fillStyle = RED;
    for (let i = 0; i < 16; i++) disc(g, ((i + 0.5) / 16) * w, h / 2 + (i % 2 ? 1 : -1) * h * 0.14, 0.058);
    bar(g, w, 0, 0.045, GOLD);
    bar(g, w, h - 0.045, 0.045, GOLD);
  }
  /* the bird of the tales: gold and red, its tail all curls: 6.9 × 2.25 */
  function firebird(g) {
    // (the tail: feathers that end in a curl round an eye)
    for (const [l, r, dir, col] of [
      [[4.15, 1.0, 3.3, 1.55, 2.3, 1.95, 1.35, 1.72], 0.3, 1, GOLD],
      [[4.1, 0.95, 3.2, 1.2, 2.1, 1.38, 0.9, 0.98], 0.34, 1, RED],
      [[4.1, 0.9, 3.2, 0.82, 2.4, 0.86, 1.75, 0.62], 0.3, 1, GOLD],
      [[4.15, 0.82, 3.6, 0.42, 3.1, 0.3, 2.65, 0.36], 0.22, -1, RED],
    ]) {
      const n = l.length,
        ex = l[n - 2],
        ey = l[n - 1],
        cy = ey - dir * r,
        c = curl(ex, cy, r, (dir * Math.PI) / 2, dir * 0.9, 0.42),
        row = brush(g, [...l, ...c.slice(2)], t => 0.075 - 0.05 * t + 0.03 * Math.sin(Math.PI * t), col);
      blades(g, row, 1, 0.1, 0.46, 5, 0.32, col === GOLD ? [RED, GOLD] : [GOLD, RED]);
      blades(g, row, -1, 0.14, 0.42, 4, 0.28, [GOLD, RED]);
      for (const [k, q] of [
        [0.62, COAL],
        [0.5, GOLD],
        [0.36, RED],
        [0.15, GOLD],
      ]) {
        g.fillStyle = q;
        disc(g, ex, cy, r * k);
      }
    }
    // a wing, lifted
    for (const [i, col] of [RED, GOLD, RED, GOLD, RED].entries())
      brush(g, [4.72, 0.95, 4.4 - 0.1 * i, 1.3 - 0.06 * i, 4.2 - 0.17 * i, 1.98 - 0.22 * i], leaf(0.1), col);
    // its body, breast ahead, the neck up
    blob(
      g,
      [
        3.75, 0.98, 4.2, 1.18, 4.62, 1.22, 4.86, 1.5, 4.98, 1.8, 5.22, 1.86, 5.34, 1.68, 5.28, 1.4, 5.28, 1.05, 5.02,
        0.68, 4.6, 0.56, 4.15, 0.7,
      ],
      GOLD
    );
    for (const [x, y] of [
      [5.05, 0.92],
      [5.1, 1.12],
      [4.9, 0.8],
      [4.9, 1.02],
      [5.02, 1.34],
      [5.12, 1.52],
    ]) {
      g.strokeStyle = RED;
      g.lineWidth = 0.035;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(x, y, 0.085, -1.5, 1.2);
      g.stroke();
    }
    blob(g, [4.85, 1.1, 4.62, 1.18, 4.42, 1.06, 4.4, 0.86, 4.6, 0.76, 4.82, 0.86], RED, COAL);
    g.fillStyle = GOLD;
    disc(g, 4.62, 0.97, 0.07);
    // head: crest, eye, bill
    for (const [a, b] of [
      [0.1, 0.34],
      [-0.08, 0.36],
      [-0.26, 0.3],
    ]) {
      line(g, [5.14, 1.82, 5.14 + a * 0.6, 1.95, 5.14 + a, 1.82 + b], GOLD, 0.03);
      g.fillStyle = RED;
      disc(g, 5.14 + a, 1.82 + b, 0.05);
    }
    g.fillStyle = RED;
    poly(g, [5.3, 1.78, 5.58, 1.66, 5.31, 1.62]);
    g.fillStyle = COAL;
    disc(g, 5.18, 1.72, 0.04);
    // legs, and the sprig it stands on
    line(g, [4.72, 0.58, 4.68, 0.2], RED, 0.05);
    line(g, [4.92, 0.62, 4.94, 0.22], RED, 0.05);
    const s = brush(g, [3.4, 0.12, 4.2, 0.2, 5, 0.22, 5.8, 0.2, 6.3, 0.42, 6.5, 0.85], thin(0.05, 0.025), GOLD);
    blades(g, s, 1, 0.55, 0.95, 4, 0.26, [GOLD, RED]);
    blades(g, s, -1, 0.1, 0.9, 6, 0.2, [RED, GOLD]);
    at(g, 6.52, 1.12, 1.25, 0.2, strawberry);
    at(g, 6.0, 0.72, 0.95, -0.35, strawberry);
    at(g, 5.7, 0.24, 0.9, 1.5, lobed);
  }

  /* a great scroll with its fruit, to either side of the bird: 4.9 × 2.1 */
  function spray(g) {
    const stem = brush(
      g,
      [0.1, 0.3, 0.9, 0.36, 1.6, 0.86, 2.3, 1.4, 3.1, 1.42, 3.8, 0.9, 4.75, 0.7],
      () => 0.045,
      GOLD
    );
    blades(g, stem, 1, 0.08, 0.3, 4, 0.3, [GOLD, RED]);
    blades(g, stem, -1, 0.6, 0.98, 5, 0.3, [RED, GOLD]);
    for (const [x, y, q, a, turn] of [
      [1.1, 1.18, 0.62, -0.9, 1.15],
      [2.75, 0.66, 0.56, 1.75, -1.1],
      [4.05, 1.42, 0.42, -1.7, 1.05],
    ]) {
      const c = brush(g, curl(x, y, q, a, turn, 0.5), thin(0.05, 0.026), GOLD);
      blades(g, c, turn > 0 ? -1 : 1, 0.1, 0.72, 7, 0.27, [RED, GOLD]);
    }
    at(g, 1.1, 1.18, 1.5, 0.1, strawberry);
    bloom(g, 2.75, 0.66, 0.3, [[7, 0.64, 0.38, RED, GOLD]], GOLD);
    berries(g, 4.05, 1.4, 0.13);
    at(g, 0.5, 0.42, 1.1, 1.9, lobed);
    at(g, 1.95, 1.26, 1.15, 1.5, lobed);
    at(g, 3.4, 1.3, 1.1, 0.6, lobed);
    at(g, 3.5, 0.98, 1.05, -1.9, lobed);
    at(g, 1.75, 0.8, 1, -0.9, lobed);
  }

  /* ---------- Wave and Blossom ---------- */
  const INDIGO = '#1f3f78',
    MID = '#3f74ac',
    PALE = '#a9cbe0',
    FOAM = '#fbf8ee';
  /* a wave about to break, going to the right: 0 … 1 high, from x = −1.5 to 1.35 */
  function breaker(g) {
    const back = [-1.5, 0, -1.15, 0.1, -0.78, 0.36, -0.42, 0.74, 0.02, 0.97, 0.42, 0.93, 0.7, 0.72, 0.76, 0.52],
      belly = [0.62, 0.62, 0.42, 0.68, 0.22, 0.58, 0.14, 0.38, 0.26, 0.17, 0.62, 0.05, 1.35, 0];
    g.fillStyle = INDIGO;
    poly(g, [...smooth(back), ...smooth(belly)]);
    // (the water drawn up its back, line after line)
    for (const [i, k] of [0.86, 0.7, 0.54, 0.38].entries()) {
      const l = [];
      for (const [x, y] of [
        [-1.12, 0.02],
        [-0.7, 0.3],
        [-0.36, 0.64],
        [0.04, 0.84],
        [0.36, 0.82],
      ])
        l.push(0.12 + (x - 0.12) * k + 0.1 * (1 - k), 0.02 + (y - 0.02) * (k + 0.06));
      brush(g, l, leaf(0.034), i % 2 ? PALE : MID);
    }
    // the crest's foam and its claws, an inked line round them
    for (const [d, col] of [
      [0.03, INDIGO],
      [0, FOAM],
    ]) {
      const crest = brush(g, back.slice(4), t => d + 0.02 + 0.05 * Math.sin(Math.PI * t ** 0.7), col);
      for (let i = 0; i < 15; i++) {
        const [x, y, nx, ny] = crest[Math.round((0.28 + (i / 14) * 0.72) * (crest.length - 1))];
        disc(g, x - nx * 0.05, y - ny * 0.05, d + 0.05 + 0.015 * ((i * 5) % 3));
      }
      for (const [x, y, dx, dy] of [
        [0.76, 0.6, 0.22, -0.2],
        [0.78, 0.7, 0.32, -0.08],
        [0.7, 0.55, 0.06, -0.24],
        [0.58, 0.62, -0.04, -0.2],
        [0.44, 0.68, -0.05, -0.17],
        [0.68, 0.8, 0.3, 0.06],
      ])
        brush(
          g,
          [x, y, x + dx * 0.75, y + dy * 0.45, x + dx, y + dy, x + dx * 0.9, y + dy - 0.07],
          t => d + 0.056 - 0.04 * t,
          col
        );
      for (const [x, y, r] of [
        [1.2, 0.68, 0.032],
        [1.12, 0.46, 0.038],
        [0.92, 0.28, 0.03],
        [0.94, 0.98, 0.034],
        [1.27, 0.86, 0.026],
      ])
        disc(g, x, y, r + d * 0.7);
    }
  }
  /* water in front: a swell with its lines */
  const swell = (g, w) => {
    const n = 6,
      ph = 0.8,
      f = x => 0.17 + 0.05 * Math.sin((x / w) * TAU * n + ph + 0.5 * Math.sin((x / w) * TAU * n + ph));
    g.fillStyle = FOAM;
    under(g, w, x => f(x) + 0.045);
    g.fillStyle = MID;
    under(g, w, f);
    g.strokeStyle = PALE;
    g.lineWidth = 0.028;
    for (const d of [0.09, 0.18]) {
      g.beginPath();
      for (let i = 0; i <= 160; i++) g.lineTo((i / 160) * w, f((i / 160) * w) - d);
      g.stroke();
    }
  };
  function surf(g, w) {
    round(g, w, g => {
      for (const [x, s] of [
        [0.35, 0.6],
        [2.7, 0.72],
        [5.6, 0.58],
        [8.1, 0.7],
        [1.55, 0.9],
        [4.3, 0.8],
        [6.9, 0.91],
        [9.5, 0.78],
      ])
        at(g, x, 0.06, s, 0, breaker);
    });
  }
  const PINK = '#f2a3b8',
    ROSE = '#d9567e';
  const blossom = (g, x, y, r, a = 0) => {
    for (let i = 0; i < 5; i++)
      at(g, x, y, r, a + (i / 5) * TAU, g =>
        blob(
          g,
          [0, 0.05, 0.3, 0.42, 0.34, 0.82, 0.1, 1, 0, 0.88, -0.1, 1, -0.34, 0.82, -0.3, 0.42],
          PINK,
          '#fff4f4',
          0.09
        )
      );
    g.fillStyle = ROSE;
    disc(g, x, y, r * 0.24);
    for (let i = 0; i < 5; i++) {
      const b = a + ((i + 0.5) / 5) * TAU;
      disc(g, x + 0.42 * r * Math.cos(b), y + 0.42 * r * Math.sin(b), r * 0.07);
    }
  };
  /* a branch that comes in over the windows: 5.2 × 1.45 */
  function branch(g) {
    const bark = '#4a2f2a';
    brush(g, [-0.1, 0.92, 0.8, 1.08, 1.7, 0.98, 2.6, 1.12, 3.6, 0.92, 4.4, 1.0, 5.1, 0.8], thin(0.09, 0.018), bark);
    for (const l of [
      [0.9, 1.06, 1.3, 0.72, 1.85, 0.6, 2.2, 0.36],
      [2.5, 1.1, 2.95, 0.8, 3.3, 0.68, 3.55, 0.42],
      [1.9, 1.0, 2.2, 1.24, 2.5, 1.32],
      [3.8, 0.92, 4.1, 0.68, 4.4, 0.62],
    ])
      brush(g, l, thin(0.045, 0.014), bark);
    for (const [x, y, r, a] of [
      [0.62, 1.12, 0.19, 0],
      [1.24, 0.82, 0.22, 0.5],
      [1.72, 0.6, 0.2, 0.2],
      [2.16, 0.38, 0.17, 0.9],
      [2.06, 1.1, 0.21, 0.3],
      [2.72, 1.12, 0.22, 0.8],
      [3.0, 0.76, 0.19, 0.1],
      [3.5, 0.48, 0.18, 0.6],
      [3.66, 0.98, 0.21, 0.4],
      [4.36, 0.66, 0.17, 0],
      [4.6, 1.0, 0.17, 0.7],
      [0.2, 0.86, 0.17, 0.2],
    ])
      blossom(g, x, y, r, a);
    g.fillStyle = ROSE;
    for (const [x, y] of [
      [2.5, 1.33],
      [5.1, 0.8],
      [4.9, 0.94],
      [2.42, 0.28],
      [3.3, 0.36],
      [1.5, 1.14],
      [4.1, 0.56],
    ])
      disc(g, x, y, 0.055);
  }
  function petals(g, w, h) {
    const r = seeded(31);
    for (let i = 0; i < 26; i++) {
      const x = 0.2 + r() * (w - 0.4),
        y = 0.12 + r() * (h - 0.24);
      at(g, x, y, 0.07 + 0.05 * r(), r() * TAU, g =>
        blob(g, [0, -1, 0.62, -0.1, 0.42, 0.85, 0, 0.6, -0.42, 0.85, -0.62, -0.1], i % 3 ? '#efa0b6' : '#e07a98')
      );
    }
  }
  /* the great wave of a locomotive, the sun low behind it: 7.6 × 2.2 */
  function greatwave(g) {
    g.fillStyle = '#d8452f';
    disc(g, 6.2, 1.34, 0.74);
    at(g, 6.3, 0.05, 0.8, 0, breaker);
    at(g, 1.55, 0.05, 1.1, 0, breaker);
    at(g, 3.55, 0, 2.1, 0, breaker);
  }

  /* ---------- Palace ---------- */
  const STONE = '#cf7f68',
    IVORY = '#f8ecd2',
    GILT = '#dba435',
    TURQ = '#158f8c';
  /* the way of a cusped arch round x: a wide, its foot at y0, springing at ys, h high, n foils a side */
  function arch(g, x, a, y0, ys, h, n = 3) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const b = (i / n) * (Math.PI / 2);
      p.push([-(a / 2) * Math.cos(b) ** 0.9, ys + (h - ys) * (i === n ? 1 : 0.9 * Math.sin(b))]);
    }
    const l = [
      ...p,
      ...p
        .slice(0, n)
        .map(([u, v]) => [-u, v])
        .reverse(),
    ];
    g.beginPath();
    g.moveTo(x - a / 2, y0);
    g.lineTo(x + l[0][0], l[0][1]);
    for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1],
        [bx, by] = l[i];
      // (a foil: out from the middle of the arch)
      let nx = -(by - ay),
        ny = bx - ax;
      if (ny < 0) ((nx = -nx), (ny = -ny));
      g.quadraticCurveTo(x + (ax + bx) / 2 + 0.55 * nx, (ay + by) / 2 + 0.55 * ny, x + bx, by);
    }
    g.lineTo(x + a / 2, y0);
    g.closePath();
  }
  /* a flower set in the stone, as if of cut gems */
  const inlay = (g, x, y, k, i) => {
    const c = [
      ['#c23a2e', '#e8b04a'],
      ['#1f5fa8', '#e8b04a'],
      ['#d06a1c', '#8f1f3a'],
    ][i % 3];
    at(g, x, y, k, 0, g => {
      line(g, [0, 0, 0.02, 0.26, 0, 0.44], '#2f7a4a', 0.045);
      for (const s of [-1, 1]) {
        brush(g, [0, 0.03, 0.14 * s, 0.12, 0.24 * s, 0.32], leaf(0.05), '#2f7a4a');
        brush(g, [0, 0.16, 0.1 * s, 0.24, 0.13 * s, 0.4], leaf(0.036), '#2f7a4a');
      }
      for (let j = 0; j < 5; j++) {
        const a = Math.PI / 2 + (j - 2) * 0.62,
          p = r => [r * Math.cos(a), 0.44 + r * Math.sin(a)];
        brush(g, [...p(0), ...p(0.13), ...p(0.25)], leaf(0.075), c[0]);
      }
      g.fillStyle = c[1];
      disc(g, 0, 0.46, 0.06);
    });
  };
  function arcade(g, w, h) {
    bar(g, w, 0, h, STONE);
    const n = 9,
      L = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * L;
      arch(g, x, L - 0.13, 0.1, 0.42, 0.85);
      g.fillStyle = IVORY;
      g.fill();
      g.strokeStyle = GILT;
      g.lineWidth = 0.035;
      g.stroke();
      inlay(g, x, 0.13, 0.86, i);
    }
    g.fillStyle = IVORY;
    for (let i = 0; i <= n; i++) disc(g, i * L, 0.76, 0.05);
    bar(g, w, 0, 0.1, TURQ);
    bar(g, w, 0.075, 0.03, GILT);
    bar(g, w, h - 0.07, 0.07, TURQ);
    bar(g, w, h - 0.085, 0.025, GILT);
  }
  /* pointed leaves hanging from a golden line */
  function merlons(g, w, h) {
    bar(g, w, 0, h, IVORY);
    const n = 24,
      L = w / n;
    for (let i = 0; i < n; i++)
      at(g, (i + 0.5) * L, h - 0.06, 1, 0, g =>
        blob(
          g,
          [0, -h + 0.13, 0.06, -h * 0.5, 0.12, -0.03, 0, 0.02, -0.12, -0.03, -0.06, -h * 0.5],
          i % 2 ? TURQ : '#c2543c'
        )
      );
    bar(g, w, h - 0.07, 0.07, GILT);
    bar(g, w, 0, 0.05, GILT);
  }
  /* an elephant in state dress: 2.75 × 2.15 */
  function elephant(g) {
    const HIDE = '#8f8a92',
      FAR = '#6f6a74',
      SILK = '#b7262c';
    const leg = (x, col) => {
      g.fillStyle = col;
      poly(g, [x, 0, x + 0.3, 0, x + 0.31, 0.9, x - 0.02, 0.9]);
      g.fillStyle = GILT;
      g.fillRect(x - 0.01, 0.16, 0.32, 0.065);
    };
    leg(0.7, FAR);
    leg(1.24, FAR);
    line(g, [0.4, 1.2, 0.22, 0.95, 0.2, 0.66], HIDE, 0.045);
    blob(g, [0.33, 0.95, 0.46, 1.3, 0.95, 1.48, 1.4, 1.46, 1.8, 1.4, 1.9, 0.95, 1.62, 0.64, 1.1, 0.6, 0.6, 0.62], HIDE);
    leg(0.4, HIDE);
    leg(1.52, HIDE);
    // (the trunk lifted, a flower in it)
    brush(g, [2.05, 1.25, 2.24, 1.0, 2.28, 0.7, 2.36, 0.46, 2.54, 0.44, 2.6, 0.62], thin(0.15, 0.045), HIDE);
    blob(g, [1.62, 1.1, 1.68, 1.45, 1.9, 1.62, 2.12, 1.52, 2.22, 1.25, 2.12, 0.98, 1.85, 0.9], HIDE);
    bloom(g, 2.6, 0.72, 0.11, [[5, 0.6, 0.45, '#e8742c']], GILT);
    brush(g, [2.06, 1.02, 2.26, 0.84, 2.46, 0.9], thin(0.05, 0.012), '#fffaf0');
    blob(g, [1.58, 1.36, 1.76, 1.44, 1.92, 1.26, 1.88, 1.0, 1.72, 0.84, 1.58, 1.0], '#a49fa8', FAR);
    g.fillStyle = '#241c22';
    disc(g, 2.06, 1.27, 0.032);
    // the cloth over its brow, and over its back
    blob(g, [1.84, 1.6, 2.0, 1.62, 2.16, 1.5, 2.19, 1.38, 2.04, 1.36, 1.9, 1.46], SILK, GILT, 0.035);
    g.fillStyle = SILK;
    g.beginPath();
    g.moveTo(0.56, 1.42);
    g.quadraticCurveTo(1, 1.53, 1.5, 1.46);
    g.lineTo(1.54, 0.78);
    for (let i = 4; i > 0; i--) g.quadraticCurveTo(0.55 + (i - 0.5) * 0.2475, 0.62, 0.55 + (i - 1) * 0.2475, 0.78);
    g.closePath();
    g.fill();
    g.strokeStyle = GILT;
    g.lineWidth = 0.055;
    g.stroke();
    g.fillStyle = TURQ;
    disc(g, 1.05, 1.08, 0.23);
    ring(g, 1.05, 1.08, 0.23, GILT, 0.045);
    bloom(g, 1.05, 1.08, 0.165, [[6, 0.58, 0.4, IVORY]], GILT);
    // the howdah
    g.fillStyle = GILT;
    poly(g, [0.66, 1.46, 1.42, 1.46, 1.48, 1.7, 0.6, 1.7]);
    g.fillStyle = SILK;
    g.fillRect(0.72, 1.53, 0.64, 0.08);
    g.fillStyle = GILT;
    for (const x of [0.66, 1.0, 1.36]) g.fillRect(x, 1.68, 0.05, 0.22);
    g.fillStyle = TURQ;
    g.beginPath();
    g.moveTo(0.56, 1.88);
    g.quadraticCurveTo(0.7, 2.06, 1.04, 2.1);
    g.quadraticCurveTo(1.38, 2.06, 1.52, 1.88);
    g.fill();
    g.fillStyle = GILT;
    g.fillRect(0.54, 1.85, 1.0, 0.055);
    disc(g, 1.04, 2.1, 0.045);
  }
  /* it stands under an arch of its own; k: how big */
  const inState = k => (g, w, h) => {
    g.fillStyle = STONE;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = GILT;
    g.lineWidth = 0.05;
    g.strokeRect(0.05, 0.05, w - 0.1, h - 0.1);
    arch(g, w / 2, w - 0.24, 0.1, h * 0.56, h - 0.09, 5);
    g.fillStyle = IVORY;
    g.fill();
    g.strokeStyle = TURQ;
    g.lineWidth = 0.05;
    g.stroke();
    if (k > 0.5) for (const s of [0.11, 0.89]) inlay(g, w * s, 0.12, h * 0.42, 1);
    at(g, w / 2 - 1.38 * k, 0.12, k, 0, elephant);
  };

  /* ---------- Art Deco ---------- */
  const NIGHT = '#101d3c',
    BRASS = '#dcae4e',
    CREAM = '#f3e8cc';
  /* a fan of rays, r high and twice as wide */
  function fan(g, x, y, r, n = 7) {
    const half = k => {
      g.beginPath();
      g.arc(x, y, k, 0, Math.PI);
    };
    g.fillStyle = NIGHT;
    half(r);
    g.fill();
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI,
        d = 0.32 * (Math.PI / n),
        p = (k, b) => [x + k * r * Math.cos(b), y + k * r * Math.sin(b)];
      g.fillStyle = i % 2 ? CREAM : BRASS;
      poly(g, [...p(0.24, a), ...p(0.84, a - d), ...p(0.89, a), ...p(0.84, a + d)]);
    }
    g.fillStyle = BRASS;
    half(r * 0.17);
    g.fill();
    g.strokeStyle = BRASS;
    g.lineWidth = 0.045;
    half(r - 0.022);
    g.stroke();
  }
  function fans(g, w, h) {
    bar(g, w, 0, h, NIGHT);
    const n = 8,
      L = w / n;
    for (let i = 0; i <= n; i++) fan(g, i * L, 0.24, L / 2 + 0.02);
    // (steps between them)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * L;
      for (const [k, t] of [
        [0.2, 0.44],
        [0.12, 0.56],
        [0.045, 0.7],
      ]) {
        g.fillStyle = NIGHT;
        g.fillRect(x - k - 0.035, 0.24, 2 * k + 0.07, t - 0.24 + 0.035);
        g.fillStyle = BRASS;
        g.fillRect(x - k, 0.24, 2 * k, t - 0.24);
        g.fillStyle = NIGHT;
        g.fillRect(x - k + 0.03, 0.24, 2 * k - 0.06, t - 0.27);
      }
      g.fillStyle = CREAM;
      g.fillRect(x - 0.018, 0.24, 0.036, 0.5);
    }
    bar(g, w, 0.17, 0.05, BRASS);
    bar(g, w, 0.09, 0.035, BRASS);
    bar(g, w, 0.03, 0.02, BRASS);
    bar(g, w, h - 0.05, 0.05, BRASS);
  }
  /* chevrons under the eave */
  function chevrons(g, w, h) {
    bar(g, w, 0, h, NIGHT);
    const n = 20,
      L = w / n,
      t = h - 0.05;
    for (let i = 0; i < n; i++) {
      const x = i * L;
      g.fillStyle = i % 2 ? CREAM : BRASS;
      poly(g, [x + 0.03, t, x + L / 2, 0.07, x + L - 0.03, t, x + L - 0.12, t, x + L / 2, 0.17, x + 0.12, t]);
    }
    bar(g, w, h - 0.045, 0.045, BRASS);
    bar(g, w, 0, 0.035, BRASS);
  }
  /* the sun behind a stepped skyline of rays; bars run out of it to both sides: 7.8 × 2.2 */
  function sunburst(g, w, h) {
    const c = w / 2,
      n = 23;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        // (the lower two run on: `lines`; the upper two end in a step)
        const y = 0.06 + i * 0.15,
          a = Math.max(0.8, (y + 0.16) * 2.35),
          b = i < 2 ? c : c - 0.2 - (i - 2) * 0.8;
        g.fillStyle = i % 2 ? CREAM : BRASS;
        g.fillRect(s > 0 ? c + a : c - b, y, b - a, 0.07);
        if (i > 1) g.fillRect(s > 0 ? c + b - 0.07 : c - b, y - 0.12, 0.07, 0.19);
      }
    for (let i = 3; i < n - 3; i++) {
      const a = ((i + 0.5) / n) * Math.PI,
        far = Math.abs(i - (n - 1) / 2),
        // (its rays are cut to steps: two alike, then lower)
        lim = h - 0.05 - 0.27 * Math.floor((far + 0.5) / 2),
        d = 0.34 * (Math.PI / n),
        p = (k, b) => [c + k * Math.cos(b), k * Math.sin(b)],
        r = Math.min(lim / Math.sin(a), 2.45);
      g.fillStyle = i % 2 ? BRASS : CREAM;
      poly(g, [...p(0.74, a - d), ...p(r, a - d * 0.8), ...p(r + 0.05, a), ...p(r, a + d * 0.8), ...p(0.74, a + d)]);
    }
    for (const [r, col] of [
      [0.66, BRASS],
      [0.55, NIGHT],
      [0.49, BRASS],
    ]) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(c, 0, r, 0, Math.PI);
      g.fill();
    }
  }
  const lines = (g, w) => {
    bar(g, w, 0.06, 0.07, BRASS);
    bar(g, w, 0.21, 0.07, CREAM);
  };
  /* a fountain frozen in gold, on a dark panel with stepped corners: 2.2 × 0.95 */
  function fountain(g, w, h) {
    const k = 0.1,
      b = 0.04,
      c = w / 2,
      water = '#8fd0cf';
    for (const [e, col] of [
      [0, BRASS],
      [b, NIGHT],
    ]) {
      g.fillStyle = col;
      for (const i of [0, 1, 2]) g.fillRect(i * k + e, e, w - 2 * i * k - 2 * e, h - (2 - i) * k - 2 * e);
    }
    for (const s of [-1, 1])
      for (const [far, up, col] of [
        [0.27, 0.84, CREAM],
        [0.54, 0.74, water],
        [0.82, 0.58, CREAM],
      ]) {
        const l = [];
        for (let i = 0; i <= 10; i++) {
          const t = (i / 10) * Math.PI;
          l.push(c + s * (far / 2) * (1 - Math.cos(t)), 0.24 + (up - 0.24) * Math.sin(t) ** 0.8);
        }
        // (it curls in where it falls)
        l.push(c + s * (far + 0.02), 0.2, c + s * (far - 0.03), 0.19, c + s * (far - 0.05), 0.23);
        line(g, l, col, 0.05);
      }
    g.fillStyle = BRASS;
    g.fillRect(c - 0.03, 0.2, 0.06, 0.66);
    for (const [a, y, d] of [
      [0.16, 0.24, 0.05],
      [0.5, 0.15, 0.06],
      [0.95, 0.07, 0.06],
    ])
      g.fillRect(c - a, y, 2 * a, d);
  }

  /* ---------- Route ---------- */
  /* a table mountain: its flat top from a to b, its foot spread out, `t` high */
  function mesa(g, a, b, t, y0, [lit, dark, cap]) {
    const s = 0.24 * t,
      out = 0.5 * t,
      m = lerp(a, b, 0.68),
      y = k => y0 + t * k,
      right = [b, y(1), b + 0.05, y(0.5), b + s, y(0.42), b + s + out, y0];
    g.fillStyle = lit;
    poly(g, [a - s - out, y0, a - s, y(0.42), a - 0.05, y(0.5), a, y(1), ...right]);
    // (the side away from the light, and gullies)
    g.fillStyle = dark;
    poly(g, [m, y(1), ...right, m + 0.12, y0, m + 0.05, y(0.5)]);
    for (const k of [0.22, 0.45]) {
      const x = lerp(a, b, k);
      poly(g, [x, y(0.86), x + 0.05, y(0.86), x + 0.09, y(0.46), x - 0.02, y(0.46)]);
    }
    g.fillStyle = cap;
    poly(g, [a, y(1), b, y(1), b + 0.012, y(0.89), a - 0.012, y(0.89)]);
  }
  const cactus = (g, x, y, k) =>
    at(g, x, y, k, 0, g => {
      const col = '#1f6b52';
      line(g, [0, 0, 0, 1], col, 0.2, false);
      line(g, [0, 0.38, -0.3, 0.4, -0.32, 0.74], col, 0.14);
      line(g, [0, 0.5, 0.28, 0.52, 0.3, 0.88], col, 0.14);
    });
  function desert(g, w) {
    round(g, w, g => {
      const FARC = ['#e9a06c', '#d98a5e', '#f2b886'],
        NEAR = ['#d4552e', '#a33a24', '#ef8a4c'];
      for (const [a, b, t, c] of [
        [0.4, 1.5, 0.62, FARC],
        [6.2, 7.6, 0.55, FARC],
        [10.6, 11.2, 0.7, FARC],
        [2.6, 4.7, 0.92, NEAR],
        [5.1, 5.4, 0.82, NEAR],
        [8.6, 9.8, 1.0, NEAR],
        [12.2, 13.1, 0.76, NEAR],
      ])
        mesa(g, a, b, t, 0.44, c);
    });
    g.fillStyle = '#edb173';
    under(g, w, x => 0.52 + 0.045 * Math.sin((x / w) * TAU * 3) + 0.02 * Math.sin((x / w) * TAU * 7 + 1));
    g.fillStyle = '#d98a4e';
    under(g, w, x => 0.43 + 0.025 * Math.sin((x / w) * TAU * 4 + 2));
    for (const [x, k] of [
      [1.9, 0.52],
      [7.9, 0.42],
      [11.6, 0.5],
      [6.0, 0.34],
    ])
      cactus(g, x, 0.45, k);
    // the road: two lanes and the line between them
    bar(g, w, 0, 0.37, '#2c2d33');
    bar(g, w, 0.335, 0.03, '#f4efe2');
    bar(g, w, 0.025, 0.03, '#f4efe2');
    g.fillStyle = '#ffc62e';
    for (let x = 0.2; x < w; x += 1) g.fillRect(x, 0.15, 0.6, 0.065);
  }
  /* a star as they are nailed to barns, each point folded along its middle; a, b: its two sides */
  function star(g, x, y, r, [a, b, rim]) {
    const p = (k, i) => {
        const t = Math.PI / 2 + (i * Math.PI) / 5;
        return [x + k * Math.cos(t), y + k * Math.sin(t)];
      },
      q = r * (rim ? 0.8 : 1);
    if (rim) {
      g.fillStyle = rim;
      poly(g, Array.from({ length: 10 }, (_, i) => p(i % 2 ? r * 0.46 : r, i)).flat());
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? a : b;
      poly(g, [x, y, ...p(i % 2 ? q * 0.42 : q, i), ...p(i % 2 ? q : q * 0.42, i + 1)]);
    }
  }
  /* letters bent of glass tubes: how wide, then each stroke in a box 1 high */
  const TUBES = {
    R: [0.62, [0, 0, 0, 1, 0.34, 1, 0.56, 0.92, 0.6, 0.74, 0.54, 0.56, 0.34, 0.48, 0, 0.48], [0.32, 0.48, 0.62, 0]],
    O: [0.72, [0.36, 0, 0.1, 0.12, 0, 0.5, 0.1, 0.88, 0.36, 1, 0.62, 0.88, 0.72, 0.5, 0.62, 0.12, 0.36, 0]],
    U: [0.64, [0, 1, 0, 0.34, 0.08, 0.1, 0.32, 0, 0.56, 0.1, 0.64, 0.34, 0.64, 1]],
    T: [0.62, [0, 1, 0.62, 1], [0.31, 1, 0.31, 0]],
    E: [0.52, [0.52, 1, 0, 1, 0, 0, 0.52, 0], [0, 0.5, 0.42, 0.5]],
  };
  function neon(g, s, x, y, w, h, coats) {
    const L = [...s].map(c => TUBES[c]),
      gap = 0.26,
      kx = w / (L.reduce((a, l) => a + l[0], 0) + gap * (L.length - 1));
    for (const [col, wide] of coats) {
      let u = x;
      for (const l of L) {
        for (const q of l.slice(1))
          line(
            g,
            q.map((v, j) => (j % 2 ? y + v * h : u + v * kx)),
            col,
            wide,
            false
          );
        u += (l[0] + gap) * kx;
      }
    }
  }
  /* the sign by the road: an arrow that points ahead, bulbs along it: 7 × 2 */
  function sign(g) {
    const body = [0.35, 0.42, 5.35, 0.42, 5.35, 0.12, 6.75, 1.0, 5.35, 1.88, 5.35, 1.58, 0.35, 1.58];
    g.lineJoin = 'round';
    for (const [col, wide] of [
      ['#f7ead0', 0.22],
      ['#c2321f', 0.09],
    ]) {
      g.fillStyle = g.strokeStyle = col;
      g.lineWidth = wide;
      trace(g, body, true);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#1b2333';
    poly(g, [0.55, 0.6, 5.52, 0.6, 5.52, 0.42, 6.42, 1.0, 5.52, 1.58, 5.52, 1.4, 0.55, 1.4]);
    g.fillStyle = '#ffd75a';
    for (let i = 0; i < body.length; i += 2) {
      const [ax, ay, bx, by] = [0, 1, 2, 3].map(k => body[(i + k) % body.length]),
        n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 0.24));
      for (let j = 0; j < n; j++)
        disc(g, 3.55 + (lerp(ax, bx, j / n) - 3.55) * 0.978, 1 + (lerp(ay, by, j / n) - 1) * 0.87, 0.055);
    }
    neon(g, 'ROUTE', 1.5, 0.74, 3.75, 0.52, [
      ['#ff4a3a', 0.17],
      ['#fff1d2', 0.085],
    ]);
    star(g, 0.72, 1.16, 0.72, ['#ffd75a', '#f0a81e', '#c2321f']);
  }
  const bigstar = (g, w, h) => {
    for (const [r, col] of [
      [w / 2 - 0.01, '#f7ead0'],
      [w / 2 - 0.07, '#c2321f'],
    ]) {
      g.fillStyle = col;
      disc(g, w / 2, h / 2, r);
    }
    star(g, w / 2, h / 2 - 0.02, w / 2 - 0.1, ['#fff6e0', '#ffd27a']);
  };

  /* ---------- Steppe Ornament ---------- */
  const DEEP = '#0c6fa6',
    SUN = '#f7c62f';
  /* ram's horns: a stem that parts in two curls, a smaller pair at its foot; 1 high */
  function horns(g, col) {
    for (const s of [-1, 1]) {
      const l = [
        0, 0.02, 0.012, 0.36, 0.09, 0.68, 0.3, 0.84, 0.52, 0.72, 0.56, 0.5, 0.42, 0.38, 0.29, 0.47, 0.33, 0.58,
      ];
      brush(g, turned(l, s), t => 0.058 + 0.016 * Math.sin(Math.PI * t), col);
      brush(g, turned([0, 0.05, 0.14, 0.2, 0.32, 0.2, 0.38, 0.08, 0.29, 0.02], s), () => 0.048, col);
    }
    g.fillStyle = col;
    poly(g, [0, 0.78, 0.085, 0.9, 0, 1.02, -0.085, 0.9]);
  }
  function felt(g, w, h) {
    bar(g, w, 0, h, DEEP);
    const n = 6,
      L = w / n,
      k = h - 0.2;
    round(g, w, g => {
      for (let i = 0; i < n; i++) {
        at(g, (i + 0.5) * L, 0.1, k, 0, g => horns(g, SUN));
        // (white ones hang between them)
        at(g, i * L, h - 0.1, k, Math.PI, g => horns(g, '#ffffff'));
      }
    });
    for (const y of [0, h - 0.075]) bar(g, w, y, 0.075, SUN);
  }
  /* small horns in a row */
  function crook(g, w, h) {
    bar(g, w, 0, h, DEEP);
    const n = 12,
      L = w / n;
    round(g, w, g => {
      for (let i = 0; i < n; i++) {
        at(g, (i + 0.5) * L, h - 0.045, h - 0.1, Math.PI, g => horns(g, SUN));
        g.fillStyle = '#ffffff';
        poly(g, [i * L, 0.06, i * L + 0.07, h / 2, i * L, h - 0.06, i * L - 0.07, h / 2]);
      }
    });
    bar(g, w, 0, 0.035, SUN);
    bar(g, w, h - 0.045, 0.045, SUN);
  }
  /* a steppe eagle that glides before the sun: 3.9 × 1.62 */
  function eagle(g, w) {
    const c = w / 2,
      BROWN = '#6b3d1c',
      DARK = '#43240f',
      TAN = '#d59a45',
      GLOW = '#fff3c4',
      sx = c - 0.5,
      sy = 0.93;
    // (the sun: horns for rays)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      at(g, sx + 0.52 * Math.cos(a), sy + 0.52 * Math.sin(a), 1, a - Math.PI / 2, g =>
        brush(g, [0, 0, 0.02, 0.1, 0.09, 0.17], thin(0.055, 0.012), GLOW)
      );
    }
    g.fillStyle = GLOW;
    disc(g, sx, sy, 0.54);
    g.fillStyle = SUN;
    disc(g, sx, sy, 0.47);
    const wing = g => {
      // its fingers, then the feathers along the wing's back, then what covers them
      for (const [x, y] of [
        [1.9, 0.62],
        [1.93, 0.42],
        [1.86, 0.22],
        [1.72, 0.04],
        [1.54, -0.08],
      ])
        brush(g, [0.92, 0.36, (0.92 + x) / 2 + 0.05, (0.42 + y) / 2 + 0.08, x, y], blunt(0.078), DARK);
      for (const [i, [x, y]] of [
        [1.34, -0.14],
        [1.14, -0.17],
        [0.94, -0.18],
        [0.74, -0.18],
        [0.54, -0.17],
        [0.34, -0.15],
      ].entries())
        brush(g, [x * 0.84, 0.4 - 0.02 * i, x * 0.95, 0.12, x, y], blunt(0.1), i % 2 ? BROWN : DARK);
      blob(
        g,
        [0.02, 0.34, 0.3, 0.5, 0.75, 0.64, 1.1, 0.64, 1.3, 0.5, 1.1, 0.38, 0.75, 0.26, 0.3, 0.16, 0.02, 0.08],
        BROWN
      );
      brush(g, [0.12, 0.2, 0.5, 0.3, 0.9, 0.42, 1.22, 0.48], leaf(0.05), TAN);
      brush(g, [0.1, 0.36, 0.4, 0.5, 0.8, 0.62, 1.14, 0.62], leaf(0.026), GLOW);
    };
    at(g, c + 0.05, 0.62, 1, 0, wing);
    at(g, c - 0.05, 0.62, 1, 0, wing, true);
    for (const a of [-0.42, 0.42, -0.2, 0.2, 0])
      brush(
        g,
        [c, 0.52, c + 0.3 * Math.sin(a), 0.3, c + 0.56 * Math.sin(a), 0.52 - 0.5 * Math.cos(a)],
        blunt(0.07),
        Math.abs(a) > 0.3 ? DARK : BROWN
      );
    blob(
      g,
      [0, 0.42, 0.16, 0.6, 0.17, 0.9, 0.1, 1.12, -0.1, 1.12, -0.17, 0.9, -0.16, 0.6].map((v, i) => (i % 2 ? v : c + v)),
      BROWN
    );
    for (const y of [0.66, 0.8, 0.94]) line(g, [c - 0.08, y + 0.03, c, y - 0.02, c + 0.08, y + 0.03], TAN, 0.032);
    // its head looks ahead
    blob(g, [c - 0.12, 1.08, c - 0.1, 1.26, c + 0.04, 1.34, c + 0.18, 1.28, c + 0.2, 1.16, c + 0.1, 1.04], '#f0d9a4');
    blob(g, [c + 0.16, 1.28, c + 0.3, 1.27, c + 0.36, 1.15, c + 0.33, 1.09, c + 0.26, 1.16, c + 0.17, 1.15], '#e8921c');
    g.fillStyle = DARK;
    disc(g, c + 0.1, 1.22, 0.032);
  }

  /* … on a shield of sky: 2.3 × 0.95 */
  function seal(g, w, h) {
    for (const [d, col] of [
      [0, SUN],
      [0.045, '#ffffff'],
      [0.075, '#4db9e6'],
    ]) {
      g.fillStyle = col;
      poly(g, [
        d,
        h / 2,
        0.22 + d * 0.4,
        d,
        w - 0.22 - d * 0.4,
        d,
        w - d,
        h / 2,
        w - 0.22 - d * 0.4,
        h - d,
        0.22 + d * 0.4,
        h - d,
      ]);
    }
    at(g, w / 2 - 1.95 * 0.51, 0.07, 0.51, 0, g => eagle(g, 3.9));
  }

  /* ---------- Porcelain ---------- */
  const COBALT = '#17399a',
    WASH = '#5f8bd8',
    FAINT = '#b9cff0',
    WHITE = '#fbfcfd';
  const peony = (g, x, y, r) => {
    bloom(g, x, y, r, [
      [8, 0.68, 0.36, WASH, COBALT],
      [7, 0.46, 0.34, FAINT, COBALT, 0.5],
      [5, 0.24, 0.27, WHITE, COBALT],
    ]);
    g.fillStyle = COBALT;
    disc(g, x, y, r * 0.13);
  };
  const frond = (g, l) => {
    brush(g, l, leaf(0.095), COBALT);
    brush(g, l, leaf(0.05), WASH);
  };
  /* the running key */
  const meander = (g, w, y, h, n) => {
    const L = w / n,
      k = L / 6;
    for (let i = 0; i < n; i++) {
      const x = i * L,
        p = [0, 0, 0, 1, 5, 1, 5, 0.34, 2.4, 0.34, 2.4, 0.66];
      line(
        g,
        p.map((v, j) => (j % 2 ? y + v * h : x + v * k)),
        COBALT,
        0.042,
        false
      );
      line(g, [x, y, x + L, y], COBALT, 0.042, false);
    }
  };
  function peonies(g, w) {
    const n = 4,
      L = w / n,
      mid = 0.63;
    round(g, w, g => {
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * L,
          s = i % 2 ? 1 : -1;
        brush(
          g,
          [x - L / 2, mid, x - 0.3, mid + 0.16 * s, x + 0.35, mid - 0.14 * s, x + L / 2, mid],
          () => 0.022,
          COBALT
        );
        for (const [a, b] of [
          [-0.62, 1],
          [-0.5, -1],
          [0.6, 1],
          [0.52, -1],
        ])
          frond(g, [
            x + a * 0.6,
            mid + b * 0.05,
            x + a * 1.05,
            mid + b * 0.2,
            x + a * 1.05 + Math.sign(a) * 0.3,
            mid + b * 0.2,
          ]);
        for (const e of [-1, 1])
          brush(
            g,
            curl(x + e * L * 0.5, mid + 0.14 * e, 0.14, (-e * Math.PI) / 2, 0.8, 0.3),
            thin(0.026, 0.018),
            COBALT
          );
        peony(g, x, mid, 0.3);
      }
    });
    bar(g, w, 0, 0.05, COBALT);
    meander(g, w, 0.095, 0.15, 24);
    bar(g, w, 0.285, 0.022, COBALT);
  }
  /* heads of clouds in a row under the eave */
  function collar(g, w, h) {
    const n = 12,
      L = w / n,
      y = h - 0.09;
    for (let i = 0; i < n; i++)
      for (const [col, k] of [
        [COBALT, 1],
        [FAINT, 0.5],
      ]) {
        const x = (i + 0.5) * L;
        g.fillStyle = col;
        disc(g, x - L * 0.26, y - 0.03, 0.11 * k);
        disc(g, x + L * 0.26, y - 0.03, 0.11 * k);
        disc(g, x, y - 0.1, 0.125 * k);
      }
    bar(g, w, h - 0.09, 0.09, COBALT);
    bar(g, w, h - 0.06, 0.018, WHITE);
  }
  /* a cloud: three curls and a tail behind */
  const cloud = (g, x, y, s) =>
    at(g, x, y, s, 0, g => {
      brush(g, [-1.15, -0.1, -0.7, -0.16, -0.2, -0.08, 0.5, -0.12, 0.9, -0.05], leaf(0.07), WASH);
      for (const [a, b, r, d] of [
        [-0.32, 0.1, 0.17, 1],
        [0.02, 0.2, 0.22, 1],
        [0.38, 0.08, 0.17, -1],
      ]) {
        g.fillStyle = FAINT;
        disc(g, a, b, r);
        brush(g, curl(a, b, r, d > 0 ? -2.4 : -0.7, -d * 1.25, 0.25), thin(0.035, 0.024), COBALT);
      }
    });
  /* a dragon along the whole of a locomotive, after a flaming pearl: 9.2 × 2.2 */
  function dragon(g) {
    for (const [x, y, s] of [
      [1.75, 1.7, 0.85],
      [4.85, 1.85, 0.7],
      [3.55, 0.3, 0.75],
      [6.2, 0.32, 0.8],
      [0.95, 0.35, 0.6],
    ])
      cloud(g, x, y, s);
    const spine = [
        0.45, 1.5, 0.95, 0.95, 1.7, 0.66, 2.5, 0.85, 3.05, 1.35, 3.75, 1.6, 4.45, 1.3, 4.95, 0.82, 5.65, 0.68, 6.3, 1.0,
        6.7, 1.42, 7.25, 1.55,
      ],
      wide = t =>
        0.03 + 0.23 * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.03)) ** 0.8 * (t > 0.85 ? 1 - (t - 0.85) * 1.1 : 1),
      row = brush(g, spine, wide),
      on = t => row[Math.round(t * (row.length - 1))];
    const limb = (t, l, back) => {
      const [x, y] = on(t),
        p = l.map((v, i) => (i % 2 ? y : x) + v),
        ex = p[p.length - 2],
        ey = p[p.length - 1],
        toe = (r, a) => [ex + r * Math.cos(a + back), ey + r * Math.sin(a + back)];
      brush(g, p, thin(0.15, 0.065), COBALT);
      brush(g, p, thin(0.11, 0.035), WASH);
      for (const a of [-1, -0.45, 0.1, 0.65])
        brush(g, [ex, ey, ...toe(0.16, a), ...toe(0.27, a - 0.35)], thin(0.045, 0.008), COBALT);
    };
    // (legs on the far side)
    limb(0.36, [0, 0, 0.3, 0.32, 0.62, 0.3], 0.5);
    limb(0.8, [0, 0, 0.35, -0.3, 0.75, -0.3], -0.2);
    // the crest along its back
    for (let i = 3; i < row.length - 6; i += 2) {
      const [x, y, nx, ny, t] = row[i],
        w = wide(t),
        l = 0.09 + 0.1 * Math.min(1, w * 5),
        p = (a, b) => [x + nx * a - ny * b, y + ny * a + nx * b];
      brush(g, [...p(w * 0.8, 0), ...p(w + l * 0.6, 0.03), ...p(w + l, 0.14)], thin(0.05, 0.008), COBALT);
    }
    // its tail
    for (const [a, b] of [
      [-0.38, 0.42],
      [-0.12, 0.52],
      [-0.42, 0.16],
      [0.1, 0.4],
    ])
      brush(g, [0.47, 1.45, 0.47 + a * 0.45, 1.5 + b * 0.6, 0.47 + a, 1.5 + b], leaf(0.055), COBALT);
    brush(g, spine, t => wide(t) + 0.035, COBALT);
    brush(g, spine, wide, WASH);
    // belly and scales
    const low = row.map(([x, y, nx, ny, t]) => [x - nx * wide(t) * 0.66, y - ny * wide(t) * 0.66]).flat();
    brush(g, low, t => wide(t) * 0.33, WHITE, false);
    for (let i = 1; i < row.length - 1; i++) {
      const [x, y, nx, ny, t] = row[i],
        w = wide(t),
        a = Math.atan2(-nx, ny);
      if (w < 0.1) continue;
      if (i % 2) line(g, [x - nx * w * 0.36, y - ny * w * 0.36, x - nx * w, y - ny * w], COBALT, 0.022, false);
      g.strokeStyle = COBALT;
      g.lineWidth = 0.024;
      for (const k of i % 2 ? [0.05, 0.62] : [0.34, 0.86]) {
        g.beginPath();
        g.arc(x + nx * w * k, y + ny * w * k, 0.062, a + Math.PI - 1.5, a + Math.PI + 1.5);
        g.stroke();
      }
    }
    limb(0.28, [0, -0.05, -0.05, -0.35, 0.32, -0.42], -0.3);
    limb(0.86, [0.02, 0, 0.42, 0.32, 0.72, 0.14], 0.1);
    // the head: mane, horns, jaws, a whisker
    at(g, 7.28, 1.5, 1.12, 0.02, g => {
      for (const [a, b, c, d] of [
        [-0.3, 0.42, -0.62, 0.5],
        [-0.36, 0.2, -0.72, 0.22],
        [-0.3, 0, -0.68, -0.08],
        [-0.22, -0.18, -0.5, -0.36],
        [-0.06, -0.28, -0.22, -0.52],
      ])
        brush(g, [0.05, 0.06, a, b, c, d], leaf(0.075), COBALT);
      brush(g, [0.08, 0.26, -0.12, 0.44, -0.42, 0.46, -0.6, 0.6], thin(0.05, 0.014), COBALT);
      brush(g, [0.18, 0.3, 0.04, 0.5, -0.2, 0.56, -0.34, 0.68], thin(0.045, 0.012), COBALT);
      blob(
        g,
        [0.02, -0.08, 0.3, -0.11, 0.56, -0.13, 0.72, -0.04, 0.7, -0.2, 0.42, -0.3, 0.12, -0.28, -0.1, -0.16],
        WASH,
        COBALT,
        0.04
      );
      brush(g, [0.36, -0.28, 0.32, -0.42, 0.16, -0.54], leaf(0.04), COBALT);
      brush(g, [0.5, -0.27, 0.5, -0.42, 0.4, -0.56], leaf(0.035), COBALT);
      brush(g, [0.3, -0.02, 0.6, -0.03, 0.84, 0.04], thin(0.035, 0.01), COBALT);
      blob(
        g,
        [
          -0.18, 0.2, 0.04, 0.36, 0.26, 0.34, 0.4, 0.2, 0.62, 0.21, 0.74, 0.32, 0.88, 0.24, 0.84, 0.09, 0.6, 0.04, 0.34,
          0, 0.18, -0.06, -0.12, -0.12,
        ],
        WASH,
        COBALT,
        0.04
      );
      g.fillStyle = WHITE;
      for (const x of [0.46, 0.57, 0.68]) poly(g, [x, 0.06, x + 0.07, 0.07, x + 0.035, -0.03]);
      disc(g, 0.24, 0.2, 0.075);
      g.fillStyle = COBALT;
      disc(g, 0.265, 0.2, 0.038);
      disc(g, 0.76, 0.2, 0.026);
      line(g, [0.1, 0.32, 0.26, 0.31, 0.36, 0.24], COBALT, 0.05);
      line(g, [0.74, 0.14, 1.0, 0.02, 1.06, -0.24, 0.9, -0.44], COBALT, 0.03);
    });
    // the pearl
    for (const a of [2.2, 1.6, 1, 0.4, 2.8]) {
      const x = Math.cos(a),
        y = Math.sin(a);
      brush(g, [8.75, 1.62, 8.75 + 0.27 * x, 1.62 + 0.27 * y, 8.6 + 0.42 * x, 1.7 + 0.46 * y], leaf(0.055), COBALT);
    }
    for (const [r, col] of [
      [0.2, COBALT],
      [0.155, WHITE],
      [0.09, WASH],
    ]) {
      g.fillStyle = col;
      disc(g, 8.75, 1.6, r);
    }
  }
  /* one great peony, white on cobalt, in an oval: 2 × 0.95 */
  function posy(g, w, h) {
    const c = w / 2,
      m = h / 2;
    for (const [d, col] of [
      [0, WHITE],
      [0.035, COBALT],
      [0.08, FAINT],
      [0.105, COBALT],
    ]) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(c, m, c - d, m - d, 0, 0, TAU);
      g.fill();
    }
    for (const s of [-1, 1]) {
      brush(g, [c, m, c + 0.45 * s, m - 0.02 * s, c + 0.72 * s, m + 0.02], thin(0.026, 0.014), WHITE);
      for (const e of [-1, 1]) {
        const l = [c + 0.26 * s, m, c + 0.44 * s, m + 0.19 * e, c + 0.66 * s, m + 0.17 * e];
        brush(g, l, leaf(0.085), WHITE);
        brush(g, l, leaf(0.045), FAINT);
      }
      g.fillStyle = WHITE;
      disc(g, c + 0.76 * s, m + 0.02, 0.05);
    }
    peony(g, c, m, 0.34);
  }
  const key = (g, w, h) => {
    bar(g, w, 0, h, WHITE);
    bar(g, w, 0, 0.05, COBALT);
    meander(g, w, 0.095, 0.17, 20);
    bar(g, w, h - 0.03, 0.03, COBALT);
  };

  /* ---------- Pharaoh ---------- */
  const LAPIS = '#1b3f94',
    AU = '#e2a72e',
    CARNEL = '#b5401f',
    NILE = '#1f9a8a',
    SAND = '#ecd6a2';
  const lotus = (g, x, y, k) =>
    at(g, x, y, k, 0, g => {
      for (const [a, col] of [
        [-0.95, LAPIS],
        [0.95, LAPIS],
        [-0.62, WHITE],
        [0.62, WHITE],
        [-0.32, LAPIS],
        [0.32, LAPIS],
        [0, WHITE],
      ]) {
        const s = Math.sin(a),
          c = Math.cos(a);
        brush(g, [0, 0, 0.2 * s, 0.2 * c, 0.44 * s, 0.44 * c], leaf(0.08), col);
      }
      g.fillStyle = NILE;
      g.beginPath();
      g.arc(0, 0.02, 0.13, 0, Math.PI);
      g.fill();
    });
  const papyrus = (g, x, y, k) =>
    at(g, x, y, k, 0, g => {
      g.fillStyle = NILE;
      g.beginPath();
      g.moveTo(-0.05, 0);
      g.quadraticCurveTo(-0.08, 0.26, -0.3, 0.36);
      g.quadraticCurveTo(0, 0.5, 0.3, 0.36);
      g.quadraticCurveTo(0.08, 0.26, 0.05, 0);
      g.fill();
      for (const a of [-0.17, -0.06, 0.06, 0.17]) line(g, [a * 0.4, 0.1, a, 0.36], SAND, 0.022, false);
      g.fillStyle = CARNEL;
      poly(g, [-0.07, 0, 0.07, 0, 0.09, 0.09, -0.09, 0.09]);
    });
  function marsh(g, w, h) {
    bar(g, w, 0, h, SAND);
    const n = 14,
      L = w / n;
    round(g, w, g => {
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * L;
        // (their stems join in arches)
        g.strokeStyle = NILE;
        g.lineWidth = 0.04;
        g.beginPath();
        g.moveTo(x, 0.48);
        g.quadraticCurveTo(x, 0.27, x + L / 2, 0.25);
        g.quadraticCurveTo(x + L, 0.27, x + L, 0.48);
        g.stroke();
      }
      for (let i = 0; i < n; i++) (i % 2 ? papyrus : lotus)(g, (i + 0.5) * L, 0.42, 0.98);
    });
    bar(g, w, 0, 0.2, LAPIS);
    for (let i = 0; i < n * 2; i++) {
      g.fillStyle = i % 2 ? CARNEL : AU;
      g.fillRect((i / (n * 2)) * w + 0.05, 0.055, w / (n * 2) - 0.1, 0.09);
    }
    bar(g, w, 0.18, 0.035, AU);
    bar(g, w, 0, 0.03, AU);
    bar(g, w, h - 0.045, 0.045, LAPIS);
  }
  /* signs of nobody's writing, each in a box of 0.3 */
  const SIGNS = [
    // a bird
    g => {
      blob(g, [-0.13, 0.05, 0, 0.13, 0.04, 0.22, 0.11, 0.25, 0.15, 0.2, 0.1, 0.12, 0.08, 0.06, -0.02, 0.04], LAPIS);
      line(g, [0, 0.05, 0, 0], LAPIS, 0.028);
    },
    // water
    g => {
      for (const y of [0.05, 0.15])
        line(
          g,
          [-3, 0, -2, 1, -1, 0, 0, 1, 1, 0, 2, 1, 3, 0].map((v, i) => (i % 2 ? y + 0.06 * v : 0.05 * v)),
          LAPIS,
          0.032,
          false
        );
    },
    // a ring on a staff
    g => {
      ring(g, 0, 0.2, 0.055, CARNEL, 0.036);
      line(g, [0, 0.14, 0, 0], CARNEL, 0.036);
      line(g, [-0.08, 0.1, 0.08, 0.1], CARNEL, 0.036);
    },
    // a reed
    g => brush(g, [0, 0, 0.02, 0.14, 0.04, 0.29], leaf(0.055), NILE),
    // a loaf, and strokes
    g => {
      g.fillStyle = LAPIS;
      g.beginPath();
      g.arc(0, 0.15, 0.1, 0, Math.PI);
      g.fill();
      for (const x of [-0.07, 0, 0.07]) line(g, [x, 0.09, x, 0], LAPIS, 0.032, false);
    },
    // the sun
    g => {
      ring(g, 0, 0.14, 0.095, CARNEL, 0.036);
      g.fillStyle = CARNEL;
      disc(g, 0, 0.14, 0.035);
    },
    // a snake
    g => line(g, [-0.15, 0.04, -0.08, 0.1, -0.01, 0.04, 0.06, 0.1, 0.1, 0.2, 0.16, 0.21], LAPIS, 0.036),
    // a gate
    g => line(g, [-0.11, 0, -0.11, 0.25, 0.11, 0.25, 0.11, 0], NILE, 0.038, false),
    // an eye
    g => {
      line(g, [-0.15, 0.13, 0, 0.21, 0.15, 0.13, 0, 0.06, -0.15, 0.13], LAPIS, 0.028);
      g.fillStyle = LAPIS;
      disc(g, 0, 0.135, 0.045);
    },
  ];
  function script(g, w, h) {
    bar(g, w, 0, h, '#f7ecd0');
    const n = 22;
    for (let i = 0; i < n; i++)
      at(g, ((i + 0.5) / n) * w, 0.075, (h - 0.15) / 0.28, 0, SIGNS[(i * 4 + Math.floor(i / 9)) % SIGNS.length]);
    bar(g, w, h - 0.055, 0.055, AU);
    bar(g, w, 0, 0.045, AU);
  }
  /* the sun with wings, a cobra on either side: 7.4 × 1.8 */
  function winged(g, w) {
    const c = w / 2,
      y = 1.0;
    const wing = g => {
      // (rows of feathers, the longest last)
      const row = (n, a0, a1, b0, b1, wide, cols, k = 1) => {
        for (let i = n - 1; i >= 0; i--) {
          const t = i / (n - 1),
            x = lerp(a0, a1, t),
            u = lerp(0.12, 0.42, t ** 1.3),
            dx = lerp(b0, b1, t),
            dy = -lerp(0.78, 0.3, t) * k,
            q = [x, u, x + dx * 0.5, u + dy * 0.62, x + dx, u + dy];
          brush(g, q, blunt(wide + 0.02), AU);
          brush(g, q, t => blunt(wide * 0.8)(Math.min(1, t + 0.05)), cols[i % cols.length]);
        }
      };
      row(13, 0.5, 3.0, 0.14, 0.62, 0.105, [LAPIS, LAPIS, NILE]);
      row(11, 0.45, 2.75, 0.08, 0.36, 0.1, [CARNEL], 0.6);
      brush(g, [0.3, 0.02, 1.1, 0.12, 2.2, 0.3, 3.05, 0.5], t => 0.17 - 0.12 * t, AU);
      brush(g, [0.32, 0.02, 1.1, 0.12, 2.2, 0.3, 2.95, 0.48], t => 0.115 - 0.085 * t, NILE);
      g.fillStyle = AU;
      for (let i = 0; i < 9; i++) disc(g, 0.62 + i * 0.25, 0.055 + 0.003 * i * i + 0.022 * i, 0.034);
    };
    for (const s of [-1, 1]) at(g, c, y, 1, 0, wing, s < 0);
    for (const s of [-1, 1])
      at(
        g,
        c,
        y,
        1,
        0,
        g => {
          // (a cobra: its coil under the disc, the hood spread, the head ahead)
          for (const [d, col] of [
            [0.022, LAPIS],
            [0, AU],
          ]) {
            brush(
              g,
              [0.1, -0.5, 0.42, -0.62, 0.66, -0.5, 0.6, -0.28, 0.6, 0, 0.66, 0.14, 0.82, 0.12],
              t => d + 0.055 - 0.015 * t,
              col
            );
            blob(g, [0.6, -0.3, 0.72, -0.1, 0.67, 0.1, 0.57, 0.12, 0.5, -0.08], col, d ? col : null, d * 2);
          }
          brush(g, [0.61, -0.22, 0.62, -0.08, 0.61, 0.06], leaf(0.04), CARNEL);
          g.fillStyle = CARNEL;
          disc(g, 0.76, 0.135, 0.024);
        },
        s < 0
      );
    for (const [r, col, d] of [
      [0.5, AU, 0],
      [0.42, CARNEL, 0],
      [0.28, '#dc6a34', 0.07],
    ]) {
      g.fillStyle = col;
      disc(g, c - d, y + d, r);
    }
  }
  /* a painted eye in a frame of gold: 2 × 0.92 */
  function gaze(g, w, h) {
    g.fillStyle = AU;
    g.fillRect(0, 0, w, h);
    g.fillStyle = LAPIS;
    g.fillRect(0.045, 0.045, w - 0.09, h - 0.09);
    at(g, w / 2 + 0.08, 0, 1, 0, g => {
      // (the brow, the eye, the mark under it)
      brush(g, [-0.7, 0.62, -0.35, 0.79, 0.1, 0.8, 0.62, 0.68], thin(0.055, 0.03), AU);
      blob(g, [-0.66, 0.5, -0.3, 0.68, 0.08, 0.68, 0.42, 0.5, 0.08, 0.36, -0.3, 0.36], WHITE, AU, 0.045);
      g.fillStyle = NILE;
      disc(g, -0.08, 0.525, 0.15);
      g.fillStyle = '#0d1430';
      disc(g, -0.08, 0.525, 0.085);
      line(g, [0.4, 0.5, 0.78, 0.53], AU, 0.055);
      brush(g, [0.02, 0.36, 0, 0.22, -0.06, 0.1], thin(0.06, 0.03), AU);
      line(g, [-0.28, 0.35, -0.42, 0.18, -0.62, 0.12, -0.74, 0.21, -0.66, 0.3], AU, 0.05);
    });
  }

  /* ---------- Day of the Dead ---------- */
  const PLUM = '#2a1046',
    ORANGE = '#f58a12',
    AMBER = '#ffbe2e',
    MAGENTA = '#e0318c',
    AQUA = '#25b7b0',
    LEAF = '#1f7a4a';
  const marigold = (g, x, y, r, warm) =>
    bloom(g, x, y, r, [
      [12, 0.8, 0.26, warm ? ORANGE : AMBER, warm ? '#b8480c' : '#d9780c'],
      [9, 0.52, 0.26, warm ? '#ffa526' : '#ffd355', warm ? '#c9560c' : '#e08a10', 0.5],
      [6, 0.24, 0.22, warm ? AMBER : '#ffe58a', warm ? '#d9690c' : '#e59a1c'],
    ]);
  function garland(g, w) {
    round(g, w, g => {
      for (let i = 0; i < 20; i++) {
        const x = (i / 20) * w,
          s = i % 2 ? 1 : -1;
        brush(
          g,
          [x, 0.2, x + 0.12 * s, 0.46, x + 0.24 * s, 0.68 + 0.05 * (i % 3)],
          leaf(0.075),
          i % 3 ? LEAF : '#3da35c'
        );
      }
      const F = [
        [0.3, 0.33, 0.29],
        [0.92, 0.27, 0.24],
        [1.5, 0.35, 0.3],
        [2.12, 0.26, 0.23],
        [2.7, 0.32, 0.28],
        [3.3, 0.28, 0.25],
        [3.88, 0.36, 0.3],
        [4.5, 0.27, 0.24],
        [5.05, 0.32, 0.28],
        [5.62, 0.26, 0.23],
        [6.2, 0.35, 0.3],
        [6.84, 0.28, 0.25],
        [7.42, 0.31, 0.27],
      ];
      F.forEach(([x, y, r], i) => marigold(g, x, y, r, i % 2 === 0));
      F.forEach(([x], i) => i % 2 && bloom(g, x + 0.33, 0.14, 0.12, [[6, 0.6, 0.42, MAGENTA]], AMBER));
    });
  }
  /* cut paper on a string */
  function papers(g, w, h) {
    const cols = [MAGENTA, AMBER, AQUA, '#8e4fd6', ORANGE, '#58b947', AQUA, ORANGE],
      n = cols.length,
      L = w / n;
    cols.forEach((col, i) => {
      const x = i * L + 0.06,
        a = L - 0.12,
        c = x + a / 2,
        y0 = 0.12,
        y1 = h - 0.07,
        cy = (y0 + y1) / 2 + 0.02;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x, y1);
      g.lineTo(x, y0);
      // (a fringe of round tongues)
      for (let k = 0; k < 5; k++) g.quadraticCurveTo(x + ((k + 0.5) / 5) * a, y0 - 0.16, x + ((k + 1) / 5) * a, y0);
      g.lineTo(x + a, y1);
      g.fill();
      g.globalCompositeOperation = 'destination-out';
      if (i % 2) {
        for (let k = 0; k < 6; k++)
          disc(g, c + 0.12 * Math.cos((k / 6) * TAU), cy + 0.1 * Math.sin((k / 6) * TAU), 0.042);
        disc(g, c, cy, 0.035);
      } else {
        // (a small face)
        for (const s of [-1, 1]) disc(g, c + s * 0.07, cy + 0.03, 0.05);
        poly(g, [c, cy, c + 0.03, cy - 0.06, c - 0.03, cy - 0.06]);
        for (const d of [-0.08, -0.03, 0.02, 0.07]) g.fillRect(c + d - 0.004, cy - 0.13, 0.026, 0.045);
      }
      for (const s of [-1, 1]) for (const d of [-0.1, 0.02, 0.13]) disc(g, c + s * a * 0.36, cy + d, 0.026);
      g.globalCompositeOperation = 'source-over';
    });
    bar(g, w, h - 0.085, 0.04, '#fff3dc');
  }
  /* a skull of sugar, flowers for its eyes: 1.56 × 1.86 */
  function skull(g) {
    at(g, 0.78, 0, 1, 0, g => {
      const side = [0.46, 1.7, 0.72, 1.3, 0.68, 0.88, 0.5, 0.68, 0.42, 0.44, 0.36, 0.12],
        other = [];
      for (let i = side.length - 2; i >= 0; i -= 2) other.push(-side[i], side[i + 1]);
      blob(g, [0, 1.82, ...side, 0, 0.04, ...other], '#fff8ea', '#150622', 0.045);
      for (const s of [-1, 1]) {
        // (cheeks sunk in, the eye, a curl on the jaw, vines over the brow)
        brush(g, [s * 0.64, 0.86, s * 0.46, 0.76, s * 0.42, 0.52], leaf(0.035), '#d9c8dd');
        g.fillStyle = PLUM;
        disc(g, s * 0.31, 0.98, 0.245);
        bloom(g, s * 0.31, 0.98, 0.215, [
          [8, 0.68, 0.34, MAGENTA],
          [8, 0.4, 0.26, AMBER, null, 0.5],
        ]);
        g.fillStyle = PLUM;
        disc(g, s * 0.31, 0.98, 0.05);
        brush(g, [s * 0.12, 1.36, s * 0.34, 1.42, s * 0.52, 1.28], leaf(0.036), AQUA);
        brush(g, [s * 0.16, 1.5, s * 0.32, 1.62, s * 0.42, 1.54], leaf(0.032), '#58b947');
        g.fillStyle = ORANGE;
        disc(g, s * 0.59, 1.18, 0.034);
        disc(g, s * 0.6, 1.06, 0.028);
        disc(g, s * 0.55, 1.4, 0.034);
      }
      bloom(g, 0, 1.46, 0.17, [[7, 0.66, 0.38, ORANGE, '#c9560c']], AMBER);
      g.fillStyle = MAGENTA;
      disc(g, 0, 1.7, 0.04);
      disc(g, 0, 1.24, 0.034);
      // a nose like a heart upside down; its smile, sewn up
      g.fillStyle = PLUM;
      poly(g, [0, 0.86, 0.1, 0.68, 0.05, 0.64, 0, 0.69, -0.05, 0.64, -0.1, 0.68]);
      line(g, [-0.36, 0.5, -0.18, 0.42, 0, 0.4, 0.18, 0.42, 0.36, 0.5], PLUM, 0.036);
      for (const x of [-0.27, -0.18, -0.09, 0, 0.09, 0.18, 0.27]) {
        const y = 0.4 + 0.8 * x * x;
        line(g, [x, y - 0.075, x, y + 0.075], PLUM, 0.028, false);
      }
      bloom(g, 0, 0.2, 0.08, [[5, 0.6, 0.45, AQUA]], AMBER);
    });
  }
  /* it looks out of a wreath of marigolds: 3.7 × 2.2 */
  function ofrenda(g, w) {
    const c = w / 2;
    for (const s of [-1, 1]) {
      for (const [x, y, dx, dy] of [
        [0.7, 0.9, 0.52, 0.42],
        [0.9, 0.6, 0.62, 0.2],
        [0.66, 1.3, 0.4, 0.5],
        [1.2, 0.35, 0.58, 0.12],
      ])
        brush(g, [c + s * x, y, c + s * (x + dx * 0.5), y + dy * 0.7, c + s * (x + dx), y + dy], leaf(0.1), LEAF);
      [
        [0.86, 1.52, 0.23],
        [1.1, 1.12, 0.28],
        [1.16, 0.62, 0.32],
        [0.9, 0.26, 0.26],
        [1.45, 0.26, 0.26],
      ].forEach(([x, y, r], i) => marigold(g, c + s * x, y, r, i % 2 === 0));
    }
    at(g, c - 0.78 * 1.13, 0.06, 1.13, 0, skull);
    for (const s of [-1, 1]) bloom(g, c + s * 0.62, 0.17, 0.15, [[7, 0.62, 0.4, MAGENTA]], AMBER);
  }

  /* ---------- where it goes ---------- */
  /* where a vehicle's side shows no picture: no wall there, or glass, a grille, what is written, a plate (ribs in a wall
     take one as well as a flat wall): summed up over cells of CELL m, so that any rectangle of it is known at once */
  const CELL = 0.1,
    SUMS = new WeakMap();
  function sums(q) {
    let t = SUMS.get(q);
    if (t) return t;
    const nx = Math.ceil((2 * q.half) / CELL),
      ny = Math.ceil((q.eave + 0.6 - q.foot) / CELL),
      a = new Int32Array((nx + 1) * (ny + 1));
    for (let j = 0; j < ny; j++)
      for (let i = 0, row = 0; i < nx; i++) {
        const x = -q.half + (i + 0.5) * CELL,
          y = q.foot + (j + 0.5) * CELL,
          c = q.at(x, y, 1);
        if (
          !c ||
          (c.ink < 0 && !WALLS.includes(c.slot)) ||
          c.slot === 'stencil' ||
          q.taken.some(t => Math.abs(x - t.x) < t.w / 2 + 0.05 && Math.abs(y - t.y) < t.h / 2 + 0.05)
        )
          row++;
        a[(j + 1) * (nx + 1) + i + 1] = a[j * (nx + 1) + i + 1] + row;
      }
    SUMS.set(q, (t = { a, nx, ny }));
    return t;
  }
  /* how much of a rectangle is hidden: 0 … 1 */
  function hidden(q, x, y, w, h) {
    const { a, nx, ny } = sums(q),
      at = (v, n) => Math.max(0, Math.min(n, Math.round(v / CELL))),
      i0 = at(x + q.half, nx),
      i1 = at(x + w + q.half, nx),
      j0 = at(y - q.foot, ny),
      j1 = at(y + h - q.foot, ny),
      n = nx + 1,
      all = (w * h) / CELL ** 2,
      in1 = (i1 - i0) * (j1 - j0);
    return (Math.max(0, all - in1) + a[j1 * n + i1] - a[j0 * n + i1] - a[j1 * n + i0] + a[j0 * n + i0]) / all;
  }
  /* one picture k of set S near x0, where all of the wall is clear: up to `big` times its size, down to `least` → a list
     of one, or none */
  function put(S, q, k, x0, { big = 1, least = 0.75, lo = q.foot } = {}) {
    const [w, h] = S.draw[k];
    for (let s = big; s > least - 1e-6; s *= 0.92) {
      const a = w * s,
        b = h * s,
        m = q.half - a / 2 - 0.4;
      let best = null;
      for (let x = -m; x <= m; x += 0.25)
        for (let y = lo; y <= Math.max(lo, q.eave - b); y += 0.1) {
          const far = Math.abs(x - x0) + 2 * (y - lo);
          if ((!best || far < best.far) && hidden(q, x - a / 2, y, a, b) < 0.015) best = { x, y, far };
        }
      if (best) return [{ k, x: best.x - a / 2, y: best.y, s }];
    }
    return [];
  }
  /* has it a row of windows: at least n of them one after another (not a grille or two), and `share` of its length */
  function rowed(q, n, share) {
    for (let y = q.foot + 0.7; y < q.eave - 0.6; y += 0.15) {
      if (hidden(q, -0.85 * q.half, y, 1.7 * q.half, 0.4) < share) continue;
      let k = 0,
        was = false;
      for (let x = -0.85 * q.half; x < 0.85 * q.half; x += 0.1) {
        const c = q.at(x, y + 0.2, 1),
          is = !!c && c.ink < 0 && !WALLS.includes(c.slot);
        if (is && !was) k++;
        was = is;
      }
      if (k >= n) return true;
    }
    return false;
  }
  /* the great picture of a locomotive, as high as its wall. A grille or a small window may lie in it, but not on its
     `face` [x, y, w, h]. Nothing: the wall is all windows (a set's end car), it is painted as a coach is */
  function hero(S, q, k, face, { foot = 0.02, fit = 1.25 } = {}) {
    if (rowed(q, 9, 0.45)) return null;
    const [w, h] = S.draw[k];
    let best = null;
    for (let x = -0.6 * q.half; x <= 0.6 * q.half; x += 0.25) {
      const most = Math.min(fit, (top(q, x) - q.foot - foot) / h, (1.86 * q.half) / w);
      for (const s of [most, most * 0.88, most * 0.76, most * 0.64]) {
        const l = x - (w * s) / 2,
          y = q.foot + foot;
        if (Math.abs(x) + (w * s) / 2 > 0.96 * q.half) continue;
        const all = hidden(q, l, y, w * s, h * s),
          seen = hidden(q, l + face[0] * s, y + face[1] * s, face[2] * s, face[3] * s),
          cost = 9 * seen + 2 * all + 0.03 * Math.abs(x) - 1.5 * s;
        if (!best || cost < best.cost) best = { k, x: l, y, s, cost, all };
      }
    }
    return best && best.all < 0.25 ? best : null;
  }
  /* the frieze along the foot, the one under the eave; where a coach's own picture is */
  function foot(q, tile, k = 'foot') {
    // (a car on two floors hangs low between its bogies: over them the frieze goes up with the wall's edge)
    const low = x => {
        let y = q.foot;
        while (y < q.foot + 1.2 && !q.at(x, y + 0.05, 1)) y += 0.05;
        return y;
      },
      e = low(0.9 * q.half);
    if (e < q.foot + 0.3 || Math.abs(e - low(0.78 * q.half)) > 0.1 || Math.abs(e - low(-0.85 * q.half)) > 0.1)
      return [{ k, y: q.foot, tile }];
    let x = 0.78 * q.half;
    while (x > 0 && low(x) > q.foot + 0.3) x -= 0.05;
    return [
      { k, y: q.foot, tile, from: -x, to: x },
      { k, y: e, tile, to: -x },
      { k, y: e, tile, from: x },
    ];
  }
  const eave = (S, q, i) => ({ k: 'eave', y: q.eave - S.draw.eave[1] + 0.03, tile: 0.9 * i }),
    aside = (q, i) => q.half * (i % 2 ? 0.55 : -0.55),
    /* a coach's wall between its windows in a colour of its own (`ground`), over the frieze; a wagon keeps the body's */
    walled = q =>
      rowed(q, 3, 0.3) ? [{ k: 'ground', x: -q.half - 0.1, y: q.foot + 0.9, s: (2 * q.half + 0.2) / 3 }] : [],
    plain = col => [3, 1, (g, w, h) => bar(g, w, 0, h, col)];

  Object.assign(ART.SETS, {
    khokhloma: {
      glow: 0.18,
      draw: {
        ground: plain('#a01d15'),
        foot: [10, 0.96, scroll],
        eave: [8, 0.32, berrywave],
        bird: [6.9, 2.25, firebird],
        spray: [4.9, 2.1, spray],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'bird', [3.7, 0.5, 1.9, 1.5]);
        if (b) {
          const l = { k: 'spray', y: q.foot + 0.1, s: b.s };
          return [eave(this, q, i), { ...l, x: b.x - 4.9 * b.s }, { ...l, x: b.x + 6.75 * b.s }, b];
        }
        // (a wagon has room for the bird too, over its frieze)
        const w = walled(q);
        if (!w.length) w.push(...put(this, q, 'bird', 0, { least: 0.5, lo: q.foot + 0.98 }));
        return [...w, ...foot(q, 2.7 * i), eave(this, q, i)];
      },
    },
    sakura: {
      glow: 0.08,
      draw: {
        foot: [10.6, 1.05, surf],
        sea: [10.6, 0.3, swell],
        branch: [5.2, 1.45, branch],
        petals: [9, 1.7, petals],
        great: [7.6, 2.28, greatwave],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'great', [3.2, 0.9, 3.7, 1.2]);
        return [
          { k: 'petals', y: q.foot + 0.75, tile: 2.3 * i },
          ...(b ? [] : [{ k: 'branch', x: i % 2 ? q.half - 5.6 : -q.half + 0.15, y: q.eave - 1.4 }]),
          ...foot(q, 3.1 * i),
          ...(b ? [b] : []),
          ...foot(q, 1.3 * i, 'sea'),
        ];
      },
    },
    palace: {
      glow: 0.1,
      draw: {
        ground: plain('#f1dcbc'),
        foot: [8.1, 0.95, arcade],
        eave: [7.2, 0.34, merlons],
        state: [1.75, 0.95, inState(0.42)],
        hall: [3.9, 2.35, inState(0.96)],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'hall', [0.7, 0.1, 2.6, 2]);
        return [
          ...(b ? [] : walled(q)),
          ...foot(q, 0),
          eave(this, q, i),
          ...(b ? [b] : put(this, q, 'state', aside(q, i), { big: 2.3 })),
        ];
      },
    },
    artdeco: {
      glow: 0.18,
      draw: {
        ground: plain('#efe3c6'),
        foot: [9.6, 0.95, fans],
        eave: [7, 0.3, chevrons],
        lines: [6, 0.3, lines],
        burst: [7.8, 2.2, sunburst],
        fountain: [2.2, 0.95, fountain],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'burst', [2.6, 0, 2.6, 1.9], { foot: 0 });
        if (b) {
          // (the sun's lowest bars run on to both ends of it)
          const l = { k: 'lines', y: b.y, s: b.s, tile: 0 };
          return [eave(this, q, i), { ...l, to: b.x + 0.02 }, { ...l, from: b.x + 7.8 * b.s - 0.02 }, b];
        }
        return [
          ...walled(q),
          ...foot(q, 1.2 * i),
          eave(this, q, i),
          ...put(this, q, 'fountain', aside(q, i), { big: 2.2 }),
        ];
      },
    },
    route: {
      glow: 0.3,
      draw: { foot: [14, 1.5, desert], sign: [7, 2, sign], star: [1.4, 1.4, bigstar] },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'sign', [1.2, 0.6, 4.2, 0.8], { foot: 0.45 });
        return [
          ...foot(q, 4.7 * i),
          ...(b
            ? [{ ...b, text: true }]
            : put(this, q, 'star', aside(q, i), { big: 1.5, least: 0.6, lo: q.foot + 0.1 })),
        ];
      },
    },
    ornament: {
      glow: 0.1,
      draw: {
        foot: [8.4, 0.95, felt],
        eave: [7, 0.32, crook],
        eagle: [3.9, 1.62, eagle],
        seal: [2.3, 0.95, seal],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'eagle', [1.2, 0.3, 1.5, 1.2], { fit: 1.45, foot: 0.2 });
        return [...foot(q, 1.4 * i), eave(this, q, i), ...(b ? [b] : put(this, q, 'seal', aside(q, i), { big: 2.3 }))];
      },
    },
    porcelain: {
      glow: 0.08,
      draw: {
        foot: [8.4, 0.98, peonies],
        eave: [7.2, 0.32, collar],
        key: [7.2, 0.33, key],
        dragon: [9.2, 2.2, dragon],
        posy: [2, 0.95, posy],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'dragon', [6.7, 0.9, 2.3, 1.2], { foot: 0.3 });
        if (b) return [eave(this, q, i), ...foot(q, 0, 'key'), b];
        return [...foot(q, 2.1 * i), eave(this, q, i), ...put(this, q, 'posy', aside(q, i), { big: 2.2 })];
      },
    },
    pharaoh: {
      glow: 0.1,
      draw: {
        foot: [8.4, 0.95, marsh],
        eave: [7.7, 0.4, script],
        winged: [7.4, 1.8, winged],
        gaze: [2, 0.92, gaze],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'winged', [2.8, 0.3, 1.8, 1.3], { foot: 0.3 });
        return [...foot(q, 1.2 * i), eave(this, q, i), ...(b ? [b] : put(this, q, 'gaze', aside(q, i), { big: 2.2 }))];
      },
    },
    muertos: {
      glow: 0.16,
      draw: {
        foot: [7.75, 0.78, garland],
        eave: [6.4, 0.5, papers],
        skull: [1.56, 1.86, skull],
        altar: [3.7, 2.2, ofrenda],
      },
      lay(q, loco, i) {
        const b = loco && hero(this, q, 'altar', [1, 0.1, 1.7, 1.9]);
        return [
          // (a hair over the foot: flowers do not go on down the wall as a border does)
          ...foot(q, 1.7 * i).map(p => ({ ...p, y: p.y + 0.01 })),
          eave(this, q, i),
          ...(b ? [b] : put(this, q, 'skull', aside(q, i), { big: 1.2, least: 0.45 })),
        ];
      },
    },
  });
})();
