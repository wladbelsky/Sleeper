// The page as an app (stage 13): the manifest and its icons; the worker keeps a version whole, starts it with no network
// and brings the next one; the drawer's rows; nothing of it in Wallpaper Engine nor from the disk
const fs = require('fs'),
  path = require('path'),
  http = require('http');
const { test, expect } = require('./support/harness');
const root = path.resolve(__dirname, '..'),
  read = f => fs.readFileSync(path.join(root, f), 'utf8'),
  V = +read('index.html').match(/\?v=(\d+)/)[1];

/* a PNG's width and height, from its header */
const size = f => {
  const b = fs.readFileSync(path.join(root, f));
  return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20);
};

/* the site as it is on the web: in a folder, its version raised at will, gone at will */
async function site() {
  const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', mp3: 'audio/mpeg' },
    s = { v: V, asked: [], track: Buffer.alloc(5000, 7) };
  const server = http.createServer((req, res) => {
    const f = decodeURIComponent(req.url.split('?')[0]).replace(/^\/world\/$/, '/world/index.html'),
      file = path.join(root, f.replace(/^\/world\//, ''));
    s.asked.push(req.url);
    let b = null;
    if (/\/music\/[\w-]+\.mp3$/.test(f)) b = s.track;
    else if (f.startsWith('/world/') && file.startsWith(root) && fs.existsSync(file)) b = fs.readFileSync(file);
    if (b && /(index\.html|sw\.js)$/.test(f))
      b = Buffer.from(
        String(b)
          .replaceAll('?v=' + V, '?v=' + s.v)
          .replace(`V = ${V}`, `V = ${s.v}`)
      );
    res.writeHead(b ? 200 : 404, {
      'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream',
      'Cache-Control': 'max-age=600',
    });
    res.end(b || 'none');
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  s.url = `http://127.0.0.1:${server.address().port}/world/`;
  s.close = () => new Promise(ok => (server.close(ok), server.closeAllConnections()));
  return s;
}
const open = async (page, url) => {
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, {
    timeout: 120000,
    polling: 50,
  });
};
const Q = '?app&gl=webgl2&noloop&from=default';

test('the manifest and the worker: icons of their sizes, the version of the page, every sound', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  expect(m.start_url).toBe('./');
  expect(m.icons.map(i => i.purpose + i.sizes)).toEqual(['any192x192', 'any512x512', 'maskable512x512']);
  for (const i of m.icons) expect(size(i.src), i.src).toBe(i.sizes);
  expect(size('icons/icon-180.png')).toBe('180x180');
  const sw = read('sw.js');
  expect(+sw.match(/const V = (\d+)/)[1], 'sw.js: V is the cache-buster').toBe(V);
  const sounds = fs.readdirSync(path.join(root, 'sounds')).filter(f => f.endsWith('.mp3'));
  expect([...sw.matchAll(/^ {6}'([\w-]+)',$/gm)].map(k => k[1] + '.mp3').sort()).toEqual(sounds.sort());
});

test('it starts with no network, whole; the next version is kept beside it and loaded by a click', async ({ page }) => {
  test.setTimeout(8 * 60 * 1000);
  const s = await site();
  try {
    await open(page, s.url + Q);
    const stores = () => page.evaluate(async () => (await caches.keys()).sort());
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 60000 }).toBe(true);
    const missing = await page.evaluate(async v => {
      const c = await caches.open('sleeper-v' + v),
        want = [...document.querySelectorAll('script[src], link[href]')].map(e => e.src || e.href);
      want.push(new URL('./', location.href).href, new URL('sounds/roll.mp3', location.href).href);
      const out = [];
      for (const u of want) if (!(await c.match(u))) out.push(u);
      return out;
    }, V);
    expect(missing).toEqual([]);
    // what is asked for only later — the postcards' pictures — is kept when it comes
    const late = await page.evaluate(async v => {
      const u = new URL('js/data/cards.js?v=' + v, location.href).href,
        c = await caches.open('sleeper-v' + v),
        before = !!(await c.match(u));
      await (await fetch(u)).text();
      for (let i = 0; i < 50 && !(await c.match(u)); i++) await new Promise(ok => setTimeout(ok, 200));
      return [before, !!(await c.match(u))];
    }, V);
    expect(late).toEqual([false, true]);
    expect(await page.locator('#fresh').isVisible()).toBe(false);

    // the next version: found, kept, told; the page goes on with its own until the click
    s.v = V + 1;
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#fresh')).toBeVisible({ timeout: 60000 });
    expect(await stores()).toEqual(['sleeper-v' + V, 'sleeper-v' + (V + 1)]);
    await page.click('#gear');
    await expect(page.locator('#app')).toContainText('A new version is ready');
    await expect(page.locator('#fresh')).toBeHidden();
    await Promise.all([page.waitForEvent('framenavigated'), page.click('#app button')]);
    await page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
    const version = () => page.evaluate(() => document.querySelector('script[src*="js/app.js"]').src.split('?v=')[1]);
    expect(await version()).toBe(String(V + 1));

    // no network at all: another address of the same page, the whole of it from what is kept, its sounds too
    await s.close();
    await open(page, s.url + Q + '&hour=22');
    expect(await version()).toBe(String(V + 1));
    expect(await page.evaluate(async () => (await (await fetch('sounds/horn.mp3')).arrayBuffer()).byteLength)).toBe(
      fs.statSync(path.join(root, 'sounds/horn.mp3')).size
    );
  } finally {
    await s.close().catch(() => {});
  }
});

