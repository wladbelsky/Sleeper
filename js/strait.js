'use strict';
/* The straits (stage 6, part 3): where the line comes to the sea (js/world.js: a route's `seas`, from shore to shore,
   and an event of the kind 'shore' at either), the land ends across the whole of the scene and begins again on the
   other side. Up to 60 km of water the line crosses on a bridge; over a wider sea the train is carried by a ferry —
   but under the Channel it goes through a tunnel (js/tube.js: what is seen of it; the two shores are laid here).
   - A shore is a place of js/line.js (the interface is js/border.js's); `list`: the seas that are laid — `x0` … `x1`
     (Infinity till the far shore is near enough to be laid), `a` and `b` their two shores. `cut` is what js/water.js
     takes from every height of the land there; a coast laid nearer than the mountains are seen from bends away behind
     the edge of the frame (`lean`), so that nothing changes in the picture.
   - **The bridge**: an abutment at each shore, spans of 60 m between them, a stayed one in every 1500 m; only those near
     the camera stand, the same few moved on ahead of it. The land's track and the wires run on over it.
   - **A border at sea** (`sea.cross`; the user, 2026-12-23): the train is looked at on both quays (`p.post`, a post of
     js/border.js in a zone of its own behind fences): before it goes aboard, and once it has come ashore. It stands
     there first and goes on to the ship then (`p.pass`: it may), or rolls off the ship to it (`p.ashore`). The
     journey's clock waits meanwhile.
   - **The ferry**: the slip and a harbour at each shore, the ship as long as the train (js/infra-ferry.js). The train rolls aboard
     at a walk and stops; the ramps go up, and the ship carries it (`ride`: how far the train is moved — it stands,
     its wheels still), all of them one body on the swell (`tilt`), to the slip on the other side; the ramps come
     down, it rolls ashore. There is no wire over the ship: the pantographs come down before it. */
