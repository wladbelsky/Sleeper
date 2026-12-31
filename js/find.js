'use strict';
/* A city found by its name, on the full map. In a browser one types; Wallpaper Engine passes no keys, so there the same
   field opens a small board of letters, and only those that lead on to a city can be clicked.
   A name is looked for from its beginning or from the beginning of any word in it ("janeiro"), without marks, spaces and
   capitals, in English or as the city calls itself ("koln", "москва"); the best first, then the biggest.
   A city clicked is asked about as one on the map is (js/map.js `ask`), wherever in the world it is. */
const FIND = (() => {
  const ROWS = 6,
    // (what no taking apart of a letter and its mark gives)
    PLAIN = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ħ: 'h', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th', ə: 'e' },
    LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let el,
    input,
    box,
    names = null, // [{ id, pop, keys }], made when first looked for
    keys = false, // the board of letters is open
    hits = [];

  const plain = s =>
    s
      .toLowerCase()
      .replace(/[łøđðħıßæœþə]/g, c => PLAIN[c])
      .normalize('NFD')
      .replace(/\p{M}+/gu, '');
  /* a name → what it can be found by: all of it, then what is left of it from each word on */
  function parts(name) {
    const w = plain(name)
      .replace(/['’ʻʼ`.]/g, '')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
    return w.map((_, i) => w.slice(i).join(''));
  }
  function index() {
    return (names ||= WORLD.cities.map(c => {
      const own = parts(c.name),
        nat = c.nat ? parts(c.nat) : [];
      return { id: c.id, pop: c.pop, first: [own[0], nat[0]], keys: [...own, ...nat] };
    }));
  }
  /* what is typed → the cities' ids */
  function list(text, most = ROWS) {
    const q = parts(text)[0] || '',
      out = [];
    if (!q) return out;
    for (const c of index()) {
      if (!c.keys.some(k => k && k.startsWith(q))) continue;
      out.push([c.first.includes(q) ? 0 : c.first.some(k => k && k.startsWith(q)) ? 1 : 2, -c.pop, c.id]);
    }
    return out
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .slice(0, most)
      .map(c => c[2]);
  }
  /* the letters that lead on from what there is */
  function next(text) {
    const q = parts(text)[0] || '',
      out = new Set();
    for (const c of index())
      for (const k of c.keys) if (k && k.length > q.length && k.startsWith(q)) out.add(k[q.length].toUpperCase());
    return out;
  }

  function draw() {
    const text = input.value,
      add = (tag, cls, t, to) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        e.textContent = t;
        to.append(e);
        return e;
      };
    // (no more of them than there is room for under the letters)
    const tb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tb')) || 0,
      room = (innerHeight - tb) / UI.small - (UI.phone() ? 240 : 180) - (keys ? 160 : 0);
    hits = list(text, clamp(Math.floor(room / 50), 2, ROWS));
    box.textContent = '';
    if (keys) {
      const on = next(text),
        b = add('div', 'keys', '', box);
      for (const l of LETTERS) {
        const k = add('button', '', l, b);
        k.dataset.key = l;
        k.disabled = !on.has(l);
      }
      const x = add('button', '', '⌫', b);
      x.dataset.key = '';
      x.title = 'Take the last letter back';
      x.disabled = !text;
    }
    for (const id of hits) {
      const c = WORLD.cities[id],
        b = add('button', 'city', '', box);
      b.dataset.city = id;
      add('b', LANDMARKS.of(c) ? 'crown' + (LANDMARKS.seen(c) ? ' seen' : '') : '', c.name, b);
      add('i', '', [c.nat, (WORLD.countries[c.country] || {}).name].filter(Boolean).join(' · '), b);
    }
    if (text.trim() && !hits.length) add('p', '', 'No city of that name on the map', box);
    box.hidden = !box.childElementCount;
  }
  function pick(id) {
    shut();
    MAP.ask(id);
    if (WORLD.cities[id].hemi === CFG.hemi) MAP.both(id);
  }
  function shut() {
    if (!el) return;
    keys = false;
    hits = [];
    input.value = '';
    input.blur();
    box.hidden = true;
  }

  function init() {
    el = document.getElementById('find');
    input = el.querySelector('input');
    box = el.querySelector('.box');
    input.readOnly = CFG.we;
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing && hits.length) pick(hits[0]);
    });
    input.addEventListener('click', () => {
      if (!CFG.we) return;
      if (keys) return shut();
      keys = true;
      draw();
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.city) return pick(+b.dataset.city);
      input.value = b.dataset.key ? input.value + b.dataset.key : input.value.slice(0, -1);
      draw();
    });
  }
  return {
    init,
    list,
    next,
    shut,
    get open() {
      return !!el && (!box.hidden || document.activeElement === input);
    },
  };
})();
