'use strict';
/* The map (2D canvas): land and borders, the rail graph, cities by size, the route, the train. Kavrayskiy VII.
   - mini (`body[data-map=mini]`): a small map in a corner, centred on the train (`MINI_SPAN` degrees across), redrawn
     as the train moves on; a click opens the full map;
   - full: the whole hemisphere round its own central meridian, or a part of it (stage 10): nearer and further by the
     wheel, two fingers or buttons, moved by dragging — in Wallpaper Engine, which passes neither wheel nor keys, by
     buttons —, back to the train by one. A click picks the city nearest to it (the biggest within `PICK` px): its card
     (`showAsk`) says what is there and how far it is, the way there is drawn, and only then the train may be sent.
   The land, the graph and the names are drawn once for a view (`drawBase`); while it moves that picture is moved and
   stretched, and drawn anew when it has come to rest. */

const MAP = (() => {
  const VIEW = {
    E: { lon0: 85, box: [-28, -50, 195, 79] },
    W: { lon0: -95, box: [-172, -57, -25, 74] },
  };
  const RAD = Math.PI / 180;
  const COL = {
    sea: '#0f2233',
    land: '#26384a',
    far: '#17293a',
    border: 'rgba(160,185,205,.28)',
    edge: 'rgba(150,175,195,.22)',
    ferry: 'rgba(120,200,255,.55)',
    bridge: 'rgba(240,220,160,.7)',
    tunnel: 'rgba(240,220,160,.7)',
    city: '#c9d4de',
    route: '#e8452c',
    done: '#ffb4a6',
    stop: '#ffffff',
    train: '#ffd23f',
    crown: '#ffd257', // a landmark that has been seen
  };
  let cv,
    g,
    base,
    W = 0,
    H = 0,
    dpr = 1, // canvas px a CSS px
    u = 1; // … and a px of the interface, at its size (`UI`): dots, lines, names
  let sx = 1,
    ox = 0,
    oy = 0,
    L0 = 0,
    at = [0, 0];
  const MINI_SPAN = 26; // degrees across the mini map
  const isFull = () => document.body.dataset.map === 'full';
  let hover = -1,
    ask = null,
    dirty = true;
  const proj = [];
  /* the full map's view: how many times nearer than the whole of it, the middle in the projection's own degrees; `to`:
     where it is going, `of`: what the picture `base` was drawn for */
  const NEAREST = 240, // CSS px a degree at the nearest: two cities 15 km apart are then a finger's breadth from one another
    AS_DRAWN = 5.5, // … at which the whole map is on a desk's screen: dots, crowns and names are made for that
    WHOLE = { z: 1, x: 0, y: 0 };
  let view = { ...WHOLE },
    to = { ...WHOLE },
    of = null,
    moved = -9, // s, when it last moved
    held = null, // what the pointers do: dragging, or two fingers
    fitted = { sx: 1, x: 0, y: 0 }; // the whole of it
  /* how near one may come: as near on a telephone, whose whole map is a quarter as large (the user, 2026-12-31: with one
     number for both, cities that stand close could not be hit there) */
  const nearest = () => Math.max(14, (NEAREST * dpr) / fitted.sx);
  /* how near it is, for the size of what is drawn on it: 1 the whole map on a desk; under it on a telephone; from ten times
     on nothing grows any more, it only comes apart */
  const grade = () => (isFull() ? clamp((view.z * fitted.sx) / dpr / AS_DRAWN, 0.55, Infinity) : 1);

  function kav(lat, lon, lon0) {
    let l = lon - lon0;
    while (l > 180) l -= 360;
    while (l < -180) l += 360;
    const la = lat * RAD,
      x = ((3 * l * RAD) / (2 * Math.PI)) * Math.sqrt(Math.PI ** 2 / 3 - la * la);
    return [x / RAD, lat];
  }

  const V = () => VIEW[CFG.hemi];
  const toScreen = (lat, lon) => {
    const [x, y] = kav(lat, lon, L0);
    return [ox + x * sx, oy - y * sx];
  };

  function fit() {
    proj.length = 0;
    if (!isFull()) {
      // centred on the train
      const p = JOURNEY.where() || { lat: 50, lon: V().lon0 };
      at = [p.lat, p.lon];
      L0 = p.lon;
      sx = W / MINI_SPAN;
      ox = W / 2;
      oy = H / 2 + p.lat * sx;
      for (const c of WORLD.cities) proj.push(toScreen(c.lat, c.lon));
      return;
    }
    L0 = V().lon0;
    const [lo1, la1, lo2, la2] = V().box;
    let x1 = Infinity,
      x2 = -Infinity;
    for (let la = la1; la <= la2; la += 2)
      for (const lo of [lo1, lo2]) {
        const [x] = kav(la, lo, V().lon0);
        x1 = Math.min(x1, x);
        x2 = Math.max(x2, x);
      }
    const pad = 0.04;
    fitted = {
      sx: Math.min((W * (1 - 2 * pad)) / (x2 - x1), (H * (1 - 2 * pad) - 60 * u) / (la2 - la1)),
      x: (x1 + x2) / 2,
      y: (la1 + la2) / 2,
      w: (x2 - x1) / 2,
      h: (la2 - la1) / 2,
    };
    place();
  }
  /* `view` → where everything is on the page */
  function place() {
    sx = fitted.sx * view.z;
    ox = W / 2 - (fitted.x + view.x) * sx;
    oy = H / 2 + (fitted.y + view.y) * sx + 20 * u;
    proj.length = 0;
    for (const c of WORLD.cities) proj.push(toScreen(c.lat, c.lon));
  }
  const held01 = v => {
    // (never so far that nothing of the land is left in the frame)
    v.z = clamp(v.z, 1, nearest());
    const k = 1 - 1 / v.z;
    v.x = clamp(v.x, -fitted.w * k, fitted.w * k);
    v.y = clamp(v.y, -fitted.h * k, fitted.h * k);
    return v;
  };
  /* `k` times nearer, what is at (px, py) of the canvas staying where it is */
  function zoom(k, px = W / 2, py = H / 2, now) {
    const z = clamp(to.z * k, 1, nearest()),
      s0 = fitted.sx * to.z,
      s1 = fitted.sx * z;
    to = held01({
      z,
      x: to.x + (px - W / 2) * (1 / s0 - 1 / s1),
      y: to.y - (py - H / 2 - 20 * u) * (1 / s0 - 1 / s1),
    });
    if (now) view = { ...to };
    moved = RT();
    dirty = true;
  }
  /* moved by dx, dy canvas pixels */
  function pan(dx, dy, now) {
    const s0 = fitted.sx * to.z;
    to = held01({ z: to.z, x: to.x - dx / s0, y: to.y + dy / s0 });
    if (now) view = { ...to };
    moved = RT();
    dirty = true;
  }
  /* the middle of the view at a place, that much nearer at least */
  function look(lat, lon, z = Math.max(4, (4 * AS_DRAWN * dpr) / fitted.sx)) {
    const [x, y] = kav(lat, lon, L0);
    to = held01({ z: Math.max(to.z, z), x: x - fitted.x, y: y - fitted.y });
    moved = RT();
    dirty = true;
  }
  /* a city and the train, both in the view */
  function both(id) {
    const c = WORLD.cities[id],
      p = JOURNEY.where() || c,
      A = kav(c.lat, c.lon, L0),
      B = kav(p.lat, p.lon, L0),
      far = Math.max(Math.abs(A[0] - B[0]) * (H / W), Math.abs(A[1] - B[1]), 1e-6),
      z = clamp((0.45 * H) / (far * fitted.sx), 1, Math.max(6, (6 * AS_DRAWN * dpr) / fitted.sx));
    to = held01({ z, x: (A[0] + B[0]) / 2 - fitted.x, y: (A[1] + B[1]) / 2 - fitted.y });
    moved = RT();
    dirty = true;
  }
  /* the view on its way; true while it moves */
  function glide() {
    const k = 0.3,
      d = Math.abs(Math.log(to.z / view.z)) + (Math.abs(to.x - view.x) + Math.abs(to.y - view.y)) * 0.02 * to.z;
    if (d < 0.002) view = { ...to };
    else {
      view.z *= Math.pow(to.z / view.z, k);
      view.x += (to.x - view.x) * k;
      view.y += (to.y - view.y) * k;
      moved = RT();
    }
    place();
    return d >= 0.002;
  }
  /* at once where it is going, and drawn (tests; a new size) */
  function settle() {
    if (!isFull()) return;
    view = { ...to };
    place();
    drawBase();
    dirty = true;
  }

  const worn = new Map(), // the crowns on the map as it is drawn: a city's id → r
    leastOf = z => (isFull() ? 3.6 + 0.9 * Math.log2(Math.min(z, 10)) : 3.8) * u;
  /* a city marked — a stop, one asked for, one under the mouse, the one the train stands in — by its own shape: a crown
     where it has one (a ring was seen through it: the user, 2026-12-31), else a dot of r CSS px */
  function sign(id, r, line, stroke, fill) {
    const [x, y] = proj[id],
      c = WORLD.cities[id];
    if (LANDMARKS.of(c)) {
      const w = worn.has(id) ? worn.get(id) * (sx / of.sx) : leastOf(grade());
      LANDMARKS.outline(g, x, y, Math.max(w, 0.9 * r * u, 4.4 * u));
      line *= 0.7;
      if (fill) fill = LANDMARKS.seen(c) ? COL.crown : COL.city;
    } else {
      g.beginPath();
      g.arc(x, y, r * u, 0, Math.PI * 2);
    }
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    g.lineWidth = line * u;
    g.strokeStyle = stroke;
    g.stroke();
  }
  const dotOf = (c, z) => (0.9 + Math.sqrt(c.pop / 1e6) * 1.4) * (1 + 0.32 * Math.log2(Math.min(z, 10))) * u; // a city's dot, by its people
  const tripOf = () => [JOURNEY.st.from, ...JOURNEY.st.stops].join();
  function drawBase() {
    const b = base.getContext('2d'),
      z = grade(),
      off = 40 * u,
      seen = (x, y) => x > -off && y > -off && x < W + off && y < H + off;
    of = { ...view, sx, ox, oy, trip: tripOf() };
    b.fillStyle = COL.sea;
    b.fillRect(0, 0, W, H);
    // land: this hemisphere's in one fill, the other's dimmer, then the borders over both
    const own = new Set(),
      any = new Set();
    for (const c of WORLD.cities) {
      any.add(c.country);
      if (c.hemi === CFG.hemi) own.add(c.country);
    }
    // a country with no city of 100k goes by where it lies
    const mine = (ci, p) => (any.has(ci) ? own.has(ci) : (p[1] / 100 < -30 ? 'W' : 'E') === CFG.hemi);
    for (const pass of [false, true]) {
      b.beginPath();
      DATA_OUTLINES.forEach((country, ci) => {
        for (const p of country) {
          if (mine(ci, p) !== pass) continue;
          // a ring across the projection's seam would fill a band over the whole map: it is left out (it lies on the
          // far side of the world from this view)
          const xy = [];
          let la = 0,
            lo = 0,
            torn = false;
          for (let i = 0; i < p.length; i += 2) {
            la += p[i];
            lo += p[i + 1];
            const q = toScreen(la / 100, lo / 100);
            if (xy.length && Math.abs(q[0] - xy[xy.length - 1][0]) > 170 * sx) torn = true;
            xy.push(q);
          }
          if (torn) continue;
          xy.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
          b.closePath();
        }
      });
      b.fillStyle = pass ? COL.land : COL.far;
      b.fill('evenodd');
      b.strokeStyle = COL.border;
      b.lineWidth = u;
      b.stroke();
    }
    // the graph
    b.lineCap = 'round';
    for (const e of WORLD.edges) {
      if (WORLD.cities[e.a].hemi !== CFG.hemi) continue;
      b.beginPath();
      e.pts.forEach(([la, lo], i) => {
        const [x, y] = toScreen(la, lo);
        if (i) b.lineTo(x, y);
        else b.moveTo(x, y);
      });
      b.setLineDash(e.kind === 'ferry' ? [4 * u, 4 * u] : e.kind === 'tunnel' ? [1.5 * u, 2 * u] : []);
      b.strokeStyle = COL[e.kind === 'land' ? 'edge' : e.kind];
      b.lineWidth = (e.kind === 'land' ? 1 : 1.6) * u;
      b.stroke();
    }
    b.setLineDash([]);
    // cities by size
    for (const c of WORLD.cities) {
      if (c.hemi !== CFG.hemi) continue;
      const [x, y] = proj[c.id];
      if (!seen(x, y)) continue;
      b.beginPath();
      b.arc(x, y, dotOf(c, z), 0, Math.PI * 2);
      b.fillStyle = COL.city;
      b.globalAlpha = c.pop >= 1e6 ? 0.95 : 0.55;
      b.fill();
    }
    b.globalAlpha = 1;
    // a city with a landmark of its own: its dot runs up into a crown, golden once the landmark has been seen (the user,
    // 2026-12-31); where such cities stand close some are left out till one comes nearer
    const least = leastOf(z),
      crowns = [];
    worn.clear();
    for (const c of WORLD.cities
      .filter(c => c.hemi === CFG.hemi && LANDMARKS.of(c))
      .sort((p, q) => LANDMARKS.seen(q) - LANDMARKS.seen(p) || q.pop - p.pop)) {
      const [x, y] = proj[c.id],
        gold = LANDMARKS.seen(c),
        r = Math.max(least * (gold ? 1.2 : 1), dotOf(c, z));
      if (
        !seen(x, y) ||
        crowns.some(q => Math.abs(q[0] - x) < (q[2] + r) * 1.05 && Math.abs(q[1] - y) < (q[2] + r) * 1.25)
      )
        continue;
      crowns.push([x, y, r]);
      worn.set(c.id, r);
      LANDMARKS.crown(b, x, y, r, gold ? COL.crown : COL.city, COL.sea);
    }
    // names of the biggest
    b.font = `${11 * u}px "Segoe UI", system-ui, sans-serif`;
    b.fillStyle = 'rgba(220,230,240,.75)';
    b.textAlign = 'left';
    const placed = [],
      // (a name stands clear of its city's dot, or crown)
      aside = c => Math.max(5 * u, (worn.get(c.id) || 0) + 3 * u);
    // (a stop of the trip has its name with the trip's line)
    const trip = new Set([...JOURNEY.st.stops, JOURNEY.st.from]);
    const big = isFull() ? 3e6 / z ** 1.5 : 4e5;
    for (const c of [...WORLD.cities].filter(c => c.hemi === CFG.hemi && c.pop >= big).sort((p, q) => q.pop - p.pop)) {
      const [x, y] = proj[c.id],
        w = seen(x, y) && !trip.has(c.id) ? b.measureText(c.name).width : 0;
      if (!w) continue;
      const box = [x + aside(c), y - 12 * u, w, 14 * u];
      if (
        placed.some(
          p => p[0] < box[0] + box[2] && box[0] < p[0] + p[2] && p[1] < box[1] + box[3] && box[1] < p[1] + p[3]
        )
      )
        continue;
      placed.push(box);
      b.fillText(c.name, x + aside(c), y + 4 * u);
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    u = dpr * UI.small;
    const w = Math.max(1, cv.clientWidth),
      h = Math.max(1, cv.clientHeight);
    // a zero-size window keeps the last good size (Fishy: one made every layout NaN)
    if (!w || !h) return;
    W = cv.width = Math.round(w * dpr);
    H = cv.height = Math.round(h * dpr);
    base.width = W;
    base.height = H;
    fit();
    drawBase();
    dirty = true;
  }

  function polyline(r, k0, k1, col, width, dash = []) {
    g.beginPath();
    let first = true,
      px = 0;
    for (let i = 0; i < r.pts.length; i++) {
      const k = r.km[i];
      if (k < k0 && i < r.pts.length - 1 && r.km[i + 1] < k0) continue;
      if (k > k1) {
        const p = WORLD.along(r, k1),
          [x, y] = toScreen(p.lat, p.lon);
        g.lineTo(x, y);
        break;
      }
      const [x, y] =
        k < k0 ? toScreen(WORLD.along(r, k0).lat, WORLD.along(r, k0).lon) : toScreen(r.pts[i][0], r.pts[i][1]);
      if (first || Math.abs(x - px) > 170 * sx) g.moveTo(x, y);
      else g.lineTo(x, y);
      first = false;
      px = x;
    }
    g.strokeStyle = col;
    g.lineWidth = width * u;
    g.lineJoin = g.lineCap = 'round';
    g.setLineDash(dash.map(v => v * u));
    g.stroke();
    g.setLineDash([]);
  }

  function label(text, x, y, col, bold) {
    g.font = `${bold ? 600 : 400} ${12 * u}px "Segoe UI", system-ui, sans-serif`;
    g.lineWidth = 3 * u;
    g.strokeStyle = 'rgba(10,20,30,.9)';
    g.strokeText(text, x, y);
    g.fillStyle = col;
    g.fillText(text, x, y);
  }

  function draw() {
    if (!W) return;
    if (!isFull()) {
      // the train has moved on: centre the mini map on it again
      const p = JOURNEY.where();
      if (
        p &&
        (Math.abs(p.lon - at[1]) * Math.cos((p.lat * Math.PI) / 180) > MINI_SPAN * 0.12 ||
          Math.abs(p.lat - at[0]) > MINI_SPAN * 0.08)
      ) {
        fit();
        drawBase();
      }
    }
    let going = false;
    if (isFull()) {
      going = glide() || !!held;
      // (come to rest: the picture is drawn for this view)
      if (!going && RT() - moved > 0.12 && (of.z !== view.z || of.x !== view.x || of.y !== view.y)) drawBase();
    }
    // (another trip: other names are the trip's own)
    if (!going && of.trip !== tripOf()) drawBase();
    const k = sx / of.sx;
    if (isFull() && (k !== 1 || of.ox !== ox || of.oy !== oy)) {
      going = true;
      g.fillStyle = COL.sea;
      g.fillRect(0, 0, W, H);
      g.drawImage(base, ox - of.ox * k, oy - of.oy * k, W * k, H * k);
    } else g.drawImage(base, 0, 0);
    const r = JOURNEY.route,
      st = JOURNEY.st;
    if (r && r.legs.length) {
      const end = JOURNEY.end;
      polyline(r, 0, end, COL.route, 3.2);
      polyline(r, 0, st.km, COL.done, 3.2);
      g.textAlign = 'left';
      for (const ev of r.events) {
        if (ev.kind !== 'city' || ev.km > end + 1e-6) continue;
        const [x, y] = proj[ev.city],
          stop = st.stops.includes(ev.city) || ev.km === 0;
        sign(ev.city, stop ? 4.2 : 3, 2, COL.route, stop ? COL.stop : COL.sea);
        if (stop) label(WORLD.cities[ev.city].name, x + 7 * u, y - 6 * u, '#fff', ev.km > end - 1e-6 || ev.km === 0);
      }
      for (const ev of r.events) {
        if (ev.kind !== 'border' || ev.km > end) continue;
        const p = WORLD.along(r, ev.km),
          [x, y] = toScreen(p.lat, p.lon);
        g.fillStyle = '#ffd23f';
        g.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
      }
    }
    // the way to the city asked for
    if (ask !== null && isFull()) {
      if (asked && asked.legs.length) polyline(asked, 0, asked.length, '#ffffff', 2.4, [7, 6]);
      const [x, y] = proj[ask];
      sign(ask, 8, 3, '#fff', LANDMARKS.of(WORLD.cities[ask]) ? COL.city : '');
      label(WORLD.cities[ask].name, x + 13 * u, y + 4 * u, '#fff', true);
    }
    const p = JOURNEY.where();
    if (p) {
      const [x, y] = toScreen(p.lat, p.lon),
        at = JOURNEY.stands();
      let thin = 1; // (a broad line would fill the gaps between a crown's points)
      if (at >= 0 && LANDMARKS.of(WORLD.cities[at])) {
        // (it stands under a crown: that is the train's then)
        const w = worn.has(at) ? worn.get(at) * (sx / of.sx) : leastOf(grade());
        LANDMARKS.outline(g, x, y, Math.max(1.25 * w, 6.5 * u));
        thin = 0.6;
      } else {
        g.beginPath();
        g.arc(x, y, 6.5 * u, 0, Math.PI * 2);
      }
      g.fillStyle = COL.train;
      g.fill();
      g.lineWidth = 2 * thin * u;
      g.strokeStyle = '#111';
      g.stroke();
    }
    if (hover >= 0 && hover !== ask && isFull()) {
      const [x, y] = proj[hover];
      sign(hover, 6, 1.5, '#fff');
      const c = WORLD.cities[hover];
      label(c.name + (c.nat ? ' · ' + c.nat : ''), x + 9 * u, y + 4 * u, '#fff', true);
    }
    dirty = going;
  }

  /* the city under the cursor: the biggest within PICK px, else the nearest */
  const PICK = 7;
  function cityAt(ev) {
    const rc = cv.getBoundingClientRect(),
      x = (ev.clientX - rc.left) * dpr,
      y = (ev.clientY - rc.top) * dpr,
      r2 = (PICK * u) ** 2;
    let best = -1,
      bd = Infinity,
      big = -1;
    for (const c of WORLD.cities) {
      if (c.hemi !== CFG.hemi) continue;
      const [cx, cy] = proj[c.id],
        d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d < bd) {
        bd = d;
        best = c.id;
      }
      if (d <= r2 && (big < 0 || c.pop > WORLD.cities[big].pop)) big = c.id;
    }
    return big >= 0 ? big : best;
  }

  /* the card of a city: what is there, how far it is, and whether to go */
  let asked = null;
  function showAsk(id) {
    const c = WORLD.cities[id],
      far = c.hemi !== CFG.hemi, // in the other half of the world: another train runs there
      plan = far ? null : JOURNEY.plan(id),
      cn = WORLD.countries[c.country],
      el = document.getElementById('ask'),
      flag = el.querySelector('canvas'),
      here = !far && (!plan || JOURNEY.stands() === id),
      set = (k, t) => (el.querySelector('.' + k).textContent = t),
      w = WEATHER.there(c),
      many = (n, w) => `${n || 'no'} ${w}${n === 1 ? '' : 's'}`;
    asked = (plan && plan.route) || null;
    ask = id;
    set('t', c.name + (c.nat ? ' · ' + c.nat : ''));
    set(
      's',
      (cn ? cn.name + ' · ' : '') +
        (c.pop / 1e6 >= 1 ? (c.pop / 1e6).toFixed(1) + 'M' : Math.round(c.pop / 1000) + 'k') +
        ` people · ${HUD.degrees(w.deg)}, ${w.text}`
    );
    set('l', LANDMARKS.title(c));
    el.querySelector('.l').classList.toggle('seen', LANDMARKS.seen(c));
    set(
      'w',
      far
        ? 'In the other half of the world, where another train is on a journey of its own'
        : here
          ? 'The train is here'
          : plan.late
            ? 'The train is too close to stop there now'
            : `${fmtKm(plan.km)} · ${many(plan.borders, 'border')} · ${many(plan.stops, 'stop')}`
    );
    set(
      'h',
      here || far || plan.late
        ? ''
        : CFG.timeScale === 1
          ? `about ${fmtDur(plan.hours)}`
          : `about ${fmtDur(plan.hours)} at ${CFG.timeScale}× · ${fmtDur(plan.real)} in real time`
    );
    const go = el.querySelector('[data-act="go"]');
    go.hidden = here || !!(plan && plan.late);
    go.textContent = far ? `Switch to the ${c.hemi === 'W' ? 'West' : 'East'}` : 'Go there';
    el.querySelector('[data-act="no"]').textContent = go.hidden ? 'Close' : 'Cancel';
    if (cn) FLAGS.paint(flag.getContext('2d'), cn.iso, 0, 0, flag.width, flag.height);
    el.hidden = false;
    dirty = true;
  }
  function closeAsk() {
    ask = asked = null;
    document.getElementById('ask').hidden = true;
    dirty = true;
  }

  /* ---------- pointers: a click, dragging, two fingers ---------- */
  const SLOP = 6; // CSS px a click may move
  function pointers() {
    const P = new Map();
    let far = 0,
      apart = 0,
      mid = null;
    const at2 = e => {
      const rc = cv.getBoundingClientRect();
      return [(e.clientX - rc.left) * dpr, (e.clientY - rc.top) * dpr];
    };
    const two = () => {
      const [a, b] = [...P.values()];
      return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    };
    cv.addEventListener('pointerdown', e => {
      FIND.shut();
      if (!isFull() || e.button > 0) return;
      if (!P.size) far = 0;
      P.set(e.pointerId, at2(e));
      held = P;
      if (P.size === 2) ({ d: apart, m: mid } = two());
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {
        /* (one that is up already) */
      }
    });
    cv.addEventListener('pointermove', e => {
      if (!isFull()) return;
      const was = P.get(e.pointerId),
        q = at2(e);
      if (!was) {
        const id = cityAt(e);
        if (id !== hover) {
          hover = id;
          dirty = true;
        }
        return;
      }
      P.set(e.pointerId, q);
      far += Math.hypot(q[0] - was[0], q[1] - was[1]) / dpr;
      if (far < SLOP) return;
      if (P.size === 1) pan(q[0] - was[0], q[1] - was[1], true);
      else if (P.size === 2) {
        const n = two();
        pan(n.m[0] - mid[0], n.m[1] - mid[1], true);
        zoom(n.d / Math.max(1, apart), n.m[0], n.m[1], true);
        ({ d: apart, m: mid } = n);
      }
    });
    const up = e => {
      if (!P.delete(e.pointerId)) return;
      if (P.size) {
        far = SLOP;
        return;
      }
      held = null;
      moved = RT();
      dirty = true;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('click', e => {
      if (!isFull()) HUD.mapView('full');
      else if (far < SLOP) showAsk(cityAt(e));
    });
    cv.addEventListener('mouseleave', () => {
      hover = -1;
      dirty = true;
    });
    cv.addEventListener(
      'wheel',
      e => {
        if (!isFull()) return;
        e.preventDefault();
        zoom(Math.exp(-clamp(e.deltaY, -240, 240) * 0.0032), ...at2(e));
      },
      { passive: false }
    );
  }

  const closer = () => Math.max(1.8, nearest() ** (1 / 5));
  const PAD = {
    // (from the whole map to the nearest in five clicks or so)
    in: () => zoom(closer()),
    out: () => zoom(1 / closer()),
    train: () => {
      const p = JOURNEY.where();
      if (p) look(p.lat, p.lon);
    },
    left: () => pan(W * 0.3, 0),
    right: () => pan(-W * 0.3, 0),
    up: () => pan(0, H * 0.3),
    down: () => pan(0, -H * 0.3),
    E: () => half('E'),
    W: () => half('W'),
  };
  /* the other half of the world: the train there has a journey of its own */
  function half(h) {
    if (h === CFG.hemi) return;
    closeAsk();
    chooseHemi(h);
    sides();
  }
  function sides() {
    for (const h of ['E', 'W'])
      document.querySelector(`#halves [data-pad="${h}"]`).classList.toggle('sel', CFG.hemi === h);
  }

  function init() {
    cv = document.getElementById('map');
    g = cv.getContext('2d');
    base = document.createElement('canvas');
    pointers();
    document.body.classList.toggle('we', CFG.we);
    for (const id of ['pad', 'halves'])
      document.getElementById(id).addEventListener('click', e => {
        const b = e.target.closest('[data-pad]');
        if (b) PAD[b.dataset.pad]();
      });
    document.getElementById('ask').addEventListener('click', e => {
      const act = e.target.dataset.act,
        id = ask;
      if (!act) return;
      closeAsk();
      if (act !== 'go' || id === null) return;
      if (WORLD.cities[id].hemi !== CFG.hemi) {
        // (asked again there: how far it is for that train)
        half(WORLD.cities[id].hemi);
        HUD.mapView('full');
        return void showAsk(id);
      }
      if (!JOURNEY.go(id)) HUD.say('The train is too close to stop there now');
      JOURNEY.save();
      // the destination is set: back to the scene
      HUD.mapView('back');
      BOOK.open(false);
    });
    OFFERS.init();
    FIND.init();
    new ResizeObserver(resize).observe(cv);
    resize();
    sides();
  }

  return {
    init,
    ask: showAsk,
    shut: closeAsk,
    draw,
    /* small or full now, another half of the world: the whole of it again */
    rebuild() {
      view = { ...WHOLE };
      to = { ...WHOLE };
      if (!isFull()) closeAsk();
      resize();
      sides();
      OFFERS.show();
    },
    zoom,
    pan,
    look,
    both,
    settle,
    resize: () => cv && resize(),
    asks: () => ask,
    get view() {
      return { ...view };
    },
    toScreen,
    get dirty() {
      return dirty;
    },
    set dirty(v) {
      dirty = v;
    },
    /* a city's place on the page, CSS pixels (tests click it) */
    cityScreen: id => {
      const rc = cv.getBoundingClientRect();
      return [rc.left + proj[id][0] / dpr, rc.top + proj[id][1] / dpr];
    },
  };
})();
