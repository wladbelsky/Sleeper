'use strict';
/* The map (2D canvas): land and borders, the rail graph, cities by size, the route, the train. Kavrayskiy VII.
   - mini (`body[data-map=mini]`): a small map in a corner, centred on the train (`MINI_SPAN` degrees across), redrawn
     as the train moves on; a click opens the full map;
   - full: the whole hemisphere round its own central meridian; a click picks the city nearest to it (the biggest within
     `PICK` px) and asks before the train goes there. */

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
  };
  let cv,
    g,
    base,
    W = 0,
    H = 0,
    dpr = 1;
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
    sx = Math.min((W * (1 - 2 * pad)) / (x2 - x1), (H * (1 - 2 * pad) - 60 * dpr) / (la2 - la1));
    ox = W / 2 - ((x1 + x2) / 2) * sx;
    oy = H / 2 + 20 * dpr + ((la1 + la2) / 2) * sx;
    for (const c of WORLD.cities) proj.push(toScreen(c.lat, c.lon));
  }

  function drawBase() {
    const b = base.getContext('2d');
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
            if (xy.length && Math.abs(q[0] - xy[xy.length - 1][0]) > W * 0.5) torn = true;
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
      b.lineWidth = dpr;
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
      b.setLineDash(e.kind === 'ferry' ? [4 * dpr, 4 * dpr] : e.kind === 'tunnel' ? [1.5 * dpr, 2 * dpr] : []);
      b.strokeStyle = COL[e.kind === 'land' ? 'edge' : e.kind];
      b.lineWidth = (e.kind === 'land' ? 1 : 1.6) * dpr;
      b.stroke();
    }
    b.setLineDash([]);
    // cities by size
    for (const c of WORLD.cities) {
      if (c.hemi !== CFG.hemi) continue;
      const [x, y] = proj[c.id];
      b.beginPath();
      b.arc(x, y, (0.9 + Math.sqrt(c.pop / 1e6) * 1.4) * dpr, 0, Math.PI * 2);
      b.fillStyle = COL.city;
      b.globalAlpha = c.pop >= 1e6 ? 0.95 : 0.55;
      b.fill();
    }
    b.globalAlpha = 1;
    // names of the biggest
    b.font = `${11 * dpr}px "Segoe UI", system-ui, sans-serif`;
    b.fillStyle = 'rgba(220,230,240,.75)';
    b.textAlign = 'left';
    const placed = [];
    const big = isFull() ? 3e6 : 4e5;
    for (const c of [...WORLD.cities].filter(c => c.hemi === CFG.hemi && c.pop >= big).sort((p, q) => q.pop - p.pop)) {
      const [x, y] = proj[c.id],
        w = b.measureText(c.name).width;
      const box = [x + 5 * dpr, y - 12 * dpr, w, 14 * dpr];
      if (
        placed.some(
          p => p[0] < box[0] + box[2] && box[0] < p[0] + p[2] && p[1] < box[1] + box[3] && box[1] < p[1] + p[3]
        )
      )
        continue;
      placed.push(box);
      b.fillText(c.name, x + 5 * dpr, y + 4 * dpr);
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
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

  function polyline(r, k0, k1, col, width) {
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
      if (first || Math.abs(x - px) > W * 0.5) g.moveTo(x, y);
      else g.lineTo(x, y);
      first = false;
      px = x;
    }
    g.strokeStyle = col;
    g.lineWidth = width * dpr;
    g.lineJoin = g.lineCap = 'round';
    g.stroke();
  }

  function label(text, x, y, col, bold) {
    g.font = `${bold ? 600 : 400} ${12 * dpr}px "Segoe UI", system-ui, sans-serif`;
    g.lineWidth = 3 * dpr;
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
    g.drawImage(base, 0, 0);
    const r = JOURNEY.route,
      st = JOURNEY.st;
    if (r && r.legs.length) {
      polyline(r, 0, r.length, COL.route, 3.2);
      polyline(r, 0, st.km, COL.done, 3.2);
      g.textAlign = 'left';
      for (const ev of r.events) {
        if (ev.kind !== 'city') continue;
        const [x, y] = proj[ev.city],
          stop = st.stops.includes(ev.city) || ev.km === 0;
        g.beginPath();
        g.arc(x, y, (stop ? 4.2 : 3) * dpr, 0, Math.PI * 2);
        g.fillStyle = stop ? COL.stop : COL.sea;
        g.fill();
        g.lineWidth = 2 * dpr;
        g.strokeStyle = COL.route;
        g.stroke();
        if (stop) label(WORLD.cities[ev.city].name, x + 7 * dpr, y - 6 * dpr, '#fff', ev.city === r.to || ev.km === 0);
      }
      for (const ev of r.events) {
        if (ev.kind !== 'border') continue;
        const p = WORLD.along(r, ev.km),
          [x, y] = toScreen(p.lat, p.lon);
        g.fillStyle = '#ffd23f';
        g.fillRect(x - 2.5 * dpr, y - 2.5 * dpr, 5 * dpr, 5 * dpr);
      }
    }
    const p = JOURNEY.where();
    if (p) {
      const [x, y] = toScreen(p.lat, p.lon);
      g.beginPath();
      g.arc(x, y, 6.5 * dpr, 0, Math.PI * 2);
      g.fillStyle = COL.train;
      g.fill();
      g.lineWidth = 2 * dpr;
      g.strokeStyle = '#111';
      g.stroke();
    }
    if (hover >= 0 && !ask && isFull()) {
      const [x, y] = proj[hover];
      g.beginPath();
      g.arc(x, y, 6 * dpr, 0, Math.PI * 2);
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5 * dpr;
      g.stroke();
      const c = WORLD.cities[hover];
      label(c.name + (c.nat ? ' · ' + c.nat : ''), x + 9 * dpr, y + 4 * dpr, '#fff', true);
    }
    dirty = false;
  }

  /* the city under the cursor: the biggest within PICK px, else the nearest */
  const PICK = 7;
  function cityAt(ev) {
    const rc = cv.getBoundingClientRect(),
      x = (ev.clientX - rc.left) * dpr,
      y = (ev.clientY - rc.top) * dpr,
      r2 = (PICK * dpr) ** 2;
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

  function showAsk(id) {
    const r = WORLD.route(JOURNEY.origin(), id),
      c = WORLD.cities[id],
      el = document.getElementById('ask');
    ask = id;
    el.querySelector('.t').textContent = c.name + (c.nat ? ' · ' + c.nat : '');
    const cn = WORLD.countries[c.country];
    el.querySelector('.s').textContent =
      (cn ? cn.name + ' · ' : '') +
      (c.pop / 1e6 >= 1 ? (c.pop / 1e6).toFixed(1) + 'M' : Math.round(c.pop / 1000) + 'k') +
      ' people' +
      (r ? ' · ' + fmtKm(r.length) + ' · about ' + fmtDur(r.hours / CFG.timeScale) : '');
    el.hidden = false;
    dirty = true;
  }

  function init() {
    cv = document.getElementById('map');
    g = cv.getContext('2d');
    base = document.createElement('canvas');
    cv.addEventListener('mousemove', e => {
      if (!isFull()) return;
      const id = cityAt(e);
      if (id !== hover) {
        hover = id;
        dirty = true;
      }
    });
    cv.addEventListener('mouseleave', () => {
      hover = -1;
      dirty = true;
    });
    cv.addEventListener('click', e => (isFull() ? showAsk(cityAt(e)) : HUD.mapView('full')));
    document.getElementById('ask').addEventListener('click', e => {
      const act = e.target.dataset.act;
      if (act === 'go' && ask != null) JOURNEY.go(ask);
      if (act) {
        ask = null;
        document.getElementById('ask').hidden = true;
        JOURNEY.save();
        dirty = true;
        // the destination is set: back to the scene
        if (act === 'go') {
          HUD.mapView('back');
          BOOK.open(false);
        }
      }
    });
    new ResizeObserver(resize).observe(cv);
    resize();
  }

  return {
    init,
    ask: showAsk,
    draw,
    rebuild: () => resize(),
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