test('the installed app: the screen stays on, tracks that were heard are there with no network', async ({ page }) => {
  const s = await site();
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { value: true });
      window.__locks = [];
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          request: async () => {
            const l = new EventTarget();
            l.release = async () => ((l.gone = true), l.dispatchEvent(new Event('release')));
            window.__locks.push(l);
            return l;
          },
        },
      });
    });
    await open(page, s.url + Q);
    const held = () => page.evaluate(() => window.__locks.filter(l => !l.gone).length);
    await expect.poll(held).toBe(1);
    await page.click('#gear');
    await page.click('#set-awake');
    await expect.poll(held).toBe(0);
    await page.click('#set-awake');
    await expect.poll(held).toBe(1);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 60000 }).toBe(true);
    // (more of them than are kept: the first ones go)
    const r = await page.evaluate(async () => {
      const ids = MUSIC.LIST.map(t => t.id).slice(0, 26);
      for (const id of ids) await APP.track(new URL(`music/${id}.mp3`, location.href).href);
      const none = APP.only;
      Object.defineProperty(navigator, 'onLine', { get: () => false });
      return { ids, none, kept: [...APP.only] };
    });
    expect(r.none).toBe(null);
    expect(r.kept).toEqual(r.ids.slice(2));
    await s.close();
    const got = await page.evaluate(async id => {
      const q = await fetch(`music/${id}.mp3`, { headers: { Range: 'bytes=1000-1999' } }),
        all = await fetch(`music/${id}.mp3`);
      // (only what is kept is drawn)
      const c = MUSIC.now(),
        ids = new Set();
      for (let i = 0; i < 200; i++) ids.add((MUSIC.pick(c, [], Math.random, APP.only) || {}).id);
      ids.delete(undefined);
      return {
        status: q.status,
        range: q.headers.get('content-range'),
        n: (await q.arrayBuffer()).byteLength,
        all: (await all.arrayBuffer()).byteLength,
        drawn: [...ids],
      };
    }, r.kept[0]);
    expect(got).toMatchObject({ status: 206, range: 'bytes 1000-1999/5000', n: 1000, all: 5000 });
    expect(got.drawn.length).toBeGreaterThan(0);
    expect(got.drawn.filter(id => !r.kept.includes(id))).toEqual([]);
  } finally {
    await s.close().catch(() => {});
  }
});

test("the drawer's Install: there while the browser offers it, asked once; no switch of the screen in a browser", async ({
  wp,
}) => {
  await wp.boot({ query: 'app' });
  const { page } = wp;
  await page.click('#gear');
  await expect(page.locator('#app button')).toHaveCount(0);
  await expect(page.locator('#set-awake')).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    window.__asked = 0;
    e.prompt = () => (window.__asked++, Promise.resolve());
    dispatchEvent(e);
  });
  await page.click('#app button');
  await expect(page.locator('#app button')).toHaveCount(0);
  await page.evaluate(() => APP.install());
  expect(await page.evaluate(() => window.__asked)).toBe(1);
});

for (const [name, opts] of [
  ['in Wallpaper Engine', { we: true, query: 'app' }],
  ['from the disk', { disk: true, query: 'app' }],
  ['on a server of this machine', {}],
])
  test(`${name}: no manifest, no worker`, async ({ wp }) => {
    await wp.boot(opts);
    expect(
      await wp.eval(async () => [
        APP.web,
        document.querySelectorAll('link[rel="manifest"]').length,
        location.protocol === 'file:' ? 0 : (await navigator.serviceWorker.getRegistrations()).length,
      ])
    ).toEqual([false, 0, 0]);
  });
