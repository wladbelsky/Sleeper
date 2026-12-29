'use strict';
/* The lens: what lies far behind the train is soft (the user, 2026-12-22: "take the blur in the distance from Pit
   Wall, so that a town looks less empty"). Only the far side is blurred, the further the more, as a long lens does it:
   a quarter-size picture of the far part alone (× how far out of focus) is spread over a disc, then laid under the
   sharp one — nothing in focus leaks into the background. (A pixel of the small picture whose middle fell on a twig
   in focus was empty, and what lay behind the twig in those four by four pixels came out black: dots that ran along
   the bare trees — the user, 2026-12-23. So each of its four samples counts by its own depth, and where there is
   still nothing to lay under, the sharp picture stays.) A city's own landmark is blurred with everything round it:
   kept sharp it looked pasted on (tried; the user, 2026-12-22: "blur them as ever, they will be known by their
   shape") — but by one the whole blur is lighter (`near`). `CFG.dof` (`?dof=0`): off. */
const LENS = {
  TAPS: 18,
  R: 0.014, // the widest disc, of the picture's height
  f: null,
  fires: null,
  /* pass: the scene's pass → the picture's node */
  build(pass) {
    const {
        uniform,
        rtt,
        Fn,
        uv,
        vec2,
        vec3,
        vec4,
        dot,
        float,
        smoothstep: ss,
        step,
        mix,
        max,
        min,
        screenSize,
      } = THREE.TSL,
      { perspectiveDepthToViewZ } = THREE.TSL,
      f = (this.f = uniform(new THREE.Vector3(1e5, 0, 0))),
      fires = (this.fires = uniform(0)),
      S = pass.getTextureNode(),
      D = pass.getTextureNode('depth'),
      // how far out of focus what is seen at p is, 0 … 1
      softAt = p => {
        const z = perspectiveDepthToViewZ(D.sample(p).r, pass._cameraNear, pass._cameraFar).negate();
        return float(1)
          .sub(f.x.div(max(z, f.x)))
          .mul(1.15)
          .min(1)
          .mul(f.z);
      },
      px = vec2(1).div(screenSize),
      O = { resolutionScale: 0.25, depthBuffer: false };
    const disc = (tex, n, r) =>
      Fn(() => {
        const p = uv(),
          c = tex.sample(p),
          k = vec2(screenSize.y.div(screenSize.x), 1).mul(c.a.mul(r)),
          s = vec4(c).toVar();
        for (let i = 1; i < n; i++) {
          const a = i * 2.39996,
            q = Math.sqrt(i / n);
          s.addAssign(tex.sample(p.add(k.mul(vec2(Math.cos(a) * q, Math.sin(a) * q)))));
        }
        return s.div(n);
      })();
    const A = rtt(
        Fn(() => {
          const p = uv(),
            s = vec4(0).toVar();
          for (const [x, y] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const q = p.add(px.mul(vec2(x, y))),
              w = softAt(q).toVar();
            // (the stars are left out of it: each would have a smudge round it)
            const c = min(S.sample(q).rgb, 8),
              dark = min(c, SKY.U.hor.mul(1.6).add(0.01));
            s.addAssign(vec4(mix(c, dark, step(0.9999999, D.sample(q).r).mul(f.y)).mul(w), w));
          }
          return s.mul(0.25);
        })(),
        null,
        null,
        O
      ),
      B = rtt(disc(A, this.TAPS, this.R), null, null, O),
      C = rtt(disc(B, 8, this.R * 0.3), null, null, O);
    return Fn(() => {
      const c = C.sample(uv()),
        // (a clear night's sky is not blurred: the stars would be gone)
        // (nor, while there are fireworks, whatever lies behind them: clouds)
        // (but what is blurred before that sky runs out into it, or it ends at a knife's edge: an airliner by night, a
        // tower — the user, 2026-12-30: of the two the brighter one, so the stars stay)
        dp = D.sample(uv()).r,
        off = perspectiveDepthToViewZ(dp, pass._cameraNear, pass._cameraFar).negate(),
        sky = step(0.9999999, dp),
        sharp = float(1).sub(max(sky.mul(fires), ss(2200, 3400, off).mul(fires))),
        soft = c.rgb.div(max(c.a, 0.004)).toVar(),
        // (close to a lit thing the blur alone: through a tower's lattice bits of its own bars would be seen sharp)
        lum = vec3(0.2, 0.7, 0.1),
        by = ss(0, 0.03, dot(soft, lum).sub(dot(SKY.U.hor, lum).mul(1.6).add(0.01)));
      return vec4(
        mix(
          S.rgb,
          mix(soft, max(S.rgb, soft), sky.mul(f.y).mul(by.oneMinus())),
          ss(0.03, 0.3, softAt(uv()))
            .mul(ss(0.004, 0.03, c.a))
            .mul(sharp)
        ),
        1
      );
    })();
  },
  /* in focus: up to d metres from the camera; k: how strong the blur is beyond, 0 everything is sharp; near: 0 … 1,
     how close the camera is to a landmark (`LINE.markNear`); stars: 0 … 1, how much of them is seen (js/wonder.js);
     fires: … of fireworks (js/fireworks.js) */
  set(d, k, near = 0, stars = 0, fires = 0) {
    if (!this.f) return;
    this.f.value.set(d, stars, CFG.dof ? k * (1 - 0.65 * near) : 0);
    this.fires.value = fires;
  },
};
