'use strict';
/* The showroom (models.html): the models on the wallpaper's own track, under its sky and lights, built by the same
   code. Not part of the wallpaper: only looked at (and driven by the tests and the review sheets).

   ?m=    what stands on the track, coupled in a row: names separated by commas, each `name[:cargo][@livery][~]`
          (`:*` every cargo of it, `~` turned end for end), or `all` (default), or `theme:soviet`, or `none`
   ?i=    infrastructure laid out along the line: `name[:variant][@livery][~]` (`:*` every variant, `~` turned
          round), `all`, or `group:catenary` (track | catenary | signal | lineside | crossing | bridge | tunnel | ferry | station |
          yard | depot | freight | border | town);
          ?aspect=clear|caution|stop|double  ?open=1 (points thrown, a crossing open to the road)
          Bridges and tunnels join end to end; with a bridge the land gives way to a valley ?depth= m deep (the
          deepest shown is drawn for, if not given; ?floor=grass: a dry one), embankments up to the abutments.
          A ferry's units join too: the sea under them, the land's track cut from the slip on (the scene is moved
          so that a segment of it ends there). ?gap= m between things that do not join (3). ?city=<style>:<size> the town round a station (js/city.js; ?s=a,b the stretch shown, ?cseed=). ?walk=1 sets the animals walking. ?season=summer|autumn|winter|spring: a town's trees. ?stop= the buffer stop set where a track ends (frame / prism / post / mound / striped; else a mound ends a yard's track, a frame any other). ?mx= m the train's row
          is moved along the line by. `.name` lays a thing over the one before it (people on a platform:
          `i=station-wide:russian,.station-people:russian`); ?crowd=0…1 how many of them, ?canopy=0 no roof over
          the island platform. ?work= where a loading cycle is (its fraction; not given: it runs), ?lift=0…1 the
          jacks of the gauge-change shed, ?turn= rad the turntable.
   ?view= fit | cruise | high | close | side | front | top   (or ?az= ?el= ?d= ?look=x,y,z)
   ?hour= the sun's hour (12);  ?doors=1  ?panto=0  ?load=0.5  ?kmh=60  ?livery=N (each vehicle's N-th livery)
   Drag turns the view, the wheel zooms, the buttons do the rest. */
let renderer,
  scene,
  T = 0,
  ready = false,
  shadersReady = false;

