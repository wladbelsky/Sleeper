'use strict';
/* The sky over the train: a dome that follows the camera (zenith to horizon, the sun's glow), the colours of the hour
   from the sun's real elevation where the train is, and the three lights of the scene (sun, sky, fill) — fixed, never
   added or removed (a new light recompiles every lit material). Lamps are not lights. */

const SKY = (() => {
  /* the palette by the sun's elevation (degrees): zenith, horizon, sunlight, sky light, ground bounce */
  const KEYS = [
    [-18, '#060c1e', '#16203a', '#3d4a70', '#2c3a66', '#0c0f18'],
    [-9, '#0a1530', '#232d52', '#3d4a70', '#34426e', '#10121a'],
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
  const NAMES = ['zen', 'hor', 'sun', 'sky', 'gnd'];
  const LIGHT = { SUN: 3.0, SKY: 1.4, FILL: 0.35, NIGHT_SKY: 1.3, MOON: 0.9 };
  const SHADOW = { size: 2048, box: 70, far: 400 };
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

  function init(scene) {
    const { uniform, vec3, normalize, positionWorld, cameraPosition, mix, pow, max, dot, clamp: cl, float } = THREE.TSL;
    U.zen = uniform(new THREE.Color());
    U.hor = uniform(new THREE.Color());
    U.sun = uniform(new THREE.Color());
    U.dir = uniform(new THREE.Vector3(0, 1, 0));
    U.glow = uniform(1);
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
    mat.colorNode = mix(base.add(U.sun.mul(glow).mul(U.glow)), U.hor.mul(0.8), below);
    dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
    dome.scale.setScalar(40000);
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    scene.add(dome);
    // the three lights, once
    sunLight = new THREE.DirectionalLight(0xffffff, 1);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(SHADOW.size, SHADOW.size);
    Object.assign(sunLight.shadow.camera, {
      left: -SHADOW.box,
      right: SHADOW.box,
      top: SHADOW.box,
      bottom: -SHADOW.box,
      near: 1,
      far: SHADOW.far * 2,
    });
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.05;
    hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    fill = new THREE.DirectionalLight(0xffffff, 1);
    scene.add(sunLight, sunLight.target, hemi, fill, fill.target);
    // the air: everything fades into the horizon's colour with distance
    const { fog, rangeFogFactor } = THREE.TSL;
    U.fogNear = uniform(1500);
    U.fogFar = uniform(16000);
    scene.fogNode = fog(U.hor, rangeFogFactor(U.fogNear, U.fogFar));
  }

  /* the hour where the train is: ms (UTC), lat, lon, heading (degrees) */
  function update(ms, lat, lon, heading) {
    const s = SUN.at(ms, lat, lon),
      d = SUN.dir(s, heading);
    state.el = s.el;
    state.az = s.az;
    state.day = smoothstep(-6, 8, s.el);
    palette(s.el);
    dir.set(d[0], d[1], d[2]).normalize();
    U.zen.value.copy(P.zen);
    U.hor.value.copy(P.hor);
    U.sun.value.copy(P.sun);
    U.dir.value.copy(dir);
    U.glow.value = smoothstep(-4, 2, s.el);
  }

  /* lights and the dome round the camera's target; called each frame */
  function place(camera, target) {
    dome.position.copy(camera.position);
    const up = Math.max(dir.y, 0.08);
    sunLight.target.position.copy(target);
    sunLight.position.set(dir.x, up, dir.z).normalize().multiplyScalar(SHADOW.far).add(target);
    sunLight.color.copy(P.sun);
    // by night the same light is the moon's: weak and blue, from where the sun is not (a sky to see the land by)
    const day = smoothstep(-1, 6, state.el);
    sunLight.intensity = LIGHT.SUN * day + LIGHT.MOON * (1 - smoothstep(-6, -1, state.el));
    if (state.el < -1)
      sunLight.position.set(-dir.x, Math.max(-dir.y, 0.3), -dir.z).normalize().multiplyScalar(SHADOW.far).add(target);
    hemi.color.copy(P.sky);
    hemi.groundColor.copy(P.gnd);
    hemi.intensity = lerp(LIGHT.NIGHT_SKY, LIGHT.SKY, state.day);
    // the fill: the bright sky behind the camera, lighting the side of the train it sees
    fill.target.position.copy(target);
    fill.position.set(0, 0.6, 1).multiplyScalar(100).add(target);
    fill.color.copy(P.sky);
    fill.intensity = LIGHT.FILL * (0.3 + 0.7 * state.day);
  }

  return { init, update, place, state, P, U, SHADOW };
})();
