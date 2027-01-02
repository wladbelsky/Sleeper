'use strict';
/* The depot (stage 10, part 3; the look is the user's: "the train takes 20 to 30 % of the screen, the panel all the
   rest", "as paper: a book, a catalogue"): one's own train above, a book under it. Clicks only: Wallpaper Engine passes
   no wheel and no keys, so what is long has pages, and what is chosen is chosen from a list in a small window.
   - **Train**: the train as a row of vehicles, **its head at the right** — as it runs on the screen (the user,
     2026-12-22) —, each as it is, in its paint (js/photo.js); the left page: the vehicle chosen — moved, turned round,
     replaced, taken out, its paint, its cargo —; the right page: the catalogue, by themes. A click there adds one behind
     the chosen vehicle (or at the tail).
   - **Presets**: a whole train by a click; what pulls it abroad (`CFG.train.auto`); trains of one's own kept (`STABLE`).
   - **Paints**: the awards' (js/awards.js), for the whole train, its locomotive or the vehicle chosen.
   - **Ornaments**: what hangs on it (js/flair.js), the special cars.
   Every change goes to the train at once, under way too (`TRAIN.set`) — unless nothing would pull it: then the
   book says so and the train stays as it was. Every change can be undone (`steps`, `undo`), the last forty of them, till
   the train is changed by something else. The list is kept (`STORE` 'train'); an entry's own paint is in it. */
