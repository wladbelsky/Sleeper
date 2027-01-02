// The interface: how large it is, hidden till a click, Esc, a city by its name, a step back in the depot, miles, a
// postcard as a file; nothing drawn under the full map
const { test, expect } = require('./support/harness');

test('a city by its name: from any of its words, without marks, as it calls itself; a click or Enter asks', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const r = await wp.eval(() => {
    const L = q => FIND.list(q).map(id => WORLD.cities[id].name);
    return {
      cologne: L('Koln')[0],
      moscow: L('москва')[0],
      rio: L('janeiro')[0],
      york: L('new y')[0],
      xian: L("xi'an")[0],
      none: L('zzzz').length + L('').length + L('  ').length,
      most: L('s').length,
      // (every city there is by its own name: among the first, unless there are more of that name)
      lost: WORLD.cities.filter(c => !FIND.list(c.name, 99).includes(c.id)).map(c => c.name),
    };
  });
  expect(r).toEqual({
    cologne: 'Cologne',
    moscow: 'Moscow',
    rio: 'Rio de Janeiro',
    york: 'New York',
    xian: 'Xi’an',
    none: 0,
    most: 6,
    lost: [],
  });
  const ask = () =>
    wp.eval(() => [document.getElementById('ask').hidden, document.querySelector('#ask .t').textContent]);
  await page.click('#mapbtn');
  await page.fill('#find input', 'warsz');
  await page.press('#find input', 'Enter');
  expect(await ask()).toEqual([false, 'Warsaw · Warszawa']);
  // one in the other half of the world is found as well
  await page.fill('#find input', 'chicago');
  await page.click('#find .city');
  expect(await ask()).toEqual([false, 'Chicago']);
  expect(await wp.eval(() => document.querySelector('#ask [data-act="go"]').textContent)).toBe('Switch to the West');
  // Esc: the card, what was found, the map, one after another
  await page.press('body', 'Escape');
  await page.fill('#find input', 'lyon');
  const state = () =>
    wp.eval(() => [
      document.getElementById('ask').hidden,
      document.querySelector('#find .box').hidden,
      document.body.dataset.map,
    ]);
  expect(await state()).toEqual([true, false, 'full']);
  await page.press('body', 'Escape');
  expect(await state()).toEqual([true, true, 'full']);
  await page.press('body', 'Escape');
  expect(await state()).toEqual([true, true, 'mini']);
});

test('in Wallpaper Engine, which passes no keys, there is no such field', async ({ wp, page }) => {
  await wp.boot({ we: true, query: 'from=Paris,FR' });
  await page.click('#mapbtn');
  expect(await page.locator('#find').isVisible()).toBe(false);
});

test('the depot: every change can be undone, one after another, also once it was shut; not what the line did', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const state = () =>
      wp.eval(() => ({
        list: JSON.stringify(DEPOT.state().list),
        train: TRAIN.vehicles()
          .map(v => v.name + (v.flip ? '*' : ''))
          .join(),
        auto: CFG.train.auto,
        stable: (STORE.get('stable') || []).length,
        off: document.querySelector('#depot [data-act="undo"]').disabled,
      })),
    act = (a, arg) => page.click(`#depot [data-act="${a}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`);
  await page.click('#trainbtn');
  const S = [await state()];
  expect(S[0].off).toBe(true);
  // taken out, turned round, another train altogether, that one kept
  await act('pick', 2);
  await act('remove');
  S.push(await state());
  await act('turn');
  S.push(await state());
  await act('tab', 'whole');
  await act('preset', 'night');
  S.push(await state());
  await act('keep');
  S.push(await state());
  expect(new Set(S.map(q => q.list)).size).toBe(4);
  expect(S[4].stable).toBe(1);
  await act('close');
  await page.click('#trainbtn');
  for (let i = 3; i >= 0; i--) {
    await act('undo');
    const q = await state();
    expect(q).toEqual({ ...S[i], off: i === 0 });
  }
  // nothing pulls it: it is not set, and comes back all the same
  await act('tab', 'train');
  await act('pick', 0);
  await act('remove');
  expect(await wp.eval(() => DEPOT.state().why)).not.toBe('');
  await act('undo');
  expect(await wp.eval(() => DEPOT.state().why)).toBe('');
  expect((await state()).list).toBe(S[0].list);
  // (what was done at a border meanwhile is not taken back)
  await act('pick', 1);
  await act('turn');
  await act('close');
  await wp.eval(() => {
    CFG.train.theme = 'indian';
    CFG.train.custom = null;
    TRAIN.set();
    DEPOT.open(true);
  });
  expect((await state()).off).toBe(true);
});

