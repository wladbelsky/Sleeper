'use strict';
/* The camera: perspective with a long lens (parallax for free: the verge rushes, the far ridges crawl), on the train's
   right-hand side (+Z), looking across the line. The locomotive stands about a third in from the left, the train runs
   to the right. Two poses, eased on a critically damped spring, never cut:
   - cruise: low, nearly level — the land, the horizon and the sky;
   - work: near, at the hall where the train is lifted off its bogies;
   - high (or `view`, in a city with a landmark): at a station — a little higher and further off, so that the
     platforms, the building and its roofs stand in the frame (the user, 2026-12-22: the steep pose was meant for trains standing before one's own; as the
     stations are built there are none, and a great station's roof filled the frame).
   `CFG.zoom` (%) scales the distance. Never an OrthographicCamera in the scene pass: three keys shaders by camera type. */

const CAM = (() => {
  const FOV = 22;
  const POSE = {
    // y: the height the camera looks at; above the train, so the train sits low in the frame under the land and sky
    // (a little lower and nearer than at first — the user, 2026-12-22: a town's far edge is seen the less)
    cruise: { pitch: 4.0, dist: 132, y: 10.5 },
    high: { pitch: 10, dist: 190, y: 9 },
    // … where the city has a landmark: as far off and nearly as high, but looking further up, over the station's
    // roofs — in the other one the frame ends a degree over the horizon, and the landmark is never in it
    view: { pitch: 4.6, dist: 196, y: 19 },
    // … at the hall where the gauge changes: near, and from above — the bogies under the cars, the rails of both
    // gauges, the siding they leave by
    work: { pitch: 19, dist: 120, y: 7 },
    // … aboard a ferry: the ship from the bridge aft, the sea before it and behind it
    sea: { pitch: 5.5, dist: 215, y: 11 },
    // … under the sea: the water over the tunnel, and what sails on it
    under: { pitch: 4.5, dist: 168, y: 14.5 },
  };
  const PEAKS = 700; // m: mountains this high behind a city are looked at from its station, as a landmark is
  const SPRING = 0.9; // s: the time the rise takes, about
  /* m/s: the frame goes along the train no faster than this. (From the crane of a terminal to the locomotive of a long
     goods train it flew in a second, as if it had been cut — the user, 2026-12-23) */
  const PAN = 42;
  const ABOARD = 42; // m behind the nose the frame's middle is, aboard a ferry
  let NOSE = 1 / 3; // where the locomotive's nose stands, from the left edge (an upright screen: two thirds in, `resize`)
  const AHEAD = 0.27; // of half the frame: how much further the frame runs ahead to a stop while the train comes to it
  let view;
  const cur = {
    pitch: POSE.cruise.pitch,
    dist: POSE.cruise.dist,
    y: POSE.cruise.y,
    shift: 0,
    aim: 0, // where `shift` is going, no faster than PAN
    low: 0,
    vp: 0,
    vd: 0,
    vy: 0,
    vs: 0,
    vl: 0,
  };
  let mode = 'cruise';
  const target = new THREE.Vector3();

  function init() {
    view = new THREE.PerspectiveCamera(FOV, 1, 2, 90000);
  }
  function resize(w, h) {
    view.aspect = w / h;
    NOSE = w < h ? 0.68 : 1 / 3;
    view.updateProjectionMatrix();
  }

  /* critically damped spring toward the pose */
  function spring(k, to, dt) {
    const w = 2 / SPRING,
      x = cur[k] - to,
      v = cur['v' + k[0]],
      e = Math.exp(-w * dt),
      t = (v + w * x) * dt;
    cur[k] = to + (x + t) * e;
    cur['v' + k[0]] = (v - w * t) * e;
  }

  function want() {
    if (URLQ.get('cam') === 'high') return 'high';
    if (URLQ.get('cam') === 'cruise') return 'cruise';
    const ph = JOURNEY.st.phase,
      sx = LINE.stopX();
    if (STRAIT.shown()) return 'sea';
    if (TUBE.inside(TRAIN.st.x + 20)) return 'under';
    if (LINE.border() && LINE.border().gauge && sx - TRAIN.st.x < 60) return 'work';
    // (it rises ahead of a stop: from 450 m before the nose stands, and stays up till the train is away)
    if (
      (sx != null && sx - TRAIN.st.x < 450 && sx - TRAIN.st.x > -200) ||
      ph === 'dwell' ||
      ph === 'arrived' ||
      ph === 'idle'
    )
      return LINE.sight() || CLIME.here.far > PEAKS || FIREWORKS.on ? 'view' : 'high';
    // (and where another line leaves ours, or joins it)
    return JUNCTION.shown() ? 'high' : 'cruise';
  }

  /* a vehicle to look at (its number in the train; null: the usual frame — the locomotive a third in from the left,
     at some stops the place's own middle; 0: the locomotive, wherever the train stands) — by a click on it in
     the scene or in the depot's row; and the picture moved up while the depot is open (`raise`), so that the train
     stands clear above its book */
  let focused = null,
    lowered = false;
  const focus = i => (focused = i == null || i < 0 ? null : i),
    lower = on => (lowered = !!on);
  /* the vehicle under a click at (x, y) in the window, or −1: where the ray meets the upright plane of our track */
  function pick(x, y) {
    const nx = (x / innerWidth) * 2 - 1,
      ny = 1 - (y / innerHeight) * 2,
      o = view.position,
      d = _d.set(nx, ny, 0.5).unproject(view).sub(o),
      t = (LAND.TRACKS.ours - o.z) / d.z;
    if (!(t > 0)) return -1;
    const px = o.x + d.x * t,
      py = o.y + d.y * t - LAND.RAIL_Y;
    if (py < -0.3 || py > 5.6) return -1;
    return TRAIN.vehicles().findIndex(v => Math.abs(px - (TRAIN.head() + v.mesh.position.x)) < v.length / 2);
  }
  const _d = new THREE.Vector3();

  /* a changer of gauge the train runs through (js/gauge.js): it stays in the frame's middle for as long as the nose is
     in the frame, then the train goes on out of the picture's reach of it; `half`: half the frame, m */
  function through(half) {
    const c = GAUGE.changer(),
      d = c ? c.x - TRAIN.st.x : 0;
    return !c || d < -1.95 * half ? 0 : Math.min(0, Math.max(-1.1 * half, d - half * (1 - 2 * NOSE)));
  }
  function update(dt, snap) {
    mode = want();
    const p = POSE[mode],
      // (an upright screen shows but a strip of the line: from further off it is a train again)
      z = Math.min(2.4, (100 / Math.max(40, CFG.zoom || 100)) * Math.pow(Math.max(1, 1.25 / view.aspect), 0.62)),
      tanH = Math.tan(((FOV / 2) * Math.PI) / 180) * view.aspect,
      vs = TRAIN.vehicles();
    if (focused != null && focused >= vs.length) focused = null;
    // (a vehicle looked at stands in the frame's middle: the frame is moved back along the train to it)
    // (at a goods train's stop the frame's middle is its terminal's: that is where the work is — js/line.js)
    // (while its locomotive is changed: where that is coupled)
    // (till it stands there the train stays in the picture: a frame centred on a border post from 450 m off left the
    // train behind for as long as it braked — the user, 2026-12-23)
    const stopX = LINE.stopX(),
      off = stopX == null ? 0 : stopX - TRAIN.st.x,
      half0 = POSE[mode].dist * z * tanH,
      // (nor does it stay behind with the place when the train is past it)
      place = off < 450 && off > -60 ? LINE.frameX() : null,
      most = off > 3 ? TRAIN.st.x + half0 * (1 - 2 * NOSE + AHEAD) : Infinity,
      fx = mode === 'sea' ? TRAIN.st.x - ABOARD : mode !== 'cruise' && place != null ? Math.min(place, most) : null,
      cx = TRAIN.couplingX(),
      // (what is looked at runs off, another comes: the frame stays by the train, it does not go along)
      gone = focused != null && TRAIN.shunting && focused < TRAIN.shunting.n,
      // (on the locomotive the frame is the usual one, but for the places that have one of their own)
      shift = gone
        ? cx || 0
        : focused != null
          ? focused && vs[focused].mesh.position.x - p.dist * z * tanH * (1 - 2 * NOSE)
          : fx != null
            ? fx - TRAIN.st.x - p.dist * z * tanH * (1 - 2 * NOSE)
            : cx || through(p.dist * z * tanH),
      low = lowered ? 1 : 0;
    if (focused === 0 && fx == null && !cx && !TRAIN.shunting) focused = null;
    if (snap)
      Object.assign(cur, {
        pitch: p.pitch,
        dist: p.dist * z,
        y: p.y,
        shift,
        aim: shift,
        low,
        vp: 0,
        vd: 0,
        vy: 0,
        vs: 0,
        vl: 0,
      });
    else {
      spring('pitch', p.pitch, dt);
      spring('dist', p.dist * z, dt);
      spring('y', p.y, dt);
      // (to a vehicle that was clicked at once)
      cur.aim = focused != null ? shift : cur.aim + clamp(shift - cur.aim, -PAN * dt, PAN * dt);
      spring('shift', cur.aim, dt);
      spring('low', low, dt);
    }
    const a = (cur.pitch * Math.PI) / 180,
      half = cur.dist * tanH;
    // the nose a third in from the left: the frame's centre ahead of it
    target.set(TRAIN.head() + half * (1 - 2 * NOSE) + cur.shift, cur.y, LAND.TRACKS.ours);
    view.position.set(target.x, target.y + cur.dist * Math.sin(a), target.z + cur.dist * Math.cos(a));
    view.lookAt(target);
    raise();
  }
  /* `cur.low` 0 … 1: the picture is moved up as a whole, till the rails lie at `BAND` of the window's height: what is
     under it is the depot's book. (Not the camera: from anywhere else the train would look another) */
  const BAND = 0.215,
    TALL = 0.25; // … on an upright screen
  function raise() {
    const w = innerWidth,
      h = innerHeight;
    if (view.view && view.view.enabled) view.clearViewOffset();
    if (!(cur.low > 0.001)) return;
    view.updateMatrixWorld();
    const y = (1 - _d.set(target.x, LAND.RAIL_Y, LAND.TRACKS.ours).project(view).y) / 2;
    view.setViewOffset(w, h, 0, Math.max(0, y - (w < h ? TALL : BAND)) * h * Math.min(1, cur.low), w, h);
  }

  /* the train's nose is `d` metres further on at once (another locomotive): the frame stays where it is */
  const moved = d => ((cur.shift -= d), (cur.aim -= d));
  function rebase(dx) {
    target.x -= dx;
    view.position.x -= dx;
  }

  return {
    init,
    resize,
    update,
    rebase,
    moved,
    focus,
    lower,
    pick,
    get focused() {
      return focused;
    },
    target,
    get view() {
      return view;
    },
    get mode() {
      return mode;
    },
    cur,
  };
})();