const DEPOT = (() => {
  const TABS = { train: 'Train', whole: 'Presets', paints: 'Liveries', wear: 'Ornaments' },
    STABLE = 6, // trains of one's own kept
    TILES = 12, // paints in the small window at a time
    LEAF = 24, // and on the page of paints
    LINES = 40; // names, or flags
  let el,
    list = [],
    sel = -1,
    page = 0,
    tab = 'train',
    theme = 'soviet',
    whole = 'soviet', // the theme of the page of whole trains
    cars = 9,
    target = 'all', // what a paint is for: all | loco | car
    leaf = -1, // which leaf of the paints is open (-1: the one with the paint worn)
    swap = false, // the next one from the catalogue takes the chosen one's place
    steps = [], // what can be undone, the last of it last: { was: all there was before, now: the train after it }
    win = null, // the small window: { kind: paint | name | flag | second, page }
    why = '',
    known = ''; // the train as the book has it: has something else changed it since?
  const D = () => STOCK.DEFS,
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    cap = s => s[0].toUpperCase() + s.slice(1),
    btn = (act, arg, text, off, cls = '') =>
      `<button data-act="${act}" data-arg="${esc(arg)}"${off ? ' disabled' : ''}${cls ? ` class="${cls}"` : ''}>${text}</button>`;
  /* vehicles in the row at a time */
  const perPage = () => {
    const w = innerWidth / UI.big;
    return clamp(Math.floor((w - 130) / Math.max(104, w * 0.079)), 3, 14);
  };

  /* the train as it runs → the list the book works on (a locomotive of two sections is one entry) */
  function current() {
    const c = CFG.train.custom && CONSIST.custom(CFG.train.custom);
    return (c && c.ok ? c.list : CONSIST.list(CFG.train, CFG.seed)).map(v => ({ ...v }));
  }
  const themeOf = CONSIST.themeBy;
  /* A terminal has unloaded its wagons, a yard has given it others, another page another train: the book goes on with
     that one → was it so (nothing of it can be undone then) */
  function sync() {
    const now = JSON.stringify(current());
    if (now === known) return false;
    known = now;
    list = current();
    sel = Math.min(sel, list.length - 1);
    steps = [];
    judge(CONSIST.custom(list));
    return true;
  }
  /* the list → the train, if something pulls it. Put together by hand it is one's own from then on, not the
     country's; a whole train of the country's theme by a click stays the country's: the next is of that kind too; a
     coat of paint changes neither */
  function apply(what) {
    const c = CONSIST.custom(list);
    judge(c);
    if (c.ok) {
      const o = { custom: list.map(v => ({ ...v })), made: what === 'paint' ? !!CFG.train.made : what !== 'preset' };
      if (what !== 'paint' && (what !== 'preset' || whole !== CFG.train.theme)) o.auto = false;
      if (what === 'preset') Object.assign(o, { theme: whole, cars });
      TRAIN.set(o);
      TRAIN.keep(true);
      known = JSON.stringify(current());
    }
    draw();
  }
  /* all that a click in here can change, and the train alone */
  const train = () => {
      const { theme, preset, cars, custom, made, auto, second, paint, deco } = CFG.train;
      return { theme, preset, cars, custom, made, auto, second, paint, deco };
    },
    snap = () => JSON.stringify({ list, train: train(), stable: stable() }),
    UNDO = 40;
  /* a click done: if it changed anything there is a way back */
  function mark(was, view) {
    if (snap() === was) return;
    steps.push({ was, view, now: JSON.stringify(train()) });
    if (steps.length > UNDO) steps.shift();
    const b = el.querySelector('[data-act="undo"]');
    if (b) b.disabled = false;
  }
  /* one step back; the row stands where it stood then */
  function undo() {
    const s = steps.pop();
    if (!s) return;
    const o = JSON.parse(s.was);
    list = o.list;
    [sel, page] = s.view;
    swap = false;
    win = null;
    STORE.set('stable', o.stable);
    // (`deco` goes in as it was: what hangs on the train is hung anew with it)
    TRAIN.set({ custom: null, ...o.train, made: !!o.train.made });
    TRAIN.keep(true);
    judge(CONSIST.custom(list));
    known = JSON.stringify(current());
  }
  const judge = c =>
    (why = c.ok ? '' : c.why === 'empty' ? 'Add a locomotive' : 'Nothing pulls it: put a locomotive at the head');
  const showPage = i => (page = Math.floor(Math.max(0, i) / perPage())),
    stable = () => (Array.isArray(STORE.get('stable')) ? STORE.get('stable') : []),
    full = () => list.length >= CONSIST.MAX + 3;

  const ACT = {
    close: () => void open(false),
    undo: () => void undo(),
    prev: () => void (page = Math.max(0, page - 1)),
    next: () => void page++,
    pick: i => void choose(+i),
    tab: k =>
      void (
        (tab = k),
        (swap = false),
        (win = null),
        (leaf = -1),
        (target = k === 'paints' && sel >= 0 ? 'car' : 'all')
      ),
    theme: k => void (theme = k),
    whole: k => void (whole = k),
    cars: d => void (cars = clamp(cars + +d, CONSIST.MIN, CONSIST.MAX)),
    target: k => void ((target = k), (leaf = -1)),
    leaf: d => void (leaf = Math.max(0, leaf + +d)),
    swap: () => void (swap = !swap),
    win: kind => void (win = { kind, page: 0 }),
    shut: () => void (win = null),
    turnover: d => void (win.page = Math.max(0, win.page + +d)),
    add: name => {
      const cargo = (D()[name].cargo || []).find(c => c !== 'none'),
        v = cargo ? { name, cargo } : { name };
      if (swap && sel >= 0) {
        swap = false;
        if (list[sel].paint !== undefined) v.paint = list[sel].paint;
        list[sel] = v;
        return true;
      }
      if (full()) return;
      const at = sel >= 0 ? sel + 1 : list.length;
      list.splice(at, 0, v);
      sel = at;
      showPage(at);
      return true;
    },
    remove: () => {
      if (sel < 0) return;
      list.splice(sel, 1);
      sel = Math.min(sel, list.length - 1);
      return true;
    },
    left: () => move(-1),
    right: () => move(1),
    turn: () => {
      if (sel < 0) return;
      list[sel].flip = !list[sel].flip;
      return true;
    },
    cargo: k => {
      if (sel < 0) return;
      list[sel].cargo = k;
      return true;
    },
    /* a paint of one vehicle: 'train' — the train's; 'own:key' — a livery of its own; else one of the awards' */
    coat: k => {
      if (sel < 0) return;
      win = null;
      const v = list[sel];
      if (k === 'train') delete v.paint;
      else if (k.startsWith('own:')) {
        v.livery = k.slice(4);
        v.paint = '';
      } else v.paint = k;
      return 'paint';
    },
    /* a paint from the page of paints, for what is chosen there: one of the awards', or `own:key` — the colours it was
       built in: each vehicle that comes in them wears them (the others stay in what they have of their own) */
    paint: k => {
      if (k.startsWith('own:')) {
        const key = k.slice(4);
        if (target === 'all') CFG.train.paint = '';
        for (const v of target === 'all'
          ? list
          : target === 'loco'
            ? list.filter(pulls)
            : sel >= 0
              ? [list[sel]]
              : []) {
          if (target === 'all') delete v.paint;
          else v.paint = '';
          if (key in D()[v.name].liveries) v.livery = key;
        }
        return 'paint';
      }
      if (!AWARDS.paint(k)) return;
      if (target === 'all') {
        const own = list.some(v => v.paint !== undefined);
        for (const v of list) delete v.paint;
        CFG.train.paint = k;
        if (own) return 'paint';
        return void FLAIR.colour(k);
      }
      for (const v of target === 'loco' ? list.filter(pulls) : sel >= 0 ? [list[sel]] : []) v.paint = k;
      return 'paint';
    },
    wear: k => void FLAIR.wear(k),
    name: k => void (FLAIR.rename(k), (win = null)),
    flag: k => void (FLAIR.reflag(k), (win = null)),
    awards: () => {
      open(false);
      BOOK.open(true, null, 'awards');
    },
    /* the country's own at the border, or always one's own; what pulls it changes at once */
    auto: k => {
      CFG.train.auto = k === 'on';
      if (CFG.train.auto && list.length) CFG.train.theme = themeOf(list[0].name);
      TRAIN.set();
      TRAIN.keep(true);
    },
    second: k => {
      win = null;
      TRAIN.set({ second: k });
      TRAIN.keep(true);
    },
    preset: k => {
      list = CONSIST.list({ theme: whole, preset: k, cars }, CFG.seed);
      CFG.train.preset = k;
      sel = -1;
      page = 0;
      return 'preset';
    },
    keep: () => {
      const s = stable();
      if (s.length < STABLE && CONSIST.custom(list).ok)
        STORE.set('stable', [...s, { list: list.map(v => ({ ...v })), paint: CFG.train.paint, deco: CFG.train.deco }]);
    },
    take: i => {
      const q = stable()[+i],
        c = q && CONSIST.custom(q.list);
      if (!c || !c.ok) return;
      list = c.list.map(v => ({ ...v }));
      CFG.train.paint = typeof q.paint === 'string' ? q.paint : '';
      if (q.deco && typeof q.deco === 'object') CFG.train.deco = JSON.parse(JSON.stringify(q.deco));
      sel = -1;
      page = 0;
      return true;
    },
    drop: i => {
      const s = stable();
      s.splice(+i, 1);
      STORE.set('stable', s);
    },
  };
  const pulls = v => D()[v.name].kind === 'loco' || !!D()[v.name].cab;
  function choose(i) {
    // (chosen already: no longer chosen, but the camera stays with it)
    const again = sel === i;
    sel = again ? -1 : i;
    swap = false;
    if (!again) CAM.focus(TRAIN.vehicles().findIndex(v => v.item === sel));
    // (whoever picks a vehicle on the page of paints means to paint that one — the user, 2026-12-24)
    if (tab === 'paints') ((target = again ? 'all' : 'car'), (leaf = -1));
  }
  function move(d) {
    const to = sel + d;
    if (sel < 0 || to < 0 || to >= list.length) return;
    [list[sel], list[to]] = [list[to], list[sel]];
    sel = to;
    showPage(sel);
    return true;
  }

  /* ---------- pictures ---------- */
  /* the catalogue's pictures (js/data/thumbs.js, 0.6 MB) are fetched when the depot is opened for the first time */
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
    baked = name => (typeof THUMBS === 'undefined' ? BLANK : THUMBS[name]);
  /* the picture `q` of js/photo.js; until it has been taken: the catalogue's */
  function photo(q) {
    const url = PHOTO.of(q);
    return `<img src="${url || baked(q.name)}"${url ? '' : ` data-key="${esc(PHOTO.keyOf(q))}"`} alt="">`;
  }
  const still = name => `<img src="${baked(name)}" alt="">`;
  /* a vehicle of the list as it is, the n-th of the train */
  function pic(v, n = 0) {
    const d = D()[v.name],
      k = FLAIR.coat(v),
      paint = FLAIR.wears(v.name, k) ? k : '',
      livery = paint || liveryOf(v) === Object.keys(d.liveries)[0] ? undefined : v.livery,
      cargo = d.cargo && v.cargo && v.cargo !== d.cargo[0] ? v.cargo : undefined;
    if (!paint && !livery && !cargo && !v.flip) return still(v.name);
    return photo({ name: v.name, livery, paint, cargo, flip: v.flip, n: paint ? n % 6 : 0 });
  }
  /* a vehicle in a paint, earned or not (one that is a secret is not shown) */
  const shown = (v, k) =>
    !k || secret(k) || !FLAIR.wears(v.name, k)
      ? pic({ name: v.name, livery: v.livery, paint: '' })
      : photo({ name: v.name, paint: k, n: 0 });

  /* ---------- words ---------- */
  const title = name => D()[name].title.replace(/ \(.*\)$/, '');
  const liveryOf = v => {
    const l = Object.keys(D()[v.name].liveries);
    return l.includes(v.livery) ? v.livery : l[0];
  };
  // (keys that are no name by themselves)
  const coat = k => ({ two: 'Blue and white' })[k] || cap(k),
    LOAD = { swap: 'Swap bodies', tanks: 'Tank containers' };
  const paintName = v => {
    const k = FLAIR.coat(v);
    if (!FLAIR.wears(v.name, k)) return coat(liveryOf(v));
    return AWARDS.PAINTS[k].name + (v.paint === undefined ? ', like the whole train' : '');
  };
  /* c20x2 → 2 × 20′; the rest are words */
  const cargoName = c =>
    c === 'none'
      ? 'Empty'
      : /^c\d/.test(c)
        ? [...c.matchAll(/c(\d+)(?:x(\d))?/g)].map(m => (m[2] ? m[2] + ' × ' : '') + m[1] + '′').join(' + ')
        : LOAD[c] || cap(c);
  /* what it weighs, what its locomotives can do: how fast it gathers way (js/traction.js) */
  function weighs() {
    const q = TRACTION.sum(list),
      t = (Math.round(q.t / 10) * 10).toLocaleString('en-US');
    return `${list.length} vehicle${list.length === 1 ? '' : 's'} · ${t} t · ${(q.kW / 1000).toFixed(1)} MW`;
  }
  /* what pulls it at the moment, if that is not what heads the list */
  function note() {
    // (a snow plough is pushed ahead of what pulls)
    const v = TRAIN.vehicles().find(q => q.name !== 'spec-rotary');
    if (!v || !v.eng || !list.length || v.name === list[0].name) return '';
    const wire = !JOURNEY.route || RAILS.at(JOURNEY.route, JOURNEY.st.km).wire;
    return `Pulled here by: ${title(v.name)}${wire ? '' : ' (no wires here)'}`;
  }
  const giver = k => AWARDS.LIST.find(a => a.paint === k || a.extra === k || a.car === k),
    how = k => saidIn((giver(k) || {}).how || ''),
    secret = k => {
      const a = giver(k);
      return !!a && !!a.hidden && !AWARDS.has(a.id);
    };

  /* ---------- the pages ---------- */
  const nth = i => (i === 0 ? 'at the head' : i === list.length - 1 ? 'at the tail' : `number ${i + 1} from the head`);
  function row() {
    const N = perPage(),
      pages = Math.ceil(Math.max(1, list.length) / N);
    page = Math.min(page, pages - 1);
    const car = (v, k) => {
      const i = page * N + k;
      return `<button class="car${i === sel ? ' sel' : ''}" data-act="pick" data-arg="${i}" title="${esc(D()[v.name].title)}">${pic(v, i)}<span>${esc(title(v.name))}</span></button>`;
    };
    return `<div class="row">${btn('next', '', '‹', page >= pages - 1)}<div class="cars" style="--n: ${N}">${list
      .slice(page * N, page * N + N)
      .map(car)
      .join('')}</div>${btn('prev', '', '›', page === 0)}</div>`;
  }
  function vehicle() {
    const v = sel >= 0 ? list[sel] : null,
      warn = why ? `<p class="warn">${esc(why)}</p>` : '';
    if (!v) return `<h3>Your train</h3><p>${weighs()}</p>${warn}${note() ? `<p>${esc(note())}</p>` : ''}`;
    const d = D()[v.name],
      l = TRACTION.LOCO[v.name],
      runs = TRAIN.vehicles().filter(q => q.item === sel),
      n = Math.max(1, runs.length),
      long = runs.reduce((a, q) => a + q.length, 0),
      facts = [
        `${Math.round(TRACTION.mass(v) * n)} t`,
        long && fmtM(long),
        l && `${((l[2] * n) / 1000).toFixed(1)} MW`,
        d.power && cap(d.power),
      ].filter(Boolean),
      cargo = d.cargo || [];
    return (
      `<h3>${esc(title(v.name))} <i>${nth(sel)}</i></h3><div class="big">${pic(v, sel)}</div><p>${facts.join(' · ')}</p>${warn}` +
      `<div class="line">${btn('right', '', '← Move back', sel === list.length - 1)}${btn('left', '', 'Move forward →', sel === 0)}` +
      `${btn('turn', '', 'Turn round')}${btn('swap', '', swap ? 'Choose one →' : 'Replace…', false, swap ? 'on' : '')}${btn('remove', '', 'Take out', false, 'red')}</div>` +
      `<h4>Livery</h4><div class="line">${btn('win', 'paint', `${esc(paintName(v))} ▾`)}</div>` +
      (cargo.length
        ? `<h4>Cargo</h4><div class="line">${cargo
            .map(c => btn('cargo', c, esc(cargoName(c)), false, (v.cargo ?? cargo[0]) === c ? 'on' : ''))
            .join('')}</div>`
        : '')
    );
  }
  const tile = (name, text, off, cls = '') =>
    `<button class="item${cls}" data-act="add" data-arg="${esc(name)}"${off ? ' disabled' : ''} title="${esc(text)}">${still(name)}<span>${esc(text)}</span></button>`;
  const themes = (act, now) =>
    Object.keys(CONSIST.THEMES)
      .map(k => btn(act, k, CONSIST.THEMES[k].title, false, k === now ? 'on' : ''))
      .join('');
  function catalogue() {
    const S = CONSIST.stock(theme),
      special = AWARDS.cars(),
      part = (t, names) =>
        names.length
          ? `<h4>${t}</h4><div class="cat">${names.map(n => tile(n, title(n), full() && !swap)).join('')}</div>`
          : '';
    return (
      `<h3>Catalogue ${swap ? '<i>click one to replace the chosen vehicle</i>' : ''}</h3>` +
      `<div class="line">${themes('theme', theme)}${special.length ? btn('theme', 'special', 'Special', false, theme === 'special' ? 'on' : '') : ''}</div>` +
      (theme === 'special'
        ? part('Special cars', special)
        : part('Locomotives and driving cars', S.locos) + part('Coaches', S.pass) + part('Wagons', S.freight))
    );
  }
  /* what stands in for one's own electric where there are no wires (the user, 2026-12-24) */
  const seconds = () => {
      const now = CONSIST.free('').includes(CFG.train.second) ? CFG.train.second : '',
        own = list.length ? themeOf(list[0].name) : 'soviet',
        first =
          (list.length && CONSIST.TWIN[list[0].name]) ||
          CONSIST.head(own, CONSIST.kindOf(list), false, seeded(1))[0].name,
        one = (k, img, t, s) =>
          `<button class="p${now === k ? ' sel' : ''}" data-act="second" data-arg="${k}">${still(img)}<b>${t}</b><span>${s}</span></button>`;
      return [
        one('', first, 'Its own railways’ diesel', CONSIST.THEMES[own].title),
        ...CONSIST.free(own).map(n => one(n, n, title(n), CONSIST.THEMES[themeOf(n)].title)),
      ];
    },
    standIn = () => {
      if (CFG.train.auto || !list.length) return '';
      const s = CFG.train.second,
        any = list.some(v => D()[v.name].power === 'diesel');
      return `<div class="line"><b>Without wires</b>${
        any
          ? '<i>your train has a diesel, which runs anywhere</i>'
          : btn('win', 'second', `${CONSIST.free('').includes(s) ? esc(title(s)) : 'Its own railways’ diesel'} ▾`)
      }</div>`;
    };
  function trains() {
    const own = stable(),
      set = k =>
        `<button class="set" data-act="preset" data-arg="${k}"><b>${CONSIST.TITLES[k]}</b><div>${CONSIST.list(
          { theme: whole, preset: k, cars },
          CFG.seed
        )
          .slice(0, 6)
          .map(v => still(v.name))
          .join('')}</div></button>`,
      local = CONSIST.head(RAILS.at(JOURNEY.route, JOURNEY.st.km).theme, 'pass', true, seeded(1))[0].name,
      way = (k, img, t, s) =>
        `<button class="way${CFG.train.auto === (k === 'on') ? ' sel' : ''}" data-act="auto" data-arg="${k}">${still(img)}<b>${t}</b><span>${s}</span></button>`,
      kept = (q, i) => {
        const c = CONSIST.custom(q.list),
          v = c.list[0];
        // (one that nothing pulls, kept by mistake: it can be thrown away)
        if (!c.ok)
          return `<div class="kept"><button disabled><b>Nothing pulls it</b></button>${btn('drop', i, '✕', false, 'x')}</div>`;
        const p = AWARDS.PAINTS[q.paint] ? ', ' + AWARDS.PAINTS[q.paint].name : '';
        return `<div class="kept"><button data-act="take" data-arg="${i}">${pic({ paint: q.paint || '', ...v })}<b>${esc(title(v.name))}</b><span>${c.list.length} vehicle${c.list.length === 1 ? '' : 's'}${esc(p)}</span></button>${btn('drop', i, '✕', false, 'x')}</div>`;
      };
    return (
      `<div class="two"><div><h3>Presets</h3><div class="line">${themes('whole', whole)}</div><div class="line many">` +
      `${btn('cars', -1, '−', cars <= CONSIST.MIN)}<b class="n">${cars} cars</b>${btn('cars', 1, '+', cars >= CONSIST.MAX)}</div>${CONSIST.PRESETS.filter(
        k => k !== 'railcar' || CONSIST.THEMES[whole].railcar
      )
        .map(set)
        .join('')}</div>` +
      `<div><h3>Locomotive change</h3><div class="pair">${way(
        'on',
        local,
        'The country’s own',
        'Changed at the border, as on a real railway; the coaches stay yours until the trip ends. The next one begins with a train of the country it starts in.'
      )}${way(
        'off',
        list.length ? list[0].name : 'sov-electric',
        'Always mine',
        'The train stays as you put it together. Another locomotive stands in only where yours cannot run: an electric where there are no wires.'
      )}</div>${standIn()}<h3>Your own trains</h3><div class="pair">${own.map(kept).join('')}${
        own.length < STABLE ? btn('keep', '', '＋ Save the current train', !CONSIST.custom(list).ok, 'dim') : ''
      }</div></div></div>`
    );
  }
  const pager = (act, at, last) =>
    `<div class="pager">${btn(act, -1, '‹', at === 0)}<span>${at + 1} / ${last + 1}</span>${btn(act, 1, '›', at === last)}</div>`;
  /* a tile of a paint */
  const swatch = (act, arg, img, t, on, lock) =>
    `<button class="p${on ? ' sel' : ''}${lock ? ' no' : ''}" data-act="${act}" data-arg="${arg}"${lock ? ' disabled' : ''} title="${esc(lock || t)}">${img}<b>${esc(t)}</b><span>${esc(lock || '')}</span></button>`;
  function paints() {
    const v = (target === 'car' && sel >= 0 && list[sel]) || list.find(pulls) || list[0];
    if (!v) return '';
    const now = target === 'all' ? FLAIR.paint() : FLAIR.coat(v),
      bare = target === 'all' ? !now : !FLAIR.wears(v.name, now),
      all = AWARDS.told(),
      // the colours it was built in: this vehicle's; for the whole train those its locomotive and its coaches come in
      own = new Map();
    for (const q of target === 'all' ? [v, ...list.filter(q => D()[q.name].kind === 'pass')] : [v])
      for (const k in D()[q.name].liveries) if (!own.has(k)) own.set(k, q);
    const to = (k, t, off) => btn('target', k, t, off, target === k ? 'on' : '');
    const tiles = [
        ...[...own].map(([k, q]) => {
          const on = bare && liveryOf(v) === k;
          return [on, () => swatch('paint', 'own:' + k, pic({ name: q.name, livery: k, paint: '' }), coat(k), on)];
        }),
        ...all.map(k => {
          const lock = AWARDS.paint(k) ? '' : secret(k) ? 'Keep an eye on the window' : how(k);
          return [
            now === k,
            () => swatch('paint', k, shown(v, k), secret(k) ? 'A secret' : AWARDS.PAINTS[k].name, now === k, lock),
          ];
        }),
      ],
      last = Math.ceil(tiles.length / LEAF) - 1;
    if (leaf < 0)
      leaf = Math.floor(
        Math.max(
          0,
          tiles.findIndex(q => q[0])
        ) / LEAF
      );
    leaf = Math.min(leaf, last);
    return (
      `<div class="line top"><b>Livery</b>${to('all', 'The whole train')}${to('loco', 'The locomotive')}` +
      `${to('car', sel >= 0 ? `The chosen vehicle: ${esc(title(list[sel].name).toLowerCase())}` : 'One vehicle: choose it on the Train page', sel < 0)}` +
      `<span class="gap"></span><i>${AWARDS.paints().length} of ${all.length} liveries</i></div><div class="paints">${tiles
        .slice(leaf * LEAF, leaf * LEAF + LEAF)
        .map(q => q[1]())
        .join('')}</div>${last ? pager('leaf', leaf, last) : ''}`
    );
  }
  function wear() {
    const land = WORLD.countries.find(c => c.iso === FLAIR.flag()),
      won = AWARDS.LIST.filter(a => AWARDS.has(a.id)).length,
      card = k => {
        const mine = AWARDS.extra(k),
          on = FLAIR.on(k),
          more =
            k === 'plate' && mine
              ? btn('win', 'name', `${esc(FLAIR.name())} ▾`)
              : k === 'flag' && mine && land
                ? btn('win', 'flag', `${esc(land.name)} ▾`)
                : '';
        return `<div class="w${on ? ' sel' : ''}${mine ? '' : ' no'}"><b>${secret(k) ? 'A secret' : esc(AWARDS.EXTRAS[k])}</b><span>${
          mine ? '' : secret(k) ? 'Keep an eye on the window' : esc(how(k))
        }</span><div class="line">${mine ? btn('wear', k, on ? 'Take it off' : 'Put it on', false, on ? 'on' : '') : ''}${more}</div></div>`;
      };
    return (
      `<h3>Ornaments</h3><div class="wear">${Object.keys(AWARDS.EXTRAS)
        .filter(k => k !== 'names')
        .map(card)
        .join('')}</div><h3>Special cars</h3><div class="cat wide">${Object.keys(AWARDS.CARS)
        .map(k => {
          const mine = AWARDS.car(k);
          return tile(k, mine ? AWARDS.CARS[k] : `${AWARDS.CARS[k]}: ${how(k)}`, !mine || full(), mine ? '' : ' no');
        })
        .join('')}</div>` +
      `<div class="line foot"><i>${won} of ${AWARDS.LIST.length} awards earned</i>${btn('awards', '', 'See the awards')}</div>`
    );
  }

  /* ---------- the small window ---------- */
  function choices(v) {
    const train = FLAIR.paint(),
      bare = !FLAIR.wears(v.name, FLAIR.coat(v)),
      own = Object.keys(D()[v.name].liveries);
    return [
      ...(FLAIR.wears(v.name, train)
        ? [
            swatch(
              'coat',
              'train',
              shown(v, train),
              `Same as the train: ${AWARDS.PAINTS[train].name}`,
              v.paint === undefined
            ),
          ]
        : []),
      ...own.map(k =>
        swatch(
          'coat',
          'own:' + k,
          pic({ name: v.name, livery: k, cargo: v.cargo, paint: '' }),
          coat(k),
          bare && liveryOf(v) === k
        )
      ),
      ...AWARDS.told()
        .filter(k => FLAIR.wears(v.name, k) && !secret(k))
        .sort((a, b) => AWARDS.paint(b) - AWARDS.paint(a))
        // (each drawn when its page is open: every one of them is photographed)
        .map(
          k => () => swatch('coat', k, shown(v, k), AWARDS.PAINTS[k].name, v.paint === k, AWARDS.paint(k) ? '' : how(k))
        ),
    ];
  }
  function windowed() {
    const v = sel >= 0 ? list[sel] : null;
    if (!win || (win.kind === 'paint' && !v)) return '';
    let head, items;
    if (win.kind === 'paint') {
      head = `Livery of the ${title(v.name).toLowerCase()}`;
      items = choices(v);
    } else if (win.kind === 'second') {
      head = 'What pulls the train where there are no wires';
      items = seconds();
    } else if (win.kind === 'name') {
      head = 'The name on the nameplate';
      items = FLAIR.names().map(n => btn('name', n, esc(n), false, n === FLAIR.name() ? 'on' : ''));
      if (!AWARDS.extra('names')) items.push(`<i>More names: ${esc(how('names').toLowerCase())}</i>`);
    } else {
      head = 'The flag on the side';
      items = AWARDS.whole().map(iso => {
        const c = WORLD.countries.find(q => q.iso === iso);
        return `<button data-act="flag" data-arg="${iso}"${iso === FLAIR.flag() ? ' class="on"' : ''}><canvas width="45" height="30" data-flag="${iso}"></canvas>${esc(c ? c.name : iso)}</button>`;
      });
    }
    const tiled = win.kind === 'paint' || win.kind === 'second',
      per = tiled ? TILES : LINES,
      last = Math.max(0, Math.ceil(items.length / per) - 1);
    win.page = Math.min(win.page, last);
    return (
      `<div class="veil"><div class="win"><div class="line top"><h3>${esc(head)}</h3><span class="gap"></span>${btn('shut', '', '✕', false, 'x')}</div>` +
      `<div class="${tiled ? 'paints' : 'names'}">${items
        .slice(win.page * per, win.page * per + per)
        .map(q => (typeof q === 'function' ? q() : q))
        .join('')}</div>${last ? pager('turnover', win.page, last) : ''}</div></div>`
    );
  }

  const PAGES = {
    train: () => row() + `<div class="two"><div>${vehicle()}</div><div>${catalogue()}</div></div>`,
    whole: trains,
    paints: () => row() + paints(),
    wear,
  };
  function draw() {
    el.innerHTML =
      `<div class="tabs">${Object.keys(TABS)
        .map(k => btn('tab', k, TABS[k], false, k === tab ? 'on' : ''))
        .join(
          ''
        )}<span class="gap"></span>${btn('undo', '', '↶<em> Undo</em>', !steps.length, 'undo')}${btn('close', '', '✕<em> Close</em>')}</div><div class="book pg-${tab}">${PAGES[tab]()}</div>` +
      windowed();
    for (const c of el.querySelectorAll('canvas[data-flag]'))
      FLAGS.paint(c.getContext('2d'), c.dataset.flag, 0, 0, c.width, c.height);
  }

  function open(on) {
    if (on) {
      BOOK.open(false);
      HUD.mapView('back');
      SETTINGS.shut();
      list = current();
      known = JSON.stringify(list);
      // (what can be undone is what was done here: not once the train was changed elsewhere, at a border or a terminal)
      if (steps.length && steps[steps.length - 1].now !== JSON.stringify(train())) steps = [];
      sel = -1;
      page = 0;
      why = '';
      win = null;
      swap = false;
      theme = whole = list.length ? themeOf(list[0].name) : 'soviet';
      // (a set that drives itself counts its own cars)
      cars = clamp(
        list.filter(v => D()[v.name].kind !== 'loco' || D()[v.name].set).length || 9,
        CONSIST.MIN,
        CONSIST.MAX
      );
      draw();
      if (typeof THUMBS === 'undefined') later('js/data/thumbs.js').then(ok => ok && !el.hidden && draw());
    }
    el.hidden = !on;
    document.body.classList.toggle('depot', on);
    // (the train goes up into what is left of the picture over the book)
    CAM.lower(on);
    if (!on) {
      CAM.focus(null);
      PHOTO.drop();
    }
    HUD.pressed('trainbtn', on, 'The depot: put your train together', 'Close the depot');
  }
  function init() {
    el = document.getElementById('depot');
    PHOTO.onready = (key, url) => {
      if (el.hidden || !url) return;
      for (const i of el.querySelectorAll('img[data-key]'))
        if (i.dataset.key === key) {
          i.src = url;
          i.removeAttribute('data-key');
        }
    };
    document.getElementById('trainbtn').addEventListener('click', () => open(el.hidden));
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) {
        // (beside the small window: it is shut)
        if (win && e.target.classList.contains('veil')) {
          win = null;
          draw();
        }
        return;
      }
      if (b.disabled) return;
      // (what changes the train goes to it at once; the rest only redraws the book)
      sync();
      const was = snap(),
        view = [sel, page],
        what = ACT[b.dataset.act](b.dataset.arg);
      if (what) apply(what);
      else if (!el.hidden) draw();
      // (… what else a click changes of it: its country's own, a whole train)
      known = JSON.stringify(current());
      if (b.dataset.act !== 'undo') mark(was, view);
    });
  }

  return {
    init,
    open,
    resize: () => el && !el.hidden && draw(),
    /* looked at now and then while it is open (js/hud.js) */
    update: () => void (el && !el.hidden && sync() && draw()),
    /* a step back (Esc): out of the small window, out of the depot */
    back() {
      if (!win && !swap) return open(false);
      win = null;
      swap = false;
      draw();
    },
    /* a vehicle clicked in the picture above the book: its number in the list */
    pick(i) {
      if (el.hidden || !(i >= 0) || i >= list.length) return;
      if (sel !== i) choose(i);
      if (tab === 'whole' || tab === 'wear') tab = 'train';
      showPage(i);
      draw();
    },
    state: () => ({ list, sel, page, tab, theme, why, win }),
  };
})();
