'use strict';
/* Where next? Three offers on the full map while the train stands at a trip's end (the user, 2026-12-31): a city near by,
   one far away, and one with something to see — or the next one of an award that is begun. A click asks as any city on
   the map does (js/map.js `ask`); nothing is chosen by itself here (that is `CFG.autoNext`).
   `list()`: [{ kind, id, what }] — the same till the train has gone on, or something of it was seen. */
const OFFERS = (() => {
  const NEAR = [150, 700], // km as the crow flies
    FAR = [2000, 6000],
    SEE = [100, 3000],
    PEOPLE = 300000; // at the least, but for what is offered for its landmark
  const NAME = { near: 'Near by', far: 'Far away', see: 'To see', award: 'For an award' };
  let kept = null;

  /* is the train at a trip's end: arrived, or about to leave for what was chosen by itself (not for what one has just
     chosen, though its locomotive is being changed still) */
  const stands = () =>
    JOURNEY.st.phase === 'arrived' || (CFG.autoNext && JOURNEY.st.phase === 'dwell' && JOURNEY.st.km < 1e-6);

  function list() {
    const at = JOURNEY.origin(),
      key = [at, JOURNEY.st.trip, LOG.S.sights.size, LOG.cities.size].join();
    if (kept && kept.key === key) return kept.all;
    const here = WORLD.cities[at],
      rnd = seeded(at * 7919 + JOURNEY.st.trip * 104729 + 17),
      all = [],
      far = WORLD.cities
        .filter(c => c.hemi === here.hemi && c.id !== at)
        .map(c => ({ c, d: WORLD.gcKm(here.lat, here.lon, c.lat, c.lon) })),
      // one of them by chance, by its weight
      draw = (from, w) => {
        const l = from.filter(q => !all.some(a => a.id === q.c.id)).map(q => [q, w(q)]);
        let x = rnd() * l.reduce((a, q) => a + q[1], 0);
        return (l.find(q => (x -= q[1]) <= 0) || l[0] || [null])[0];
      },
      within = ([a, b], people) => far.filter(q => q.d >= a && q.d <= b && q.c.pop >= people),
      // (bigger likelier, one it has not stopped in far likelier)
      weigh = q => Math.sqrt(q.c.pop / 1e6) * (LOG.cities.has(q.c.id) ? 0.1 : 1),
      add = (kind, q, what = '') => q && all.push({ kind, id: q.c.id, what });
    add('near', draw(within(NEAR, PEOPLE), weigh) || draw(within([0, 1500], 0), weigh));
    add('far', draw(within(FAR, PEOPLE), weigh));
    // an award that is begun, the nearest to its end first; else a landmark not seen yet, a near one likelier
    const begun = AWARDS.cities()
        .filter(q => q.left.length && q.got > 0 && WORLD.cities[q.left[0]].hemi === here.hemi)
        .sort((p, q) => p.left.length - q.left.length)[0],
      next =
        begun &&
        far.filter(q => begun.left.includes(q.c.id) && !all.some(a => a.id === q.c.id)).sort((p, q) => p.d - q.d)[0];
    if (next) add('award', next, begun.a.name);
    else {
      const sight = draw(
        within(SEE, 0).filter(q => LANDMARKS.of(q.c) && !LANDMARKS.seen(q.c)),
        q => 1 / (300 + q.d)
      );
      if (sight) add('see', sight, LANDMARKS.title(sight.c));
    }
    kept = { key, all };
    return all;
  }

  /* the box on the full map, or none; its heading folds it up, and it stays so (STORE 'offers': 0) */
  let shown = '';
  function show() {
    const el = document.getElementById('offers'),
      on = document.body.dataset.map === 'full' && stands();
    if (!on) {
      if (!el.hidden) el.hidden = true;
      shown = '';
      return;
    }
    const all = list(),
      key = kept.key;
    if (shown === key) return;
    shown = key;
    el.textContent = '';
    const add = (tag, cls, text, to = el) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      e.textContent = text;
      to.append(e);
      return e;
    };
    const h = add('button', 'h', 'Where next?');
    h.title = 'Show or hide the offers';
    for (const q of all) {
      const c = WORLD.cities[q.id],
        b = add('button', '', '');
      b.dataset.city = q.id;
      add('span', '', NAME[q.kind], b);
      add('b', '', c.name, b);
      add('i', q.kind === 'see' ? 'crown' : '', q.what || (WORLD.countries[c.country] || {}).name || '', b);
    }
    fold(STORE.get('offers') === 0);
    el.hidden = false;
  }
  function fold(up) {
    const el = document.getElementById('offers');
    el.classList.toggle('up', up);
    el.querySelector('.h').setAttribute('aria-expanded', String(!up));
  }
  function init() {
    document.getElementById('offers').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (!b.dataset.city) {
        const up = !e.currentTarget.classList.contains('up');
        STORE.set('offers', up ? 0 : 1);
        return fold(up);
      }
      MAP.ask(+b.dataset.city);
      MAP.both(+b.dataset.city);
    });
  }
  return { init, list, show, stands };
})();
