'use strict';
/* The log book (stage 8): what js/log.js knows, to leaf through — a panel over the scene, clicks only (Wallpaper
   Engine passes no wheel and no keys: whatever is long has pages).
   - Journey: the numbers;
   - Map: the whole world, every line the train has run on in red;
   - Cards: the postcards (js/card.js), the newest first; a click enlarges one;
   - Atlas: continents → countries with how many of their cities the train has stopped in → their cities; one it has
     been to shows its card, any other of this half of the world may be asked for as the next destination.
   - Awards: the medals (js/awards.js), what for, how far, what each opens.
   And the card that slides in when the train stops somewhere for the first time, or at the end of a trip
   (`update`; property `postcards`). */
const BOOK = (() => {
  const TABS = { journey: 'Journey', map: 'Map', cards: 'Postcards', atlas: 'Atlas', awards: 'Awards' },
    GRID = [3, 2], // postcards on a page
    NATIONS = 24, // countries on a page
    CITIES = 60, // cities on a page
    MEDALS = 12, // awards on a page
    SHOWN = 16; // s: a card after an arrival
  let el,
    pop,
    tab = 'journey',
    page = 0,
    card = -1, // the card enlarged
    cont = '',
    land = -1, // the country looked at
    turn = 0; // (what was still being drawn for another page is dropped)
  const C = WORLD.cities,
    N = WORLD.countries,
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    btn = (act, arg, text, off, cls = '') =>
      `<button data-act="${act}" data-arg="${esc(arg)}"${off ? ' disabled' : ''}${cls ? ` class="${cls}"` : ''}>${text}</button>`,
    big = x => Math.round(x).toLocaleString('en-US');

  /* the cities of every country, the biggest first */
  const OF = N.map(() => []);
  for (const c of C) OF[c.country].push(c.id);
  for (const l of OF) l.sort((a, b) => C[b].pop - C[a].pop);
  const LANDS = N.map((n, i) => i).filter(i => OF[i].length),
    CONTS = ['Europe', 'Asia', 'Africa', 'Oceania', 'North America', 'South America'],
    contOf = i => (CONTS.includes(N[i].cont) ? N[i].cont : 'Africa'),
    been = i => OF[i].reduce((a, id) => a + LOG.cities.has(id), 0);

  /* a flag as a picture */
  const FLAG = {};
  function flag(iso) {
    if (!FLAG[iso]) {
      const c = Object.assign(document.createElement('canvas'), { width: 45, height: 30 });
      FLAGS.paint(c.getContext('2d'), iso, 0, 0, 45, 30);
      FLAG[iso] = c.toDataURL();
    }
    return `<img class="flag" src="${FLAG[iso]}" alt="">`;
  }
  const cards = () => [...LOG.cities].sort((a, b) => b[1].no - a[1].no).map(([id]) => id);

  /* ---------- the pages ---------- */
  function journey() {
    const S = LOG.S,
      at = q => (q ? esc(q[1]) : ''),
      lat = q => (q ? `${Math.abs(q[0]).toFixed(1)}° ${q[0] < 0 ? 'S' : 'N'}` : '–'),
      km = q => (q ? fmtKm(q[0]) : '–'),
      row = (name, v, more = '') => `<div class="n"><span>${name}</span><b>${v}</b><i>${more}</i></div>`,
      lands = Object.keys(S.countries).length,
      rivers = Object.entries(S.rivers).sort((a, b) => b[1] - a[1]),
      days = S.since ? Math.floor((Date.now() - S.since) / 864e5) + 1 : 0;
    return (
      `<div class="sum"><b>${fmtKm(S.km)}</b><span>${(S.km / 40075).toFixed(2)} times round the Earth · ${fmtKm(S.road)} of them on screen${days > 0 ? ` · day ${big(days)}` : ''}</span></div>` +
      '<div class="nums">' +
      row('Cities stopped in', big(LOG.cities.size), `of ${big(C.length)}`) +
      row('Countries', big(lands), `of ${LANDS.length}`) +
      row('Trips', big(S.trips), 'completed') +
      row('Longest trip', km(S.trip), at(S.trip)) +
      row('Under way', fmtDur(S.hours), S.km ? `${big((100 * S.night) / S.km)}% of the distance by night` : '') +
      row(
        'Borders crossed',
        big(S.borders),
        S.gauges ? `${big(S.gauges)} change${S.gauges === 1 ? '' : 's'} of gauge` : ''
      ) +
      row(
        'Rivers crossed',
        big(rivers.reduce((a, r) => a + r[1], 0)),
        rivers.length ? 'most often the ' + esc(rivers[0][0]) : ''
      ) +
      row('Ferries', big(S.ferry), S.ferryKm ? `${fmtKm(S.sea)} at sea` : '') +
      row('Sea bridges', big(S.bridge), S.bridgeKm ? `the longest ${km(S.bridgeKm)}, ${at(S.bridgeKm)}` : '') +
      row(
        'Tunnels under the sea',
        big(S.tunnel),
        S.tunnelKm ? `the longest ${km(S.tunnelKm)}, ${at(S.tunnelKm)}` : ''
      ) +
      row('Farthest north', lat(S.north), at(S.north)) +
      row('Farthest south', lat(S.south), at(S.south)) +
      row('Highest point', S.high ? fmtM(S.high[0]) : '–', at(S.high)) +
      row('Equator', big(S.equator), S.equator === 1 ? 'crossing' : 'crossings') +
      row('Passengers', big(S.people), 'carried') +
      row('Freight', big(S.tonnes) + ' t', 'delivered') +
      '</div>' +
      `<div class="pager take">${btn('save', '', 'Copy save code')}<span id="took">Your log, train and journeys as one line of text: paste it into the settings on another computer, where it replaces what is there</span></div>` +
      // (a code was loaded here: the way back)
      (SAVE.before()
        ? `<div class="pager take">${btn('undo', '', 'Bring the old log back')}<span>A save code was loaded here on ${day(SAVE.before().at)}. This puts back the log, the train and the journeys there were before it</span></div>`
        : '')
    );
  }
  function pager(n, per, what) {
    const last = Math.max(0, Math.ceil(n / per) - 1);
    page = Math.min(page, last);
    return last
      ? `<div class="pager">${btn('prev', '', '‹', page === 0)}<span>${page + 1} / ${last + 1}</span>${btn('next', '', '›', page === last)}</div>`
      : `<div class="pager"><span>${what || ''}</span></div>`;
  }
  const day = ms => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const canGo = id => JOURNEY.stands() !== id || C[id].hemi !== CFG.hemi;
  function postcards() {
    const all = cards();
    if (!all.length) return '<div class="none">The first postcard comes with the first stop.</div>';
    if (card >= 0) {
      const i = all.indexOf(card);
      return (
        `<div class="one wait"><canvas data-card="${card}"></canvas></div>` +
        `<div class="pager">${btn('newer', '', '‹', i <= 0)}${btn('all', '', 'All postcards')}${
          canGo(card) ? btn('go', card, 'Go there') : ''
        }${
          // (Wallpaper Engine's page can save no file)
          CFG.we ? '' : btn('picture', card, 'Save as a picture')
        }${btn('older', '', '›', i >= all.length - 1)}</div>`
      );
    }
    const n = GRID[0] * GRID[1],
      foot = pager(all.length, n, all.length === 1 ? '1 postcard' : `${all.length} postcards`);
    return (
      '<div class="grid">' +
      all
        .slice(page * n, page * n + n)
        .map(id => btn('card', id, `<canvas data-card="${id}"></canvas>`, false, 'pc wait'))
        .join('') +
      '</div>' +
      foot
    );
  }
  function atlas() {
    if (land >= 0) {
      const all = OF[land],
        q = LOG.S.countries[N[land].iso],
        foot = pager(all.length, CITIES);
      return (
        `<div class="sum small">${flag(N[land].iso)}<b>${esc(N[land].name)}</b><span>${been(land)} of ${all.length} ${all.length === 1 ? 'city' : 'cities'}${
          q && q[1] >= 1 ? ` · ${fmtKm(q[1])}` : ''
        }${q && q[0] ? ` · first seen ${day(q[0])}` : ''}</span>${btn(
          'back',
          '',
          'All countries'
        )}</div><div class="towns">` +
        all
          .slice(page * CITIES, page * CITIES + CITIES)
          .map(id =>
            btn(
              LOG.cities.has(id) ? 'card' : 'go',
              id,
              (LANDMARKS.of(C[id]) ? `<em class="crown${LANDMARKS.seen(C[id]) ? ' seen' : ''}"></em>` : '') +
                esc(C[id].name),
              !LOG.cities.has(id) && !canGo(id),
              LOG.cities.has(id) ? 'been' : LOG.passed(id) ? 'seen' : ''
            )
          )
          .join('') +
        '</div>' +
        foot
      );
    }
    if (!cont) cont = contOf(C[JOURNEY.origin()].country);
    const all = LANDS.filter(i => contOf(i) === cont).sort((a, b) => N[a].name.localeCompare(N[b].name)),
      foot = pager(all.length, NATIONS);
    return (
      `<div class="sub">${CONTS.map(c => {
        const l = LANDS.filter(i => contOf(i) === c);
        return btn(
          'cont',
          c,
          `${c} <i>${l.filter(i => LOG.S.countries[N[i].iso]).length}/${l.length}</i>`,
          false,
          c === cont ? 'on' : ''
        );
      }).join('')}</div><div class="lands">` +
      all
        .slice(page * NATIONS, page * NATIONS + NATIONS)
        .map(i => {
          const n = been(i);
          return btn(
            'land',
            i,
            `${flag(N[i].iso)}<span>${esc(N[i].name)}<i>${n} of ${OF[i].length}</i><u><s style="width:${((100 * n) / OF[i].length).toFixed(1)}%"></s></u></span>`,
            false,
            LOG.S.countries[N[i].iso] ? 'been' : ''
          );
        })
        .join('') +
      '</div>' +
      foot
    );
  }

  /* ----- the awards ----- */
  const ICON = {
    flag: 'M9 5v22M9 6h14l-4 5 4 5H9',
    rail: 'M11 5L7 27M21 5l4 22M10 10h12M9 16h14M8 22h16',
    globe: 'M16 5a11 11 0 100 22 11 11 0 000-22M5 16h22M16 5c-7 7-7 15 0 22M16 5c7 7 7 15 0 22',
    moon: 'M20 5a11 11 0 107 16A9 9 0 0120 5',
    arrow: 'M4 16h22M19 9l7 7-7 7',
    city: 'M5 27V14h7v13M12 27V6h8v21M20 27V11h7v16M4 27h24M15 10h2M15 15h2M15 20h2',
    gate: 'M7 27V9M4 27h6M7 11l21-4M12 10v3M17 9v3M22 8v3',
    sun: 'M16 11a5 5 0 100 10 5 5 0 000-10M16 4v4M16 24v4M4 16h4M24 16h4M8 8l3 3M21 21l3 3M8 24l3-3M21 11l3-3',
    snow: 'M16 4v24M6 10l20 12M26 10L6 22M13 6l3 3 3-3M13 26l3-3 3 3',
    peak: 'M3 26L13 8l6 10 3-5 7 13zM10 13l3 3 3-3',
    wave: 'M4 12c4-5 8 5 12 0s8 5 12 0M4 20c4-5 8 5 12 0s8 5 12 0',
    seat: 'M10 5v13h11v9M10 18v9M14 12h7',
    weight: 'M9 12h14l4 15H5zM16 12a3.5 3.5 0 100-7 3.5 3.5 0 000 7',
    camera: 'M4 10h6l2-3h8l2 3h6v15H4zM16 12a5 5 0 100 10 5 5 0 000-10M24 13h1',
    rocket:
      'M16 3c5 4 6 10 5 17H11c-1-7 0-13 5-17M11 14l-4 5v5l4-3M21 14l4 5v5l-4-3M16 9a2 2 0 100 4 2 2 0 000-4M14 23l2 6 2-6',
    pumpkin:
      'M16 8c-1-3 0-5 3-5M16 8c-8-2-13 4-12 10 1 6 5 9 12 9s11-3 12-9c1-6-4-12-12-10M11 14l2.5 3.5h-5zM21 14l2.5 3.5h-5zM9 21l3.5 1.5 1.5-1.5 2 1.5 2-1.5 1.5 1.5 3.5-1.5',
    heart: 'M16 26C6 18 4 13 7 9c3-3 7-2 9 2 2-4 6-5 9-2 3 4 1 9-9 17z',
    star: 'M16 4l3.6 8 8.4 1-6.3 5.8 1.7 8.7L16 23l-7.4 4.5 1.7-8.7L4 13l8.4-1z',
  };
  const METAL = ['', '#b87333', '#8f9aa5', '#d8a62a'];
  const medal = (a, won) =>
    '<svg viewBox="0 0 48 48">' +
    `<circle cx="24" cy="24" r="22" fill="${won ? METAL[a.tier] : '#d9ceb2'}"/>` +
    '<circle cx="24" cy="24" r="18.5" fill="none" stroke="#fff8" stroke-width="1.5"/>' +
    `<path transform="translate(8 8)" d="${ICON[a.pic]}" fill="none" stroke="${won ? '#fffaf0' : '#a89a76'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function awards() {
    const all = AWARDS.LIST,
      n = all.filter(a => AWARDS.has(a.id)).length,
      foot = pager(all.length, MEDALS),
      one = a => {
        const won = AWARDS.has(a.id),
          got = AWARDS.got(a),
          gift = esc(AWARDS.gift(a));
        if (a.hidden && !won)
          return `<div class="m">${medal({ ...a, pic: 'star' }, false)}<div><b>A secret</b><i>Keep an eye on the window</i></div></div>`;
        const km = a.unit === 'km',
          feet = a.unit === 'm' && CFG.units === 'mi',
          n = x => (km ? inUnit(x) : feet ? x * 3.28084 : x),
          far =
            a.of > 1
              ? `${big(Math.floor(n(got)))} of ${big(Math.round(n(a.of)))}${a.unit ? ' ' + (km ? CFG.units : feet ? 'ft' : a.unit) : ''} · `
              : '';
        return `<div class="m${won ? ' won' : ''}">${medal(a, won)}<div><b>${esc(a.name)}</b><i>${esc(saidIn(a.how))}</i>${
          won
            ? `<em>${gift}</em>`
            : `<u><s style="width:${((100 * got) / a.of).toFixed(1)}%"></s></u><i>${far}${gift}</i>`
        }</div></div>`;
      };
    return (
      `<div class="medals">${all
        .slice(page * MEDALS, page * MEDALS + MEDALS)
        .map(one)
        .join('')}</div>` +
      foot.replace('<div class="pager">', `<div class="pager"><span class="left">${n} of ${all.length} earned</span>`)
    );
  }
  /* those just earned: one after another at the left, for a while each */
  const queue = [];
  let pin,
    pinTill = -1,
    pinNext = 0;
  /* something large lies over the scene: nothing slides in under it */
  const covered = () => !el.hidden || !document.getElementById('depot').hidden || document.body.dataset.map === 'full';
  function won(list) {
    queue.push(...list);
    if (!el.hidden && tab === 'awards') draw();
  }
  function pins() {
    if (pinTill >= 0 && T > pinTill) {
      pin.classList.remove('on');
      pinTill = -1;
      pinNext = T + 1.2;
    }
    if (pinTill >= 0 || !queue.length || T < pinNext || covered()) return;
    const a = queue.shift();
    pin.innerHTML = `${medal(a, true)}<div><span>Award</span><b>${esc(a.name)}</b><i>${esc(AWARDS.gift(a))}</i></div>`;
    pin.classList.add('on');
    pinTill = T + 9;
  }

  /* the world on paper, the lines run in red: Kavrayskiy VII round 11° E (its seam runs through the Bering strait) */
  function world(cv) {
    const dpr = Math.min(2, window.devicePixelRatio || 1) * UI.big,
      w = cv.clientWidth * dpr,
      h = cv.clientHeight * dpr,
      g = cv.getContext('2d'),
      RAD = Math.PI / 180,
      L0 = 11,
      LA = [-56, 80];
    if (!(w > 0 && h > 0)) return;
    cv.width = w;
    cv.height = h;
    const k = Math.min(w / 306, h / (LA[1] - LA[0])),
      at = (la, lo) => {
        let l = lo - L0;
        while (l > 180) l -= 360;
        while (l < -180) l += 360;
        const p = la * RAD;
        return [
          w / 2 + ((3 * l) / (2 * Math.PI)) * Math.sqrt(Math.PI ** 2 / 3 - p * p) * k,
          h / 2 - (la - (LA[0] + LA[1]) / 2) * k,
        ];
      };
    g.fillStyle = '#d3dfdf';
    g.fillRect(0, 0, w, h);
    g.beginPath();
    for (const country of DATA_OUTLINES)
      for (const p of country) {
        const xy = [];
        let la = 0,
          lo = 0,
          torn = false;
        for (let i = 0; i < p.length; i += 2) {
          la += p[i];
          lo += p[i + 1];
          const q = at(la / 100, lo / 100);
          if (xy.length && Math.abs(q[0] - xy[xy.length - 1][0]) > w * 0.4) torn = true;
          xy.push(q);
        }
        if (torn || la / 100 < -60) continue;
        xy.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
      }
    g.fillStyle = '#f0e6cd';
    g.fill('evenodd');
    g.strokeStyle = 'rgba(120,105,80,.45)';
    g.lineWidth = 0.6 * dpr;
    g.stroke();
    const line = (e, col, width) => {
      g.beginPath();
      let px = null;
      for (const [la, lo] of e.pts) {
        const [x, y] = at(la, lo);
        if (px === null || Math.abs(x - px) > w * 0.4) g.moveTo(x, y);
        else g.lineTo(x, y);
        px = x;
      }
      g.strokeStyle = col;
      g.lineWidth = width * dpr;
      g.stroke();
    };
    g.lineJoin = g.lineCap = 'round';
    for (const e of WORLD.edges) line(e, 'rgba(110,100,85,.22)', 0.5);
    for (const e of WORLD.edges) if (LOG.line(e.id)) line(e, '#c8371f', 1.7);
    for (const [id] of LOG.cities) {
      const [x, y] = at(C[id].lat, C[id].lon);
      g.beginPath();
      g.arc(x, y, 2.4 * dpr, 0, 7);
      g.fillStyle = '#fffaf0';
      g.fill();
      g.strokeStyle = '#7a1d10';
      g.lineWidth = 1.1 * dpr;
      g.stroke();
    }
    const p = JOURNEY.where();
    if (p) {
      const [x, y] = at(p.lat, p.lon);
      g.beginPath();
      g.arc(x, y, 4.6 * dpr, 0, 7);
      g.fillStyle = '#ffd23f';
      g.fill();
      g.strokeStyle = '#22303f';
      g.lineWidth = 1.6 * dpr;
      g.stroke();
    }
  }

  /* ---------- the panel ---------- */
  let known = 0; // the newest card that was looked at
  const unseen = () => [...LOG.cities.values()].filter(q => q.no > known && q.t > 0).length;
  function badge() {
    const b = document.getElementById('bookbtn'),
      n = unseen(),
      t = el.hidden && n ? String(n) : '',
      k = b.querySelector('.n');
    HUD.pressed('bookbtn', !el.hidden, 'The log: where the train has been, and its postcards', 'Close the log');
    if (k.textContent !== t) k.textContent = t;
  }
  async function draw() {
    const mine = ++turn;
    LOG.flush();
    el.innerHTML =
      `<div class="h">${Object.entries(TABS)
        .map(([k, t]) => btn('tab', k, t, false, k === tab ? 'on' : ''))
        .join('')}<span class="gap"></span>${btn('close', '', 'Close')}</div><div class="page ${tab}">` +
      { journey, map: () => '<canvas class="world"></canvas>', cards: postcards, atlas, awards }[tab]() +
      '</div>';
    if (tab === 'map') world(el.querySelector('.world'));
    if (tab === 'cards') {
      known = Math.max(known, LOG.cities.size);
      STORE.set('log.known', known);
    }
    badge();
    for (const c of el.querySelectorAll('canvas[data-card]')) {
      const id = +c.dataset.card;
      await CARD.draw(c, id, LOG.cities.get(id), (c.clientWidth || 300) * UI.big);
      if (mine !== turn) return;
      c.parentElement.classList.remove('wait');
    }
  }
  const step = d => {
    const all = cards();
    card = all[clamp(all.indexOf(card) + d, 0, all.length - 1)];
  };
  /* the card as a file: a telephone offers where to put it or whom to send it to, a computer puts it with what was
     downloaded */
  async function picture(id) {
    const cv = document.createElement('canvas'),
      name = C[id].name.replace(/[\\/:*?"<>|]/g, '');
    await CARD.draw(cv, id, LOG.cities.get(id), 1800 / Math.min(2, window.devicePixelRatio || 1));
    const blob = await new Promise(done => cv.toBlob(done, 'image/jpeg', 0.93));
    if (!blob) return;
    const file = new File([blob], `Sleeper, ${name}.jpg`, { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
      try {
        return await navigator.share({ files: [file] });
      } catch (e) {
        // (thought better of; whatever else it was: as a computer does)
        if (e.name === 'AbortError') return;
      }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  }
  const ACT = {
    close: () => open(false),
    tab: k => ([tab, page, card, land] = [k, 0, -1, -1]),
    save: () =>
      SAVE.copy().then(ok => {
        const s = document.getElementById('took');
        if (s)
          s.textContent = ok
            ? 'Copied: now paste it into the settings on another computer'
            : 'Could not copy to the clipboard';
      }),
    undo: () => SAVE.back(),
    prev: () => page--,
    next: () => page++,
    card: id => ([tab, card, page] = ['cards', +id, 0]),
    picture: id => picture(+id),
    all: () => {
      page = Math.floor(cards().indexOf(card) / (GRID[0] * GRID[1]));
      card = -1;
    },
    newer: () => step(-1),
    older: () => step(1),
    cont: c => ([cont, page] = [c, 0]),
    land: i => ([land, page] = [+i, 0]),
    back: () => ([land, page] = [-1, 0]),
    // (asked for in the map's own box: js/map.js)
    go: id => MAP.ask(+id),
  };
  /* at: a city, its card; to: a tab */
  function open(on, at, to) {
    if (on) {
      if (!document.getElementById('depot').hidden) DEPOT.open(false);
      HUD.mapView('back');
      SETTINGS.shut();
      hide();
      if (at !== undefined && at !== null) ACT.card(at);
      if (to) ACT.tab(to);
    }
    el.hidden = !on;
    if (on) {
      // (the postcards' pictures: on their way before their page is asked for)
      if (LOG.cities.size) CARD.ready();
      draw();
    } else {
      turn++;
      el.innerHTML = '';
      // (a city of the atlas was asked for: its card goes with the book)
      if (document.body.dataset.map !== 'full') MAP.shut();
    }
    badge();
  }

  /* a step back (Esc): from a card, from a country's cities, then out */
  function back() {
    if (tab === 'cards' && card >= 0) ACT.all();
    else if (tab === 'atlas' && land >= 0) ACT.back();
    else return open(false);
    draw();
  }

  /* ---------- the card on arrival ---------- */
  let due = null,
    until = -1;
  function hide() {
    until = -1;
    due = null;
    pop.classList.remove('on');
  }
  /* the log says the train has stopped: its card, once it stands (not for what was made up while nobody looked) */
  function arrived(id, o) {
    badge();
    if (!CFG.postcards || Date.now() - o.ms > 60e3 || !(o.first || o.last)) return;
    due = { id, at: T, ready: false };
  }
  function update() {
    pins();
    if (until >= 0 && T > until) hide();
    if (!due || due.busy) return;
    if (covered() || (!LINE.standing() && T - due.at < 90) || T - due.at < 2) return;
    const d = due;
    d.busy = true;
    const cv = pop.querySelector('canvas');
    pop.dataset.city = d.id;
    CARD.draw(cv, d.id, LOG.cities.get(d.id), (pop.clientWidth || 380) * UI.small).then(() => {
      if (due !== d) return;
      due = null;
      until = T + SHOWN;
      pop.classList.add('on');
      badge();
    });
  }

  function init() {
    el = document.getElementById('book');
    pop = document.getElementById('card');
    pin = document.getElementById('medal');
    pin.addEventListener('click', () => pin.classList.contains('on') && open(true, null, 'awards'));
    known = +STORE.get('log.known') || 0;
    document.getElementById('bookbtn').addEventListener('click', () => open(el.hidden));
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b || b.disabled) return;
      ACT[b.dataset.act](b.dataset.arg);
      if (!['close', 'go', 'save', 'undo', 'picture'].includes(b.dataset.act)) draw();
    });
    pop.addEventListener('click', () => pop.classList.contains('on') && open(true, +pop.dataset.city));
    LOG.onStop = arrived;
    badge();
  }
  return {
    init,
    /* show a city's card as if the train had just stopped there (review sheets) */
    arrive: id => arrived(id, { last: true, ms: Date.now() }),
    open,
    back,
    resize: () => el && !el.hidden && draw(),
    won,
    update,
    hide,
    badge,
    state: () => ({ tab, page, card, cont, land, open: !el.hidden, shown: pop.classList.contains('on') }),
  };
})();
