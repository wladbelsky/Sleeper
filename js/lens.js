'use strict';
/* The lens: what lies far behind the train is soft (the user, 2026-12-22: "take the blur in the distance from Pit
   Wall, so that a town looks less empty"). Only the far side is blurred, the further the more, as a long lens does it:
   a quarter-size picture of the far part alone (× how far out of focus) is spread over a disc, then laid under the
   sharp one — nothing in focus leaks into the background. A city's own landmark is blurred with everything round it:
   kept sharp it looked pasted on (tried; the user, 2026-12-22: "blur them as ever, they will be known by their
   shape") — but by one the whole blur is lighter (`near`). `CFG.dof` (`?dof=0`): off. */
const LENS = {
  TAPS: 18,
  R: 0.014, // the widest disc, of the picture's height
  f: null,
  /* pass: the scene's pass → the picture's node */
  build(pass) {
    const { uniform, rtt, Fn, uv, vec2, vec3, vec4, float, smoothstep: ss, mix, max, min, screenSize } = THREE.TSL,
      f = (this.f = uniform(new THREE.Vector3(1e5, 0, 0))),
      S = pass.getTextureNode(),
      z = pass.getViewZNode().negate(),
      soft = float(1)
        .sub(f.x.div(max(z, f.x)))
        .mul(1.15)
        .min(1)
        .mul(f.z),
      px = vec2(1).div(screenSize),
      O = { resolutionScale: 0.25, depthBuffer: false };
    const disc = (tex, n, r) =>
      Fn(() => {
        const p = uv(),
          c = tex.sample(p),
          k = vec2(screenSize.y.div(screenSize.x), 1).mul(soft.mul(r)),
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
            s = vec3(0).toVar();
          for (const [x, y] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ])
            s.addAssign(min(S.sample(p.add(px.mul(vec2(x, y)))).rgb, 8));
          return vec4(s.mul(0.25).mul(soft), soft);
        })(),
        null,
        null,
        O
      ),
      B = rtt(disc(A, this.TAPS, this.R), null, null, O),
      C = rtt(disc(B, 8, this.R * 0.3), null, null, O);
    return Fn(() => {
      const c = C.sample(uv());
      return vec4(mix(S.rgb, c.rgb.div(max(c.a, 0.004)), ss(0.03, 0.3, soft)), 1);
    })();
  },
  /* in focus: up to d metres from the camera; k: how strong the blur is beyond, 0 everything is sharp; near: 0 … 1,
     how close the camera is to a landmark (`LINE.markNear`) */
  set(d, k, near = 0) {
    if (this.f) this.f.value.set(d, 0, CFG.dof ? k * (1 - 0.65 * near) : 0);
  },
};