test('miles: in the bar, on a city’s card, in the log and in what an award asks for', async ({ wp }) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const r = await wp.eval(() => {
    const id = WORLD.byName('Lyon', 'FR').id,
      out = {},
      look = () => {
        MAP.ask(id);
        BOOK.open(true, null, 'awards');
        return {
          card: document.querySelector('#ask .w').textContent.split(' · ')[0],
          how: document.querySelectorAll('#book .m')[1].textContent,
        };
      };
    out.km = look();
    __t.props({ units: 'mi' });
    out.mi = look();
    BOOK.open(true, null, 'journey');
    out.log = document.querySelector('#book .sum').textContent;
    BOOK.open(false);
    JOURNEY.go(id);
    HUD.update(true);
    out.left = HUD.said().left;
    out.high = [fmtM(100), fmtKm(1609.344)];
    return out;
  });
  const km = parseFloat(r.km.card),
    mi = parseFloat(r.mi.card);
  expect(r.km.card).toBe(km + ' km');
  expect(r.mi.card).toBe(mi + ' mi');
  expect(Math.abs(mi - km / 1.609344)).toBeLessThan(0.6);
  expect(r.km.how).toContain('Run 1,000 km');
  expect(r.mi.how).toContain('Run 621 mi');
  expect(r.mi.how).toContain('of 621 mi');
  expect(r.log).not.toContain('km');
  expect(r.left).toBe(mi + ' mi to Lyon');
  expect(r.high).toEqual(['328 ft', '1,000 mi']);
});

test('the interface hidden till a click: gone, there on a click, there while anything of it is open', async ({
  wp,
  page,
}) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const bare = () => wp.eval(() => (HUD.bare(), document.body.classList.contains('bare')));
  expect(await bare()).toBe(false);
  await wp.eval(() => __t.props({ interface: 'click' }));
  expect(await bare()).toBe(true);
  expect(await wp.eval(() => getComputedStyle(document.getElementById('btns')).pointerEvents)).toBe('none');
  // (a click where a button is hidden opens nothing yet)
  const at = await wp.eval(() => {
    const r = document.getElementById('bookbtn').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
  await page.mouse.click(...at);
  expect(await wp.eval(() => document.getElementById('book').hidden)).toBe(true);
  expect(await bare()).toBe(false);
  await page.mouse.click(...at);
  expect(await wp.eval(() => document.getElementById('book').hidden)).toBe(false);
  await page.waitForTimeout(8500);
  expect(await bare()).toBe(false);
  await page.press('body', 'Escape');
  expect(await bare()).toBe(false);
  await page.waitForTimeout(8500);
  expect(await bare()).toBe(true);
});

test('the interface at any size, in any window: all of it is in the window, and larger by as much as there is room for', async ({
  wp,
  page,
}) => {
  test.setTimeout(400000);
  await wp.boot({ we: true, query: 'from=Paris,FR' });
  // (with the arrows of Wallpaper Engine and the field of a browser)
  await wp.eval(() => {
    CFG.we = false;
    document.getElementById('find').hidden = false;
    FIND.init();
    CFG.we = true;
  });
  const out = [],
    sizes = {};
  for (const [w, h, tb] of [
    [1920, 1080, 48],
    [1366, 768, 48],
    [1280, 720, 0],
    [3840, 2160, 48],
    [390, 844, 0],
    [844, 390, 0],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const k of ['1', '1.25', '2']) {
      const r = await wp.eval(
        ([k, tb]) => {
          __t.props({ uisize: k, taskbar: tb });
          HUD.update(true);
          const bad = [],
            phone = UI.phone(),
            foot = innerHeight - tb + 1,
            // (on a phone the books are scrolled)
            see = (what, sel) => {
              for (const e of document.querySelectorAll(sel)) {
                const r = e.getBoundingClientRect();
                if (!(r.width > 0)) continue;
                if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || (!phone && r.bottom > foot))
                  bad.push([what, sel, e.textContent.slice(0, 20), [r.left, r.top, r.right, r.bottom].map(Math.round)]);
              }
            },
            apart = (what, a, b) => {
              for (const x of document.querySelectorAll(a))
                for (const y of document.querySelectorAll(b)) {
                  const p = x.getBoundingClientRect(),
                    q = y.getBoundingClientRect();
                  if (!(p.width > 0 && q.width > 0)) continue;
                  if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1)
                    bad.push([what, a, b]);
                }
            };
          see('scene', '#hud, #btns button, #mapbtn, #map');
          apart('scene', '#hud', '#map, #btns');
          HUD.mapView('full');
          OFFERS.show();
          MAP.ask(WORLD.byName('Antananarivo', 'MG').id);
          see('map', '#hud, #mapbtn, #halves button, #find input, #offers button, #pad button, #ask, #ask button');
          apart('map', '#hud', '#halves, #find input, #offers, #pad button');
          apart('map', '#offers button', '#pad button, #find input');
          MAP.shut();
          const q = document.querySelector('#find input');
          q.value = 's';
          q.dispatchEvent(new Event('input'));
          see('find', '#find .box button');
          HUD.mapView('back');
          for (const t of ['journey', 'atlas', 'cards', 'awards']) {
            BOOK.open(true, null, t);
            see('log ' + t, '#book, #book button');
          }
          BOOK.open(false);
          DEPOT.open(true);
          for (const t of ['train', 'whole', 'paints', 'wear']) {
            document.querySelector(`#depot [data-act="tab"][data-arg="${t}"]`).click();
            see('depot ' + t, '#depot button');
            // (every theme's catalogue, every theme's whole trains)
            const act = { train: 'theme', whole: 'whole' }[t];
            for (const e of act ? Object.keys(CONSIST.THEMES) : []) {
              document.querySelector(`#depot [data-act="${act}"][data-arg="${e}"]`).click();
              see(`depot ${t} ${e}`, '#depot button');
            }
          }
          DEPOT.open(false);
          return { bad, ui: [UI.small, UI.big], bar: document.getElementById('hud').getBoundingClientRect().height };
        },
        [k, tb]
      );
      out.push(...r.bad.map(b => [w, k, ...b]));
      sizes[w + ':' + k] = [...r.ui, r.bar].map(v => +v.toFixed(2));
    }
  }
  console.log(JSON.stringify(sizes));
  expect(out).toEqual([]);
  expect(sizes['3840:2']).toEqual([2, 2, 164]);
  expect(sizes['1920:1']).toEqual([1, 1, 82]);
  expect(sizes['1920:1.25']).toEqual([1.25, 1.25, 102.5]);
  expect(sizes['1920:2'][1]).toBeGreaterThan(1.4);
  expect(sizes['1280:2'][0]).toBeGreaterThan(1.1);
});

