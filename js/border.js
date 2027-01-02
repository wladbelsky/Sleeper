'use strict';
/* Where the line comes out of one country into another (stage 6): a place of the line, like a town (js/line.js lays
   it at its metres and asks here for all else). By `WORLD.borderKind`:
   - an **open** border (Schengen and the like): only a sign, two flags, the boundary's posts — run past at speed;
   - a **light** one (a customs union): a booth under a canopy, a boom, one officer, no fence; a short stop;
   - a **post**: the train stops before the barrier (`NOSE`), two guards walk along it, one each side, and look at
     every wagon; a few seconds before its time is up the barrier lifts and the signal turns green. It stays up till
     the last wagon is through — and goes up for whatever comes the other way;
   - a **gate**, closely guarded.
   No two look the same (the user, 2026-12-23), two in a row least of all — `what`: the houses are of the country one
   enters (`MANNER`: the family of js/place-border.js and its paints, by the style of its towns), about them stands what
   its land wants (`landOf`: a pass, a desert, woods; trees of the place, boulders), and where a river runs by the line
   the boundary lies in the middle of its bridge, flags and posts at the near end (`WATER.along`).
   From a post a **fence** runs away on both sides of the line, over the hills to the horizon (the user, 2026-12-22):
   wire on posts — and at a guarded border (`gate`) a wall of steel, a raked strip and a second fence beside it, lamps
   and towers along it; on a river: along its bank. Trees and fields keep off it (`clear`).
   What says which countries they are — two flags on their masts, the striped posts, the board with the names (the
   country's own first) — is one mesh over the model with a picture of its own, painted when the place is built
   (`js/flags.js`): four of them (`SETS`), used again and again. */
