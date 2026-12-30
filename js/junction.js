'use strict';
/* Junctions (stage 6, part 4): most cities of the graph have more lines than the two the route takes. Where the town
   ends one of the others is seen to go: a double line (`junction-throat`, js/place.js) that leaves ours on the left,
   the far side, in a curve and is gone behind the houses — or comes in from behind and joins.
   Which one is the map's: an edge of the city's other than the route's two that really leaves to the left of the way
   the train goes on (`out`), or comes in on the left of the way it came (`in`); of several the one to the largest
   city. Those to the right would cross the houses before the camera: they are not shown.
   A place has them as `p.forks`: { out, in }: { way, x: where the branch leaves ours, from the place's middle, x0, x1,
   city: where it goes, wire }. The town keeps clear of it (`p.o.cuts`, asked by js/city.js through `near`). */
const JUNCTION = (() => {
  const F = PLACE.ways.fork, // the branch: { LEN, z(x), near(x, z, m) }, x from where it leaves
    ROOM = 70, // m between it and what stands before it (a station, a yard)
    END = 20, // m from its end to the town's
    NEAR = 1100, // m: built from there on
    SIGNAL = {
      soviet: 'sig-three',
      european: 'sig-route',
      american: 'sig-twin',
      asian: 'sig-four',
      indian: 'sig-board',
    };
  const RAD = Math.PI / 180,
    wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
  /* the bearing (degrees, 0 = north) an edge leaves a city with: to where it is a few km out */
  function bearing(e, city) {
    const p = e.a === city ? e.pts : [...e.pts].reverse(),
      k = Math.cos(p[0][0] * RAD);
    let q = p[p.length - 1];
    for (let i = 1; i < p.length; i++)
      if (Math.hypot(p[i][0] - p[0][0], (p[i][1] - p[0][1]) * k) > 0.06) {
        q = p[i];
        break;
      }
    return (Math.atan2((q[1] - p[0][1]) * k, q[0] - p[0][0]) / RAD + 360) % 360;
  }
  /* the lines that are seen to leave and to join at a city of a route: { out: edge | null, in: edge | null } */
  function of(r, city) {
    const i = r.legs.findIndex(l => l.from === city),
      last = i < 0 ? r.legs.length - 1 : i - 1,
      on = i < 0 ? null : r.legs[i].e,
      came = r.to === city || i > 0 ? r.legs[last] && r.legs[last].e : null,
      free = WORLD.adj[city].filter(e => e !== on && e !== came && e.kind === 'land'),
      pop = e => WORLD.cities[e.a === city ? e.b : e.a].pop,
      best = l => l.sort((p, q) => pop(q) - pop(p) || p.id - q.id)[0] || null,
      left = (e, way, s) => {
        const d = s * wrap(bearing(e, city) - way);
        return d < -8 && d > -115;
      },
      out = on ? best(free.filter(e => left(e, bearing(on, city), 1))) : null;
    return {
      out,
      // (looking back the way it came, what is on our left is on the right)
      in: came ? best(free.filter(e => e !== out && left(e, bearing(came, city), -1))) : null,
    };
  }

  /* a place is laid, or a trip begins at it: what leaves there, if there is room for it between what stands along the
     line and the town's end — and, once the town is built, out of sight */
  function plan(p, r, seen) {
    p.forks ??= { out: null, in: null };
    if (p.border || !r || !r.legs.length) return;
    const l = of(r, p.city);
    for (const way of ['out', 'in']) {
      if (p.forks[way] || !l[way]) continue;
      const s = way === 'out' ? 1 : -1,
        x = s * (p.half - END - F.LEN),
        e = l[way],
        q = {
          way,
          e,
          s,
          x,
          x0: Math.min(x, x + s * F.LEN),
          x1: Math.max(x, x + s * F.LEN),
          city: e.a === p.city ? e.b : e.a,
          wire: RAILS.wired(e, WORLD.cities[p.city].country),
          units: null,
        };
      if (seen !== undefined && Math.abs(p.x + x - seen) < 450) continue;
      if (!fits(p, q)) continue;
      p.forks[way] = q;
    }
    cuts(p);
  }
  function fits(p, q) {
    const before = p.lay.rows.reduce((m, r) => Math.max(m, q.s > 0 ? r.x1 : -r.x0), 0);
    if (q.s * q.x < before + ROOM) return false;
    // (not into the water under a landmark's bridge, nor over the foot of one)
    const s = p.sight;
    for (let x = 0; s && x <= F.LEN; x += 40) {
      const px = q.x + q.s * x,
        z = F.z(x);
      if (s.water && s.water(px - s.x, z - s.d, 30)) return false;
      if (Math.abs(px - s.x) < s.w / 2 + 30 && z > s.d - s.front - 40) return false;
    }
    return true;
  }
  const cuts = p => (p.o.cuts = ['out', 'in'].map(k => p.forks[k]).filter(Boolean));
  /* is a point of the town x from its middle, z behind the line, within m metres of a branch's bed? */
  const near = (l, x, z, m) => l.some(q => F.near(q.s * (x - q.x), z, m));

  /* the town gives way (js/line.js `shrink`), or is laid anew: what no longer fits goes */
  function trim(p) {
    if (!p.forks) return;
    for (const way of ['out', 'in']) {
      const q = p.forks[way];
      if (!q || (Math.max(Math.abs(q.x0), Math.abs(q.x1)) <= p.half + 1 && fits(p, q))) continue;
      lose(p, q);
      p.forks[way] = null;
    }
    cuts(p);
  }

  /* ---------- it is built ---------- */
  const variantOf = q => q.way + (q.wire ? '-wire' : '');
  function build(p, q) {
    const add = (name, o, x, z, st, turn) => {
      const u = INFRA.make(name, o);
      u.st = st;
      u.mesh.position.set(x, 0, z);
      if (turn) u.mesh.rotation.y = Math.PI;
      u.set(st);
      p.group.add(u.mesh);
      return u;
    };
    const T = SIGNAL[RAILS.themeOf(WORLD.cities[p.city].country)] || SIGNAL.european,
      z = LAND.TRACKS.ours + 3.4;
    q.units = [
      add('junction-throat', { variant: variantOf(q) }, q.x + (q.s * F.LEN) / 2 - (q.s * F.AHEAD) / 2, 0, {}),
      // (ours: on the camera's side, it looks at what comes; the other way's on the far side)
      add(T, {}, q.way === 'out' ? q.x - 58 : q.x - 90, z, { aspect: 'clear' }),
      add(T, {}, q.way === 'out' ? q.x + 95 : q.x + 58, -z, { aspect: 'stop' }, true),
    ];
    if (SKY.fresh) SKY.fresh();
  }
  function lose(p, q) {
    for (const u of q.units || []) {
      p.group.remove(u.mesh);
      forget(u.mesh);
    }
    q.units = null;
  }
  /* cx: where the camera is, world x */
  function update(p, dt, cx) {
    for (const way of ['out', 'in']) {
      const q = p.forks && p.forks[way];
      if (!q) continue;
      const d = Math.max(p.x + q.x0 - cx, cx - p.x - q.x1);
      // (its template is made a while before it is needed: not both in one step)
      if (d < NEAR + 300 && d > NEAR) INFRA.template('junction-throat', variantOf(q));
      if (d < NEAR && !q.units) build(p, q);
      else if (d > NEAR + 500 && q.units) lose(p, q);
      // (the signal behind the train's nose is put back)
      if (q.units && q.units[1].st.aspect === 'clear' && TRAIN.st.x > p.x + q.units[1].mesh.position.x + 4) {
        q.units[1].st.aspect = 'stop';
        q.units[1].set(q.units[1].st);
      }
    }
  }
  function drop(p) {
    for (const way of ['out', 'in']) if (p.forks && p.forks[way]) lose(p, p.forks[way]);
  }

  /* the camera looks down on it: from a little before the branch is in the frame till the train is past it */
  function shown() {
    const x = TRAIN.st.x;
    return LINE.places.some(p =>
      ['out', 'in'].some(way => {
        const q = p.forks && p.forks[way],
          at = q ? x - p.x - q.x : NaN;
        return way === 'out' ? at > -230 && at < 230 : at > -330 && at < 60;
      })
    );
  }
  /* what the head-up display says while the train is at one; '' : nothing */
  function text() {
    const x = TRAIN.st.x;
    for (const p of LINE.places)
      for (const way of ['out', 'in']) {
        const q = p.forks && p.forks[way];
        // (the train may have been sent another way since: along it)
        if (!q || JOURNEY.route.legs.some(l => l.e === q.e)) continue;
        const at = x - p.x - q.x,
          name = WORLD.cities[q.city].name;
        if (way === 'out' && at > -350 && at < 260) return `The line to ${name} leaves here`;
        if (way === 'in' && at > -260 && at < 250) return `The line from ${name} joins here`;
      }
    return '';
  }
  /* what stands on the line, for the overhead line's supports (js/wires.js) */
  const units = p => (p.o && p.o.cuts ? p.o.cuts.flatMap(q => (q.units ? [q.units[0]] : [])) : []);

  return { SIGNAL, of, bearing, plan, trim, near, update, drop, text, shown, units, LEN: F.LEN };
})();
