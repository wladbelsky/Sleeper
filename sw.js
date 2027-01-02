'use strict';
/* The service worker (stage 13): the page as an app that starts without a network. Only on the web: js/app.js registers
   it, never in Wallpaper Engine nor from the disk.
   A version is kept whole or not at all: `V` is the page's cache-buster (a test holds them together), and a new one is
   fetched — the page, all it names, the sounds, some 17 MB — into a store of its own beside the old one, which goes only
   when the next but one is there. So no start mixes two of them:
   - the page itself: the network's, which is the newest there is; with no network, or none in WAIT ms, the kept one;
   - a file by its `?v=N`: it never changes under that name, so the kept one, whichever version's it is; one the page asks
     for only later (the postcards' pictures: js/data/cards.js) is kept when it comes, the depot's from the start (`LATE`);
   - the radio's tracks (js/app.js `track` keeps those that were played): the kept one, else the network.
   The files are read out of the page, so there is no list of them to forget. */
const V = 138,
  NAME = 'sleeper-v',
  STORE = NAME + V,
  TRACKS = 'sleeper-tracks',
  WAIT = 4000,
  HOME = new URL('./', self.location).href,
  /* what the page asks for only later, and must have with no network too */
  LATE = ['js/data/thumbs.js'],
  /* what the page asks for by itself, without a version */
  PLAIN = [
    'manifest.webmanifest',
    'icons/icon-32.png',
    'icons/icon-180.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable.png',
    ...[
      'bell',
      'crickets',
      'diesel',
      'groan-1',
      'groan-2',
      'hiss',
      'horn',
      'pass-fast',
      'pass-freight',
      'rain',
      'roll',
      'sea',
      'ship-horn',
      'station',
      'thunder-1',
      'thunder-2',
      'thunder-3',
      'wind',
    ].map(n => `sounds/${n}.mp3`),
  ];

async function fill() {
  const page = await fetch(HOME, { cache: 'no-cache' }),
    files = [...(await page.clone().text()).matchAll(/(?:src|href)="((?:js\/|style)[^"]+)"/g)].map(m => m[1]);
  // (a site put up by halves: the browser tries again at the next start)
  if (!page.ok || !files.length || files.some(f => !f.endsWith('?v=' + V))) throw new Error('not version ' + V);
  const c = await caches.open(STORE),
    all = [
      ...files.map(f => [f, 'default']),
      ...LATE.map(f => [`${f}?v=${V}`, 'default']),
      ...PLAIN.map(f => [f, 'no-cache']),
    ],
    one = async () => {
      for (let q; (q = all.shift());) {
        const url = new URL(q[0], HOME).href,
          r = await fetch(url, { cache: q[1] });
        if (!r.ok) throw new Error(r.status + ' ' + url);
        await c.put(url, r);
      }
    };
  await Promise.all([one(), one(), one(), one(), one(), one()]);
  await c.put(HOME, page);
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      // (the last one stays: a page of that version may be open still)
      const old = (await caches.keys())
        .filter(k => k.startsWith(NAME) && +k.slice(NAME.length) !== V)
        .sort((a, b) => b.slice(NAME.length) - a.slice(NAME.length));
      for (const k of old.slice(1)) await caches.delete(k);
      await self.clients.claim();
      for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage({ version: V });
    })()
  )
);

const kept = async url => (await (await caches.open(STORE)).match(url)) || caches.match(url);
async function home() {
  const net = fetch(HOME, { cache: 'no-cache' }),
    hit = await kept(HOME);
  if (!hit) return net;
  return Promise.race([
    net.then(
      r => (r.ok ? r : hit),
      () => hit
    ),
    new Promise(ok => setTimeout(() => ok(hit), WAIT)),
  ]);
}
/* a player asks for a file in pieces, and Safari takes nothing else */
async function piece(res, range) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(range || '');
  if (!m) return res;
  const b = await res.blob(),
    from = +m[1],
    to = Math.min(m[2] ? +m[2] : Infinity, b.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${from}-${to}/${b.size}`,
      'Content-Length': String(to - from + 1),
    },
  });
}
async function later(e, r, u) {
  const res = await fetch(r);
  if (res.status === 200 && u.searchParams.get('v') === String(V)) {
    const copy = res.clone();
    e.waitUntil(
      caches
        .open(STORE)
        .then(c => c.put(r.url, copy))
        // (no room: it is fetched again)
        .catch(() => {})
    );
  }
  return res;
}
self.addEventListener('fetch', e => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET' || !r.url.startsWith(HOME)) return;
  const path = r.url.slice(HOME.length).split(/[?#]/)[0];
  if (r.mode === 'navigate') {
    if (path === '' || path === 'index.html') e.respondWith(home());
  } else if (path.startsWith('music/'))
    e.respondWith(
      (async () => {
        const hit = await (await caches.open(TRACKS)).match(r.url);
        return hit ? piece(hit, r.headers.get('range')) : fetch(r);
      })()
    );
  else if (/[?&]v=\d+$/.test(u.search) || PLAIN.includes(path))
    e.respondWith(kept(r.url).then(hit => hit || later(e, r, u)));
});
