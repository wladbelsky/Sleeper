'use strict';
/* The page as an app (stage 13; the user, 2026-12-25): installed out of the browser, it starts without a network and
   keeps the screen on. On the web only (`web`): in Wallpaper Engine and from the disk nothing of it is even named — a
   page of the disk may ask for no file. Not on this machine's own server nor in a test, where a worker would give the
   old page, unless the address says ?app; ?app=0: never.
   The files are kept by the service worker (sw.js); here are its registration, the browser's offer to install, the word
   that a new version is there — it is never loaded by itself, a journey is on —, the lock of the screen, and the
   radio's tracks that were played. */
const APP = (() => {
  const MOST = 24, // tracks kept, some 55 MB
    LOOK = 3600e3, // ms between two looks for a new version: the page may be open for weeks
    SHOWN = 40e3; // ms the word of it stays; the settings say it on
  const web =
      !CFG.we &&
      /^https?:$/.test(location.protocol) &&
      URLQ.get('app') !== '0' &&
      (URLQ.has('app') ||
        (!navigator.webdriver && !/^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname))),
    installed = () =>
      web &&
      (navigator.standalone === true ||
        ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches)),
    apple =
      /iPhone|iPad|iPod/.test(navigator.userAgent) || (/^Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1),
    // (this page's own version, as its scripts are asked for)
    mine = +((document.querySelector('script[src*="js/app.js"]') || { src: '' }).src.match(/\?v=(\d+)/) || [])[1];
  let offer = null, // the browser's own question, kept until the button is pressed
    fresh = false, // a newer version is kept than this one
    told = null, // the drawer, when it is open
    lock = null,
    asking = false,
    kept = new Set(); // the names of the tracks that are kept

  if (web) {
    document.head.append(
      Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' })
    );
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      offer = e;
      if (told) told();
    });
    addEventListener('appinstalled', () => {
      offer = null;
      if (told) told();
    });
  }
  /* the question can be asked once */
  function install() {
    const p = offer;
    if (!p) return;
    offer = null;
    if (told) told();
    Promise.resolve(p.prompt()).catch(() => {});
  }

  /* ---------- a new version ---------- */
  function load() {
    JOURNEY.save();
    location.reload();
  }
  function heard(v) {
    if (!(v > mine) || fresh) return;
    fresh = true;
    if (told) told();
    const b = document.getElementById('fresh');
    b.hidden = false;
    b.onclick = load;
    setTimeout(() => (b.hidden = true), SHOWN);
  }

  /* ---------- the screen stays on while the app is seen ---------- */
  async function wake() {
    const want = () => CFG.awake && installed() && !document.hidden;
    if (!navigator.wakeLock || asking) return;
    if (!want()) {
      if (lock) lock.release().catch(() => {});
      return;
    }
    if (lock) return;
    asking = true;
    try {
      const l = await navigator.wakeLock.request('screen');
      lock = l;
      l.addEventListener('release', () => lock === l && (lock = null));
      if (!want()) l.release().catch(() => {});
    } catch (e) {
      /* (a low battery: the screen goes off as it does) */
    }
    asking = false;
  }

  /* ---------- the radio's tracks ---------- */
  const names = async c => (await c.keys()).map(r => r.url.split('/').pop().replace('.mp3', ''));
  /* a track that is heard is kept, in the app alone; the ones kept longest go */
  async function track(url) {
    if (!installed() || !window.caches) return;
    try {
      const c = await caches.open('sleeper-tracks');
      if (!(await c.match(url))) {
        const r = await fetch(url, { cache: 'force-cache' });
        if (r.status !== 200) return;
        await c.put(url, r);
        for (const q of (await c.keys()).slice(0, -MOST)) await c.delete(q);
      }
      kept = new Set(await names(c));
    } catch (e) {
      /* (no room: it plays all the same) */
    }
  }

  /* the drawer's own rows (js/settings.js), of what there is to say just now */
  function rows(panel) {
    const box = document.createElement('div');
    box.id = 'app';
    panel.append(box);
    // (what it says is a row here)
    document.getElementById('fresh').hidden = true;
    const row = (text, button, act) => {
      const l = document.createElement('label'),
        s = document.createElement('span');
      s.textContent = text;
      l.append(s);
      if (button) l.append(Object.assign(document.createElement('button'), { textContent: button, onclick: act }));
      box.append(l);
    };
    told = () => {
      box.textContent = '';
      if (fresh) row('A new version is ready', 'Load it', load);
      if (offer && !installed()) row('Sleeper as an app', 'Install', install);
      if (web && apple && !installed())
        row(
          'To install: tap Share, then Add to Home Screen. The app keeps its own log: copy the save code from the log here and paste it into the app’s settings.'
        );
    };
    told();
  }

  /* when the picture is there: nothing of this is in the way of the start */
  function start() {
    if (!web) return;
    document.addEventListener('visibilitychange', wake);
    wake();
    if (installed()) {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      if (window.caches)
        caches
          .open('sleeper-tracks')
          .then(names)
          .then(l => (kept = new Set(l)))
          .catch(() => {});
    }
    const sw = navigator.serviceWorker;
    if (!sw) return;
    sw.addEventListener('message', e => heard(e.data && e.data.version));
    sw.register('sw.js')
      .then(reg => {
        let at = Date.now();
        const look = () => {
          if (document.hidden || Date.now() - at < LOOK) return;
          at = Date.now();
          reg.update().catch(() => {});
        };
        setInterval(look, 60e3);
        document.addEventListener('visibilitychange', look);
      })
      .catch(() => {
        /* (no worker: the page is as it was) */
      });
  }

  return {
    web,
    installed,
    install,
    rows,
    start,
    wake,
    track,
    /* with no network: the tracks there are; else null, all of them */
    get only() {
      return web && navigator.onLine === false ? kept : null;
    },
  };
})();
