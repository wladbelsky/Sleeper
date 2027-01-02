'use strict';
/* Awards, and what they open (stage 8, part 2; the list is the user's, 2026-12-23). PURE: no THREE, no DOM; it reads the
   log (js/log.js) and says what of the list is earned and how far the rest has come.
   - `LIST`: a row an award: its name, what for (`how`), how much (`of`) of what in the log (`get`), its medal (`pic`,
     `tier`: 1 bronze, 2 silver, 3 gold), what it opens: a paint, an ornament, a special car (or a paint and a car). `hidden`: not told until it is earned.
   - `PAINTS`: colours for the whole train (js/flair.js gives them to every vehicle); `EXTRAS`: what it can carry.
   Kilometres are those the train has really run before one's eyes (`S.road`; the user: "so that the speed-up has no
   effect"), but for a trip's length, which is the route's.
   What was earned stays earned: `S.awards`, id → when. **An id is in people's logs: never changed, nor given to something
   else.** A new award is a row. Whatever could be had before there were awards is free as ever. */
const AWARDS = (() => {
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0),
    top = q => (q ? q[0] : 0),
    fest = (S, k) => (S.fest[k] || 0) / 60,
    /* in how many of a country's cities, named, the train has stopped */
    ids = {},
    been = (cc, ...names) =>
      (ids[cc] = ids[cc] || names.map(n => (WORLD.byName(n, cc) || { id: -1 }).id)).filter(id => LOG.cities.has(id))
        .length;
  /* the awards of a country's cities: { a: the row, got: how many of them it has stopped in, left: the others' ids } */
  const cities = () =>
    LIST.filter(a => a.id.startsWith('land-')).map(a => {
      const got = a.get(LOG.S);
      return { a, got, left: ids[a.id.slice(5).toUpperCase()].filter(id => id >= 0 && !LOG.cities.has(id)) };
    });
  // prettier-ignore
  const LIST = [
    { id: 'trip1', name: 'All aboard', how: 'Complete a trip', of: 1, get: S => S.trips, pic: 'flag', tier: 1, extra: 'plate' },
    { id: 'road1', name: 'Run in', how: 'Run 1,000 km', of: 1000, get: S => S.road, pic: 'rail', tier: 1, paint: 'primer', unit: 'km' },
    { id: 'road10', name: 'Known by name', how: 'Run 10,000 km', of: 10000, get: S => S.road, pic: 'rail', tier: 2, extra: 'names', unit: 'km' },
    { id: 'road40', name: 'Round the world', how: 'Run 40,000 km', of: 40000, get: S => S.road, pic: 'globe', tier: 3, paint: 'meridian', unit: 'km' },
    { id: 'road384', name: 'To the Moon', how: 'Run 384,000 km', of: 384000, get: S => S.road, pic: 'moon', tier: 3, paint: 'moon', unit: 'km' },
    { id: 'far3', name: 'Long-distance', how: 'Make a single trip of 3,000 km', of: 3000, get: S => top(S.trip), pic: 'arrow', tier: 1, paint: 'express', unit: 'km' },
    { id: 'far10', name: 'Transcontinental', how: 'Make a single trip of 10,000 km', of: 10000, get: S => top(S.trip), pic: 'arrow', tier: 3, paint: 'continental', unit: 'km' },
    { id: 'city10', name: 'On the timetable', how: 'Stop in 10 cities', of: 10, get: () => LOG.cities.size, pic: 'city', tier: 1, extra: 'boards' },
    { id: 'city50', name: 'Night mail', how: 'Stop in 50 cities', of: 50, get: () => LOG.cities.size, pic: 'city', tier: 2, paint: 'mail' },
    { id: 'city200', name: 'Welcome everywhere', how: 'Stop in 200 cities', of: 200, get: () => LOG.cities.size, pic: 'city', tier: 2, extra: 'wreath' },
    { id: 'city500', name: 'The golden train', how: 'Stop in 500 cities', of: 500, get: () => LOG.cities.size, pic: 'city', tier: 3, paint: 'gold' },
    { id: 'land5', name: 'Abroad', how: 'See 5 countries', of: 5, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 1, extra: 'bunting' },
    { id: 'land25', name: 'Diplomat', how: 'See 25 countries', of: 25, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 2, paint: 'diplomat' },
    { id: 'land75', name: 'Atlas', how: 'See 75 countries', of: 75, get: S => Object.keys(S.countries).length, pic: 'globe', tier: 3, paint: 'atlas' },
    { id: 'whole1', name: 'From end to end', how: 'Stop in 10 cities of one country, or in all of them if it has fewer', of: 1, get: () => whole().length, pic: 'flag', tier: 3, extra: 'flag' },
    { id: 'border10', name: 'Papers, please', how: 'Cross 10 borders', of: 10, get: S => S.borders, pic: 'gate', tier: 2, paint: 'international' },
    { id: 'gauge5', name: 'Broad and narrow', how: 'Change gauge 5 times', of: 5, get: S => S.gauges, pic: 'rail', tier: 2, car: 'spec-work' },
    { id: 'equator1', name: 'Crossing the line', how: 'Cross the equator', of: 1, get: S => S.equator, pic: 'sun', tier: 2, paint: 'tropics' },
    { id: 'polar1', name: 'Beyond the Arctic Circle', how: 'Go north of 66.5° N', of: 1, get: S => (top(S.north) >= 66.5 ? 1 : 0), pic: 'snow', tier: 2, extra: 'rotary' },
    { id: 'high3', name: 'Thin air', how: 'Climb to 3,000 m', of: 3000, get: S => top(S.high), pic: 'peak', tier: 2, paint: 'alps', unit: 'm' },
    { id: 'ferry3', name: 'Sea legs', how: 'Take 3 ferries', of: 3, get: S => S.ferry, pic: 'wave', tier: 1, extra: 'buoy' },
    { id: 'strait1', name: 'Over and under', how: 'Cross the sea by bridge or tunnel', of: 1, get: S => S.bridge + S.tunnel, pic: 'wave', tier: 2, paint: 'breeze' },
    { id: 'river100', name: 'A hundred rivers', how: 'Cross rivers 100 times', of: 100, get: S => sum(S.rivers), pic: 'wave', tier: 2, paint: 'river' },
    { id: 'night5', name: 'Sleeper', how: 'Run 5,000 km by night', of: 5000, get: S => S.roadNight, pic: 'moon', tier: 2, paint: 'midnight', unit: 'km' },
    { id: 'people10', name: 'Full coaches', how: 'Carry 10,000 passengers', of: 10000, get: S => S.people, pic: 'seat', tier: 2, paint: 'retro' },
    { id: 'tonnes50', name: 'Heavy haul', how: 'Deliver 50,000 tonnes', of: 50000, get: S => S.tonnes, pic: 'weight', tier: 2, paint: 'industrial', unit: 't' },
    { id: 'sight10', name: 'Out of the window', how: 'See 10 landmarks', of: 10, get: S => S.sights.size, pic: 'camera', tier: 1, paint: 'postcard' },
    { id: 'sight50', name: 'Sightseer', how: 'See 50 landmarks', of: 50, get: S => S.sights.size, pic: 'camera', tier: 2, car: 'spec-view' },
    { id: 'sight150', name: 'Museum piece', how: 'See 150 landmarks', of: 150, get: S => S.sights.size, pic: 'camera', tier: 3, paint: 'museum' },
    // (a country's great cities: a paint in its manner, a car found nowhere else — the user, 2026-12-23)
    { id: 'land-ru', name: 'Across eight time zones', how: 'Stop in Moscow, Kazan, Yekaterinburg, Novosibirsk and Vladivostok', of: 5, get: () => been('RU', 'Moscow', 'Kazan', 'Yekaterinburg', 'Novosibirsk', 'Vladivostok'), pic: 'flag', tier: 2, paint: 'khokhloma', car: 'award-samovar' },
    { id: 'land-jp', name: 'Under the blossom', how: 'Stop in Tokyo, Kyoto, Osaka and Hiroshima', of: 4, get: () => been('JP', 'Tokyo', 'Kyoto', 'Osaka', 'Hiroshima'), pic: 'flag', tier: 2, paint: 'sakura', car: 'award-panorama' },
    { id: 'land-in', name: 'By invitation of the maharaja', how: 'Stop in Delhi, Agra, Jaipur and Mumbai', of: 4, get: () => been('IN', 'Delhi', 'Agra', 'Jaipur', 'Mumbai'), pic: 'flag', tier: 2, paint: 'palace', car: 'award-maharaja' },
    { id: 'land-fr', name: 'The grand tour', how: 'Stop in Paris, Lyon, Marseille and Bordeaux', of: 4, get: () => been('FR', 'Paris', 'Lyon', 'Marseille', 'Bordeaux'), pic: 'flag', tier: 2, paint: 'artdeco', car: 'award-saloon' },
    { id: 'land-us', name: 'Coast to coast', how: 'Stop in New York, Chicago, Denver and San Francisco', of: 4, get: () => been('US', 'New York City', 'Chicago', 'Denver', 'San Francisco'), pic: 'flag', tier: 2, paint: 'route', car: 'award-dome' },
    { id: 'land-kz', name: 'The Great Steppe', how: 'Stop in Almaty, Astana, Shymkent and Karagandy', of: 4, get: () => been('KZ', 'Almaty', 'Astana', 'Shymkent', 'Karagandy'), pic: 'flag', tier: 2, paint: 'ornament', car: 'award-yurt' },
    { id: 'land-cn', name: 'The porcelain road', how: 'Stop in Beijing, Xi’an, Shanghai and Guangzhou', of: 4, get: () => been('CN', 'Beijing', 'Xi’an', 'Shanghai', 'Guangzhou'), pic: 'flag', tier: 2, paint: 'porcelain' },
    { id: 'land-eg', name: 'Up the Nile', how: 'Stop in Cairo, Alexandria, Luxor and Aswan', of: 4, get: () => been('EG', 'Cairo', 'Alexandria', 'Luxor', 'Aswān'), pic: 'flag', tier: 2, paint: 'pharaoh' },
    { id: 'land-mx', name: 'Day of the Dead', how: 'Stop in Mexico City, Guadalajara, Puebla and Monterrey', of: 4, get: () => been('MX', 'Mexico City', 'Guadalajara', 'Puebla', 'Monterrey'), pic: 'flag', tier: 2, paint: 'muertos' },
    { id: 'aurora1', name: 'Curtains of light', how: 'See the northern or southern lights', of: 1, get: S => S.met.aurora || 0, pic: 'star', tier: 3, paint: 'aurora', hidden: true },
    { id: 'rocket1', name: 'Lift-off', how: 'See a rocket launch', of: 1, get: S => S.met.rocket || 0, pic: 'rocket', tier: 3, paint: 'space', hidden: true },
    { id: 'meteor1', name: 'Make a wish', how: 'See a meteor', of: 1, get: S => S.met.meteor || 0, pic: 'star', tier: 2, paint: 'stars', hidden: true },
    { id: 'newyear1', name: 'Happy New Year', how: 'Travel for ten minutes between 25 December and 7 January', of: 10, get: S => fest(S, 'newyear'), pic: 'snow', tier: 2, extra: 'garland', hidden: true, unit: 'min' },
    { id: 'halloween1', name: 'Trick or treat', how: 'Travel for ten minutes between 25 October and 2 November', of: 10, get: S => fest(S, 'halloween'), pic: 'pumpkin', tier: 2, extra: 'spooky', hidden: true, unit: 'min' },
    { id: 'valentine1', name: 'With love', how: 'Travel for ten minutes between 10 and 16 February', of: 10, get: S => fest(S, 'valentine'), pic: 'heart', tier: 2, extra: 'rosy', hidden: true, unit: 'min' },
  ];
  /* body; belt: the band of the windows (else the body's colour); band: the stripe under them; `all`: the wagons too.
     What is drawn and written on some of them: js/art.js */
  // prettier-ignore
  const PAINTS = Object.setPrototypeOf({
    meridian: { name: 'Meridian', body: 0x1a2f5c, band: 0xd9a441, roof: 0x39424f, trim: 0xd9a441 },
    moon: { name: 'Moon', body: 0x0c1018, belt: 0x0c1018, band: 0x0c1018, roof: 0x262a32, trim: 0x8d96a3 },
    express: { name: 'Express', body: 0x9c1f26, belt: 0xefe4c6, band: 0xd9a441, roof: 0x5a5d60, trim: 0xefe4c6 },
    continental: { name: 'Transcontinental', body: 0x1f4a3a, belt: 0xf0b429, band: 0xc8371f, roof: 0x3c4240, trim: 0xf0b429 },
    mail: { name: 'Night Mail', body: 0xe3ad1a, belt: 0x1c2740, band: 0xe3ad1a, roof: 0x3a4152, trim: 0x1c2740 },
    diplomat: { name: 'Diplomat', body: 0x22262e, band: 0xc9ced4, roof: 0x4a4e55, trim: 0xc9ced4 },
    atlas: { name: 'Atlas', body: 0x1d6f73, belt: 0x1d6f73, band: 0x1d6f73, roof: 0x59605f, trim: 0xefe2bf },
    international: { name: 'International', body: 0x23407e, belt: 0xeeeee8, band: 0xc2262d, roof: 0x666b70, trim: 0xeeeee8 },
    tropics: { name: 'Tropics', body: 0x17a398, belt: 0x17a398, band: 0x17a398, roof: 0xe6ddc4, trim: 0xffdf9a },
    alps: { name: 'Alps', body: 0xc4271f, band: 0xf2f2ec, roof: 0xb4b8bc, trim: 0xf2f2ec },
    breeze: { name: 'Sea Breeze', body: 0xe9efef, belt: 0xbfdcea, band: 0xe9efef, roof: 0x5e8aa3, trim: 0x1f5f93 },
    river: { name: 'River', body: 0x86ad68, belt: 0x86ad68, band: 0x86ad68, roof: 0x4d6650, trim: 0xe9dca6 },
    midnight: { name: 'Midnight', body: 0x121a3c, belt: 0x121a3c, band: 0x121a3c, roof: 0x1c2138, trim: 0x6d80e0 },
    retro: { name: 'Retro', body: 0xf0e2c0, belt: 0xf0e2c0, band: 0xf0e2c0, roof: 0x6b3a28, trim: 0x7c2f1c },
    industrial: { name: 'Industrial', body: 0x5c6166, band: 0xf2b705, roof: 0x3d4144, trim: 0xf2b705, all: true },
    postcard: { name: 'Postcard', body: 0xf1e3c2, belt: 0x2f8f8a, band: 0xf1e3c2, roof: 0x9b9384, trim: 0xd9482b },
    museum: { name: 'Museum', body: 0x5b1626, band: 0xc79a3c, roof: 0x34302f, trim: 0xc79a3c },
    aurora: { name: 'Aurora', body: 0x0b1c2b, belt: 0x0b1c2b, band: 0x0b1c2b, roof: 0x16222e, trim: 0x3f7f78 },
    // (`chalk`: the works' marks on it, js/flair.js)
    primer: { name: 'Run-in Primer', body: 0x8a9094, band: 0x7d8387, roof: 0x6f7477, trim: 0x9ba1a5, chalk: true },
    gold: { name: 'Gold', body: 0xd09a20, belt: 0xf3dc8a, band: 0x7a4a12, roof: 0x8a6418, trim: 0xfff0b8 },
    // (`stars`: strewn over it by js/flair.js)
    stars: { name: 'Starry Night', body: 0x161f4a, belt: 0x101738, band: 0x33479c, roof: 0x0f1530, trim: 0xe8d58a, stars: true },
    space: { name: 'Lift-off', body: 0xe6e9ec, belt: 0x1a1e27, band: 0xf0561d, roof: 0x3a3f47, trim: 0xf0561d },
    // (in the manner of a country, js/art-lands.js. `soon`: no award opens it yet, and nobody is told of it — take the
    // mark away when a row of LIST does)
    khokhloma: { name: 'Khokhloma', body: 0x15100e, belt: 0x9c1c15, band: 0x15100e, roof: 0x6e1712, trim: 0xe0ab38 },
    sakura: { name: 'Wave and Blossom', body: 0xefdfc0, belt: 0xefdfc0, band: 0xefdfc0, roof: 0x27406f, trim: 0x27406f },
    palace: { name: 'Palace', body: 0xcf7f68, belt: 0xf1dcbc, band: 0xcf7f68, roof: 0xa5553f, trim: 0x15807d },
    artdeco: { name: 'Art Deco', body: 0x101d3c, belt: 0xefe3c6, band: 0xd0a245, roof: 0x232c45, trim: 0xdcae4e },
    route: { name: 'Route', body: 0x2fa7a3, belt: 0x2fa7a3, band: 0x2fa7a3, roof: 0xc4492c, trim: 0xf7ead0 },
    ornament: { name: 'Steppe Ornament', body: 0x1c9ad0, belt: 0x1c9ad0, band: 0x1c9ad0, roof: 0xe9eef0, trim: 0xf7c62f },
    porcelain: { name: 'Porcelain', body: 0xf4f7f9, belt: 0xf4f7f9, band: 0xf4f7f9, roof: 0x1d3f96, trim: 0x17399a },
    pharaoh: { name: 'Pharaoh', body: 0xe6cb91, belt: 0xe6cb91, band: 0xe6cb91, roof: 0x1f3f8a, trim: 0xb5401f },
    muertos: { name: 'Day of the Dead', body: 0x2a1046, belt: 0x2a1046, band: 0x2a1046, roof: 0x180a28, trim: 0xf58a12 },
  }, null);
  const EXTRAS = {
    plate: 'Nameplate',
    names: 'More names for the nameplate',
    boards: 'Route boards',
    wreath: 'Wreath',
    bunting: 'Flags of the countries seen',
    flag: 'Flag on the side',
    buoy: 'Lifebuoy',
    rotary: 'Rotary snow plough',
    garland: 'String of lights',
    spooky: 'Orange lights',
    rosy: 'Pink lights',
  };
  /* special cars (js/stock-special.js), put into the train in the depot */
  const CARS = {
    'spec-view': 'Sightseeing car',
    'spec-work': 'Workshop car',
    'award-samovar': 'Samovar dining car',
    'award-panorama': 'Panorama car',
    'award-maharaja': 'State car',
    'award-saloon': 'Art Deco saloon',
    'award-dome': 'Dome car',
    'award-yurt': 'Yurt car',
  };
  /* the feasts (as in fishy): from … to, month and day, the PC's own calendar */
  const FESTS = [
    { id: 'newyear', from: [12, 25], to: [1, 7] },
    { id: 'halloween', from: [10, 25], to: [11, 2] },
    { id: 'valentine', from: [2, 10], to: [2, 16] },
  ];
  /* the feast a day (month 1 … 12) belongs to, or '' */
  function feast(m, d) {
    const n = m * 100 + d;
    for (const f of FESTS) {
      const a = f.from[0] * 100 + f.from[1],
        b = f.to[0] * 100 + f.to[1];
      if (a <= b ? n >= a && n <= b : n >= a || n <= b) return f.id;
    }
    return '';
  }
  const BY = Object.fromEntries(LIST.map(a => [a.id, a]));

  /* the countries in MANY cities of which the train has stopped, or in all there are (the user, 2026-12-23: a small one
     counts as well; every city of a great one was too much to ask) */
  const MANY = 10;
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
        .filter(([, l]) => l.filter(id => LOG.cities.has(id)).length >= Math.min(MANY, l.length))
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
    cities,
    PAINTS,
    EXTRAS,
    CARS,
    FESTS,
    feast,
    BY,
    whole,
    has,
    got,
    check,
    paint: k => open('paint', k),
    extra: k => open('extra', k),
    car: k => open('car', k),
    cars: () => Object.keys(CARS).filter(k => open('car', k)),
    /* those there is a way to */
    told: () => Object.keys(PAINTS).filter(k => !PAINTS[k].soon),
    paints: () => Object.keys(PAINTS).filter(k => open('paint', k)),
    extras: () => Object.keys(EXTRAS).filter(k => open('extra', k)),
    /* what an award opens, in words */
    gift: a =>
      [a.paint && `Livery “${PAINTS[a.paint].name}”`, a.car && CARS[a.car], a.extra && EXTRAS[a.extra]]
        .filter(Boolean)
        .join(', '),
  };
})();
