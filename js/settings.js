'use strict';
/* The settings drawer, outside Wallpaper Engine only: every WE property (js/properties.js), applied through the same
   listener, kept in localStorage (only what differs from the default). The URL wins over both (?hemi=, ?ts=). */

const SETTINGS = (() => {
  const KEY = 'settings';
  /* what only a browser has: Wallpaper Engine's window has no such row, and no music of ours (js/music.js) */
  const OWN = {
    music: { order: 10.5, text: 'Music', type: 'bool', value: true },
    musicvolume: { order: 10.6, text: 'Music volume', type: 'slider', value: 60, min: 0, max: 100, step: 5 },
    sounds: { order: 10.7, text: 'Sounds of the journey', type: 'bool', value: true },
    soundsvolume: { order: 10.8, text: 'Sound volume', type: 'slider', value: 50, min: 0, max: 100, step: 5 },
    awake: { order: 99, text: 'Keep the screen on', type: 'bool', value: true },
  };
  /* what is another thing here than in Wallpaper Engine when nobody has touched it: a browser's page waits to be sent
     somewhere, a wallpaper runs by itself (the user, 2026-12-31) */
  const HERE = { autonext: false };
  const all = () => {
    const o = { ...WE_PROPERTIES, ...OWN };
    for (const k in HERE) o[k] = { ...o[k], value: HERE[k] };
    return o;
  };
  const URL_KEYS = { hemisphere: 'hemi', timescale: 'ts' };
  const kept = () => STORE.get(KEY) || {};

  /* at start, before the journey loads: the stored values as if WE had sent them */
  function preload() {
    if (CFG.we) return;
    const s = kept(),
      p = {};
    for (const k in s) if (!URLQ.has(URL_KEYS[k])) p[k] = { value: s[k] };
    if (p.hemisphere) CFG.hemi = p.hemisphere.value === 'W' ? 'W' : 'E';
    delete p.hemisphere;
    applyUserProperties(p);
  }

  function value(k, d) {
    const s = kept();
    return k in s ? s[k] : d.value;
  }

  function set(k, v) {
    const s = kept(),
      d = all()[k];
    if (String(v) === String(d.value)) delete s[k];
    else s[k] = v;
    STORE.set(KEY, s);
    applyUserProperties({ [k]: { value: v } });
    const el = document.getElementById('set-' + k);
    if (el && el.type === 'checkbox') el.checked = !!v;
  }

  function build(panel) {
    const rows = Object.entries(all())
      // (nothing lies over a browser's page: `taskbar` is Wallpaper Engine's alone)
      .filter(([k, d]) => d.type !== 'color' && k !== 'taskbar')
      // (a page in the browser leaves the screen alone: js/app.js)
      .filter(([k]) => k !== 'awake' || APP.installed())
      .sort((a, b) => a[1].order - b[1].order);
    panel.innerHTML = '<div class="h">Settings</div>';
    for (const [k, d] of rows) {
      const row = document.createElement('label'),
        name = document.createElement('span');
      name.textContent = d.text;
      row.append(name);
      let el;
      if (d.type === 'combo') {
        el = document.createElement('select');
        for (const o of d.options) el.add(new Option(o.label, o.value));
        el.value = value(k, d);
        if (el.selectedIndex < 0) el.selectedIndex = el.options.length - 1; // (a choice kept that is offered no more)
        el.onchange = () => set(k, el.value);
      } else if (d.type === 'slider') {
        el = Object.assign(document.createElement('input'), {
          type: 'range',
          min: d.min,
          max: d.max,
          step: d.step || 1,
        });
        el.value = value(k, d);
        el.onchange = () => set(k, +el.value);
      } else if (d.type === 'bool') {
        el = Object.assign(document.createElement('input'), { type: 'checkbox' });
        el.checked = !!value(k, d);
        el.onchange = () => set(k, el.checked);
      } else if (d.type === 'textinput') {
        // (a save code: read when the field is left or Enter pressed; a good one starts the page again)
        el = Object.assign(document.createElement('input'), { type: 'text', placeholder: 'Paste it here' });
        el.onchange = () =>
          SAVE.load(el.value).then(ok => {
            if (ok) return;
            el.value = '';
            el.placeholder = 'That is not a save code';
          });
      } else continue;
      el.id = 'set-' + k;
      row.append(el);
      panel.append(row);
    }
    APP.rows(panel);
    // (whose data it is: the licences want it said where the page is seen)
    panel.append(
      Object.assign(document.createElement('a'), {
        className: 'about',
        textContent: 'About & credits',
        href: 'https://github.com/wladbelsky/Sleeper#credits',
        target: '_blank',
        rel: 'noopener',
      })
    );
  }
  function shut() {
    document.getElementById('settings').hidden = true;
  }

  function init() {
    if (CFG.we) return;
    const gear = document.getElementById('gear'),
      panel = document.getElementById('settings');
    gear.hidden = false;
    gear.onclick = () => {
      if (panel.hidden) {
        build(panel);
        // (they would lie over it)
        BOOK.open(false);
      }
      panel.hidden = !panel.hidden;
    };
  }

  return { preload, init, set, shut };
})();
