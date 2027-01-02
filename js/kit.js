'use strict';
/* The kit: one writer of geometry and one material for everything that is modelled (rolling stock now; stations,
   infrastructure and the land kit later). Nothing is loaded: a model is code, and the same code gives the same model.

   A builder opens the writer (`KIT.open`), writes parts in the frame on top of the stack (`KIT.at`), and closes it into
   a **template** (`KIT.close`). A template is the geometry without its paint: every vertex has a place, a normal, a
   `kit` = (kind + 16 · bone, a, b, c) and either a colour of its own or a **livery slot** ('body', 'band', 'roof'…).
   `KIT.mesh(template, livery)` gives a mesh: its geometry shares the template's buffers and brings only the colours
   (one small buffer per livery, cached) — so a model is made once, a livery costs a colour buffer, a mesh nothing.

   - **kind** (`KIND`): what a face is made of; the one material (`KIT.material`) shades them all — painted steel (with
     ribs, grime, dust low down), bare metal, glass (the sky by day, lit by night, each window its own), sleepers drawn on a flat face (`ties`), lamps
     (emissive: lamps are not lights), black rubber, wheels (their faces turn in the shader), clocks' dials (their
     hands too: they show the time it is there, `U.clock`).
   - **bone**: what moves. A part written inside `KIT.rig(bone, …)` follows that bone: a rigid transform about the
     bone's pivot, set per mesh (`KIT.pose`) and applied in the vertex shader — doors, pantographs, loads take no draw
     call of their own and no geometry is rewritten. ≤ 16 bones a model (bone 0 stands still).
   - per mesh (`userData`): `kitA` = (metres run — the wheels turn by it, the cab's light 0–1 (over 1: floodlit; under 0: a parked car, its lamps out), how clean of the line's dust it stays
     0–1 (what does not run on the rails: a bridge's pier is not dusted like a bogie), a seed for its
     windows), `kitL` = (front white, front red, rear white, rear red lamps, 0–1), `kitB` = the bones' matrices.

   Frame of a model: metres, +Y up; vehicles +X the front, origin at the centre on the rail top. Faces are wound
   outward (the material is one-sided; a test checks). No Math.random. */

const KIND = { paint: 0, metal: 1, glass: 2, lamp: 3, dark: 4, wheel: 5, lattice: 6, crop: 7, dial: 8 };
/* what a pane of glass is (kit.b): a saloon window (lit by night, each by its own chance, people and seats inside), a
   cab (dark by night but for the glow of its desk), frosted (a lavatory), dark (an engine room), a doorway (what is
   seen when a door is open: dark by day; by night the vestibule under its one lamp, not a lit panel), a vestibule's
   window (in the door: dimly lit by night), bright (a saloon that is always lit by night: a dining car), a room (a
   building's window: lit by night by its own chance — fewer of them than a train's —, warm, or the blue of a screen
   here and there; nobody to be seen in it) */
const GLASS = { saloon: 0, cab: 1, frosted: 2, dark: 3, doorway: 4, vestibule: 5, bright: 6, room: 7 };
/* what switches a lamp (kit.a): the night, or one of the vehicle's own — white and red at its front end (fw, fr), white
   and red at its rear end (rw, rr): a locomotive shows white ahead and a train red behind, whichever way a vehicle is
   turned in it */
const LAMP = { night: 0, fw: 1, fr: 2, rw: 3, rr: 4 };
/* which way a ribbed face's ribs repeat (kit.b; kit.a their pitch in metres, kit.c how deep they look) */
const RIB = { y: 0, x: 1, z: 2 };
/* what a face of open ironwork is drawn with (kit.b; kit.a the panels' size in metres, kit.c a bar's width as a share
   of it): crossed diagonals alone, with rails across, with rails and posts (a truss's panels), or rails and posts
   alone (a frame) */
const LATTICE = { x: 0, rails: 1, panel: 2, grid: 3 };

