# Sleeper — the models stage (brief)

Everything the wallpaper shows is built **in code** (no model files, no images): procedural builders that return
three.js objects, shown first in a showroom page and on review sheets, then used by the later stages. This file is the
brief for that stage: the conventions every builder keeps, the budgets, then the catalogue — what to build, its size,
what moves, what must read at the camera's distance. Original designs only: families of real trains and buildings are
the inspiration ("after"), never a copy of a named class, never a marque, logo, operator or real livery. Country flags
are drawn (border posts); city landmarks are a later, separate stage.

Read first: `CLAUDE.md` (rules, lessons, "The models"), `CONCEPT.md` §4 (stations, infrastructure), §6 (themes),
`js/kit.js` and `js/stock.js` (the kit and the parts — §2 below), `js/stock-soviet.js` (the vehicles that set the
bar), `js/land.js` (the corridor). Look at everything in `models.html` before and after touching it.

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

## 2. Conventions for every builder (as built in sub-stage 1: `js/kit.js`, `js/stock.js`)

- **Units metres, Y up.** Vehicles: **+X is the front** (the way the train runs), origin at the vehicle's **centre,
  on the rail top** (y = 0 is the top of the rail; the scene adds `LAND.RAIL_Y`), Z across (+Z the camera's side).
  Buildings and infrastructure: origin at ground level, the track side facing −Z… stated per kind below.
- **One writer, one material** (`KIT`): a builder writes parts into the open writer — `box / slab / cyl / tube / lathe /
  surf / loft / prism / plate / cap / capSym`, a body's cross-section (`section`), flat things on a wall's own plane
  (`side` / `end` frames: `rect / rrect / circ / poly / pane / lamp / greek`), frames (`at`, `sym` for both sides) —
  and it closes into a **template**: welded, indexed, without its paint. Every vertex has a **kind** (`KIND`: paint,
  metal, glass, lamp, dark, wheel) the one shader shades, and either a colour of its own or a **livery slot**.
- **One mesh a model, one draw call.** Nothing is a separate node: what moves is written inside `K.rig(bone, …)` and
  follows that **bone** — a rigid transform about a pivot, per mesh (`mesh.userData.bones[i]`, then `KIT.pose`),
  applied in the vertex shader. Doors swing, pantographs fold, a heap sinks, a container is there or not (scale 0),
  with no draw call and no geometry rewritten. ≤ 16 bones a model. Wheels do not turn as geometry: a wheel's face is
  drawn by the shader from the metres run (`kitA.x`). Bogies are part of the body (on this line they never swivel
  enough to see: 1–2 px at the camera's distance); `bogies` (their x) is still returned for placing a body on a turnout.
- A vehicle is `STOCK.def(name, { theme, kind, title, gauge, liveries, cargo?, build(K, o) })`; `build` returns
  `{ couplers: [rear x, front x], bogies: [x…], pose?(bones, st) }`. `STOCK.make(name, { livery, cargo, seed })` →
  `{ mesh, length, couplers, bogies, set(st), tick(dt, st) }`, `st` = `{ v, doors, pantograph, load, lights:
  { fw, fr, rw, rr, cab } }`; `STOCK.consist(list)` couples a row (white ahead on the first, red behind on the last).
  **Same name, cargo → same model** (the writer's seeded stream; never `Math.random`).
- **Liveries are colour slots** (`K.ink('body')`, `'body*0.8'` a shade): a livery is one small colour buffer over the
  template's shared buffers, cached per (template, livery). Never a material per car, never a colour changed at run
  time.
- **Glass and lamps**: a pane has a mode (`GLASS`: saloon — lit by night by its own chance, with people and seats
  inside; cab; frosted; dark; doorway; vestibule) and its own number, so two cars of a kind are lit differently
  (`kitA.w`, the mesh's seed). A lamp has a channel (`LAMP`: night, or the vehicle's front / rear white / red). Lamps
  are not lights.
- **Ribs, grime, dust** are the shader's: `K.ribs(colour, pitch, axis, depth)` for corrugated sides, roofs, louvres,
  container walls (faded out where a pixel is wider than a rib); wear, streaks and the line's dust low down come by
  themselves (`KIT.U.wear`, `KIT.U.dust`).
- **Budgets** (triangles in a template): locomotive ≤ 8k, passenger car ≤ 5k, freight car ≤ 4.5k with its load; a
  station building ≤ 30k; a whole big station ≤ 80k and ≤ 30 draw calls; buildings and trees that repeat are
  **instanced**. WebGPU: ≤ 8 vertex buffers per pipeline (the kit uses 4: position, normal, kit, colour).
- Faces are wound **outward** (the material is one-sided) and nothing has zero area — `tests/models.spec.js` checks
  every vehicle with every cargo, with the budget, the envelope of its gauge, and that two builds are the same.
- Text on models (station names, car numbers, destination boards): drawn into a small canvas texture once per
  string, local script **and** Latin beside it for station signs; fonts drawn by the page's canvas — check the
  script renders in CEF (Cyrillic, CJK, Devanagari, Tamil, Arabic, Thai…); a script that does not gets Latin only.
  Lettering too small to read is `K.greek` (pale bars).

## 3. Rolling stock — five themes × locomotives and cars

Every theme has its gauge (car widths follow it), 2–4 locomotives, a passenger set and a freight set, and 3+ liveries
(one default, others unlocked by awards later). Dimensions are typical; exact numbers are the builder's.

| Theme | Gauge | Width / height envelope | Feel |
|---|---|---|---|
| Soviet / 1520 | 1520 | 3.4 × 5.3 m | heavy, long, green / red / grey, roof vents, ribbed sides |
| European | 1435 | 2.9 × 4.3 m | short, clean, **round** (roofs, fronts), white / blue / red bands, pantographs everywhere |
| North American | 1435 | 3.3 × 6.2 m (double stack) | very long freights, big hoods, yellow / grey / black |
| East Asian | 1435 (China, high-speed) / 1067 (Japan) | 3.4 × 4.8 m / 2.95 × 4.1 m | sleek, white with a colour band, precise |
| Indian | 1676 | 3.4 × 4.7 m | bright (blue / red / maroon / cream), barred windows, open doors (no figures in them) |

**Locomotives** (each: cab(s) with windows, headlights, marker lights; roof equipment; bogies with wheelsets visible
through the frame; a driver silhouette in the cab; animated: wheels, pantograph up/down where electric, exhaust
emitter anchor where diesel). **No steam locomotives** (the user, 2026-12-22): not as heritage, not on hill lines:

- Soviet: twin-section freight electric (two cabs back to back, 2 × Bo-Bo, ribbed sides, two pantographs); passenger
  electric (Co-Co, rounded cab, one body); twin-section freight diesel (Co-Co + Co-Co, big radiator roof); centre-cab
  shunter.
- European: universal Bo-Bo electric (flat sloped cab); push-pull commuter set's driving trailer; Co-Co freight diesel
  ("66"-like box); small shunter.
- North American: six-axle road diesel with wide cab and long hood (built to be coupled 2–3 in a row, one reversed);
  heritage streamlined cab unit (passenger, "F"-like nose); switcher.
- East Asian: high-speed EMU **end car** with a long nose (8–16-car sets: end car, intermediate car, pantograph car —
  articulated or not); commuter EMU (stainless, 4 doors a side); twin-unit freight electric; heavy Chinese-style
  freight electric (Co-Co / 2 × Bo-Bo).
- Indian: Co-Co passenger electric (sloped cab, broad gauge); long-hood Co-Co diesel (Alco-like profile, cab at one
  end).

**Passenger cars** (windows as emissive rows; doors that open at stations; interior silhouettes — seats, people —
seen through lit windows at night; diaphragms between cars):

- Soviet: open-plan sleeper ("platzkart"-like, 24.5 m, small windows, roof vents), compartment sleeper, 1st-class
  sleeper, dining car, baggage / mail car.
- European: intercity coach (26.4 m, big windows), double-deck coach, couchette / night car, bistro car.
- North American: double-deck long-distance coach, sleeper, diner, **sightseeing car** with glass roof, baggage car.
- East Asian: EMU intermediate cars (from the high-speed and commuter sets); Chinese-style long-distance coach (green
  / red with a yellow band), sleeper.
- Indian: general (its doors open; no people in them — the user, 2026-12-22), sleeper class (barred windows), AC coach
  (tinted windows, sealed), pantry car, guard / luggage van.

**Freight cars** (with **visible loads** that change with `load` 0–1 — empty, loaded — and that are loaded / unloaded
at the freight terminals of stage 4):

- Boxcar / covered van (sliding doors), open wagon / gondola (a heap of coal, ore, gravel or sand that sinks as it
  empties), covered hopper (grain, cement), tank car (oil, chemicals; dome, ladder, walkway), **flat wagon with its
  loads** (every theme's flat takes the same kinds, in its own proportions: two 20' containers, one 40', logs between
  stakes, packs of sawn timber, large pipes, steel coils, tractors, machinery — a crate, a machine under a tarpaulin,
  a cable drum; more as themes ask: rails, sleepers, concrete panels, excavators, covered cars; **double-stack well
  cars** for North America), log car (stakes and a log pile),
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

### Region styles — ten (the user's wish and choice, 2026-12)

What is built — stations, towns, houses, the things in a street — has a **region style**. It is not the rolling
stock's theme: there are five themes of trains and **ten styles of building**, and a country has one of each (the
region table: country → theme, gauge, **style**; a few big countries may later be split by a box of lat / lon).

| Style | Where | What it looks like | Trains (theme) |
|---|---|---|---|
| `russian` | Russia, the former USSR, Mongolia | wooden houses with carved window frames and picket fences, five- and nine-storey panel blocks, a station in plaster with columns, a clock and a spire | Soviet |
| `northern` | Germany, France, Benelux, Britain, Poland, Scandinavia, the Alps | brick and timber frames under steep tiled roofs, a church spire, the iron-and-glass train shed | European |
| `mediterranean` | Spain, Italy, Greece, the Balkans, Turkey's coasts | pale stucco, low roofs of red tile, arcades, shutters, a bell tower, cypresses | European |
| `american` | the United States, Canada, Australia, New Zealand | clapboard houses with porches, the main street of brick fronts, grain elevators and water towers, a downtown of glass, the union station | North American |
| `latin` | Mexico to Argentina, the Caribbean | coloured stucco round a plaza, a church with two towers, flat roofs with water tanks, houses climbing a hillside | North American |
| `chinese` | China, Korea, Vietnam, South-East Asia | tiled roofs with upturned eaves and grey brick, shophouses, forests of identical towers, a vast new station under one roof | East Asian |
| `japanese` | Japan, Taiwan | small wooden houses under grey tile packed close, poles and wires everywhere, neat little stations, elevated lines among mid-rise blocks | East Asian |
| `indian` | India, Pakistan, Bangladesh, Sri Lanka, Nepal | flat-roofed concrete houses in colour with water tanks, bazaar fronts, a station of arcades and domes from colonial days | Indian |
| `arabian` | North Africa, Arabia, the Levant, Iran, inland Turkey, the south of Central Asia | flat-roofed cubes of earth and whitewash round courtyards, domes and a minaret, pointed arches, palms; glass towers in the richest cities | European / Soviet by gauge |
| `african` | Africa south of the Sahara | low houses under corrugated iron, round huts in the villages, a station with a deep veranda from colonial days, market stalls, few towers | Indian / European by gauge |

- A style is a **kit of parts**, not forty hand-made stations: walls, roofs, windows and doors, ornaments, a
  palette and a few rules (how steep a roof, how many storeys, what stands on the roof, what the landmark is). The
  stations and the towns of every size are put together from it by generators — so a new style costs its parts
  and its tables, and a new size costs nothing per style.
- The landmark of a style (a church, a mosque, a temple, a pagoda) is a generic form: no real building.
- Left-hand running and driving follow the country, not the style.

- **Passenger stations by population** × region style (10 × 4, put together from the style's kit):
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
  fuel rack, sand tower), an old water tower, crew buildings.
- **Border post**: customs building, inspection canopy over the track, barrier, **flags on masts** (a flag texture per
  country drawn in code; the user wants flags), a sign with the country names.
- **Gauge-change shed**: a long hall with **lifting jacks** (animated: cars rise, bogies roll out and in) and both
  gauges' rails; a variable-gauge "changer" for passenger sets.

## 6. The land around the line (per biome and region)

Start from what the sibling wallpapers already have (the user's wish): **Pit Wall**'s trees and biome tables and
**Danger Close**'s buildings are read first and brought over where they fit — rewritten for the kit's writer and this
camera's distance, not copied blind.

- **Vegetation**: conifer (spruce, pine), birch, broadleaf (oak, beech), poplar rows, palm, acacia, bamboo, shrubs,
  reeds, grass tufts, crops (wheat, corn, rice paddies in water), vineyards; instanced, 2–3 shapes each with colour
  variety; seasonal colours (autumn, bare winter, snow load) as instance colours or variants.
- **Houses and settlements** per region: Russian wooden house with carved windows, Soviet five-storey panel block,
  European brick / timber houses with tiled roofs and a church spire (generic), American farmhouse + barn + silo +
  water tower, suburban houses, Asian tiled-roof houses, Chinese / Japanese mid-rise blocks, Indian flat-roof concrete
  houses with water tanks, small temples / mosques / churches as generic forms (no real buildings).
- **City skyline** (far band): a generator of blocks and towers, heights by population and region, windows emissive at
  night — the far third of a city (see "Cities" below).
- **Industry**: factory halls, chimneys, silos, warehouses, power station with cooling towers, wind turbines (rotors
  animated), oil pump jacks (animated), cranes at ports.
- **Roads and road vehicles**: road ribbons, cars, trucks, buses, tractors — generic, per region (left-hand traffic
  where real), a few colours each.
- **Water**: river surface, boats (barge, small boat), ships in port.
- **Animals** per biome (low-poly, a gait or two): cows, horses, sheep, goats, camels, deer, reindeer, kangaroos,
  elephants (India), birds (flocks as instanced sprites or tiny meshes).
- **Sky things**: airliner on approach, helicopter, hot-air balloon (later stages use them).

### Cities — by size and by style (the user's wish)

Every city of the graph (≥ 100k people) is met on the line, stopped at or passed. What stands round its station is
generated from its **style** (§5) and its **size** — the same four classes as the stations, and one below them for
what lies between cities:

| Size | People | Along the line | What it is made of |
|---|---|---|---|
| village | — (scenery, not on the graph) | a few hundred metres | a dozen houses and their plots, a landmark, a level crossing |
| town | < 300k | ~3 km | houses and gardens, a main street by the station, a few blocks of three to five storeys, a works |
| city | 300k–1M | ~6 km | suburbs of houses, a belt of blocks, a centre of five to nine storeys, an industrial side with sidings |
| big city | 1–5M | ~12 km | all of that, wider: districts of tall blocks, a centre with towers, a river front or a park, yards and depots |
| metropolis | > 5M | ~25 km | suburb after suburb, towers of the centre from far off, flyovers, an airport's lights by night |

- A city is passed **through its layers**: outskirts → suburbs → centre (the station) → suburbs → outskirts, each
  layer as long as the size says (shortened with the stretch when the time scale is high).
- Three depths: the **near band** beyond the far track (fences, garages, back yards, streets ending at the line,
  the station square), the **mid band** (the blocks, by the layer's density and height), the **far band** (the
  skyline: towers by population and style). On the camera's side only what is low — nothing may stand between the
  camera and the train.
- By night: windows lit by chance (the kit's glass), street lamps and signs as lamps (emissive: lamps are not
  lights), a glow over the centre.
- Per style: three or four kinds of house, two or three of block, a shop front, the landmark, a tower for the
  centre; tables of density and height for every size. Instanced: a kind is one template, a town thousands of
  instances — the budget is draw calls a segment, not buildings.

### Landmarks — looked into, not decided (2026-12)

The user's idea: a city's real landmarks as **photographs cut out of their background**, standing in the far band,
so that thousands of unique buildings need not be modelled. What was found:
- **The list exists.** Wikidata gives a city's buildings with a picture, coordinates and a count of Wikipedia
  articles to rank them by (tried: Jerusalem 81 above eight articles, Bangalore 11, Omsk 4 — and Omsk's first are
  an airport and an arena: below the famous cities the "landmarks" are not postcards). The Google Landmarks
  Dataset v2 is a ready index of ~200k landmarks with the licence of every picture. Heights are mostly missing.
- **The pictures exist, cut-outs do not.** Wikimedia Commons has the photographs (mostly CC BY-SA: every one needs
  its author and licence in the credits, and a cut-out stays CC BY-SA); no free collection of cut-outs was found —
  they would be made by a background-removal model, which is good at a tower against the sky and poor at a
  building in a street (trees, people, neighbours, a cropped corner). Every picture would be checked by hand.
- **What speaks against the photograph itself**: it is lit as it was taken (the scene has dawn, dusk and night, and
  a photograph cannot light its windows); it is drawn in perspective from the street, not from a train a kilometre
  off; it is a photograph in a world of flat-shaded models; hundreds of pictures are tens of megabytes loaded at
  run time, against "nothing is loaded"; and in some countries a photograph of a modern building is not free to
  reuse even under a free licence.
- **Other ways** to the same end: the picture's **outline alone** (a silhouette, a few hundred numbers a landmark,
  drawn by the kit in the far band's haze, lit windows by night — the famous ones are known by their outline);
  **OpenStreetMap's 3D building parts** baked into low-poly models (right in style and light, uneven in coverage,
  share-alike data); a **hand-made set** of the hundred best known, and the style's generic landmark elsewhere.
- Next step, agreed by the user (2026-12): a trial on ten landmarks — photograph, outline and model side by side in
  the scene — **at the end of stage 2, after all its sub-stages**; the downloads it needs (pictures, a model's
  weights) are agreed with it.

- **The trial was run (the helper session on the RTX 5080, 2026-12-22)** on ten landmarks — St Isaac's, Tower
  Bridge, the Colosseum, the Empire State, Bellas Artes, the Oriental Pearl, Osaka castle, Charminar, the mosque
  of Muhammad Ali, KICC — in the cruise view by day, at dusk and by night:
  - *photograph cut out*: ~62 KB a landmark; the model cut six of ten cleanly; lit as it was taken, dark by
    night, the street's perspective, out of the style; nine of ten CC BY / BY-SA;
  - *outline*: ~3.4 KB, 110–760 triangles; whole in the haze and known, but it inherits the cut's and the
    perspective's faults, and its random windows light where there are none;
  - *model on the kit*: ~2.1 KB of code, 525–7457 triangles, one draw; our light, dusk, windows and style, turned
    any way; built from memory and published sizes — likeness to be checked against photographs.
  Its finding about the place: behind a town's rows a landmark is hardly seen (in the high pose not at all) — it
  needs a plot of its own in the first rows (where the style's generic landmark stands), and close by only the
  model works. Its recommendation: models, about a hundred of the best known, the style's generic landmark for
  the rest.
- **Decided (the user, 2026-12-22): no photographs — models on the kit, one a city, of middling detail, standing
  far off.** The helper session drafts the list (508 cities, names checked against js/data/cities.js; the user is
  still trimming it) and will build them; by its estimate 171 of them are lower than 40 m and will need a place
  nearer the line or a gap in the town — how they are set is not decided yet.

## 7. Showroom, review, tests

- `models.html`: every builder in a row on the wallpaper's track, a camera like the wallpaper's (and a free orbit), switches
  for day / night, theme, livery, load, doors, pantograph; `?m=<name>&...` to show one (Fishy's `show.js` pattern).
- Review sheets (`tools/preview.config.js`, `-g models`): one sheet per theme (all its vehicles side by side, day and
  night), one per region (stations, infrastructure, houses), one for the land kit. **Read the pictures** — a passing
  test says nothing about the look.
- Tests: every builder — triangle and draw-call budget after the merge, ≤ 8 vertex buffers, no NaN, the vehicle within
  its gauge's envelope, same seed → same geometry, bones present and moving in `tick`, no geometry made for a second
  vehicle of a kind (`renderer.info.memory.geometries` steady), shaders compiled at warm-up only.

## 8. Order of work (sub-stages, each stopped for review with screenshots)

1. **Kit & showroom** ✅ — `js/kit.js` (the writer, templates and liveries, bones, the material), `js/stock.js`
   (the register, `PARTS`: wheelsets, three bogies, the SA-3 coupler, buffers, tanks, ladders, the diamond pantograph;
   `consist`), `models.html` + `js/show.js`, `tests/models.spec.js`, review sheets (`-g models`). Proved on the first
   four Soviet vehicles (`js/stock-soviet.js`): the passenger electric, the open sleeper, the gondola (coal / ore /
   gravel / sand / empty), the flat wagon (eight loads / empty) — and they run in the wallpaper (`js/train.js`).
2. **Soviet theme**, the rest ✅ — the freight electric and the freight diesel (each two sections back to back: a
   definition's `unit`), the shunter; the compartment sleeper, the first-class sleeper, the dining car, the baggage and
   mail car (one `coach` builder, `js/stock-soviet-pass.js`); the boxcar, the covered hopper, the tank wagon, the
   timber wagon, the car carrier (`js/stock-soviet-freight.js`). The theme is the bar for the others.
3. The other four themes, one at a time, each stopped for review:
   - **European** ✅ — `js/stock-european*.js`: the universal electric (sloping cabs, two single-arm pantographs), the
     freight diesel, the shunter; the long-distance coach, the couchette, the bistro, the double-deck coach and its
     driving trailer (a push-pull train: `cab: true`); the sliding-wall van on two axles, the open wagon, the covered
     hopper, the tank wagon, the container wagon (containers, tank containers, swap bodies), the coil wagon under its
     sliding hood, the timber wagon, the open two-deck car carrier. New in `PARTS`: buffers and the screw coupling,
     the Y25 bogie, the coach bogie, a single axle, the single-arm pantograph, `body` / `hood` / `handrail`.
     Round is the theme's feature (the user, 2026-12-22): roofs start right over the windows and come over in one
     curve; the faces of the electric, the diesel and the driving trailer turn in over almost the whole half-width,
     lean back and curve on into the roof, tuck under at the chin (`PARTS.body` `nk` / `bulge` / `chin`, lamps set on
     the curve: `EUR.cornerLamps`).
   - **North American** ✅ — `js/stock-american*.js`: the six-axle road diesel (wide cab with a shallow-V front, long hood flared
     over the radiators), the streamlined passenger diesel (a short round nose lofted ring by ring, a low windscreen), the end-cab switcher; the
     two-deck coach, sleeper, dining car and sightseeing lounge (glazed roof shoulders), the single-deck baggage car;
     the boxcar, the covered hopper, the coal gondola, the tank car, the double-stack well car (40 / 53 ft containers,
     high cubes), the enclosed car rack, the centre-beam lumber car, the log car, the caboose. New in `PARTS`: the
     knuckle coupler, `headlight`; `CARGO.loader`, containers of any height and width. Envelope 3.3 × 6.2 m.
   - **East Asian** ✅ — `js/stock-asian*.js`, two gauges (1435 / 1067): the mainland's heavy Co-Co electric, the
     narrow gauge's express electric (Bo-Bo-Bo) and twin-unit freight electric; the high-speed set (end car with a 7.6 m nose lofted ring by ring —
     windscreen, side window and lamps are cells of its skin —, car, car with the pantograph: a train is end car,
     cars, end car turned round), the commuter set (end car, car: four doors a side, the leaves that slide one way on
     one bone); the night train — sleeper, seating car, dining car, power and luggage van, deep blue with two lines of gold (not
     the mainland's green coaches: too like the Soviet ones); the container wagon
     with its row of small containers, the tank wagon, the flat wagon, the coal gondola, the boxcar, the covered
     hopper, the enclosed car carrier. Envelope 3.4 × 4.8 m.
   - **Indian** ✅ — `js/stock-indian*.js`, broad gauge: the passenger Co-Co electric, the long-hood Co-Co diesel
     (a cattle guard under each); the general coach and the sleeper (doors open; bars across the windows, a rain visor over each, a shutter half
     down on some; two rows of roof vents; liveries with a drawing — ribbons waving along the side, slashes through
     the window belt — so they do not read as the Soviet cars), the air-conditioned coach, the pantry
     car, the guard's and luggage van with the last vehicle's cross; the open wagon, the covered van, the tank wagon,
     the container flat, the four-wheel brake van. Passenger stock on buffers and a screw coupling, goods stock on the
     centre coupler, locomotives on both. Envelope 3.4 × 4.7 m.
   All five themes are built: 81 vehicles (the East Asian Co-Co diesel came with stage 6: a line without wires).
4. **Railway infrastructure** (§4), in three parts, each stopped for review:
   - **part 1** ✅ — `js/infra.js` (the register `INFRA`: variants, `place`, signal aspects), `models.html?i=`,
     `tests/infra.spec.js`; the track kit (plain track on wood / concrete / slab, the crossover and the turnout with
     moving blades, four buffer stops), the overhead line (six kinds of support, 100 m units with both tracks' wires),
     seven signals (six colour-light kinds and the semaphore), lineside (five distance posts, gradient post, telegraph
     pole, relay cabinets, four fences, a pylon). Signal boxes go with the stations (§5).
   - **part 2** ✅ — level crossings (`js/infra-crossing.js`: half barriers in three regions' kinds, a keeper's
     crossing with rising plates / swinging gates / lifting booms, an open one with signs), bridges
     (`js/infra-bridge.js`: through truss ×3, deck truss, steel arch, plate girders ×2, masonry viaduct ×2, concrete
     viaduct ×2, the sea bridge's span and its cable-stayed span, three bridges over a road, two abutments — spans
     repeat to any length, piers stretch to the valley's depth), tunnels (`js/infra-tunnel.js`: five portals and the
     tunnel cut open for the camera). The road vehicles that wait at a crossing come with the land kit (§6); a road
     bridge over the line with the stations (§5);
   - **part 3** ✅ — the train ferry (`js/infra-ferry.js`): a double-ended ship with an open rail deck, of joined
     units (two ends with their ramps, lengths of deck with or without a deckhouse, the bridge), five liveries; the
     slip (quay, link span, gantry, berth). Its side is 9 m high over the water since stage 6 part 3 (the sea of the
     scene lies there). Infrastructure is complete: 40 things, 77 with their variants.
5. **Region styles and stations** (§5): the ten styles' kits first (walls, roofs, windows, ornaments, palettes,
   rules), then the stations of four sizes put together from them, then the railway places (freight terminals,
   yard, depot, border post, gauge-change shed). In parts, each stopped for review:
   - **part 1** ✅ — `js/build.js` (the building kit `BUILD`, the ten `STYLE`s), `js/station.js`: the platforms and
     the station of a town (< 300k) in all ten styles; a room's window in the kit's glass;
   - **part 2** ✅ — `js/station-city.js`: the station of a city (300k–1M) in all ten styles, its building put
     together by the style's rule (`BUILD.block`, `BUILD.tower`); an island platform and two more tracks, canopies
     of three kinds, footbridges of three kinds and subways, the departure board and a clock, people waiting
     (`station-people`, laid over a platform). Left for stage 4, which runs the stations: the board's flaps and
     its text, people walking and boarding, trains standing on tracks 3 and 4;
   - **part 3** ✅ — `js/station-big.js`: the station of a big city (eight tracks) and the hub of a metropolis
     (twelve) in all ten styles; three kinds of roof over the platforms (a vault of iron and glass, a flat roof on
     tall columns, canopies), the buildings grown from the styles' blocks with their towers and domes. The towers
     of the city behind a hub come with the cities (§6);
   - **part 4** ✅ — `js/place.js`, `js/place-freight.js`, `js/place-border.js`: the freight terminals (containers
     under a gantry crane, grain — three kinds of elevator —, a bulk loader with heaps in the cargo's colour — a
     silo or a tipple by its headframe —, an oil rack with the tank farm, a sawmill with its log piles and loader,
     a car park with its ramp, goods — a brick or a boarded shed, a warehouse, an open yard under a crane); the
     marshalling yard's hump, fan and bowl; the depot (a straight shed, a roundhouse with a turntable), the
     fuelling point, four water towers, an office in the ten styles; the border post (its flags and
     names are painted by `js/border.js`); the gauge-change hall with its jacks, and the small shed of variable-gauge trains. What
     loads moves with `st.work`. Left for later stages: stage 4 places the terminals by the train's cargo and
     runs the loading with the wagons' loads (the crane sets its container where a wagon is), puts wagons on the
     yard's and the depot's tracks; stage 6 lifts the cars on the jacks and rolls the bogies; the flags are `js/flags.js`.
6. **Cities** (§6, "Cities"), in parts:
   - **part 1** ✅ — `js/town.js`: the kinds a town is laid out from, in every style — three houses, three blocks
     of flats (low, mid, high), a row of shop fronts, the landmark (a church, a pagoda, a shrine, a temple, a
     mosque: generic forms), a tower of glass for the centre; four colours a style;
   - **part 2** ✅ — `js/city.js`: the generator. A city is cut into the land's 100 m segments, each laid from
     its own seed: its layer by the distance from the station (centre / inner / suburb / edge; a village is one
     layer), rows of buildings along streets parallel to the line by the layer's recipe for the city's size, the
     skyline of towers behind, the landmark once by the station, room kept for the station itself. Instanced: one
     draw a kind and colour (`KIT.instances`; every instance lights its own windows). `town-street`: 100 m of
     street with the style's lamps. Left for later: cross streets, gardens, fences and trees (2.7, the land
     kit), anything on the camera's side, far buildings in fewer triangles (a kilometre of a metropolis' centre
     is ~350k), the works and the sidings of a city's industrial side; stage 4 places it and levels the land.
7. **The land kit** (the rest of §6), in parts:
   - **part 1** ✅ — vegetation (`js/flora.js`: ten species, two shapes each, greens as liveries, instanced) and
     the town dressed with it (the user, 2026-12-22: "a village is a handful of houses on straight roads"): the
     style's tree along the streets, trees, fences and beds in the gardens, a side street every other segment; a fence of concrete panels between the railway and the town (the user: it is what one sees, and it hides what is rough close by).
     Left: seasons (autumn and blossom are liveries already; bare and snow are not), crops and vineyards as
     fields, the land's own woods still drawn with js/land.js's two shapes (stage 4 swaps them);
   - **a town's edges** ✅ (the user, 2026-12-22, on the pushed build: "it wants depth, and its border is very
     hard") — the back is 280–560 m deep; over its last 300 m along the line a town thins out (fewer streets,
     fewer houses, no paving); the paved ground ends with the rows, the far houses stand in the land's fields; the
     cruise camera a little lower and nearer; the lens blurs the distance (js/lens.js).
   - **the back of a town** ✅ (the user, 2026-12-22: "a village ends after one block") — behind the rows built
     in full, 170–320 m of `town-far`: houses and blocks in a dozen faces each with a pane that lights, among
     trees, thinning out with the distance (js/city.js `BACK`).
   - **part 2** ✅ — `js/road.js`: eleven road vehicles (generic, a draw a kind and paint, lamps by night), the
     fleet of every style and the side it keeps, `road-country`; a town's traffic moves along its streets and
     cars stand before houses and in yards. Left: the forms are boxes (a cabin of glass on a body) — wheel
     arches, bonnets and a bus's window pillars if they are ever seen close; no junctions (a car turns round at
     its street's end); traffic on the land's roads, at level crossings and waiting at them (stage 4 / 6);
   - **part 3** ✅ — `js/works.js`: factories in four kinds (an old brick hall under a saw-tooth roof, a modern
     plant with tanks, a power station, a mill with silos), a warehouse, chimneys, a cooling tower, a wind
     turbine, a pumpjack and a harbour crane that move; a barge and its tug, small boats, a fishing boat, a
     coaster, a quay. A works stands on the edge of a town in every third segment. Left: smoke and steam
     (stage 6, with the weather), water itself — rivers, the sea, a harbour's basin are the land's (stage 4 / 5);
     boats do not move yet;
   - **part 4** ✅ — `js/fauna.js`: nine animals (two stances, coats, legs and head on bones: a herd that
     stands is instanced, one that walks is a mesh an animal), a skein of birds whose wings beat; an airliner, a
     helicopter, a hot-air balloon. Left: where they are — herds by the biome, flocks, an aeroplane on approach
     to a metropolis — is stage 5 / 6; the forms are boxes (they are seen from 150 m and further).
   - **part 5** ✅ — the seasons: `autumn` and `snow` liveries, a `bare` variant of the trees that shed (birch,
     oak, poplar); a town takes a `season` and plants by it, the same trees in the same places. `field`: 50 m
     by 50 of wheat (ripe, green), maize, rape, stubble, ploughed earth, a vineyard, a paddy, hay in bales —
     rows drawn by the material, running away from the line. Left: snow on roofs and on the land, the season
     from the date and the latitude (stage 5 / 6); the land lays the fields (stage 4).
