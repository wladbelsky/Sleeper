'use strict';
/* The loading screen (the user, 2026-12-23: "more stylish"): the window of a sleeping car by night — hills, a wood with
   a village in it, the poles of the line go by, a glass of tea stands on the sill — over the wallpaper's name on split
   flaps and the journey the train is on. When all is ready the night outside gives way to the scene itself and one goes
   through the window into it.
   Loaded first, before anything heavy: it is there while the rest is read, built and compiled. The page is busy all that
   time, so whatever moves is moved by the compositor (style.css: only `transform` and `opacity` in keyframes); nothing
   here runs by frame. Pure DOM and SVG, no globals of other files. */
const SPLASH = (() => {
  const $ = q => document.querySelector('#splash ' + q),
    W = 1600, // a tile of the land outside, as wide as it is before it comes again; 300 high
    H = 300;
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    f = v => v.toFixed(1),
    // a line of hills that meets itself at the tile's end
    hills = (y, a) => x => y - a.reduce((t, [n, h, p]) => t + h * Math.sin((x / W) * 2 * Math.PI * n + p), 0),
    ground = (at, c) => {
      let d = `M0 ${H}`;
      for (let x = 0; x <= W; x += 10) d += `L${x} ${f(at(x))}`;
      return `<path fill="${c}" d="${d}L${W} ${H}z"/>`;
    },
    tile = body =>
      `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`)}")`;

  function sky() {
    let b = '';
    for (let i = 0; i < 90; i++) {
      const y = rnd() ** 1.5 * 190;
      b += `<circle cx="${f(rnd() * W)}" cy="${f(y)}" r="${f(0.5 + rnd() ** 3 * 1.1)}" fill="#fff" opacity="${f(0.25 + rnd() * 0.65)}"/>`;
    }
    return tile(b);
  }
  function far() {
    return tile(
      ground(
        hills(196, [
          [2, 16, 0.4],
          [3, 11, 2],
          [7, 4, 1],
        ]),
        '#2b4263'
      ) +
        ground(
          hills(218, [
            [1, 9, 3],
            [4, 8, 0.6],
            [9, 2.5, 2],
          ]),
          '#1f3350'
        )
    );
  }
  function wood() {
    const at = hills(243, [
      [1, 8, 1],
      [3, 5, 0],
    ]);
    let b = '';
    // firs, in clumps; none where the village is
    for (let x = 6; x < W - 6; x += 5 + rnd() * 9) {
      const clump = Math.sin((x / W) * 2 * Math.PI * 5) + Math.sin((x / W) * 2 * Math.PI * 2 + 1);
      if ((x > 880 && x < 1180) || clump < -0.5) continue;
      const h = 16 + rnd() * 20 + clump * 5,
        y = at(x) + 4,
        w = h * 0.2;
      b += `<path d="M${f(x - w)} ${f(y)}L${f(x)} ${f(y - h)}L${f(x + w)} ${f(y)}z"/>`;
    }
    b = `<g fill="#14263d">${b}</g>`;
    for (let i = 0; i < 9; i++) {
      const x = 900 + i * 29 + rnd() * 8,
        y = at(x) + 3,
        w = 15 + rnd() * 7,
        h = 8 + rnd() * 4,
        lit = rnd() < 0.7;
      b +=
        `<path fill="#101f33" d="M${f(x)} ${f(y)}v${f(-h)}l${f(w / 2)} -7l${f(w / 2)} 7v${f(h)}z"/>` +
        (lit
          ? `<path fill="#ffc861" d="M${f(x + 3)} ${f(y - h + 2)}h3v3.4h-3zM${f(x + w - 6)} ${f(y - h + 2)}h3v3.4h-3z"/>`
          : '');
    }
    const c = at(1030) + 2;
    b += `<path fill="#101f33" d="M1024 ${f(c)}v-24l5 -17l5 17v24z"/><path fill="#ffc861" d="M1027.6 ${f(c - 21)}h2.8v4h-2.8z"/>`;
    return tile(b + ground(at, '#14263d'));
  }
  function line() {
    // (the poles of the line and their wires, quite near)
    let b = '';
    const n = 2,
      d = W / n;
    for (let i = 0; i < n; i++) {
      const x = i * d + d / 2;
      b += `<path fill="#0a1422" d="M${x - 3} 300V34h6v266zM${x - 26} 52h52v4h-52zM${x - 19} 72h38v3.4h-38z"/>`;
      for (const [o, y] of [
        [-23, 50],
        [23, 50],
        [-16, 70],
        [16, 70],
      ])
        b +=
          `<path fill="none" stroke="#0a1422" stroke-width="1.3" d="M${x + o - d} ${y}Q${x + o - d / 2} ${y + 44} ${x + o} ${y}T${x + o + d} ${y}"/>`.replace(
            `T${x + o + d} ${y}`,
            `Q${x + o + d / 2} ${y + 44} ${x + o + d} ${y}`
          );
    }
    const at = hills(279, [
      [2, 4, 0],
      [5, 3, 1],
      [13, 2, 0],
    ]);
    return tile(b + ground(at, '#0a1422'));
  }
  const TEA =
    '<svg class="tea" viewBox="0 0 60 84"><g class="steam" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M21 20c-5-6 4-8 0-15"/><path d="M31 20c-5-6 4-8 0-15"/></g>' +
    '<path d="M36 8L31 60" stroke="#c9d3da" stroke-width="2"/><path fill="#cfe3ee" opacity=".22" d="M12 24h29l-1 24H13z"/><path fill="#b4541c" d="M12.700 32h27.600l-1.300 46h-25z"/><path fill="#e58a3a" opacity=".7" d="M12.700 32h27.600v2.500H12.700z"/>' +
    '<path fill="#a9b4bc" d="M11 48h31l-1.500 32h-28z"/><path fill="#7c8890" d="M11 48h31v2.600H11zM12.400 77h28.200v3H12.400z"/><path fill="none" stroke="#a9b4bc" stroke-width="3.400" d="M41 53h7c7 0 7 17-1 18h-6"/>' +
    '<path fill="none" stroke="#7c8890" stroke-width="1.300" d="M17 64q4.500-9 9.500 0t9.500 0M17 64q4.500 9 9.500 0t9.500 0"/><path fill="#fff" opacity=".28" d="M14.500 50h3l.8 27h-2.700z"/></svg>';

  function init() {
    $('.sky').style.backgroundImage = sky();
    $('.far').style.backgroundImage = far();
    $('.wood').style.backgroundImage = wood();
    $('.line').style.backgroundImage = line();
    $('.sill').innerHTML = TEA;
    [...'SLEEPER'].forEach((c, i) => {
      const b = document.createElement('b');
      b.textContent = c;
      b.style.animationDelay = 0.15 + i * 0.09 + 's';
      $('.name').append(b);
    });
  }
  /* what is said under the name; how much of the way to the start is done, 0 … 1 */
  function say(text, done, stay) {
    if (text) $('.s').textContent = text;
    if (done !== undefined) $('.way i').style.transform = `scaleX(${done})`;
    /* (it goes by itself if nothing more is heard for a while — style.css `splashfail` —: a slow line gets as far as
       this, and it begins to count anew; what is said at the end for good stays) */
    const n = document.getElementById('splash');
    n.style.animation = 'none';
    void n.offsetWidth;
    if (!stay) n.style.animation = '';
  }
  function off() {
    const n = document.getElementById('splash');
    n.classList.add('off');
    // (through the window: nothing of it is drawn any more)
    setTimeout(() => (n.hidden = true), 1600);
  }
  init();
  return { say, off };
})();