const STRAIT = (() => {
  const SPAN = 60,
    BLOCK = 25, // spans' lengths from one stayed span to the next
    STAYED = [10, 14], // which of them it takes
    FEW = 17, // of them at the least
    SLIP = 60, // m of the slip, before the ship begins
    BACK = 200, // m of the quay behind a harbour's shore
    ZONE = 100, // … and as much more where there is a border
    POST = 160, // m behind the shore: the middle of the post there
    EDGE = 22, // … and out from it: the wall to the water
    MOLE = -160, // z of the breakwater
    LOW = -3.4, // … and how much lower than the quay it is
    SEA = 1400, // m of open water at the least (at a high time scale the sea is as narrow as that)
    SLOW = 6, // m/s: on to the ship, and off it
    RAMP = 8, // s: up, or down
    CAST = 14, // s before it leaves the ramps go up
    GO = 0.16, // m/s²: the ship gathers way
    HALT = 0.11, // … and loses it
    WALK = 6; // m: an abutment
  const list = [];
  // (a ship whose train is ashore already, while the next one waits at the next port: two straits close together)
  const moored = [];
  let scene,
    ship = null,
    wake = null,
    U = null,
    swell = 0;
  const pool = { span: [], stayed: [] };

  /* ---------- the ship's measures ---------- */
  const long = () => (TRAIN.ready() ? TRAIN.length() : 260),
    /* its lengths of deck, for the train there is */
    decks = () => Math.max(3, Math.ceil((long() - 48) / 25)),
    shipLen = (n = decks()) => 78 + 25 * n,
    /* where the train's nose stands on it, from its stern */
    berth = () => (shipLen() + long()) / 2;

  /* ---------- a shore as a place ---------- */
  /* (what it takes of the line: some land, the slip, the ship's length) */
  const reach = () => SLIP + shipLen() + 30,
    idOf = ev => 's' + ev.sea.edge + ev.way + '@' + Math.round(ev.km * 10),
    backOf = ev => BACK + (ev.sea.cross ? ZONE : 0),
    halfOf = ev => (ev.port ? (reach() + backOf(ev)) / 2 : 120),
    /* the shore's own x (the slip's or the abutment's landward end), from the place's middle x */
    shoreOf = (ev, x, h) =>
      ev.port ? (ev.way === 'on' ? x - h + backOf(ev) : x + h - backOf(ev)) : ev.way === 'on' ? x - WALK : x + WALK,
    middle = (ev, s, h) =>
      ev.port ? (ev.way === 'on' ? s + h - backOf(ev) : s - h + backOf(ev)) : ev.way === 'on' ? s + WALK : s - WALK,
    of = ev => list.find(L => L.sea === ev.sea);
  /* where the nose stands, from the place's middle */
  function noseAt(ev, p) {
    if (!ev.port) return 0;
    const h = p ? p.half : halfOf(ev),
      s = p ? p.shore : shoreOf(ev, 0, h),
      stern = ev.way === 'on' ? s + SLIP : s - SLIP - shipLen();
    // (at the post on the quay: on its way out till it may go aboard, on its way in once it is ashore)
    if (ev.sea.cross && (ev.way === 'on' ? !(p && p.pass) : p && p.ashore))
      return s + (ev.way === 'on' ? -POST : POST) + BORDER.NOSE - (p ? p.x : 0);
    return stern + berth() - (p ? p.x : 0);
  }
  /* a slip begins on the hundreds (the land's track and the wires end there), a bridge has whole spans */
  function snap(ev, x) {
    const h = halfOf(ev),
      L = of(ev);
    let s = shoreOf(ev, x, h);
    // (as many metres of the scene from shore to shore as the journey takes for it: the near one may have been moved on)
    const far = ev.way === 'off' && L && L.a ? LINE.metres(ev.sea.km1 - ev.sea.km0) : 0;
    if (ev.port) {
      if (ev.way === 'off' && L) s = Math.max(s, L.x0 + 2 * SLIP + shipLen() + Math.max(SEA, far));
      return middle(ev, Math.ceil(s / 100 - 1e-6) * 100, h);
    }
    if (ev.way === 'on' || !L) return Math.ceil(x / 20 - 1e-6) * 20;
    if (L.kind === 'tunnel')
      return L.x0 + WALK + 100 * Math.max(12, Math.ceil(Math.max(x - L.x0 - WALK, far) / 100 - 1e-6));
    let n = Math.max(FEW, Math.ceil(Math.max(x - L.x0 - WALK, far) / SPAN - 1e-6));
    while (n % BLOCK > STAYED[0] && n % BLOCK < STAYED[1]) n++;
    return L.x0 + WALK + n * SPAN;
  }
  function draft(ev, x) {
    const half = halfOf(ev),
      p = {
        id: idOf(ev),
        border: ev,
        city: -1,
        x,
        half,
        sea: ev.sea,
        shore: shoreOf(ev, x, half),
        way: ev.way,
        port: ev.port,
        stops: ev.port,
        group: new THREE.Group(),
        lay: { rows: [], people: [] },
        units: null,
        chunks: new Map(),
        fars: new Map(),
      };
    if (p.port && ev.sea.cross) {
      const q = (p.post = BORDER.onQuay(ev, p.shore + (ev.way === 'on' ? -POST : POST)));
      // (its ground lies on the quay's)
      q.group.position.set(q.x - p.x, 0.03, 0);
      p.group.add(q.group);
      Object.assign(p, { look: 0, pass: false, ashore: false });
    }
    return p;
  }
  /* the level land it wants */
  const zoneOf = p =>
    p.way === 'on'
      ? {
          x0: p.shore - (p.port ? backOf(p.border) + 20 : 190),
          x1: p.shore + 10,
          depth: p.port ? 150 : 24,
          poles: !p.port,
        }
      : {
          x0: p.shore - 10,
          x1: p.shore + (p.port ? backOf(p.border) + 20 : 190),
          depth: p.port ? 150 : 24,
          poles: !p.port,
        };
  const SHIP = ['ferry-end|stern', 'ferry-end|bow', 'ferry-deck|house', 'ferry-deck|open', 'ferry-bridge|'],
    // (what else is on the quay is made as it is set out: `buildPort`)
    HARBOUR = ['ferry-slip|', 'quay-apron|yard', 'quay-apron|sea', 'port-terminal|', 'port-crane|'],
    BRIDGE = ['bridge-sea|span', 'bridge-sea|stayed', 'bridge-abutment|concrete'];
  function prepare(p) {
    for (const k of p.port ? [...HARBOUR, ...SHIP] : p.sea.kind === 'tunnel' ? TUBE.PARTS : BRIDGE)
      INFRA.template(...k.split('|'));
    return p;
  }
  /* it is given its ground: the sea begins there, or ends */
  function claim(p) {
    let L = list.find(q => q.sea === p.sea);
    if (!L) list.push((L = open(p.sea, p.way === 'on' ? p.shore : p.shore - 6000)));
    const d = p.shore - (CAM.view ? CAM.view.position.x + ORIGIN.x : TRAIN.st.x);
    if (p.way === 'on') Object.assign(L, { a: p, d0: d });
    else Object.assign(L, { b: p, x1: p.shore, d1: d });
    for (const r of [...WATER.rivers]) if (r.x1 > L.x0 - 60 && r.x0 < L.x1 + 60) WATER.drop(r);
    relay(p.shore);
  }
  function relay(x) {
    LAND.relay(x - 900, Infinity, true);
    COUNTRY.relay(x - 250, Infinity);
  }
  const open = (sea, x0) => ({
    sea,
    of: JOURNEY.route,
    kind: sea.kind,
    x0,
    x1: Infinity,
    d0: 1e6,
    d1: 1e6,
    a: null,
    b: null,
    seed: ((sea.edge * 37) % 97) + 0.5,
    spans: new Map(),
    ends: [],
  });
  /* is its shore still to be laid, though the journey has come by it */
  function pending(ev) {
    if (ev.kind !== 'shore') return false;
    const L = of(ev);
    return ev.way === 'off' ? !!L && !L.b : !L && JOURNEY.st.km < ev.sea.km1 - 1e-6;
  }
  /* the scene is laid anew: is the train at sea? then there is one round it */
  function find() {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    if (!r) return;
    const s = r.seas.find(
      s => js.km > s.km0 + 1e-6 && (js.km < s.km1 - 1e-6 || (js.km < s.km1 + 1e-6 && js.phase === 'dwell'))
    );
    if (!s || list.some(L => L.sea === s)) return;
    const gone = Math.max(2500, LINE.metres(js.km - s.km0)),
      ferry = s.kind === 'ferry';
    list.push(
      open(
        s,
        Math.floor((TRAIN.st.x - gone - (ferry ? SLIP + berth() : 0)) / 100) * 100 - (s.kind === 'tunnel' ? WALK : 0)
      )
    );
    if (ferry) ship = Object.assign(build(s, 'sea'), { on: true });
  }

  /* ---------- the land's cut ---------- */
  /* how far the coast lies from where the line leaves it, at z; `d`: how far ahead of the camera it was laid */
  function coast(L, z, k, d) {
    const f = Math.abs(z);
    return (
      // (a harbour's quay is straight, as far as it goes)
      smoothstep(L.kind === 'ferry' ? 135 : 60, 330, f) * (LAND.noise(z / 190, L.seed + k, 91) - 0.5) * 130 +
      smoothstep(300, 2600, f) * (LAND.noise(z / 1500, L.seed + k, 92) - 0.5) * 1100 +
      // (laid near the train all the same — a journey taken up beside it —: the harbour's water is there)
      Math.max(0, 0.42 * f - Math.max(d, 500) + 350)
    );
  }
  function cut(x, z, h) {
    const f = Math.abs(z);
    if (f < 700 || z > 0) for (const L of TUBE.hills) if (x > L.x0 - 500 && x < L.x1 + 500) h = TUBE.cut(L, x, z, h);
    for (const L of list) {
      if (L.kind === 'tunnel') {
        h = TUBE.cut(L, x, z, h);
        continue;
      }
      if (x < L.x0 - 700 || (f < 800 && (x < L.x0 - 150 || x > L.x1 + 1100))) continue;
      const in0 = L.kind === 'ferry' ? 4 : WALK,
        t = Math.min(
          x - L.x0 - in0 - coast(L, z, 0, L.d0),
          L.x1 === Infinity ? Infinity : L.x1 - in0 + coast(L, z, 3, L.d1) - x
        );
      if (t <= 0) continue;
      const quay = L.kind === 'ferry' ? 1 - smoothstep(128, 190, f) : 0,
        bank = lerp(26 + 0.16 * Math.min(f, 500), 10, quay),
        u = Math.min(1, t / bank),
        L0 = WATER.LEVEL - 0.4;
      let g =
        u < 1
          ? lerp(h, L0, f < 60 ? 1 - Math.pow(1 - u, 1.6) : u * u * (3 - 2 * u))
          : Math.max(WATER.BED, L0 - (t - bank) * 0.3) - 14 * smoothstep(1500, 4000, f);
      // (the wall of the abutment, the quay stand in it)
      if (f < 14) g = Math.min(g, -3.2);
      // an island, now and then: near ones low, one on the horizon higher
      if (z < -600 && t > 900) {
        const i =
          smoothstep(0.8, 0.88, LAND.noise(x / 1500, z / 900, 85)) *
          smoothstep(700, 1100, f) *
          (1 - smoothstep(9500, 12000, f)) *
          smoothstep(900, 1800, t);
        if (i > 0) g = lerp(g, Math.max(h, 0) + 5, i);
      }
      h = Math.min(h, g);
    }
    return h;
  }
  /* a sea between xa and xb, or null */
  const sea = (xa, xb) => list.find(L => xa < L.x1 && xb > L.x0) || null,
    /* … or a hill with a tunnel through it (js/tube.js): nothing stands there either */
    over = (xa, xb) => sea(xa, xb) || TUBE.hill(xa, xb),
    /* … that all of xa … xb lies in */
    within = (xa, xb) => list.some(L => xa > L.x0 && xb < L.x1),
    /* … that a ferry crosses: no track there, no wires */
    ferry = x => list.some(L => L.kind === 'ferry' && x > L.x0 && x < L.x1);

  /* ---------- the bridge ---------- */
  const variantAt = m => {
    const q = m % BLOCK;
    return q === STAYED[0] ? 'stayed' : q > STAYED[0] && q < STAYED[1] ? '' : 'span';
  };
  function bridge(L, cx, side) {
    const xs = L.x0 + WALK,
      last = L.x1 === Infinity ? Infinity : Math.round((L.x1 - L.x0 - 2 * WALK) / SPAN),
      a = Math.max(0, Math.floor((cx - side - xs) / SPAN) - 3),
      b = Math.min(last - 1, Math.floor((cx + side - xs) / SPAN));
    for (const [m, u] of L.spans)
      if (m < a || m > b) {
        L.spans.delete(m);
        u.mesh.visible = false;
        pool[u.variant].push(u);
      }
    let budget = 2;
    for (let m = a; m <= b && budget > 0; m++) {
      const v = variantAt(m);
      if (!v || L.spans.has(m)) continue;
      let u = pool[v].pop();
      if (!u) {
        u = INFRA.make('bridge-sea', { variant: v });
        scene.add(u.mesh);
      }
      u.set({ depth: -WATER.BED, pier: m ? 1 : 0 });
      u.mesh.visible = true;
      u.x = xs + (m + (v === 'stayed' ? 2 : 0.5)) * SPAN;
      L.spans.set(m, u);
      budget--;
      SKY.fresh();
    }
    for (const u of L.spans.values()) u.mesh.position.x = u.x - ORIGIN.x;
    // the abutments
    for (const e of [0, 1]) {
      const x = e ? L.x1 - WALK / 2 : L.x0 + WALK / 2;
      let u = L.ends[e];
      if (!u && Math.abs(x - cx) < 1500) {
        u = L.ends[e] = INFRA.make('bridge-abutment', { variant: 'concrete' });
        u.set({ depth: -WATER.BED, seat: INFRA.template('bridge-sea', 'span').meta.seat });
        u.mesh.rotation.y = e ? Math.PI : 0;
        scene.add(u.mesh);
        SKY.fresh();
      } else if (u && Math.abs(x - cx) > 2000) {
        lose(u.mesh);
        u = L.ends[e] = null;
      }
      if (u) u.mesh.position.x = x - ORIGIN.x;
    }
  }
  function lose(mesh) {
    mesh.removeFromParent();
    forget(mesh);
  }

  /* ---------- the harbour ---------- */
  /* its things are set out a few a step, the nearest to the line first: x from the shore toward the sea, z, y
     (0 the quay, `sea`: it floats), `way`: it looks toward the sea (else as it is, its front toward the camera).
     What only stands there and is there more than once, turned the same way, is one draw in all its colours (`row`;
     `bunch.on`: off, every thing is a mesh of its own — the picture is the same, tests/strait.spec.js) */
  const bunch = { on: true },
    ALONE = /^(ferry-|quay-|boat-|port-(crane|terminal|light|control|patrol|pontoon|buoy))/;
  function buildPort(p) {
    const on = p.way === 'on',
      d = on ? 1 : -1,
      rnd = seeded(p.sea.edge * 13 + (on ? 1 : 2)),
      any = l => l[Math.floor(rnd() * l.length)],
      cross = !!p.post,
      back = backOf(p.border),
      set = [],
      put = (name, variant, x, z, o = {}) => set.push({ name, variant, x: p.shore + d * x - p.x, z, o });
    put('ferry-slip', '', SLIP / 2, 0, { way: true, st: { open: 0 } });
    put('quay-apron', 'sea', EDGE / 2, 0, { way: true });
    for (let x = -50; x > -back; x -= 100) put('quay-apron', 'yard', x, 0);

    // --- beyond the line: the passengers' hall, the warehouses, the cranes over a ship at the quay
    put('port-terminal', '', -52, -29);
    put('works-warehouse', any(['brick', 'steel']), cross ? -240 : -135, cross ? -42 : -32);
    put('works-warehouse', any(['brick', 'steel']), -64, -88);
    put('works-warehouse', any(['brick', 'steel']), cross ? -245 : -150, -94);
    for (const x of [-14, -96, cross ? -222 : -178]) put('yard-mast', any(['pole', 'lattice']), x, -24);
    // (the cranes at the water's edge, their jibs out over it)
    for (const z of [-42, -76, -108])
      put('port-crane', '', EDGE - 4, z, { ry: (d * Math.PI) / 2, st: { phase: rnd() * 6 } });
    put('boat-ship', '', EDGE + 7.8, -82, { ry: (any([-1, 1]) * Math.PI) / 2, sea: 0.4 });
    put('front-boxes', 'a', -14, -44);
    put('front-boxes', 'b', -14, -70);
    put('front-piles', '', -12, -98);
    put('port-stuff', any(['crates', 'drums', 'cable']), -2, -24);

    // --- before it, all of it low: a road with what waits to go aboard, the car park, goods in store, the fishermen's corner
    let x = -6;
    for (let k = 0; k < 9; k++) {
      const v = any(['car-truck', 'car-van', 'car-truck', 'car-sedan', 'car-wagon', 'car-suv', 'car-minibus']);
      if (rnd() < 0.82) put(v, '', x - 4, 26.4, { way: true, y: 0.12 });
      x -= 10 + rnd() * 9;
    }
    for (let k = 0; k < 5; k++)
      put(any(['car-sedan', 'car-hatch', 'car-van']), '', -20 - k * (cross ? 16 : 33) - rnd() * 12, -18.4, {
        way: true,
        y: 0.12,
      });
    put('port-stuff', 'anchor', -98, 34, { y: 0.1 });
    put('port-stuff', 'nets', 2, 36, { y: 0.1 });
    put('port-stuff', 'boat', -16, 42, { y: 0.1 });
    put('port-stuff', any(['crates', 'cable']), -34, 34, { y: 0.1 });
    put('port-stuff', 'drums', -1, 62, { y: 0.1 });
    const park = cross ? -245 : -142;
    put('front-yard', 'parking', park, 68, { y: 0.1 });
    for (const z of [-32.6, -27.4, -12.6, -7.4])
      for (let i = 0; i < 18; i++)
        if (rnd() < 0.3)
          put(any(['car-sedan', 'car-hatch', 'car-wagon', 'car-suv']), '', park + d * (-22.1 + i * 2.6), 68 + z, {
            y: 0.19,
            ry: (any([-1, 1]) * Math.PI) / 2,
          });
    put('front-boxes', any(['a', 'b']), -66, 62, { y: 0.1 });
    put('front-boxes', any(['a', 'b']), -92, 74, { y: 0.1 });
    put('front-piles', '', -36, 66, { y: 0.1 });
    put('front-depot', '', -44, 96, { y: 0.1 });
    put('front-heaps', '', -82, 104, { y: 0.1 });
    put('port-stuff', any(['crates', 'cable']), -12, 88, { y: 0.1 });
    put('port-stuff', 'nets', 6, 84, { y: 0.1 });
    put('port-stuff', any(['drums', 'cable']), -8, 112, { y: 0.1 });
    put(any(['car-van', 'car-truck']), '', 1, 49, { ry: on ? 0 : Math.PI, y: 0.12 });

    // --- lamps: along the road, and further off among the goods
    for (let k = -18; k > -back; k -= 36) put('port-lamp', 'low', k, 30.4, { y: 0.1 });
    for (let k = 4; k > -back; k -= 44) put('port-lamp', 'high', k, 83, { y: 0.1 });

    // --- a border: the zone's fences from the post out to both sides, the cars' own control on the road, who keeps watch
    if (cross) {
      const x = -POST;
      for (const z of [41, 66, 91, 113]) put('side-fence', 'mesh', x, z, { y: 0.1, ry: Math.PI / 2 });
      for (const z of [-47, -72, -97, -113]) put('side-fence', 'mesh', x, z, { y: 0.1, ry: Math.PI / 2 });
      put('port-control', on ? 'out' : 'in', x, 24.7, { y: 0.1 });
      put('car-suv', '', x + 22, 36, { way: true, y: 0.12, lv: 'white' });
      put('car-van', '', x + 30, 40, { way: true, y: 0.12, lv: 'white' });
      put('car-truck', '', x - 16, 26.4, { way: true, y: 0.12 });
      put('car-truck', '', x - 27, 26.4, { way: true, y: 0.12 });
      // (looked through: lorries in a row and their boxes; not yet: more of them, waiting)
      for (let k = 0; k < 6; k++)
        if (rnd() < 0.8) put('car-truck', '', x + 17 + k * 5, 52, { y: 0.12, ry: Math.PI / 2 });
      put('front-boxes', any(['a', 'b']), x + 28, 78, { y: 0.1 });
      put('port-stuff', 'crates', x + 9, 68, { y: 0.1 });
      for (let k = 0; k < 7; k++)
        if (rnd() < 0.75)
          put(any(['car-truck', 'car-truck', 'car-van']), '', x - 11 - k * 5, 46, { y: 0.12, ry: Math.PI / 2 });
      put('front-piles', '', x - 24, 72, { y: 0.1 });
      put('port-patrol', '', EDGE + 74, 30, { way: true, sea: 0.9 });
    }

    // --- on the water: the landing stage and its boats, the breakwater behind the ship, what is moored in its lee
    put('port-pontoon', '', EDGE + 24, 40, { way: true, sea: 0.25 });
    put('boat-fishing', '', EDGE + 21, 45, { way: true, sea: 1 });
    put('boat-small', 'motor', EDGE + 37, 43, { way: true, sea: 1 });
    put('boat-fishing', '', EDGE + 32, 34.6, { sea: 1 });
    put('boat-small', 'row', EDGE + 43.6, 42.6, { way: true, sea: 1 });
    const n = Math.ceil((SLIP + shipLen() + 60) / 50);
    for (let k = 0; k < n; k++) put('port-mole', '', 25 + k * 50, MOLE, { y: LOW });
    put('port-light', on ? 'green' : 'red', n * 50, MOLE, { y: LOW });
    put('boat-barge', 'tug', 104, MOLE + 9.5, { way: true, sea: 0.8 });
    for (let k = 170; k < n * 50 - 20; k += 45 + rnd() * 50)
      put(any(['boat-fishing', 'boat-small', 'boat-fishing']), any(['sail', 'motor']), k, MOLE + 10 + rnd() * 2, {
        way: rnd() < 0.5,
        sea: 1,
      });
    for (let k = 120; k < n * 50; k += 90 + rnd() * 80) put('boat-small', 'sail', k, -96 - rnd() * 30, { sea: 1.2 });
    put('port-buoy', on ? 'red' : 'green', n * 50 + 40, 30, { sea: 1.5 });
    put('port-buoy', on ? 'green' : 'red', n * 50 + 40, -44, { sea: 1.5 });

    const rows = CITY.bunch(),
      all = [];
    set.forEach((q, i) => {
      const { name, o } = q,
        def = INFRA.DEFS[name],
        lv = Object.keys(def.liveries || {}),
        livery = o.lv || any(lv.length ? lv : ['']);
      Object.assign(q, {
        i, // (by which it bobs)
        def,
        livery: lv.includes(livery) ? livery : lv[0] || '',
        variant: def.variants ? (def.variants.includes(q.variant) ? q.variant : def.variants[0]) : '',
        seed: rnd(),
        ry: (o.way && !on ? Math.PI : 0) + (o.ry || 0),
        // (what does not stand on the road, waiting to go on, is parked: lamps out)
        out: name.startsWith('car-') && (!o.way || !!o.lv),
      });
      if (!bunch.on || ALONE.test(name)) return void all.push([q]);
      const g = rows.put([name, q.variant, q.ry.toFixed(3), q.out].join('|'), q.livery, q, () => ({
        name,
        variant: q.variant,
      }));
      if (g.n === 1) all.push(g);
    });
    p.units = [];
    p.todo = all.map(g => () => {
      const l = Array.isArray(g) ? g : rows.things(g);
      p.units.push(l.length > 1 ? row(p, rows, g, l) : thing(p, l[0]));
    });
  }
  function thing(p, q) {
    const u = INFRA.make(q.name, { variant: q.variant, livery: q.livery, seed: q.seed });
    u.st = q.o.st || {};
    u.set(u.st);
    u.n = 1;
    u.i = q.i;
    u.y = q.o.sea ? WATER.LEVEL : q.o.y || 0;
    u.bob = q.o.sea || 0;
    u.mesh.position.set(q.x, u.y, q.z);
    u.mesh.rotation.y = q.ry;
    if (q.name === 'ferry-slip') u.mesh.userData.kitA.y = 1.35;
    if (q.out) u.mesh.userData.kitA.y = -1;
    p.group.add(u.mesh);
    return u;
  }
  /* the things of a row as one mesh. It is turned as they are, they are only moved in it: an instance's own turn is not
     known to the ribs' shade (js/kit.js `instances`) */
  function row(p, rows, g, l) {
    const { def, ry, out, seed } = l[0],
      mesh = rows.mesh(g, def, seed),
      M = new THREE.Matrix4(),
      v = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    l.forEach((q, k) => {
      v.set(q.x, q.o.y || 0, q.z).applyAxisAngle(up, -ry);
      mesh.setMatrixAt(k, M.makeTranslation(v.x, v.y, v.z));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.frustumCulled = true;
    mesh.rotation.y = ry;
    mesh.userData.kitA.z = def.clean ?? 0;
    if (out) mesh.userData.kitA.y = -1;
    p.group.add(mesh);
    return { name: g.name, variant: g.variant, def, mesh, n: l.length, bob: 0 };
  }
  function leave(p) {
    for (const u of p.units || []) {
      lose(u.mesh);
      if (u.mesh.isInstancedMesh) u.mesh.dispose();
    }
    p.units = p.todo = null;
    if (p.post) BORDER.leave(p.post);
  }
  /* the look taken at the train on a quay: `look` s of it so far; it begins once the train stands there */
  const looking = p => !!p && !!p.post && !p.pass && (p.way === 'on' || p.ashore);
  function check(p, dt, o) {
    const here = o.standing && looking(p),
      all = JOURNEY.checkTime();
    if (here) {
      p.look += dt;
      // (the journey's clock is for the ship)
      if (JOURNEY.st.phase === 'dwell') JOURNEY.st.wait += dt;
    }
    BORDER.update(p.post, dt, { coming: !p.pass, standing: here, go: p.look > all - BORDER.READY });
    if (!here || p.look < all || p.post.lift < 1) return;
    p.pass = true;
    if (p.way === 'on') {
      JOURNEY.st.wait = Math.max(JOURNEY.st.wait, 40);
      LINE.restop(p);
    } else JOURNEY.st.wait = Math.min(JOURNEY.st.wait, 0.5);
  }
  function update(p, dt, o = {}) {
    if (!p.port) return;
    if (p.post) check(p, dt, o);
    const cx = CAM.view.position.x + ORIGIN.x,
      far = Math.abs(cx - p.shore);
    if (far < 1700 && !p.units) buildPort(p);
    else if (far > 2200 && p.units) leave(p);
    if (!p.units) return;
    const own = ship && ship.sea === p.sea ? ship : moored.find(s => s.sea === p.sea),
      here = own && (p.way === 'on' ? own.at === 'a' : own.at === 'b' || (own.at === 'sea' && own.open > 0));
    for (let k = 0; k < 2 && p.todo.length; k++) {
      p.todo.shift()();
      SKY.fresh();
    }
    p.units.forEach(u => {
      if (u.name === 'ferry-slip') u.tick(dt, { t: T, open: here ? own.open : 0 });
      else if (u.name === 'port-crane') u.tick(dt, { ...u.st, t: T });
      else if (u.bob) {
        u.mesh.position.y = u.y + u.bob * 0.09 * Math.sin(T * 0.9 + u.i * 1.7);
        u.mesh.rotation.x = u.bob * 0.018 * Math.sin(T * 0.7 + u.i * 2.3);
      }
    });
  }

  /* ---------- the ship ---------- */
  function build(sea, at) {
    const n = decks(),
      group = new THREE.Group(),
      lv = Object.keys(INFRA.DEFS['ferry-deck'].liveries),
      s = JOURNEY.route ? JOURNEY.route.from * 7 + JOURNEY.route.to : 0,
      livery = lv[s % lv.length],
      units = [];
    // (the bridge stands near the bow: where it is in the frame)
    const row = [['ferry-end', 'stern']];
    for (let i = 0; i < n - 2; i++) row.push(['ferry-deck', i % 3 === 1 ? 'open' : 'house']);
    row.push(['ferry-bridge', ''], ['ferry-deck', 'house'], ['ferry-deck', 'open'], ['ferry-end', 'bow']);
    let x = 0;
    for (const [name, variant] of row) {
      const u = INFRA.make(name, { variant, livery, seed: ((units.length * 37) % 89) / 89 });
      u.mesh.position.x = x + u.len / 2;
      // (her lamps light her deck by night, as a post's do)
      u.mesh.userData.kitA.y = 1.35;
      x += u.len;
      SKY.moving(u.mesh);
      group.add(u.mesh);
      units.push(u);
    }
    scene.add(group);
    /* at: a (at the slip it leaves from), sea, b (at the other one); on: the train is aboard */
    return { sea, at, on: false, n, len: x, x: 0, v: 0, open: at === 'a' ? 1 : 0, group, units };
  }
  function sink(s) {
    for (const u of s.units) lose(u.mesh);
    scene.remove(s.group);
  }
  function scrap() {
    if (ship) sink(ship);
    ship = null;
  }
  /* the train is on it: it goes where the ship goes */
  const aboard = () => !!ship && ship.on;
  /* dt seconds of it → how far the train is carried (m), or null: it is not aboard */
  function ride(dt) {
    if (!aboard()) return null;
    const sx = LINE.stopX(),
      left = ship.at === 'a' || sx == null ? Infinity : Math.max(0, sx - TRAIN.st.x),
      { land, ferry } = JOURNEY.KMH;
    // (tied up: at the slip, or till the ramps are up)
    let w = Math.min((TRAIN.VMAX * ferry) / land, (ferry * CFG.timeScale) / 3.6);
    if (ship.at === 'a' && (JOURNEY.st.phase !== 'run' || ship.open > 0.01)) w = 0;
    else ship.at = 'sea';
    if (left < Infinity) w = left < 0.05 ? 0 : Math.min(w, Math.sqrt(2 * HALT * 0.8 * left) + 0.12);
    ship.v = left < 0.05 ? 0 : ship.v < w ? Math.min(w, ship.v + GO * dt) : Math.max(w, ship.v - HALT * dt);
    return Math.min(ship.v * dt, left);
  }
  /* a group whose place in the scene is x, y, z (standing upright) as the ship's motion has it */
  const R = new THREE.Matrix4(),
    _e = new THREE.Euler(),
    _v = new THREE.Vector3();
  const sway = { y: 0, rx: 0, rz: 0, px: 0 };
  function tilt(g, x, y, z) {
    _e.set(sway.rx, 0, sway.rz);
    R.makeRotationFromEuler(_e);
    _v.set(x - sway.px, y, z).applyMatrix4(R);
    g.position.set(_v.x + sway.px, _v.y + sway.y, _v.z);
    g.rotation.copy(_e);
  }
  function sail(dt, cx) {
    const js = JOURNEY.st,
      stands = LINE.standing();
    for (const s of [...moored])
      if (cx > s.x + s.len + 1000) (sink(s), moored.splice(moored.indexOf(s), 1));
      else {
        s.group.position.set(s.x - ORIGIN.x, 0, 0);
        for (const u of s.units) u.tick(dt, { open: s.open, t: T });
      }
    if (!ship || (ship.at === 'b' && !ship.on)) {
      const L = list.find(L => L.a && L.a.port && L.of === JOURNEY.route && js.km < L.sea.km0 + 1e-6),
        near = !!L && Math.abs(L.x0 + SLIP - cx) < 1700;
      if (near) {
        // (the train may be rolling off the last one still)
        if (ship) {
          ship.group.rotation.set(0, 0, 0);
          moored.push(Object.assign(ship, { v: 0, open: 1 }));
        }
        ship = build(L.sea, 'a');
      } else if (!ship) return;
    }
    // (the train is another, and longer or shorter: so is the ship)
    if (ship.n !== decks()) {
      const old = ship;
      scrap();
      ship = Object.assign(build(old.sea, old.at), { on: old.on, v: old.v, open: old.open });
    }
    const L = list.find(L => L.sea === ship.sea);
    if (!L) return scrap();
    if (ship.at === 'a' && stands && JOURNEY.port && JOURNEY.port.sea === ship.sea && !looking(L.a)) ship.on = true;
    if (ship.at === 'sea' && js.phase === 'run' && js.km > ship.sea.km1 - 1e-6)
      Object.assign(ship, { at: 'b', on: false });
    // (looked at on the quay: it rolls ashore to the post while the journey stands)
    if (ship.at === 'sea' && js.phase === 'dwell' && stands && ship.open >= 1 && L.b && L.b.post && !L.b.ashore) {
      Object.assign(ship, { at: 'b', on: false });
      L.b.ashore = true;
      LINE.restop(L.b);
    }
    const on = ship.on;
    if (on) ship.x = TRAIN.st.x - berth();
    else ship.x = ship.at === 'a' ? L.x0 + SLIP : L.x1 - SLIP - ship.len;
    if (ship.at === 'b' && cx > ship.x + ship.len + 1000) return scrap();
    // the ramps
    const down =
      ship.at === 'a' ? !(on && (js.phase === 'run' || js.wait < CAST)) : ship.at === 'b' || (ship.v === 0 && stands);
    ship.open = clamp(ship.open + (down ? dt : -dt) / RAMP, 0, 1);
    // the swell: none at the slip, more in a wind
    const to = ship.at === 'sea' ? smoothstep(1.5, 6, ship.v) * (0.55 + 0.4 * WEATHER.cur.wind) : 0;
    swell += clamp(to - swell, -dt / 7, dt / 12);
    sway.y = swell * (0.2 * Math.sin(T * 0.62) + 0.09 * Math.sin(T * 0.97 + 1));
    sway.rx = swell * (0.0052 * Math.sin(T * 0.47 + 0.6) + 0.0022 * Math.sin(T * 0.81));
    sway.rz = swell * 0.0012 * Math.sin(T * 0.38 + 2);
    sway.px = ship.x + ship.len / 2 - ORIGIN.x;
    tilt(ship.group, ship.x - ORIGIN.x, 0, 0);
    if (on) TRAIN.carried(tilt);
    for (const u of ship.units) u.tick(dt, { open: ship.open, t: T });
    wake.visible = ship.v > 0.3;
    if (wake.visible) {
      wake.position.x = ship.x + ship.len - ORIGIN.x;
      U.len.value = ship.len;
      U.way.value = smoothstep(0.3, 8, ship.v);
    }
  }
  /* the foam along its sides, the waves from its bow, the wake behind it */
  function foam() {
    const {
      uniform,
      float,
      positionLocal,
      positionWorld,
      vec2,
      abs,
      exp,
      max,
      smoothstep: ss,
      mx_noise_float,
    } = THREE.TSL;
    U = { len: uniform(300), way: uniform(0) };
    const g = new THREE.PlaneGeometry(1300, 260, 1, 1);
    g.rotateX(-Math.PI / 2);
    g.translate(-640, 0, 0);
    const u = positionLocal.x.negate(), // m from the bow aft
      z = abs(positionLocal.z),
      t = KIT.U.time,
      hull = ss(-1, 26, u).mul(8),
      side = z.sub(hull),
      aft = u.sub(U.len),
      begun = ss(4, 14, u),
      by = exp(max(side, 0).mul(-0.75))
        .mul(exp(u.mul(-0.02)).mul(0.6).add(0.6))
        .mul(ss(6, -4, aft)),
      arm = exp(
        abs(z.sub(u.mul(0.27).add(3)))
          .div(u.mul(0.022).add(1.1))
          .pow(2)
          .negate()
      )
        .mul(exp(u.mul(-0.009)))
        .mul(1.1),
      trail = ss(-6, 10, aft)
        .mul(ss(aft.mul(0.03).add(10), aft.mul(0.02).add(4), z))
        .mul(exp(max(aft, 0).mul(-0.005)))
        .mul(0.8),
      much = max(max(by, arm), trail).mul(begun).mul(U.way),
      p = positionWorld.xz,
      grain = mx_noise_float(vec2(p.x.mul(0.33), p.y.mul(0.75).add(t.mul(0.25))))
        .mul(0.6)
        .add(mx_noise_float(vec2(p.x.mul(1.1).add(9), p.y.mul(1.9).sub(t.mul(0.4)))).mul(0.4))
        .mul(0.5)
        .add(0.5);
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    mat.colorNode = WATER.U.light.mul(0.95);
    mat.opacityNode = ss(float(0.92).sub(much.mul(0.75)), float(1.2).sub(much.mul(0.75)), grain.add(much.mul(0.2)))
      .mul(ss(0, 0.12, much))
      .mul(0.9);
    wake = new THREE.Mesh(g, mat);
    wake.position.y = WATER.LEVEL + 0.12;
    wake.frustumCulled = false;
    wake.visible = false;
    wake.renderOrder = 6;
    scene.add(wake);
  }

  /* how fast the train may run here (m/s): on to the ship, and off it */
  function limit(brake) {
    let v = Infinity;
    const nose = TRAIN.st.x;
    for (const L of list) {
      if (L.kind !== 'ferry') continue;
      if (L.a && nose < L.x0 + SLIP + shipLen() && nose > L.x0 - 3000)
        v = Math.min(v, Math.sqrt(SLOW * SLOW + 2 * brake * Math.max(0, L.x0 - 20 - nose)));
      if (L.b && nose > L.x1 - SLIP - shipLen() && nose - long() < L.x1 + 20) v = Math.min(v, SLOW);
    }
    return v;
  }
  /* the light of her lamps on what stands on her, by night, at world x (as GAUGE.lit); a tunnel's */
  const lamps = (ship, x) =>
      1.4 * smoothstep(ship.x + 4, ship.x + 24, x) * (1 - smoothstep(ship.x + ship.len - 24, ship.x + ship.len - 4, x)),
    lit = x => (ship ? moored.reduce((a, s) => Math.max(a, lamps(s, x)), lamps(ship, x)) : TUBE.lit(x));
  /* is the train at it, or on it: the camera shows the ship */
  const shown = () => (!!ship && shows(ship)) || moored.some(shows);
  function shows(ship) {
    const x = TRAIN.st.x,
      // (a border's zone reaches further back)
      far = ship.sea.cross ? POST + 60 : 0;
    return (
      ship.on ||
      (ship.at === 'a'
        ? x > ship.x - SLIP - 160 - (far && 90)
        : ship.at === 'b' && x < ship.x + ship.len + SLIP + 40 + far)
    );
  }
  /* is it at a port whose guards have still to look at it */
  function checking() {
    const ev = JOURNEY.port,
      L = ev && of(ev);
    return !!L && looking(ev.way === 'on' ? L.a : L.b);
  }
  /* what the train is doing there, in words, or '' */
  function text() {
    const js = JOURNEY.st,
      ev = JOURNEY.port,
      s = JOURNEY.route && js.phase === 'run' ? WORLD.seaAt(JOURNEY.route, js.km) : null;
    // (the train is behind the journey now and then: as it is seen)
    const t = TUBE.text();
    if (t) return t;
    if (s && s.kind === 'tunnel') return '';
    if (checking()) {
      const name = c => WORLD.countries[c].name;
      return `Border control: ${name(ev.sea.cross.from)} → ${name(ev.sea.cross.to)}`;
    }
    if (ev)
      return ev.way === 'on'
        ? 'Boarding the ferry'
        : aboard() && !LINE.standing()
          ? 'Coming into harbour'
          : 'Leaving the ferry';
    return !s
      ? ''
      : {
          ferry: 'At sea, aboard the ferry',
          bridge: 'On the bridge over the sea',
          tunnel: 'In the tunnel under the sea',
        }[s.kind];
  }

  /* ---------- the step ---------- */
  function step(dt) {
    const cam = CAM.view,
      cx = cam.position.x + ORIGIN.x,
      side = Math.max(330, cam.position.z * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * 1.3 + 150);
    for (const L of [...list]) {
      // (another trip before its far shore was laid)
      if (L.x1 === Infinity && L.of !== JOURNEY.route) {
        Object.assign(L, { x1: Math.round((cx + 9000) / 100) * 100, d1: 9000 });
        relay(L.x1);
      }
      if (cx > L.x1 + 9000) {
        shut(L);
        continue;
      }
      if (L.kind === 'bridge') bridge(L, cx, side);
      if (L.kind === 'tunnel') TUBE.lay(L, cx, side);
    }
    TUBE.step(list.find(L => L.kind === 'tunnel' && cx < L.x1 + 600) || null, cx, side);
    sail(dt, cx);
  }
  function shut(L) {
    if (L.kind === 'tunnel') TUBE.shut(L);
    for (const u of L.spans.values()) ((u.mesh.visible = false), pool[u.variant].push(u));
    for (const u of L.ends) if (u) lose(u.mesh);
    list.splice(list.indexOf(L), 1);
  }
  /* another trip begins at x0 (js/line.js): the seas laid beyond it are not on its way — land again */
  function turned(r, x0) {
    for (const L of [...list]) {
      if (L.of === r || L.x0 < x0) continue;
      shut(L);
      if (ship && ship.sea === L.sea) scrap();
      relay(L.x0);
    }
  }
  function reset() {
    for (const L of [...list]) shut(L);
    scrap();
    for (const s of moored) sink(s);
    moored.length = 0;
    swell = 0;
    if (wake) wake.visible = false;
    find();
  }
  function init(sc) {
    scene = sc;
    foam();
    TUBE.init(sc);
    find();
  }
  return {
    list,
    init,
    step,
    reset,
    turned,
    moored,
    cut,
    sea,
    over,
    within,
    ferry,
    pending,
    ride,
    limit,
    lit,
    aboard,
    shown,
    checking,
    text,
    decks,
    shipLen,
    berth,
    /* the bridges' units: js/wires.js finds room for its masts between them */
    spans: () => list.flatMap(L => (L.kind === 'tunnel' ? [] : [...L.spans.values()])),
    get ship() {
      return ship;
    },
    get sway() {
      return sway;
    },
    // (a place's interface)
    idOf,
    halfOf,
    noseAt,
    snap,
    draft,
    prepare,
    claim,
    leave,
    bunch,
    update,
    zoneOf,
  };
})();
