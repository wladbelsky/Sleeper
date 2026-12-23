'use strict';
/* The depot: the panel one's own train is put together in (the user, 2026-12-22: "by a button on the wallpaper
   itself — through the settings it would be too involved"). Clicks only: Wallpaper Engine passes no wheel and no
   keys, so the train's row is paged.
   - the train as a row of vehicles, **its head at the right** — as it runs on the screen (the user, 2026-12-22) —,
     each a side view baked by tools/thumbs.spec.js (js/data/thumbs.js); a click selects one;
   - what the selected one may be done with: moved toward the head or the tail, turned round, given its next cargo
     or paint, taken out;
   - the catalogue: a tab a theme, three sections — what pulls, coaches, wagons; a click adds one behind the
     selected vehicle (or at the tail); a row of presets fills the whole train at once;
   - a tab of what the awards gave (js/awards.js, js/flair.js): a paint for the whole train, ornaments.
   Every change goes to the train at once, under way too (`TRAIN.set`) — unless nothing would pull it: then the
   panel says so and the train stays as it was. The list is kept (`STORE` 'train'). */
const DEPOT = (() => {
  const PAGE = 14; // vehicles in the row at a time
  let el,
    list = [],
    sel = -1,
    page = 0,
    tab = 'soviet',
    why = '',
    preset = 'express';
  const D = () => STOCK.DEFS,
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* the train as it runs → the list the panel works on (a locomotive of two sections is one entry) */
  function current() {
    const c = CFG.train.custom && CONSIST.custom(CFG.train.custom);
    return (c && c.ok ? c.list : CONSIST.list(CFG.train, CFG.seed)).map(v => ({ ...v }));
  }
  const themeOf = CONSIST.themeBy;
  /* the list → the train, if something pulls it. Put together by hand it is one's own from then on, not the
     country's; a whole train of the country's theme by a click stays the country's: the next is of that kind too */
  function apply(what) {
    const c = CONSIST.custom(list);
    why = c.ok ? '' : c.why === 'empty' ? 'Add a locomotive' : 'Nothing pulls it: put a locomotive at the head';
    if (c.ok) {
      const o = { custom: list.map(v => ({ ...v })), made: what !== 'preset' };
      if (what !== 'preset' || tab !== CFG.train.theme) o.auto = false;
      if (what === 'preset')
        Object.assign(o, { theme: tab, preset, cars: list.filter(v => D()[v.name].kind !== 'loco').length });
      TRAIN.set(o);
      TRAIN.keep();
    }
    draw();
  }

  const ACT = {
    close: () => void open(false),
    prev: () => void (page = Math.max(0, page - 1)),
    next: () => void (page = Math.min(Math.floor(Math.max(0, list.length - 1) / PAGE), page + 1)),
    pick: i => {
      // (chosen already: no longer chosen, but the camera stays with it)
      const again = sel === +i;
      sel = again ? -1 : +i;
      if (!again) CAM.focus(TRAIN.vehicles().findIndex(v => v.item === sel));
    },
    tab: k => void (tab = k),
    add: name => {
      const at = sel >= 0 ? sel + 1 : list.length,
        cargo = (D()[name].cargo || []).find(c => c !== 'none');
      if (list.length >= CONSIST.MAX + 3) return;
      list.splice(at, 0, cargo ? { name, cargo } : { name });
      sel = at;
      page = Math.floor(at / PAGE);
      return true;
    },
    wear: k => void FLAIR.wear(k),
    colour: k => void FLAIR.colour(k),
    rename: () => void FLAIR.rename(),
    reflag: () => void FLAIR.reflag(),
    awards: () => void BOOK.open(true, null, 'awards'),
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
    cargo: () => cycle('cargo', v => D()[v.name].cargo || []),
    paint: () => cycle('livery', v => Object.keys(D()[v.name].liveries)),
    /* the country's trains: from the next trip on the train is the country's; what pulls it is so at once */
    auto: () => {
      CFG.train.auto = !CFG.train.auto;
      if (CFG.train.auto && list.length) CFG.train.theme = themeOf(list[0].name);
      TRAIN.set();
      TRAIN.keep();
    },
    preset: k => {
      preset = k;
      const cars = Math.max(CONSIST.MIN, list.filter(v => D()[v.name] && D()[v.name].kind !== 'loco').length || 9);
      list = CONSIST.list({ theme: tab, preset: k, cars }, CFG.seed + list.length);
      sel = -1;
      page = 0;
      return 'preset';
    },
  };
  function move(d) {
    const to = sel + d;
    if (sel < 0 || to < 0 || to >= list.length) return;
    [list[sel], list[to]] = [list[to], list[sel]];
    sel = to;
    page = Math.floor(sel / PAGE);
    return true;
  }
  function cycle(key, options) {
    if (sel < 0) return;
    const o = options(list[sel]);
    if (o.length < 2) return;
    list[sel][key] = o[(o.indexOf(list[sel][key] ?? o[0]) + 1) % o.length];
    return true;
  }

  /* what it weighs, what its locomotives can do: how fast it gathers way (js/traction.js) */
  function weighs() {
    if (!list.length) return '';
    const q = TRACTION.sum(list);
    return ` · ${Math.round(q.t / 10) * 10} t · ${(q.kW / 1000).toFixed(1)} MW`;
  }
  /* what pulls it at the moment, if that is not what heads the list */
  function note() {
    // (a snow plough is pushed ahead of what pulls)
    const v = TRAIN.vehicles().find(q => q.name !== 'spec-rotary');
    if (!v || !v.eng || !list.length || v.name === list[0].name) return '';
    const wire = !JOURNEY.route || RAILS.at(JOURNEY.route, JOURNEY.st.km).wire;
    return ` · pulled here by: ${v.def.title}${wire ? '' : ' (no overhead line)'}`;
  }

  /* what the awards gave: a paint for the train as a whole, what hangs on it */
  function flair(btn, pic) {
    const hex = c => '#' + c.toString(16).padStart(6, '0'),
      P = AWARDS.PAINTS,
      paints = AWARDS.paints(),
      extras = AWARDS.extras().filter(k => k !== 'names'),
      cars = AWARDS.cars(),
      more = AWARDS.LIST.filter(a => !AWARDS.has(a.id)).length,
      land = WORLD.countries.find(c => c.iso === FLAIR.flag()),
      chip = k =>
        `<button class="paint${FLAIR.paint() === k ? ' on' : ''}" data-act="colour" data-arg="${k}"><i>${[
          P[k].roof,
          P[k].belt ?? P[k].body,
          P[k].band,
          P[k].body,
        ]
          .map(c => `<s style="background:${hex(c)}"></s>`)
          .join('')}</i>${esc(P[k].name)}</button>`,
      worn = [
        btn('colour', '', 'Its own colours', false, FLAIR.paint() ? '' : 'on') + paints.map(chip).join(''),
        extras.map(k => btn('wear', k, AWARDS.EXTRAS[k], false, FLAIR.on(k) ? 'on' : '')).join('') +
          (FLAIR.on('plate') ? btn('rename', '', `${FLAIR.name()} ›`) : '') +
          (FLAIR.on('flag') && land ? btn('reflag', '', `Flag: ${land.name} ›`) : ''),
      ];
    return `<div class="cat flair"><div><div class="t">Paint for the whole train</div>${
      worn[0]
    }</div><div><div class="t">Ornaments</div>${worn[1]}</div><div>${
      cars.length
        ? '<div class="t">Special cars (behind the one chosen)</div>' +
          cars
            .map(
              k =>
                `<button class="item" data-act="add" data-arg="${k}"${list.length >= CONSIST.MAX + 3 ? ' disabled' : ''}>${pic(k)}<span>${esc(AWARDS.CARS[k])}</span></button>`
            )
            .join('')
        : ''
    }<div class="t">${
      paints.length + extras.length + cars.length ? '' : 'Nothing yet: they come with the awards. '
    }${more} to be earned</div>${btn('awards', '', 'See the awards')}</div></div>`;
  }

  function draw() {
    const v = sel >= 0 ? list[sel] : null,
      d = v && D()[v.name],
      pages = Math.floor(Math.max(0, list.length - 1) / PAGE) + 1,
      S = CONSIST.stock(tab),
      pic = (name, flip) =>
        typeof THUMBS !== 'undefined' && THUMBS[name]
          ? `<img src="${THUMBS[name]}" alt=""${flip ? ' class="flip"' : ''}>`
          : '',
      btn = (act, arg, text, off, cls = '') =>
        `<button data-act="${act}" data-arg="${esc(arg)}"${off ? ' disabled' : ''}${cls ? ` class="${cls}"` : ''}>${esc(text)}</button>`,
      row = list
        .slice(page * PAGE, page * PAGE + PAGE)
        .map((c, k) => {
          const i = page * PAGE + k,
            def = D()[c.name];
          return `<button class="car ${def.kind}${i === sel ? ' sel' : ''}" data-act="pick" data-arg="${i}" title="${esc(def.title)}">${pic(
            c.name,
            c.flip
          )}<span>${esc(def.title)}${c.cargo && c.cargo !== 'none' ? ' · ' + esc(c.cargo) : ''}</span></button>`;
        })
        .join(''),
      section = (title, names) =>
        `<div><div class="t">${title}</div>${names
          .map(
            n =>
              `<button class="item" data-act="add" data-arg="${n}"${list.length >= CONSIST.MAX + 3 ? ' disabled' : ''} title="${esc(
                D()[n].title
              )}">${pic(n)}<span>${esc(D()[n].title)}</span></button>`
          )
          .join('')}</div>`;
    el.innerHTML =
      `<div class="h"><b>Train</b><span>${list.length} vehicles${esc(weighs())}${esc(note())}${why ? ` · <span class="warn">${esc(why)}</span>` : ''}</span>${btn(
        'close',
        '',
        'Close'
      )}</div>` +
      `<div class="row">${btn('next', '', '‹', page >= pages - 1)}<div class="cars">${row}</div>${btn('prev', '', '›', page === 0)}</div>` +
      `<div class="row tools">${btn('right', '', '← Toward the tail', !v || sel === list.length - 1)}${btn(
        'left',
        '',
        'Toward the head →',
        !v || sel === 0
      )}${btn('turn', '', 'Turn round', !v)}${btn('cargo', '', 'Next cargo', !v || !(d.cargo && d.cargo.length > 1))}${btn(
        'paint',
        '',
        'Next paint',
        !v || Object.keys(d.liveries).length < 2
      )}${btn('remove', '', 'Take out', !v)}</div>` +
      `<div class="row tabs">${Object.keys(CONSIST.THEMES)
        .map(k => btn('tab', k, CONSIST.THEMES[k].title, false, k === tab ? 'on' : ''))
        .join(
          ''
        )}${btn('tab', 'flair', 'Paint & ornaments', false, tab === 'flair' ? 'on' : '')}<span class="gap"></span>${btn(
        'auto',
        '',
        'Follow the country: ' + (CFG.train.auto ? 'on' : 'off'),
        false,
        CFG.train.auto ? 'on' : ''
      )}<span class="t">A whole train:</span>${CONSIST.PRESETS.map(k =>
        btn('preset', k, CONSIST.TITLES[k], tab === 'flair')
      ).join('')}</div>` +
      (tab === 'flair'
        ? flair(btn, pic)
        : `<div class="cat">${section('Locomotives and sets', S.locos)}${section('Coaches', S.pass)}${section('Wagons', S.freight)}</div>`);
  }

  function open(on) {
    if (on) {
      BOOK.open(false);
      list = current();
      sel = -1;
      page = 0;
      why = '';
      tab = list.length ? themeOf(list[0].name) : 'soviet';
      draw();
    }
    el.hidden = !on;
    // (the frame goes down a little while the panel is open: the train stands clear above it)
    CAM.lower(on);
    if (!on) CAM.focus(null);
    document.getElementById('trainbtn').textContent = on ? 'Close train' : 'Train';
  }
  function init() {
    el = document.getElementById('depot');
    document.getElementById('trainbtn').addEventListener('click', () => open(el.hidden));
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b || b.disabled) return;
      // (what changes the train goes to it at once; the rest only redraws the panel)
      const what = ACT[b.dataset.act](b.dataset.arg);
      if (what) apply(what);
      else if (b.dataset.act !== 'close') draw();
    });
  }

  return { init, open, state: () => ({ list, sel, page, tab, why }) };
})();
