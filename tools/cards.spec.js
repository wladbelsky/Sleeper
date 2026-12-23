// Bakes what the postcards are put together from (js/card.js) into js/data/cards.js: every landmark, a row of streets
// of every style and size of town, every vehicle — each cut out of its background, as a small WebP with alpha.
// A cut-out is drawn twice, before black and before white: what differs is how much of the background is seen.
const fs = require('fs'),
  path = require('path');
const { test } = require('../tests/support/harness');
const W = 1200,
  H = 800;
// (?only=landmark for a trial: CARDS_ONLY='landmark|car:', nothing is written)
const ONLY = process.env.CARDS_ONLY || '';

test('cards', async ({ wp }) => {
  test.setTimeout(3600000);
  await wp.page.setViewportSize({ width: W, height: H });
  await wp.boot({ page: 'models.html', query: 'm=none&hour=10.5' });
  await wp.eval(() => {
    const cv = document.createElement('canvas');
    window.CUT = {
      /* the scene as it is, before a grey of `bg`: its pixels */
      shot(bg) {
        scene.background = new THREE.Color(bg, bg, bg);
        __t.render();
        const c = renderer.domElement,
          g = Object.assign(cv, { width: c.width, height: c.height }).getContext('2d', { willReadFrequently: true });
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(c, 0, 0);
        return g.getImageData(0, 0, c.width, c.height);
      },
      /* cut out: { url, w, h } of the part that is seen, above `base` (px), at most w × h px; null: nothing is */
      cut(w, h, base = Infinity, q = 0.8) {
        const a = this.shot(0),
          b = this.shot(1),
          n = a.width,
          m = Math.min(a.height, Math.ceil(base)),
          A = a.data,
          B = b.data,
          k0 = [0, 1, 2].map(i => A[i]),
          k1 = [0, 1, 2].map(i => B[i]);
        let x0 = n,
          x1 = -1,
          y0 = m,
          y1 = -1;
        for (let y = 0; y < m; y++)
          for (let x = 0; x < n; x++) {
            const i = (y * n + x) * 4;
            let t = 0;
            for (let c = 0; c < 3; c++) t += 1 - (B[i + c] - A[i + c]) / Math.max(1, k1[c] - k0[c]);
            t = Math.min(1, Math.max(0, t / 3));
            if (t < 0.02) t = 0;
            for (let c = 0; c < 3; c++) A[i + c] = t ? (A[i + c] - k0[c] * (1 - t)) / t : 0;
            A[i + 3] = t * 255;
            if (t > 0.1) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y);
            }
          }
        if (x1 < x0) return null;
        const g = cv.getContext('2d');
        g.putImageData(a, 0, 0);
        const sw = x1 - x0 + 1,
          sh = (base < Infinity ? m : y1 + 1) - y0,
          k = Math.min(1, w / sw, h / sh),
          out = document.createElement('canvas');
        out.width = Math.max(1, Math.round(sw * k));
        out.height = Math.max(1, Math.round(sh * k));
        const o = out.getContext('2d');
        o.imageSmoothingQuality = 'high';
        o.drawImage(cv, x0, y0, sw, sh, 0, 0, out.width, out.height);
        return {
          url: out.toDataURL('image/webp', q),
          w: out.width,
          h: out.height,
          edge: x0 === 0 || x1 === n - 1 || y0 === 0,
        };
      },
      /* nothing but `keep` is seen (a layer of its own), by the lights there are; haze: from `near` m on */
      only(keep, near = 1e6, far = 2e6) {
        scene.traverse(o => o.isLight && o.layers.enable(5));
        for (const k of keep) k.traverse(o => o.layers.enable(5));
        SHOW.cam.layers.set(5);
        SKY.U.fogNear.value = near;
        SKY.U.fogFar.value = far;
      },
      aim(az, el, d, look) {
        Object.assign(SHOW, { az, el, d, look });
      },
    };
  });
  const out = {},
    add = (k, r) => {
      if (!r) return console.log('nothing to be seen of', k);
      if (r.edge && !k.startsWith('town:')) console.log('runs out of the picture:', k);
      // (a vehicle: how long it is, m; a landmark on a hill: 1)
      out[k] = r.hill ? [r.w, r.h, r.url, 1] : r.len ? [r.w, r.h, r.url, r.len] : [r.w, r.h, r.url];
    },
    want = k => !ONLY || new RegExp('^' + ONLY).test(k);

  for (const name of await wp.eval(() => INFRA.names().filter(n => INFRA.DEFS[n].group === 'landmark'))) {
    if (!want(name)) continue;
    add(
      name,
      await wp.eval(
        ([name]) => {
          SHOW.ispec = name;
          SHOW.build();
          const t = SHOW.things[0],
            tan = Math.tan((11 * Math.PI) / 180),
            b = new THREE.Box3().setFromObject(t.mesh),
            w = Math.max(b.max.x - b.min.x, t.def.len || 0),
            h = Math.max(b.max.y, t.def.h || 0),
            deep = b.max.z - t.mesh.position.z,
            asp = innerWidth / innerHeight,
            d = 1.12 * Math.max(h / 2 / tan, w / 2 / (tan * asp)) + deep;
          CUT.aim(82, 2, d, [(b.max.x + b.min.x) / 2, h / 2, t.mesh.position.z]);
          __t.sim(0.05);
          CUT.only([t.mesh]);
          SHOW.cam.far = Math.max(90000, d * 3);
          SHOW.cam.updateProjectionMatrix();
          SHOW.place();
          // (its foot: what is under the ground — a hill's skirt — is cut off where its front stands)
          const p = new THREE.Vector3((b.max.x + b.min.x) / 2, 0, t.mesh.position.z + deep * 0.5).project(SHOW.cam);
          const hill = INFRA.template(name).meta.under > 0;
          return { ...CUT.cut(300, 280, ((1 - p.y) / 2) * renderer.domElement.height), hill };
        },
        [name]
      )
    );
  }
  for (const season of ['summer', 'winter'])
    for (const style of await wp.eval(() => STYLES))
      // (the greatest look like the big ones; `row`: the houses along the line only, seen from the ground)
      for (const size of ['town', 'city', 'big', 'row']) {
        const k = `town:${style}:${size}${season === 'winter' ? ':snow' : ''}`;
        // (where it never snows there is no winter to be drawn)
        if (!want(k) || (season === 'winter' && ['african', 'indian', 'tropical'].includes(style))) continue;
        add(
          k,
          await wp.eval(
            ([style, size, season]) => {
              SHOW.ispec = '';
              SHOW.city = style + ':' + (size === 'row' ? 'town' : size);
              // (js/show.js: snow, trees without their leaves)
              URLQ.set('season', season);
              SHOW.build();
              CUT.aim(90, size === 'row' ? 0.4 : 5, 900, [0, 40, -60]);
              __t.sim(0.05);
              const plain = SHOW.town.meshes[SHOW.town.meshes.length - 1];
              CUT.only([SHOW.town.group], 500, 4200);
              plain.visible = false;
              SHOW.place();
              const p = new THREE.Vector3(0, 0, -12).project(SHOW.cam),
                r = CUT.cut(860, 260, ((1 - p.y) / 2) * renderer.domElement.height, 0.72);
              KIT.U.snow.value = 0;
              return r;
            },
            [style, size, season]
          )
        );
      }
  await wp.eval(() => {
    SHOW.city = '';
  });
  for (const name of await wp.eval(() => STOCK.names().filter(n => !STOCK.DEFS[n].part))) {
    const k = 'car:' + name;
    if (!want(k)) continue;
    add(
      k,
      await wp.eval(
        ([name]) => {
          SHOW.spec = name;
          SHOW.build();
          const tan = Math.tan((11 * Math.PI) / 180);
          CUT.aim(90, 2.5, (SHOW.row.length / 2 + 0.8) / (tan * (innerWidth / innerHeight)) + 2, [0, 2.7, 0]);
          __t.sim(0.05);
          CUT.only([SHOW.row.group]);
          return { ...CUT.cut(170, 80), len: Math.round(SHOW.row.length * 10) / 10 };
        },
        [name]
      )
    );
  }
  const js =
    "'use strict';\n/* Generated by tools/cards.spec.js (tools/test.ps1 -c tools/cards.config.js) — do not edit by hand */\n" +
    'const DATA_CARDS = ' +
    JSON.stringify(out).replace(/\],"/g, '],\n"') +
    ';\n';
  const by = {};
  for (const k in out) by[k.split(/[-:]/)[0]] = (by[k.split(/[-:]/)[0]] || 0) + out[k][2].length;
  console.log(Object.keys(out).length, 'cut-outs', Math.round(js.length / 1024) + ' KB', JSON.stringify(by));
  fs.writeFileSync(path.resolve(__dirname, '..', ONLY ? 'review/cards.js' : 'js/data/cards.js'), js);
});