const BORDER = (() => {
  const NOSE = 32, // where the train's nose stands, metres from the post's middle; the barrier is at BOOM
    BOOM = 38,
    BOOM2 = 47,
    HALF = { post: 160, open: 60 },
    SETS = 4,
    LIFT = 4, // s: how long the barrier takes
    READY = 8, // s before the stop is over it begins to lift
    W = 1024, // the picture: two flags, the posts' stripes, the board
    H = 512,
    FW = 384,
    FH = 256;
  const { PE, YP } = { PE: LAND.TRACKS.ours + 1.9, YP: LAND.RAIL_Y + 0.25 };

  /* ---------- the flags, the posts and the board ---------- */
  const GEO = new Map();
  let sets = null,
    scene = null;
  /* d = { flags: [[x, top, z], …2], fw (a flag's width, m), posts: [[x, z, side 0 | 1, height], …],
     board: { x, y (its middle), z, w, h, one: only the country ahead }} → the geometry, one for each arrangement */
  function geometry(d) {
    const key = JSON.stringify(d);
    let g = GEO.get(key);
    if (g) return g;
    const P = [],
      N = [],
      UV = [],
      A = [],
      I = [],
      quad = (p, uv, n, a = [0, 0, 0, 0]) => {
        const b = P.length / 3;
        p.forEach((q, i) => (P.push(...q), N.push(...n), UV.push(uv[i][0] / W, 1 - uv[i][1] / H), A.push(a[i])));
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      },
      // a rectangle facing +z from (x0, y0) up to (x1, y1), its picture u0 v0 (left, top) … u1 v1
      rect = (x0, y0, x1, y1, z, [u0, v0, u1, v1], n = [0, 0, 1]) =>
        quad(
          [
            [x0, y0, z],
            [x1, y0, z],
            [x1, y1, z],
            [x0, y1, z],
          ],
          [
            [u0, v1],
            [u1, v1],
            [u1, v0],
            [u0, v0],
          ],
          n
        );
    d.flags.forEach(([x, y, z], i) => {
      const fw = d.fw,
        fh = fw / 1.5,
        M = 10;
      for (let k = 0; k < M; k++) {
        const a = k / M,
          b = (k + 1) / M,
          xa = x + 0.07 + a * fw,
          xb = x + 0.07 + b * fw,
          u = q => i * FW + 1 + q * (FW - 2);
        quad(
          [
            [xa, y - fh, z],
            [xb, y - fh, z],
            [xb, y, z],
            [xa, y, z],
          ],
          [
            [u(a), FH - 1],
            [u(b), FH - 1],
            [u(b), 1],
            [u(a), 1],
          ],
          [0, 0, 1],
          [a, b, b, a]
        );
      }
    });
    for (const [x, z, s, h] of d.posts) {
      const r = 0.115,
        u = [2 * FW + s * 128 + 4, 2, 2 * FW + s * 128 + 124, FH - 2],
        side = (ax, az, bx, bz, n) =>
          quad(
            [
              [x + ax, 0.3, z + az],
              [x + bx, 0.3, z + bz],
              [x + bx, h, z + bz],
              [x + ax, h, z + az],
            ],
            [
              [u[0], u[3]],
              [u[2], u[3]],
              [u[2], u[1]],
              [u[0], u[1]],
            ],
            n
          );
      side(-r, r, r, r, [0, 0, 1]);
      side(r, r, r, -r, [1, 0, 0]);
      side(-r, -r, -r, r, [-1, 0, 0]);
      quad(
        [
          [x - r, h, z + r],
          [x + r, h, z + r],
          [x + r, h, z - r],
          [x - r, h, z - r],
        ],
        [
          [u[0], 6],
          [u[2], 6],
          [u[2], 2],
          [u[0], 2],
        ],
        [0, 1, 0]
      );
    }
    const b = d.board;
    if (b)
      rect(b.x - b.w / 2, b.y - b.h / 2, b.x + b.w / 2, b.y + b.h / 2, b.z, [
        b.one ? W / 2 + 1 : 1,
        FH + 1,
        W - 1,
        H - 1,
      ]);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setAttribute('wave', new THREE.Float32BufferAttribute(A, 1));
    g.setIndex(I);
    GEO.set(key, g);
    return g;
  }
  function material(tex) {
    const { attribute, positionLocal, sin, cos, vec3, vec4, texture, float } = THREE.TSL,
      m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      w = attribute('wave', 'float'),
      t = texture(tex),
      // (two waves run down the cloth, each mast's a little apart; the fly hangs a little)
      p = KIT.U.time.mul(5.2).sub(w.mul(6.5)).add(positionLocal.x.mul(0.35)),
      q = KIT.U.time.mul(3.1).sub(w.mul(3.7)).add(positionLocal.x);
    m.positionNode = positionLocal.add(
      vec3(w.mul(w).mul(-0.18), w.mul(w).mul(sin(q).mul(0.12).sub(0.22)), w.mul(sin(p).mul(0.2).add(sin(q).mul(0.16))))
    );
    const shade = float(1).add(w.min(0.35).mul(cos(p)).mul(0.42));
    m.colorNode = vec4(t.rgb.mul(shade), 1);
    // (floodlit by night)
    m.emissiveNode = t.rgb.mul(shade).mul(KIT.U.night).mul(0.42);
    return m;
  }
  /* a country's name in its own first language ('' if it is not known, or the same). By the browser's own tables, but
     for those where they take another language for the first one, or write what no board says */
  const OWN = new Map(
    Object.entries({
      KP: '조선',
      KZ: 'Қазақстан',
      HK: '香港',
      MO: '澳門',
      // (the browsers have the names of countries in the languages they speak themselves)
      GE: 'საქართველო',
      AM: 'Հայաստան',
      AZ: 'Azərbaycan',
      UZ: 'Oʻzbekiston',
      KG: 'Кыргызстан',
      TJ: 'Тоҷикистон',
      TM: 'Türkmenistan',
      MN: 'Монгол Улс',
      NP: 'नेपाल',
      LK: 'ශ්‍රී ලංකාව',
      MM: 'မြန်မာ',
      LA: 'ລາວ',
      KH: 'កម្ពុជា',
      IS: 'Ísland',
      AL: 'Shqipëria',
      MK: 'Северна Македонија',
      XK: 'Kosova',
      BA: 'Bosna i Hercegovina',
      HT: 'Ayiti',
      PG: 'Papua Niugini',
      CF: 'Centrafrique',
      PY: '',
      RW: '',
      NE: '',
      GH: '',
      SN: '',
      NA: '',
      SS: '',
      MD: '',
    })
  );
  function native(code, name) {
    if (!OWN.has(code)) {
      let s = '';
      try {
        const l = new Intl.Locale('und-' + code).maximize();
        const d = new Intl.DisplayNames([l.language + '-' + l.script], { type: 'region' });
        // (a language it does not have: it would answer in the PC's own)
        s = d.resolvedOptions().locale.split('-')[0] === l.language ? d.of(code) || '' : '';
      } catch (e) {
        s = '';
      }
      OWN.set(code, s === code || s.toLowerCase() === name.toLowerCase() ? '' : s);
    }
    return OWN.get(code);
  }
  function paint(s, from, to) {
    const g = s.g;
    g.clearRect(0, 0, W, H);
    [from, to].forEach(({ iso: c, name }, i) => {
      FLAGS.paint(g, c, i * FW, 0, FW, FH);
      const t = FLAGS.trio(c);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = '#' + t[k % 3].toString(16).padStart(6, '0');
        g.fillRect(2 * FW + i * 128, FH - ((k + 1) * FH) / 6, 128, FH / 6 + 1);
      }
      // its half of the board
      const x = (i * W) / 2,
        w = W / 2,
        own = native(c, name);
      g.fillStyle = '#17458f';
      g.fillRect(x, FH, w, FH);
      g.strokeStyle = '#f4f4f0';
      g.lineWidth = 6;
      g.strokeRect(x + 11, FH + 11, w - 22, FH - 22);
      g.fillStyle = '#f4f4f0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const line = (t, y, px) => {
        g.font = `600 ${px}px "Segoe UI", "Noto Sans", system-ui, sans-serif`;
        const k = Math.min(1, (w - 60) / g.measureText(t).width);
        if (k < 1) g.font = `600 ${Math.floor(px * k)}px "Segoe UI", "Noto Sans", system-ui, sans-serif`;
        g.fillText(t, x + w / 2, y);
      };
      if (own) (line(own, FH + 96, 92), line(name, FH + 190, 54));
      else line(name, FH + FH / 2, 92);
    });
    s.tex.needsUpdate = true;
  }
  /* the flags and the names for a thing that has a place for them (`def.build` → { dress }), each
     country as { iso, name }: a set of its own, or null */
  function hoist(d, from, to) {
    const s = sets.find(q => !q.used);
    if (!s) return null;
    s.used = true;
    paint(s, from, to);
    s.mesh.geometry = geometry(d);
    s.mesh.visible = true;
    return s;
  }
  function strike(s) {
    if (!s) return;
    s.used = s.mesh.visible = false;
  }

  /* ---------- the fence ---------- */
  /* where it runs, metres from the post's middle: x at z — behind the post straight off, then winding a little to
     the right, so that it is seen from its side and stays in the frame as far as it goes; toward the camera to the
     left. `R`: from … to, on the far side and on the camera's */
  const R = { far: [-35, -3200], near: [PE + 9, 138] },
    WIDE = 13, // m: how far off the second fence of a guarded border stands
    fences = []; // { x (world), gate, river }
  /* `f`: whose fence — a post's own claim */
  const trail = (z, f) => {
    if (f.river) return WATER.bankOf(f.river, z) - f.x - (f.gate ? WIDE + 9 : 7);
    const d = z < 0 ? -z + R.far[0] : z - R.near[0];
    if (d <= 0) return 0;
    return z < 0 ? 0.2 * d + 24 * Math.sin(d / 210) * smoothstep(0, 260, d) : -0.3 * d;
  };
  /* does a thing m metres wide at world x, z stand clear of every fence */
  function clear(x, z, m) {
    for (const f of fences) {
      if (z < R.far[1] || Math.abs(x - f.x) > 900) continue;
      const d = x - f.x - trail(z, f);
      if (d > -m - 5 && d < m + (f.gate ? WIDE + 6 : 5)) return false;
    }
    return true;
  }
  /* built a piece a step: all of it at once would be a stall of 60 ms */
  const PIECES = [
    [R.near[0], R.near[1]],
    [R.far[0], -180],
    [-180, -420],
    [-420, -1000],
    [-1000, R.far[1]],
  ];
  /* a piece's own geometry, laid on the land as it is, in the post's metres */
  function fenceMesh(p, [from, to]) {
    const gate = p.kind === 'gate',
      K = KIT.open(17),
      far = z => 230 - z, // m from the camera, as it stands at a stop
      thick = (r, z) => Math.max(r, 0.00013 * far(z)), // (nothing thinner than a third of a pixel)
      ground = (x, z) => LAND.height(p.x + x, z),
      row = (from, to, off, fn) => {
        const s = Math.sign(to - from);
        let a = null;
        for (let z = from, end = false; !end;) {
          end = z === to;
          const x = trail(z, p.claim) + off,
            y = ground(x, z),
            b = { x, y, z };
          // (not through a river or a sea)
          if (y < -1.2) a = null;
          else {
            fn(a, b);
            a = b;
          }
          const d = far(z);
          z += s * (d < 420 ? 4 : d < 1100 ? 8 : 16);
          if ((to - z) * s < 0) z = to;
        }
      },
      quad = (a, b, y0, y1, dx) => {
        // (its two faces: the camera sees one or the other)
        const q = [
            [a.x + dx, a.y + y0, a.z],
            [b.x + dx, b.y + y0, b.z],
            [b.x + dx, b.y + y1, b.z],
            [a.x + dx, a.y + y1, a.z],
          ],
          l = Math.hypot(b.x - a.x, b.z - a.z),
          n = [(b.z - a.z) / l, 0, -(b.x - a.x) / l];
        K.quadO(...q, n).quadO(
          ...q,
          n.map(v => -v)
        );
      },
      wire = (from, to, off, h) =>
        row(from, to, off, (a, b) => {
          const r = thick(0.05, b.z);
          K.ink(0x7d8386, KIND.metal).slab(b.x - r, b.x + r, b.y - 1, b.y + h, b.z - r, b.z + r, { skip: '-y' });
          if (a)
            for (const t of [0.3, 0.65, 1]) {
              const w = thick(0.014, b.z);
              K.ink(0x6f7477, KIND.metal);
              quad(a, b, h * t - w, h * t + w, 0);
            }
        });
    if (!gate) wire(from, to, 0, 2.4);
    else {
      const H = 4.2;
      row(from, to, 0, (a, b) => {
        const r = thick(0.11, b.z);
        K.ink(0x4e5558, KIND.metal).slab(b.x - r, b.x + r, b.y - 1, b.y + H + 0.5, b.z - r, b.z + r, { skip: '-y' });
        if (!a) return;
        K.ribs(0xa6adae, 0.28, RIB.x, 0.9);
        quad(a, b, -1, H, 0);
        // (the coil along its top)
        const w = thick(0.09, b.z);
        K.ink(0x5d6568, KIND.metal);
        quad(a, b, H + 0.42 - w, H + 0.42 + w, 0);
        // the strip that is raked every day
        if (far(b.z) < 1500) {
          K.ink(0xb39a6c).quadO(
            [a.x + 3, ground(a.x + 3, a.z) + 0.16, a.z],
            [b.x + 3, ground(b.x + 3, b.z) + 0.16, b.z],
            [b.x + 9.5, ground(b.x + 9.5, b.z) + 0.16, b.z],
            [a.x + 9.5, ground(a.x + 9.5, a.z) + 0.16, a.z],
            [0, 1, 0]
          );
        }
      });
      wire(from, to, WIDE, 2.6);
      // lamps on their masts, a tower now and then
      const start = from < 0 ? R.far[0] : R.near[0],
        d0 = Math.abs(from - start);
      let lamp = Math.ceil(d0 / 45) * 45,
        tower = Math.ceil(Math.max(0, d0 - 170) / 420) * 420;
      row(from, to, 11, (a, b) => {
        const d = Math.abs(b.z - start),
          r = thick(0.06, b.z);
        if (d >= lamp) {
          lamp += 45;
          const q = thick(0.2, b.z);
          K.ink(0x7d8386, KIND.metal).slab(b.x - r, b.x + r, b.y - 1, b.y + 7.4, b.z - r, b.z + r, { skip: '-y' });
          K.lampInk(0xffe2b0, LAMP.night, 2.4).slab(
            b.x - 0.5 - q,
            b.x + 0.2,
            b.y + 7.4,
            b.y + 7.4 + q,
            b.z - q,
            b.z + q
          );
        }
        if (d >= tower + 170 && from < 0) {
          tower += 420;
          const x = b.x + 9,
            y = ground(x, b.z);
          K.ink(0xa9a89f).slab(x - 1.4, x + 1.4, y - 2, y + 9, b.z - 1.4, b.z + 1.4, { skip: '-y' });
          K.ink(0x8a8a82).slab(x - 2.3, x + 2.3, y + 9, y + 10, b.z - 2.3, b.z + 2.3);
          K.lampInk(0x9a8a62, LAMP.night, 0.9).slab(x - 2.1, x + 2.1, y + 10, y + 11.3, b.z - 2.1, b.z + 2.1, {
            skip: '-y+y',
          });
          K.ink(0x55595c).slab(x - 2.6, x + 2.6, y + 11.3, y + 11.7, b.z - 2.6, b.z + 2.6);
        }
      });
    }
    const m = KIT.mesh(KIT.close(), {}, 0);
    m.castShadow = false;
    m.frustumCulled = false;
    m.userData.kitA.set(0, gate ? 1.6 : 1.25, 1, 0);
    return m;
  }
  /* the land under it at a few points: when it has changed (a village laid beside it) the fence is laid anew */
  const lie = p => [-45, -90, -170, -300, -480, -800, 40, 110].map(z => LAND.height(p.x + trail(z, p.claim), z));
  function fence(p, dt) {
    if (p.fence && p.fence.length < PIECES.length) {
      const m = fenceMesh(p, PIECES[p.fence.length]);
      p.fence.push(m);
      p.group.add(m);
      return;
    }
    p.look = (p.look || 0) - dt;
    if (p.look > 0) return;
    p.look = 1;
    const l = lie(p);
    if (p.fence && l.every((h, i) => Math.abs(h - p.lie[i]) < 0.12)) return;
    unfence(p);
    p.lie = l;
    p.fence = [];
  }
  function unfence(p) {
    if (!p.fence) return;
    for (const m of p.fence) {
      p.group.remove(m);
      forget(m);
      m.geometry.dispose();
    }
    p.fence = null;
  }
  /* the ground a border takes, from the moment it is laid till it is let go (js/line.js) */
  function claim(p) {
    if (!p.stops) return;
    const b = p.brook;
    if (b) p.river = WATER.along(p.id, p.x + BRIDGE, b.w, b.name, b.seed);
    // (a formality has none)
    if (p.kind === 'light') return;
    p.claim = { x: p.x, gate: p.kind === 'gate', river: p.river };
    fences.push(p.claim);
    LAND.relay(p.x - (b ? 900 : 60), p.x + 700);
  }
  function leave(p) {
    unbuild(p);
    if (p.claim) fences.splice(fences.indexOf(p.claim), 1);
    if (WATER.rivers.includes(p.river)) WATER.drop(p.river);
    p.claim = p.river = null;
  }

  /* ---------- a place of the line ---------- */
  /* Whose houses: by the style of a country's towns (js/line.js `styleOf`) the family its posts are built in, the paints
     they come in there (`border-post`'s liveries), its guards' coats. A style that is not here builds in `ANY` */
  const ANY = ['slab', 'concrete green', 'green'],
    MANNER = {
      russian: ['slab', 'concrete green ochre blue', 'green'],
      northern: ['gable', 'brick plaster red', 'navy'],
      mediterranean: ['south', 'ochre rose', 'navy'],
      american: ['american', 'stone brick', 'black'],
      latin: ['south', 'blue rose ochre', 'khaki'],
      chinese: ['east', 'red gold', 'green'],
      japanese: ['east', 'wood', 'navy'],
      indian: ['indian', 'sandstone honey', 'khaki'],
      arabian: ['desert', 'white sand', 'khaki'],
      african: ['desert', 'earth sand', 'khaki'],
      tropical: ['east', 'teak gold', 'khaki'],
      brazilian: ['south', 'white rose', 'grey'],
      british: ['gable', 'stone red', 'black'],
      turan: ['desert', 'turquoise white', 'green'],
    },
    BRIDGE = 52, // m from a post's middle to the bridge of the river the boundary runs in
    NEAR = 9; // km: a river this near to a boundary is the boundary
  const mix = (a, b, c = 0) => {
    let h = (Math.imul(a + 0x51ed, 0x9e3779b1) ^ Math.imul(b + c * 977 + 0x2f6e, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 12)) >>> 0;
  };
  /* (the same number whichever way it is crossed) */
  const pairOf = (ev, c) => mix(Math.min(ev.from, ev.to), Math.max(ev.from, ev.to), c);
  /* the land a boundary lies in: '' | 'pass' | 'desert' | 'woods' */
  const DRY = ['desert', 'colddesert', 'redland'];
  function landOf(P) {
    const key = P.t < 0.5 ? P.a : P.b;
    if ((P.near > 420 && P.elev > 700) || (P.near > 260 && P.elev > 1500)) return 'pass';
    if (DRY.includes(key)) return 'desert';
    return BIOME.ROWS[key].wood >= 0.4 ? 'woods' : '';
  }
  /* the river a boundary runs in: a real one that the line crosses near it, or — not in a dry land, nor in the mountains
     — one by chance; null: none. `real`: the route's own { km, river } */
  function brookOf(r, ev, P, land) {
    // (nor where the train comes out of a tunnel or off a bridge)
    if (!ev.land || r.seas.some(s => ev.km > s.km0 - 6 && ev.km < s.km1 + 6)) return null;
    let real = null;
    for (const q of r.rivers)
      if (Math.abs(q.km - ev.km) < NEAR && (!real || Math.abs(q.km - ev.km) < Math.abs(real.km - ev.km))) real = q;
    const seed = pairOf(ev, 3);
    if (real) return { real, w: DATA_WATER.width[real.river], name: DATA_WATER.names[real.river], seed };
    if (land === 'desert' || P.near > 260 || BIOME.ROWS[P.a].bare > 0.3 || WORLD.borderKind(ev.from, ev.to) === 'gate')
      return null;
    return pairOf(ev, 4) % 100 < 22 ? { real: null, w: 16 + (seed % 40), name: '', seed } : null;
  }
  /* What stands at a border event: { name, variant, livery, kind, coat, land, brook }. How strict it is, how far from
     anywhere, its land, its river are the border's, whichever way it is crossed; the houses are the country's one
     enters. Two in a row on a route that would be alike: the second is painted otherwise and laid out the other way
     round. (Kept with the event: `what` is asked every step) */
  const SEEN = new WeakMap();
  function what(ev, r = JOURNEY.route) {
    if (!ev.check) return { name: 'border-open', variant: '', kind: 'open' };
    let w = SEEN.get(ev);
    if (w) return w;
    const kind = WORLD.borderKind(ev.from, ev.to),
      c = WORLD.countries[ev.to],
      [family, paints, coat] = MANNER[LINE.styleOf(c.iso, c.cont)] || ANY,
      P = BIOME.at(r, ev.km),
      // (far from any city: a hut and a lookout)
      far = Math.min(...r.events.filter(e => e.kind === 'city').map(e => Math.abs(e.km - ev.km))) > 45,
      list = paints.split(' ');
    let paint = mix(ev.to, 7) % list.length,
      turned = pairOf(ev, 1) % 2 === 1;
    w = { name: 'border-post', kind: kind === 'post' ? (far && pairOf(ev, 2) % 10 < 6 ? 'halt' : 'house') : kind };
    w.land = landOf(P);
    w.brook = brookOf(r, ev, P, w.land);
    const i = r.events.indexOf(ev),
      before = i > 0 ? r.events.slice(0, i).findLast(e => e.kind === 'border' && e.check) : null;
    if (before) {
      const q = what(before, r);
      if (q.kind === w.kind && q.family === family) turned = !q.turned;
      if (q.livery === family + '-' + list[paint]) paint = (paint + 1) % list.length;
    }
    Object.assign(w, {
      family,
      turned,
      coat,
      livery: family + '-' + list[paint],
      variant: [w.kind, family, ...(turned ? ['b'] : []), ...(w.brook ? ['r'] : [])].join('-'),
    });
    SEEN.set(ev, w);
    return w;
  }
  /* is a river of the route (js/water.js) one that a border of it runs along */
  function takes(q) {
    return JOURNEY.route.events.some(
      e => e.kind === 'border' && e.check && Math.abs(e.km - q.km) < NEAR && (what(e).brook || {}).real === q
    );
  }
  const idOf = ev => 'b' + ev.from + '-' + ev.to + '@' + Math.round(ev.km * 10);
  const halfOf = ev => (ev.check ? HALF.post : HALF.open);
  /* the post on a ferry's quay (`quay`): a part of the harbour, not a place of its own */
  function onQuay(ev, x) {
    const p = draft({ kind: 'border', check: true, km: ev.km, ...ev.sea.cross }, x);
    // (never a hut, nor laid out the other way round: the quay is set out for it; neither land nor river)
    p.kind = p.kind === 'gate' ? 'gate' : 'house';
    return Object.assign(p, { quay: true, variant: p.kind + '-' + p.family, land: '', brook: null });
  }
  function draft(ev, x) {
    const w = what(ev);
    return {
      id: idOf(ev),
      border: ev,
      city: -1,
      x,
      half: halfOf(ev),
      name: w.name,
      variant: w.variant,
      livery: w.livery,
      kind: w.kind,
      family: w.family,
      turned: w.turned,
      coat: w.coat,
      land: w.land,
      brook: w.brook,
      stops: !!ev.check,
      group: new THREE.Group(),
      lay: { rows: [], people: [] },
      units: null,
      chunks: new Map(),
      fars: new Map(),
      lift: 0,
      guards: [],
      set: null,
    };
  }
  /* its trees and boulders: what grows there (js/flora.js), two kinds, off the post's ground on both sides of it and
     behind its fence — the level land round a place is bare otherwise —, date palms at a desert's well */
  function planted(p) {
    if (!p.stops || p.quay) return [];
    const P = CLIME.at(p.x),
      row = P.t < 0.5 ? P.A : P.B,
      list = [...new Set((P.lon < -30 ? row.west : row.trees).filter(s => s !== 'shrub' && INFRA.DEFS['tree-' + s]))],
      seed = pairOf(p.border, 5),
      kinds =
        p.land === 'desert' ? ['date'] : [list[seed % list.length], list[(seed + 1) % list.length]].filter(Boolean),
      out = [...new Set(kinds)].map((s, i) => {
        const w = FLORA.wear(s, P, 0.2 + 0.4 * i, i ? 0.7 : 0.2);
        return { name: 'tree-' + s, ...w, n: p.land === 'desert' ? 11 : Math.round((10 + 34 * P.wood) / kinds.length) };
      });
    if (p.land === 'pass' || p.land === 'desert') {
      const livery = p.land === 'pass' ? 'grey' : P.a === 'redland' ? 'red' : 'sand';
      out.push({ name: 'land-rock', variant: 'b', livery, n: 22, rock: true });
    }
    return out;
  }
  function plant(p) {
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      V = new THREE.Vector3(),
      S = new THREE.Vector3(),
      UP = new THREE.Vector3(0, 1, 0);
    return planted(p).map((k, i) => {
      const d = INFRA.DEFS[k.name],
        rnd = seeded(pairOf(p.border, 11 + i)),
        m = KIT.instances(INFRA.template(k.name, k.variant), d.liveries[k.livery], k.n, 0.3 + 0.3 * i);
      let n = 0;
      for (let t = 0; t < k.n * 6 && n < k.n; t++) {
        const u = rnd(),
          // (some behind the fence, most to the two sides; boulders on the camera's side too)
          x = u < 0.35 ? (rnd() - 0.5) * 96 : (u < 0.68 ? -1 : 1) * (56 + 98 * rnd()),
          fore = k.rock && rnd() < 0.3,
          z = fore ? 13 + 34 * rnd() : u < 0.35 ? -41 - 27 * rnd() : -13 - 54 * rnd(),
          s = k.rock ? 0.5 + rnd() * rnd() * 1.6 : 0.72 + 0.5 * rnd(),
          y = LAND.height(p.x + x, z);
        if (y < -0.8 || !clear(p.x + x, z, k.rock ? 2 : 4)) continue;
        // (the bridge and its banks are free)
        if (p.river && x > BRIDGE - 8 && z > -40) continue;
        m.setMatrixAt(n++, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, rnd() * 6.283), S.set(s, s, s)));
      }
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      m.userData.kitA.z = d.clean ?? 1;
      m.frustumCulled = false;
      return m;
    });
  }
  const landVariant = p => p.land + (p.turned ? '-b' : '');
  function prepare(p) {
    INFRA.template(p.name, p.variant);
    if (!p.stops) return;
    for (const v of INFRA.DEFS['border-guard'].variants) INFRA.template('border-guard', v);
    if (p.land) INFRA.template('border-land', landVariant(p));
    for (const k of planted(p)) INFRA.template(k.name, k.variant);
  }
  /* where the guards stand: on the platforms' height, how far back along the train they go, how many there are */
  const WATCH = { house: [YP, -42, 2], gate: [YP, -42, 2], halt: [0.1, -42, 2], light: [YP, 8, 1] };
  function build(p) {
    const u = INFRA.make(p.name, { variant: p.variant, livery: p.livery });
    p.units = [u];
    p.group.add(u.mesh);
    p.set = hoist(u.dress, ...[p.border.from, p.border.to].map(c => WORLD.countries[c]));
    p.guards = [];
    p.green = [];
    if (p.stops) {
      for (const [z, variant] of [
        [PE + 1.2, p.kind === 'light' ? 'guard' : 'dog'],
        [-PE - 1.1, 'guard'],
      ].slice(0, WATCH[p.kind][2])) {
        const g = INFRA.make('border-guard', { variant, livery: p.coat });
        SKY.moving(g.mesh);
        g.at = { x: NOSE + 4 - p.guards.length * 3, z, dir: -1, t: 0, walk: 0, gone: 0, ry: 0, i: -1 };
        p.guards.push(g);
        p.units.push(g);
        p.group.add(g.mesh);
      }
      if (p.land) {
        const P = CLIME.at(p.x),
          key = P.t < 0.5 ? P.a : P.b,
          l = INFRA.make('border-land', {
            variant: landVariant(p),
            livery: p.land === 'pass' ? 'grey' : key === 'redland' ? 'red' : 'sand',
          });
        p.units.push(l);
        p.group.add(l.mesh);
      }
      p.green = plant(p);
      for (const m of p.green) p.group.add(m);
    }
    // (a post is floodlit by night)
    if (p.stops) for (const q of p.units) q.mesh.userData.kitA.y = 1.6;
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  function unbuild(p) {
    for (const u of p.units || []) {
      p.group.remove(u.mesh);
      forget(u.mesh);
    }
    for (const m of p.green || []) {
      p.group.remove(m);
      forget(m);
      m.dispose();
    }
    strike(p.set);
    unfence(p);
    p.look = 0;
    p.units = p.set = p.green = null;
    p.guards = [];
  }
  /* the guards: along the standing train, a stop at the middle of every wagon to look at it — to the end of the
     post's platforms and back —; with no train there they stand by the barrier */
  const PACE = 1.25,
    LOOK = 3.2;
  function walk(p, g, dt, here) {
    const a = g.at,
      home = NOSE + 4 - p.guards.indexOf(g) * 3,
      [y, back] = WATCH[p.kind];
    let to = home,
      stop = false;
    if (here) {
      // the wagons beside the platform: their middles, from the nose back
      const mids = TRAIN.vehicles()
        .map(v => TRAIN.st.x + v.x - p.x)
        .filter(x => x > back && x < NOSE);
      if (a.i < 0) ((a.i = 0), (a.way = 1));
      if (mids.length) {
        a.i = Math.min(a.i, mids.length - 1);
        to = mids[a.i];
        stop = Math.abs(a.x - to) < 0.05;
        if (stop && (a.t += dt) > LOOK) {
          a.t = 0;
          if (a.i + a.way < 0 || a.i + a.way >= mids.length) a.way = -a.way;
          a.i = Math.max(0, Math.min(mids.length - 1, a.i + a.way));
        }
      }
    } else a.i = -1;
    const d = to - a.x,
      go = Math.abs(d) > 0.05 && !stop;
    if (go) {
      const m = Math.min(Math.abs(d), PACE * dt);
      a.x += Math.sign(d) * m;
      a.gone += m;
    }
    a.walk += ((go ? 1 : 0) - a.walk) * Math.min(1, dt * 6);
    // (looking the way it walks; at a wagon: at the wagon; else down the line)
    const ry = go ? (d > 0 ? Math.PI / 2 : -Math.PI / 2) : here ? (a.z < 0 ? 0 : Math.PI) : -Math.PI / 2;
    let turn = (ry - a.ry) % (2 * Math.PI);
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    a.ry += turn * Math.min(1, dt * 5);
    g.mesh.position.set(a.x, y, a.z);
    g.mesh.rotation.y = a.ry;
    g.tick(dt, { t: T, walk: a.walk, gone: a.gone });
  }
  /* o = { standing: the train stands here at its stop, coming: it is to stop here and has not left yet } */
  function update(p, dt, o) {
    const cx = CAM.view.position.x + ORIGIN.x,
      near = Math.abs(cx - p.x) < 1500;
    if (near && !p.units) build(p);
    else if (!near && p.units && Math.abs(cx - p.x) > 1900) unbuild(p);
    if (!p.units) return;
    if (p.set) p.set.mesh.position.x = p.x - ORIGIN.x;
    if (!p.stops) return p.units[0].tick(dt, { t: T });
    // (on a ferry's quay it has fences of its own: js/strait.js)
    if (p.claim) fence(p, dt);
    const nose = TRAIN.st.x - p.x,
      tail = nose - TRAIN.length(),
      // (a gate has a second boom beyond the first)
      last = p.kind === 'gate' ? BOOM2 : BOOM,
      ours = o.coming
        ? o.standing && (o.go ?? (JOURNEY.st.phase === 'dwell' && JOURNEY.st.wait < READY))
        : nose > -500 && tail < last + 4,
      q = TRAFFIC.span(),
      other = !!q && q[0] - p.x < last + 420 && q[1] - p.x > BOOM - 4,
      // (a locomotive that is changed runs out through it, the other comes in)
      swap = !!TRAIN.shunting && Math.abs(nose) < 100,
      up = ours || other || swap;
    p.lift = up ? Math.min(1, p.lift + dt / LIFT) : Math.max(0, p.lift - dt / LIFT);
    p.units[0].tick(dt, { t: T, open: p.lift, go: (ours || swap) && p.lift >= 0.97 ? 1 : 0 });
    for (const g of p.guards) walk(p, g, dt, o.standing && !ours && !(swap && p.lift));
  }

  /* the country the line is in at world x: what the journey says, but for the metres between it and the posts laid
     (js/country.js: the villages beyond a border are the other country's before the train has crossed it) */
  function countryAt(x) {
    const r = JOURNEY.route;
    if (!r) return -1;
    const km = JOURNEY.st.km;
    let c = WORLD.countryAt(r, km);
    // the posts ahead, and those the journey has passed and the train has not yet
    let ahead = null,
      behind = null;
    for (const p of LINE.places) {
      if (!p.border || p.gauge || (p.sea && !p.sea.cross)) continue;
      if (x > p.x && p.border.km > km - 1e-6 && (!ahead || p.x > ahead.x)) ahead = p;
      if (x < p.x && p.border.km <= km && p.x > TRAIN.st.x && (!behind || p.x < behind.x)) behind = p;
    }
    // (over the sea: the shore one leaves is still the one country's, the other the other's)
    if (ahead) c = ahead.sea ? ahead.sea.cross.to : ahead.border.to;
    else if (behind) c = behind.sea ? behind.sea.cross.from : behind.border.from;
    return c;
  }

  function init(sc) {
    scene = sc;
    sets = Array.from({ length: SETS }, () => {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const mesh = new THREE.Mesh(geometry({ flags: [[0, 12, -9]], fw: 4, posts: [], board: null }), material(tex));
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      scene.add(mesh);
      return { g: cv.getContext('2d'), tex, mesh, used: false };
    });
  }

  return {
    init,
    hoist,
    strike,
    idOf,
    halfOf,
    draft,
    onQuay,
    what,
    takes,
    MANNER,
    READY,
    prepare,
    claim,
    leave,
    clear,
    update,
    countryAt,
    native,
    NOSE,
    BOOM,
    HALF,
    used: () => sets.filter(s => s.used).length,
  };
})();
