'use strict';
/* The sky over the train: a dome that follows the camera (zenith to horizon, the sun's glow), the colours of the hour
   from the sun's real elevation where the train is, and the three lights of the scene (sun, sky, fill) — fixed, never
   added or removed (a new light recompiles every lit material). The light of lamps is js/lamps.js. */

const SKY = (() => {
  /* the palette by the sun's elevation (degrees): zenith, horizon, sunlight, sky light, ground bounce */
  const KEYS = [
    [-18, '#080f22', '#1b2742', '#66769c', '#46547c', '#161a24'],
    [-9, '#0c1834', '#27325a', '#5a688e', '#46547c', '#161a24'],
    [-3, '#16244a', '#6a4a5e', '#3a2030', '#4a4a78', '#1a1418'],
    [0, '#2a4372', '#e08a5a', '#ff9a55', '#7a7aa0', '#3a2a22'],
    [6, '#3a64a0', '#f0b88a', '#ffc890', '#9ab0d0', '#4a4030'],
    [18, '#3b72b8', '#b4cfe4', '#fff0dc', '#b8d0ec', '#5a5a40'],
    [60, '#2e66b4', '#c4dcef', '#fffaf0', '#c8dcf4', '#606048'],
  ];
  const C = KEYS.map(k => k.slice(1).map(h => new THREE.Color(h)));
  const P = {
    zen: new THREE.Color(),
    hor: new THREE.Color(),
    sun: new THREE.Color(),
    sky: new THREE.Color(),
    gnd: new THREE.Color(),
  };
  const NAMES = ['zen', 'hor', 'sun', 'sky', 'gnd'],
    AURORA = new THREE.Color(0.12, 0.85, 0.5),
    LAMPLIGHT = new THREE.Color(1, 0.82, 0.55); // a tunnel's
  const LIGHT = { SUN: 3.0, SKY: 1.4, FILL: 0.35, NIGHT_SKY: 2.1, MOON: 1.5 };
  /* the sun's shadows lie in two maps, the darker of the two taken (PitWall's way: what stands is not drawn again and
     again). `still`: the land, trees, houses, fences — its box is MARGIN wider than what is needed and laid ahead of
     the train; drawn again EVERY second, or at once when the box is outrun, the sun jumps, the origin moves or land is
     built. `move`: what is on the layer MOVE (`SKY.moving(mesh)`: rolling stock, a street's cars), every frame */
  const SHADOW = {
    box: 70, // m each way round the camera's target
    far: 400,
    MARGIN: 20, // m; at 120 km/h a second is 33 m, half of it ahead
    STILL: 2560, // the maps' sizes: a texel of 7 cm in both
    MOVING: 2048,
    EVERY: 1, // s
    // … while the train stands or crawls (`SLOW` m/s) as often as the preset says (js/quality.js `still`): one sees the
    // trees sway, and their shadows lagged a second behind them (the user, 2026-12-23); under way nobody does
    SLOW: 6,
    JUMP: Math.cos(0.005), // rad
    MOVE: 1, // the layer
    FADE: 0.9, // of the box: from here to its edge the shadows of what stands fade out
  };
  const U = {};
  const dir = new THREE.Vector3(0, 1, 0);
  let dome, sunLight, hemi, fill;
  const state = { el: 45, az: 180, day: 1 };

  function palette(el) {
    let i = 0;
    while (i < KEYS.length - 2 && el > KEYS[i + 1][0]) i++;
    const t = clamp((el - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), 0, 1);
    NAMES.forEach((n, k) => P[n].copy(C[i][k]).lerp(C[i + 1][k], t));
  }

  /* one shadow map: a caster that gives no light, its box `half` m each way round where `aim` puts it */
  const CAST = { still: null, move: null, at: -Infinity, was: -1, built: -1, origin: 0, x: 0, fresh: true, drawn: 0 };
  const UP = new THREE.Vector3(0, 1, 0),
    ZERO = new THREE.Vector3(),
    P0 = new THREE.Vector3(),
    P1 = new THREE.Vector3(),
    toSun = new THREE.Vector3();
  function caster(scene, half, size, mask) {
    const light = new THREE.Object3D(),
      s = new THREE.DirectionalLight().shadow;
    light.target = new THREE.Object3D();
    light.castShadow = true;
    light.shadow = s;
    s.mapSize.set(size, size);
    Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: SHADOW.far * 2 });
    s.camera.layers.mask = mask;
    s.bias = -0.0005;
    s.normalBias = 0.05;
    s.autoUpdate = false;
    scene.add(light, light.target);
    // (m, inv: the sun's frame and back; c: the box's centre in it; dir: where the sun stood)
    return {
      light,
      texel: (2 * half) / size,
      m: new THREE.Matrix4(),
      inv: new THREE.Matrix4(),
      c: new THREE.Vector3(),
      dir: new THREE.Vector3(),
    };
  }
  /* the box round a point, moved by whole texels: an edge does not crawl as the box goes along */
  function aim(k, p) {
    const L = k.light;
    k.dir.copy(toSun);
    k.m.lookAt(toSun, ZERO, UP);
    k.inv.copy(k.m).invert();
    k.c.copy(p).applyMatrix4(k.inv);
    k.c.x = Math.round(k.c.x / k.texel) * k.texel;
    k.c.y = Math.round(k.c.y / k.texel) * k.texel;
    L.target.position.copy(k.c).applyMatrix4(k.m);
    L.position.copy(toSun).multiplyScalar(SHADOW.far).add(L.target.position);
    L.updateMatrixWorld();
    L.target.updateMatrixWorld();
    L.shadow.updateMatrices(L);
    L.shadow.needsUpdate = true;
  }
  const every = () => (typeof TRAIN !== 'undefined' && TRAIN.st.v > SHADOW.SLOW ? SHADOW.EVERY : QUALITY.p.still);
  /* Under a closed sheet of cloud, and on a night without a moon, no shadow is to be seen, and the two maps are not drawn:
     a fifth of a frame's draws. `casts`: how much of them there is, by how strong the light is that throws them */
  const FAINT = [0.25, 0.45];
  let casts = null;
  function shadows(target) {
    const K = CAST.still,
      M = SHADOW.MARGIN;
    const much = smoothstep(...FAINT, sunLight.intensity);
    if (!casts.value && much) CAST.fresh = true;
    casts.value = much;
    if (!much) return;
    toSun.copy(sunLight.position).sub(target).normalize();
    aim(CAST.move, target);
    // a frame drawn while time stands (the warm-up, a review sheet, a test): the scene may have been changed by hand,
    // so the still map is drawn too, and once more when time goes on
    const stands = T === CAST.was,
      off = P0.copy(target).applyMatrix4(K.inv).sub(K.c);
    CAST.was = T;
    if (!(
      stands ||
      CAST.fresh ||
      T - CAST.at >= every() - 1e-6 ||
      T < CAST.at ||
      Math.abs(off.x) > M ||
      Math.abs(off.y) > M ||
      K.dir.dot(toSun) < SHADOW.JUMP ||
      CAST.origin !== ORIGIN.x ||
      CAST.built !== LAND.STATS.built
    ))
      return;
    // laid ahead by half of what was travelled since the last time
    const x = target.x + ORIGIN.x,
      gone = x - CAST.x;
    P1.copy(target);
    if (Math.abs(gone) < 2 * M) P1.x += gone / 2;
    aim(K, P1);
    Object.assign(CAST, { at: stands ? -Infinity : T, x, origin: ORIGIN.x, built: LAND.STATS.built, fresh: false });
    CAST.drawn++;
  }
  /* a mesh that moves: its shadow is drawn every frame, in the map of its own */
  function moving(mesh) {
    mesh.layers.set(SHADOW.MOVE);
    return mesh;
  }

  function init(scene) {
    const { uniform, vec3, normalize, positionWorld, cameraPosition, mix, pow, max, dot, clamp: cl, float } = THREE.TSL;
    U.zen = uniform(new THREE.Color());
    U.hor = uniform(new THREE.Color());
    U.sun = uniform(new THREE.Color());
    U.dir = uniform(new THREE.Vector3(0, 1, 0));
    U.glow = uniform(1);
    for (const q in U) U[q].setGroup(THREE.TSL.renderGroup);
    const v = normalize(positionWorld.sub(cameraPosition)),
      up = cl(v.y, 0, 1),
      base = mix(U.hor, U.zen, pow(up, float(0.45))),
      s = max(dot(v, U.dir), 0),
      // the disc and the halo round it; the halo wider near the horizon (dawn, dusk)
      glow = pow(s, float(1800))
        .mul(12)
        .add(pow(s, float(12)).mul(0.35))
        .add(pow(s, float(3)).mul(0.12)),
      below = cl(v.y.negate().mul(8), 0, 1);
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
    mat.colorNode = mix(WEATHER.dome(base.add(U.sun.mul(glow).mul(U.glow)), v), U.hor.mul(0.8), below);
    dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
    dome.scale.setScalar(40000);
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    scene.add(dome);
    // the three lights, once
    sunLight = new THREE.DirectionalLight(0xffffff, 1);
    sunLight.castShadow = true;
    // a map's colour is never read, only its depth: one byte a pixel, not four
    const SN = THREE.ShadowNode.prototype,
      target = SN.setupRenderTarget;
    SN.setupRenderTarget = function (shadow, builder) {
      const r = target.call(this, shadow, builder);
      r.shadowMap.texture.format = THREE.RedFormat;
      return r;
    };
    // (1 | 1 << 30: three takes a mask of layer 0 alone for "the camera's own")
    CAST.still = caster(scene, SHADOW.box + SHADOW.MARGIN, Math.round(SHADOW.STILL * QUALITY.p.shadow), 1 | (1 << 30));
    CAST.move = caster(scene, SHADOW.box, Math.round(SHADOW.MOVING * QUALITY.p.shadow), 1 << SHADOW.MOVE);
    /* the still map reaches further than the box round the camera's target, and not evenly: it is read only inside
       that box (the moving map's, laid anew every frame), fading out at its edge — else the shadows' far edge would
       jump each time the map is drawn */
    const { min, shadow, renderGroup, vec4: v4, abs, smoothstep: soft } = THREE.TSL,
      inBox = uniform(CAST.move.light.shadow.matrix).setGroup(renderGroup),
      q = abs(inBox.mul(v4(positionWorld, 1)).xy.sub(0.5)).mul(2),
      out = soft(SHADOW.FADE, 1, max(q.x, q.y));
    casts = uniform(1).setGroup(renderGroup);
    sunLight.shadow.shadowNode = mix(
      float(1),
      min(
        mix(shadow(CAST.still.light, CAST.still.light.shadow), 1, out),
        shadow(CAST.move.light, CAST.move.light.shadow)
      ),
      casts
    );
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    fill = new THREE.DirectionalLight(0xffffff, 1);
    scene.add(sunLight, sunLight.target, hemi, fill, fill.target);
    // the air: everything fades into the horizon's colour with distance (`air`), into the glow round the sun where one looks
    // toward it
    const { fog, positionView, exp } = THREE.TSL;
    U.fogNear = uniform(1500);
    U.fogFar = uniform(16000).setGroup(THREE.TSL.renderGroup);
    U.fogNear.setGroup(THREE.TSL.renderGroup);
    const far = positionView.z.negate(),
      ahead = max(dot(normalize(positionWorld.sub(cameraPosition)), U.dir), 0);
    scene.fogNode = fog(
      U.hor.add(U.sun.mul(pow(ahead, float(8)).mul(0.22)).mul(U.glow)),
      float(1).sub(
        soft(U.fogNear, U.fogFar, far)
          .oneMinus()
          .mul(exp(far.mul(-HAZE).div(U.fogFar)))
      )
    );
  }
  /* how much of what is d metres off is seen through the air, 0 … 1: a veil that thickens evenly from the first metres on
     (HAZE), and past which nothing is seen at all (`fogNear` … `fogFar`: js/clime.js). For what is no part of the scene's
     fog: halos, fireworks */
  const HAZE = 0.9,
    air = d => (1 - smoothstep(U.fogNear.value, U.fogFar.value, d)) * Math.exp((-HAZE * d) / U.fogFar.value);

  /* the hour where the train is: ms (UTC), lat, lon, heading (degrees) */
  function update(ms, lat, lon, heading) {
    const s = SUN.at(ms, lat, lon),
      d = SUN.dir(s, heading);
    state.el = s.el;
    state.az = s.az;
    state.day = smoothstep(-6, 8, s.el);
    palette(s.el);
    WEATHER.paint(P, state);
    dir.set(d[0], d[1], d[2]).normalize();
    U.zen.value.copy(P.zen);
    U.hor.value.copy(P.hor);
    U.sun.value.copy(P.sun);
    U.dir.value.copy(dir);
    U.glow.value = smoothstep(-4, 2, s.el) * WEATHER.cur.sun;
  }

  /* lights and the dome round the camera's target; called each frame */
  function place(camera, target) {
    camera.layers.enable(SHADOW.MOVE);
    dome.position.copy(camera.position);
    const up = Math.max(dir.y, 0.08);
    sunLight.target.position.copy(target);
    sunLight.position.set(dir.x, up, dir.z).normalize().multiplyScalar(SHADOW.far).add(target);
    sunLight.color.copy(P.sun);
    // by night the same light is the moon's: weak and blue, from where the sun is not (a sky to see the land by)
    const day = smoothstep(-1, 6, state.el);
    // (in a tunnel there is little of it, and of the sky's: js/tube.js)
    const under = typeof TUBE === 'undefined' ? 0 : TUBE.dark,
      deep = under && TUBE.deep;
    sunLight.intensity =
      (LIGHT.SUN * day + LIGHT.MOON * (1 - smoothstep(-6, -1, state.el))) * WEATHER.cur.sun * (1 - 0.94 * deep);
    if (state.el < -1)
      sunLight.position.set(-dir.x, Math.max(-dir.y, 0.3), -dir.z).normalize().multiplyScalar(SHADOW.far).add(target);
    shadows(target);
    hemi.color.copy(P.sky);
    if (typeof WONDER !== 'undefined' && WONDER.glow > 0.02) hemi.color.lerp(AURORA, 0.1 * WONDER.glow);
    // (fireworks over the town: js/fireworks.js)
    const bang = typeof FIREWORKS === 'undefined' ? 0 : FIREWORKS.glow;
    if (bang > 0.02) hemi.color.lerp(FIREWORKS.color, 0.16 * bang);
    hemi.groundColor.copy(P.gnd);
    // (under cloud the light comes from all of the sky; lightning is all over it too)
    hemi.intensity =
      lerp(LIGHT.NIGHT_SKY, LIGHT.SKY, state.day) * lerp(lerp(2.2, 1.45, state.day), 1, WEATHER.cur.sun) +
      3.2 * WEATHER.flash * WEATHER.flash +
      0.25 * bang * (1 - state.day);
    hemi.intensity *= 1 - 0.45 * lerp(0.5 * under, under, deep);
    // the fill: the bright sky behind the camera, lighting the side of the train it sees
    fill.target.position.copy(target);
    fill.position.set(0, 0.6, 1).multiplyScalar(100).add(target);
    fill.color.copy(P.sky).lerp(LAMPLIGHT, 0.85 * lerp(0.6 * under, under, deep));
    fill.intensity = lerp(LIGHT.FILL * (1.6 - 0.6 * state.day), 1.5, lerp(0.6 * under, under, deep));
  }

  /* the still map drawn again at the next frame (something that stands was changed) */
  const fresh = () => (CAST.fresh = true);

  return { init, update, place, moving, fresh, air, state, P, U, SHADOW, CAST, sun: toSun };
})();
