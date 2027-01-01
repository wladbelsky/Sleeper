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
  /* is a colour not a number, or endless (or so great that it is the mean of such a one and its neighbour's): one such pixel of the distance was spread over a whole disc, and that came
     out as a hole with the sky in it (the user, 2027-01-01) — so it is left out before anything is spread */
  bad(c) {
    const { floatBitsToUint, uint } = THREE.TSL,
      INF = 0x7f800000;
    const sum = c.r.add(c.g).add(c.b).toVar();
    return floatBitsToUint(sum).bitAnd(uint(INF)).equal(uint(INF)).or(sum.greaterThan(2e4));
  },
  TAPS: 18,
  R: 0.014, // the widest disc, of the picture's height
  f: null,
  fires: null,
  /* pass: the scene's pass → the picture's node.
     How far out of focus a thing is, t, is 0 at the end of what is sharp and 1 at infinity; the disc it is spread over
     grows slowly at first (`disc`), and the picture goes over to it in two steps — the sharp one, one of half the size
     spread a pixel or few (`N`), one of a quarter spread wide (`C`) —, so that nowhere on the ground does the blur
     begin (the user, 2026-12-30: "it begins a little abruptly": it went over to the quarter-size one at once).
     (A small picture's pixel takes all of the great one's under it: offsets are in its own pixels, `screenSize` is
     that of what is drawn into. Four samples out of sixteen by sixteen let through a thing the size of a pixel or
     not, as it moved: the distance crawled.) */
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
        select,
        screenSize,
      } = THREE.TSL,
      { perspectiveDepthToViewZ } = THREE.TSL,
      f = (this.f = uniform(new THREE.Vector3(1e5, 0, 0))),
      fires = (this.fires = uniform(0)),
      S = pass.getTextureNode(),
      D = pass.getTextureNode('depth'),
      far = p => perspectiveDepthToViewZ(D.sample(p).r, pass._cameraNear, pass._cameraFar).negate(),
      softAt = p => float(1).sub(f.x.div(max(far(p), f.x))),
      // the disc's radius, of the picture's height
      disc = t => t.max(0).pow(1.5).mul(f.z).mul(this.R),
      share = scale => ({ resolutionScale: scale, depthBuffer: false });
    /* spread over the disc of its own pixel, times k, no wider than `most` of its pixels */
    const spread = (tex, n, k, most) =>
      Fn(() => {
        const p = uv(),
          c = tex.sample(p),
          r = most ? min(disc(c.a).mul(k), float(most).div(screenSize.y)) : disc(c.a).mul(k),
          d = vec2(screenSize.y.div(screenSize.x), 1).mul(r),
          s = vec4(c).toVar();
        for (let i = 1; i < n; i++) {
          const a = i * 2.39996,
            q = Math.sqrt(i / n);
          s.addAssign(tex.sample(p.add(d.mul(vec2(Math.cos(a) * q, Math.sin(a) * q)))));
        }
        return s.div(n);
      })();
    const H = rtt(
        Fn(() => {
          const p = uv(),
            s = vec4(0).toVar();
          for (const [x, y] of [
            [-0.25, -0.25],
            [0.25, -0.25],
            [-0.25, 0.25],
            [0.25, 0.25],
          ]) {
            const q = p.add(vec2(x, y).div(screenSize)),
              raw = S.sample(q).rgb.toVar(),
              no = this.bad(raw).toVar(),
              w = select(no, 0, softAt(q)).toVar();
            // (the stars are left out of it: each would have a smudge round it)
            const c = select(no, vec3(0), min(raw, 8)).toVar(),
              dark = min(c, SKY.U.hor.mul(1.6).add(0.01));
            s.addAssign(vec4(mix(c, dark, step(0.9999999, D.sample(q).r).mul(f.y)).mul(w), w));
          }
          return s.mul(0.25);
        })(),
        null,
        null,
        share(0.5)
      ),
      N = rtt(spread(H, 9, 1, 3), null, null, share(0.5)),
      A = rtt(H.sample(uv()), null, null, share(0.25)),
      B = rtt(spread(A, this.TAPS, 1), null, null, share(0.25)),
      C = rtt(spread(B, 8, 0.3), null, null, share(0.25));
    return Fn(() => {
      const p = uv(),
        n = N.sample(p),
        c = C.sample(p),
        // (a clear night's sky is not blurred: the stars would be gone)
        // (nor, while there are fireworks, whatever lies behind them: clouds)
        // (but what is blurred before that sky runs out into it, or it ends at a knife's edge: an airliner by night, a
        // tower — the user, 2026-12-30: of the two the brighter one, so the stars stay)
        dp = D.sample(p).r,
        off = far(p),
        sky = step(0.9999999, dp),
        blur = float(1).sub(max(sky.mul(fires), ss(2200, 3400, off).mul(fires))),
        soft = c.rgb.div(max(c.a, 0.002)).toVar(),
        // (a pixel that is not a number is as those round it)
        own = select(
          this.bad(S.rgb),
          select(n.a.greaterThan(0.02), n.rgb.div(max(n.a, 0.002)), select(c.a.greaterThan(0.002), soft, SKY.U.hor)),
          S.rgb
        ).toVar(),
        // (close to a lit thing the blur alone: through a tower's lattice bits of its own bars would be seen sharp)
        lum = vec3(0.2, 0.7, 0.1),
        by = ss(0, 0.03, dot(soft, lum).sub(dot(SKY.U.hor, lum).mul(1.6).add(0.01))),
        wide = mix(soft, max(own, soft), sky.mul(f.y).mul(by.oneMinus())),
        r = disc(softAt(p)).mul(screenSize.y), // pixels
        some = c => ss(0.002, 0.02, c.a),
        near = mix(
          own,
          n.rgb.div(max(n.a, 0.002)),
          ss(0.3, 1.8, r).mul(some(n)).mul(blur).mul(sky.mul(f.y).oneMinus())
        );
      return vec4(mix(near, wide, ss(2.5, 6.5, r).mul(some(c)).mul(blur)), 1);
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
