# Sleeper — the models stage (brief)

Everything the wallpaper shows is built **in code** (no model files, no images): procedural builders that return
three.js objects, shown first in a showroom page and on review sheets, then used by the later stages. This file is the
brief for that stage: the conventions every builder keeps, the budgets, then the catalogue — what to build, its size,
what moves, what must read at the camera's distance. Original designs only: families of real trains and buildings are
the inspiration ("after"), never a copy of a named class, never a marque, logo, operator or real livery. Country flags
are drawn (border posts); city landmarks are a later, separate stage.

Read first: `CLAUDE.md` (rules, lessons), `CONCEPT.md` §4 (stations, infrastructure), §6 (themes), `js/land.js` (the
corridor, the track geometry helpers `box` / `quad` / `geom`), `js/train.js` (the stand-in this replaces). Sibling code
worth reading: CarrierWallpaper `js/models.js` (`M`, `box`, `cyl`, `taper`, `mergeStatic`, `disposeTree`), Fishy
`js/kit.js` (a part kit with smooth normals and decals) and its `models.html` showroom.

## 1. How the camera sees them (what detail is worth making)

- Perspective, 22° vertical field, 150 m away on the line (cruise), 230 m and 34° down (risen at stations). At 1080 px
  high a pixel is **about 5 cm** at the train (2.5 cm on a 4K screen, 7–8 cm risen). So: silhouettes, window rows,
  doors, roof equipment, bogies, couplers, handrails as thin boxes — yes; rivets, text smaller than 30 cm — no.
- Seen from the side and a little above: the **side and the roof** matter most; the ends are seen only at the nose of
  the locomotive and at gaps between cars; the underside never.
- Day and night: everything that would light up at night (windows, headlights, tail lights, marker lights, station
  lamps, signals) has an **emissive part** driven by a uniform / material property — lamps are not lights (no
  `PointLight` per lamp; the scene has three fixed lights).
- Low sun and long shadows: models cast shadows — keep them closed (no open boxes that leak light).

## 2. Conventions for every builder

