'use strict';
/* Awards, and what they open (stage 8, part 2; the list is the user's, 2026-12-23). PURE: no THREE, no DOM; it reads the
   log (js/log.js) and says what of the list is earned and how far the rest has come.
   - `LIST`: a row an award: its name, what for (`how`), how much (`of`) of what in the log (`get`), its medal (`pic`,
     `tier`: 1 bronze, 2 silver, 3 gold), what it opens: a paint or an ornament. `hidden`: not told until it is earned.
   - `PAINTS`: colours for the whole train (js/flair.js gives them to every vehicle); `EXTRAS`: what it can carry.
   Kilometres are those the train has really run before one's eyes (`S.road`; the user: "so that the speed-up has no
   effect"), but for a trip's length, which is the route's.
   What was earned stays earned: `S.awards`, id → when. **An id is in people's logs: never changed, nor given to something
   else.** A new award is a row. Whatever could be had before there were awards is free as ever. */
const AWARDS = (() => {
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0),
    top = q => (q ? q[0] : 0);
  // prettier-ignore
  const LIST = [
    { id: 'trip1', name: 'All aboard', how: 'Bring a trip to its end', of: 1, get: S => S.trips, pic: 'flag', tier: 1, extra: 'pennant' },
    { id: 'road1', name: 'Run in', how: 'Run 1,000 km', of: 1000, get: S => S.road, pic: 'rail', tier: 1, extra: 'stripe', unit: 'km' },
    { id: 'road10', name: 'Known by name', how: 'Run 10,000 km', of: 10000, get: S => S.road, pic: 'rail', tier: 2, extra: 'plate', unit: 'km' },
    { id: 'road40', name: 'Round the world', how: 'Run 40,000 km', of: 40000, get: S => S.road, pic: 'globe', tier: 3, paint: 'meridian', unit: 'km' },
    { id: 'road384', name: 'To the Moon', how: 'Run 384,000 km', of: 384000, get: S => S.road, pic: 'moon', tier: 3, paint: 'moon', unit: 'km' },
    { id: 'far3', name: 'Long-distance', how: 'A single trip of 3,000 km', of: 3000, get: S => top(S.trip), pic: 'arrow', tier: 1, paint: 'express', unit: 'km' },
    { id: 'far10', name: 'Transcontinental', how: 'A single trip of 10,000 km', of: 10000, get: S => top(S.trip), pic: 'arrow', tier: 3, paint: 'continental', unit: 'km' },
    { id: 'city10', name: 'On the timetable', how: 'Stop in 10 cities', of: 10, get: () => LOG.cities.size, pic: 'city', tier: 1, extra: 'boards' },
    { id: 'city50', name: 'Night mail', how: 'Stop in 50 cities', of: 50, get: () => LOG.cities.size, pic: 'city', tier: 2, paint: 'mail' },
    { id: 'city200', name: 'Welcomed everywhere', how: 'Stop in 200 cities', of: 200, get: () => LOG.cities.size, pic: 'city', tier: 2, extra: 'wreath' },
    { id: 'city500', name: 'The golden train', how: 'Stop in 500 cities', of: 500, get: () => LOG.cities.size, pic: 'city', tier: 3, extra: 'gold' },
    { id: 'land5', name: 'Abroad', how: 'See 5 countries', of: 5, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 1, extra: 'flags' },
    { id: 'land25', name: 'Diplomat', how: 'See 25 countries', of: 25, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 2, paint: 'diplomat' },
    { id: 'land75', name: 'Atlas', how: 'See 75 countries', of: 75, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 3, paint: 'atlas' },
    { id: 'whole1', name: 'From end to end', how: 'Stop in every city of a country that has ten or more', of: 1, get: () => whole().length, pic: 'flag', tier: 3, extra: 'flag' },
    { id: 'border10', name: 'Papers, please', how: 'Cross 10 borders', of: 10, get: S => S.borders, pic: 'gate', tier: 2, paint: 'international' },
    { id: 'gauge5', name: 'Broad and narrow', how: 'Change the gauge 5 times', of: 5, get: S => S.gauges, pic: 'rail', tier: 2, extra: 'buffer' },
    { id: 'equator1', name: 'Crossing the line', how: 'Cross the equator', of: 1, get: S => S.equator, pic: 'sun', tier: 2, paint: 'tropics' },
    { id: 'polar1', name: 'Beyond the Arctic circle', how: 'Go north of 66.5° N', of: 1, get: S => (top(S.north) >= 66.5 ? 1 : 0), pic: 'snow', tier: 2, extra: 'plough' },
    { id: 'high3', name: 'Thin air', how: 'Climb to 3,000 m', of: 3000, get: S => top(S.high), pic: 'peak', tier: 2, paint: 'alps', unit: 'm' },
    { id: 'ferry3', name: 'Sea legs', how: 'Take 3 ferries', of: 3, get: S => S.ferry, pic: 'wave', tier: 1, extra: 'buoy' },
    { id: 'strait1', name: 'Over and under', how: 'Cross the sea by a bridge or a tunnel', of: 1, get: S => S.bridge + S.tunnel, pic: 'wave', tier: 2, paint: 'breeze' },
    { id: 'river100', name: 'A hundred rivers', how: 'Cross 100 rivers', of: 100, get: S => sum(S.rivers), pic: 'wave', tier: 2, paint: 'river' },
    { id: 'night5', name: 'Sleeper', how: 'Run 5,000 km by night', of: 5000, get: S => S.roadNight, pic: 'moon', tier: 2, paint: 'midnight', unit: 'km' },
    { id: 'people10', name: 'Full coaches', how: 'Carry 10,000 passengers', of: 10000, get: S => S.people, pic: 'seat', tier: 2, paint: 'retro' },
    { id: 'tonnes50', name: 'Heavy haul', how: 'Deliver 50,000 tonnes', of: 50000, get: S => S.tonnes, pic: 'weight', tier: 2, paint: 'industrial', unit: 't' },
    { id: 'sight10', name: 'Out of the window', how: 'See 10 landmarks', of: 10, get: S => S.sights.size, pic: 'eye', tier: 1, paint: 'postcard' },
    { id: 'sight50', name: 'Sightseer', how: 'See 50 landmarks', of: 50, get: S => S.sights.size, pic: 'eye', tier: 2, extra: 'camera' },
    { id: 'sight150', name: 'Museum piece', how: 'See 150 landmarks', of: 150, get: S => S.sights.size, pic: 'eye', tier: 3, paint: 'museum' },
    { id: 'aurora1', name: 'Curtains of light', how: 'See the polar lights', of: 1, get: S => S.met.aurora || 0, pic: 'star', tier: 3, paint: 'aurora', hidden: true },
    { id: 'rocket1', name: 'Lift-off', how: 'See a rocket launched', of: 1, get: S => S.met.rocket || 0, pic: 'star', tier: 3, paint: 'space', hidden: true },
    { id: 'meteor1', name: 'Make a wish', how: 'See a meteor', of: 1, get: S => S.met.meteor || 0, pic: 'star', tier: 1, extra: 'star', hidden: true },
    { id: 'newyear1', name: 'Happy New Year', how: 'Be under way as the year turns', of: 1, get: S => S.met.newyear || 0, pic: 'snow', tier: 2, extra: 'garland', hidden: true },
  ];
  /* body; belt: the band of the windows (else the body's colour); band: the stripe under them; `all`: the wagons too */
  // prettier-ignore
  const PAINTS = {
    meridian: { name: 'Meridian', body: 0x1a2f5c, band: 0xd9a441, roof: 0x39424f, trim: 0xd9a441 },
    moon: { name: 'Moon', body: 0xc3c9d1, belt: 0x5b6573, band: 0x2f3846, roof: 0x6b7480, trim: 0xe8ebef },
    express: { name: 'Express', body: 0x9c1f26, belt: 0xefe4c6, band: 0xd9a441, roof: 0x5a5d60, trim: 0xefe4c6 },
    continental: { name: 'Transcontinental', body: 0x1f4a3a, belt: 0xf0b429, band: 0xc8371f, roof: 0x3c4240, trim: 0xf0b429 },
    mail: { name: 'Night Mail', body: 0xe3ad1a, belt: 0x22262b, band: 0x22262b, roof: 0x4b4e52, trim: 0xf4f0e4 },
    diplomat: { name: 'Diplomat', body: 0x22262e, band: 0xc9ced4, roof: 0x4a4e55, trim: 0xc9ced4 },
    atlas: { name: 'Atlas', body: 0x1d6f73, belt: 0xefe2bf, band: 0xb5562c, roof: 0x59605f, trim: 0xefe2bf },
    international: { name: 'International', body: 0x23407e, belt: 0xeeeee8, band: 0xc2262d, roof: 0x666b70, trim: 0xeeeee8 },
    tropics: { name: 'Tropics', body: 0x17a398, belt: 0xffdf9a, band: 0xf26b3a, roof: 0xd8d2c2, trim: 0xffdf9a },
    alps: { name: 'Alps', body: 0xc4271f, band: 0xf2f2ec, roof: 0xb4b8bc, trim: 0xf2f2ec },
    breeze: { name: 'Sea Breeze', body: 0xe9efef, belt: 0x4c97c8, band: 0x1f5f93, roof: 0x8fa3ad, trim: 0x1f5f93 },
    river: { name: 'River', body: 0x3f719b, belt: 0xcfe0e4, band: 0x8dbf8f, roof: 0x5f6b72, trim: 0xcfe0e4 },
    midnight: { name: 'Midnight', body: 0x151b33, band: 0x6d80e0, roof: 0x20253a, trim: 0x9fb0f5 },
    retro: { name: 'Retro', body: 0x5e3022, belt: 0xf0e2c0, band: 0xc79a3c, roof: 0xd6d2c6, trim: 0xc79a3c },
    industrial: { name: 'Industrial', body: 0x5c6166, band: 0xf2b705, roof: 0x3d4144, trim: 0xf2b705, all: true },
    postcard: { name: 'Postcard', body: 0xf1e3c2, belt: 0x2f8f8a, band: 0xd9482b, roof: 0x9b9384, trim: 0xd9482b },
    museum: { name: 'Museum', body: 0x5b1626, band: 0xc79a3c, roof: 0x34302f, trim: 0xc79a3c },
    aurora: { name: 'Aurora', body: 0x123c46, belt: 0x2fc489, band: 0x9b5de5, roof: 0x1d2b3a, trim: 0x9be8c4 },
    space: { name: 'Lift-off', body: 0xe6e9ec, belt: 0x1a1e27, band: 0xf0561d, roof: 0x3a3f47, trim: 0xf0561d },
  };
  const EXTRAS = {
    pennant: 'Pennant',
    stripe: 'White stripe',
    plate: 'Name plate',
    boards: 'Route boards',
    wreath: 'Wreath',
    gold: 'Gold trim',
    flags: 'Flags of the country',
    flag: 'Flag on the side',
    buffer: 'Striped buffer beam',
    plough: 'Snow plough',
    buoy: 'Lifebuoy',
    camera: 'Camera on the cab',
    star: 'Star',
    garland: 'String of lights',
  };
  const BY = Object.fromEntries(LIST.map(a => [a.id, a]));

  /* the countries of ten cities and more in every one of which the train has stopped */
  const OF = new Map();
  for (const c of WORLD.cities) {
    if (!OF.has(c.country)) OF.set(c.country, []);
    OF.get(c.country).push(c.id);
  }
  let seen = -1,
    all = [];
  function whole() {
    if (seen !== LOG.cities.size) {
      seen = LOG.cities.size;
      all = [...OF]
        .filter(([, l]) => l.length >= 10 && l.every(id => LOG.cities.has(id)))
        .map(([c]) => WORLD.countries[c].iso);
    }
    return all;
  }

  const has = id => !!LOG.S.awards[id],
    /* how far: 0 … `of` */
    got = a => (has(a.id) ? a.of : Math.min(a.of, Math.max(0, a.get(LOG.S) || 0)));
  /* what is newly earned → its rows, written into the log at `ms` */
  function check(ms) {
    const out = [];
    for (const a of LIST)
      if (!has(a.id) && a.get(LOG.S) >= a.of) {
        LOG.S.awards[a.id] = ms;
        out.push(a);
      }
    return out;
  }
  const by = (k, key) => LIST.find(a => a[k] === key),
    open = (k, key) => {
      const a = by(k, key);
      return !!a && has(a.id);
    };
  return {
    LIST,
    PAINTS,
    EXTRAS,
    BY,
    whole,
    has,
    got,
    check,
    paint: k => open('paint', k),
    extra: k => open('extra', k),
    paints: () => Object.keys(PAINTS).filter(k => open('paint', k)),
    extras: () => Object.keys(EXTRAS).filter(k => open('extra', k)),
    /* what an award opens, in words */
    gift: a => (a.paint ? `Paint “${PAINTS[a.paint].name}”` : EXTRAS[a.extra]),
  };
})();
