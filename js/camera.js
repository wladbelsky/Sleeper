'use strict';
/* The camera: perspective with a long lens (parallax for free: the verge rushes, the far ridges crawl), on the train's
   right-hand side (+Z), looking across the line. The locomotive stands about a third in from the left, the train runs
   to the right. Two poses, eased on a critically damped spring, never cut:
   - cruise: low, nearly level — the land, the horizon and the sky;
   - high: risen and drawn back — the tracks in front of the train (platforms, parallel tracks, a switch fan) become
     readable while the train stays in the frame. Stations, junctions, yards, borders (stage 1: while the train stands).
   `CFG.zoom` (%) scales the distance. Never an OrthographicCamera in the scene pass: three keys shaders by camera type. */

const CAM = (() => {
  const FOV = 22;
  const POSE = {
    // y: the height the camera looks at; above the train, so the train sits low in the frame under the land and sky
    cruise: { pitch: 4.8, dist: 150, y: 12 },
    high: { pitch: 34, dist: 230, y: 4 },
  };
  const SPRING = 0.9; // s: the time the rise takes, about
  const NOSE = 1 / 3; // where the locomotive's nose stands, from the left edge
  let view;
  const cur = { pitch: POSE.cruise.pitch, dist: POSE.cruise.dist, y: POSE.cruise.y, vp: 0, vd: 0, vy: 0 };
  let mode = 'cruise';
  const target = new THREE.Vector3();

  function init() {
    view = new THREE.PerspectiveCamera(FOV, 1, 2, 90000);
  }
  function resize(w, h) {
    view.aspect = w / h;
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
    const ph = JOURNEY.st.phase;
    return ph === 'dwell' || ph === 'arrived' || ph === 'idle' ? 'high' : 'cruise';
  }

  function update(dt, snap) {
    mode = want();
    const p = POSE[mode],
      z = 100 / Math.max(40, CFG.zoom || 100);
    if (snap) Object.assign(cur, { pitch: p.pitch, dist: p.dist * z, y: p.y, vp: 0, vd: 0, vy: 0 });
    else {
      spring('pitch', p.pitch, dt);
      spring('dist', p.dist * z, dt);
      spring('y', p.y, dt);
    }
    const a = (cur.pitch * Math.PI) / 180,
      tanH = Math.tan(((FOV / 2) * Math.PI) / 180) * view.aspect,
      half = cur.dist * tanH;
    // the nose a third in from the left: the frame's centre ahead of it
    target.set(TRAIN.head() + half * (1 - 2 * NOSE), cur.y, LAND.TRACKS.ours);
    view.position.set(target.x, target.y + cur.dist * Math.sin(a), target.z + cur.dist * Math.cos(a));
    view.lookAt(target);
  }

  function rebase(dx) {
    target.x -= dx;
    view.position.x -= dx;
  }

  return {
    init,
    resize,
    update,
    rebase,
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
