'use strict';
/* Pictures of vehicles for the depot (stage 10, part 3): a vehicle as it is — its paint, its cargo, which way it is turned —
   taken by the renderer itself with a little scene and a camera of their own, cut out of the background.
   `PHOTO.of({ name, livery, paint, cargo, flip })` → a data URL, or '' while it is being taken: then `PHOTO.onready` is
   called when there are new ones. One at a time, between the frames; what was taken is kept (`KEEP`). The same pictures
   are baked for the catalogue (js/data/thumbs.js, tools/thumbs.spec.js).
   The kit's material looks at the hour, the snow, the wet: they are put aside for the picture and back at once. */
const PHOTO = (() => {
  const W = 384, // (a row of pixels in half floats is a multiple of 256 bytes: read back without padding)
    H = 108,
    KEEP = 260,
    FAR = 40000, // m from the line: no lamp of the scene's reaches it
    done = new Map(),
    queue = [];
  let scene = null,
    cam,
    rt,
    busy = false;
  const keyOf = q => [q.name, q.livery ?? '', q.paint ?? '', q.cargo ?? '', q.flip ? 1 : 0, q.n ?? 0].join('|');

  function studio() {
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(22, W / H, 1, 1000);
    cam.layers.enable(1); // (`SHADOW.MOVE` of js/sky.js: rolling stock is on it)
    const sun = new THREE.DirectionalLight(0xfff4e2, 3.3),
      sky = new THREE.HemisphereLight(0xdfe9f5, 0x7a7264, 1.35);
    sun.position.set(FAR + 40, 70, 90);
    sun.target.position.set(FAR, 0, 0);
    scene.add(sun, sun.target, sky);
    rt = new THREE.RenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
    rt.texture.generateMipmaps = false;
  }
  /* what the kit's material goes by, as it is at noon on a dry summer's day; → a function that puts it back */
  function noon() {
    const U = KIT.U,
      was = {},
      put = { night: 0, snow: 0, wet: 0, wind: 0, run: 0 };
    for (const k in put) ((was[k] = U[k].value), (U[k].value = put[k]));
    const up = U.skyUp.value.clone(),
      low = U.skyLow.value.clone();
    U.skyUp.value.set('#2e66b4');
    U.skyLow.value.set('#c4dcef');
    return () => {
      for (const k in was) U[k].value = was[k];
      U.skyUp.value.copy(up);
      U.skyLow.value.copy(low);
    };
  }
  const into = fn => {
    const was = renderer.getRenderTarget(),
      a = renderer.getClearAlpha(),
      c = renderer.getClearColor(new THREE.Color()).clone(),
      back = noon();
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    try {
      return fn();
    } finally {
      renderer.setRenderTarget(was);
      renderer.setClearColor(c, a);
      back();
    }
  };
  const last = { car: null, art: null };
  const part = m => {
    m.removeFromParent();
    forget(m);
  };
  /* one picture → a data URL */
  async function shoot(q) {
    if (!scene) studio();
    const coat = q.paint || '',
      c = STOCK.consist(
        [{ name: q.name, cargo: q.cargo, flip: q.flip, livery: FLAIR.livery(q.name, q.livery, coat), coat }],
        { seed: 1 }
      ),
      own = [];
    if (c.lamp) c.lamp.visible = false;
    c.vehicles.forEach((v, i) => {
      for (const m of FLAIR.pictures(v, (q.n || 0) + i)) {
        v.mesh.add(m);
        own.push(m);
      }
    });
    c.group.position.set(FAR + c.length / 2, 0, 0);
    scene.add(c.group);
    // (from the side, a little from above; a short one no nearer than one of 20 m)
    const t = Math.tan((11 * Math.PI) / 180),
      d = Math.max((Math.max(c.length, 20) / 2 + 1.1) / (t * cam.aspect), 3.1 / t),
      a = (3.5 * Math.PI) / 180;
    cam.position.set(FAR, 2.75 + d * Math.sin(a), d * Math.cos(a));
    cam.lookAt(FAR, 2.75, 0);
    cam.far = d + 100;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    let url = '';
    try {
      // (`compileAsync` is no help: it leaves the renderer drawing into this target when it is done)
      into(() => renderer.render(scene, cam));
      url = print(await renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H));
    } catch (e) {
      console.warn('no picture of ' + q.name, e);
    }
    scene.remove(c.group);
    /* The last vehicle and the last paint stay, out of the scene: with nobody left who uses them three throws the shaders
       of this studio away, and compiled them anew for every picture, the train above the book standing still */
    if (own.length) {
      if (last.art) last.art.own.forEach(part);
      last.art = { own, coat };
    }
    if (last.car) last.car.dispose();
    last.car = c;
    return url;
  }
  /* linear light, its alpha multiplied in → a picture for the page */
  let cv, g;
  function print(px) {
    if (!cv) {
      cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
      g = cv.getContext('2d');
    }
    const im = g.createImageData(W, H),
      half = !(px instanceof Float32Array),
      val = half ? THREE.DataUtils.fromHalfFloat : v => v,
      // (WebGL's rows come from the bottom)
      up = !renderer.backend.isWebGPUBackend,
      srgb = v => {
        v = v > 0.76 ? 0.76 + (0.24 * (v - 0.76)) / (v - 0.76 + 0.24) : Math.max(0, v);
        return 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
      };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = 4 * (y * W + x),
          j = 4 * ((up ? H - 1 - y : y) * W + x),
          al = Math.min(1, val(px[i + 3]));
        if (!(al > 0.004)) continue;
        for (let k = 0; k < 3; k++) im.data[j + k] = srgb(val(px[i + k]) / al);
        im.data[j + 3] = 255 * al;
      }
    g.putImageData(im, 0, 0);
    return cv.toDataURL('image/webp', 0.86);
  }

  async function work() {
    if (busy) return;
    busy = true;
    try {
      while (queue.length) {
        const [key, q] = queue.shift();
        if (done.get(key)) continue;
        let url = '';
        try {
          url = await shoot(q);
        } catch (e) {
          console.warn('no picture of ' + q.name, e);
        }
        if (done.size >= KEEP) done.delete(done.keys().next().value);
        done.set(key, url);
        if (api.onready) api.onready(key, url);
        // (the sheets of paints the train does not wear: 16 MB each, and one click asks for thirty)
        ART.tend(new Set([...TRAIN.vehicles().map(v => v.coat), last.art ? last.art.coat : '']));
      }
    } finally {
      busy = false;
    }
  }
  /* '' while there is none yet; what is asked for last is taken first */
  function of(q) {
    const key = keyOf(q),
      url = done.get(key);
    if (url === undefined) {
      done.set(key, '');
      queue.unshift([key, { ...q }]);
      work();
    }
    return url || '';
  }
  /* nobody looks any more: what is not taken yet is not taken */
  function drop() {
    for (const [key] of queue.splice(0)) if (!done.get(key)) done.delete(key);
  }
  const api = {
    of,
    drop,
    keyOf,
    shoot,
    onready: null,
    idle: () => !busy && !queue.length,
    clear: () => done.clear(),
    W,
    H,
  };
  return api;
})();
