'use strict';
/* A city found by its name, on the full map: in a browser only, for Wallpaper Engine passes no keys (the user, 2026-12-31).
   A name is looked for from its beginning or from the beginning of any word in it ("janeiro"), without marks, spaces and
   capitals, in English or as the city calls itself ("koln", "москва"); the best first, then the biggest.
   A city clicked is asked about as one on the map is (js/map.js `ask`), wherever in the world it is. */
const FIND = (() => {
  const ROWS = 6,
    // (what no taking apart of a letter and its mark gives)
    PLAIN = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ħ: 'h', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th', ə: 'e' };
  let el,
    input,
    box,
    names = null, // [{ id, pop, keys }], made when first looked for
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

  function draw() {
    const text = input.value,
      add = (tag, cls, t, to) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        e.textContent = t;
        to.append(e);
        return e;
      };
    // (no more of them than there is room for)
    const room = innerHeight / UI.small - (UI.phone() ? 240 : 180);
    hits = list(text, clamp(Math.floor(room / 50), 2, ROWS));
    box.textContent = '';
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
    hits = [];
    input.value = '';
    input.blur();
    box.hidden = true;
  }

  function init() {
    el = document.getElementById('find');
    input = el.querySelector('input');
    box = el.querySelector('.box');
    if (CFG.we) return void (el.hidden = true);
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing && hits.length) pick(hits[0]);
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) pick(+b.dataset.city);
    });
  }
  return {
    init,
    list,
    shut,
    get open() {
      return !!el && (!box.hidden || document.activeElement === input);
    },
  };
})();