// All of them on sheets, to be looked at: review/cards-<kind>-<n>.png
test('sheets', async ({ page }) => {
  const s = fs.readFileSync(path.resolve(__dirname, '..', ONLY ? 'review/cards.js' : 'js/data/cards.js'), 'utf8'),
    D = JSON.parse(s.slice(s.indexOf('DATA_CARDS = ') + 13).replace(/;\s*$/, '')),
    KINDS = { landmark: [235, 230, 8, 48], town: [860, 270, 2, 16], car: [180, 90, 9, 99] };
  for (const [kind, [w, h, cols, n]] of Object.entries(KINDS)) {
    const all = Object.keys(D).filter(k => k.startsWith(kind));
    for (let i = 0; i < all.length; i += n) {
      await page.setViewportSize({ width: w * cols, height: h * Math.ceil(Math.min(n, all.length - i) / cols) });
      await page.setContent(
        `<body style="margin:0;background:#b8788f;font:11px sans-serif;color:#fff">${all
          .slice(i, i + n)
          .map(
            k =>
              `<div style="float:left;position:relative;width:${w}px;height:${h}px"><img src="${D[k][2]}" style="position:absolute;bottom:16px;max-width:${
                w - 6
              }px;max-height:${h - 18}px"><span style="position:absolute;bottom:0">${k} ${D[k][0]}×${D[k][1]}</span></div>`
          )
          .join('')}`
      );
      await page.screenshot({ path: path.resolve(__dirname, '..', 'review', `cards-${kind}-${i / n}.png`) });
    }
  }
});
