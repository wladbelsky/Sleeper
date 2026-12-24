'use strict';
/* Fireworks over a town (stage 12; the user, 2026-12-24: New Year everywhere, else the main national day of the country
   the train is in). By night, while the train is at a town or passes it, one show after another: shells rise from
   behind the houses, stand still for a moment and burst; on a national day in the colours of the flag. The music picks
   the moment of the burst (a beat, js/audio.js) and how thick they come. The points are js/spark.js's; the sky's light on
   the land takes the colour of the last burst (js/sky.js: `glow`).
   The date and the hour are those of the sky the scene shows (`skyMs`, js/main.js), by the sun of the place.
   `?feast=newyear`, `?feast=national`: as if it were that evening; `ask()`: a show now. */
const FIREWORKS = (() => {
  /* the main national day, month-day. Where a country keeps several, the one that is kept with the most noise; a night
     before it, where that is when they shoot (Mexico) */
  // prettier-ignore
  const DAY = {
    AE: 1202, AF: 819, AL: 1128, AM: 921, AO: 1111, AR: 709, AT: 1026, AU: 126, AZ: 528, BA: 1125, BD: 326, BE: 721,
    BF: 1211, BG: 303, BH: 1216, BI: 701, BJ: 801, BO: 806, BR: 907, BS: 710, BW: 930, BY: 703, CA: 701, CD: 630,
    CF: 1201, CG: 815, CH: 801, CI: 807, CL: 918, CM: 520, CN: 1001, CO: 720, CR: 915, CU: 1010, CV: 705, CW: 702,
    CY: 1001, CZ: 1028, DE: 1003, DJ: 627, DK: 605, DO: 227, DZ: 1101, EC: 810, EE: 224, EG: 723, EH: 227, ER: 524,
    ES: 1012, ET: 528, FI: 1206, FR: 714, GA: 817, GB: 1105, GE: 526, GH: 306, GM: 218, GN: 1002, GQ: 1012, GR: 325,
    GT: 915, GW: 924, GY: 223, HK: 701, HN: 915, HR: 530, HT: 101, HU: 820, ID: 817, IE: 317, IL: 514, IN: 815,
    IQ: 1003, IR: 211, IS: 617, IT: 602, JM: 806, JO: 525, JP: 211, KE: 1212, KG: 831, KH: 1109, KP: 909, KR: 815,
    KW: 225, KZ: 1025, LA: 1202, LB: 1122, LK: 204, LR: 726, LS: 1004, LT: 216, LV: 1118, LY: 1224, MA: 730, MD: 827,
    ME: 713, MG: 626, MK: 908, ML: 922, MM: 104, MN: 711, MO: 1220, MR: 1128, MU: 312, MV: 726, MW: 706, MX: 915,
    MY: 831, MZ: 625, NA: 321, NE: 1218, NG: 1001, NI: 915, NL: 427, NO: 517, NP: 919, NZ: 206, OM: 1120, PA: 1103,
    PE: 728, PG: 916, PH: 612, PK: 814, PL: 1111, PR: 704, PS: 1115, PT: 610, PY: 514, QA: 1218, RO: 1201, RS: 215,
    RU: 612, RW: 701, SA: 923, SD: 101, SE: 606, SG: 809, SI: 625, SK: 901, SL: 427, SN: 404, SO: 701, SR: 1125,
    SS: 709, SV: 915, SY: 417, SZ: 906, TD: 811, TG: 427, TH: 1205, TJ: 909, TL: 520, TM: 927, TN: 320, TR: 1029,
    TW: 1010, TZ: 1209, UA: 824, UG: 1009, US: 704, UY: 825, UZ: 901, VE: 705, VN: 902, XK: 217, YE: 522, ZA: 427,
    ZM: 1024, ZW: 418,
  };
  const DARK = -5, // °: the sun is that low
    LATE = 1.5, // h after midnight they stop (New Year: `DAWN`)
    DAWN = 4,
    RAD = Math.PI / 180;
  /* the colours of a shell when no flag gives them */
  // prettier-ignore
  const HUES = [0xff3b30, 0xffb020, 0xffe27a, 0x4cd964, 0x35c4ff, 0x5a6cff, 0xc45cff, 0xff5fa8, 0xfff2dc];
  /* kinds of shells: stars, how fast they fly out (m/s), the air's brake, how long they burn, their tails */
  const KINDS = {
    peony: { n: 150, v: 96, brake: 1.35, life: 1.9, tail: 0.05, g: 5 },
    chrysanthemum: { n: 120, v: 102, brake: 1.2, life: 2.3, tail: 0.24, g: 5 },
    willow: { n: 100, v: 72, brake: 1.1, life: 3.6, tail: 0.42, g: 7, gold: true },
    crackle: { n: 140, v: 86, brake: 1.4, life: 2.4, tail: 0.03, g: 5, twinkle: 1 },
    ring: { n: 60, v: 92, brake: 1.25, life: 1.9, tail: 0.08, g: 4 },
    palm: { n: 30, v: 88, brake: 1.0, life: 2.6, tail: 0.5, g: 8, gold: true },
  };
  const forced = URLQ.get('feast') || '';
  let rnd = seeded(2027),
    shells = [],
    asked = 0, // s of a show asked for that are left
    left = 0, // s this show still lasts
    wait = 8, // s till the next one
    due = 0,
    glow = 0,
    seen = 0,
    feast = '',
    colours = null;
  const color = new THREE.Color(1, 1, 1),
    count = { shells: 0, bursts: 0, shows: 0 };

  /* what is kept that evening in a country: 'newyear', 'national' or ''; `ms`: the place's own time, as if it were UTC */
  function kept(ms, iso) {
    const d = new Date(ms),
      h = d.getUTCHours() + d.getUTCMinutes() / 60,
      // (after midnight it is still the evening before)
      e = new Date(ms - (h < 12 ? 864e5 : 0)),
      eve = (e.getUTCMonth() + 1) * 100 + e.getUTCDate(),
      after = h < 12 ? h : 0;
    if ((eve === 1231 && after < DAWN) || (eve === 101 && after < LATE)) return 'newyear';
    return DAY[iso] === eve && after < LATE ? 'national' : '';
  }
  /* how thick they come: the most at midnight of New Year */
  function thick(ms) {
    const h = (ms / 3600e3) % 24,
      off = Math.min(h, 24 - h);
    return feast === 'newyear' ? 1 + 1.6 * (1 - smoothstep(0.1, 0.5, off)) : 1;
  }
  const light = hex => {
    const c = new THREE.Color(hex),
      m = Math.max(c.r, c.g, c.b, 0.02);
    return [c.r / m, c.g / m, c.b / m];
  };
  /* a flag's colours, those that burn (no black) */
  function flag(iso) {
    const l = FLAGS.trio(iso).filter(c => Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255) > 70);
    return l.length ? l.map(light) : null;
  }

  /* ---------- a shell ---------- */
  function launch(cam) {
    const D = 1250 + 650 * rnd(),
      z = cam.position.z - D,
      half = Math.tan((cam.fov * RAD) / 2) * cam.aspect * D,
      x = cam.position.x + (rnd() * 1.7 - 0.85) * half,
      // (where the frame has sky: a little over the roofs … under its upper edge)
      top = (cam.fov / 2 - CAM.cur.pitch) * RAD,
      y1 = cam.position.y + Math.tan(top * (0.36 + 0.46 * rnd())) * D,
      y0 = Math.min(LAND.height(x + ORIGIN.x, z) + 2, y1 - 40),
      keys = Object.keys(KINDS),
      pick = () => (colours || HUES)[Math.floor(rnd() * (colours || HUES).length)],
      hue = c => (Array.isArray(c) ? c : light(c));
    shells.push({
      x: x + ORIGIN.x,
      z,
      y0,
      y1,
      t: 0,
      up: 1.5 + 0.5 * rnd(),
      lean: (rnd() - 0.5) * 24,
      kind: keys[Math.floor(rnd() * keys.length)],
      a: hue(pick()),
      b: hue(pick()),
      big: 0.75 + 0.5 * rnd(),
      // (what the air between leaves of it)
      air: 1 - 0.85 * smoothstep(SKY.U.fogNear.value, SKY.U.fogFar.value, D),
      trail: 0,
    });
    count.shells++;
  }
  function burst(s) {
    const K = KINDS[s.kind],
      n = Math.round(K.n * (QUALITY.low ? 0.4 : 1) * (0.7 + 0.3 * s.big)),
      gold = [1, 0.68, 0.3],
      v0 = K.v * s.big,
      tilt = rnd() * Math.PI,
      lean = 0.5 + rnd() * 0.8,
      k = 2.3 * s.air;
    count.bursts++;
    for (let i = 0; i < n; i++) {
      // (evenly over the sphere: a spiral of them; a ring lies aslant)
      let d;
      if (s.kind === 'ring') {
        const a = (i / n) * 2 * Math.PI;
        d = [Math.cos(a), Math.sin(a) * Math.cos(lean), Math.sin(a) * Math.sin(lean)];
        d = [d[0] * Math.cos(tilt) - d[1] * Math.sin(tilt), d[0] * Math.sin(tilt) + d[1] * Math.cos(tilt), d[2]];
      } else {
        const u = 1 - (2 * (i + 0.5)) / n,
          a = i * 2.39996 + tilt,
          r = Math.sqrt(1 - u * u);
        d = [r * Math.cos(a), u, r * Math.sin(a)];
      }
      const w = v0 * (s.kind === 'ring' ? 1 : 0.86 + 0.18 * rnd()),
        c = K.gold ? gold : i % 3 && s.big > 0.9 ? s.a : s.b;
      SPARKS.fly(s.x - ORIGIN.x, s.y1, s.z, {
        v: d.map(q => q * w),
        life: K.life * (0.75 + 0.4 * rnd()),
        brake: K.brake,
        g: K.g,
        tail: K.tail,
        twinkle: K.twinkle || 0,
        col: c.map(q => (q * 0.94 + 0.06) * k),
        r: 0.85,
      });
    }
    SPARKS.fly(s.x - ORIGIN.x, s.y1, s.z, {
      v: [0, 0, 0],
      g: 0,
      life: 0.45,
      glow: true,
      col: s.a.map(q => (0.4 + 0.6 * q) * 1.1 * s.air),
      r: 95 * s.big,
    });
    const c = K.gold ? gold : s.a;
    color.setRGB(...c);
    glow = Math.min(1, glow + 0.55 * s.big);
  }

  /* ---------- the step ---------- */
  /* the town they are over: the one the frame is at */
  function town(cx) {
    for (const p of LINE.places) if (!p.border && p.city != null && Math.abs(p.x - cx) < p.half + 250) return p;
    return null;
  }
  function update(dt, cam) {
    glow = glow > 0.01 ? glow * Math.exp(-dt * 1.7) : 0;
    const w = JOURNEY.where(),
      p = town(cam.position.x + ORIGIN.x),
      W = WEATHER.cur,
      dark = SKY.state.el < DARK && TUBE.dark < 0.1;
    let go = false;
    asked = Math.max(0, asked - dt);
    feast = '';
    if (p && w && (dark || asked)) {
      const iso = WORLD.countries[WORLD.cities[p.city].country].iso,
        ms = skyMs(w.lon) + (w.lon / 15) * 3600e3;
      feast = forced || (asked ? 'newyear' : kept(ms, iso));
      // (none into a fog, a downpour or a gale)
      go = !!feast && (asked > 0 || (W.fog < 0.5 && W.rain < 0.6 && W.wind < 2.4));
      if (go) {
        colours = feast === 'national' ? flag(iso) : null;
        show(dt, cam, thick(ms) * { town: 0.55, city: 0.8, big: 1.05, metropolis: 1.3 }[p.size]);
      }
    }
    if (!go) {
      left = 0;
      wait = Math.min(wait, 8);
    }
    for (const s of shells) {
      s.t += dt;
      const u = Math.min(1, s.t / s.up),
        y = lerp(s.y0, s.y1, 1 - (1 - u) * (1 - u));
      // (its tail as it climbs)
      if (u < 1)
        for (s.trail += dt * (QUALITY.low ? 14 : 34); s.trail > 1; s.trail--)
          SPARKS.fly(s.x - ORIGIN.x + s.lean * (u - 1), y, s.z, {
            v: [(rnd() - 0.5) * 3, -4 * rnd(), 0],
            life: 0.35 + 0.4 * rnd(),
            brake: 1,
            g: 6,
            col: [1.5 * s.air, 0.95 * s.air, 0.45 * s.air],
            r: 0.4,
          });
      // (up there it waits for a beat, half a second at the most)
      const over = s.t - s.up;
      if (over >= 0 && (AUDIO.on < 0.3 || AUDIO.beat || over > 0.5)) {
        burst(s);
        s.done = true;
      }
    }
    shells = shells.filter(s => !s.done);
    seen = clamp(seen + (API.on || glow > 0.05 ? dt : -dt) / 2, 0, 1);
  }
  /* shows of some minutes, a pause between them; a finale at the end of each */
  function show(dt, cam, k) {
    if (asked) left = asked + dt;
    if (left <= 0) {
      if ((wait -= dt * k) > 0) return;
      left = 150 + 210 * rnd();
      count.shows++;
    }
    left -= dt;
    due -= dt * k * AUDIO.mix(0.55, 1.5, AUDIO.calm) * (left < 14 ? 3 : 1);
    if (due <= 0) {
      due = 0.4 + 2.4 * rnd() * rnd();
      for (let n = rnd() < 0.2 ? 3 : 1; n > 0; n--) launch(cam);
    }
    if (left <= 0) {
      left = 0;
      wait = 240 + 480 * rnd();
    }
  }
  function reset() {
    shells = [];
    left = glow = seen = 0;
    wait = 8;
  }
  const API = {
    DAY,
    KINDS,
    kept,
    update,
    reset,
    count,
    color,
    /* a show now, so many seconds long (at a town, whatever the day) */
    ask: (sec = 60) => (asked = sec),
    /* one goes on: the camera looks up a little, the sky is kept sharp */
    get on() {
      return left > 0 || shells.length > 0;
    },
    get feast() {
      return feast;
    },
    /* … 0 … 1, coming and going in two seconds */
    get seen() {
      return seen;
    },
    /* the light of the last bursts, 0 … 1, of `color` */
    get glow() {
      return glow;
    },
  };
  return API;
})();