- **Units metres, Y up.** Vehicles: **+X is the front** (the way the train runs), origin at the vehicle's **centre,
  on the rail top** (y = 0 is the top of the rail; the scene adds `LAND.RAIL_Y`), Z across (+Z the camera's side).
  Buildings and infrastructure: origin at ground level, the track side facing −Z… stated per kind below.
- A builder is `build<Thing>(opts) → { group, length?, width?, bogies?, couplers?, tick(dt, st), dispose() }`:
  - `opts`: `{ theme, gauge, livery, seed, variant, load }` as the kind needs; **same opts → same model** (seeded
    stream from `seeded()`, never `Math.random`);
  - `bogies`: x of each bogie / axle-set centre (the train puts them on the rails and turns them on curves);
    `couplers`: x of the front and rear coupler faces (the consist spaces vehicles by them);
  - `tick(dt, st)`: animates what moves, `st` = `{ v (m/s), wheelTurn (rad), night (0–1), doors (0–1),
    pantograph (0–1), load (0–1), smoke (0–1), lights: { head, tail, cab } }`.
- **Static merge**: at the end of a builder, every static mesh is merged (CarrierWallpaper's `mergeStatic`: by material
  kind, colours baked into vertex colours). Everything that moves, turns or toggles `visible` at run time is a
  **dynamic node**, kept out of the merge and named: bogies, wheelsets, side rods, pantographs, doors, loads,
  smoke/steam emitter anchors, lamps that switch. Never change the colour of a merged material at run time.
- **Materials**: a small shared set (cached, `userData.shared = true`): paint (vertex colour), metal (darker, a little
  metalness), glass (dark, glossy), rubber/black, emissive (windows, lamps; one uniform for "night"). Liveries are
  **colour slots** baked into vertex colours (`livery = { body, band, roof, ends, frame, ... }` → a new merged geometry
  per livery, cached per (model, livery)), not separate materials per car.
- **Budgets** (after the merge): locomotive ≤ 8k triangles and ≤ 6 draw calls; car ≤ 4k and ≤ 4; a station building
  ≤ 30k; a whole big station ≤ 80k and ≤ 30 draw calls; buildings and trees that repeat are **instanced**. WebGPU: ≤ 8
  vertex buffers per pipeline (position, normal, color, uv + instance attributes).
- Geometry is made **once per kind/variant/livery** and shared by every use (clones of a template, or instances); no
  geometry per spawn. `dispose()` frees what is not shared; a removed mesh also needs `forget()` (CLAUDE.md).
- Normals: flat for hard edges (boxes), smooth for rounded bodies (cab noses, tanks, boilers); faces wound
  consistently (outward). No zero-area or NaN triangles (a test checks).
- Text on models (station names, car numbers, destination boards): drawn into a small canvas texture once per
  string, local script **and** Latin beside it for station signs; fonts drawn by the page's canvas — check the
  script renders in CEF (Cyrillic, CJK, Devanagari, Tamil, Arabic, Thai…); a script that does not gets Latin only.

## 3. Rolling stock — five themes × locomotives and cars

Every theme has its gauge (car widths follow it), 2–4 locomotives, a passenger set and a freight set, and 3+ liveries
(one default, others unlocked by awards later). Dimensions are typical; exact numbers are the builder's.

| Theme | Gauge | Width / height envelope | Feel |
|---|---|---|---|
| Soviet / 1520 | 1520 | 3.4 × 5.3 m | heavy, long, green / red / grey, roof vents, ribbed sides |
| European | 1435 | 2.9 × 4.3 m | short, clean, white / blue / red bands, pantographs everywhere |
| North American | 1435 | 3.2 × 6.1 m (double stack) | very long freights, big hoods, yellow / grey / black |
| East Asian | 1435 (China, high-speed) / 1067 (Japan) | 3.4 × 4.5 m / 2.95 × 4.1 m | sleek, white with a colour band, precise |
| Indian | 1676 | 3.25 × 4.5 m | bright (blue / red / maroon / cream), barred windows, people at the doors |

**Locomotives** (each: cab(s) with windows, headlights, marker lights; roof equipment; bogies with wheelsets visible
through the frame; a driver silhouette in the cab; animated: wheels, pantograph up/down where electric, exhaust
emitter anchor where diesel / steam):

- Soviet: twin-section freight electric (two cabs back to back, 2 × Bo-Bo, ribbed sides, two pantographs); passenger
  electric (Co-Co, rounded cab, one body); twin-section freight diesel (Co-Co + Co-Co, big radiator roof); centre-cab
  shunter; heritage streamlined steam 4-8-4 with tender (side rods animated, smoke).
- European: universal Bo-Bo electric (flat sloped cab); push-pull commuter set's driving trailer; Co-Co freight diesel
  ("66"-like box); small shunter.
- North American: six-axle road diesel with wide cab and long hood (built to be coupled 2–3 in a row, one reversed);
  heritage streamlined cab unit (passenger, "F"-like nose); switcher.
- East Asian: high-speed EMU **end car** with a long nose (8–16-car sets: end car, intermediate car, pantograph car —
  articulated or not); commuter EMU (stainless, 4 doors a side); twin-unit freight electric; heavy Chinese-style
  freight electric (Co-Co / 2 × Bo-Bo).
- Indian: Co-Co passenger electric (sloped cab, broad gauge); long-hood Co-Co diesel (Alco-like profile, cab at one
  end); optional hill-line narrow-gauge steam (tiny 0-4-0 tank engine) for later.

**Passenger cars** (windows as emissive rows; doors that open at stations; interior silhouettes — seats, people —
seen through lit windows at night; diaphragms between cars):

- Soviet: open-plan sleeper ("platzkart"-like, 24.5 m, small windows, roof vents), compartment sleeper, 1st-class
  sleeper, dining car, baggage / mail car.
- European: intercity coach (26.4 m, big windows), double-deck coach, couchette / night car, bistro car.
- North American: double-deck long-distance coach, sleeper, diner, **sightseeing car** with glass roof, baggage car.
- East Asian: EMU intermediate cars (from the high-speed and commuter sets); Chinese-style long-distance coach (green
  / red with a yellow band), sleeper.
- Indian: general (crowded, people at the open doors and on the steps), sleeper class (barred windows), AC coach
  (tinted windows, sealed), pantry car, guard / luggage van.

**Freight cars** (with **visible loads** that change with `load` 0–1 — empty, loaded — and that are loaded / unloaded
at the freight terminals of stage 4):

- Boxcar / covered van (sliding doors), open wagon / gondola (coal or ore heap as a dynamic load mesh), covered hopper
  (grain, cement), tank car (oil, chemicals; dome, ladder, walkway), flatcar with containers (20' / 40' boxes in
  several colours, generic markings; **double-stack well cars** for North America), log car (stakes and a log pile),
  car carrier (open two-deck in Europe / enclosed tri-level in America, with car silhouettes), centre-beam lumber
  flat (America), caboose (America, heritage), Indian BOXN-like open wagon and covered van, small Japanese 12-ft
  containers on flats.

**Consist details**: couplers per region (Russian automatic, European buffers + screw link, American knuckle), the
gap and diaphragm between passenger cars, tail lights on the last vehicle, the locomotive's headlight by night.

## 4. Railway infrastructure

Per region style where the real world differs (Soviet, European, North American, East Asian, Indian):

- **Track kit**: straight (exists, `js/land.js`), curves, **turnouts** (points, frog, check rails, switch machine) and
  crossovers, buffer stops, sidings; track on concrete / wooden sleepers; slab track for high-speed.
- **Catenary**: single masts with cantilevers (Europe), **portal frames** over several tracks (Soviet), headspans,
  high-speed simple catenary; wires as thin geometry along the masts.
- **Signals**: colour-light signals per region (Russian, European, North American searchlight / LED heads, Indian,
  Chinese), **semaphores** (Indian branch lines, heritage); signal box / interlocking building per region.
- **Level crossings**: barriers (animated), flashing lights (emissive, animated), crossing booth, road surface across
  the track, cars and trucks waiting (from §6).
- **Lineside**: mileposts / km posts (with numbers), gradient posts, telegraph poles (exist), relay cabinets, fences,
  noise walls near cities, power line pylons crossing the line.
- **Bridges**: steel truss (through and deck), plate girder, stone arch viaduct, concrete viaduct, **long sea bridge**
  (repeated spans with piers in water), bridge over a road; built as repeatable spans so any length works.
- **Tunnel portals** per region (stone, concrete), with a cut-away band for the tunnel view (CONCEPT §5).
- **Train ferry**: a ferry with a rail deck and an opening stern, the **ferry slip** (link span) on shore, the train
  rolling on; the ferry at sea with the train aboard.

## 5. Stations and railway places

- **Passenger stations by population** × region style (5 × 4):
  - < 300k: halt / small station — one building, two side platforms, a shelter;
  - 300k–1M: city station — building, island platforms, footbridge or underpass stairs, canopies;
  - 1–5M: big station — train shed or long canopies over 6–12 tracks, concourse building;
  - \> 5M: hub — a large terminal building, many tracks, towers behind (from §6's skyline).
  - Furniture: benches, lamps (emissive), clocks, **split-flap departure board** (animated), name signs (local script
    + Latin), waiting people (instanced low-poly figures: standing, walking, sitting, with luggage; a few colour sets).
- **Freight terminals** (chosen by cargo, stage 4): container terminal (gantry crane — animated — and stacks), grain
  elevator with a loading spout, coal loader / tipple, oil loading rack (gantry with arms), sawmill with log piles,
  car loading ramp, goods shed.
- **Railway facilities**: marshalling yard (hump, retarders, control tower, floodlight masts), locomotive depot (shed,
  fuel rack, sand tower; turntable for heritage steam), water tower and coaling stage, crew buildings.
- **Border post**: customs building, inspection canopy over the track, barrier, **flags on masts** (a flag texture per
  country drawn in code; the user wants flags), a sign with the country names.
- **Gauge-change shed**: a long hall with **lifting jacks** (animated: cars rise, bogies roll out and in) and both
  gauges' rails; a variable-gauge "changer" for passenger sets.

## 6. The land around the line (per biome and region)

- **Vegetation**: conifer (spruce, pine), birch, broadleaf (oak, beech), poplar rows, palm, acacia, bamboo, shrubs,
  reeds, grass tufts, crops (wheat, corn, rice paddies in water), vineyards; instanced, 2–3 shapes each with colour
  variety; seasonal colours (autumn, bare winter, snow load) as instance colours or variants.
- **Houses and settlements** per region: Russian wooden house with carved windows, Soviet five-storey panel block,
  European brick / timber houses with tiled roofs and a church spire (generic), American farmhouse + barn + silo +
  water tower, suburban houses, Asian tiled-roof houses, Chinese / Japanese mid-rise blocks, Indian flat-roof concrete
  houses with water tanks, small temples / mosques / churches as generic forms (no real buildings).
- **City skyline** (far band): a generator of blocks and towers, heights by population and region, windows emissive at
  night.
- **Industry**: factory halls, chimneys, silos, warehouses, power station with cooling towers, wind turbines (rotors
  animated), oil pump jacks (animated), cranes at ports.
- **Roads and road vehicles**: road ribbons, cars, trucks, buses, tractors — generic, per region (left-hand traffic
  where real), a few colours each.
- **Water**: river surface, boats (barge, small boat), ships in port.
- **Animals** per biome (low-poly, a gait or two): cows, horses, sheep, goats, camels, deer, reindeer, kangaroos,
  elephants (India), birds (flocks as instanced sprites or tiny meshes).
- **Sky things**: airliner on approach, helicopter, hot-air balloon (later stages use them).

## 7. Showroom, review, tests

- `models.html`: every builder on a turntable / in a row, a camera like the wallpaper's (and a free orbit), switches
  for day / night, theme, livery, load, doors, pantograph; `?m=<name>&...` to show one (Fishy's `show.js` pattern).
- Review sheets (`tools/preview.config.js`, `-g models`): one sheet per theme (all its vehicles side by side, day and
  night), one per region (stations, infrastructure, houses), one for the land kit. **Read the pictures** — a passing
  test says nothing about the look.
- Tests: every builder — triangle and draw-call budget after the merge, ≤ 8 vertex buffers, no NaN, the vehicle within
  its gauge's envelope, same seed → same geometry, dynamic nodes present and moving in `tick`, no geometry made on a
  second build of a cached kind (`renderer.info.memory.geometries` steady), shaders compiled at warm-up only.

## 8. Order of work (sub-stages, each stopped for review with screenshots)

1. **Kit & showroom**: shared helpers (box, cylinder, taper, extrude along a path, rounded nose, window band, bogie,
   wheelset, coupler, pantograph), material set, liveries, `mergeStatic`, `models.html`, the first test file.
2. **Soviet theme**, complete (locomotives, passenger, freight, loads) — sets the bar for the others.
3. **European**, **North American**, **East Asian**, **Indian** themes.
4. **Railway infrastructure** (§4).
5. **Stations and railway places** (§5).
6. **The land kit** (§6).