test('nothing is drawn under the full map; the scene is there as soon as it is shut', async ({ wp }) => {
  await wp.boot({ query: 'from=Paris,FR' });
  const r = await wp.eval(() => {
    let n = 0;
    const draw = PIPE.rp.render;
    PIPE.rp.render = () => n++;
    let ms = performance.now();
    const go = k => {
        const was = n;
        for (let i = 0; i < k; i++) {
          VSYNC.due = 0;
          FRAME.last = RT() - 0.02;
          FRAME.wall = Date.now();
          frame((ms += 40));
        }
        return n - was;
      },
      out = {};
    // (what a resize left to be drawn)
    go(1);
    out.scene = go(3);
    HUD.mapView('full');
    const t = T;
    out.map = go(5);
    out.lives = T > t;
    resize();
    out.sized = go(3);
    HUD.mapView('back');
    out.back = go(2);
    PIPE.rp.render = draw;
    return out;
  });
  expect(r).toEqual({ scene: 3, map: 0, lives: true, sized: 1, back: 2 });
});

test('a postcard is saved as a picture; in Wallpaper Engine, which saves no files, there is no such button', async ({
  wp,
  page,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'from=Paris,FR' });
  await wp.eval(() => BOOK.open(true, WORLD.byName('Paris', 'FR').id));
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#book [data-act="picture"]')]);
  expect(file.suggestedFilename()).toBe('Sleeper, Paris.jpg');
  const b = require('fs').readFileSync(await file.path());
  expect([b[0], b[1]]).toEqual([0xff, 0xd8]);
  expect(b.length).toBeGreaterThan(50000);
  await wp.eval(() => {
    CFG.we = true;
    BOOK.open(true, WORLD.byName('Paris', 'FR').id);
  });
  expect(await page.locator('#book [data-act="picture"]').count()).toBe(0);
});

test('in a window lower than the depot is laid out for, all of it can be come by; the postcard makes room for the map', async ({
  wp,
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 600 });
  await wp.boot({ query: 'from=Madrid,ES' });
  const r = await wp.eval(() => {
    DEPOT.open(true);
    document.querySelector('#depot [data-act="theme"][data-arg="european"]').click();
    const book = document.querySelector('#depot .book'),
      all = [...document.querySelectorAll('#depot [data-act="add"]')],
      last = all[all.length - 1];
    last.scrollIntoView();
    const b = last.getBoundingClientRect(),
      hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2);
    const out = { n: all.length, seen: !!hit && last.contains(hit), flows: getComputedStyle(book).overflowY };
    DEPOT.open(false);
    // a card in the corner, and the map opened over it
    document.getElementById('card').classList.add('on');
    HUD.mapView('full');
    out.card = document.getElementById('card').classList.contains('on');
    return out;
  });
  expect(r.n).toBeGreaterThan(8);
  expect(r.seen).toBe(true);
  expect(r.card).toBe(false);
});
