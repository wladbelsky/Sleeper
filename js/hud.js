'use strict';
/* What is always over the scene (stage 10; the structure is the user's, 2026-12-23): one bar along the top in the manner
   of a station's board of split flaps — what comes next and when, the line of the route (js/strip.js), how far it is
   yet, the hour, the weather with its degrees —, and two buttons under the mini map: the depot, the log. The button that
   opens the map lies on the mini map itself.
   - `update(force)` looks what there is to say, four times a second; `said()` is what it says, in words (tests).
   - A **row of flaps** (`flaps`): cells that turn through a few letters to what they are to show, one after another, by
     `flip(now)` once a frame while any turns; `force` shows it at once. No timers. */
const HUD = (() => {
  const STEP = 0.055, // s a letter
    TURNS = 5, // letters at most before a cell shows what it is to
    LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    $ = id => document.getElementById(id);
  let last = '',
    now = 0,
    said = {},
    shown = null; // degrees, as they were written last
  const turning = new Set();

  /* a row of `n` cells in an element */
  function flaps(el, n) {
    const cells = Array.from({ length: n }, () => {
      const b = document.createElement('b');
      el.append(b);
      return { b, is: '', to: '', n: 0, at: 0 };
    });
    let text = '';
    const show = (q, c) => {
      q.is = c;
      q.b.textContent = c;
    };
    const row = {
      set(t, force) {
        t = t.toUpperCase();
        if (t === text && !force) return;
        text = t;
        cells.forEach((q, i) => {
          const c = t[i] || '';
          if (force) {
            q.n = 0;
            q.b.className = '';
            if (q.is !== c) show(q, c);
          } else if (c !== q.to || q.is !== c) {
            q.n = c === '' || c === ' ' ? 1 : 2 + Math.floor(Math.random() * (TURNS - 1));
            q.at = now + i * 0.035;
          }
          q.to = c;
        });
        if (force) turning.delete(row);
        else turning.add(row);
      },
      turn() {
        let any = false;
        for (const q of cells) {
          if (!(q.n > 0)) continue;
          any = true;
          if (now < q.at) continue;
          q.at = now + STEP;
          q.n--;
          q.b.className = q.n % 2 ? 'half' : '';
          show(q, q.n ? LETTERS[Math.floor(Math.random() * LETTERS.length)] : q.to);
        }
        return any;
      },
      text: () =>
        cells
          .map(q => q.is || ' ')
          .join('')
          .trimEnd(),
    };
    return row;
  }
  function flip(t) {
    now = t;
    for (const r of turning) if (!r.turn()) turning.delete(r);
  }
  let F = {};

  const set = (id, t) => {
    const n = $(id);
    if (n && n.textContent !== t) n.textContent = t;
  };
  const hide = (id, on) => {
    const n = $(id);
    if (n.hidden !== on) n.hidden = on;
  };
  /* What comes next stands on 15 flaps, or on 18 narrower ones in the same room (style.css `.long`); a name longer yet
     is shown a part after another, broken between its words (the user, 2026-12-23: "DEMOCRATIC" was all there was) */
  const NEXT = 15,
    LONG = 18,
    LEAF = 3.2, // s a part
    SHORT = { 'Democratic Republic of the Congo': 'DR Congo', 'Republic of the Congo': 'Congo' };
  const leaves = s => {
    if (s.length <= LONG) return [s];
    const out = [];
    let line = '';
    for (let w of s.match(/[^\s\-–]+[\-–]?\s*/g)) {
      if ((line + w.trimEnd()).length > LONG && line) {
        out.push(line.trimEnd());
        line = '';
      }
      for (; w.trimEnd().length > LONG; w = w.slice(LONG)) out.push(w.slice(0, LONG));
      line += w;
    }
    out.push(line.trimEnd());
    return out;
  };
  let named = '', // the name on the flaps, and since when
    since = 0;
  const small = () => innerWidth <= 760 || innerHeight <= 480;

  /* °C → as it is written */
  function degrees(c) {
    const t = Math.round(CFG.degrees === 'F' ? (c * 9) / 5 + 32 : c);
    return `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`;
  }
  function update(force) {
    const st = JOURNEY.st,
      r = JOURNEY.route;
    if (!r) return;
    const C = WORLD.cities,
      name = c => (WORLD.countries[c] || {}).name || '',
      cn = WORLD.countries[WORLD.countryAt(r, st.km)],
      ns = JOURNEY.nextStop,
      here = C[JOURNEY.origin()].name,
      bogies = ev => `Changing gauge: ${ev.g[0]} → ${ev.g[1]} mm`,
      wagons = TRAIN.exchanging && `${TRAIN.exchanging.to ? 'Leaving wagons at' : 'Taking on wagons at'} ${here}`,
      phase = {
        run: GAUGE.now()
          ? bogies(GAUGE.now())
          : STRAIT.text() ||
            LOOP.text() ||
            JUNCTION.text() ||
            (WATER.crossing() ? `Crossing the ${WATER.crossing()}` : WONDER.text() || 'Under way'),
        dwell: TRAIN.exchanging
          ? wagons
          : JOURNEY.gauge
            ? bogies(JOURNEY.gauge)
            : JOURNEY.port
              ? STRAIT.text()
              : JOURNEY.border
                ? (TRAIN.shunting ? 'Changing locomotives' : 'At the border') +
                  `: ${name(JOURNEY.border.from)} → ${name(JOURNEY.border.to)}`
                : TRAIN.shunting || TRAIN.wrong()
                  ? `Changing ${TRAIN.shunting && TRAIN.shunting.all ? 'trains' : 'locomotives'} at ${here}`
                  : 'Stopped at ' + here,
        arrived: TRAIN.exchanging ? wagons : r.legs.length ? 'Arrived at ' + here : 'Waiting for a destination',
        idle: 'Waiting',
      }[st.phase],
      // what comes next: on the flaps, over the hour it comes at
      far = ns && fmtKm(ns.km - st.km),
      next = !ns
        ? here
        : ns.kind === 'gauge'
          ? `${ns.g[1]} mm`
          : ns.kind === 'shore'
            ? ns.way === 'on'
              ? 'Ferry'
              : 'Ashore'
            : ns.kind === 'border'
              ? name(ns.to)
              : C[ns.city].name,
      in_ = !ns ? '' : (ns.kind === 'gauge' ? 'gauge changes, ' : ns.kind === 'border' ? 'border, ' : 'in ') + far,
      when = ns ? STRIP.hour(Date.now() + JOURNEY.eta(ns.km) * 3600e3, C[ns.city ?? WORLD.lastCity(r, st.km)].tz) : '',
      waits = st.phase === 'arrived' || !r.legs.length,
      // (sent elsewhere where the way could not be changed at once: from the next city on)
      then = st.pendingTo !== undefined ? `, then ${C[st.pendingTo].name}` : '',
      left = !waits
        ? `${fmtKm(Math.max(0, r.length - st.km))} to ${C[r.to].name}${then}`
        : CFG.autoNext && r.legs.length
          ? 'The next city in'
          : 'Choose a city on the map',
      eta = !waits
        ? fmtDur(JOURNEY.eta()).replace('min', 'm').replace('days', 'd')
        : CFG.autoNext && r.legs.length
          ? `${Math.max(0, Math.ceil(st.wait))} s`
          : '',
      // (the last word of it: whose time it is)
      clock = clockText(),
      sky = WEATHER.text(),
      deg = WEATHER.here();
    // (not to and fro between two numbers)
    if (shown === null || force || Math.abs(deg - shown) > 0.7) shown = Math.round(deg);
    const temp = degrees(shown),
      where = phase + (cn && !JOURNEY.border && !STRAIT.checking() ? ' · ' + cn.name : '');
    dusk();
    const all = {
        phase: where,
        next,
        in: in_,
        when,
        left,
        eta,
        clock: clock.slice(0, 5),
        zone: clock.slice(6),
        sky,
        temp,
      },
      s = JSON.stringify(all) + small();
    if (next !== named || force) {
      named = next;
      since = now;
    }
    // (parts of a long name turn while nothing else changes)
    const parts = leaves(SHORT[next] || next),
      part = parts[Math.floor(Math.max(0, now - since) / LEAF) % parts.length];
    if (!force && s === last) {
      if (parts.length > 1) F.next.set(part);
      return;
    }
    last = s;
    said = all;
    set('phase', where);
    set('in', in_);
    set('left', left);
    // (a phone's bar has no room for the weather's own flaps: its words stand over the clock)
    set('zone', small() ? `${temp} ${sky}` : all.zone);
    set('sky', sky);
    hide('b-when', !ns);
    $('f-next').classList.toggle('long', parts.length > 1 || part.length > NEXT);
    F.next.set(part, force);
    F.when.set(when, force);
    F.eta.set(eta, force);
    F.clock.set(all.clock, force);
    F.temp.set(temp.padStart(4), force);
    document.body.classList.toggle('waiting', waits && !CFG.autoNext);
    const trip = !r.legs.length ? C[r.to].name : `${C[r.from].name} → ${C[r.to].name}`;
    if ($('hud').title !== trip) $('hud').title = trip;
  }
  /* The books — the log, the depot — are read in the dark while it is night where the train is, by the light of a torch
     that is held where the mouse is (the user, 2026-12-23); a finger holds it where it last touched, and before either
     has moved it lies in the middle. `--dusk` 0 … 1, `--mx`, `--my`: style.css, "by night" */
  let dark = -1;
  function dusk() {
    const d = Math.round(KIT.U.night.value * 50) / 50;
    if (d === dark) return;
    dark = d;
    document.documentElement.style.setProperty('--dusk', d);
  }
  function torch(e) {
    const s = document.documentElement.style;
    s.setProperty('--mx', e.clientX + 'px');
    s.setProperty('--my', e.clientY + 'px');
  }
  /* mini (or hidden, by the property) over the scene; full to choose where to go. 'back': from full to the setting */
  function mapView(v) {
    if (v === 'back') v = CFG.mapView;
    if (document.body.dataset.map === v) return;
    document.body.dataset.map = v;
    pressed('mapbtn', v === 'full', 'Open the map to choose where to go', 'Close the map');
    MAP.rebuild();
  }
  /* a button that shuts what it has opened: a cross while that is open */
  function pressed(id, on, open, shut) {
    const b = $(id);
    b.classList.toggle('on', on);
    b.title = on ? shut : open;
  }
  function init() {
    F = {
      next: flaps($('f-next'), LONG),
      when: flaps($('f-when'), 5),
      eta: flaps($('f-eta'), 9),
      clock: flaps($('f-clock'), 5),
      temp: flaps($('f-temp'), 4),
    };
    $('mapbtn').addEventListener('click', () => mapView(document.body.dataset.map === 'full' ? 'back' : 'full'));
    mapView(CFG.mapView);
    for (const k of ['pointermove', 'pointerdown']) addEventListener(k, torch, { passive: true });
    DEPOT.init();
    BOOK.init();
    // a click on a vehicle of one's own train: the camera goes to it (again on it: it stays there — the user,
    // 2026-12-22); on the locomotive: back to it — not to the middle of the terminal it stands at (the user, 2026-12-23)
    $('c').addEventListener('click', e => {
      const i = CAM.pick(e.clientX, e.clientY);
      // (a click beside the train does nothing — the user, 2026-12-22)
      if (i < 0) return;
      CAM.focus(i);
      DEPOT.pick(TRAIN.vehicles()[i].item);
    });
  }
  return {
    init,
    update,
    flip,
    mapView,
    pressed,
    flaps,
    degrees,
    leaves,
    said: () => said,
    rows: () => Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f.text()])),
    turning: () => turning.size,
  };
})();
