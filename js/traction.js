'use strict';
/* How a train gathers way and how it stops (stage 7, part 5) — by what it is made of, not by a figure for every
   passenger train and one for every goods train. PURE but for reading the register (`STOCK.DEFS`). Only for what is
   seen (js/train.js, js/traffic.js): the journey's clock knows nothing of it.

   A vehicle has a **mass**: its own and its load's — by what it carries and how full it is. A locomotive has a
   **pull**: a force it starts with and a power, so that it pulls the less the faster it runs; one of several sections
   is several vehicles. An electric without a wire over it, or its pantograph down, is dead weight like any wagon.
   What is left of the pull after the train's resistance, by its mass, is how it gathers way — between a floor (an
   overloaded train is at speed within three minutes: this is a wallpaper) and what its passengers, or the couplings
   of a goods train, will bear. The brake goes by the mass too, but far less: every wagon brakes itself. */
const TRACTION = (() => {
  // t, kN to start with, kW — of one vehicle
  const LOCO = {
    'sov-electric': [126, 330, 4700],
    'sov-diesel': [134, 310, 2900],
    'sov-freight-electric': [96, 310, 3200],
    'sov-freight-diesel': [138, 390, 2200],
    'sov-shunter': [123, 350, 880],
    'eur-electric': [86, 300, 6400],
    'eur-diesel': [126, 400, 2400],
    'eur-pass-diesel': [80, 245, 1950],
    'eur-shunter': [64, 200, 700],
    'am-road': [190, 600, 3200],
    'am-streamliner': [150, 240, 1700],
    'am-switcher': [112, 290, 1000],
    'asia-electric': [138, 520, 4800],
    'asia-diesel': [138, 430, 2900],
    'asia-express': [100, 260, 3400],
    'asia-twin': [67, 200, 2100],
    'ind-electric': [123, 380, 4500],
    'ind-diesel': [126, 400, 2900],
    // (sets that drive themselves: their cars too)
    'asia-hs-end': [50, 45, 1200],
    'asia-hs-car': [48, 45, 1200],
    'asia-hs-panto': [49, 45, 1200],
    'sov-emu-end': [41, 0, 0],
    'sov-dmu-end': [60, 100, 740],
    'eur-dmu-end': [46, 75, 560],
    'asia-dmu': [37, 50, 310],
    'sov-emu-motor': [55, 90, 800],
    'eur-hs-end': [54, 55, 1300],
    'eur-hs-car': [48, 45, 1100],
    'eur-hs-panto': [50, 45, 1100],
    'asia-commuter-end': [32, 32, 400],
    'asia-commuter-car': [30, 32, 400],
  };
  // a theme's coach, its wagon empty, and what the wagon may carry (t)
  const STOCKS = {
    sov: [57, 24, 68],
    eur: [45, 24, 62],
    am: [68, 29, 98],
    asia: [46, 22, 62],
    ind: [45, 23, 60],
  };
  // how much of that a load is (one whose load is not to be seen — a van, a tank, a hopper —: `inside`)
  const SHARE = {
    coal: 1, ore: 1, gravel: 1, sand: 1, coils: 0.9, scrap: 0.75, logs: 0.75, lumber: 0.7, pipes: 0.7,
    machinery: 0.4, tractors: 0.25, cars: 0.25, none: 0, box: 0.55, inside: 0.75,
  }; // prettier-ignore
  const FLOOR = 0.2, // m/s²
    CAP = { pass: 0.65, freight: 0.45 },
    BRAKE = { pass: 0.8, freight: 0.5 },
    TURN = 1.06, // (its wheels are to be turned as well)
    G = 9.81;

  const defOf = name => STOCK.DEFS[name] || {},
    engine = name => LOCO[name] || (defOf(name).kind === 'loco' ? [100, 300, 2500] : null);
  /* the mass of one vehicle (t): { name, cargo?, load? 0 … 1: how full (js/terminal.js) } */
  function mass(v) {
    const l = engine(v.name);
    if (l) return l[0];
    const s = STOCKS[v.name.split('-')[0]] || STOCKS.eur,
      d = defOf(v.name);
    if (d.kind === 'special') return d.t;
    if (d.kind === 'pass') return /double/.test(v.name) ? s[0] + 6 : s[0];
    if (/caboose|brake/.test(v.name)) return s[1];
    const cars = /carrier|rack/.test(v.name),
      c = v.cargo || (d.cargo ? d.cargo[0] : ''),
      share = c === 'none' ? 0 : cars ? SHARE.cars : c ? (SHARE[c] ?? SHARE.box) : SHARE.inside;
    return s[1] + (cars ? 8 : 0) + s[2] * share * (v.load ?? 1);
  }
  const isPass = name => defOf(name).kind === 'pass' || /hs-|commuter|[ed]mu/.test(name);

  /* a list as js/consist.js makes them (a locomotive of two sections one entry) → { t, kN, kW, length? } */
  function sum(list) {
    const o = { t: 0, kN: 0, kW: 0 };
    for (const q of list) {
      const n = (defOf(q.name).unit || [0]).length,
        l = engine(q.name);
      o.t += n * mass(q);
      if (l) {
        o.kN += n * l[1];
        o.kW += n * l[2];
      }
    }
    return o;
  }
  /* a train as it stands on the rails (`vehicles` of STOCK.consist); live(v): is there current for this electric →
     { t, kN, kW: of those that pull, freight } */
  function of(vehicles, live = v => (v.panto ?? 1) > 0.5) {
    const o = { t: 0, kN: 0, kW: 0, freight: false };
    // (a car of a set gets its current from the set's pantograph)
    const some = vehicles.some(v => v.electric && live(v));
    for (const v of vehicles) {
      const l = engine(v.name),
        d = defOf(v.name);
      o.t += mass(v);
      if (d.kind === 'freight') o.freight = true;
      if (!l || (d.power === 'electric' ? !(v.electric ? live(v) : some) : d.kind !== 'loco' && !some)) continue;
      o.kN += l[1];
      o.kW += l[2];
    }
    return o;
  }
  const kindOf = q => (q.freight ? 'freight' : 'pass');
  /* kN: what it can pull with at v m/s, and what holds it back */
  const force = (q, v) => Math.min(q.kN, (q.kW * 0.85) / Math.max(v, 0.1)),
    drag = (q, v) => q.t * (0.0012 * G + 0.00002 * v * v);
  /* m/s²: how it gathers way at v */
  const pull = (q, v) => Math.max(FLOOR, Math.min(CAP[kindOf(q)], (force(q, v) - drag(q, v)) / (q.t * TURN || 1)));
  /* … how it brakes: a light train a little better, a heavy one a little worse */
  const brake = q => {
    const k = kindOf(q),
      mid = k === 'pass' ? 700 : 1400;
    return BRAKE[k] * Math.max(0.8, Math.min(1.15, Math.pow(mid / (q.t || mid), 0.15)));
  };
  /* how hard its locomotives work, 0 … 1: at v, gathering way by a (a diesel's exhaust: js/smoke.js) */
  function work(q, v, a) {
    if (a < -0.03 || (v < 0.2 && a < 0.03)) return 0;
    const f = force(q, v);
    return f > 0 ? Math.max(0.12, Math.min(1, (drag(q, v) + Math.max(0, a) * q.t * TURN) / f)) : 0;
  }
  return { mass, sum, of, isPass, force, drag, pull, brake, work, engine, FLOOR, CAP, LOCO };
})();
