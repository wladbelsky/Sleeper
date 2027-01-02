'use strict';
/* The line strip (stage 4): the route as a line of a metro's plan, in the bar over the scene (js/hud.js). The train stands still on it, a
   little in from the left — as it does in the scene —, and the line runs past under it: every city of the route a
   dot, evenly spaced whatever the kilometres between; a stop a ring with its name, its name in the country's own
   script and the hour the train is there; a border a bar with the two countries' codes and flags (longer where the
   train is stopped and looked at); a bridge and a ferry drawn
   on the line itself. The end of the line is pinned at the right while it is out of sight.
   A click on a city ahead makes it a stop, or no stop any more (`JOURNEY.halt`).
   Drawn on a canvas of its own, only when the line has moved by a third of a pixel or something on it has changed. */
const STRIP = (() => {
  const H = 74, // px
    AT = 0.2, // where the train stands, of the width
    LINE_Y = 25,
    COL = {
      line: '#e8452c',
      done: '#8fa3b3',
      ink: '#e8eef3',
      dim: '#aebdca',
      dot: '#12161b',
      train: '#ffd23f',
      water: '#78c8ff',
      bridge: '#f0dca0',
    };
  let cv,
    g,
    W = 0,
    dpr = 1,
    nodes = [],
    of = null,
    last = '',
    geo = null, // as it was drawn last: { x0, u, step, R }
    hot = -1, // the city under the mouse
    note = null; // what a click came to: { city, text, till }

  /* the route's events as nodes in a row: { ev, km, x: its place in units of a city's step } — a border or a
     crossing between two cities takes no step of its own */
  function lay(r, stops, end) {
    nodes = [];
    let x = 0,
      prev = null;
    for (const ev of r.events) {
      if (ev.kind === 'shore' || ev.km > end + 1e-6) continue;
      if (ev.kind !== 'city') {
        nodes.push({ ev, km: ev.km, x: null });
        continue;
      }
      if (prev) x += 1;
      const n = { ev, km: ev.km, x, stop: stops.has(ev.city) || ev.km === 0 };
      // (what lies between it and the city before: by its share of the way)
      for (let i = nodes.length - 1; i >= 0 && nodes[i].x === null; i--)
        nodes[i].x = prev.x + 0.15 + 0.7 * ((nodes[i].km - prev.km) / Math.max(1e-6, ev.km - prev.km));
      nodes.push(n);
      prev = n;
    }
  }
  /* km along the route → units along the strip */
  function unit(km) {
    let a = nodes[0];
    for (const b of nodes) {
      if (b.ev.kind !== 'city') continue;
      if (b.km >= km) return b === a ? a.x : a.x + ((b.x - a.x) * (km - a.km)) / Math.max(1e-6, b.km - a.km);
      a = b;
    }
    return a.x;
  }
  /* the hour the train is at km of the route, in that city's zone (or the PC's), with the days between */
  const FMT = new Map();
  function hour(ms, tz) {
    const key = CFG.timeMode === 'pc' ? '' : tz;
    if (!FMT.has(key)) {
      let f;
      try {
        f = new Intl.DateTimeFormat('en-GB', { ...HM, ...(key ? { timeZone: key } : {}) });
      } catch (e) {
        f = new Intl.DateTimeFormat('en-GB', HM);
      }
      FMT.set(key, f);
    }
    return FMT.get(key).format(ms);
  }
  function when(n) {
    // (it is there: when it came)
    if (JOURNEY.came() && n.ev.city === JOURNEY.st.to) return hour(JOURNEY.came(), WORLD.cities[n.ev.city].tz);
    const h = JOURNEY.eta(n.km),
      days = Math.floor(h / 24);
    return hour(Date.now() + h * 3600e3, WORLD.cities[n.ev.city].tz) + (days ? ` +${days}d` : '');
  }

  function resize() {
    const w = cv.clientWidth,
      d = Math.min(devicePixelRatio || 1, 2) * UI.small;
    if (w === W && d === dpr) return;
    W = w;
    dpr = d;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    last = '';
  }
  const fit = (t, w) => {
    if (g.measureText(t).width <= w) return t;
    while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1);
    return t.trimEnd() + '…';
  };

  function draw(force) {
    const r = JOURNEY.route,
      st = JOURNEY.st,
      on = !!r && r.legs.length > 0 && CFG.strip && document.body.dataset.map !== 'full';
    if (cv.hidden === on) cv.hidden = !on;
    if (!on) return false;
    resize();
    if (!(W > 0)) return false;
    // (it ends where the trip does: at the next city, where the train was sent another way from there)
    const stopsKey = st.stops.join() + '|' + JOURNEY.end;
    if (of !== r || nodes.stops !== stopsKey) {
      lay(r, new Set(st.stops), JOURNEY.end);
      nodes.stops = stopsKey;
      of = r;
      last = '';
    }
    if (note && RT() > note.till) note = null;
    const step = Math.max(92, Math.min(150, W / 9)),
      x0 = Math.round(W * AT),
      u = unit(st.km),
      px = n => x0 + (n.x - u) * step,
      sig = [Math.round(u * step * 3), Math.floor(Date.now() / 60000), st.phase, CFG.timeMode, CFG.timeScale, hot]
        .concat(note ? note.text : '')
        .join();
    if (!force && sig === last) return false;
    last = sig;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const end = nodes[nodes.length - 1],
      pin = px(end) > W - 60,
      R = pin ? W - 170 : W,
      a = Math.max(-20, px(nodes[0])),
      b = Math.min(R, px(end));
    geo = { x0, u, step, R };
    // the line: what is behind the train, what is ahead
    g.lineCap = 'round';
    const run = (xa, xb, col, w = 5, dash = []) => {
      if (xb <= xa) return;
      g.strokeStyle = col;
      g.lineWidth = w;
      g.setLineDash(dash);
      g.beginPath();
      g.moveTo(xa, LINE_Y);
      g.lineTo(xb, LINE_Y);
      g.stroke();
      g.setLineDash([]);
    };
    run(a, Math.min(x0, b), COL.done);
    run(x0, b, COL.line);
    if (pin) run(R + 10, W - 34, COL.line, 5, [0.1, 11]);
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    // what the line crosses
    let was = -99;
    for (const n of nodes) {
      const x = px(n);
      if (n.ev.kind === 'city' || x < -40 || x > R + 10) continue;
      if (n.ev.kind === 'border') {
        const [f, t] = [n.ev.from, n.ev.to].map(c => (WORLD.countries[c] || {}).iso || '?');
        g.fillStyle = COL.ink;
        const l = n.ev.check ? 10 : 6;
        was = x;
        g.fillRect(x - 1.5, LINE_Y - l, 3, 2 * l);
        // (code and flag, flag and code)
        g.font = '600 10px "Segoe UI", system-ui, sans-serif';
        FLAGS.paint(g, f, x - 18, 3, 15, 10);
        FLAGS.paint(g, t, x + 3, 3, 15, 10);
        g.textAlign = 'right';
        g.fillText(f, x - 21, 12);
        g.textAlign = 'left';
        g.fillText(t, x + 21, 12);
        g.textAlign = 'center';
      } else if (n.ev.kind === 'gauge') {
        // (just after its border: a sleeper across the line with two rails that change their width)
        const X = Math.max(x, was + 13);
        g.strokeStyle = COL.train;
        g.lineWidth = 2;
        g.beginPath();
        const [p, q] = n.ev.g[0] > n.ev.g[1] ? [6, 3.5] : [3.5, 6];
        for (const s of [-1, 1]) {
          g.moveTo(X - 7, LINE_Y + s * p);
          g.lineTo(X - 1, LINE_Y + s * p);
          g.lineTo(X + 1, LINE_Y + s * q);
          g.lineTo(X + 7, LINE_Y + s * q);
        }
        g.stroke();
      } else {
        // (the line's own stretch over the water: a ferry's waves, a bridge's two rails; a tunnel's are broken)
        const col = n.ev.kind === 'ferry' ? COL.water : COL.bridge;
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.beginPath();
        if (n.ev.kind === 'tunnel') g.setLineDash([3, 3]);
        for (const dy of [-6, 6])
          for (let i = 0; i <= 16; i++) {
            const X = x - 16 + i * 2,
              Y = LINE_Y + dy + (n.ev.kind === 'ferry' ? Math.sin(i * 1.2) * 1.8 : 0);
            if (i) g.lineTo(X, Y);
            else g.moveTo(X, Y);
          }
        g.stroke();
        g.setLineDash([]);
      }
    }
    const label = (n, x, w, align = 'center') => {
      const c = WORLD.cities[n.ev.city],
        past = n.km < st.km - 1e-6;
      g.textAlign = align;
      g.font = (n.stop ? '600 14px' : '12px') + ' "Segoe UI", system-ui, sans-serif';
      g.fillStyle = past ? COL.done : n.stop ? COL.ink : COL.dim;
      g.fillText(fit(c.name, w), x, LINE_Y + (n.stop ? 25 : 22));
      if (note && note.city === n.ev.city) {
        g.font = '12px "Segoe UI", system-ui, sans-serif';
        g.fillStyle = COL.train;
        g.fillText(fit(note.text, w), x, LINE_Y + 41);
        return;
      }
      if (!n.stop || n.km === 0) return;
      g.font = '12px "Segoe UI", system-ui, sans-serif';
      g.fillStyle = past ? COL.done : COL.dim;
      const t = past ? c.nat : when(n) + (c.nat ? ' · ' + c.nat : '');
      if (t) g.fillText(fit(t, w), x, LINE_Y + 41);
    };
    const dot = (n, x) => {
      const past = n.km < st.km - 1e-6;
      if (n.ev.city === hot) {
        g.beginPath();
        g.arc(x, LINE_Y, 12, 0, 7);
        g.fillStyle = '#ffd23f55';
        g.fill();
      }
      g.beginPath();
      g.arc(x, LINE_Y, n.stop ? 7 : 4, 0, 7);
      g.fillStyle = n.stop ? COL.dot : past ? COL.done : COL.ink;
      g.fill();
      if (n.stop) {
        g.lineWidth = 3;
        g.strokeStyle = past ? COL.done : COL.ink;
        g.stroke();
      }
    };
    for (const n of nodes) {
      const x = px(n);
      if (n.ev.kind !== 'city' || x < -60 || x > R - (pin ? 30 : 0)) continue;
      dot(n, x);
      label(n, x, step - 10);
    }
    if (pin) {
      dot(end, W - 26);
      label(end, W - 6, 165, 'right');
    }
    // the train: an arrow the way it runs
    g.fillStyle = COL.train;
    g.strokeStyle = COL.dot;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + 13, LINE_Y);
    g.lineTo(x0 + 4, LINE_Y - 8);
    g.lineTo(x0 - 13, LINE_Y - 8);
    g.lineTo(x0 - 13, LINE_Y + 8);
    g.lineTo(x0 + 4, LINE_Y + 8);
    g.closePath();
    g.fill();
    g.stroke();
    return true;
  }

  function init() {
    cv = document.getElementById('strip');
    g = cv.getContext('2d');
    /* the city ahead at a place of the canvas, one the train can be told to stop in or not to */
    const at = e => {
      const r = JOURNEY.route;
      if (!geo || !r) return null;
      // (in the canvas' own px, whatever the interface's size is)
      // (older engines give the box without the interface's zoom)
      const rc = cv.getBoundingClientRect(),
        z = UI.small > 1.01 && Math.abs(rc.width - W) < 2 ? UI.small : 1,
        x = ((e.clientX - rc.left * z) * W) / Math.max(1, rc.width * z);
      if (x > geo.R) return null;
      let best = null,
        d = geo.step / 2;
      for (const n of nodes) {
        if (n.ev.kind !== 'city' || n.km < JOURNEY.st.km + 1e-6 || n.ev.city === JOURNEY.st.to) continue;
        const k = Math.abs(geo.x0 + (n.x - geo.u) * geo.step - x);
        if (k < d) ((d = k), (best = n));
      }
      return best;
    };
    cv.addEventListener('click', e => {
      const n = at(e);
      if (!n) return;
      const is = JOURNEY.halt(n.ev.city);
      if (is === 'late') note = { city: n.ev.city, text: 'Too close to change', till: RT() + 3 };
      else if (is) note = { city: n.ev.city, text: is === 'on' ? 'Will stop' : 'Will run through', till: RT() + 2 };
      HUD.update(true);
      draw(true);
    });
    cv.addEventListener('pointermove', e => {
      const n = e.pointerType === 'touch' ? null : at(e);
      hot = n ? n.ev.city : -1;
      cv.style.cursor = n ? 'pointer' : '';
      cv.title = n ? (n.stop ? 'Run through ' : 'Stop in ') + WORLD.cities[n.ev.city].name : '';
    });
    cv.addEventListener('pointerleave', () => (hot = -1));
  }
  return { init, draw, hour, unit: km => (nodes.length ? unit(km) : 0), nodes: () => nodes };
})();
