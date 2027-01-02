'use strict';
/* The log moved to another computer by a code (stage 8, part 2; fishy's way): all that is kept — the log, its cities and
   awards, the train, where the trains of both hemispheres are — as one line: JSON squeezed (`deflate-raw`, where the
   browser has it), in the letters of an address (base64url), behind a head that says how. Copied from the log book
   (js/book.js); put in by the browser's drawer (js/settings.js) or by Wallpaper Engine's property `savecode`, there
   loaded once (STORE 'code': the last one). A code is written over what there was (that is kept as 'before') and the page
   starts again. It comes from outside: what is read is checked as any log is, the journeys here; it is never taken
   from the URL. */
const SAVE = (() => {
  const HEAD = ['SLEEPER0-', 'SLEEPER1-'], // plain, squeezed
    KEYS = ['log', 'log.cities', 'log.known', 'train', 'stable', 'journey.E', 'journey.W'],
    BACK = 7 * 864e5, // ms: how long what a code replaced can be brought back
    LONG = 1 << 19, // letters a code may have
    MOST = 1 << 22; // bytes it may open into: no code is a bomb
  async function squeeze(bytes, how, most = Infinity) {
    const r = new Blob([bytes]).stream().pipeThrough(new how('deflate-raw')).getReader(),
      parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      if ((n += value.length) > most) {
        r.cancel().catch(() => {});
        throw new Error('too long');
      }
      parts.push(value);
    }
    const out = new Uint8Array(n);
    n = 0;
    for (const p of parts) out.set(p, (n += p.length) - p.length);
    return out;
  }
  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

  async function code() {
    JOURNEY.save();
    const o = { v: 1 };
    for (const k of KEYS) o[k] = STORE.get(k);
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    let z = null;
    try {
      if (window.CompressionStream) z = await squeeze(bytes, CompressionStream);
    } catch (e) {
      /* (a browser whose stream has no `deflate-raw`: the plain code) */
    }
    return HEAD[z ? 1 : 0] + b64(z || bytes);
  }
  /* the code in what was put in (spaces, line breaks, words round it), or null */
  function pick(text) {
    const m = String(text || '')
      .slice(0, 2 * LONG)
      .replace(/[\s\u200b-\u200d\ufeff]+/g, '')
      .match(/SLEEPER[01]-[A-Za-z0-9_-]+/);
    return m && m[0].length <= LONG ? m[0] : null;
  }
  /* a journey as it may be, or null */
  function trip(old) {
    const s = JOURNEY.renumber(old);
    const n = WORLD.cities.length,
      id = x => Number.isInteger(x) && x >= 0 && x < n,
      num = x => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0);
    if (!s || typeof s !== 'object' || s.v !== 1 || !id(s.from) || !id(s.to)) return null;
    const ids = l => (Array.isArray(l) ? l.filter(id) : []);
    return {
      v: 1,
      from: s.from,
      to: s.to,
      km: num(s.km),
      stops: ids(s.stops),
      visited: ids(s.visited),
      phase: ['run', 'dwell', 'arrived', 'idle'].includes(s.phase) ? s.phase : 'idle',
      wait: Math.min(3600, num(s.wait)),
      trip: num(s.trip),
      // (by way of; the two go together)
      ...(Array.isArray(s.at) && ids(s.via).length === s.at.length
        ? { via: ids(s.via), at: s.at.map(num) }
        : { via: [], at: [] }),
      ...(id(s.pendingTo) ? { pendingTo: s.pendingTo } : {}),
      // (from now on: the time since the code was made is nobody's)
      savedAt: Date.now(),
      stamp: WORLD.STAMP,
      len: num(s.len),
      ...(s.as && typeof s.as === 'object' && typeof s.as.last === 'string' ? { as: { last: s.as.last } } : {}),
    };
  }
  /* the trains of one's own that are kept (js/depot.js), as they may be; undefined: a code from before they were in it */
  function trains(l) {
    if (!Array.isArray(l)) return undefined;
    const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
    return l
      .slice(0, 12)
      .filter(q => plain(q) && Array.isArray(q.list))
      .map(q => ({ c: CONSIST.custom(q.list), q }))
      .filter(({ c }) => c && c.ok)
      .map(({ c, q }) => ({
        list: c.list,
        paint: typeof q.paint === 'string' ? q.paint.slice(0, 40) : '',
        deco: plain(q.deco) ? q.deco : {},
      }));
  }
  /* a code → what is in it, or null */
  async function read(text) {
    // (a word after it has been taken for a part of it: one less, and one less)
    const t = String(text || '').trim();
    let o = await open(t);
    for (let s = t, n = 0; !o && n < 8 && /\s/.test(s.slice(Math.max(0, s.search(/SLEEPER[01]-/)))); n++) {
      s = s.replace(/\s+\S*$/, '');
      o = await open(s);
    }
    return o;
  }
  async function open(text) {
    try {
      const c = pick(text);
      if (!c) return null;
      const raw = unb64(c.slice(HEAD[0].length)),
        bytes = c.startsWith(HEAD[1]) ? await squeeze(raw, DecompressionStream, MOST) : raw,
        o = bytes.length <= MOST && JSON.parse(new TextDecoder().decode(bytes));
      if (!o || typeof o !== 'object' || o.v !== 1 || !o.log || o.log.v !== 1) return null;
      for (const k of ['journey.E', 'journey.W']) o[k] = trip(o[k]);
      o.stable = trains(o.stable);
      o.train = CONSIST.kept(o.train);
      return o;
    } catch (e) {
      return null;
    }
  }
  /* a code put in: written over what there is, the page started again; false: it was no code */
  async function load(text) {
    const o = await read(text);
    if (!o) return false;
    JOURNEY.save();
    const was = { at: Date.now() };
    for (const k of KEYS) was[k] = STORE.get(k);
    STORE.set('before', was);
    for (const k of KEYS) if (k !== 'stable' || o.stable) STORE.set(k, o[k] ?? null);
    STORE.set('code', stamp(pick(text)));
    // (nothing of what runs now is written over it as the page goes, nor by another page)
    STORE.again(true);
    return true;
  }
  /* what the last code replaced, while it can be brought back: { at }, or null */
  function before() {
    const b = STORE.get('before');
    return b && b.log && b.at > Date.now() - BACK ? b : null;
  }
  function back() {
    const b = before();
    if (!b) return;
    for (const k of KEYS) STORE.set(k, b[k] ?? null);
    STORE.set('before', null);
    STORE.again(true);
  }
  /* a code is known by its length and a sum of it (it may be long) */
  function stamp(c) {
    let h = 2166136261;
    for (let i = 0; i < c.length; i++) h = Math.imul(h ^ c.charCodeAt(i), 16777619);
    return c.length + '.' + (h >>> 0).toString(36);
  }
  /* Wallpaper Engine's property: a code there is loaded, once; what is none is said to be none, once */
  let wrong = 0;
  function offer(text) {
    const t = String(text || '').trim(),
      c = pick(t);
    clearTimeout(wrong);
    if (!t || (c && STORE.get('code') === stamp(c)) || STORE.get('nocode') === stamp(t)) return;
    (c ? load(c) : Promise.resolve(false)).then(ok => {
      if (ok) return;
      // (it may be typed still)
      wrong = setTimeout(() => {
        STORE.set('nocode', stamp(t));
        HUD.say('That is not a save code: everything is as it was');
      }, 1500);
    });
  }
  /* the code to the clipboard: true if it went */
  async function copy() {
    const c = await code();
    try {
      await navigator.clipboard.writeText(c);
      return true;
    } catch (e) {
      /* no clipboard (a page of a file, a window that is not in front): the old way */
    }
    const t = document.createElement('textarea');
    t.value = c;
    t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    t.remove();
    return ok;
  }
  return { code, pick, read, load, before, back, offer, copy };
})();