const KIT = (() => {
  const NB = 16; // bones a mesh
  const BONE = 16; // kit.x = kind + BONE · bone
  const WELD = 2000; // places are welded to 1 / WELD m
  const TAU = Math.PI * 2;
  let W = null;
  const _a = new THREE.Vector3(),
    _b = new THREE.Vector3(),
    _m = new THREE.Matrix4(),
    _l = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _e = new THREE.Euler(),
    _c = new THREE.Color();

  /* ---------- small vector helpers on [x, y, z] ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function unit(a) {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : null;
  }
  const faceN = (a, b, c) => unit(cross(sub(b, a), sub(c, a)));
  const TINY = 1e-8; // m²: a triangle smaller than this is not written
  const area = (a, b, c) => Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;

  /* ---------- the writer ---------- */
  function open(seed = 1) {
    W = {
      P: [],
      N: [],
      K: [],
      C: [],
      S: [],
      H: [],
      m: new THREE.Matrix4(),
      nm: new THREE.Matrix3(),
      flip: false,
      stack: [],
      slots: [''],
      smokes: [],
      bones: [{ name: 'root', pivot: [0, 0, 0], parent: -1 }],
      bone: 0,
      col: { slot: 0, rgb: [255, 255, 255], shade: 1 },
      k: [0, 0, 0, 0],
      cut: false,
      rnd: seeded(seed),
    };
    return API;
  }
  const INKS = new Map();
  /* the colour and the kind of what is written next. `col`: a hex number or '#rrggbb' — its own colour — or a livery
     slot's name, with a shade if wanted: 'body', 'body*0.8' */
  function ink(col, kind = KIND.paint, a = 0, b = 0, c = 0) {
    let k = INKS.get(col);
    if (!k) {
      if (typeof col === 'number') k = { name: '', rgb: [(col >> 16) & 255, (col >> 8) & 255, col & 255], shade: 1 };
      else if (col[0] === '#') {
        const n = parseInt(col.slice(1), 16);
        k = { name: '', rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], shade: 1 };
      } else {
        const [name, sh] = col.split('*');
        k = { name, rgb: [255, 0, 255], shade: sh ? +sh : 1 };
      }
      INKS.set(col, k);
    }
    let slot = 0;
    if (k.name) {
      slot = W.slots.indexOf(k.name);
      if (slot < 0) slot = W.slots.push(k.name) - 1;
    }
    W.col = { slot, rgb: k.rgb, shade: k.shade };
    W.k = [kind, a, b, c];
    if (kind === KIND.lattice) W.cut = true;
    return API;
  }
  /* a colour of its own, darker or lighter */
  function shade(hex, f) {
    const c = n => Math.max(0, Math.min(255, Math.round(n * f)));
    return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255);
  }
  /* the kind alone (the colour stays) */
  function kind(kind, a = 0, b = 0, c = 0) {
    W.k = [kind, a, b, c];
    if (kind === KIND.lattice) W.cut = true;
    return API;
  }
  /* painted, ribbed: ribs `pitch` m apart repeating along `axis` (RIB), `depth` 0–1 */
  function ribs(col, pitch, axis = RIB.y, depth = 0.6) {
    return ink(col, KIND.paint, pitch, axis, depth);
  }
  /* what grows in a field, on the plain top and sides of a box: rows `pitch` m apart that run along z, `deep` m from
     their crowns to the earth between them, `ragged` 0–1 how uneven they are. No geometry: the pixels look for the
     point where the eye's ray meets the rows (see `relief` in `material`), so that rows hide one another, open and
     close as one passes and are lit from the sun's side. pitch 0: no rows, tufts alone (a meadow) */
  function crop(col, pitch, deep, ragged = 0.5) {
    return ink(col, KIND.crop, pitch, deep, ragged);
  }
  /* open ironwork (a lattice tower, a truss, a gasholder's frame) drawn on a plain face: bars in the colour, nothing
     between them — one sees through. Panels `pitch` m a side, laid out in the model's own frame (across a wall and
     up it; on a deck along x and z), a bar `bar` of a panel wide, `mode` a LATTICE. A model with such a face is
     drawn with the kit's second material (the same one, with holes): see `material` */
  function lattice(col, pitch, bar = 0.12, mode = LATTICE.x) {
    return ink(col, KIND.lattice, pitch, mode, bar);
  }
  /* a roadway along the model's x, `hw` its half-width about z = 0: paint that traffic keeps clear — snow stays on
     it only along its edges and in patches (kit.c = hw / 16, with no ribs) */
  function road(col, hw = 3.4) {
    return ink(col, KIND.paint, 0, 0, hw / 16);
  }
  /* foliage: paint that the material covers with leaves' clumps (kit.c = 0.9, with no ribs) */
  function leaf(col) {
    return ink(col, KIND.paint, 0, 0, 0.9);
  }
  /* a track's bed of ballast: in winter the snow lies on it as on every track there is (`trackSnow`; kit.b = 3, no
     ribs) */
  function ballast(col) {
    return ink(col, KIND.paint, 0, 3, 0);
  }
  /* the ground a landmark stands on, a part of its model: no floodlight falls on it (kit.b = −1, no ribs) */
  function ground(col) {
    return ink(col, KIND.paint, 0, -1, 0);
  }
  /* sleepers drawn on a flat face (a track far from the camera: one quad a length of it, not a box a sleeper): the
     colour is the sleepers', ballast between them; `angle` the way the track runs in the model's frame (from +x
     toward +z), `pitch` m from sleeper to sleeper */
  function ties(col, angle = 0, pitch = 0.6) {
    return ink(col, KIND.paint, pitch, 10 + angle, 1);
  }
  /* glass: each pane written after this gets a number of its own (its chance to be lit) from the model's stream */
  function glass(mode = GLASS.saloon, sill = 0, col = 0x101c24) {
    return ink(col, KIND.glass, W.rnd(), mode, wy(sill));
  }
  function lampInk(col, channel = LAMP.night, gain = 1) {
    return ink(col, KIND.lamp, channel, 0, gain);
  }
  /* a clock's dial on a wall, r its radius: the hours' marks and the hands are drawn by the material, by the time it
     is (`U.clock`) — dark ones on a pale face, golden ones on a dark face. Every corner knows its place on the dial (kit.a, b:
     −1 … 1, to the right as it is looked at, and up); `gain`: how brightly it is lit by night (kit.c) */
  function dial(x, y, r, off = 0, o = {}) {
    ink(o.face ?? 0xf2f0e6, KIND.dial);
    W.dial = [x, y, r, o.gain ?? 0.5];
    return circ(x, y, r, off, o.n ?? 16);
  }
  /* a wheel's ink: its centre (in the frame on top) and radius go with every vertex, so its face can turn */
  function wheelInk(col, cx, cy, r, spokes = 0) {
    _a.set(cx, cy, 0).applyMatrix4(W.m);
    return ink(col, KIND.wheel, _a.x, _a.y, r + 16 * spokes);
  }
  /* smoke comes out here (in the frame on top): `kind` of js/smoke.js, w: how wide the opening is (m) */
  function smoke(x, y, z, kind = 'hearth', w = 0.4) {
    W.smokes.push({ p: _a.set(x, y, z).applyMatrix4(W.m).toArray(), kind, w });
    return API;
  }
  /* the model's height of a height in the frame on top (a window's sill, for the shader) */
  function wy(y) {
    return _a.set(0, y, 0).applyMatrix4(W.m).y;
  }

  /* a bone: a part that moves about `pivot` (in the frame on top), following `parent` (a bone's index) if given */
  function bone(name, pivot = [0, 0, 0], parent = -1) {
    if (W.bones.length >= NB) throw new Error('too many bones: ' + name);
    _a.set(pivot[0], pivot[1], pivot[2]).applyMatrix4(W.m);
    return W.bones.push({ name, pivot: [_a.x, _a.y, _a.z], parent }) - 1;
  }
  /* what `fn` writes follows bone `b` */
  function rig(b, fn) {
    const was = W.bone;
    W.bone = b;
    fn();
    W.bone = was;
    return API;
  }

  /* write `fn`'s parts in a frame of their own: a Matrix4, or [x, y, z, ry, rz, rx, s] */
  function at(m, fn) {
    W.stack.push([W.m.clone(), W.flip]);
    W.m.multiply(m.isMatrix4 ? m : frame(...m));
    W.nm.getNormalMatrix(W.m);
    W.flip = W.m.determinant() < 0;
    fn();
    [W.m, W.flip] = W.stack.pop();
    W.nm.getNormalMatrix(W.m);
    return API;
  }
  function frame(x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0, s = 1) {
    return new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YZX')),
      new THREE.Vector3(s, s, s)
    );
  }
  /* both sides: fn(1) as it is, fn(−1) mirrored in z (the winding is kept right) */
  function sym(fn) {
    fn(1);
    return at(new THREE.Matrix4().makeScale(1, 1, -1), () => fn(-1));
  }
  /* a wall's own plane: x along the model, y up, z out of the wall. `s` = 1: the wall at z = +hw; −1: at z = −hw,
     mirrored (the same x on both sides) */
  function side(s, hw, fn) {
    return at(new THREE.Matrix4().makeScale(1, 1, s).setPosition(0, 0, s * hw), fn);
  }
  /* an end's plane: x across (to the right as seen from outside), y up, z out. `s` = 1: the front, at x = +X0 */
  function end(s, x0, fn) {
    return at(frame(s * x0, 0, 0, (s * Math.PI) / 2), fn);
  }

  function v(p, n) {
    _a.set(p[0], p[1], p[2]).applyMatrix4(W.m);
    _b.set(n[0], n[1], n[2]).applyMatrix3(W.nm).normalize();
    W.P.push(_a.x, _a.y, _a.z);
    W.N.push(_b.x, _b.y, _b.z);
    if (W.k[0] === KIND.dial) {
      // (on a wall written mirrored a dial is not)
      const d = W.dial;
      W.K.push(W.k[0] + BONE * W.bone, ((p[0] - d[0]) / d[2]) * (W.flip ? -1 : 1), (p[1] - d[1]) / d[2], d[3]);
    } else W.K.push(W.k[0] + BONE * W.bone, W.k[1], W.k[2], W.k[3]);
    W.C.push(W.col.rgb[0], W.col.rgb[1], W.col.rgb[2]);
    W.S.push(W.col.slot);
    W.H.push(W.col.shade);
  }
  /* one triangle, places and normals; counter-clockwise seen from outside */
  function emit(a, na, b, nb, c, nc) {
    v(a, na);
    if (W.flip) {
      v(c, nc);
      v(b, nb);
    } else {
      v(b, nb);
      v(c, nc);
    }
  }
  function tri(a, b, c) {
    const n = faceN(a, b, c);
    if (n && area(a, b, c) > TINY) emit(a, n, b, n, c, n);
    return API;
  }
  /* a flat quad a b c d round its edge, counter-clockwise seen from outside */
  function quad(a, b, c, d) {
    const n1 = faceN(a, b, c),
      n2 = faceN(a, c, d),
      n = n1 || n2;
    // (a quad that closes to a point at one corner is one triangle)
    if (n1 && area(a, b, c) > TINY) emit(a, n, b, n, c, n);
    if (n2 && area(a, c, d) > TINY) emit(a, n, c, n, d, n);
    return API;
  }
  /* a flat quad that faces `out`, whatever order its corners come in */
  function quadO(a, b, c, d, out) {
    const n = faceN(a, b, c) || faceN(a, c, d);
    if (!n) return API;
    return dot(n, out) < 0 ? quad(a, d, c, b) : quad(a, b, c, d);
  }
  /* a triangle of points with normals of their own ({ p, n }), wound to agree with them */
  function sm(a, b, c) {
    const f = faceN(a.p, b.p, c.p);
    if (!f || area(a.p, b.p, c.p) <= TINY) return API;
    if (dot(f, add(add(a.n, b.n), c.n)) < 0) emit(a.p, a.n, c.p, c.n, b.p, b.n);
    else emit(a.p, a.n, b.p, b.n, c.p, c.n);
    return API;
  }

  /* a box by its middle and size. o.t = [tx, tz]: the top drawn in by that much each way; o.skip: faces left out
     ('+y-y': a part that stands on another keeps no bottom only if nothing can see or light it from below) */
  function box(x, y, z, w, h, d, o = {}) {
    const [tx, tz] = o.t || [0, 0],
      X = w / 2,
      Y = h / 2,
      Z = d / 2,
      sk = o.skip || '',
      p = (sx, sy, sz) => [x + sx * (X - (sy > 0 ? tx : 0)), y + sy * Y, z + sz * (Z - (sy > 0 ? tz : 0))];
    if (!sk.includes('+x')) quad(p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1));
    if (!sk.includes('-x')) quad(p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), p(-1, -1, -1));
    if (!sk.includes('+y')) quad(p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1));
    if (!sk.includes('-y')) quad(p(-1, -1, 1), p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1));
    if (!sk.includes('+z')) quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1));
    if (!sk.includes('-z')) quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
    return API;
  }
  /* a box by its extents */
  function slab(x0, x1, y0, y1, z0, z1, o) {
    return box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, o);
  }
  /* a round bar from a to b: radii r0, r1, n sides, smooth; `caps` closes its ends */
  function cyl(a, b, r0, r1 = r0, n = 10, caps = true) {
    const ax = unit(sub(b, a));
    if (!ax) return API;
    const L = Math.hypot(...sub(b, a)),
      e1 = unit(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      e2 = cross(ax, e1),
      sl = (r0 - r1) / L,
      ring = (c, r, i) => {
        const t = (i / n) * TAU,
          d = add(mul(e1, Math.cos(t)), mul(e2, Math.sin(t)));
        return { p: add(c, mul(d, r)), n: unit(add(d, mul(ax, sl))) };
      },
      back = mul(ax, -1);
    for (let i = 0; i < n; i++) {
      const p0 = ring(a, r0, i),
        p1 = ring(a, r0, i + 1),
        q0 = ring(b, r1, i),
        q1 = ring(b, r1, i + 1);
      sm(p0, q0, q1);
      sm(p0, q1, p1);
      if (caps && r0 > 0) emitO(a, p1.p, p0.p, back);
      if (caps && r1 > 0) emitO(b, q0.p, q1.p, ax);
    }
    return API;
  }
  /* a flat triangle that faces `out` */
  function emitO(a, b, c, out) {
    const n = faceN(a, b, c);
    if (!n || area(a, b, c) <= TINY) return;
    if (dot(n, out) < 0) emit(a, out, c, out, b, out);
    else emit(a, out, b, out, c, out);
  }
  /* a bar bent through points (a handrail, a pipe, a stay) */
  function tube(pts, r, n = 5) {
    for (let i = 0; i < pts.length - 1; i++) cyl(pts[i], pts[i + 1], r, r, n, true);
    return API;
  }

  /* a skin over a grid of points g[i][j] (i along, j across): smooth where neighbouring faces agree within
     `o.crease` degrees (default 40), an edge where they do not. o.closed: j wraps round. o.out: a direction its
     outside faces, roughly (a closed skin finds its outside itself). o.cell(i, j): called before each cell — set the
     ink there (a window in a nose, a band round a body); return false to leave the cell out. */
  function surf(g, o = {}) {
    const ni = g.length,
      nj = g[0].length,
      cj = o.closed ? nj : nj - 1,
      cr = Math.cos(((o.crease ?? 40) * Math.PI) / 180),
      J = j => (o.closed ? (j + nj) % nj : j),
      F = [];
    for (let i = 0; i < ni - 1; i++) {
      F.push([]);
      for (let j = 0; j < cj; j++) {
        const a = g[i][j],
          b = g[i + 1][j],
          c = g[i + 1][J(j + 1)],
          d = g[i][J(j + 1)];
        F[i].push(unit(cross(sub(c, a), sub(d, b))));
      }
    }
    // which way is out
    let s = 0;
    if (o.out) {
      for (const r of F) for (const n of r) if (n) s += dot(n, o.out);
    } else if (o.closed) {
      for (let i = 0; i < ni - 1; i++) {
        let mid = [0, 0, 0];
        for (const p of g[i]) mid = add(mid, mul(p, 1 / nj));
        for (let j = 0; j < cj; j++) if (F[i][j]) s += dot(F[i][j], sub(mix3(g[i][j], g[i + 1][J(j + 1)], 0.5), mid));
      }
    }
    const sg = s < 0 ? -1 : 1;
    // a corner's normal in a cell: the faces round that corner that agree with the cell's
    const nrm = (i, j, ci, cjj) => {
      const f = F[ci][cjj];
      let n = [0, 0, 0];
      for (const di of [-1, 0])
        for (const dj of [-1, 0]) {
          const ii = i + di;
          let jj = j + dj;
          if (ii < 0 || ii >= ni - 1) continue;
          if (o.closed) jj = (jj + cj) % cj;
          else if (jj < 0 || jj >= cj) continue;
          const q = F[ii][jj];
          if (q && dot(q, f) >= cr) n = add(n, q);
        }
      return mul(unit(n) || f, sg);
    };
    for (let i = 0; i < ni - 1; i++)
      for (let j = 0; j < cj; j++) {
        if (!F[i][j]) continue;
        if (o.cell && o.cell(i, j) === false) continue;
        const j1 = J(j + 1),
          a = { p: g[i][j], n: nrm(i, j, i, j) },
          b = { p: g[i + 1][j], n: nrm(i + 1, j, i, j) },
          c = { p: g[i + 1][j1], n: nrm(i + 1, j + 1, i, j) },
          d = { p: g[i][j1], n: nrm(i, j + 1, i, j) };
        sm(a, b, c);
        sm(a, c, d);
      }
    return API;
  }
  /* a shape turned round the frame's x axis: pts [[x, r], …]; n sides. A tank, a boiler, a dome, a lamp's housing. */
  function lathe(pts, n = 12, o = {}) {
    const g = pts.map(([x, r]) =>
      Array.from({ length: n }, (_, j) => [x, r * Math.cos((j / n) * TAU), r * Math.sin((j / n) * TAU)])
    );
    return surf(g, { closed: true, crease: o.crease ?? 50, cell: o.cell });
  }
  /* a flat polygon (points in space, convex or star-shaped round its middle) that faces `out` */
  function cap(pts, out) {
    let mid = [0, 0, 0];
    for (const p of pts) mid = add(mid, mul(p, 1 / pts.length));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        n = faceN(mid, a, b);
      if (!n || area(mid, a, b) <= TINY) continue;
      if (dot(n, out) < 0) emit(mid, mul(n, -1), b, mul(n, -1), a, mul(n, -1));
      else emit(mid, n, a, n, b, n);
    }
    return API;
  }
  /* the end of a body whose ring is the same left and right (point j mirrors point n − 1 − j): strips across, level
     by level, so a raked windscreen stays a plane. `cols`: where each strip is cut across (0 … 1); o.cell(k, c) as in
     `surf`. */
  function capSym(ring, out, cols = [0, 1], o = {}) {
    const n = ring.length;
    for (let k = 0; k < Math.floor(n / 2); k++) {
      const l0 = ring[k],
        r0 = ring[n - 1 - k],
        l1 = ring[k + 1],
        r1 = ring[n - 2 - k];
      if (k + 1 > n - 2 - k) break;
      for (let c = 0; c < cols.length - 1; c++) {
        if (o.cell && o.cell(k, c) === false) continue;
        quadO(mix3(l0, r0, cols[c]), mix3(l0, r0, cols[c + 1]), mix3(l1, r1, cols[c + 1]), mix3(l1, r1, cols[c]), out);
      }
    }
    return API;
  }
  /* a shape [[y, z], …] drawn out along x from x0 to x1, its ends closed (o.caps === false: left open). Edges are
     hard unless o.crease says otherwise. A beam, a sill, a platform's edge. */
  function prism(shape, x0, x1, o = {}) {
    const g = [x0, x1].map(x => shape.map(([y, z]) => [x, y, z]));
    surf(g, { closed: true, crease: o.crease ?? 1, cell: o.cell });
    if (o.caps !== false) {
      cap(g[0], [-1, 0, 0]);
      cap(g[1], [1, 0, 0]);
    }
    return API;
  }
  /* an outline [[x, y], …] drawn out along z from z0 to z1, its faces closed: a bogie's side frame, a bracket */
  function plate(outline, z0, z1) {
    const g = [z0, z1].map(z => outline.map(([x, y]) => [x, y, z]));
    surf(g, { closed: true, crease: 1 });
    cap(g[0], [0, 0, -1]);
    return cap(g[1], [0, 0, 1]);
  }
  /* a body drawn through rings: stations [{ x, ring: [[y, z], …] }] (or rings of points in space: `pts`), every ring
     the same count. o.caps: 'both' | 'front' | 'back' | none; the rest as `surf`. */
  function loft(st, o = {}) {
    const g = st.map(s => s.pts || s.ring.map(([y, z]) => [s.x, y, z]));
    surf(g, { closed: true, crease: o.crease ?? 40, cell: o.cell });
    if (o.caps === 'both' || o.caps === 'back') cap(g[0], sub(g[0][0], g[1][0]));
    if (o.caps === 'both' || o.caps === 'front') cap(g[g.length - 1], sub(g[g.length - 1][0], g[g.length - 2][0]));
    return API;
  }
  /* the cross-section of a body, as a ring [[y, z], …] from the bottom of the left side (−z), up it, over the roof
     and down the right side — the same left and right (see `capSym`):
     hw half-width, y0 the bottom, y1 the cantrail (where the roof starts), y2 the roof's top; `ys` more heights up the
     side (band edges: a cell row each), `n` the roof's segments over half of it, `tumble` how much narrower the bottom
     is each side, `flat` the half-width of a flat middle of the roof, `pow` the roof's fullness (2: an ellipse). */
  function section(o) {
    const { hw, y0, y1, y2, ys = [], n = 5, tumble = 0, flat = 0, pow = 2 } = o,
      left = [],
      hs = [y0, ...ys.filter(y => y > y0 && y < y1).sort((a, b) => a - b), y1],
      yt = o.tumbleY ?? y0 + (y1 - y0) * 0.35;
    for (const y of hs) left.push([y, -(hw - tumble * clamp((yt - y) / (yt - y0), 0, 1))]);
    for (let i = 1; i <= n; i++) {
      const t = (i / n) * (Math.PI / 2),
        z = flat + (hw - flat) * Math.pow(Math.cos(t), 2 / pow),
        y = y1 + (y2 - y1) * Math.pow(Math.sin(t), 2 / pow);
      if (i < n || flat > 0) left.push([y, -z]);
    }
    const ring = [...left];
    if (!(flat > 0)) ring.push([y2, 0]);
    for (let i = left.length - 1; i >= 0; i--) ring.push([left[i][0], -left[i][1]]);
    /* what cell j of a skin over this ring is: the k-th band of a side (from the bottom), the roof or the floor */
    const ns = hs.length - 1,
      nr = ring.length;
    ring.sides = ns;
    ring.zone = j => (j < ns ? j : j === nr - 1 ? 'floor' : j >= nr - 1 - ns ? nr - 2 - j : 'roof');
    /* the roof's height over z */
    ring.roofY = z =>
      Math.abs(z) <= flat
        ? y2
        : y1 + (y2 - y1) * Math.pow(Math.max(0, 1 - Math.pow((Math.abs(z) - flat) / (hw - flat), pow)), 1 / pow);
    return ring;
  }

  /* ---------- flat things on a wall (in a `side` / `end` frame: x along, y up, z out) ---------- */
  function rect(x0, y0, x1, y1, off = 0) {
    return quad([x0, y0, off], [x1, y0, off], [x1, y1, off], [x0, y1, off]);
  }
  /* a convex outline [[x, y], …], counter-clockwise */
  function poly(pts, off = 0) {
    for (let i = 1; i < pts.length - 1; i++)
      tri([pts[0][0], pts[0][1], off], [pts[i][0], pts[i][1], off], [pts[i + 1][0], pts[i + 1][1], off]);
    return API;
  }
  function rrect(x0, y0, x1, y1, r, off = 0, n = 2) {
    if (!(r > 0)) return rect(x0, y0, x1, y1, off);
    const pts = [],
      cs = [
        [x1 - r, y0 + r, -Math.PI / 2],
        [x1 - r, y1 - r, 0],
        [x0 + r, y1 - r, Math.PI / 2],
        [x0 + r, y0 + r, Math.PI],
      ];
    for (const [cx, cy, a0] of cs)
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((i / n) * Math.PI) / 2;
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    return poly(pts, off);
  }
  function circ(x, y, r, off = 0, n = 10) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
    return poly(pts, off);
  }
  /* a window on a wall: its frame (o.frame: an ink, or none), then the pane. o.mode (GLASS), o.r rounded corners,
     o.fw the frame's width, o.off how far it stands out of the wall. The ink is left as the pane's. */
  function pane(x0, y0, x1, y1, o = {}) {
    const fw = o.fw ?? 0.04,
      off = o.off ?? 0.012,
      r = o.r || 0;
    if (o.frame) {
      ink(o.frame, o.frameKind ?? KIND.paint);
      rrect(x0 - fw, y0 - fw, x1 + fw, y1 + fw, r ? r + fw : 0, off);
    }
    glass(o.mode ?? GLASS.saloon, y0, o.tint);
    return rrect(x0, y0, x1, y1, r, off + 0.008);
  }
  /* a round lamp on a wall: a dark bezel and its lens */
  function lamp(x, y, r, col, channel = LAMP.night, gain = 1, off = 0.02) {
    ink(0x1b1d20, KIND.dark);
    circ(x, y, r * 1.28, off, 10);
    lampInk(col, channel, gain);
    return circ(x, y, r, off + 0.01, 10);
  }
  /* stencilled lettering too small to read: a few pale bars of different lengths */
  function greek(x0, y0, w, h, rows, off = 0.012) {
    const rh = h / (rows * 1.7);
    for (let i = 0; i < rows; i++) {
      const y = y0 + h - (i * 1.7 + 1) * rh,
        l = w * (0.45 + 0.55 * W.rnd()),
        s = (w - l) * W.rnd() * 0.3;
      rect(x0 + s, y, x0 + s + l, y + rh, off);
    }
    return API;
  }

  /* ---------- templates, geometries, meshes ---------- */
  /* close the writer: weld what is the same, keep what the paint needs. What a vertex is, is a row of F whole numbers,
     looked for in a table by their hash (as a string of them it took most of the time a model takes) */
  function close() {
    const n = W.P.length / 3,
      F = 12,
      idx = new Uint32Array(n),
      keep = [];
    let cap = 1024;
    while (cap < n * 2) cap *= 2;
    const mask = cap - 1,
      tab = new Int32Array(cap).fill(-1),
      R = new Int32Array(n * F), // (the kept ones' rows, one after another)
      P = W.P,
      N = W.N,
      K = W.K,
      C = W.C,
      S = W.S,
      H = W.H;
    let kn = 0;
    for (let i = 0; i < n; i++) {
      const o = kn * F,
        p = i * 3,
        q = i * 4;
      R[o] = Math.round(P[p] * WELD);
      R[o + 1] = Math.round(P[p + 1] * WELD);
      R[o + 2] = Math.round(P[p + 2] * WELD);
      R[o + 3] = Math.round(N[p] * 400);
      R[o + 4] = Math.round(N[p + 1] * 400);
      R[o + 5] = Math.round(N[p + 2] * 400);
      R[o + 6] = K[q];
      R[o + 7] = Math.round(K[q + 1] * WELD);
      R[o + 8] = Math.round(K[q + 2] * WELD);
      R[o + 9] = Math.round(K[q + 3] * WELD);
      R[o + 10] = S[i];
      R[o + 11] = S[i] ? Math.round(H[i] * 100) : (C[p] << 16) | (C[p + 1] << 8) | C[p + 2];
      let h = 0;
      for (let j = 0; j < F; j++) h = Math.imul(h ^ R[o + j], 0x9e3779b1) ^ (h >>> 15);
      h = (h ^ (h >>> 13)) & mask;
      let k;
      for (;;) {
        k = tab[h];
        if (k < 0) {
          k = tab[h] = kn++;
          keep.push(i);
          break;
        }
        const e = k * F;
        let j = 0;
        while (j < F && R[e + j] === R[o + j]) j++;
        if (j === F) break;
        h = (h + 1) & mask;
      }
      idx[i] = k;
    }
    const m = keep.length,
      pos = new Float32Array(m * 3),
      nor = new Float32Array(m * 3),
      kit = new Float32Array(m * 4),
      lit = new Uint8Array(m * 3),
      slot = new Uint8Array(m),
      shade = new Float32Array(m),
      min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    keep.forEach((i, k) => {
      for (let c = 0; c < 3; c++) {
        pos[k * 3 + c] = W.P[i * 3 + c];
        nor[k * 3 + c] = W.N[i * 3 + c];
        lit[k * 3 + c] = W.C[i * 3 + c];
        min[c] = Math.min(min[c], W.P[i * 3 + c]);
        max[c] = Math.max(max[c], W.P[i * 3 + c]);
      }
      for (let c = 0; c < 4; c++) kit[k * 4 + c] = W.K[i * 4 + c];
      slot[k] = W.S[i];
      shade[k] = W.H[i];
    });
    const t = {
      attr: {
        position: new THREE.BufferAttribute(pos, 3),
        normal: new THREE.BufferAttribute(nor, 3),
        kit: new THREE.BufferAttribute(kit, 4),
      },
      index: new THREE.BufferAttribute(m > 65535 ? idx : new Uint16Array(idx), 1),
      lit,
      slot,
      shade,
      slots: W.slots,
      bones: W.bones,
      cut: W.cut,
      smokes: W.smokes,
      tris: n / 3,
      verts: m,
      min,
      max,
      geos: new Map(),
    };
    W = null;
    return t;
  }
  const hex3 = c => {
    const n = typeof c === 'number' ? c : parseInt(String(c).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  /* a template's own buffers under a colour buffer */
  function shell(t, c) {
    const g = new THREE.BufferGeometry();
    g.setIndex(t.index);
    for (const k in t.attr) g.setAttribute(k, t.attr[k]);
    g.setAttribute('kitc', new THREE.BufferAttribute(c, 4, true));
    // (bones move parts out of the still model's bounds: a pantograph up, a door open)
    g.boundingSphere = new THREE.Sphere(
      new THREE.Vector3((t.min[0] + t.max[0]) / 2, (t.min[1] + t.max[1]) / 2, (t.min[2] + t.max[2]) / 2),
      Math.hypot(t.max[0] - t.min[0], t.max[1] - t.min[1], t.max[2] - t.min[2]) / 2 + 2.5
    );
    return g;
  }
  /* a template in a livery ({ slot: colour }): the template's buffers and a colour buffer of its own; cached */
  function geometry(t, livery = {}) {
    const cols = t.slots.map(s => (s ? hex3(livery[s] ?? 0xff00ff) : null)),
      key = cols.map(c => (c ? c.join('.') : '')).join('|');
    let g = t.geos.get(key);
    if (g) return g;
    const c = new Uint8Array(t.verts * 4);
    for (let i = 0; i < t.verts; i++) {
      const s = cols[t.slot[i]];
      for (let k = 0; k < 3; k++) c[i * 4 + k] = s ? Math.min(255, Math.round(s[k] * t.shade[i])) : t.lit[i * 3 + k];
      c[i * 4 + 3] = 255;
    }
    g = shell(t, c);
    t.geos.set(key, g);
    return g;
  }
  /* Many liveries in one draw. The colour buffer of a `mixed` geometry says which slot a point is painted in (its
     fourth number: SLOTS × the slot; a colour of its own has 255 there) and how shaded it is there; what the slots
     are painted with is a row of a small texture, one for every set of colours there is (`PALS`: as many as the
     register has liveries at the most, they are never dropped). An instanced mesh's things stand sorted by livery:
     `kitM` has the numbers of the first of each, `kitR` their rows, LIVERIES at the most */
  const LIVERIES = 16,
    SLOTS = 20,
    SHADE = 200, // (a shade of 1; they go up to 1.1)
    PALS = { W: 8, H: 1024, rows: new Map(), tex: null };
  function palette(t, livery) {
    const cols = t.slots.map(s => (s ? hex3(livery[s] ?? 0xff00ff) : [0, 0, 0])),
      key = cols.join('|');
    let r = PALS.rows.get(key);
    if (r !== undefined) return r;
    r = Math.min(PALS.rows.size, PALS.H - 1);
    PALS.rows.set(key, r);
    pals();
    cols.slice(0, PALS.W).forEach((c, i) => PALS.tex.image.data.set([...c, 255], (r * PALS.W + i) * 4));
    PALS.tex.needsUpdate = true;
    return r;
  }
  function pals() {
    return (PALS.tex ||= Object.assign(
      new THREE.DataTexture(new Uint8Array(PALS.W * PALS.H * 4), PALS.W, PALS.H, THREE.RGBAFormat),
      { needsUpdate: true }
    ));
  }
  function mixed(t) {
    let g = t.geos.get('mixed');
    if (g) return g;
    const c = new Uint8Array(t.verts * 4);
    for (let i = 0; i < t.verts; i++)
      if (t.slots[t.slot[i]]) c.set([Math.round(t.shade[i] * SHADE), 0, 0, t.slot[i] * SLOTS], i * 4);
      else c.set([t.lit[i * 3], t.lit[i * 3 + 1], t.lit[i * 3 + 2], 255], i * 4);
    g = shell(t, c);
    t.geos.set('mixed', g);
    return g;
  }
  let MAT = null,
    MATC = null;
  /* a template's material: the one — or, for a model with open ironwork, the one with holes */
  const matOf = t => (t.cut ? (MATC ||= material({ cut: true })) : (MAT ||= material()));
  function mesh(t, livery, seed = 0) {
    const m = new THREE.Mesh(geometry(t, livery), matOf(t));
    m.castShadow = m.receiveShadow = true;
    m.userData.kitA = new THREE.Vector4(0, 0, 0, seed);
    m.userData.kitL = new THREE.Vector4(0, 0, 0, 0);
    m.userData.kitM = ONE.M;
    m.userData.kitR = ONE.R;
    m.userData.kitB = bonesOf();
    m.userData.tpl = t;
    m.userData.bones = t.bones.map(() => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 }));
    pose(m);
    return m;
  }
  /* `n` of a template in one draw call (a town's houses): an InstancedMesh with the same geometry and material —
     set its matrices; every instance lights its own windows (the shader adds the instance's number to the seed).
     No bones move in it, and its ribs are shaded as if it were not turned */
  function instances(t, livery, n, seed = 0) {
    return fleet(new THREE.InstancedMesh(geometry(t, livery), matOf(t), n), t, seed);
  }
  /* the same in several liveries: `parts` = [[livery, how many], …], LIVERIES of them at the most; the first of them
     are the instances 0 …, then the second's */
  function many(t, parts, seed = 0) {
    if (parts.length === 1) return instances(t, parts[0][0], parts[0][1], seed);
    const n = parts.reduce((a, p) => a + p[1], 0),
      m = fleet(new THREE.InstancedMesh(mixed(t), matOf(t), n), t, seed),
      first = new Array(16).fill(1e9),
      rows = new Array(16).fill(0);
    let at = 0;
    parts.forEach(([livery, k], i) => {
      if (i) first[i - 1] = at;
      rows[i] = palette(t, livery);
      at += k;
    });
    m.userData.kitM = new THREE.Matrix4().fromArray(first);
    m.userData.kitR = new THREE.Matrix4().fromArray(rows);
    return m;
  }
  const ONE = { M: new THREE.Matrix4().fromArray(new Array(16).fill(1e9)), R: new THREE.Matrix4() };
  function fleet(m, t, seed) {
    m.castShadow = m.receiveShadow = true;
    m.userData.kitA = new THREE.Vector4(0, 0, 1, seed);
    m.userData.kitL = new THREE.Vector4(0, 0, 0, 0);
    m.userData.kitM = ONE.M;
    m.userData.kitR = ONE.R;
    m.userData.kitB = bonesOf();
    m.userData.tpl = t;
    for (let i = 0; i < NB; i++) WM[0].identity().toArray(m.userData.kitB, i * 16);
    m.frustumCulled = false;
    return m;
  }
  /* a mesh's bones as the card gets them. `v` counts their changes (`pose`): three sends every buffer of every object
     each frame, twice for one with a shadow, though next to nothing in a town ever moves a bone — `thrift` leaves out
     what the card has already */
  const bonesOf = () => Object.assign(new Float32Array(16 * NB), { v: 0 });
  function thrift(backend) {
    const has = new WeakMap(), // a binding → [its array, `v`] as they were sent last
      send = backend.updateBinding.bind(backend),
      drop = backend.destroyUniformBuffer.bind(backend);
    backend.destroyUniformBuffer = b => {
      has.delete(b);
      drop(b);
    };
    backend.updateBinding = b => {
      const a = b.isNodeUniformBuffer ? b.buffer : null;
      if (a && a.v !== undefined) {
        const h = has.get(b);
        if (h && h[0] === a && h[1] === a.v) return;
        if (h) ((h[0] = a), (h[1] = a.v));
        else has.set(b, [a, a.v]);
      }
      send(b);
    };
  }
  /* a mesh's bones → their matrices (after changing `mesh.userData.bones[i]`: an offset, turns about the pivot, a
     scale). A bone follows its parent. */
  const WM = Array.from({ length: NB }, () => new THREE.Matrix4());
  function pose(m) {
    const t = m.userData.tpl,
      out = m.userData.kitB;
    out.v++;
    for (let i = 0; i < NB; i++) {
      const b = t.bones[i],
        s = b && m.userData.bones[i];
      if (!b) {
        WM[i].identity();
      } else {
        const p = b.pivot;
        _l.compose(
          _a.set(p[0] + s.x, p[1] + s.y, p[2] + s.z),
          _q.setFromEuler(_e.set(s.rx, s.ry, s.rz, 'YZX')),
          _b.set(s.sx, s.sy, s.sz)
        );
        _l.multiply(_m.makeTranslation(-p[0], -p[1], -p[2]));
        if (b.parent >= 0) WM[i].multiplyMatrices(WM[b.parent], _l);
        else WM[i].copy(_l);
      }
      WM[i].toArray(out, i * 16);
    }
  }
  /* free a template's geometries (a theme that is put away) */
  function free(t) {
    for (const g of t.geos.values()) g.dispose();
    t.geos.clear();
  }

  /* ---------- the material ---------- */
  const U = {};
  let NOISE = null,
    LEAF = null;
  /* the leaves (Danger Close's crowns; the user, 2026-12-22: "spotty and less flat"): overlapping domes of two sizes —
     r the great clumps' height, g the small ones', b a number a great clump — wrapped */
  function leaves() {
    const S = 256,
      rng = seeded(91),
      data = new Uint8Array(S * S * 4);
    const cells = n => Float32Array.from({ length: n * n * 3 }, () => rng());
    const domes = (P, n, u, v) => {
      const x = u * n,
        y = v * n,
        i0 = Math.floor(x),
        j0 = Math.floor(y);
      let best = 0,
        id = 0;
      for (let j = j0 - 2; j <= j0 + 2; j++)
        for (let i = i0 - 2; i <= i0 + 2; i++) {
          const k = ((((j % n) + n) % n) * n + (((i % n) + n) % n)) * 3,
            R = 0.6 + 0.55 * P[k + 2],
            d = Math.hypot(i + P[k] - x, j + P[k + 1] - y) / R,
            h = d < 1 ? Math.sqrt(1 - d * d) * (0.75 + 0.25 * P[k + 2]) : 0;
          if (h > best) {
            best = h;
            id = P[k + 2];
          }
        }
      return [best, id];
    };
    const A = cells(10),
      B = cells(28);
    for (let y = 0, k = 0; y < S; y++)
      for (let x = 0; x < S; x++, k += 4) {
        const [ha, ia] = domes(A, 10, x / S, y / S),
          [hb] = domes(B, 28, x / S, y / S);
        data[k] = 255 * ha;
        data[k + 1] = 255 * hb;
        data[k + 2] = 255 * ia;
        data[k + 3] = 255;
      }
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  function noise() {
    const n = 64,
      d = new Uint8Array(n * n * 4),
      r = seeded(77);
    for (let i = 0; i < d.length; i++) d[i] = Math.floor(r() * 256);
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  /* Grass as a low camera sees it: tufts of blades, light ones (r) and dark ones (g), 128 the mean. A picture's width is
     8 m of the ground, its height 32: at some five degrees a blade 30 cm tall covers three metres of what lies behind
     it, so it is drawn that long, its foot toward the camera (+z) */
  let TURF = null;
  function turf() {
    const n = 256,
      v = [new Float32Array(n * n), new Float32Array(n * n)],
      r = seeded(4021),
      put = (a, x, y, k) => {
        const i = Math.floor(x),
          f = x - i,
          row = ((Math.round(y) % n) + n) % n;
        a[row * n + (((i % n) + n) % n)] += k * (1 - f);
        a[row * n + ((((i + 1) % n) + n) % n)] += k * f;
      };
    for (let t = 0; t < 900; t++) {
      const x = r() * n,
        y = r() * n,
        big = 0.5 + r() * r(),
        blades = 4 + Math.floor(r() * 7);
      for (let b = 0; b < blades; b++) {
        const a = v[r() < 0.45 ? 1 : 0],
          x0 = x + (r() - 0.5) * 5 * big,
          lean = (x0 - x) * 1.6 + (r() - 0.5) * 5,
          len = (8 + r() * 16) * big,
          k = 0.35 + r() * 0.5;
        for (let s = 0; s < len; s++) put(a, x0 + lean * (s / len) ** 1.5, y - s, k * (1 - (s / len) * 0.6));
      }
    }
    const d = new Uint8Array(n * n * 4);
    v.forEach((a, c) => {
      const mean = a.reduce((p, q) => p + q, 0) / a.length;
      for (let i = 0; i < a.length; i++) d[i * 4 + c] = clamp(128 + (a[i] - mean) * 105, 0, 255);
    });
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  function uniforms() {
    const { uniform } = THREE.TSL;
    U.night = uniform(0); // 0 by day … 1 by night: windows and lamps
    U.turn = uniform(0); // rooms' lamps go on and off as it grows, as many on as off (js/main.js `lodgers`)
    U.lit = uniform(0.82); // the share of saloon windows lit by night (late at night, fewer)
    U.skyUp = uniform(new THREE.Color('#2e66b4')); // what the glass mirrors
    U.skyLow = uniform(new THREE.Color('#c4dcef'));
    U.dust = uniform(new THREE.Color('#8c7b66')); // the colour of the line's dust on whatever runs low
    U.wear = uniform(1); // how worn and dirty (0: out of the paint shop)
    U.snow = uniform(0); // 0 … 1: snow lies on what looks up
    U.white = uniform(1); // 0: there is no snow in sight, not on a mountain either (js/clime.js): nothing is reckoned for it
    U.sand = uniform(0); // 0 … 1: the open ground is sand (js/clime.js)
    U.dry = uniform(new THREE.Vector2(1e9, 1e9)); // x from … to: a tunnel (js/tube.js), no snow on the line in it
    U.clock = uniform(new THREE.Vector2(5.32, 1.05)); // what the clocks show: the hour hand's angle, the minute hand's
    U.time = uniform(0); // s: what sways, sways by it
    U.wind = uniform(1); // how hard it blows (0: nothing sways)
    U.wet = uniform(0); // 0 … 1: what looks up is wet (js/weather.js)
    U.run = uniform(0); // m the land goes past in a sixtieth of a second
    U.sun = uniform(new THREE.Vector3(0.3, 0.8, 0.5)); // toward the light that casts the shadows
    // open ironwork: how far the dither of its edge reaches — a sample's worth with four samples a pixel; 1 where
    // there is no multisampling (a low preset: the holes are then dithered whole)
    U.cut = uniform(0.25);
    // (one copy for all there is: left to themselves each of the 300 things in a frame has its own, sent to the card by
    // itself — 500 small writes a frame)
    for (const k in U) U[k].setGroup(THREE.TSL.renderGroup);
  }
  uniforms();
  /* Wet ground. `pools(P, N)` (inside a `Fn`): how much of a puddle there is at P (the scene's metres) on a face that
     looks along N, 0 … 1 — patches of some metres on what lies level, more and larger the wetter it is, the last to
     dry. (The noise repeats in whole numbers over ORIGIN.STEP: nothing jumps when the origin moves.) `share`: how much
     of level ground they take when it pours. `mirror(N, V, p)`: what of the sky wet ground sends back — a film
     everywhere, a mirror in a puddle; the lower one looks at it the more */
  function pools(P, N, share = 1) {
    const { If, float, texture, smoothstep: ss, mix } = THREE.TSL,
      p = float(0).toVar();
    If(U.wet.greaterThan(0.01), () => {
      const T = (NOISE ||= noise()),
        n = texture(T, P.xz.mul(0.004))
          .r.mul(0.68)
          .add(texture(T, P.xz.mul(0.0135)).g.mul(0.32)),
        edge = mix(float(1), float(0.78 - 0.12 * share), U.wet);
      p.assign(
        ss(edge, edge.add(0.08), n)
          .mul(ss(0.985, 0.997, N.y))
          .mul(ss(0.02, 0.25, U.wet))
          .mul(float(1).sub(U.snow))
      );
    });
    return p;
  }
  /* Thin snow lies in patches with an edge (the user, 2026-12-23: blended evenly into the green it looked like water).
     a: how much of the ground is under it, 0 … 1 → how white it is at P (the scene's metres; as in `pools` the noise
     repeats in whole numbers over ORIGIN.STEP); far off, where a patch is a pixel, the mean */
  function cover(P, a) {
    const { mix, max, float, vec2, texture, fwidth, smoothstep: ss } = THREE.TSL,
      N = (NOISE ||= noise()),
      n = texture(N, P.xz.mul(0.004))
        .r.mul(0.24)
        .add(texture(N, P.xz.mul(0.0135)).g.mul(0.3))
        .add(texture(N, P.xz.mul(0.054)).r.mul(0.2))
        // (its edge is of tufts: grass stands out of it, more the thinner it is — v=130: with a clean edge the patches
        // looked like camouflage)
        .add(texture(N, P.xz.mul(vec2(0.036, 0.0085))).b.mul(0.26)),
      edge = mix(float(0.66), float(0.3), a),
      near = max(ss(edge.sub(0.1), edge.add(0.1), n), ss(0.75, 0.92, a)).mul(ss(0.02, 0.12, a)),
      // (between the patches the ground is dusted with it)
      thin = max(near, a.mul(0.34));
    return mix(thin, a, ss(1.5, 9, fwidth(P.x)));
  }
  /* What grows and lies on open ground, as a colour over its own (c): tufts of grass (`turf`), a drier and a greener patch
     here and there, ripples where it is sand (`U.sand`). Without it the lower third of the frame was one even colour
     (v=130). P: the scene's metres, in whole numbers over ORIGIN.STEP like all of these; what is smaller than a pixel
     is left out */
  function sward(P, c) {
    const { vec2, vec3, mix, max, float, texture, fwidth, sin, dot, smoothstep: ss } = THREE.TSL,
      N = (NOISE ||= noise()),
      w = fwidth(P.x),
      fine = texture((TURF ||= turf()), P.xz.mul(vec2(1 / 8, 1 / 32))).rg.sub(0.5),
      mid = texture(N, P.xz.mul(vec2(0.0095, 0.003))),
      wide = texture(N, P.xz.mul(vec2(0.0015, 0.001))).g,
      close = ss(0.12, 0.4, w).oneMinus(),
      near = ss(0.8, 3.5, w).oneMinus(),
      lum = dot(c, vec3(0.3, 0.59, 0.11)),
      // (thicker in one place than in another)
      thick = mix(float(0.55), float(1.25), ss(0.35, 0.65, mid.g)),
      blades = fine.r.mul(0.85).sub(fine.g.mul(0.95)).mul(close).mul(thick),
      tone = blades.add(mid.r.sub(0.5).mul(0.34).mul(near)),
      // (hardly any where all is lush: there the grass is far greener than it is red)
      dry = ss(0.5, 0.74, mid.b.mul(0.55).add(wide.mul(0.45)))
        .mul(near)
        .mul(
          ss(0.25, 0.8, c.r.div(max(c.g, 0.001)))
            .mul(0.9)
            .add(0.1)
        ),
      hue = mix(c, lum.mul(vec3(1.32, 1.05, 0.62)), dry.mul(0.5)),
      // the wind's ripples, bent a little, not everywhere
      ripple = sin(
        P.x
          .mul(3.1416 * 1.1)
          .add(P.z.mul(3.1416 * 0.35))
          .add(mid.r.mul(9))
      )
        .mul(ss(0.3, 0.6, wide))
        .mul(close)
        .mul(U.sand);
    return hue.mul(
      tone
        .mul(mix(float(1), float(0.3), U.sand))
        .add(1)
        .add(ripple.mul(0.09))
    );
  }
  /* How white a track is in winter, 0 … 1 (the user, 2026-12-23: every track the same, ours among them): the trains
     blow it off — snow between the sleepers, in patches, little on them, the ballast showing through. n: the noise
     there, `sleeper` 0 … 1 */
  function trackSnow(n, sleeper) {
    const { mix, float, min, positionWorld, smoothstep: ss } = THREE.TSL,
      // (some is blown in at the portals)
      deep = ss(2, 26, min(positionWorld.x.sub(U.dry.x), U.dry.y.sub(positionWorld.x)));
    return U.snow
      .mul(mix(float(0.62), float(0.2), sleeper))
      .mul(n.mul(0.9).add(0.55))
      .mul(deep.oneMinus());
  }
  function mirror(N, V, p) {
    const { float, dot, max, mix, reflect, smoothstep: ss } = THREE.TSL,
      R = reflect(V.negate(), N),
      f = float(1)
        .sub(max(dot(N, V), 0))
        .max(0)
        .pow(4);
    return mix(U.skyLow, U.skyUp, ss(-0.05, 0.5, R.y)).mul(
      mix(
        f
          .mul(0.2)
          .mul(U.wet)
          .mul(ss(0.6, 0.98, N.y)),
        f.mul(0.6).add(0.03),
        p
      )
    );
  }
  /* o.dust: [y0, y1] — below y0 a model is as dusty as it gets, above y1 clean (vehicles: the running gear);
     o.cut: the material of a model with open ironwork (KIND.lattice) — the same, but a pixel between the bars is not
     drawn: alpha to coverage, so that far away, where a pixel holds many bars, the ironwork thins out into a veil
     instead of closing up or flickering. A second pipeline; nothing else pays for it */
  function material(o = {}) {
    const {
      Fn,
      attribute,
      varying,
      userData,
      referenceBuffer,
      vec2,
      vec3,
      vec4,
      ivec2,
      textureLoad,
      float,
      int,
      mix,
      max,
      abs,
      dot: tdot,
      fract,
      floor,
      step,
      normalize,
      reflect,
      texture,
      positionLocal,
      normalLocal,
      positionGeometry,
      positionWorld,
      instanceIndex,
      normalWorldGeometry,
      normalViewGeometry,
      cameraPosition,
      transformNormalToView,
      atan,
      length,
      sin,
      cos,
      pow,
      fwidth,
      dFdx,
      dFdy,
      log2,
      clamp: tclamp,
      If,
      Loop,
      Break,
      smoothstep: ss,
      min,
      normalWorld,
      diffuseColor,
    } = THREE.TSL;
    NOISE ||= noise();
    LEAF ||= leaves();
    const [dy0, dy1] = o.dust || [0.7, 1.7];
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.FrontSide });
    m.userData.shared = true;
    const kit = attribute('kit', 'vec4'),
      A = userData('kitA', 'vec4'),
      L = userData('kitL', 'vec4'),
      B = referenceBuffer('userData.kitB', 'mat4', NB),
      boneF = floor(kit.x.div(BONE)),
      one = x => float(1).sub(x);
    /* the bones: a rigid transform a part, in the vertex shader */
    m.positionNode = Fn(() => {
      const M = B.element(int(boneF));
      normalLocal.assign(normalize(M.mul(vec4(normalLocal, 0)).xyz.add(vec3(0, 1e-7, 0))));
      /* what grows sways in the wind (Pit Wall's plants; the user, 2026-12-22): a mesh whose `clean` is 2 — a tree —
         leans the more the higher a point is over its foot, each tree in its own time by where it stands */
      const p = M.mul(vec4(positionLocal, 1)).xyz,
        a = U.time.mul(1.3).add(p.x.mul(0.11)).add(p.z.mul(0.07)),
        k = max(positionGeometry.y, 0).mul(U.wind.mul(0.022)).mul(step(1.5, A.z));
      return p.add(vec3(sin(a).mul(k), 0, sin(a.mul(0.83).add(1)).mul(k)));
    })();
    // sRGB bytes → linear, once a vertex
    const ink = Fn(() => {
        const q = attribute('kitc', 'vec4'),
          c = q.rgb.toVar();
        // (a slot of an instance's own livery: `many`)
        If(q.a.lessThan(0.9), () => {
          const M = userData('kitM', 'mat4'),
            R = userData('kitR', 'mat4'),
            i = vec4(float(instanceIndex).add(0.5)),
            k = int(
              tdot(step(M.element(0), i), vec4(1))
                .add(tdot(step(M.element(1), i), vec4(1)))
                .add(tdot(step(M.element(2), i), vec4(1)))
                .add(tdot(step(M.element(3), i), vec4(1)))
                .add(0.5)
            ).toVar(),
            row = R.element(k.div(4)).element(k.mod(4)),
            slot = q.a.mul(255 / SLOTS).add(0.5);
          c.assign(
            min(textureLoad(pals(), ivec2(int(slot), int(row.add(0.5)))).rgb.mul(q.r.mul(255 / SHADE)), vec3(1))
          );
        });
        return c;
      }),
      raw = ink(),
      lin = mix(raw.div(12.92), pow(raw.add(0.055).div(1.055), vec3(2.4)), step(vec3(0.04045), raw));
    const K = varying(vec4(kit.x.sub(boneF.mul(BONE)), kit.y, kit.z, kit.w), 'vKit'),
      P = varying(positionGeometry, 'vKp'),
      C = varying(lin, 'vKc'),
      G = varying(attribute('normal', 'vec3'), 'vKn');
    // (a number a face hands its pixels interpolated — 2.9999 here, 3.0001 there: round it, never floor it)
    const kd = floor(K.x.add(0.5)),
      is = n => one(step(0.5, abs(kd.sub(n)))),
      isPaint = is(KIND.paint),
      isMetal = is(KIND.metal),
      isGlass = is(KIND.glass),
      isLamp = is(KIND.lamp),
      isDark = is(KIND.dark),
      isWheel = is(KIND.wheel),
      isCrop = is(KIND.crop),
      isDial = is(KIND.dial);

    /* ribs: a wave along one of the model's axes, faded out where a pixel is wider than a rib */
    const rc = mix(mix(P.y, P.x, step(0.5, K.z)), P.z, step(1.5, K.z)).div(max(K.y, 0.01)),
      tieOn = isPaint.mul(step(5, K.z)),
      ribOn = isPaint
        .mul(step(0.001, K.y))
        .mul(one(tieOn))
        .mul(one(ss(0.3, 0.7, fwidth(rc)))),
      ribDir = mix(mix(vec3(0, 1, 0), vec3(1, 0, 0), step(0.5, K.z)), vec3(0, 0, 1), step(1.5, K.z)),
      wave = sin(rc.mul(TAU)),
      slope = cos(rc.mul(TAU)).mul(K.w).mul(ribOn).mul(-0.9);
    /* ties (kit.b = 10 + the track's angle): a sleeper 0.4 of the pitch wide, its edges turned away, a shadow at its
       foot on the ballast; far away the mean of sleeper and ballast */
    const ta = K.z.sub(10),
      tDir = vec3(cos(ta), 0, sin(ta)),
      tc = P.x.mul(tDir.x).add(P.z.mul(tDir.z)).div(max(K.y, 0.01)),
      tw = max(fwidth(tc), 0.001),
      ts = fract(tc).sub(0.5),
      tf = abs(ts),
      tFar = ss(0.25, 0.6, tw),
      tie = mix(one(ss(float(0.2).sub(tw), float(0.2).add(tw), tf)), float(0.4), tFar),
      tEdge = ss(0.12, 0.2, tf)
        .mul(one(ss(0.2, 0.23, tf)))
        .mul(one(tFar))
        .mul(tieOn),
      tFoot = ss(0.19, 0.21, tf)
        .mul(one(ss(0.21, 0.34, tf)))
        .mul(one(tFar))
        .mul(tieOn),
      tSlope = step(0, ts).mul(2).sub(1).mul(tEdge).mul(0.9);
    m.normalNode = normalize(
      normalViewGeometry.add(transformNormalToView(ribDir).mul(slope)).add(transformNormalToView(tDir).mul(tSlope))
    );

    /* glass: each pane its own number (with the mesh's seed: two cars of a kind differ) */
    const iSeed = varying(float(instanceIndex).mul(0.1373), 'vKi'),
      gr = fract(K.y.add(A.w.mul(0.618)).add(iSeed)),
      gm = floor(K.z.add(0.5)),
      gIs = n => one(step(0.5, abs(gm.sub(n)))).mul(isGlass),
      saloon = gIs(GLASS.saloon),
      cab = gIs(GLASS.cab),
      frosted = gIs(GLASS.frosted),
      doorway = gIs(GLASS.doorway),
      vestibule = gIs(GLASS.vestibule),
      room = gIs(GLASS.room),
      litR = step(fract(gr.mul(5.31).add(U.turn)), U.lit.mul(0.72)).mul(room),
      curtain = step(0.8, fract(gr.mul(7.31))).mul(saloon),
      litS = max(step(gr, U.lit).mul(saloon), gIs(GLASS.bright)),
      V = normalize(cameraPosition.sub(positionWorld)),
      R = reflect(V.negate(), normalWorldGeometry),
      sky = mix(U.skyLow, U.skyUp, ss(-0.05, 0.5, R.y)),
      fres = one(max(tdot(normalWorldGeometry, V), 0))
        .max(0)
        .pow(4)
        .mul(0.85)
        .add(0.1);
    /* a wheel: its tread bright, its face brown with the brakes' dust, and marks on it that turn as it rolls */
    const wr = K.w.sub(floor(K.w.div(16)).mul(16)),
      wd = vec2(P.x.sub(K.y), P.y.sub(K.z)),
      wl = length(wd).div(max(wr, 0.01)),
      wLod = log2(max(fwidth(P.x).add(fwidth(P.y)).div(max(wr, 0.01)).mul(10), 1)),
      wheel = c => {
        const spokes = floor(K.w.div(16)),
          wa = atan(wd.y, wd.x).add(A.x.div(max(wr, 0.01))),
          wn = texture(NOISE, vec2(wa.div(TAU), wl.mul(0.37))).level(wLod).r,
          spoke = ss(0.2, 0.3, abs(fract(wa.div(TAU).mul(max(spokes, 1))).sub(0.5))).mul(step(0.5, spokes)),
          between = spoke.mul(ss(0.3, 0.34, wl)).mul(one(ss(0.8, 0.84, wl))),
          face = c
            .mul(wn.mul(0.5).add(0.6))
            .mul(one(ss(0.5, 0.9, texture(NOISE, vec2(wa.div(TAU).mul(2), 0.13)).level(wLod.add(1)).g).mul(0.35)));
        return mix(mix(face, vec3(0.015, 0.014, 0.013), between), vec3(0.42, 0.42, 0.44), ss(0.86, 0.9, wl));
      };

    /* a clock: two hands, a mark an hour (gone where they would be finer than a pixel; the hands never are) */
    const dq = vec2(K.y, K.z),
      da = max(fwidth(K.y).add(fwidth(K.z)).mul(0.5), 0.001),
      hand = (a, long, tail, wide) => {
        const along = dq.x.mul(sin(a)).add(dq.y.mul(cos(a))),
          aside = abs(dq.x.mul(cos(a)).sub(dq.y.mul(sin(a)))),
          w = max(float(wide), da.mul(0.6));
        return one(ss(w.sub(da.mul(0.5)), w.add(da.mul(0.5)), aside))
          .mul(one(ss(float(long).sub(da), float(long).add(da), along)))
          .mul(ss(float(-tail).sub(da), float(-tail).add(da), along));
      },
      dl = length(dq),
      mark = abs(fract(atan(dq.x, dq.y).div(TAU).mul(12).add(0.5)).sub(0.5))
        .mul(TAU / 12)
        .mul(dl),
      marks = one(ss(float(0.03).sub(da.mul(0.5)), float(0.03).add(da.mul(0.5)), mark))
        .mul(ss(0.76, 0.79, dl))
        .mul(one(ss(0.91, 0.94, dl)))
        .mul(one(ss(0.05, 0.12, da))),
      handsAt = () => max(max(hand(U.clock.x, 0.52, 0.12, 0.055), hand(U.clock.y, 0.84, 0.16, 0.035)), marks.mul(0.85)),
      handC = mix(vec3(0.6, 0.42, 0.13), vec3(0.012, 0.012, 0.014), step(0.12, C.g));

    const lampLevel = () => {
      const ch = floor(K.y.add(0.5)),
        on = n => one(step(0.5, abs(ch.sub(n))));
      // (`kitA.y` under 0: a car that stands, its lamps out)
      return on(LAMP.night)
        .mul(U.night)
        .mul(step(-0.5, A.y))
        .add(on(LAMP.fw).mul(L.x))
        .add(on(LAMP.fr).mul(L.y))
        .add(on(LAMP.rw).mul(L.z))
        .add(on(LAMP.rr).mul(L.w));
    };

    /* a field seen in relief: from where the eye's ray enters the crop's top it goes on down in steps until it is
       under the crowns there — the shade there is how deep it got and which way that side of the row looks. Only a
       field's pixels pay for it (a branch: textures are read at a level worked out before it). Where rows are
       narrower than a pixel their mean is left */
    const relief = c => {
      const wx = dFdx(P.x)
          .mul(dFdx(positionWorld.x))
          .add(dFdy(P.x).mul(dFdy(positionWorld.x))),
        // (a field on the camera's side is turned by half a turn: its own axes against the world's)
        turn = mix(float(-1), float(1), step(0, wx)),
        foot = max(fwidth(P.x), 1e-4),
        footZ = max(fwidth(P.z), 1e-4),
        // (the tufts' texture: 8 texels a metre across the rows, 4 along them)
        lod = max(log2(max(max(foot, U.run.mul(0.6)).mul(8), footZ.mul(2))), 0),
        // (rows that go past by half their distance a frame would seem to stand, or to run backwards: they are
        // blurred by the speed, as an eye sees them)
        rowsOn = one(ss(0.25, 0.6, foot.div(max(K.y, 0.05))))
          .mul(one(ss(0.2, 0.5, U.run.div(max(K.y, 0.05))).mul(0.85)))
          .mul(step(0.01, K.y));
      If(isCrop.greaterThan(0.5), () => {
        const pitch = max(K.y, 0.05),
          deep = max(K.z, 0.02),
          // a height 0 … 1 at a point of the field
          at = q => {
            const n = texture(NOISE, vec2(q.x.mul(8 / 64), q.y.mul(4 / 64))).level(lod),
              tuft = n.r.mul(0.65).add(n.g.mul(0.35)),
              row = cos(q.x.div(pitch).add(n.b.sub(0.5).mul(K.w).mul(0.35)).mul(TAU))
                .mul(0.5)
                .add(0.5),
              shape = mix(float(0.75), ss(0.08, 0.72, row), rowsOn);
            return shape.mul(one(tuft.mul(K.w).mul(0.55)));
          },
          down = V.mul(-1),
          run = vec2(down.x, down.z).mul(turn).div(max(down.y.negate(), 0.07)).mul(deep),
          p0 = vec2(P.x, P.z).add(iSeed.mul(3.7)).toVar(),
          p = vec2(p0).toVar(),
          t = float(0).toVar(),
          was = float(1).toVar(),
          tWas = float(0).toVar(),
          hit = float(0).toVar(),
          N = 12;
        const top = step(0.5, G.y);
        If(top.greaterThan(0.5), () => {
          Loop(N, () => {
            const h = at(p0.add(run.mul(t))).toVar(),
              gap = one(t).sub(h).toVar(); // (how far the ray is above the crop here)
            If(gap.lessThanEqual(0), () => {
              // (between this step and the last: where the two lines cross)
              hit.assign(mix(tWas, t, was.div(max(was.sub(gap), 1e-4))));
              Break();
            });
            was.assign(gap);
            tWas.assign(t);
            t.addAssign(1 / (N - 1));
            hit.assign(1);
          });
          p.assign(p0.add(run.mul(hit)));
          const e = max(foot, pitch.mul(0.12)),
            h0 = at(p),
            hx = at(p.add(vec2(e, 0))),
            gx = hx.sub(h0).div(e).mul(deep).mul(turn),
            nn = normalize(vec3(tclamp(gx, -1.6, 1.6).negate(), 1, 0)),
            // the light on that side of the row against the light on level ground (the material's own light is laid
            // on over this)
            up = max(U.sun.y, 0.15),
            lit = tclamp(max(tdot(nn, U.sun), 0).div(up), 0.35, 1.7);
          c.mulAssign(mix(float(1), lit, 0.6));
          // (ears and leaves: fine grain on what the ray met, gone where a pixel is wider)
          const ears = texture(NOISE, vec2(p.x.mul(0.31), p.y.mul(0.17))).level(
            max(log2(max(max(foot, U.run.mul(0.6)).mul(20), footZ.mul(5))), 0)
          ).r;
          c.mulAssign(ears.sub(0.5).mul(0.55).mul(K.w).add(1));
          // (dark between the rows, light on the crowns)
          c.mulAssign(mix(float(1.14), float(0.42), hit.mul(hit).mul(0.4).add(hit.mul(0.6))));
        }).Else(() => {
          // its side: stalks, darker toward the foot
          const s = mix(P.x, P.z, step(0.5, abs(G.x))),
            st = texture(NOISE, vec2(s.mul(0.7), P.y.mul(0.12))).level(lod);
          c.mulAssign(
            st.r
              .mul(0.5)
              .add(0.62)
              .mul(
                ss(-0.3, 1.0, P.y.div(max(deep, 0.1)))
                  .mul(0.6)
                  .add(0.45)
              )
          );
        });
        // patches where it grows thicker or paler; and the wind's gusts running over it
        const patch = texture(NOISE, vec2(P.x.mul(0.006), P.z.mul(0.009)).add(iSeed)).level(0),
          gust = texture(
            NOISE,
            vec2(P.x.mul(0.0021).add(P.z.mul(0.003)), P.z.mul(0.0016)).sub(U.time.mul(0.006))
          ).level(0).r;
        c.mulAssign(patch.g.mul(0.26).add(0.87));
        c.mulAssign(
          ss(0.5, 0.75, gust)
            .mul(U.wind)
            .mul(0.12)
            .mul(ss(0.1, 0.35, deep))
            .add(0.97)
        );
      });
    };

    // (how deep a puddle stands at this pixel: worked out with the colour, asked for by the rest)
    const pool = THREE.TSL.property('float', 'vPool'),
      hands = THREE.TSL.property('float', 'vHands');
    m.colorNode = Fn(() => {
      const c = vec3(C).toVar();
      // (nothing that rolls, no roof)
      pool.assign(
        pools(positionWorld, normalWorldGeometry).mul(isPaint).mul(step(0.2, A.z)).mul(step(positionWorld.y, 2.6))
      );
      const n1 = texture(NOISE, vec2(P.x.mul(0.083).add(P.z.mul(0.05)), P.y.mul(0.11).add(P.z.mul(0.071)))),
        streak = texture(NOISE, vec2(P.x.mul(0.61).add(P.z.mul(0.31)), P.y.mul(0.028))).g,
        upright = one(ss(0.3, 0.6, abs(G.y))),
        painted = one(isGlass).mul(one(isLamp)),
        wear = U.wear.mul(painted);
      // the grooves between ribs a little darker
      c.mulAssign(one(one(wave).mul(0.5).mul(K.w).mul(ribOn).mul(0.22)));
      // sleepers on a flat face: ballast between them
      c.assign(mix(c, vec3(0.195, 0.168, 0.133), tieOn.mul(one(tie))));
      c.mulAssign(one(tFoot.mul(0.35)));
      // a wheel
      If(isWheel.greaterThan(0.5), () => {
        c.assign(wheel(c));
      });
      // worn: uneven, streaked down its sides, sooty on top, dusty low down
      c.mulAssign(one(n1.r.sub(0.5).mul(0.12).mul(wear)));
      c.mulAssign(one(ss(0.6, 0.95, streak).mul(upright).mul(0.11).mul(wear)));
      c.mulAssign(one(ss(0.5, 0.9, G.y).mul(n1.b).mul(0.3).mul(wear)));
      c.assign(
        mix(
          c,
          U.dust,
          one(ss(dy0, dy1, P.y))
            .mul(n1.g.mul(0.35).add(0.3))
            .mul(wear)
            .mul(one(min(A.z, 1)))
        )
      );
      relief(c);
      // foliage (kit.c = 0.9, no ribs): the leaves' clumps, laid on from three sides in the model's own frame, each
      // tree its own patch of them — light on a clump's crown, dark between clumps, a tint a clump
      const leafOn = isPaint.mul(step(0.8, K.w)).mul(one(step(0.001, K.y))),
        lw = abs(G).mul(abs(G)),
        lp = P.mul(0.17).add(A.w.add(iSeed).mul(7.3)),
        lx = dFdx(P).mul(0.17),
        ly = dFdy(P).mul(0.17);
      If(leafOn.greaterThan(0.5), () => {
        // (a side that hardly looks that way is not read)
        const lt = vec4(0).toVar(),
          side = (w, a, b, d) =>
            If(w.greaterThan(0.01), () => {
              lt.addAssign(texture(LEAF, a).grad(b, d).mul(w));
            });
        side(lw.x, lp.zy, lx.zy, ly.zy);
        side(lw.y, lp.xz, lx.xz, ly.xz);
        side(lw.z, lp.xy, lx.xy, ly.xy);
        lt.divAssign(max(lw.x.add(lw.y).add(lw.z), 0.001));
        const lv = lt.r.mul(0.6).add(lt.g.mul(0.4));
        c.assign(
          c
            .mul(pow(mix(float(0.42), float(1.14), lv), float(2.2)))
            .mul(mix(vec3(1.07, 0.96, 0.9), vec3(0.92, 1.04, 1.07), lt.b))
        );
      });
      // rain: what looks up is darker while it is wet
      c.mulAssign(
        one(
          U.wet
            .mul(0.3)
            .mul(ss(0.2, 0.8, G.y))
            .mul(isPaint)
        )
      );
      c.mulAssign(one(pool.mul(0.55)));
      // (what stands still has it in patches while there is little of it; on what moves they would swim)
      const thin = float(U.snow).toVar();
      If(U.snow.greaterThan(0.01), () => {
        thin.assign(mix(U.snow, cover(positionWorld, U.snow), step(0.5, A.z).mul(step(A.z, 1.5))));
        // snow: on roofs, on the ground, on a tree's boughs, on a train's and a car's roof (a little less of it on
        // what moves)
        c.assign(
          mix(
            c,
            vec3(0.86, 0.89, 0.92),
            // (a field is under it whole, its sides too: green walls stood in the snow — the user, 2026-12-23)
            max(ss(0.45, 0.85, G.y), isCrop.mul(0.95))
              .mul(A.z.mul(0.3).add(0.7))
              .mul(isPaint.add(isCrop.mul(0.9)))
              .mul(
                mix(thin.mul(n1.g.mul(0.25).add(0.72)), trackSnow(n1.r, tie.mul(tieOn)), isPaint.mul(step(2.5, K.z)))
              )
              // (a roadway: its edges and a patch here and there; only paint is one: a meadow's kit.c is 0.8 too, and on
              // some cards it came out a hair under that — green pixels all over the snow: the user, 2026-12-23)
              .mul(
                mix(
                  float(1),
                  max(ss(K.w.mul(16).sub(1.0), K.w.mul(16).sub(0.25), abs(P.z)), ss(0.8, 0.95, n1.r)),
                  step(0.05, K.w)
                    .mul(one(step(0.7, K.w)))
                    .mul(isPaint)
                    .mul(one(step(0.001, K.y)))
                )
              )
          )
        );
      });
      // glass by day: the dark inside, curtains drawn here and there, a frosted pane milky
      If(isGlass.greaterThan(0.5), () => {
        const inside = mix(c, vec3(0.42, 0.4, 0.34), curtain.mul(0.55));
        c.assign(mix(inside, vec3(0.5, 0.52, 0.52), frosted));
      });
      // a lamp's lens, dull when it is off
      If(isLamp.greaterThan(0.5), () => {
        c.mulAssign(lampLevel().mul(0.7).add(0.3));
      });
      hands.assign(0);
      If(isDial.greaterThan(0.5), () => {
        hands.assign(handsAt());
        c.assign(mix(c, handC, hands));
      });
      return c;
    })();
    // (a building, a road, a leaf, a field are dull: with a vehicle's gloss a low sun turned them white)
    const dull = step(0.55, A.z).mul(one(isMetal)).mul(one(isGlass)).mul(one(isLamp)).mul(one(isDark));
    m.roughnessNode = float(0.55)
      .add(dull.mul(0.42))
      .add(isMetal.mul(-0.2))
      .add(isGlass.mul(-0.48))
      .add(isLamp.mul(-0.3))
      .add(isDark.mul(0.4))
      .add(isWheel.mul(-0.1).mul(ss(0.86, 0.9, wl)))
      .sub(
        U.wet
          .mul(ss(0.5, 0.95, G.y))
          .mul(dull)
          .mul(pool.mul(0.55).add(0.2))
      );
    m.metalnessNode = isMetal.mul(0.35).add(isWheel.mul(0.3).mul(ss(0.86, 0.9, wl)));
    /* the panes by night */
    const panes = e => {
      /* a lit saloon window: warm light, the seats' backs along its foot, a head here and there, a paler pane where
         the curtains are drawn */
      const u = P.x.mul(1.75),
        cell = floor(u),
        fu = fract(u).sub(0.5),
        vv = P.y.sub(K.w),
        who = texture(NOISE, vec2(cell.add(0.5).div(64), A.w.mul(0.37).add(0.3))).level(0).r,
        seat = one(ss(0.2, 0.26, vv.add(fu.mul(fu).mul(0.5)))),
        hd = vec2(fu.mul(0.57), vv.sub(0.46)),
        head = one(ss(0.1, 0.13, length(hd))).mul(step(0.62, who)),
        shoulders = one(ss(0.16, 0.2, length(vec2(fu.mul(0.4), vv.sub(0.2))))).mul(step(0.62, who)),
        people = max(max(seat.mul(0.55), head.mul(0.75)), shoulders.mul(0.7)).mul(one(curtain)),
        warm = mix(vec3(1.0, 0.7, 0.36), vec3(0.9, 0.78, 0.58), curtain).mul(mix(float(0.9), float(0.5), curtain));
      e.addAssign(warm.mul(one(people)).mul(litS).mul(U.night));
      e.addAssign(vec3(0.8, 0.66, 0.46).mul(0.2).mul(frosted).mul(U.night));
      // a room: its lamp's warm light, or a screen's
      e.addAssign(
        mix(vec3(1.0, 0.72, 0.4), vec3(0.62, 0.78, 1.0), step(0.86, fract(gr.mul(11.7))))
          .mul(0.62)
          .mul(litR)
          .mul(U.night)
      );
      e.addAssign(vec3(1.0, 0.76, 0.46).mul(0.12).mul(vestibule).mul(U.night));
      // a locomotive (`kitA.y`, `ENGINE` in js/stock.js): the cab it is driven from as a coach is, brighter up at its lamp,
      // the other one dark; behind the machine room's panes a dim light
      const up = ss(-0.1, 0.9, P.y.sub(K.w)),
        runs = step(0.1, A.y).mul(one(step(1, A.y))),
        led = step(0.35, A.y).mul(mix(step(P.x, 0), step(0, P.x), step(A.y, 0.65)));
      e.addAssign(vec3(1.0, 0.76, 0.46).mul(up.mul(0.4).add(0.2)).mul(cab).mul(led).mul(runs).mul(U.night));
      e.addAssign(vec3(1.0, 0.78, 0.5).mul(0.13).mul(gIs(GLASS.dark)).mul(runs).mul(U.night));
      // an open door: the lamp is in the ceiling, the floor stays dark
      const dv = ss(0.1, 1.9, vv);
      e.addAssign(vec3(1.0, 0.74, 0.44).mul(dv.mul(dv).mul(0.13).add(0.012)).mul(doorway).mul(U.night));
    };
    m.emissiveNode = Fn(() => {
      const e = vec3(0).toVar();
      // the sky in the glass (not in a frosted pane, not in an open doorway)
      If(isGlass.greaterThan(0.5), () => {
        e.addAssign(
          sky
            .mul(fres)
            .mul(one(frosted))
            .mul(one(doorway))
            .mul(one(curtain.mul(0.6)))
        );
        If(U.night.greaterThan(0.001), () => {
          panes(e);
        });
      });
      If(A.y.greaterThan(1).and(U.night.greaterThan(0.001)), () => {
        // a landmark by night: floodlights at its foot (`kitA.y` over 1: no vehicle's), the front the most
        // (the light comes back in the colour of what it falls on; a landmark — 2 — of dark iron, red stone or black
        // rock would stay dark with that: its lamps are the stronger the darker it is. The hill under it has none)
        const lum = tdot(C, vec3(0.3, 0.59, 0.11)),
          lift = mix(C, vec3(lum), 0.2).div(max(lum, 0.004)).mul(lum.mul(0.34).add(0.11)),
          mark = step(1.9, A.y);
        e.addAssign(
          mix(C.mul(0.42), lift, mark)
            .mul(vec3(1.0, 0.78, 0.5))
            .mul(max(A.y.sub(1), 0))
            .mul(abs(G.z).mul(0.7).add(0.3))
            .mul(one(max(max(isGlass, isLamp), isDark)))
            .mul(one(isPaint.mul(step(K.z, -0.5))))
            .mul(U.night)
        );
      });
      // lamps
      If(isLamp.greaterThan(0.5), () => {
        e.addAssign(C.mul(lampLevel()).mul(K.w).mul(5));
      });
      If(isDial.greaterThan(0.5).and(U.night.greaterThan(0.001)), () => {
        e.addAssign(mix(C, handC, hands).mul(K.w).mul(U.night));
      });
      // the sky on wet ground
      If(U.wet.greaterThan(0.001), () => {
        e.addAssign(mirror(normalWorldGeometry, V, pool).mul(isPaint));
      });
      // the light of the lamps about it (js/lamps.js); on wet ground they are seen again
      const near = LAMPS.shine(positionWorld, normalWorld, V);
      e.addAssign(diffuseColor.rgb.mul(near.d).mul(one(isLamp)));
      e.addAssign(
        near.s.mul(
          U.wet
            .mul(pool.mul(0.9).add(0.8))
            .mul(ss(0.5, 0.9, G.y))
            .add(isGlass.mul(0.5))
            .add(isMetal.mul(0.25))
        )
      );
      return e;
    })();
    if (o.cut) {
      const { screenCoordinate, cross, dFdx, dFdy, log2, exp2 } = THREE.TSL;
      m.alphaToCoverage = true;
      m.opacityNode = Fn(() => {
        /* the panels' frame: across a wall (x, or z on a wall that looks along x) and up it; on what looks up or
           down, x and z */
        // (the face's own normal, from the pixel's neighbours: a smoothed vertex normal would turn the frame
        // half-way across a face)
        const fn = cross(dFdx(P), dFdy(P)),
          f2 = fn.mul(fn),
          flat = step(f2.x.add(f2.y).add(f2.z).mul(0.64), f2.y),
          // (x unless the wall clearly looks along x: a wall at 45° must not waver between the two)
          h = mix(mix(P.x, P.z, step(f2.z.mul(1.2), f2.x)), P.x, flat),
          v = mix(P.y, P.z, flat),
          q0 = vec2(h, v).div(max(K.y, 0.01)),
          mode = floor(K.z.add(0.5)),
          w = K.w,
          /* far away, where a bar would be thinner than a pixel, the panels are drawn twice, then four times as
             large (the bars with them): ironwork stays ironwork — bars a pixel wide, cells of several — instead of
             a veil of noise, and it stays on the model, not on the screen. Further still — a panel under two and a
             half pixels (a slim mast, one panel wide, would break into dashes), or a bar under a fifth of one — the
             face is closed */
          g0 = max(fwidth(q0.x), fwidth(q0.y)),
          far = log2(max(g0.div(w), 1)),
          lod = min(floor(far.add(0.999)), 2),
          shut = max(step(2.4, far), step(0.4, g0)),
          sc = exp2(lod.negate()),
          q = q0.mul(sc);
        /* how much of a pixel a family of bars covers: bars `bw` wide where `t` is whole, averaged over the pixel's
           width in `t` (`f`: taken from the panels as written, then scaled — a derivative across a step of `lod`
           would be a line of wrong pixels) */
        const bars = (t, t0, bw) => {
          const f = max(fwidth(t0).mul(sc), 1e-4),
            I = x =>
              floor(x)
                .mul(bw)
                .add(min(fract(x), bw)),
            c = t.add(bw.mul(0.5));
          return I(c.add(f.mul(0.5)))
            .sub(I(c.sub(f.mul(0.5))))
            .div(f);
        };
        const diag = one(step(2.5, mode)),
          rails = step(0.5, mode),
          posts = step(1.5, mode),
          open = one(bars(q.x.add(q.y), q0.x.add(q0.y), w.mul(1.414)).mul(diag))
            .mul(one(bars(q.x.sub(q.y), q0.x.sub(q0.y), w.mul(1.414)).mul(diag)))
            .mul(one(bars(q.y, q0.y, w).mul(rails)))
            .mul(one(bars(q.x, q0.x, w).mul(posts))),
          ign = fract(
            fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189)
          ),
          a = mix(float(1), max(one(open), shut).add(ign.sub(0.5).mul(U.cut)), is(KIND.lattice)).toVar();
        a.lessThan(U.cut.mul(0.5)).discard();
        return min(a, 1);
      })();
    }
    return m;
  }
  /* the hour → the material: `night` 0–1, the sky's two colours for the glass */
  function light(night, up, low, sun) {
    U.night.value = night;
    if (sun) U.sun.value.copy(sun);
    if (up) U.skyUp.value.copy(up);
    if (low) U.skyLow.value.copy(low);
  }

  const API = {
    NB,
    U,
    get noise() {
      return (NOISE ||= noise());
    },
    open,
    close,
    ink,
    shade,
    kind,
    pools,
    mirror,
    ribs,
    ties,
    smoke,
    road,
    ballast,
    ground,
    trackSnow,
    cover,
    sward,
    crop,
    lattice,
    leaf,
    glass,
    lampInk,
    wheelInk,
    dial,
    wy,
    bone,
    rig,
    at,
    frame,
    sym,
    side,
    end,
    tri,
    quad,
    quadO,
    sm,
    box,
    slab,
    cyl,
    tube,
    surf,
    lathe,
    cap,
    capSym,
    prism,
    plate,
    loft,
    section,
    rect,
    poly,
    rrect,
    circ,
    pane,
    lamp,
    greek,
    rnd: () => W.rnd(),
    geometry,
    mesh,
    instances,
    many,
    LIVERIES,
    pose,
    thrift,
    free,
    material,
    light,
    get mat() {
      return (MAT ||= material());
    },
  };
  return API;
})();
