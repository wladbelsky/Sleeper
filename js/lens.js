'use strict';
/* The lens: what lies far behind the train is soft (the user, 2026-12-22: "take the blur in the distance from Pit
   Wall, so that a town looks less empty — and see that the landmarks are not blurred"). Only the far side is blurred,
   the further the more, as a long lens does it: a quarter-size picture of the far part alone (× how far out of
   focus) is spread over a disc, then laid under the sharp one — nothing in focus leaks into the background.
   A city's own landmark stands far off and is meant to be seen: it is on a layer of its own (`LENS.sharp(mesh)`),
   drawn once more by a pass of that layer alone, and laid back sharp over the blurred picture wherever nothing
   stands before it. `CFG.dof` (`?dof=0`): off. */
const LENS = {
  TAPS: 18,
  R: 0.014, // the widest disc, of the picture's height
  LAYER: 2, // what stays sharp however far it is
  f: null,
  /* a mesh that is never out of focus (it stays on its own layers too) */
  sharp(mesh) {
    mesh.layers.enable(this.LAYER);
    return mesh;
  },
  /* pass: the scene's pass; marks: a pass of the sharp layer alone, the same camera → the picture's node */
  build(pass, marks) {
    const {
        uniform,
        rtt,
        Fn,
        uv,
        vec2,
        vec3,
        vec4,
        float,
        smoothstep: ss,
        mix,
        max,
        min,
        step,
        screenSize,
      } = THREE.TSL,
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
      const c = C.sample(uv()),
        blurred = mix(S.rgb, c.rgb.div(max(c.a, 0.004)), ss(0.03, 0.3, soft)),
        // a landmark: sharp where it is the nearest thing at its pixel
        mz = marks.getViewZNode().negate(),
        seen = step(mz, z.add(3)).mul(step(mz, 60000));
      return vec4(mix(blurred, marks.getTextureNode().rgb, seen), 1);
    })();
  },
  /* in focus: up to d metres from the camera; k: how strong the blur is beyond, 0 everything is sharp */
  set(d, k) {
    if (this.f) this.f.value.set(d, 0, CFG.dof ? k : 0);
  },
};