const SHOW = (() => {
  const DEG = Math.PI / 180,
    num = (k, d) => (URLQ.has(k) ? +URLQ.get(k) : d);
  const VIEWS = {
    // az (0: from ahead, 90: from the camera's side of the line), el, distance, the height looked at
    cruise: [90, 4.0, 132, 10.5],
    high: [90, 34, 230, 4],
    close: [58, 11, 46, 2.4],
    side: [90, 3, 40, 2.6],
    front: [14, 8, 34, 2.6],
    top: [90, 62, 60, 2],
  };
  const st = {
    v: num('kmh', 0) / 3.6,
    doors: num('doors', 0),
    pantograph: num('panto', 1),
    load: num('load', 1),
    night: 0,
  };
  const S = {
    cam: null,
    row: null,
    spec: URLQ.get('m') || (URLQ.has('i') ? 'none' : 'all'),
    ispec: URLQ.get('i') || '',
    things: [],
    aspect: URLQ.get('aspect') || 'stop',
    open: num('open', 0),
    span: 0,
    depth: num('depth', 0),
    gap: num('gap', 3),
    stop: URLQ.get('stop') || '',
    city: URLQ.get('city') || '',
    town: null,
    pond: null,
    walk: num('walk', 0),
    crowd: num('crowd', 1),
    canopy: num('canopy', 1),
    work: num('work', -1),
    lift: num('lift', 0),
    pit: null,
    livery: num('livery', 0),
    hour: num('hour', 12),
    az: 90,
    el: 5,
    d: 80,
    look: [0, 3, 0],
    st,
    VIEWS,
  };
  let pipe, pass;
  const target = new THREE.Vector3();

  /* the row asked for → STOCK.consist's list */
  function parse(spec) {
    const out = [];
    let names = spec.split(',').filter(Boolean);
    if (spec === 'all') names = STOCK.names().filter(n => !STOCK.DEFS[n].part);
    else if (spec.startsWith('theme:'))
      names = STOCK.names().filter(n => STOCK.DEFS[n].theme === spec.slice(6) && !STOCK.DEFS[n].part);
    for (let n of names) {
      const flip = n.endsWith('~');
      if (flip) n = n.slice(0, -1);
      const [a, livery] = n.split('@'),
        [name, cargo] = a.split(':'),
        d = STOCK.DEFS[name];
      if (!d) continue;
      const keys = Object.keys(d.liveries),
        lv = livery || keys[S.livery % keys.length];
      if (cargo === '*') for (const c of d.cargo || ['']) out.push({ name, cargo: c, livery: lv, flip });
      else out.push({ name, cargo, livery: lv, flip });
    }
    return out;
  }
  function build() {
    if (S.row) {
      scene.remove(S.row.group);
      S.row.dispose();
    }
    S.row = STOCK.consist(parse(S.spec), { seed: 1 });
    S.row.group.position.set(S.row.length / 2 + num('mx', 0), LAND.RAIL_Y, LAND.TRACKS.ours);
    scene.add(S.row.group);
    things();
    city();
    info();
  }
  /* ?city=<style>:<size> — the town round a station as js/city.js lays it, its station's middle at x = 0;
     ?s=a,b the stretch of it shown, metres along the line from the station (−300,300), ?cseed= its seed */
  function city() {
    if (S.town) {
      scene.remove(S.town.group);
      for (const m of S.town.meshes) forget(m);
      S.town.dispose();
      S.town = null;
    }
    // (?season=winter, or ?snow=0…1: snow on whatever looks up)
    KIT.U.snow.value = URLQ.get('season') === 'winter' ? 1 : num('snow', 0);
    if (!S.city) return;
    const [style, size] = S.city.split(':'),
      [a, b] = (URLQ.get('s') || '-300,300').split(',').map(Number);
    S.town = CITY.make(
      {
        style: STYLE[style] ? style : STYLES[0],
        size: size || 'town',
        seed: num('cseed', 1),
        season: URLQ.get('season') || 'summer',
      },
      Math.floor(a / CITY.SEG),
      Math.ceil(b / CITY.SEG) - 1
    );
    // (the showroom's land rolls: a level plain in its place, as stage 4 will level the land under a town)
    const K = KIT.open(3),
      X = Math.max(Math.abs(a), Math.abs(b)) + 600;
    K.ink(0x76923f);
    for (const [z0, z1] of [
      [-1400, -5.2],
      [5.2, 400],
    ])
      K.quadO([-X, -0.02, z0], [X, -0.02, z0], [X, -0.02, z1], [-X, -0.02, z1], [0, 1, 0]);
    const plain = KIT.mesh(KIT.close(), {}, 0);
    plain.castShadow = false;
    plain.userData.kitA.z = 1;
    plain.userData.own = true;
    S.town.group.add(plain);
    S.town.meshes.push(plain);
    scene.add(S.town.group);
    for (const s of LAND.slots)
      if (s.poles) {
        s.poles.visible = false;
        for (const t of s.trees) t.visible = false;
        if (s.band.key === 'near') s.ground.visible = false;
      }
  }
  /* the infrastructure asked for, one thing after another along the line: what is of the line stands on its middle,
     track pieces on a siding beyond the far track, the rest on the far side at its own distance */
  function things() {
    for (const t of S.things) {
      scene.remove(t.mesh);
      forget(t.mesh);
      if (t.flags) BORDER.strike(t.flags);
    }
    S.things = [];
    const list = [];
    let names = S.ispec.split(',').filter(Boolean);
    if (S.ispec === 'all') names = INFRA.names();
    else if (S.ispec.startsWith('group:')) names = INFRA.names().filter(n => INFRA.DEFS[n].group === S.ispec.slice(6));
    for (let n of names) {
      const flip = n.endsWith('~'),
        over = n.startsWith('.');
      if (flip) n = n.slice(0, -1);
      if (over) n = n.slice(1);
      const [a, livery] = n.split('@'),
        [name, variant] = a.split(':'),
        d = INFRA.DEFS[name];
      if (!d) continue;
      const lvs = Object.keys(d.liveries || {});
      for (const v of variant === '*' ? d.variants || [''] : [variant]) {
        // (`@DE-FR.south-ochre`: whose border it is, how it is painted — or the first of its family's paints)
        const [pair, paint] = (d.group === 'border' && livery ? livery : '').split('.'),
          own = d.group === 'border' && lvs.filter(k => (v || '').split('-')[1] === k.split('-')[0]);
        const t = INFRA.make(name, {
          variant: v,
          livery: paint || (own && own[0]) || livery || lvs[S.livery % (lvs.length || 1)],
          seed: list.length * 0.37,
        });
        if (t.dress) {
          const names = new Intl.DisplayNames(['en'], { type: 'region' });
          t.flags = BORDER.hoist(t.dress, ...(pair || 'DE-FR').split('-').map(iso => ({ iso, name: names.of(iso) })));
        }
        t.flip = flip;
        t.st = {};
        t.overs = [];
        // (`.name`: laid over the thing before it, not after — people on a platform)
        if (over && list.length) list[list.length - 1].overs.push(t);
        else list.push(t);
      }
    }
    // what joins end to end (a bridge's spans and abutments, a tunnel's portal and lining) stands without a gap
    const joins = (a, b) =>
        (a.def.join &&
          a.def.join === b.def.join &&
          (a.def.group !== 'station' || b.def.group !== 'station' || a.variant === b.variant)) ||
        (a.def.group === b.def.group &&
          (a.def.group === 'bridge' ||
            a.def.group === 'ferry' ||
            (a.def.group === 'station' && a.variant === b.variant) ||
            (a.def.group === 'tunnel' && (a.name === 'tunnel-lining' || b.name === 'tunnel-lining')))),
      gap = (a, b) => (a && b ? (joins(a, b) ? 0 : S.gap) : 0),
      isSpan = t => t && t.def.group === 'bridge' && t.name !== 'bridge-abutment';
    S.span = list.reduce((a, t, i) => a + t.len + gap(t, list[i + 1]), 0);
    const FAR = 4000;
    let x = -S.span / 2,
      xa = Infinity,
      xb = -Infinity,
      sea = false,
      fa = -FAR,
      fb = FAR;
    list.forEach((t, i) => {
      const d = t.def,
        z = d.place === 'line' ? 0 : d.place === 'track' ? -(LAND.TRACKS.ours + 4.1) : -(d.z ?? LAND.TRACKS.ours + 3.6);
      t.mesh.position.set(x + t.len / 2, 0, z);
      t.mesh.rotation.y = t.flip ? Math.PI : 0;
      if (d.group === 'bridge') {
        // an abutment takes the place of the first span's pier, and its seat is as low as its neighbour's
        const prev = list[i - 1],
          next = list[i + 1];
        if (t.name === 'bridge-abutment')
          t.st.seat = isSpan(t.flip ? prev : next) ? (t.flip ? prev : next).seat : undefined;
        else if (prev && prev.name === 'bridge-abutment' && !prev.flip) t.st.pier = 0;
        xa = Math.min(xa, x + (t.name === 'bridge-abutment' && !t.flip ? t.len - 1.2 : 0));
        xb = Math.max(xb, x + (t.name === 'bridge-abutment' && t.flip ? 1.2 : t.len));
      }
      if (d.group === 'ferry') {
        // a ship: the sea from the slip on this shore to the slip on the other, or as far as one can see
        sea = true;
        if (t.name === 'ferry-slip') {
          if (t.flip) fb = x + t.len;
          else fa = x;
        }
      }
      x += t.len + gap(t, list[i + 1]);
      scene.add(t.mesh);
      S.things.push(t);
    });
    for (const t of list) if (t.flags) t.flags.mesh.position.copy(t.mesh.position);
    S.cut = null;
    if (sea) {
      // the land's track ends at the slip: the whole scene is moved so that this is where a segment of it ends
      const dx = fa > -FAR ? Math.round(fa / 100) * 100 - fa : 0;
      for (const t of list) t.mesh.position.x += dx;
      [xa, xb] = [fa + (fa > -FAR ? dx : 0), fb + (fb < FAR ? dx : 0)];
      S.cut = [xa, xb];
    }
    // a great station's roof is closed with a screen at the ends of its row of units
    list.forEach((t, i) => {
      if (!t.def.ends) return;
      const joined = o => !!o && o.def.ends && joins(t, o);
      t.st.end = (joined(list[i - 1]) ? '' : 'w') + (joined(list[i + 1]) ? '' : 'e');
    });
    // a track that has nothing to run on into ends in a buffer stop (?stop= which; else as INFRA.stopKind says)
    INFRA.deadEnds(
      list.map((t, i) => ({
        def: t.def,
        variant: t.variant,
        x0: t.mesh.position.x - t.len / 2,
        x1: t.mesh.position.x + t.len / 2,
        joinPrev: i > 0 && joins(list[i - 1], t),
        joinNext: i < list.length - 1 && joins(t, list[i + 1]),
      }))
    ).forEach(e => {
      const kind = S.stop || INFRA.stopKind(e),
        b = INFRA.make('track-buffer', { variant: kind });
      Object.assign(b, { st: {}, overs: [], auto: true });
      b.mesh.position.set(INFRA.stopAt(e, kind), 0, e.z);
      b.mesh.rotation.y = e.d > 0 ? 0 : Math.PI;
      scene.add(b.mesh);
      S.things.push(b);
    });
    for (const t of list)
      for (const o of t.overs) {
        o.mesh.position.copy(t.mesh.position);
        scene.add(o.mesh);
        S.things.push(o);
      }
    for (const s of LAND.slots) if (s.track) s.track.visible = true;
    valley(xa, xb, list);
    // (the land's telegraph poles and trees would stand in a station's platforms and tracks)
    // what floats is shown on water: the far side of the line a sheet of it, a strip of bank along the formation
    if (S.pond) {
      scene.remove(S.pond);
      forget(S.pond);
      S.pond.geometry.dispose();
      S.pond = null;
    }
    if (list.some(t => t.def.group === 'water')) {
      const K = KIT.open(5),
        X = S.span / 2 + 500;
      K.glass(GLASS.dark, 0, 0x2a4a58).quadO(
        [-X, 0.01, -900],
        [X, 0.01, -900],
        [X, 0.01, -14],
        [-X, 0.01, -14],
        [0, 1, 0]
      );
      K.ink(0x76923f);
      K.quadO([-X, -0.02, -14], [X, -0.02, -14], [X, -0.02, -5.2], [-X, -0.02, -5.2], [0, 1, 0]);
      K.quadO([-X, -0.02, 5.2], [X, -0.02, 5.2], [X, -0.02, 400], [-X, -0.02, 400], [0, 1, 0]);
      S.pond = KIT.mesh(KIT.close(), {}, 0);
      S.pond.castShadow = false;
      S.pond.userData.kitA.z = 1;
      scene.add(S.pond);
      for (const s of LAND.slots) if (s.band.key === 'near') s.ground.visible = false;
    }
    if (
      list.some(t =>
        [
          'station',
          'yard',
          'depot',
          'freight',
          'border',
          'town',
          'works',
          'front',
          'water',
          'road',
          'flora',
          'fauna',
          'field',
          'sky',
        ].includes(t.def.group)
      )
    )
      for (const s of LAND.slots)
        if (s.poles) {
          s.poles.visible = false;
          for (const t of s.trees) t.visible = false;
        }
  }
  /* with a bridge or a ship the near land gives way: water (or a dry floor) `depth` under the formation, an
     embankment up to each end of the bridge — or to the slip. The same kit and material: nothing compiles. */
  function valley(xa, xb, list) {
    if (S.pit) {
      scene.remove(S.pit);
      forget(S.pit);
      S.pit.geometry.dispose();
      S.pit = null;
    }
    const on = xa < xb;
    for (const s of LAND.slots)
      if (s.band.key === 'near') {
        s.ground.visible = !on;
        for (const t of s.trees) t.visible = !on;
        s.poles.visible = !on;
      }
    if (!on) return;
    const d = (S.depthNow = S.depth || Math.max(...list.map(t => t.depth || 0))),
      K = KIT.open(7),
      FAR = 4000;
    if (URLQ.get('floor') === 'grass') K.ink(0x6f8c3e);
    else K.glass(GLASS.dark, 0, 0x24404c);
    K.quad([-FAR, -d, -400], [-FAR, -d, FAR], [FAR, -d, FAR], [FAR, -d, -400]);
    K.ink(0x66803c);
    for (const [x0, x1] of [
      [-FAR, xa],
      [xb, FAR],
    ])
      if (x1 - x0 > 1)
        K.prism(
          [
            [-d - 1, -7 - 1.5 * (d + 1)],
            [0, -7],
            [0, 7],
            [-d - 1, 7 + 1.5 * (d + 1)],
          ],
          x0,
          x1
        );
    S.pit = KIT.mesh(KIT.close(), {}, 0);
    S.pit.castShadow = false;
    scene.add(S.pit);
  }
  function view(name) {
    if (name === 'fit') {
      const tanH = Math.tan(11 * DEG) * (S.cam.aspect || 1.78);
      [S.az, S.el, S.d, S.look[1]] = [90, 5, Math.max(34, (Math.max(S.row.length, S.span) / 2 + 2.5) / tanH), 3];
    } else [S.az, S.el, S.d, S.look[1]] = VIEWS[name];
    S.look[0] = 0;
    S.look[2] = LAND.TRACKS.ours;
  }
  function place() {
    const a = S.az * DEG,
      e = S.el * DEG,
      c = Math.cos(e) * S.d;
    target.set(S.look[0], S.look[1], S.look[2]);
    S.cam.position.set(target.x + Math.cos(a) * c, target.y + Math.sin(e) * S.d, target.z + Math.sin(a) * c);
    S.cam.lookAt(target);
    S.cam.updateMatrixWorld();
  }
  /* the hour: the sun over a line that runs east at 52° north in June, the lamps and windows by it */
  function light() {
    const lon = 40,
      ms = Date.UTC(2026, 5, 21) + (S.hour - lon / 15) * 3600e3;
    SKY.update(ms, 52, lon, 90);
    st.night = 1 - smoothstep(-5, 3, SKY.state.el);
    KIT.light(st.night, SKY.P.zen, SKY.P.hor, SKY.sun);
  }
  function info() {
    const el = document.getElementById('info');
    if (!el || !S.row) return;
    const rows = S.row.vehicles.map(
      v =>
        `${v.def.title.padEnd(28)} ${v.name}${v.cargo ? ':' + v.cargo : ''}@${v.livery}  ${v.length.toFixed(2)} m  ${v.tris} tris`
    );
    for (const t of S.things.filter(t => !t.auto))
      rows.push(
        `${t.def.title.padEnd(28).slice(0, 44)} ${t.name}${t.variant ? ':' + t.variant : ''}${t.livery ? '@' + t.livery : ''}  ${t.len} m  ${t.tris} tris`
      );
    if (S.town) {
      const st = S.town.stats;
      rows.push(
        `${S.city}  ${st.segments * CITY.SEG} m  ${st.buildings} buildings  ${st.decor} trees and fences  ${st.cars} cars (${st.moving} moving)  ${st.draws} draw calls  ${st.tris} tris`
      );
    }
    rows.push(
      `${S.row.vehicles.length} vehicles · ${S.row.length.toFixed(1)} m · ${S.row.vehicles.reduce((a, v) => a + v.tris, 0)} triangles`
    );
    el.textContent = rows.slice(-12).join('\n');
  }
  function buttons() {
    const bar = document.getElementById('bar'),
      label = t => (bar.appendChild(document.createElement('span')).textContent = t),
      btn = (t, fn, on) => {
        const b = document.createElement('button');
        b.textContent = t;
        b.onclick = () => {
          fn();
          for (const x of bar.querySelectorAll('button')) x.classList.toggle('on', !!(x._on && x._on()));
        };
        b._on = on;
        bar.appendChild(b);
      };
    label('view');
    for (const k of ['fit', ...Object.keys(VIEWS)]) btn(k, () => view(k));
    label('hour');
    for (const h of [12, 17, 21.2, 23])
      btn(
        String(h),
        () => {
          S.hour = h;
          light();
        },
        () => S.hour === h
      );
    label('');
    btn(
      'doors',
      () => (S.doorsTo = S.doorsTo ? 0 : 1),
      () => !!S.doorsTo
    );
    btn(
      'pantograph',
      () => (S.pantoTo = S.pantoTo === 0 ? 1 : 0),
      () => S.pantoTo !== 0
    );
    btn('load', () => (S.loadTo = S.loadTo === 0 ? 1 : S.loadTo === 1 ? 0.5 : 0));
    btn(
      'run',
      () => (st.v = st.v ? 0 : 60 / 3.6),
      () => st.v > 0
    );
    btn('livery', () => {
      S.livery++;
      build();
    });
    btn(
      'signal',
      () => (S.aspect = { stop: 'caution', caution: 'clear', clear: 'double', double: 'stop' }[S.aspect] || 'stop')
    );
    btn(
      'points',
      () => (S.open = S.open ? 0 : 1),
      () => !!S.open
    );
    for (const x of bar.querySelectorAll('button')) x.classList.toggle('on', !!(x._on && x._on()));
  }
  function init() {
    const canvas = document.getElementById('c');
    renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: URLQ.get('gl') === 'webgl2' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene();
    S.cam = new THREE.PerspectiveCamera(22, 1, 2, 90000);
    SKY.init(scene);
    LAMPS.init(scene);
    LAND.init(scene);
    BORDER.init(scene);
    S.doorsTo = st.doors;
    S.pantoTo = st.pantograph;
    S.loadTo = st.load;
    build();
    light();
    resize();
    view(URLQ.get('view') || 'fit');
    if (URLQ.has('az')) S.az = num('az');
    if (URLQ.has('el')) S.el = num('el');
    if (URLQ.has('d')) S.d = num('d');
    if (URLQ.has('look')) S.look = URLQ.get('look').split(',').map(Number);
    place();
    LAND.update(S.cam, Infinity);
    pass = THREE.TSL.pass(scene, S.cam, { samples: 4 });
    pipe = new THREE.RenderPipeline(renderer);
    pipe.outputNode = pass;
    buttons();
    let drag = null;
    canvas.addEventListener('pointerdown', e => {
      drag = [e.clientX, e.clientY, S.az, S.el];
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      S.az = drag[2] + (e.clientX - drag[0]) * 0.3;
      S.el = clamp(drag[3] + (e.clientY - drag[1]) * 0.25, 0.5, 89);
    });
    canvas.addEventListener('pointerup', () => (drag = null));
    canvas.addEventListener('wheel', e => (S.d = clamp(S.d * (e.deltaY > 0 ? 1.1 : 0.9), 8, 600)));
    addEventListener('resize', resize);
    ready = true;
    renderer.init().then(async () => {
      try {
        await pass.compileAsync(renderer);
      } catch (e) {
        console.warn('shader warm-up failed', e);
      }
      renderFrame();
      shadersReady = true;
      let last = 0;
      if (!URLQ.has('noloop'))
        renderer.setAnimationLoop(ms => {
          step(Math.min(0.1, (ms - last) / 1000 || 0));
          last = ms;
          renderFrame();
        });
    });
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    S.cam.aspect = w / h;
    S.cam.updateProjectionMatrix();
  }
  const toward = (x, to, dt, rate) => (x < to ? Math.min(to, x + dt * rate) : Math.max(to, x - dt * rate));
  function tick(dt) {
    st.doors = toward(st.doors, S.doorsTo, dt, 0.7);
    st.pantograph = toward(st.pantograph, S.pantoTo, dt, 0.35);
    st.load = toward(st.load, S.loadTo, dt, 0.4);
    S.row.tick(dt, st);
    if (S.town) S.town.tick(dt);
    S.openNow = toward(S.openNow ?? S.open, S.open, dt, 0.5);
    for (const t of S.things)
      t.tick(dt, {
        aspect: S.aspect,
        walk: S.walk,
        open: S.openNow,
        t: T,
        depth: S.depthNow,
        crowd: S.crowd,
        canopy: S.canopy,
        work: S.work >= 0 ? S.work : T / 24,
        lift: S.lift,
        turn: URLQ.has('turn') ? num('turn', 0) : undefined,
        ...t.st,
      });
  }
  function draw() {
    place();
    LAND.update(S.cam, 1);
    // (a ship lies where the land's track would run)
    if (S.cut)
      for (const s of LAND.slots)
        if (s.track)
          s.track.visible = s.group.position.x + 100 <= S.cut[0] + 0.01 || s.group.position.x >= S.cut[1] - 0.01;
    SKY.place(S.cam, target);
    LAMPS.update(S.cam);
    pass.camera = S.cam;
    pipe.render();
  }
  Object.assign(S, { init, build, view, place, light, tick, draw, parse });
  return S;
})();

function renderFrame() {
  SHOW.draw();
}
function step(dt) {
  T += dt;
  KIT.U.time.value = T;
  SHOW.tick(dt);
}
/* a mesh that is gone for good: three keeps a record of every object it drew until its material is disposed */
function forget(mesh) {
  const all = renderer._objects && renderer._objects._renderObjects;
  if (all) for (const r of all) if (r.object === mesh) r.dispose();
}
SHOW.init();
