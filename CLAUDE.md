# Sleeper — Wallpaper Engine web wallpaper

A train crosses the real world, city to city, left to right, forever. The user picks any point of their hemisphere;
the train routes over a graph of the world's cities (≥ 100k people), stops on the way, crosses borders and seas (train
ferries), and arrives — in real time by default. The scenery (from stage 1) is generated on the fly but belongs to where
the train really is. Design: `CONCEPT.md` (the full concept; this file is what is true now + the plan).
Reply to the user in Russian; code, docs and commits stay English.

## Decisions (user, 2026-12-21)
- Name **Sleeper**. Five rolling-stock themes: Soviet/1520, European, North American, East Asian, **Indian**.
- The train **always runs**: time while the wallpaper is closed / hidden / asleep is made up on return, capped by the
  `maxaway` property (default 8 h).
- **Train ferries** for long sea gaps, bridges / tunnels for short ones; **no Bering link** (two separate hemispheres).
- Border posts show **country flags** (drawn in code, `js/flags.js`).
- Station signs: **local script with Latin beside it**, as real stations do (fonts drawn into textures).
- **Full rolling-stock editor**: passenger and freight cars, mixed freely; the stations the train calls at follow the
  consist (passenger stations, freight terminals by cargo, both for a mixed train).
- Late stage, to be estimated first: **landmarks for the biggest cities** (≥ 1M people).
- Game layer like Fishy: no money or management — a log, an atlas of cities, awards that unlock liveries.
- **No steam locomotives** (2026-12-22): electric and diesel only, in every theme.

## Stack & layout
- Plain JS, `'use strict'` classic scripts sharing **global** scope (no modules: they may not load over `file://` in WE),
  no build step. npm only for the tests and formatting; Python (in Docker) only to bake the world data.
- `index.html` loads scripts in dependency order:
  `splash → data/countries → data/cities → data/graph → data/land → data/water → data/outlines → names → world → biome → sun → core → quality → audio → media → music → sound → log → awards → save → journey → sky → clime → weather → water → land → flags → kit → lamps → stock → cargo → stock-soviet → stock-soviet-pass → stock-soviet-freight → stock-soviet-emu → stock-european → stock-european-pass → stock-european-freight → stock-european-hs → stock-european-dmu → stock-american → stock-american-pass → stock-american-freight → stock-asian → stock-asian-pass → stock-asian-freight → stock-indian → stock-indian-pass → stock-indian-freight → stock-special → stock-award → infra → infra-track → infra-catenary → infra-signals → infra-lineside → infra-crossing → infra-bridge → infra-tunnel → infra-ferry → build → station → station-city → station-big → place → place-freight → place-border → town → landmarks → landmark-first → landmark-ru → landmark-eun → landmark-euc → landmark-eus → landmark-me → landmark-sas → landmark-cn → landmark-ea → landmark-oc → landmark-af → landmark-na → landmark-la → flora → dress → road → works → infra-port → front → fauna → city → consist → traction → rails → terminal → board → advert → border → gauge → tube → strait → yard → art → art-lands → flair → train → photo → depot → wires → junction → line → country → crossing → loop → traffic → smoke → herd → aloft → wonder → spark → fireworks → camera → lens → offers → find → map → strip → hud → card → book → app → properties → settings → main`
  (`js/three.min.js` comes after the data; `main.js` calls `init()` at its end).
- From stage 1: three.js r187 vendored as `js/three.min.js` (`WebGPURenderer` + TSL, WebGL 2 fallback), built like the
  sibling projects (`tools/build_three.sh`, `three-entry.js`).

| File | Contents |
|---|---|
| `js/data/*.js` | **generated** by `tools/build_world.py` — never edit: `DATA_CITIES` (columns: name, native name, country, lat/lon ×1e4, population, capital, hemisphere), `DATA_GRAPH` (edges: `a b kind km water p bx top`), `DATA_COUNTRIES`, `DATA_OUTLINES` (map polygons) |
| `js/names.js` | **pure** `NAMES`: what a city is called on screen — GeoNames' names are keys (`city.key`: the log, `LMK.def`'s `city`, `byName`) and never change; `FIX` (country → key → `shown=its own name`), `plain` (no scholars' marks where the script is not Latin), `upper` (capitals by the writing: Greek, Armenian, Georgian, Turkish), `fit(name, w)` (a board's row). A wrong name on screen is a line in `FIX` |
| `js/world.js` | **pure** `WORLD`: cities, edges (decoded polylines), `nearest`, `path` (Dijkstra on hours), `route` (polyline + km + events: city / border / bridge / ferry / gauge: `breaks` / shore) and `seas` (`seaAt(r, km)`), `gauge(country)`, `gaugeAt(r, km)`, `pickStops`, `along`, `countryAt`, `borderKind` (`open` — Schengen and other free borders —, `post`, `gate`: guarded; a border event's `check`: the train stops there, `land`: not at sea) |
| `js/sun.js` | **pure** `SUN.at(ms, lat, lon)` → elevation / azimuth; `SUN.dir(s, heading)` → the sun in the scene's axes |
| `js/splash.js` | `SPLASH`: the loading screen, loaded first: the window of a sleeping car by night (SVG tiles moved by the compositor alone), `say(text, done)`, `off()` = through the window into the scene (style.css "the loading screen"; `--through`) |
| `js/core.js` | `clamp lerp smoothstep`, `seeded()` (mulberry32), `RT()`, `CFG`, URL params, `STORE` (prefixed, never throws), `later(file)` (data fetched when it is needed), `fmtKm fmtM fmtDur inUnit saidIn` (km or miles), `UI` (the interface's size) |
| `js/quality.js` | how good the picture is and how fast it comes: `QUALITY` (presets `high` / `low` in the table `PRESET`, read as `QUALITY.p`; `auto` by the card's name, property `quality`), `RES` (on low the resolution follows the frame rate), `VSYNC` (the limit of frames), `AUTOQ` (an unknown card is measured), `perfReport` |
| `js/audio.js` | `AUDIO`: the music that plays (Wallpaper Engine's 128 numbers, `feed`) → `on`, `bass`, `high`, `loud`, `calm`, and for one step each `beat`, `strong`, `tick`; `mix(lo, hi, x)`: 1 with no music; `?music=demo`; property `reaction` |
| `js/media.js` | `MEDIA`: the track that plays, as Wallpaper Engine's media integration tells it (`title`, `artist`, `cover`, its `color`, `on`, `sig`); all of it comes from outside: cut short, only drawn; `?media=demo`; property `nowplaying` |
| `js/music.js` | `MUSIC`: the radio of a browser, never in Wallpaper Engine: what comes next by the region, the sun, the season and what is about (`pick`, pure), two decks fading over, dull in fog, its sleeves; the files are in `music/` (in the repository, never in the Workshop's package), named `region-when-…`; `?radio=0\|1` |
| `js/sound.js` | `SOUND`: the sounds of the train and of the land, in a browser only: loops by what is in the frame (`mix`), what is heard once (`events`), rail joints and couplings made here; `sounds/*.mp3` (CC0, `sounds/sources.md`); a page opened from the disk may not fetch them and loads `js/data/sounds.js` instead (**after any change of an mp3: `python tools/gen_sounds.py`**); `?sound=0\|1` |
| `js/log.js` | `LOG` (pure but for STORE): what the train has seen — `run` (km, by night, at sea, by country, borders, lines and cities passed, extremes), `stop` (a city's record: all a postcard is drawn from), `S`, `cities`, `line`, `passed`; read back it is checked, never trusted |
| `js/awards.js` | `AWARDS` (pure: reads `LOG`): `LIST` — a row an award: what for, how much, its medal, the paint or the ornament it opens —, `PAINTS`, `EXTRAS`; `check(ms)` → those just earned |
| `js/save.js` | `SAVE`: all that is kept as one line of text (`code`, `copy`), read back checked (`read`, `load`; Wallpaper Engine's property `savecode`: `offer`) |
| `js/journey.js` | `JOURNEY`: the trip state (`st`), stops & dwell, autopilot, `go` (mid-route: on to the next city first), `origin`, `halts(ev)` (a stop, a border that is checked), `border` (the one it is held at), `swap(ev)` (the locomotive is changed there; `refresh()` when the train is another), save / load per hemisphere, `advance` (time away) |
| `js/sky.js` | `SKY`: the dome (follows the camera), the palette by the sun's elevation, the three fixed lights (sun / moon, hemisphere, fill; sun shadow box round the camera's target), the range fog |
| `js/biome.js` | **pure** `BIOME`: the rows of the biomes (19), Köppen class → biome, the sample at a km of a route (`at`), the season of a climate on a day (`season`), what the scene is made by there (`mix`) |
| `js/water.js` | `WATER`: the rivers a line crosses with their bridges, streams of no name, the shore of a sea or a lake beside the line, ice, boats: `cut` (the land's height bent by the water), `shoreAt`, `lay` / `drop`, `crossing` (the river's name for the HUD) |
| `js/clime.js` | `CLIME`: those samples laid along the scene's metres (`at(x)`, `here`), snow and haze by where the train is, laid anew after a jump, and from 6 km on for a new trip |
| `js/weather.js` | `WEATHER`: the weather there and then — pure: `climate`, `wander`, `sky` — and how it is shown: the palette (`paint`), the sheet of cloud on the dome (`dome`), heaps of cloud, rain and snow (`over(pass)`: a scene and a pass of their own, laid over the picture after the lens and hidden by the scene's depth — in the scene they were blurred wherever something far lay behind them, and flickered; nothing smaller than a pixel and a half is drawn, but paler), wet ground, wind, lightning; `cur`, `text()` (the HUD's word) |
| `js/land.js` | `ORIGIN` (floating origin) and `LAND`: the corridor — three bands (near / mid / far) of pooled segments, the ground height and colour functions, trees (instanced per slot), the shared track geometry, the telegraph poles beside it as a mesh of their own (`slot.poles`: a bridge, a tunnel, a wired line has none) |
| `js/kit.js` | `KIT`: the one writer of model geometry and the one material — templates (welded, without paint), liveries as colour slots, bones (rigid parts moved in the vertex shader), kinds (`KIND`, `GLASS`, `LAMP`, `RIB`) — see "The models" |
| `js/lamps.js` | `LAMPS`: the light of lamps — read off the models' lenses and panes, a field of them in a texture with a grid over the ground (`shine` in every lit material), halos — see "Lamps" |
| `js/stock.js` | `PARTS` — what every theme builds from: wheelsets, bogies (freight three-piece, Y25, passenger, coach, locomotive 2 / 3 axles), a single axle, couplers (SA-3, buffers + screw, the knuckle), pantographs (diamond, single-arm), `body` (a body with a cab: nose turned in `nk` facets, rake, windscreen; `bulge` / `chin`: a round face, `lean`), `hood`, `handrail`, `headlight`, `twin` (a pair of headlights), tanks, ladders — and `STOCK`: `def` / `make` / `consist` (a definition's `unit`: several vehicles for one name; `cab`: a driving trailer leads like a locomotive) |
| `js/cargo.js` | `CARGO`: loads and what any wagon may want — `loader` (a load in pieces, each a bone), containers (any height / width: high cubes, the wide American ones), tank containers, swap bodies, logs, coils, tractors, cars, heaps, the brake gear; the colour lists |
| `js/stock-soviet.js` | the Soviet theme: `SOV` (what its locomotives share: `body` with a cab, `headlight`, `frontGear`, `gangway`) and its locomotives — passenger electric, passenger diesel, freight electric and freight diesel (two sections each), shunter |
| `js/stock-soviet-emu.js` | its suburban set (`sov-emu-end`, `-motor` with the pantograph, `-car`) and the diesel car that takes the place of its head where there are no wires (`sov-dmu-end`) |
| `js/stock-european-dmu.js` | the European theme's branch-line diesel car (`eur-dmu-end`: two back to back are a train) |
| `js/stock-soviet-pass.js` | its passenger cars, one `coach` builder: open sleeper, compartment sleeper, first-class sleeper, dining car, baggage and mail car |
| `js/stock-soviet-freight.js` | its freight wagons: gondola (heaps), flat wagon (eight loads), boxcar, covered hopper, tank wagon, timber wagon, car carrier |
| `js/stock-european.js` | the European theme — **round**: roofs that start right over the windows and come over in one curve, faces turned in over almost the whole half-width, leaning back and curving on into the roof, tucked under at the chin (the user, 2026-12-22: "make it their feature"). `EUR` (an end: beam, buffers, screw coupling; lamps, `cornerLamps` on a round nose; a cab's side) and its locomotives — universal electric, freight diesel, passenger diesel, shunter |
| `js/stock-european-pass.js` | its passenger cars: long-distance coach, couchette, bistro (one `coach` builder); double-deck coach and double-deck driving trailer |
| `js/stock-american.js` | the North American theme — big and square: `AMER` (an end: sill + knuckle coupler; twin headlights, number boards, steps, a plough, roof fans) and its locomotives — six-axle road diesel (wide cab with a shallow-V front — the windscreens at a small angle —, short nose, long hood; run two or three together, one `flip`ped), streamlined passenger diesel (a short round nose lofted ring by ring, a low windscreen, an apron under it), end-cab switcher |
| `js/stock-american-pass.js` | its passenger cars: the two-deck car, one `bilevel` builder — coach, sleeper, dining car, sightseeing lounge (the roof's shoulders glazed); the single-deck baggage car |
| `js/stock-american-freight.js` | its freight cars: boxcar (plug door), covered hopper (three bays), coal gondola (heaps), tank car, double-stack well car (five stacks of containers), enclosed car rack, centre-beam lumber car, log car, caboose |
| `js/stock-asian.js` | the East Asian theme — sleek and precise, two gauges (1435 the mainland and the high-speed lines, 1067 the narrow gauge): `ASIA` (an end: sill + knuckle coupler; lamps, a gangway, a cab's side) and its locomotives — the mainland's heavy Co-Co electric, the narrow gauge's express electric (three bogies, two diamond pantographs) and twin-unit freight electric (a `unit` of two), the Co-Co diesel for lines without wires |
| `js/stock-asian-pass.js` | its passenger trains: the high-speed set — end car (kind `loco`; the body lofted out into a 7.6 m nose ring by ring: `low` / `top` / `wide`, the windscreen, a side window and the lamps are cells of that skin), car, car with the pantograph; the narrow-gauge commuter set — end car, car (four doors a side: all the leaves that slide one way share a bone) — and the railcar of the lines without wires, `asia-dmu` (a cab at each end with a door through it; its body is the commuter cars'); the narrow gauge's night train — sleeper, seating car, dining car, power and luggage van with the train's lit name on its end (one `night` builder; the mainland's green coaches were too like the Soviet ones: the user, 2026-12-22) |
| `js/stock-asian-freight.js` | its freight wagons: container wagon with a row of small containers and tank wagon (narrow gauge); flat wagon (five loads), coal gondola (heaps), boxcar, covered hopper, enclosed car carrier |
| `js/stock-indian.js` | the Indian theme — broad gauge (1676), bright: `IND` (a passenger end: buffers + screw coupling; a goods end: the centre coupler; locomotives carry both; the cattle guard) and its locomotives — passenger Co-Co electric, long-hood Co-Co diesel |
| `js/stock-indian-pass.js` | its passenger cars, one `coach` builder: general coach and sleeper (doors stand open — nobody is modelled in them: the user found figures in the doors read as mockery, 2026-12-22; bars across the windows, a rain visor over each, a louvred shutter half down on some, two rows of roof vents), air-conditioned coach (sealed, tinted), pantry car, guard's and luggage van (the cross of the last vehicle on its end). Its liveries carry a drawing — two ribbons waving along the foot of the side, slashes through the window belt (slots `art1`–`art3`; a plain livery gives them the colours they lie on) — so the cars do not read as the Soviet ones (the user, 2026-12-22) |
| `js/stock-indian-freight.js` | its freight wagons: open wagon (heaps), covered van, tank wagon, container flat, four-wheel brake van |
| `js/stock-special.js` | special cars (`kind: 'special'`, of no railway; opened by awards): the rotary snow plough, the sightseeing car, the workshop car; `meta.live(bones, st, dt, v)` moves what moves by itself |
| `js/stock-award.js` | the cars that awards of a country open (`award-samovar`, `-panorama`, `-maharaja`, `-saloon`, `-dome`, `-yurt`; stage 11, part 9): windows are real openings (`HOLE`, `wall`, `trim`, `room`), what is inside in `lit` ink; the smoke kind `stove` always burns |
| `js/infra.js` | `INFRA`: the register of what stands on and beside the line — `def` / `make` / `template`, like `STOCK` but with `variants` in place of cargo and `place` (`line`: z = 0 the middle of the double track; `track`: one track's centre; `side`: its own foot, the line toward +Z) — and what its builders share: `wire`, `insulator`, `lattice`, a signal's `head` and `post`, the lamp channels of a signal (`CH`: green, yellow, red, one more), `ASPECT` |
| `js/infra-track.js` | the track kit: `track-panel` (wood / concrete / slab, 50 m), `track-crossover` and `track-turnout` (one `join` builder: blades on bones, crossings, check rails, long timbers, point machines), `track-buffer` (four kinds) |
| `js/infra-catenary.js` | the overhead line in 100 m units over the double track (two supports, both tracks' wires, joining end to end): `cat-arm`, `cat-portal`, `cat-fast`, `cat-lattice`, `cat-tube`, `cat-headspan` — each also in parts (`a` / `b` a support, `w` the wires), `cat-end` where the wires stop |
| `js/infra-signals.js` | signals (they look toward −X): `sig-three`, `sig-board`, `sig-twin`, `sig-four`, `sig-route`, `sig-dwarf`, `sig-semaphore` (its arm a bone) |
| `js/infra-lineside.js` | beside the line: `side-post` (five kinds of distance post), `side-gradient`, `side-pole`, `side-cabinet`, `side-fence` (concrete / mesh / rail / noise wall, 25 m), `side-pylon` |
| `js/infra-crossing.js` | level crossings (the road across the double track at x = 0, its ramps; `st.open` 1 = open to the road, `st.t` flashes the lamps; left-hand roads are built mirrored): `cross-half` (automatic half barriers: red / american / yellow), `cross-manned` (a keeper's: plates — booth, barriers, plates rising out of the road; gates — four swinging gates; lifting — long booms with a skirt and a disc, a lodge), `cross-open` (signs alone: cross / buck) |
| `js/infra-bridge.js` | bridges as rows of spans (deck top at y = 0, carrying the land's ballast and track; a span brings the pier under its −X end; piers follow `st.depth`, `st.pier: 0` leaves the first out, steel is the livery slot `steel`): `bridge-truss` (warren / parker / arch, 80 m), `bridge-deck` (deck truss / steel arch between towers, 80 m), `bridge-girder` (deck / through, 30 m), `bridge-arch` (stone / brick viaduct, 20 m an arch), `bridge-viaduct` (box 40 m / beam 30 m), `bridge-sea` (span 60 m / the cable-stayed span 240 m), `bridge-road` (over a road: girder / arch / frame), `bridge-abutment` (stone / concrete; `st.seat`); `INFRA.archWall`, `INFRA.MASONRY` |
| `js/infra-tunnel.js` | `tunnel-portal` (stone / brick / concrete / box / hood; looks toward −X, its back at +len / 2) and `tunnel-lining` (the tunnel cut open for the camera — far wall and vault — in 50 m units: stone / concrete / box; its lamps burn by day) |
| `js/infra-ferry.js` | the train ferry — a double-ended ship with an open rail deck (a railing, not a wall, on the camera's side; the houses along the far side; the bridge across on legs over the trains), built of joined units: `ferry-end` (stern / bow: the hull's end, king posts, the ramp on a bone), `ferry-deck` (house / open, 25 m), `ferry-bridge` (30 m: wheelhouse, funnels, mast, the radar turning) — one livery for all (`hull`, `boot`, `super`, `funnel`, `band`) — and `ferry-slip` (the quay's head, the link span on its hinge, the gantry, the berth); `st.open` 1 = ramps and span down |
| `js/infra-port.js` | the harbour round the slip (group `port`): `quay-apron` (`yard` 100 m, `sea` the 22 m to the wall; 125 m to each side of the line, whose strip is free), `port-terminal`, `port-stuff` (crates, nets, drums, anchor, boat, cable), `port-mole` / `port-light` (the breakwater, its end), `port-pontoon`, `port-buoy`, `port-patrol` (afloat: y = 0 their water), `port-control` (the road's passport control, where the ferry crosses a border). js/strait.js `buildPort` sets it out, two things a step; what only stands there is one draw a kind (`row`) |
| `js/build.js` | `BUILD`: the building kit — a wall's own frame (`face`), `walls`, `band`, `corners`, openings (`outline`: square / round / pointed / segment heads; `win`, `door` with surrounds, bars, sills, pediments, shutters), every pitched roof from one function (`roof` through a profile `P`: gable, bell-cast, mansard, sweeping; hip or gable ends), round roofs (`turned`: dome, onion, cone, tent), `parapet`, `merlons`, `canopy`, `arcade`, `columns`, `kiosk`, `tank`, `chimney`, and what stands about (`lamp` of five kinds, `bench`, `nameSign`, `fence`, `clock`, `board`) — and `STYLE` / `STYLES`: the ten region styles (palette, platform height and surface, lamp, name board) |
| `js/station.js` | stations as rows of `place: 'line'` units of one style (the variant): `station-platform` (25 m of both platforms) and `station-small` (50 m: the platforms and a town's station building, ten of them — `SMALL`); `STATION`: what the bigger stations share (`platform`, `lampAt`, `base`, the platforms' places) |
| `js/station-city.js` | the station of a city (300k–1M): near platform · the line's two tracks · an island platform · tracks 3 and 4 (the station's own rails) · the side platform · the building. Units: `station-city` (75 m: all of that and the building put together from blocks by the style's rule — `CITY` — the island's canopy, the departure board), `station-wide` (25 m of platforms and tracks; `st.canopy: 0` no roof), `station-cross` (the way across: a footbridge from the station's side to the island, or a subway's stair wells; to the near platform a subway or boards, never a bridge), `station-people` (people waiting, laid over a platform unit; `st.crowd` 0–1); `STATION.yard(K, S, x0, x1, n)`: the platforms and tracks of a station with n more pairs of tracks |
| `js/station-big.js` | the great stations: `station-big` (1–5M: eight tracks, 100 m) and `station-hub` (> 5M: twelve, 125 m) — the platforms, their roof by `STYLE[k].shed` (`arch`: a vault of iron and glass, two over a hub; `slab`: one flat roof on tall columns; `canopies`), subways, and the building (`GRAND`: the style's blocks grown, a tower in stages, a campanile, a great dome, minarets) — and `station-big-hall` / `station-hub-hall` (25 m of platforms under the roof); `st.end` 'w' / 'e' closes a vault's end with a screen |
| `js/stock-european-freight.js` | its freight wagons: sliding-wall van (two axles), open wagon (heaps), covered hopper, tank wagon, container wagon (containers, tank containers, swap bodies), coil wagon (sliding hood), timber wagon, car carrier (two units, four single axles) |
| `js/flags.js` | `FLAGS`: the flag of every country with a city, a line of short commands each (its head comment), `paint(g, iso, x, y, w, h)`, `trio(iso)` — `tests/border.spec.js` finds a country without one |
| `js/border.js` | `BORDER`: a border as a place of the line — the open one (a sign, run past), the post (`NOSE`: where the train stands, the guards' walk, the barrier's lift, `countryAt(x)`), the painted mesh of flags, posts and board (`hoist` / `strike`, four `SETS` made at start) |
| `js/gauge.js` | `GAUGE`: where the gauge changes, as a place of the line — the hall (`jacks`: as many units as the cars are long, on the hundreds, no wires in it; its `siding` and `tug`; `way(x, l)`: where a thing stands on the way into the siding) or the changer an open border has; `at(x)`: the rails' width there (js/land.js `regauge`), `limit` (how fast the train may run), `frameX`, `lit` (the hall's light on the cars by night) |
| `js/tube.js` | `TUBE`: the tunnels, the scene cut open along them — under a sea (a strait of the kind `tunnel`: the Channel) and through the hills (`hills`: planned here ahead of the train where the land stands high, `often`) —: portals, lining, the rock, its soil and the water in section (`rock`, one material by the metres from the portal), ships on the surface; `cut` (the land), `dark`, `deep`, `lit(x)`, `inside(x)`, `hill(xa, xb)` |
| `js/strait.js` | `STRAIT`: the seas a line crosses, `list` of those laid — their two shores are places of the line —: `cut` (the land ends across the whole scene), the bridge (abutments, spans streamed round the camera), the slips and harbours, the ship: `ride` (how far it carries the train), `aboard`, `tilt` (the swell), `limit`, its wake |
| `js/yard.js` | `YARD`: the marshalling yards at work — `waysOf(row)` (a yard's way as a function of x: z, y; the models' own, `PLACE.ways`), wagons standing on its tracks (the country's own on the nearest and in the cuts for the hump, `yard-wagon` outlines on the others; one instanced mesh a kind), the hump (`work`: push / back / wait / fetch / rest; `moving`: what rolls), a diesel drawing wagons up and down where there is none. A place's: `p.yard`; `prepare` (its templates, one a step), `build`, `update`, `drop` |
| `js/junction.js` | `JUNCTION`: another line of the graph leaves ours at a town's end, or joins it — `of(route, city)` (which edges: only those to the left of the way, the one to the largest city), a place's `p.forks` { out, in } and `p.o.cuts` (what js/city.js keeps clear, through `near`), `plan` (when a place is laid or a trip begins at it), `trim` (the town gave way), `update` / `drop` (the unit `junction-throat` and two signals), `text` (the display), `shown` (the camera's pose 'high') |
| `js/line.js` | `LINE`: the towns of the route laid along the visible track — a city of the route becomes a **place** (its metres `x`, its size by its people, its style by its country: `styleOf`) when the journey says it is near; its town in stretches of 400 m (`CITY.make`, built ahead of the camera, let go behind), its station (a row of the style's units by the size), the land level under it (`LAND.zone`); `stopX()`: where the nose is to stand — the train brakes to it; `p.wire`: the wires change at this place |
| `js/wires.js` | `WIRES`: the overhead line over the track where the line is electrified — instanced parts round the camera, the kind by the country, a support only where it has room (`stands`), its ends (`at(x)`: a wire there?) |
| `js/lens.js` | `LENS`: the distance out of focus (Pit Wall's lens, made softer, v=128: the disc grows slowly from where the sharp part ends, and the picture goes over to it by way of a half-size one and a quarter-size one; a small picture's pixel takes in *all* of the great one's under it — in an `rtt` node `screenSize` is its own size); `set(d, k, near)`: blurred less (65 %) by a city's landmark — which is out of focus like all round it (the user: kept sharp it looked pasted on); a clear night's sky stays sharp, what is blurred before it runs out into it; `CFG.dof`, `?dof=0` |
| `js/terminal.js` | `TERMINAL`: which freight terminal a wagon belongs to (`of`, by its cargo or its kind: container / bulk / grain / oil / timber / cars / goods), what happens to the loads there (`turn`: the loaded unloaded, or the empty loaded), a terminal's units, a yard's row of modules by a place's size and by chance (`yard`) |
| `js/board.js` | `BOARD`: a station's departure board of split flaps (`station-flap` + a canvas): the name in two scripts by turns, one's own train, trains to cities the graph joins; as large as the station (`SIZES`) |
| `js/advert.js` | `ADVERT`: two hoardings beside the line, set down ahead by turns (`room`): the album's cover and the track, or a poster of a city the train goes to; the picture turns in slats; a third at the station, beside its board (`stand`) |
| `js/dress.js` | `DRESS`: what only some countries have — the models `dress-*` (rice terraces, mesa, reeds, yurt, termites' mound, an oasis' pool) and where each belongs: `kindOf` (a stretch's own kind: terraces, oasis, camp), `trees` (eucalyptus, baobab, olive, date in place of a biome's), `mesas` (far off, instanced, over cells of the line) |
| `js/country.js` | `COUNTRY`: the line between the towns in stretches of 400 m — fields, meadows, villages, woods, turbines, level crossings —, the camera's side, the road beside the line and its cars |
| `js/crossing.js` | `CROSSING`: level crossings at work — `bar` (the barriers, for trains on either track), a pool of 12 cars at the crossing nearest the frame: `way` (its two ways), `free` (none goes onto the rails or the road without room for all of it beyond) |
| `js/loop.js` | `LOOP`: passing loops — a third track beside the line where ours waits for a faster train, or a freight for ours: `plan`, `near`, `z(l, x)` the way through it, `lay` a train on it, `limit`, `own`; `siding(x, long)`: a dead-end track with its points and buffer stop, for whoever lays it (the gauge hall), `drop` |
| `js/traffic.js` | `TRAFFIC`: what else runs on the line — one train at a time, each another, by `KINDS` (meet / call / over / slow / held); `span()` where it is, `ask(kind)` (tests, previews); the block signals of both tracks (`sigs`) |
| `js/smoke.js` | `SMOKE`: smoke and steam — read off the models (`K.smoke`, `meta.smoke`), one pool of puffs moved by the shader; `KIND`, `exhaust(v, load)`; `step` last in main.js's step, `rebase`, `reset` |
| `js/strip.js` | `STRIP`: the line strip ("Route strip" on screen) — the route as a metro line on a canvas of its own, in the bar |
| `js/hud.js` | `HUD`: the bar of split flaps along the top (`flaps`: a row of cells turned by `flip(now)`, no timers; `said()`: what it says, in words), the buttons beside it (`pressed`), the map small or full (`mapView`) |
| `js/card.js` | `CARD`: postcards, drawn on a canvas from the log's record of a city (`facts`: its sun, weather, season then) and cut-outs (js/data/cards.js, fetched when the first card is drawn) |
| `js/book.js` | `BOOK`: the log's panel (Journey, Map, Postcards, Atlas; clicks only, paged), the card that slides in on arrival (`update`; property `postcards`) |
| `js/photo.js` | `PHOTO`: a picture of a vehicle as it is — paint, cargo, turned round —, taken by the renderer in a little scene of its own, cut out (`of(q)`: a data URL, or '' till `onready`); the catalogue's (js/data/thumbs.js) are baked by it |
| `js/depot.js` | `DEPOT`: the train above, a paper book under it with four pages (Train, Presets, Liveries, Ornaments; a paint is a "livery" on screen) and small windows with lists — clicks only, what is long is paged; every change goes to the train at once (`TRAIN.set`) unless nothing would pull it; `CAM.lower` moves the picture up over the book |
| `js/consist.js` | `CONSIST` (pure but for reading `STOCK.DEFS`): `THEMES` (what pulls, coaches and wagons by role), `PRESETS` (express, night, fast, local, mixed, bulk, tank, box, railcar — the same keys in every theme), `list({ theme, preset, cars }, seed)`, `custom(list)` (a hand-made list checked), `stock(theme)`, `kindOf`, `head(theme, kind, wire)` (what pulls) |
| `js/traction.js` | `TRACTION` (pure but for reading `STOCK.DEFS`): what a train weighs and what pulls it — `mass(v)` (by its cargo and how full it is), `LOCO` (t, kN, kW of every locomotive and of the cars of a set), `sum(list)`, `of(vehicles, live)` (an electric without current is dead weight), `pull(q, v)` / `brake(q)` (m/s²), `work(q, v, a)` (how hard it works: the exhaust) |
| `js/rails.js` | `RAILS`: the railways of the world — which lines are under wires (`WIRED`: % of a country's; `wired(e, country)`), a route's marks (`along`: where wires or theme change, always a city or a border post), what pulls a train there (`dress(list, state)`) |
| `js/art.js` | `ART`: the pictures and the lettering of some paints (`SETS`: what is drawn, where it goes on a vehicle), laid on a vehicle's own painted walls: their triangles cut to a picture's rectangle; one canvas, for the paint that is worn |
| `js/art-lands.js` | nine sets of `ART.SETS` in the manner of a country: a frieze along the foot, one under the eave, one great picture (`hero` on a locomotive, `put` elsewhere) |
| `js/flair.js` | `FLAIR`: what the awards give the train — a paint for all of it (`painted`), ornaments on its head and its coaches (`dress`), the places felt for with rays (`shape`), what is written on them on one canvas |
| `js/train.js` | `TRAIN` (the visible train: a `STOCK.consist`, its speed following the journey, ≤ 120 km/h on screen, doors open while it stands at a stop; `shunting`: its locomotive, or all of it, being changed) |
| `js/place.js` | railway places: `PLACE` (what they share: the ground of a place, a straight siding and a track through points, a floodlight mast, a shed of sheet iron, a storage tank with its stair, a conveyor's gallery on bents, a mesh fence, a lorry, a pile of pipes or logs) and the railway's own — the marshalling yard in modules on one grid of 4 / 8 / 12 / 16 tracks (`yard-throat`: the ladder off the line's far track in / out, the neck before a hump; `yard-tracks`: 50 m; `yard-hump`: the hump, the fan of one track into eight, retarders, the tower; they join, and so does a depot), the locomotive depot (`depot-shed`: a straight shed of four roads in four looks — brick, plaster, timber, modern —, or a roundhouse of nine stalls round a turntable that turns), `depot-fuel` (tanks, columns, the sand tower; on the yard's first two tracks), `depot-water` (four water towers), `yard-office` (a block by the style's rule, ten styles), `yard-mast` |
| `js/place-freight.js` | the freight terminals, one a kind of cargo, each a unit of 100 m on the line: `freight-container` (stacks, a gantry crane that carries a container to the train: six bones), `freight-grain` (silo / wood / bins; a spout let down), `freight-coal` (silo / tipple; liveries = the heap's cargo: coal, ore, gravel, sand), `freight-oil` (a rack with loading arms, the tank farm), `freight-timber` (sawmill, log piles, a loader that slews), `freight-cars` (the park, the ramp), `freight-goods` (brick / wood / modern / yard: a shed with its dock, a warehouse, an open yard under a crane) |
| `js/place-border.js` | `border-post` (three variants — `house`: the customs house with a gantry; `gate`: an arch over the line, barracks, a concrete tower, two fences; `halt`: a hut and a lookout far from anywhere —; the customs house, inspection platforms and gantry, a barrier across both tracks, two masts, the boundary's posts, a watchtower) and `gauge-shed` (`jacks`: the hall cut open toward the camera, jacks on bones, a pair of rails for each gauge on bones (`st.g`), spare bogies; `changer`: the small shed of variable-gauge trains), `gauge-tug` (what pushes the bogies) |
| `js/town.js` | what a town is built of: `town-<style>` for each of the ten styles, its variants the nine **kinds** (`house-a/b/c`, `block-low/mid/high`, `shop`, `landmark`, `tower`), its liveries the style's palette of four (slot `wall`); `town-quarter` (100 m by 100 of the town far off, under 240 triangles: low / mid / high by style, `green`, `lawn`); `TOWN.house` (a house from a table of options), `TOWN.flats` (`BUILD.block` under a rule of its own: `panel(...)`, `plain(R)`), `TOWN.shops`, `TOWN.tower`, the ten landmarks; `TOWN.BUDGET` (triangles a kind) |
| `js/landmarks.js`, `js/landmark-*.js` | the landmarks of 280 cities, by region (`LMK.def`, `LANDMARKS.of(city)`) |
| `js/flora.js` | `FLORA`: what grows — `tree-<species>` (spruce, pine, birch, oak = any broad-leaved tree, poplar, cypress, palm, acacia, bamboo, shrub, cactus, baobab, olive, date, eucalyptus: two shapes each, greens as liveries, 60–420 triangles, made to be instanced) — and what a town's plots are dressed with: every species has the livery `snow`, those that turn `autumn` and a variant `bare`; `field` (50 m by 50: nine crops); `town-fence` (picket / board / wall / hedge / rail / panel, 4 m), `town-garden`, `town-park` (walk / basin / lawn: what leads to a landmark), `town-cross` (a side street, stretched between two streets) |
| `js/road.js` | `ROADS`: road vehicles — `car-<kind>` (sedan, hatch, wagon, suv, pickup, van, minibus, bus, truck, tractor, rickshaw: generic forms of ~200–300 triangles, paints as liveries, lamps that burn by night), `road-country` (100 m: asphalt, earth, a highway), `FLEET` (what a style's streets carry) and `LEFT` (where one keeps left) |
| `js/works.js` | `WORKS`: industry and what floats — group `works`: `works-factory` (hall / plant / power / mill), `works-warehouse`, `works-chimney`, `works-cooling`, `works-turbine` (the rotor turns), `works-pumpjack` (the beam nods), `port-crane` (slews); group `water`: `boat-barge` (coal / sand / empty / tug), `boat-small` (row / motor / sail), `boat-fishing`, `boat-ship` (a coaster), `port-quay`. A works' front is z = 0 and it reaches back; a vessel's y = 0 is the water (`under`) |
| `js/front.js` | what stands on the camera's side by a town, all of it low (group `front`): `front-yard` (paved; one a car park), `front-garages`, `front-workshop` (saw-tooth roof), `front-depot`, `front-tanks`, `front-boxes` (containers), `front-heaps`, `front-piles`, `front-fuel` (a filling station), `front-bungalow` (for the styles whose own houses are all tall) |
| `js/fauna.js` | `FAUNA`: animals — `animal-<kind>` (cow, horse, sheep, goat, camel, deer, reindeer, elephant: `beast` from a table; kangaroo), stances `stand` / `graze`, coats as liveries, legs and head as bones (`st.walk` sets them walking; a standing herd is instanced), `bird-flock` (seven birds, every wing a bone) — and group `sky`: `sky-airliner`, `sky-helicopter` (rotors turn), `sky-balloon` |
| `js/city.js` | `CITY`: the generator of the town round a station — `plan(o, i)` lays one 100 m segment from its own seed (its layer by the distance from the station: centre / inner / suburb / edge, or a village; rows of buildings along streets by the layer's `recipe` for the city's size; the skyline behind; the landmark once), `plan().dress` what the rows are dressed with and what stands behind them (trees, fences, beds, side streets, the railway's fence; `town-far`: the rest of the town in a few faces a building, thinning out with the distance: a stream of its own, so the buildings stay put), `make(o, i0, i1)` a group of instanced meshes (`KIT.instances`: one draw a kind and colour), `far(o, k)` 800 m of the town further on (`town-quarter`, from the rows' end to 1.5–3.5 km), `SIGHT` (what may stand before the city's landmark), the streets (`town-street`) and the ground; one grid of streets for the whole city (`grid`), its layers change only at a side street (`rowsAt`: two segments are of one layer), a street that ends is led on by a side street to the next (`starts` / `ends`) |
| `models.html`, `js/show.js` | the showroom (not part of the wallpaper): the models on the wallpaper's track under its sky; `SHOW` |
| `js/herd.js` | `HERD`: animals that live — `wild(P)` (who lives wild where), `graze` (groups that stand in wild stretches, for js/country.js), one herd at a time beside the line: `run` / `walk` / `start` (grazes, then flees the train), `GAIT`, `room(a, b)` (free ground), `ask(kind, how)` |
| `js/aloft.js` | `ALOFT`: what flies over, one kind at a time — birds, an airliner by a city with an airport, a helicopter, balloons on a still morning or evening; `chances()`, `ask(kind)` |
| `js/wonder.js` | `WONDER`: the night sky and the rare things — `stars` (turned as the sky is at the place and hour), the northern lights (`lights(ms, lat, lon, heading)`), aurora|meteor|rocket`s, a launch near a launch site (`SITES`); `text()` for the HUD, `clear`, `glow`, `ask(kind)`, `?wonder=aurora\|meteor\|rocket` |
| `js/spark.js` | `SPARKS`: one pool of glowing points moved by the shader (`fly`), and the arcs of pantographs, whose flash is a lamp (`flash`, js/lamps.js) |
| `js/fireworks.js` | `FIREWORKS`: over a town by night on New Year and on the country's national day (`DAY`, `kept`); `ask(sec)`, `?feast=newyear\|national` |
| `js/camera.js` | `CAM`: perspective 22°, cruise, high (at a stop) and `view` (at a stop in a city with a landmark: flatter, over the station's roof) poses on a critically damped spring, the locomotive a third in from the left |
| `js/app.js`, `sw.js` | `APP`: the page as an app, on the web only — its worker, the browser's Install, the word of a new version, the screen kept on, the radio's tracks kept (stage 13) |
| `js/settings.js` | `SETTINGS`: the browser-only drawer mirroring the WE properties |
| `js/offers.js` | `OFFERS`: "Where next?" — three offers on the full map while the train stands at a trip's end: near by, far away, and a landmark not seen yet or the next city of a country's award that is begun |
| `js/find.js` | `FIND`: a city found by its name on the full map: `list(text)` (from any word of it, without marks, in English or as it calls itself); in a browser only: Wallpaper Engine passes no keys (the user, 2026-12-31) |
| `js/map.js` | `MAP`: the map on a 2D canvas (Kavrayskiy VII): **mini** (a corner, centred on the train; a click opens the full map) or **full** (the hemisphere; click → `#ask` card → `JOURNEY.go`, then back to mini) |
| `js/main.js` | WE property listener (+ cache: WE sends properties once), the renderer and the render pipeline (scene pass + NaN guard), `warm` / `settle`, `forget`, `rebase`, `step(dt)`, the frame loop, `init()` |
| `js/properties.js` | **generated** from `project.json` by `tools/gen_properties.py` |
| `tools/build_world.py` / `.ps1` | the world bake (sources → `data_src/`, git-ignored; runs in Docker `python:3.12-slim`) |
| `tools/test.ps1`, `tools/format.ps1`, `tools/serve.py` | tests in Docker, Prettier in Docker, no-cache preview server |
| `tools/shots.spec.js` / `.config.js`, `tools/gif.js` | what the wallpaper is shown by: `docs/*.jpg` (README, Workshop) and `preview.gif` (the Workshop's thumbnail, ≤ 256 px, < 1 MB: four places, the train at the same spot), by the real clock of the place; the text for the Workshop is `docs/workshop.txt` |
| `tests/` | Playwright Test (see "Testing") |

## Rules / conventions
- **After changing any JS/CSS file, bump the cache-buster** `?v=N` on every `<script>`/`<link>` in `index.html`
  (WE's CEF caches aggressively), and `V` in `sw.js`. Current: `v=139`.
- **New WE property**: add it to `project.json`, handle it in `PROP` (`main.js`), run `python tools/gen_properties.py`.
  Dropdown labels ≤ 18 characters (WE cuts them; a test checks). `order`: 0–9 journey / time, 10–19 audio,
  20–29 train, 30–39 interface, 40–49 graphics.
- **Pure files** (`world.js`, later the route / log / award logic): no THREE, DOM, `Date`, `Math.random`; randomness
  comes in as a `seeded()` stream, one stream per kind of thing drawn (a new feature never shifts an old one).
  `tests/world.spec.js` runs `world.js` in a bare VM where `Math.random` throws.
- Sim time `T` advances only in `step(dt)`; real time is `RT()`; wall-clock time (`Date.now()`) only for saves.
- **The size of the interface** (property `uisize`; `UI`, js/core.js; style.css, its head): the bar, the buttons, the cards
  (`UI.small`), the depot and the log (`UI.big`) are drawn larger by CSS `zoom`. In a rule for anything in them write
  `calc(N * var(--vw))` / `var(--vh)`, never `vw` / `vh`, and what depends on the room there is by the body's classes `narrow` /
  `tight` / `low`, not by a media query (phones excepted: theirs go by the window). A canvas in there: its `clientWidth` ×
  the device's ratio × `UI.small` or `UI.big`. New chrome goes into the list of selectors at the head of style.css. The mini
  map is not zoomed: it draws in px of `u`. `tests/face.spec.js` looks at every page in six windows at three sizes.
- **Nothing is drawn under the full map** (`covered`, js/main.js), nor on the strip and the mini map while the interface is
  hidden (`HUD.bare`).
- **A mesh's bones** are sent to the card only when `KIT.pose` has moved them (`KIT.thrift`; `kitB.v`): never write into
  `userData.kitB` by hand.
- **Clicks only, the cursor steers nothing**; no wheel, no keys in WE: long content gets paged click targets.
- localStorage keys are prefixed `sleeper.` (`STORE`); every access may fail.
- Never add a runtime file load in a way a disk-opened page refuses: data ships as classic scripts (`js/data/*.js`).
  (WE itself lets a wallpaper `fetch` its own folder — Fishy measured it — so big binary data may later move to files
  read in WE, keeping a script copy as the fallback.)
- Code style: Prettier (120 columns, single quotes; `tools/format.ps1`); a comment on its own line or at the very end
  of a line, never mid-line before code (a test looks for it); every threshold named where it is set.
- Original designs only: no real marques, logos or operators. Real geography and country flags are fine.

## The world data (`tools/build_world.py`)
- Sources (downloaded once into `data_src/`): GeoNames `cities15000`, `countryInfo`, `admin1` (CC BY 4.0 — credit in
  the README); Natural Earth 1:50m admin-0 countries and lakes, 1:10m rivers (public domain); terrain tiles, terrarium z4
  (AWS open data); Köppen-Geiger 1991–2020, 0.1° (Beck et al. 2023; the archive is 131 MB; the site says CC BY 4.0
  but links the BY-NC text: free with credit — ask the authors before anything is ever sold). Run: `powershell -ExecutionPolicy Bypass -File tools/build_world.ps1`; the land routing of each
  hemisphere is cached in `data_src/cache_<E|W>.pkl` (deleted when its parameters change).
- Grids at 0.1°: country index (largest first, enclaves drawn over), lakes, elevation (terrarium → equirectangular).
- Cities ≥ 100k, sections of cities (`PPLX`…) dropped, suburbs merged into any bigger city whose radius they are in
  (8 km + 6 km per decade of millions, +6 km past 5M; not only the nearest one kept — Kawaguchi, by Saitama, is Tokyo's). Native name: the
  preferred one in the country's first language (`alternateNamesV2`, tagged by language; India by state, Switzerland
  and Belgium by canton / region), without a "city of" at its end (北京市 → 北京); where none is tagged, the untagged
  one closest to the English name in the country's script. In Latin letters too (Munich — München); empty if it is the
  name we have.
- A city's country is GeoNames' (`cc` → Natural Earth index); the grid only where there is no match (a city on a
  border river falls in either country's cell: Blagoveshchensk on the Amur once counted as Chinese).
- A suburb is merged into a city of its own country only (Brazzaville is none of Kinshasa's).
- **The true shores** (`Coast`): on the 0.1° grid a strait of 20 km is no water at all, so lines ran over Gibraltar on dry
  land. Every cell has the number of its landmass (1:50m; water under 2 km wide is a river's mouth, no strait), a line over
  land never leaves its own; how much water a crossing has, and where (`sea_along`), is measured on the shores themselves.
- **The lines that were missing** (`complete`): neighbours in one country with no way of less than 2.2 × their distance are
  given a line, or a ferry of its own; neighbours in two countries over a sea a ferry, where the way is over 4 × as long.
  The bake prints them all: read that list after a change.
- Graph per hemisphere (`SPLIT_LON` −30°): Gabriel graph over the cities (convex hull of unit vectors = spherical
  Delaunay) **plus a Gabriel graph within each country** (nearest neighbours across a border — Chinese cities between
  Chita and Blagoveshchensk — must not leave a country without its own line). Each edge is routed by A* over land
  (cost: slope, altitude; a domestic edge pays `ABROAD` × for cells of another country), dropped if longer than
  `LAND_MAX_KM` or a detour beyond `DETOUR_MAX` × and `DETOUR_ADD` km (round Baikal); a Gabriel edge over ≤
  `SHORT_WATER_KM` of water becomes a bridge. The landmasses still apart are joined by the cheapest crossings (Kruskal
  on water + ¼ distance): over land if A* finds a way (Perth, Darwin), else ≤ `BRIDGE_KM` of water a bridge, by
  `TUNNELS` (France – Great Britain; the user, 2026-12-23) a **tunnel**,
  more a **ferry**.
- Border crossings along a path: a stretch abroad shorter than `BORDER_HUG` (40 km) between two stretches of one
  country is a line hugging the border, not two border posts.
- Edge record: `kind` land / bridge / tunnel / ferry, `km`, `water` (km of water crossed), `p` (delta-coded polyline,
  0.01°), `bx` (border crossings `[km, from, to]` — country indices into `DATA_COUNTRIES`), `top` (highest point, m).

- **The land along the lines** (`js/data/land.js`, `DATA_LAND`): every 8 km of every edge four characters — climate
  class, height of the line (60 m a step), how high the hills 4–16 km off (30 m) and the mountains 16–60 km off (60 m)
  stand over it: the height a tenth of that ring's land reaches, on whichever side.
- **The water along the lines** (`js/data/water.js`, `DATA_WATER`): the named rivers of Natural Earth 1:10m (1038
  of them; width by rank, the great ones by name: `RIVER_M`, `RIVER_BIG`) where an edge really crosses them — a line that
  weaves along a river crosses it once or not at all (`WEAVE`, by parity) —, and for every 8 km how much of the country
  within 45 km is open water (`1–9`; `a–i`: with another shore in sight, a lake or a strait). A line runs along a shore
  as on level ground (`Grid.shore`): without it no line went round Baikal, the grid saw only the cliffs behind it.

## The land's nature (stage 5: `js/biome.js`, `js/clime.js`, `js/land.js`)
- **A new biome** is a row in `BIOME.ROWS` and a line in `biomeOf`; all that builds the land reads `CLIME.at(x)` — never
  the route itself: a node a kilometre is laid once, at the km the train will be at there, so segments built at
  different times meet. Colours in a row are hex, kept linear (`BIOME.hex`): mix those, give them to `Color.setRGB`.
- **The mountains of a place stand behind the line whichever way the train runs** (the real side would hide Almaty's
  from every train going east): no direction in the data. Their drawn height: `FOOT`, `WALL` (land.js) — kept under
  the frame's upper edge; `above()` gives the true height of a drawn point, for the snow line and the tree line. Where
  they are over `PEAKS` (700 m) the camera at a stop looks up as for a landmark, and the lens blurs less.
- **Seasons** by climate, latitude and today's date (`BIOME.season`): winter (snow: `KIT.U.snow` for what stands, the
  land's colours), leafless (a winter without snow), spring, autumn, dry seasons. Trees: `FLORA.wear`; a town takes the
  season it was laid in (`o.season`, `o.turf`, `o.trees`).
- Köppen does not tell steppe from wood in Dfb: `biomeOf` has boxes for Kazakhstan / South Siberia and the Canadian
  plains.
- **Water** (`js/water.js`): one level for all of it (`WATER.LEVEL`, −9 m: the line is at 0), two sheets that go with the
  camera; the land is cut under them (`WATER.cut`, the last word in `LAND.height`). A shore stands where `wet` says, on
  the side away from the camera, beyond a town's depth; where another shore is in sight (`shut`) the mountains stand
  behind the water, else the horizon is free (islands only 4–12 km off). A river lies in no town: one that the map has
  in a city is crossed at its edge; one with no room for it is left out. Nothing stands in water: fields, trees,
  poles and the road ask first. Ice by the season's `frost` (not by the snow: Siberia's winters are dry — bare blue ice
  on Baikal), the sea only in the far north.
- **Weather** (`js/weather.js`): nothing is random by the run: numbers that wander over the globe and through the hours
  (`wander`, each value 0–1 equally likely) are held against what the climate says (`climate(k, lat, day)`: the share
  of the time something falls, cloud, thunder, morning fog, dust, wind), so the same place at the same time has the
  same weather, and it rains as often as it should (`tests/weather.spec.js` counts). What falls is snow by the season's
  `flakes`. `cur` goes after the weather in ~25 s (8 s at a high time scale), at once after a jump. Everything shown is
  made at start and hidden; lightning at least 8 s apart (`flash`), never a full-screen white. `?weather=<kind>`; a
  given `?hour=` means `fair` (sheets and tests are the same every day). `CLIME` multiplies the fog's distance by
  `cur.see`, js/sky.js the sun by `cur.sun` (the sky's own light goes up under cloud, at night the most).
- **What only some countries have** (`js/dress.js`): boxes of latitude and longitude with the biome — a new one is a
  template `dress-*`, a line in `kindOf` and a branch in `COUNTRY.plan`. A terrace's hill is a model on flat land
  (its wood stands on it by `y`); its top is kept under the camera's eye, or one sees banks only. `put` options:
  `y` (its own height), `wet` (may stand in water: reeds).
- Review: sheets `weather-*`, `region-*`, `dress-*`, `water-*` (`river: '<name>'` runs to its bridge, `skip: <km>` to a place on the way), `?month=1…12`, `?biome=<row>&relief=<near>,<far>,<elev>&lat=`; sheets `land-*`, `town-*`.
- The land's own trees begin 165 m off (nearer: js/country.js's); they cast no shadow (out of its box). A segment
  takes 3–8 ms to build. An `InstancedMesh` of ≤ 1000 is another shader than a larger one: keep `trees` ≤ 1000.

## The scene (stage 1)
- Axes: +X the way the train runs (always left to right on screen), +Y up, +Z the train's right-hand side where the
  camera is; the track at z = 0, rail top `LAND.RAIL_Y`. The sun's direction is turned into these axes by the route's
  heading (`SUN.dir`), so going north at noon the sun is behind the camera.
- `LAND` bands: near (z −320…140, 100 m segments, 4 m grid, trees, track, shadows), mid (−2600…−300, 500 m, 20–25 m),
  far (−16000…−2500, 2500 m, 100–160 m). A band covers what the camera sees at its far edge (`need`), nearest first,
  ≤ 1 segment built per step after start-up. Slots are a fixed pool: geometry rewritten in place (`needsUpdate`), tree
  instances rewritten; `STATS.built` counts builds. Nothing tall on the camera's side (z > 0): it would hide the train.
- **Double track**: `LAND.TRACKS` — our train keeps right on the camera's side (`ours` +2.05), what comes the other
  way runs on the far track (`other` −2.05); left-hand running (Japan, India, Britain…) would swap them: not wanted (the user, 2027-01-02).
  What runs there: `TRAFFIC`, see stage 7, part 3.
- **Shadows: what stands is kept** (the user, 2026-12-22: as in PitWall). Two maps, the darker taken: `still` (land,
  trees, houses) drawn again once a second, or at once when its box is outrun, the sun jumps, the origin moves or land is
  built; `move` every frame, only what is on the layer `SKY.SHADOW.MOVE`. **Whatever moves must be told so:
  `SKY.moving(mesh)`** (`STOCK.make` and a town's driving cars do it) or its shadow stands still for up to a second;
  something that stands and was changed: `SKY.fresh()`. A frame drawn while `T` stands draws both. Cached = drawn anew,
  to the pixel. RTX 5080, 2560×1440, a frame: a Russian city 1.73 → 1.45 ms, a Chinese metropolis 2.12 → 1.86;
  what is left of the shadows' cost is the driving cars, a draw call a kind and colour.
- Floating origin: `ORIGIN.x` moves by whole `STEP`s (2000 m) when the train passes; `LAND.rebase` / `CAM.rebase`.
- Sky time (property `timemode`): **local** — now, at the train's position (the sun as it really stands there);
  **pc** — the PC clock's hour as local solar time wherever the train is. `?hour=H` forces H o'clock local solar time
  there (review, tests). The HUD clock shows the time in the IANA zone of the last city passed (GeoNames' zone, baked
  per city), or the PC's time in `pc` mode.
- Camera: `?cam=cruise|high` forces a pose. Stage 1 rises while the train stands (dwell / arrived); stage 4 rises ahead
  of stations, junctions and borders.
- Tests run the WebGL 2 backend with `?noloop` (no frame loop; `__t.sim` steps, `__t.render` draws a frame).

**How fast it runs** (js/quality.js; measured on the user's Intel UHD 770 at 1920 × 1080, 2026-12-24, in the town with
the most in sight, Belo Horizonte, standing). The scene pass is nine tenths of a frame, and nearly all of that is what a
pixel of `KIT.material` computes — not triangles (5 ms of a million), not overdraw, not the lens. So:
- **what is not for every pixel lies in an `If` of its own** (a wheel, a clock, leaves, panes, lamps, snow, wet ground):
  the picture is the same, the pass a third cheaper. Inside a branch by a face's kind a texture is read with `.level()` or
  `.grad()`, their derivatives taken outside it; a new effect of the material comes in a branch too;
- `low` (24–28 ms of the card there, `high` 40–55, before this 60–80): `samples` 1, three's Lambert model instead of the
  physical one in every `MeshStandardNodeMaterial`, one reading of each shadow map instead of five, smaller maps, 30 frames
  a second, and `RES` where that is not enough;
- **one kind of thing in all its colours is one draw** (`KIT.many`, by `CITY.bunch` for towns and the country: up to
  `KIT.LIVERIES` liveries; the instances sorted by livery, the colours read from a small texture): 557 draws → 340, the
  processor's part of a frame halved. A new thing laid many times goes through `bunch`, not through `KIT.instances` a
  livery;
- lamps by night cost 9 ms of `low`'s 34 there (a pixel reads up to `QUALITY.p.lamps` of its square's eight; with four the
  light on a platform fell into squares);
- **no step makes much at once** (a hitch is a step over 16 ms; from Hamburg on, 3.8 h at 60×: 130 of them → 44, most just
  over it): the land is a job of many steps (`LAND`: `raise`, `work`, the quota in points, not in ms: a test's run is the
  same each time), a town's, a village's and a station's new models come one a step (`INFRA.staged`: whatever asks for many
  templates runs in it and changes nothing until it is done), only the first picture is made whole (`budget` Infinity).
  Twelve hours on: textures, programs, objects of the scene stay as they were, the heap at 160 MB; geometries grow with the
  countries seen, to the register's 870 templates (~100 MB) at the most;
- to measure: `perfReport(60)` with the pane in sight (a hidden page gets a frame a second), `?gputime=1` for the card's own
  time, `?q-<key>=` for one entry of the preset (`?q=high&q-gloss=0`). A card left idle between frames clocks down and
  looks slower than it is, a busy PC doubles everything: compare two builds in turn, not one number with another day's.

## The models (stage 2; the brief and the catalogue: `MODELS.md`)
- `KIT.instances(template, livery, n)`: many of one template in one draw call (a town's buildings; js/city.js) — an
  `InstancedMesh` with the same geometry and the same material (a second pipeline of it: the instanced one). The
  shader adds the instance's number to the windows' seed, so no two light alike. No bones in it; ribs on a turned
  instance are shaded as if it were not turned (instances are only moved so far).
- **Culling a town** (measured on the RTX 5080 by the helper session, 2026-12-22): one `InstancedMesh` a kind,
  colour and **stretch of the line** (`CITY.make(o, i0, i1)`: 200–400 m), its bounding sphere computed,
  `frustumCulled` on — three culls it for the camera and for the shadow pass. Measured again on 1980478 (4 km of
  town laid, a train of eight, WebGPU, 1440p): a frame is 1.5–3.0 ms wall of the 16.7 (cpu 1.2–2.7, GPU 0.3–0.8)
  — the cost is the CPU's and the **number of draws** (225–300 a frame with the shadow pass), not triangles; a
  stretch of 400 m against one piece: 3–4 times fewer triangles, a little more CPU. What costs most: trees, cars,
  the town's shadows, `town-far`. To do when it matters (a weak CPU / GPU): **the liveries of a template in one
  mesh** (the livery's number as an instance attribute, slot colours from a small palette texture: halves the draws
  and the cpu), `castShadow = false` on rows beyond the shadow box, a new stretch's meshes added 20–30 a frame (its
  first frame is 12–14 ms), far stretches' traffic not ticked. A mesh whose instances move keeps the whole
  stretch's bounding sphere. Not `@three.ez/instanced-mesh` (InstancedMesh2): its
  stable version is WebGL-only, its beta is pinned to one three minor (throws on r187), patches three's internals
  and gives every mesh a cache key of its own (300–500 ms at the first frame of a stretch). **Never compact or
  reorder a stretch's instances**: the windows are seeded by `instanceIndex`, and they would flicker by night.
  Detail by distance, if it is ever needed: another geometry for a whole stretch.
- A model is **code**, written through `KIT` (`js/kit.js`) into a **template**; `KIT.mesh(template, livery)` is one
  mesh, **one draw call**, all with the one kit material (one pipeline for every model, warmed with the scene).
  Vertex buffers: position, normal, `kit` (kind + 16 · bone, a, b, c), `kitc` (colour, sRGB bytes) — 4 of the 8.
- Per mesh, read by the shader from `userData` (TSL `userData` / `referenceBuffer`): `kitA` (metres run → the wheels'
  faces turn; cab light; how clean of the line's dust it stays, 0–1 — `INFRA.make` sets a definition's `clean`: a
  pier or a road is not dusted like a bogie; seed of its windows), `kitL` (front white, front red, rear white, rear red lamps),
  `kitB` (16 bone matrices, written by `KIT.pose` from `userData.bones`). **Never** a material, a colour or a geometry
  changed at run time; a new moving part is a bone, a new look is a kind / mode in the shader.
- **What grows**: a mesh whose `clean` is 2 sways (`KIT.U.time`, `KIT.U.wind`; Pit Wall's plants: the higher a point
  the further it leans, each tree in its own time); foliage written with `K.leaf(col)` is covered with leaves'
  clumps by the material (Danger Close's crowns: a texture of domes of two sizes, laid on from three sides).
- `KIT.U.snow` (0 … 1): snow on whatever looks up — roofs, the ground, trees, a train's and a car's roof (a little
  less on what moves; the user, 2026-12-22: "them too"). The season sets it (stage 5); `models.html?season=winter` / `?snow=1`.
- `KIT.light(night, skyUp, skyLow)` after every `SKY.update` (`setSky` in main.js): windows and lamps by `U.night`,
  the glass mirrors the sky's two colours. `KIT.U.lit` = the share of saloon windows lit.
- **Adding a vehicle**: `STOCK.def` in its theme's file (frame: +X front, origin on the rail top at its centre;
  `K.side` / `K.end` for what sits on walls; `K.sym` for both sides; `PARTS` for the running gear), liveries as slots,
  a `pose(bones, st)` for what moves; look at it in `models.html` from every side, by day and at `?hour=23`; run
  `tests/models.spec.js` (budget, unit normals, faces outward, no zero-area triangle, envelope, same twice — for every
  cargo). A new theme adds its gauge's envelope to `ENVELOPE` there (the test found a hopper 2 cm too wide and a
  tank's rail 10 cm too high: believe it).
- A theme is three files (`stock-<theme>.js` with what it shares and its locomotives, `-pass.js`, `-freight.js`), a
  global of its own (`SOV`, `EUR`: gauge, its kind of end), names prefixed (`sov-`, `eur-`), and the same livery keys
  across its passenger cars (a train is painted as one).
- Offsets on a wall: ≥ 1 cm between layers (paint band, frame, glass) — the depth buffer is good for millimetres at
  the camera's 150–300 m, not less.
- Showroom: `models.html?m=sov-electric,sov-sleeper@blue,sov-flat:logs,sov-gondola:ore~` (`:cargo`, `:*` every cargo,
  `@livery`, `~` turned round; `all`, `theme:soviet`), `view=fit|cruise|high|close|side|front|top` or
  `az= el= d= look=x,y,z`, `hour=`, `doors=1`, `panto=0`, `load=0.5`, `kmh=60`, `livery=N`; drag and wheel.
- **Infrastructure** (`INFRA`, `js/infra*.js`): the same kit, one mesh a thing. Frame: +X along the line, **y = 0 the
  ground of the formation** (rail top `INFRA.RT`, ballast top `INFRA.BT`), `place` says what z = 0 is. A thing is made
  with `INFRA.make(name, { variant })` and driven with `set({ aspect, open, t, depth, pier, seat })`: a signal's
  aspect lights its lamp channels, `open` throws points and opens a level crossing to the road (`t` flashes its
  lamps). Catenary is a 100 m unit (a land segment's length) with its wires; the line's own two tracks stay the
  land's — also on a bridge (its deck is a trough under the land's ballast) and through a crossing (the road leaves
  grooves for the land's rails). Nothing of it is placed in the wallpaper yet (stages 4–7 do that); look at it in
  `models.html?m=none&i=group:signal` (`i=` like `m=`, `:*` every variant, `~` turned round; `aspect=`, `open=1`).
  A lens that is not lit must be dark: `INFRA.head` keeps its colour low and its gain high (`DIM`). Tests:
  `tests/infra.spec.js`.
  - **A bridge** is `[abutment, span × n, abutment turned round]`, joined end to end; the first span gets
    `pier: 0`, both abutments `seat` = their neighbour's `seat`, all of them the valley's `depth` (a definition's
    `depth` is the one it is drawn for; stretching is a bone's scale, so a pier's stone courses stretch with it).
    Spans of different kinds may follow one another: the pier at a joint is the right-hand span's. The showroom
    hides the near land and puts water (`floor=grass`: a dry floor) `depth=` under the formation.
  - **A tunnel** is `[portal, lining × n, portal turned round]`. The lining is only what the camera may see: the
    hill over and in front of it is the land's to cut (stage 5).
  - **A ferry** is `[ferry-end:stern, ferry-deck × n, ferry-bridge, ferry-deck × n, ferry-end:bow]`, as long as
    the train; at a shore `ferry-slip` stands before it (turned round on the other shore), the ship's first unit
    beginning where the slip ends. The ship's rails are its own (their top at `INFRA.RT` at the slip; its waterline
    9 m under y = 0, as `WATER.LEVEL`): the land's track ends at the slip, at a segment's end. All the units and the
    train move as one body (js/strait.js).
  - **A station** is `[station-platform × n, station-small, station-platform × n]` of one style; a platform's edge
    is 1.9 m from its track's middle (a test keeps everything on the line out of a vehicle's room: 1.75 m each way,
    4.8 m up). A building is written in its own frame (y = 0 the platform, its front toward +z) from `BUILD`'s
    parts and its `STYLE` — from a town's station up, **by the style's rule** (`STYLE[k].rule`: storeys, bays, the
    wall and the ground floor's dress, windows, roof) through `BUILD.block`, with `BUILD.tower` and what marks the
    style added by hand; the towns will be built from the same blocks. A great station's roof begins **behind**
    the line's two tracks: our train stands before it in the open — a roof over it would hide it as the camera
    rises. A station's building has windows toward the tracks and at its ends only: its back is never seen. A window of a building is `GLASS.room` (lit by night by its own chance, nobody in it —
    the saloon's glass draws passengers). A new look of roof is a profile for `BUILD.roof`, not a new function.
  - **A railway place** (js/place*.js) is `place: 'line'` like a station: our train on the near track, the place's
    own ground beyond the far track from `PLACE.FAR`. What loads the train **reaches over the line from the far
    side** (a crane's cantilever, a spout, a loader's boom) or stands over it on slim legs (the oil rack's bents,
    a coal silo): nothing wide may stand before the train, and a roof over it is cut open (the gauge hall: the
    far wall and the far half of the roof, the rest in frames). What moves is written **out of a vehicle's room**
    and comes into it by its bone (a barrier is written lifted, a jack's arm drawn back, a spout short): the test
    of the line's clearance reads the template as written. `st.work`: a loading cycle (whole part: which cycle,
    fraction: where in it; not given: at rest); `st.lift` 0–1 the jacks; `st.open` the barrier; `st.turn` the
    turntable. Units that join say `join: '<key>'` (the yard, the gauge hall). A thing that leans (a leg, a brace)
    starts on a pad above the ground, or its corner dips under it. The land gives way to a place as to a station.
  - **A place's tracks are the line's own, and a yard is a row of modules** (the user, 2026-12-22): sleepers drawn
    on one flat face by the kit's material (`K.ties`: a strip at the sleepers' top with their ends down its sides —
    380 triangles for 50 m of eight tracks), rails with bright heads, the line's ballast. Nothing is joined to the
    line, and no buffer stop stands, inside a model. The grid: tracks 4.6 m apart from `PLACE.YZ(0)` (−11.6) back,
    4 / 8 / 12 / 16 of them — the variant of `yard-throat` (`in-N` / `out-N`: a ladder off the line's far track,
    the tracks turning off it; `neck-N`: all into the hump's one), `yard-tracks` (50 m) and `yard-hump`. What may
    stand in the row has `join: 'yard'` and `tracks(variant)` → `{ w, e }` (the z of the tracks at its two edges):
    also `depot-shed` (needs a yard of 8 or more; passes two tracks on), `depot-fuel` (on tracks 0 and 1),
    `freight-container` (track 0). `INFRA.deadEnds(row)` gives where a track meets nothing over a joint; whoever
    lays the row (the showroom now — `?stop=` picks the kind —, the generator in stage 4, which also picks how
    long a yard is and what ends it) sets a `track-buffer` there (frame, prism, post; mound / striped: a bank of earth behind a beam with two sprung buffers, its wall of sleepers at the back) — `INFRA.stopKind`: a mound where wagons roll free (a yard's own tracks), a frame elsewhere (a depot, a fuelling point, a terminal's siding).
  - **Lamps** ✅ (`js/lamps.js`; the user, 2026-12-22: "lamps that light nothing leave the night unreadable"). Not
    three's clustered lights, as first planned: a field of our own, the same on WebGPU and WebGL 2, no light ever added
    to the scene. `LAMPS.of(template)` finds every lens (`K.lampInk`) and every pane of a saloon / a room up to 4.4 m,
    joins what burns close together, and `sort` says what it is by its height, its way and its colour: street, mast,
    head (a vehicle's white `fw` toward +x, `rw` toward −x), car, signal, low, sign, beacon (halo alone), window, room.
    **A new model's lamps shine without a word more**; a wrong sort is mended in `sort`, strengths in `SORT`. Each frame
    (`renderFrame`) the 255 strongest near the camera go into a texture, a grid of 7 m squares (96 × 50) keeps the 8
    strongest of each; `shine(P, N, V)` in the kit's, the land's and the water's material adds them × `diffuseColor`
    (nothing by day: a uniform's branch), wet ground and water send them back. Halos: one instanced mesh; signals have
    theirs by day too. By night what no lamp lights is paler and bluer (js/main.js, the last pass), the moon and the
    night sky are lighter than they were. Intel gen 12, WebGPU, 1920 × 1080, a suburb
    with all 255: 45 ms a frame without them, 52.5 with (0.6 of it the processor's). Lamps cast no shadows — tried
    (2026-12-23): three's shadow maps cost 6 ms a lamp redrawn, 3.5 kept; walls as boxes, looked up by the way round
    each lamp, 3 ms for all of them, but from this camera 0.01–0.3 % of the pixels change. Kept on the branch `lamp-walls`.
    **A red lamp on the last wagon** (the user, 2026-12-23): coaches have theirs in the end wall; where a train's last
    vehicle has none `STOCK.consist` hangs a lantern on it (`tail-lamp`, seen from every side; a child of its mesh).
    A car that is parked has its lamps out: `kitA.y = -1` on its mesh (a town's stand in meshes of their own).
  - **The sun must not jump at a time zone** ✅ (`EASE`, js/main.js; the user, 2026-12-22, watching an old build: the sun moved at once
    when the train crossed into the next zone). Whatever changes the hour the sky is drawn for (a zone crossed, the
    clock's mode changed) is eased over about 60 s — nothing detailed, one smooth blend of the hour. To do with
    the sky's other work (stage 7 at the latest).
  - **The land gives way to a station** (the user, 2026-12: trees stood in a station in a review sheet): where a
    station, its further tracks and its building stand, the wallpaper's land has no trees, poles or anything else
    of its own, and is level (stage 4 places stations: clear the footprint — a city's station reaches 40 m behind
    the line). The showroom hides the near land's trees and poles when a station is shown.
  - **Bone turns** are Euler angles about the model's axes: about x, +z goes **down** for a positive angle (y' =
    −z · sin a) — the plates of `cross-manned` were first written the other way.
  - The user: signals look at the train, so the camera sees them edge on — **a glow is to be added to them later**
    so that they read (stage 7 with the other lights); nothing else about them changes.
- Not there yet (noted for the stages that need them): the headlight's beam and the windows' light on the ground
  (stage 7), bogies turning on a turnout (stage 6), text on models (stage 4).

## Journey (stage 0 state; the two clocks proper come in stage 3)
- Geographic progress: km at the edge's speed (land 70, bridge 60, ferry 28 km/h; themes bring their own in stage 5)
  × `CFG.timeScale` (property `timescale`: 1, 5, 20, 60; `?ts=` takes any, the tests run at 240). Routes are shortest in hours (border posts +6 h, so
  routes keep to one country where they reasonably can; ferry loading +3 h).
- Stops: the destination always; on the way by chance (`pickStops`: 150k ≈ 10 %, 5M+ ≈ 70 %, ≥ `STOP_GAP` 150 km
  apart), seeded per trip. Dwell (visible time): 2 / 5 / 10 / 20 min by population, ÷ √timeScale, at least 60 s.
- After arriving the train stands till a city is asked for. With the property `autonext` (on in Wallpaper Engine, off in a
  browser, where `#hint` asks to choose: the user, 2026-12-31; js/settings.js `HERE`) the next one is picked at once
  (`pickNext`: unvisited first, 800–6000 km, bigger likelier) and shown, and the new trip begins with a stop of 5 min
  (/ √timeScale, at least 60 s; the user, 2026-12-30).
- **A kept city is a name, not a number** (`WORLD.keyOf`, `byKey`: `name|cc`): a journey is kept with both and with the data's
  `STAMP`; after a new bake `renumber` finds its cities again, `rejoin` its place on a way that has changed. What has neither
  goes on from the city the log knows last.
- Saved every 10 s, on pagehide / hidden / WE pause, one journey per hemisphere (`sleeper.journey.E|W`), as of when it last
  ran (`lived`: a page hidden for hours and then shut has those to make up). On load, and
  after a frame gap > 30 s, the time away is made up (`JOURNEY.advance`), at most `CFG.maxAway` hours.
- **Jumps** (`elsewhere`, js/main.js; tests/jump.spec.js): a gap made up, the other half of the world, a page left standing into
  another season — one list of what is reset, for all of them. Where the journey stands the train is at rest at its mark.
  Another destination chosen at a stop: `LINE` `turned` takes away what was laid for the last way, its sea too (`STRAIT.turned`).
- **One page of a storage writes** (`STORE.mine`, js/core.js): a tab and the app, two monitors would write their logs over one
  another. The train is written by it alone when it changes by itself, by any page when a click changes it (`TRAIN.keep(true)`:
  the other pages take it over). The others look on, and start again when the one that wrote is gone. Whatever replaces the log ends with
  `STORE.again(true)`.
- A trip's end is `JOURNEY.end`, not the route's: sent elsewhere at a border or at sea the train goes on to the next city and
  turns off there. A card's hours (`plan`) are reckoned as the bar's (`hours`), never by `route.hours`: those are the
  costs the way is looked for with (6 h a border).
- After a gap `TRAIN.settle()` ends what was being changed (a locomotive, bogies on the jacks): the train stood in Minsk
  1.7 m over the rails.

## Testing
- Playwright Test in Docker: `powershell -ExecutionPolicy Bypass -File tools/test.ps1 [file / -g pattern]`
  (`$env:SEED = N` for another seed). The first run writes `package-lock.json`.
- By default the processor draws (SwiftShader: the same on every machine, and all its cores busy: more workers than cores
  allow are slower than one). `GPU=1` (playwright.config.js; Playwright on Windows itself, not in Docker) draws by the
  graphics card: RTX 5080, one worker, all 248 tests in 24 minutes, the same results.
- `tests/support/harness.js`: seeded `Math.random`, a fixed clock (`__t.clock(ms)` moves it, survives a reload), no
  `requestAnimationFrame` (`__t.sim(sec)` = `step(0.05)` per tick), storage cleared on the first load, any page error
  fails the test.
- `world.spec.js` (pure world over the baked data), `journey.spec.js` (map, click, running, time away, hemispheres),
  `scene.spec.js` (the corridor, the camera, the sun, the oncoming train, the time of day), `shadow.spec.js` (the kept
  shadows), `models.spec.js` (every
  vehicle; boots `models.html`: `wp.boot({ page: 'models.html', query })`), `repo.spec.js` (cache-buster — the
  showroom's tags too, load order line above, properties, labels, comments, formatting).
- Review sheets: `tools/test.ps1 -c tools/preview.config.js [-g models]` → `review/*.png` (git-ignored).
- Preview: `python tools/serve.py 8779` (no-store: `python -m http.server` lets the browser keep old scripts), open
  `http://localhost:8779/`. URL params: `?hemi=W`, `?ts=60`, `?seed=N`, `?hour=14`, `?cam=high`, `?gl=webgl2`, `?noloop`.
- **Read the pictures**: after a visual change, screenshot it and look; a passing test says nothing about the look.

## Lessons carried over from the sibling wallpapers (keep them)
- WE sends its properties once; a reloaded page gets none → cache and replay them (`main.js`).
- Never an `OrthographicCamera` in the scene pass (it rebuilt every shader on the first view change); use a perspective
  camera (or Fishy's `IsoCamera`).
- Warm every shader under the splash, then 4 settle frames; anything that appears later must exist (hidden) at warm-up.
- A mesh removed for good: dispose the geometry **and** `forget()` its render objects (three keeps a record per object
  drawn until its material is disposed — Fishy leaked 5 MB/h).
- ≤ 8 vertex buffers per pipeline on WebGPU; no `DynamicDrawUsage`; a lamp is an emissive face, its light a request to the pooled clustered lights (stage 7), never a light of its own;
  a NaN guard before bloom; a fallback chain when frames come out black (no bloom → WebGL 2).
- In a standard TSL material: `normalize(d)` / `inverseSqrt`, never a vector over its own length (an Adreno driver
  refused the pipeline and WebGPU dropped the whole pass).
- Pools, no geometry per spawn; time accumulators, not per-frame counts; scratch vectors never passed to a function
  that writes them too; DOM written only when a value changes.
- Music is mood, not a visualiser: `floor + (1 − floor) · music`, fast attack, slow release; a beat only picks the
  moment of what was coming anyway; lightning ≥ 5 s apart.
- A zero-size window keeps the last good size (one made every layout NaN).

## Plan (stages)
**Stop rule**: after each stage, stop — send the user screenshots (where there is something to see), a short summary of
what was done, and what comes next — and wait for their word before the next stage. Commit at the end of each stage
(local repository; the user adds the remote).

0. **World data + map + routing** ✅ — `build_world.py`, the graph, `WORLD`, `JOURNEY` (stops, autopilot, time away),
   the hemisphere map with click-to-go, tests.
1. **Corridor & camera** ✅ — three.js r187 bundle, the corridor of pooled segments in three bands built ahead / let
   go behind (floating origin), track, one biome (temperate fields and woods), sky and sun from the train's lat/lon and
   UTC, the camera's cruise view and its rise while the train stands, the mini map + full map, settings drawer.
2. **Models** — every model the wallpaper needs, built in code: the brief is **`MODELS.md`** (conventions, budgets,
   the catalogue: five themes of rolling stock, railway infrastructure, stations, the land kit, the showroom). The user
   runs this stage on a stronger model for quality; it has sub-stages of its own (`MODELS.md` §8), each stopped for
   review: **2.1 kit & showroom ✅**, **2.2 the Soviet theme ✅** (4 locomotives, 5 passenger cars, 7 freight wagons,
   running in the wallpaper), 2.3 the other four themes — **European ✅** (3 locomotives, 5 passenger cars, 8 freight
   wagons; rounded), **North American ✅** (3 locomotives, 5 passenger cars, 8 freight cars and the caboose), **East
   Asian ✅** (3 locomotives, a high-speed set of 3, a commuter set of 2, a night train of 4, 7 freight wagons), **Indian ✅** (2 locomotives, 5 passenger cars, 4 freight
   wagons and the brake van) — all five themes done —, 2.4 infrastructure — **part 1 ✅** (the register, the track kit, the overhead line, signals, lineside), **part 2 ✅**
   (level crossings, bridges, tunnel portals and the cut-open tunnel), **part 3 ✅** (the train ferry and its slip) —
   2.4 done —, 2.5 **ten region styles** (the user's wish and choice, 2026-12; the list in `MODELS.md` §5) as kits of parts and the stations put together from them, 2.6 **cities by size and style** (village /
   town / city / big city / metropolis round the station; `MODELS.md` §6), 2.7 the land kit; then the landmark trial
   (`MODELS.md` §6). 2.5 **part 1 ✅**: the building kit, the ten styles, the station of a town in each; **part 2 ✅**: the styles' rules and
   the block generator, the station of a city in each (three platforms, four tracks, canopies, footbridges and
   subways, people); **part 3 ✅**: the great stations — of a big city and of a metropolis — under vaults, flat roofs
   or canopies; **part 4 ✅**: the railway places — seven freight terminals, the marshalling yard, the depot, the
   border post, the gauge-change shed (2.5 done). 2.6 **part 1 ✅**: what a town is built of — nine kinds of
   building in each of the ten styles (`js/town.js`); **part 2 ✅**: the generator (`js/city.js`: a segment from its
   own seed — layers, rows along streets, the skyline, the landmark —, instanced; `models.html?city=russian:city`).
   2.7 the land kit, **part 1 ✅**: vegetation (`js/flora.js`) and a town dressed with it — trees along the
   streets and in the gardens by the style, fences and beds between houses, a side street every other segment.
   **Part 2 ✅**: road vehicles and roads (`js/road.js`), a town's traffic (`CITY.make().tick(dt)`: cars each way
   along every street on their own side, turning round at its end; cars standing before houses and in yards).
   **Part 3 ✅**: industry and what floats (`js/works.js`); a works stands on the edge of a town here and there.
   **Part 4 ✅**: animals and what is in the sky (`js/fauna.js`). Next:
   **Part 5 ✅**: the seasons of what grows (a town's `season`: leaves turned, shed — a `bare` variant —, the
   evergreens under snow, blossom) and `field` (wheat, maize, rape, stubble, ploughed earth, a vineyard, a
   paddy, hay). **2.7 is done.** Left of stage 2: the landmark trial and the check on a real GPU.
3. **Train & consist editor** ✅ — `js/consist.js` (five themes, eight presets, 2–30 cars; a list made by hand is
   checked), `TRAIN.set` changes the train on the run without a leak; a freight gathers way and brakes slower, the
   couplings' play runs out and in from the locomotive back, every vehicle sways on its springs. **One's own train
   is the user's, put together in the depot panel** (`js/depot.js`, the button "Train": the row of vehicles, a
   selected one moved / turned / given its next cargo or paint / taken out, the catalogue by theme and by kind,
   a whole train by a preset) — kept in `STORE` 'train'; **no Wallpaper Engine properties for it** (the user,
   2026-12-22: "through the settings it would be too involved"), and themes may be mixed. **The traffic is the
   country's** (`CONSIST.themeOf(iso, continent)`): what comes the other way in Europe is European whatever one's
   own train is. Thumbnails: `js/data/thumbs.js`, baked by `tools/test.ps1 -c tools/thumbs.config.js` (again when a
   vehicle's model changes). **Stage 4 to do (the user)**: a wagon's cargo changes by itself at a freight station —
   loaded or unloaded there —, the panel's "Next cargo" stays for choosing by hand. Plan as written: the real consist on the track (bogies on the rails, couplers, slack, speed profile),
   the depot panel: add / remove / reorder cars, mix passenger and freight, presets, car count, theme `auto` or fixed.
4. **Stations & the two clocks** — **part 1 ✅**: `js/line.js` — the towns and stations of the route stand in the
   wallpaper: a place is given its metres so that the train, at the speed it shows, comes to it when the journey
   does; the train brakes to the mark its nose stands at (`LINE.stopX`), the camera rises 450 m before it; a town
   takes at most 45 % of the visible way to its neighbour (at a high time scale the stretches are short: the
   compression), one with no room and no stop is run past; the land is level and bare under a town. A journey
   with none kept begins in a city drawn by chance (`?from=Name,CC`, `?from=default`: Moscow / Chicago — the tests).
   **A station's tracks run on** (the user, 2026-12-22: "a station always ends in dead ends"): `station-throat`
   (js/place.js `ladder`, the yard's own) takes them back into the line — at the end away from the yard always, where
   there is room, at the other by chance; an end without one has buffer stops (`STATION.lines`, `INFRA.deadEnds`).
   **A city's own landmark** (280 cities, the helper session builds them: js/landmarks.js + js/landmark-*.js,
   `LANDMARKS.of(city)` → a thing's name; true size in metres, front toward +z, any width): one mesh far behind the
   town (`LINE` `sightOf` / `buildLandmark`): nine times its height off, or its width / 0.6; what would stand over
   3600 m off stands there, smaller by as much. Floodlit by night (`kitA.y` = 2: a dark one as brightly as a pale one), but not the
   hill it stands on (`LMK.hill` → `K.ground`); what stands on a hill (`HILLS`) is drawn larger than it is where it would be a dot (Rio,
   Cochabamba, Bogotá, Los Angeles) and further off, so that its top is clear of the bar. All 280 were looked at in
   their cities by day, under way and by night (2026-12-30): no cost to be measured, cables under 0.3 m flicker. Before it
   only what is low (`CITY.SIGHT.cap`) and, by turns and by chance (`s.built`), a park and quarters of low houses —
   a park all the way looked strange (the user). Round it the town goes on (`CITY.far`). **A bridge spans water**
   (`bay`: `s.water`, a headland at each end as high as its deck); told by the word "Bridge" in its title.
   (`CITY` `o.landmark` can set one in the first rows instead — not used.) **Part 2 ✅ — a place by the train** (`LINE` `layout`): rows of units along the line — the station where the
   coaches come to stand, the terminal of the cargo most of the wagons carry where those stand (a unit a 100 m of
   them, three at most; a train with no coaches: the station out of its way), a yard beyond (4–16 tracks, its
   length, a hump, a depot, a fuelling point or a throat at its end by the place's size and by chance), buffer
   stops by `INFRA.deadEnds`; the town gives way to each (`CITY` `o.clear`). A train changed in the depot panel
   has the places ahead laid anew (`LINE.refit`). People wait where the coaches stop and thin out while the train
   stands. **At its terminal a wagon's cargo changes by itself** (`TERMINAL.turn`, `LINE` `work`): wagon after
   wagon for most of the stop, the terminal at work (`st.work`), the frame's middle on the terminal
   (`LINE.frameX`); the train's list is kept as the depot's is; a train that stood there when the wallpaper began
   is left alone. The stop's clock runs once the train stands (at a high time scale the journey is there first).
   **Part 3 ✅ — the country, the line strip, the departure board.** `js/country.js`: the line between the towns in
   stretches of 400 m (farm, meadow, village, wind turbines, wild) laid 2.9 km ahead (what they are, the land under
   them) and built 750 m ahead; crops, cattle and level crossings by the style (`COUNTRY.FARM`); a town's free
   pieces only. `LAND.zone({ soft })`: farmland — the hills smoothed by 88 %, the ground rising evenly from the line
   so that the fields lie open to a low camera; a field is sheared onto it by its four corners. **The camera's side**
   is dressed too: fields (large ones), a road along the line with a dozen cars (`COUNTRY.cars`, reused for ever; at
   the road's end they turn off), and by a town (the user, 2026-12-22: "why only fields?") 100 m pieces of streets
   with low houses, industry, shops with a car park or a filling station (js/front.js), fields among them toward the
   town's edge; a village at the line has a few houses too. **Everything there stands under the line of sight** from
   the camera at its lowest to our rails: `HEAD(z)`, the taller the further from the line (a test in every style).
   A
   crossing shuts for our train and for one the other way. What stage 5 takes over: which kinds of stretch and crops
   a biome has (a desert has none), the old cones of the land's own forest. `js/strip.js`: the route as a metro line,
   the train standing still on it (property `linestrip`); the hour at a stop is `JOURNEY.eta(km)` from now, in that
   city's zone. `js/board.js`: one board for the whole wallpaper, moved to the station nearest to the train; the
   other trains on it go to cities the graph really joins, seeded by the city and the clock; writing whose letters
   join is one flap. Native names come from the language-tagged `alternateNamesV2` (`local_name` in tools/build_world.py). **Fields in relief** (`KIND.crop`, `KIT.crop(col, pitch, deep, ragged)`; the user, 2026-12-22): a field is still one
   box — in the pixel shader the eye's ray goes on down into the crop (12 steps at most, in a branch only a field's
   pixels take) till it meets a row: rows hide one another, are lit from the sun's side (`U.sun`), gusts run over
   them; where a row is narrower than a pixel its mean is left, and by the speed (`U.run`: rows that go by half
   their distance a frame would seem to stand or go backwards) it is blurred. Costs nothing measurable on an RTX 5080. Dull surfaces (`clean` > 0.55) are rougher in the kit's material: a low sun turned roads white.
5. **The land** — all biomes from Köppen + elevation, region dressing, real far ridges, rivers and bridges at real
   crossings, lakes and coasts, seasons by hemisphere, weather by climate.
   **Part 1 ✅ — biomes, mountains, seasons** (see "The land's nature"). The user asked for Almaty in particular: a
   snowy wall behind the town (sheets `mark-almaty`, `land-almaty`, `land-almaty-winter`).
   **Part 2 ✅ — water:** rivers with bridges at the real crossings, streams, lakes and coasts beside the line, ice (see
   "The land's nature"). Left: rivers inside a town, straits and long sea bridges (stage 6).
   **Part 3 ✅ — weather by climate, region dressing** (see "The land's nature"): cloud, rain, snow, thunder, fog,
   dust; the property Weather; the rivers from Natural Earth 1:10m (1038 names); rice terraces, oases, herders' camps,
   mesas, reeds, termites' mounds, olive groves, the trees of Australia and of the African savanna. **Stage 5 is
   done.** Left: lights of cars and streets in rain and fog, wet reflections (stage 7), the cost of the rain on a real
   GPU.
   With it (the user, 2026-12-22): the road beside the line no longer breaks off — it leaves in a wide bend
   (`road-bend`, `COUNTRY.bends`) and the cars go with it; a second click on the wagon looked at keeps the camera there.
   Mended on the way: a place's templates are made one a step before it is laid (`INFRA.staged`; 51 ms out of Moscow
   before: to be measured again on the RTX 5080; at ×60 a town that turns up already beside the train is still
   laid at once, ~100 ms), the crops' rows are blurred by the speed (to be seen there too).
6. **Themes & borders**, in parts, each stopped for review:
   - **part 1** ✅ **borders**: the train stops at a border post before its barrier (5 min at 1×, / √scale, 60 s at the
     least; counted in every ETA), two guards walk along it, the barrier lifts 8 s before the time is up; no train
     comes the other way meanwhile. Open borders are a sign. `gate` for the guarded ones (`WORLD.borderKind`'s list),
     `halt` far from cities, `house` else. Flags of 176 countries in code; names on the board in the country's own
     language (`Intl.DisplayNames`). **A fence to the horizon** on both sides of the line at every post (the user,
     2026-12-22): wire on posts; at a guarded border a steel wall, a raked strip, a second fence, lamps and towers
     (`fenceMesh`; five pieces, one a step, laid on the land, laid anew when the land under it changes; trees and fields
     keep off it: `BORDER.clear`). Mended on the way (all at high time scales): a train ran through its stop when
     the next one was laid already; places are now laid in the route's order only (`p.km`, `p.of`), a border moves on
     till it has its own ground; the land's nodes follow the places (`LINE.kmAt`), a new trip's land is its own; a
     gap made up (`skip`, main.js) lays the scene anew.
   - **part 2a** ✅ **wires and locomotives**: the overhead line is laid along the line (`js/wires.js`), by the real
     share of each country's lines (`RAILS.WIRED`), as whole main lines grown from the biggest cities. Where the wires
     end or begin, or another theme's railways do (a checked border), the train stops — also in a city that was no
     stop — and its locomotive is changed (`TRAIN.shunting`: wait → off → gap → on → couple, ~75 s, the journey's
     clock waits; at least 100 s of a stop, 8 min / √scale); the coaches do not move, the frame stays at the coupling.
     A diesel stands in for an electric without wires, a set that drives itself is towed; with a diesel anywhere in the
     train nothing is changed, its electrics lower their pantographs before the wires end and run along (the user,
     2026-12-22; `v.panto` by `WIRES.at` over each). **Follow the country**
     (`CFG.train.auto`, on by default; a button in the depot): the locomotive is the country's; a trip that begins in
     another theme's country begins with its train (the old one leaves, the other draws in). A train put together by
     hand turns that off: only what cannot run is replaced. Oncoming trains likewise. Pantographs reach the wire
     whatever the roof's height (`PARTS.risen`). The departure board is as large as the station (the user, 2026-12-22).
   - **part 2b** ✅ **gauge breaks**: every country has a gauge (`WORLD.gauge`: 1435 / 1520 / 1668 / 1600 / 1676 / 1067 /
     1000); a route has an event 'gauge' 4 km after a border where it changes (12 km after the first city beyond a sea).
     At a looked-at border a **hall** (`GAUGE`, `gauge-shed` `jacks`): the train stands in it (10 min / √scale, 150 s at the
     least), the locomotive leaves into a siding beyond the hall (`LOOP.siding`), the cars go up on the jacks, a low
     battery tug (`gauge-tug`) passes under them, gathers their bogies into a string and pushes it out into the siding,
     comes back down the line with the others and leaves each under its car — a bogie is on a bone of its own (`PARTS` →
     'bogie', `v.rail(i, g, dx, dy, dz, ry)`); they are the same meshes, given the other width out of the frame —, down
     again, the next country's locomotive backs on (`TRAIN.shunting`: … gap → lift → out → in → down → on …). The rails
     of both gauges lie in the hall and on to the points (the user, 2026-12-23: "the bogies vanish inside the hall"). So the
     locomotive is changed there, not at the post too. At an open border (Spain – France, Lithuania – Poland) a
     **changer**: run through at 20 km/h without a stop, each bogie of the new width as it passes; the frame stays on it.
     The rails of the line and the bogies of every train are of the country's true width. Mended on the way: 75 edges
     had no border though their cities lie in two countries (js/world.js, `bx`); a post was laid before a town the route
     comes to first; a camera fixed on a locomotive that is changed went off with it (the user, 2026-12-22);
     where a side street met a street the pavement or the verge lay between the two (`town-mouth`; the user, 2026-12-22).
   - **part 3** ✅ **train ferries and long bridges** (`js/strait.js`): where a bridge or ferry edge lies over the sea is
     baked (`DATA_WATER.sea`, `sea_along` in tools/build_world.py: 66 crossings, a bridge may have several spans); a route
     has a 'shore' at either end of each. **The bridge**: spans of 60 m, one stayed in 1500 m; the wires go over it.
     **The ferry**: the train rolls aboard at 6 m/s and stops (8 min / √scale, 60 s at the least), the ramps go up, the
     ship carries it — wheels still, both on one swell —, the ramps come down, it rolls ashore; no wires there: an
     electric creeps on and off by itself (its battery). `JOURNEY.speed()` is by where the train is (the straits at theirs),
     and a kilometre is as many metres of the scene everywhere (`LINE.metres`, `TRAIN.cap`). Restored at sea, the train is
     on the ship. The quay reaches 200 m back from the shore and 125 m to each side
     (the user, 2026-12-23: it looked empty and small): a passengers' hall, warehouses and cranes over a coaster beyond the
     line, a car park, goods in store and a fishermen's corner before it — all of it low, the road at z 26 so that lorries
     do not hide the train's wheels —, a landing stage, a breakwater behind the ship with boats in its lee.
     **A border at sea** (the user, 2026-12-23): where the countries of the two shores check one another (`sea.cross`,
     js/world.js; not an open border, as Tenerife – Funchal), both quays are 100 m longer and have a zone behind fences
     with a post of js/border.js in it (`p.post`, `BORDER.onQuay`: a part of the harbour, not a place of the route; the
     route's own 'border' event stays in mid-sea). The train is looked at there (5 min / √scale) before it goes aboard and
     after it has come ashore; the port's stand goes on meanwhile (`check`: the journey's clock waits, `LINE.restop` moves
     the point it stops at). The land one leaves by is the one country's till the sea, the other's after it.
     Rails aboard are 1520 whatever the gauge; the funnels smoke (js/smoke.js). Mended on the way: a
     town moved on by what lies before it was laid again and again; the train was drawn 2 km off for a frame when the
     origin moved (`TRAIN.rebase`).
   - **part 4**: **marshalling yards** ✅ (`js/yard.js`): wagons stand on their tracks; the hump works — a diesel pushes a
     cut to the crest, the wagons roll down one by one through the fan to the track each is for and stop against what
     stands there, the diesel goes back for the next cut; it begins when the train is near enough to see it. A goods
     train that stops at a city from 300k on may stand **beside the yard** instead of at a terminal (`lay.shunt`,
     `LINE` `SHUNT`): the yard's diesel takes its last third away and brings others (`TERMINAL.swap`, `TRAIN.exchange`);
     the list is the train's from then on. One kind of wagon stays one kind; a train put together by hand
     (`CFG.train.made`) gets the same kinds back. Not at time scales over 60.
     **Junctions** ✅ (`js/junction.js`): at the end of about three towns in five another line of the graph is seen to leave
     ours on the far side, or to join it: a double line through a fan of points (`junction-throat`, js/place.js; its shape
     is `PLACE.ways.fork`), wired where that line is, with signals. Lines to the right of the way would cross the houses
     before the camera: not shown. The camera rises for it (from 4° the fan is one flat strip), the display names the line.
7. **Light and life** (sound and music: stage 12), in parts, a stop after each: **1** ✅ the light of lamps, moonlight,
   the hour eased; **2** ✅ smoke, wet ground; **3** traffic: oncoming and overtaking trains, level crossings that close;
   **4** animals, aircraft, rare wonders ✅; **5** traction ✅.
   **Clear nights lighter** ✅ (moonlight; the user, 2026-12-22: a clear night is nearly black — together with the lights
   of cars, streets and the train's headlamp, here).
   **Smoke** ✅ (`js/smoke.js`; the user, 2026-12-22: the diesels' exhausts) — a pool of 1600 puffs, one draw call, made at
   the start. A puff is written once, at its birth; the shader moves it by its age (`U.now`: the pool's own clock, put
   back every 4096 s by `shift`). Sources are **read off the models**, as lamps are: `K.smoke(x, y, z, kind, width)` where a
   chimney is written (`B.chimney` does it: every house's is a `hearth`), `meta.smoke` a diesel's exhaust. Kinds and their
   strengths: `KIND`. A diesel's load follows from how its mesh gathers way (`exhaust`): thick and dark on setting off, a
   wisp under way, next to nothing at a stand; off in a hall and aboard a ship (`unit.lit`, `unit.cold`). Hearths and the
   Soviet coaches' stoves by the season (`cold`), 22 houses at a time; stacks, cooling towers, funnels always. **Yurts do
   not smoke** (the user, 2026-12-23). What comes into the frame has its plume already (`next` lies in the past).
   **Wet ground** ✅ (`KIT.pools`, `KIT.mirror`): a film of the sky on whatever looks up, puddles on level ground — on
   paving more than on grass, growing as `U.wet` rises, the last to dry (ten minutes); lamps shine in them. Not on what
   rolls, nor on roofs; snow hides them. The whole of a street under puddles looked like thaw: they are few.
   Both together about 1 ms at 1920×1080 on an Intel gen 12 (WebGPU).
   Whoever keeps a list of meshes between two looks at the scene (js/lamps.js, js/smoke.js) asks `inScene(mesh)` before
   it reads where one stands: a stretch let go has lost the place of the group it was in (the user, 2026-12-23: street
   lamps flashed in a field). All red lamps of a crossing flash in turn, those on the booms too.
   **Traffic** ✅ (`js/traffic.js`, `js/crossing.js`): on the far track one train at a time, of the country's own railway,
   made while nobody sees it (its templates one a step), a new one every time. `chances` says what fits the moment:
   **meet** (the other way), **call** (a passenger train at a town's platform, doors open), **held** (a freight at a red
   signal that sets off when we have come up), and the three that need a passing loop. None at a border post, a gauge
   change or a ferry
   (`barred`). The wait: 45–140 s × how busy the line is (the cities at the ends of the leg). By night three passenger
   trains in four are sleepers. **Signals** every 1200 m (`BLOCK`): red behind a train, yellow a block on, then green;
   yellow before a stop; none in a town, over water, at a junction or a border. **Whoever must know of a train on the
   far track asks `TRAFFIC.span()`.** Crossings shut 14 s before a train; cars come from the fields or out of the village's
   street, queue, give way to the road beside the line. Mended on the way: fields lay over the bends of that road, its cars
   drove through the crops (`blocks`, js/country.js).
   **Passing loops** ✅ (`js/loop.js`; the user, 2026-12-23: nobody overtakes on the track of those who come the other way;
   the slower goes aside and waits, anywhere on the line): a third track with its points, wires and signals, laid out of
   sight ahead when it is wanted (`plan(len, ours, side)`, `find`: clear of rivers, seas, places; at a town's edge too), let go
   behind. **over**: ours runs in at 40 km/h, stands, a faster train passes on the track it has left, it goes on;
   **slow**: a freight stands in one till we are past — on the camera's side too: it hides our train meanwhile (the user: let it).
   **aside**: beyond the far track lie the loops of those who come the other way: a freight stands in one (`LOOP.host`), a
   faster train the other way passes it as we do. A vehicle stands on the way by two points of it (`lay`); `JOURNEY.pace` slows the journey's clock meanwhile, `LOOP.limit`
   the train. Whatever is laid beside the track asks `LOOP.near(x, m, side)`: crossings are left out over one, masts and
   telegraph poles make room, rivers keep off (`LINE.towns`).
   **Headlights** (the user, 2026-12-23: the light hung a metre under the lens): the white lamps of a front are one
   light, but it shines from the strongest of them and each has a halo of its own (`lenses`, js/lamps.js).
   **Animals, aircraft, wonders** ✅ (`js/herd.js`, `js/aloft.js`, `js/wonder.js`). A herd keeps to the strip between the
   poles and the first fences (z −10.6 … −16.2), its legs go by the ground it covers; deer graze till the train comes,
   then make for the fields. None in a town, on a road, in a river, by a loop. Everything that flies crosses the frame once
   at a height the camera sees (seven degrees of sky). By night the lens leaves a clear sky sharp (`LENS.set(…, stars)`):
   blurred, stars are gone. The northern lights by magnetic latitude and by a dice of three hours; seen to the pole's side
   only, unless one is under them; they light the snow a little (js/sky.js: a tenth — at a third the land was teal).
   A launch only in open country with a clear sky, within reach of a real site. (There was a ghost
   train; taken out: the user, 2026-12-23, "that has been done already".) All of it is made hidden at the start: nothing compiles later.
   **What walks** steps as far as it goes: a leg's swing and its turn come from the ground covered (`st.gone`, `st.way`), never
   from the clock (the user, 2026-12-23: the border guard marched on the spot).
   **The camera stays with the train** on the way to a stop (`AHEAD`, js/camera.js): a frame centred on a post, a hall or a
   terminal from 450 m off left the train behind while it braked (the user, 2026-12-23).
   **Clocks** ✅ (the user, 2026-12-23): the dials on stations, churches and landmarks show the local time — `K.dial`
   (kind `dial`: hands and marks are drawn by the kit's material, no geometry moves), the time from `dials()`
   (js/main.js) through `KIT.U.clock`. A new clock is `BUILD.clock` or `K.dial`, never hands of its own.
   **The tunnel under the Channel** ✅ (the user, 2026-12-23; `js/tube.js`): an edge of the kind `tunnel` instead of the
   ferry Lille – Saint Peters; the train stays, the land comes up over it (`over`), the sea `SURFACE` m over the rails. The
   border post stands where the train comes out. Wires all through it (`RAILS`: `under`).
   **Tunnels through hills** ✅ (the user, 2026-12-23): one in some of the stretches of `STEP` m by how high the land
   stands by the line (`often`: none under 260 m, 13 % from 900 m), 200 m – 2 km long, clear of towns, rivers, loops and
   seas (`room`; what a town has no other place for goes: `LINE` `inTheWay`). `STRAIT.over` counts a hill as well,
   `STRAIT.sea` does not. The hill's back is kept in the frame (≤ 33 m over the rails: rock alone is dull), the sun shines
   on it (`TUBE.deep` 0: only a sea dims it) and is kept out of the tunnel by a wall that is not drawn (`shade`).
   No snow on the line in a tunnel but at its portals (`KIT.U.dry`: x from … to).
   **A click on the locomotive** leads to the locomotive (the user, 2026-12-23): `CAM.focus(0)` holds it where a place
   has a frame of its own (`LINE.frameX`: a terminal, a border, a shunt); `null` is the usual frame, and 0 becomes it
   again once the train is on its way.
   **A stop is never laid nearer than the train can brake** (`TRAIN.needs`; the user, 2026-12-23: after a gap made up
   that ended just before a border the train ran through the barrier at full speed, the camera stayed at the post): the
   journey's clock waits for the train.
   **The camera goes along the train** no faster than `CAM` `PAN` (from a terminal's crane to the locomotive it flew).
   **Snow** (the user, 2026-12-23): thin snow lies in patches (`KIT.cover`, the land's and the kit's alike; the land's vertices
   carry how much there is, `snow`), on what stands only; every track is under it the same (`KIT.trackSnow`: beds are
   written with `K.ballast`, never `K.ink`); a crop is under it with its sides.
   **Traction** ✅ (`js/traction.js`; the user, 2026-12-22): how a train gathers way by what it is made of — every vehicle
   has a mass (with its load, by how full it is), every locomotive a starting force and a power: the pull falls with the
   speed; an electric without a wire is dead weight. Between a floor (0.2 m/s²: an overloaded train is at speed within
   three minutes) and what passengers or couplings bear (0.65 / 0.45). The brake by the mass too, far less. The trains on
   the other track as well. A diesel smokes by how hard it works (`unit.work`): a heavy train's is dark till it is at
   speed, a light one's clears soon. Only what is seen: the journey's clock knows nothing of it. A new locomotive needs a
   row in `LOCO` (tests/traction.spec.js finds one without). The depot shows the train's mass and power.
8. **Log & awards**, in parts, a stop after each: **1** ✅ the log, postcards on arrival, the atlas; **2** ✅ awards,
   what they open, the save code.
   **The log** (`js/log.js`, `js/book.js`): one record a city (the last stop there: the hour, the train, the weather),
   counters, the lines run over (a bit an edge, thrown away when the graph's `STAMP` changes), kept under the city's
   name, not its index: the data may be baked anew. A log read back is checked field by field. Time made up while the
   wallpaper was closed counts as well, each stop at the hour the train was there (`JOURNEY.now`).
   **Postcards** (`js/card.js`) are not kept as pictures but drawn again from the record; their cut-outs —
   `js/data/cards.js`, some 5 MB, fetched by the first card — are baked by `tools/test.ps1 -c tools/cards.config.js`
   (6 minutes; **again when a landmark, a town's style or a vehicle is new or changed**). A landmark stands *in* its
   town (the user, 2026-12-23: not in a field before it): the town behind it paler, a row of houses before its foot;
   one on a hill looks over the roofs.
   **The sun goes round a bend** (`EASE.heading`, js/main.js; the user, 2026-12-23: the light leapt at 20×): a route is
   straight pieces, the scene's sun is turned by their heading, and at a vertex it leapt by up to tens of degrees.
   Never hand `WORLD.along().heading` to anything seen without easing it.
   **Shadows while the train stands**: the still map is drawn again every `SHADOW.STOOD` s then, not once a second
   (the user, 2026-12-23: the trees swayed, their shadows lagged behind).
   **Doors** are open at every station the train stands at, the end of its journey too (`TRAIN.update`); it does not
   leave before they are shut; a goods train's vans open theirs at the goods terminal while it works (`LINE.job`).
   A goods train is not on the departure board (the user, 2026-12-23).
   **Awards** (`js/awards.js`; the list is the user's, 2026-12-23, gone over once more the same day): 44, six of them
   secret; each opens a paint for the whole train, an ornament or a special car, nine of a country's great cities (`land-…`, `been`)
   a paint in its manner and for six of them a car besides. What could be had before is free as
   ever. **Kilometres are those really run before one's eyes** (`LOG.road`, `S.road`: "so that the speed-up has no
   effect"), but a trip's length is its route's. An id is in people's logs: never changed or used again; a new award is
   a row. `notice` (js/main.js) writes what is seen — landmarks, wonders, the feasts' days (`FESTS`, as in fishy: ten
   minutes under way in them) — into the log twice a second.
   **Paint and ornaments** (`js/flair.js`) belong to the train, not to a vehicle (`CFG.train.paint`, `deco`): the next
   locomotive wears them too. **A thing's place is looked for** (`place`): a vehicle's side is drawn into a map of 10 cm
   — how far out, what of —, and the flattest whole wall near where the thing would be is taken: no door, no window, no
   grille; a new locomotive needs nothing. `review/sheet-flair.png` shows all heads (`tools/preview.spec.js`, "flair",
   then "award sheets"). Taken out again, as they looked odd: a pennant, stripes, staffs with flags, a striped beam, a
   fixed plough, a camera and a star on the roof.
   Closed wagons (`SHUT`: boxcars, vans, hoppers, tanks, a caboose) wear a paint with its pictures as well, open ones
   do not.
   The nameplate and the route boards take their colours from the vehicle's own paint (`FLAIR.tint`; the user, same day).
   **Pictures on a paint** (`js/art.js`; the user, 2026-12-23: Moon, Express, Tropics, Sea
   Breeze, Retro, Night Mail, Aurora, Midnight, Atlas, Postcard — which names the city the route begins in —, River): `ART.SETS` —
   what is drawn (metres, y up) and where it goes on a vehicle. They lie on the vehicle's own painted triangles, cut to
   the picture, so windows and grilles stay free and a door takes its part along; `spot` looks for room. A new one is a
   row there and nothing else; look at it with the previews "art", then "art sheet".
   **Special cars** (`js/stock-special.js`; the user: "without any purpose, simply fun"): in the depot's tab; terminals
   and yards leave them alone. The plough is no part of the list: `FLAIR.painted` puts it before whatever pulls.
   A van's open door shows its goods (`CARGO.stacks`); the trains one meets keep their doors shut (the user, 2026-12-23).
   **The save code** (`js/save.js`): log, cities, train, both journeys. It comes from outside: whatever is read from it
   is checked, it is never taken from the URL, and what it replaces is kept (STORE 'before').
   **The scene is not laid anew under way** (the user, 2026-12-23: the picture jerked, the cars on the road were gone).
   `CLIME` found out only under the train that the land was laid for another pace — some minutes after the time scale
   was changed, at 20× after any slow start — and `anew()` did all of it at once. Now the land from `HIDDEN` (6 km) on is
   checked every second and laid again out of sight; `lost()` is for a train that is at once somewhere else. When the time
   scale is turned down the journey hurries (`JOURNEY.haste`, js/line.js `hurry`) to the places already laid.
9. **Landmarks ✅** (2026-12-22, built by the helper session, merged; all 280 checked in their place 2026-12-30) — see
   "A city's own landmark" in stage 4.
10. **A review of the interface** (the user, 2026-12-22: the depot panel "looks even too plain" — review it near the
    end of the plan, before the optimisations): every panel — the depot, the map, the HUD, the settings — for looks,
    for fit on small and large screens (the depot covers the train under ~900 px of height), for what a click does.
    **It begins with a plan of the interface's structure** (the user, 2026-12-23): what panels, tabs and windows there
    are, what is where and how one gets there — agreed with the user before anything is built.
    **The depot as the user sees it** (2026-12-23): the train takes 20–30 % of the screen, the panel all the rest.
    **The structure, agreed on sketches** (the user, 2026-12-23: "the sketches are simply super … you may begin"):
    - *always there*: one bar of split flaps along the top — next stop and when, the line of the route, local time,
      weather with degrees —; the mini map under it at the right with an icon to open it; two icon buttons under that:
      the depot, the log. (A browser has the settings' gear as well.) What slides in: a medal, a postcard;
    - *one large screen at a time*, shut by its cross; nothing scrolls, what is long has pages:
      - **the map**: zoom + and − and "to the train" as buttons, East / West, a card of the city asked for (country,
        people, km, borders, stops, how long, "Go there");
      - **the depot**: the live train in the upper quarter, a paper book under it with four tabs —
        **Train** (the train as a row; left page: the vehicle chosen and what may be done with it, its paint from a
        list, its cargo; right page: the catalogue by themes), **Presets** (at first "Whole trains"; a train by a click, shown as it is;
        **Locomotive change**: the country's own at the border, or always one's own; trains of one's own kept),
        **Paints** (shown as they are; for the whole train, the locomotive, the vehicle chosen; those not earned yet
        greyed, with what for), **Ornaments** (what hangs on it, the special cars);
      - **the log**: Journey, Map, Postcards, Atlas, Awards, in the same paper;
    - *small windows* with a list: a name for the plate, a flag, a paint;
    - *a phone*: the bar in two lines, four buttons along the foot (map, depot, log, settings), a book one page wide.
    By night the books are a little darker than by day, evenly (`HUD.dusk`, style.css "by night"; the torch at the mouse
    was taken out: the user, 2026-12-26).
    **The taskbar's room** (the user, 2026-12-26; as in Earth Fleet Task Force): the property `taskbar` (48 px, Wallpaper
    Engine's alone; `?tb=48` in a browser) → `setTaskbar`, js/main.js → `--tb`: whatever stands at the screen's foot adds
    it to its `bottom`; the picture, and the depot's paper, go on under it.
    The wording is to be gone over with the user later. Built in parts: (1) ✅ the bar, the buttons, the weather's degrees;
    (2) ✅ the map; (3) ✅ the depot, a paint a vehicle; (4) ✅ the journey: a new destination at once, the next one not by
    itself; (5) ✅ phones; (6) ✅ the ground's gaps, the zoom at 50 %, biomes at high speeds.
    The user's list (2026-12-22):
    - ✅ (style.css "phones"; previews "phone", then "phone sheet"; no `low` preset yet: stage 13) **fit for phones** (the user, 2026-12-22): the page in a phone's browser, upright and on its side — the HUD, the
      strip, the mini map and the panels laid out for a narrow screen, targets large enough for a finger, pan and pinch
      on the map, the frame's width (an upright screen shows little of the train), safe areas; with the `low` preset;
    - ✅ (the near segments' front edge is drawn out behind the camera: `out`, js/land.js) **the zoom at 50 %** (seen 2026-12-23 on a review sheet): the ground ends before the frame's lower edge — a band of
      sky or sea under the fields; the near band longer there, or the property's least value higher;
    - ✅ (neighbours laid at different paces stood up to 5 m apart: `mend` takes over the edge of the one that stands;
      `apron`: a segment's outermost row hangs down, where a coarse grid meets a fine one) **gaps in the ground** (the user, 2026-12-23: a field did not meet the one beside it, one saw through the map): to
      be looked for by a run over many biomes, reliefs and speeds — the edges of neighbouring segments and cards compared
      in height, and frames looked at for what is seen under the ground — and closed;
    - ✅ (`MAP.zoom`, `pan`, `look`; East / West: `chooseHemi`) the map: zoom and pan — in a browser by dragging and the wheel, in Wallpaper Engine by buttons;
    - ✅ the map's button: moved onto the mini map itself, an icon in place of the word (as in Earth Fleet Task Force);
    - ✅ **the paints** (the user, 2026-12-23) have a place of their own — a tab, or something like it — and are shown as
      they are: with their pictures (js/art.js), not as four stripes of colour;
    - ✅ (`FLAIR.coat`, an entry's `paint`; `ART.SHEETS`) **a paint for each vehicle** (the user, 2026-12-23): any locomotive, coach or wagon chosen in the depot gets its
      paint from a list — its own liveries and the awards' alike —, and one for the whole train as now;
    - ✅ **the nameplate's name and the flag on the train** (the user, 2026-12-23) are chosen from a list in a window that
      opens, not clicked through one by one; a long list paged;
    - ✅ the depot: made anew — larger, finer, more detailed, with tabs, styled as paper: a book, a paper catalogue, a
      notebook (the map may keep its present look);
    - ✅ (`JOURNEY.go` → `join`: one route by way of the city `LINE.joint` gives — beyond it nothing that can be seen is laid
      —, `st.via`, `st.at`; where a strait, a border or a station at hand forbids it, as before) **A new destination
      changes the route at once** (the user, 2026-12-23: "it seems to happen only at stations"). Now
      `JOURNEY.go` cuts the route short at the next city, stops there and only then plans the rest (`st.pendingTo`). To
      be: the whole new route is planned and shown the moment it is chosen (map, strip, ETA) — the way to the next city
      as it is, joined to the best way on from there, in one route, `st.km` kept —, and the train runs through that city
      without a stop unless it is one of the new trip's own. What is laid ahead on the screen (a branch, a station, a
      border, a ferry) must follow: only what lies beyond the next city may change.
    - ✅ ("Locomotive change", two cards) **"Follow the country"** (the depot's button, `CFG.train.auto`; the user, 2026-12-22: "not obvious what it does"):
      the choice made plain — what it means for the train one has, in words or a picture, not an on / off;
    - ✅ (`CFG.autoNext`, property `autonext`) **the next destination is not chosen by itself** unless one asks for it (the user, 2026-12-23): a setting, **off
      by default** — the train stands where it arrived until a city is picked —; on: at once, then a stop of 5 minutes
      (`PICK`, `REST`, js/journey.js; now it always does). A property in `project.json`, the settings and the HUD say so;
    - ✅ the top bar: more styled, with icons — in the manner of the departure board, split flaps (the user,
      2026-12-22, on seeing js/board.js) —, and **one strip with the line of the route** (the user, 2026-12-23): the
      trip, the clock, the weather and the metro line (js/strip.js) in one row, the line no longer as wide as the
      screen;
    - ✅ (`WEATHER.degrees`, checked against sixteen cities' Januaries and Julys) **the weather with degrees** where the train is (the user, 2026-12-23): not a real report but what is likely there
      on that day of the year and at that hour — by latitude, height, how far from the sea, the season, the weather the
      scene shows —, the same for the same place and day; °C or °F.
    After it, before stage 11: ✅ (measured: at 5×, 20×, 60× and 240× no colour, no height of the land under the train
    goes over by more than 5 % of its range in half a second) **biomes at high speeds** (the user, 2026-12-23: at 240× they change at once, most of all
    on the way to a stop). 240× went from the settings before the release; at 60×, 20× and 5× it is to be measured and
    looked at that the land goes over gradually on the screen, whatever the kilometres run (`CLIME`, js/clime.js).
11. **More content** — picked by the user from a list on 2026-12-23 (not picked: Scandinavia, Korea, Turkey and Iran as
    styles; a railcar, an Indian multiple unit, an American electric, a train of Africa's own; trams; **no mopeds**).
    Built part by part, a commit and a push after each; no real marques, operators or liveries.
    1. ✅ (js/road.js: `car-semi`, `car-police`, `car-police-us`, `car-ambulance`, `st.call`; js/city.js `behind`, `edgeWay`,
       `town-turn`; js/country.js `builtOver`, `farmsOn`, `legs`, `gateway`; js/line.js `shrink` lays a shortened town's end
       again; tests/roads.spec.js: every end of a road leads into another, or to a turning place) **Roads.** The bus's windows: a band of glass clearly darker than the body and the roof, with pillars. New
       vehicles: an articulated lorry, the tractor out on the roads of the country, an ambulance, a police car (by the
       style's own manner). **No road ends in nothing**: every road beside the line, in a town and behind it leads
       somewhere — into another, round a bend out of sight, to a yard, a turning place.
    2. ✅ (js/stock-soviet-emu.js: `sov-emu-end`, `-motor`, `-car`; the preset `local`, "Suburban train", in every theme: js/consist.js;
       met on the line and at stations, js/traffic.js) **The Soviet electric multiple unit after the ER2**: a set that drives itself (as `asia-commuter`), for the 1520
       lands' suburban lines; a row in `TRACTION.LOCO`, a preset, the commuter trains one meets.
    3. ✅ (js/stock-european-hs.js: `eur-hs-end`, `-car`, `-panto`, `-bistro`; the push-pull is the theme's `local`) **A European high-speed set**: the European theme's fast train; the push-pull stays as a train one meets.
    4. ✅ (style `tropical`: VN LA KH TH MM MY SG ID PH BN TL; `BUILD.tier`, a roof with upturned corners; `HOMES`, `GREEN.own` in
       js/city.js; the side of the road by country: `ROADS.left(style, iso)`; a water buffalo; a herd is the style's `FARM.herd`)
       **South-East Asia**: a town style of its own (Vietnam, Thailand, Indonesia, the Philippines and their
       neighbours, ~480 cities now `chinese`): tube houses, shops under awnings, pagoda roofs. With it ✅ **rice**: paddies and
       terraces, and the **karst hills** of southern China and northern Vietnam.
    5. ✅ (style `brazilian`: BR VE GY SR GF; `OWN` in js/city.js: what a style's towns have over the common recipes; kinds beyond the
       nine: `MORE` in js/town.js — `hill`, a quarter that climbs a slope, `point`, a tower of flats —; `BUILD.azulejo`, `shells`)
       **Brazil and the coast of Latin America**: white towers, quarters climbing the slopes, coloured houses. With it
       ✅ (`DRESS.plant`) **plantations**: tea, palms, sugar cane, vineyards, olives — each where it grows, all over the world.
    6. ✅ (style `british`: GB IE; `BENT` in js/city.js: which kinds a style's towns have more or less of; `car-decker`; the great train
       shed, `STATION.gabled`, `potted`, `glassCanopy`; brick in fine courses, 0.15 / 0.16: at the kit's pitch it looks like logs)
       **Britain and Ireland**: brick terraces with their chimneys. With them ✅ (`BIOME.regional`, rows `fjord`, `moor`; `steep`: walls close behind the line) **fjords and moors** (Norway, Scotland,
       Iceland).
    7. ✅ (style `turan`: KZ UZ TM KG TJ; js/build.js `TILE`, `frieze`, `horns`, `ribbed`, `portal`; `CROWN` in js/town.js; the aryk in
       `town-street`; `field:cotton`, `town-fence:clay`; a `FARM` row's `south`: its crops below 43° N) **Central Asia**: courtyards, water channels, domes among the slab blocks. With it ✅ (`redland`, `marsh`: the stretch `mere`) the **red desert** (Australia,
       the canyons of the American West) and **marshes and flood plains** (Polesia, West Siberia, the Pantanal).
    8. ✅ (`WORLD.borderKind`: `open` / `light` / `post` / `gate`; js/border.js `what(ev, route)` → kind, family, livery, turned, land,
       brook; `MANNER`: a town style's family of posts — a new style is a row there; js/place-border.js: `border-post`
       `<house|gate|halt|light>-<family>[-b][-r]`, `border-land`; `WATER.along`: a border's own river; a bone named `search…` is a searchlight,
       js/lamps.js; `CHECK` in js/journey.js: how long one stands) **Borders**: a post by its country's style (its houses, towers, canopies, colours); three degrees of strictness —
       a formality, the usual one, a shut one with a double fence and searchlights —; by the land: on a bridge over the
       river, on a pass, in the desert. Two borders in a row do not look the same.
    9. ✅ (`land-…` in js/awards.js, js/art-lands.js, js/stock-award.js; the user took all nine paints and all six cars, 2026-12-24) **Awards of a country**: stop in all the cities named and get a paint in the country's manner, for some a car
       found nowhere else. **Sketches go to the user first.** Every city is on the map but Guadalajara: the bake merged
       it into Zapopan, a suburb with more people — the merge is to keep the name of the greater city (a state's
       capital before a suburb), whatever else it has swallowed the same way.
       | Country | Cities | Paint | Car |
       |---|---|---|---|
       | Russia | Moscow, Kazan, Yekaterinburg, Novosibirsk, Vladivostok | Khokhloma | a dining car with a samovar |
       | Japan | Tokyo, Kyoto, Osaka, Hiroshima | wave and cherry blossom | a panorama car |
       | India | Delhi, Agra, Jaipur, Mumbai | palace | a maharaja's car |
       | France | Paris, Lyon, Marseille, Bordeaux | art deco | a saloon car |
       | United States | New York, Chicago, Denver, San Francisco | "Route" | a dome car |
       | Kazakhstan | Almaty, Astana, Shymkent, Karagandy | ornament | a yurt car |
       | China | Beijing, Xi'an, Shanghai, Guangzhou | porcelain | — |
       | Egypt | Cairo, Alexandria, Luxor, Aswan | pharaoh | — |
       | Mexico | Mexico City, Guadalajara, Puebla, Monterrey | Day of the Dead | — |
12. **Music & sound** (the user, 2026-12-23: a stage of its own, after the interface; what follows is agreed, nothing is
    built yet).
    **Who does it** (the user, 2026-12-24): the helper session on the PC with the RTX 5080, all of this stage, where the tracks
    lie; meanwhile this one works on stage 13's performance. The helper works on a branch `s12-sound` cut from `main`, in
    files of its own as far as it goes (the music's answer in js/audio.js, small hooks elsewhere), and says before it changes
    what draws much (the town, the land, the trees); merged into `main` when the whole suite passes.
    - **Part 1** (branch `s12-sound`, to be looked at by the user): the answer to the music — `AUDIO` (js/audio.js), sparks,
      exhaust, wind, lightning, fireworks. Whoever is moved by the music writes `AUDIO.mix(lo, hi, x)` — 1 with none —
      or waits for `AUDIO.beat` with what is due anyway; windows go on and off by `KIT.U.turn`, whatever plays (as many on as off, a step
      every few seconds by itself). Fireworks cost next to nothing (one pool, js/spark.js); while they last the camera at a
      stop looks up as for a landmark and the lens leaves the sky sharp. Kazakhstan's day is 25 October, Russia's 12 June.
      To come: the title on the departure board and the cover on a billboard; the browser's music; the train's sounds.
    - **Part 2** (same branch, to be looked at by the user): the track that plays (js/media.js) — the last row of a station's board,
      its title and its artist by turns —, and hoardings (js/advert.js; two on the line, one beside every station's board): the cover with the title, a record where there is
      no cover, posters of the route's cities where nothing plays. The cover's colour on shop signs was tried and taken out:
      by the line there are next to no shops in the frame.
    - **Part 3** (same branch, to be looked at by the user): the radio of a browser (js/music.js), 62 tracks in `music/`, in the
      repository (the user, 2026-12-27: as in the other wallpapers), exactly those js/music.js names (a test); the folder must
      not go into the Workshop's package. By night without snow a region has five tracks (20 minutes).
    - **Part 4** (same branch, to be listened to by the user): the sounds of the train in a browser (js/sound.js). The cuts in `sounds/`
      are made by `D:\projects\ace_step\sleeper\sounds_cut.py` on the PC with the RTX 5080 from whole recordings beside it. **No station
      announcements** (the user, 2026-12-27: tried with synthetic voices, given up).
    - **In Wallpaper Engine**: no sound of our own, only the answer to the user's music. The music decides when and how
      much; everything stays believable; with no music it all goes at its own pace.
      - sparks from the pantograph on a high note now and then, best seen by night and in frost;
      - ~~the town's windows going on and off to the beat~~ (taken out: the user, 2026-12-26);
      - a diesel's exhaust in puffs on the bass;
      - wind by the loudness: trees, grass, drifting snow, slanting rain;
      - lightning on a strong beat, only in a thunderstorm, at least 8 s apart;
      - fireworks over a town on holidays: New Year everywhere, else the main national day of the country the train is in
        (the user, 2026-12-24);
      - the track's title on the station's departure board, a line among the trains;
      - the album's cover on a billboard by the road (the user's favourite);
      - on trial, out again if it does not work: the cover's colour tinting the shop signs.
      Not wanted: signs "breathing" with the music, sway by the bass, rail clicks on the beat; not chosen: the northern
      lights, ripples on the water, birds, fireflies. Title and cover come from WE's media integration
      (`wallpaperRegisterMediaPropertiesListener`, `wallpaperRegisterMediaThumbnailListener`); a player may send neither,
      and without a cover the data URL is empty after its comma: board and billboard need something of their own then.
    - **In a browser**: the train's sounds and calm music, a switch each.
      Music: lo-fi with the region's instruments, by night the same, slower and nearer to ambient; about 60 tracks,
      ~140 MB of mp3 — 36 regional (9 regions × 2 day + 2 night), 12 for anywhere, 12 winter remixes for regions with
      snow; the merry New Year ones from mid-December to 10 January only. Regions: Russia and CIS, Europe,
      Mediterranean, North America, Latin America, Middle East, Africa, India and South-East Asia, East Asia (near the
      ten town styles: `styleOf` may pick). Weather is no matter of tracks: rain is heard as rain, fog muffles the music.
      The tracks are made by the helper session, the user picks; they do not go into the Workshop package.
13. **Polish** — quality presets, perf on weak GPUs, preview GIF and screenshots, README, Workshop.
    - ✅ (js/quality.js, 2026-12-24) **A `low` preset for integrated graphics** (the user, 2026-12-22: as in the other wallpapers; PitWall's
      js/core.js): no multisampling, smaller shadow maps, a lower resolution, fewer trees and cars; property `quality`
      auto / high / low, `?q=`; `auto` guesses by the card's name (`QUALITY.weak`), then measures.
    - ~~A shorter detailed town~~: measured 2026-12-24, not done — what lies far off is a fifth of the triangles and next
      to nothing of the time (it is the pixels that cost). As it was meant (the user, 2026-12-22): as the distance is out of focus, the rows of whole buildings
      could end sooner and the quarters of little detail (`CITY.far`) begin nearer.
    - **Measure it on Intel UHD 770** (the PC this session runs on): the target there is 30 fps.
    - ✅ (v=125, 2026-12-28) 240× out of the settings (a kept one runs at 60×; `?ts=240` still works), the thumbnail, the
      screenshots, README, the Workshop's text. **Left**: the frame rate inside Wallpaper Engine itself; the upload, which
      the user makes and takes `music/` out of by hand.
    - ✅ (v=128, 2026-12-30) **The texts read through** (the user): settings, panels, awards, README, the names of cities
      (js/names.js), countries and rivers (`COUNTRY_FIX`, `RIVER_FIX` in tools/build_world.py); awards with a hyphen in
      their id (`land-ru`) were lost at every start. **The lens** begins gently; rain and snow are laid over it.
    - ✅ (v=129, 2026-12-31) **A review of all of it** (the user: graphics, interface, goals, speed, faults), first the faults: the
      trip card's hours, two pages with one log, time lost by a page hidden and then shut, a lost graphics card (`LOST`,
      js/main.js), Wallpaper Engine's frame limit after a reload, a phone's map under the log, the save code's own trains and
      the way back from it, credits in the settings. **To come, agreed** (2026-12-31):
      - ✅ v=130: **the open ground** (`KIT.sward`: tufts from a texture of blades drawn long for a low camera — `turf` —, dry
        patches, ripples of sand by `U.sand`; about 1 ms of the UHD 770's on `high`, 0.6 on `low`; snow is reckoned only where
        there is some in sight, `U.white`); **what stands low before the camera** by the biome (js/biome.js `LOW`:
        tussock, sage, heather, fern, agave, flowers; a new one is a species of js/flora.js); **thin snow** with an edge of
        tufts and a dusting between the patches (`KIT.cover`); **the cars** of the country's own fleet, another now and then,
        one lorry with a trailer at a time (js/country.js `renew`); **haze** from the first metres on (`HAZE`, js/sky.js:
        whatever is no part of the scene's fog asks `SKY.air(d)`); **the locomotive by night** (`ENGINE`, js/stock.js →
        `kitA.y`): the cab it is driven from lit as a coach, the engine room dim, the other cab dark (not red: it would
        read as the tail lamps);
      - v=131: cities with a landmark marked by a crown on the map (grey till it is seen, then gold) and on their
        postcards, with the landmark's name; three offers where the train has arrived; then the release — ✅ built
        (`LANDMARKS.crown`: a city's dot whose sides go straight up into a crown of five even points, no wider than the dot, one shape, not a crown on a circle;
        whatever marks a city on the map — a stop, one asked for, the train in it — has that shape too, `sign` in js/map.js —
        the user; a stop counts as seeing the landmark, in a gap made up as well,
        pale like the other cities till it is seen; `LANDMARKS.title` / `seen`; js/offers.js on the full map, the `#hint` in
        the scene leads there); the pictures of `docs/` and `preview.gif` filmed again;
      - ✅ v=132 (the user, 2026-12-31: "all of it before the release, but the queue"): **a city found by name** (js/find.js; not in Wallpaper Engine),
        **undo in the depot** (`steps`), **Esc** in a browser (`HUD.back`), **the interface hidden** till a click (`HUD.bare`)
        **or larger** (`UI`), **miles** (`units`), **a postcard saved** as a picture (js/book.js `picture`; not in Wallpaper Engine).
        Faster: bones sent only when moved (`KIT.thrift`; some 230 writes of 1 KB a frame less in a great city), the places of
        standing lamps kept (`placed`, js/lamps.js; a third off `LAMPS.update`), no scene drawn under the full map, the depot's
        pictures fetched when it is opened. Paris by night, 1080p, UHD 770: 43 ms of the card's on `high`, 24 on `low`.
      - ✅ v=133 (the user, 2027-01-01: sparks all the time look odd and distract): **a pantograph's arcs are rare** — one a
        minute for a whole train in frost, one in three minutes else; music has them about twice as often
        and picks the high note, never one a note (`RIME`, `THAW`, js/spark.js).
      - ✅ v=135 (the user, 2027-01-01: "a hole in the blurred part that is not blurred"): one pixel of the scene that is not
        a number was spread by the lens over a whole disc, and the guard behind it painted that the sky's colour. Such a pixel is
        left out before anything is spread (`LENS.bad`), its own place filled from round it. Where it comes from is not known: not one in
        some 7000 frames of a real card (an Intel UHD 770) on that very line, nor in the tests' software one.
      - ✅ v=137, v=138: **a review of all the code** (the user, 2027-01-01) and its faults mended, each with a test that fails
        without the mending (tests/jump.spec.js above all); the world baked anew. What is kept or comes in a save code is
        checked before it is used (`CONSIST.kept`, `custom`; no prototype in `STOCK.DEFS`, `THEMES`, `PAINTS`). A browser's
        sound begins by `onGesture` (js/core.js), never by `pointerdown`: a finger's is no gesture. A uniform of a `U` goes
        into `renderGroup`: left in its object's own group it is sent to the card once for every object drawn.
        **The postcards' towns were baked before the haze of v=130**: baked now they are paler — all of them at once, or none.
        The user, 2027-01-02: **no left-hand running** (it would spoil the frame: our train keeps the camera's side); a fallback
        when a card draws black frames without being lost only if there are complaints after the release.
      - ✅ v=139 **the harbour's things in one draw a kind** (the user: if the picture stays as it is): `row` in js/strait.js, by
        `CITY.bunch` — what stands still, by kind and by the way it is turned (the mesh is turned, its instances only moved: the
        ribs' shade knows no instance's turn); what moves, floats or is there once is a mesh of its own. 210 draws → 165 coming
        into a harbour; `STRAIT.bunch.on = false` lays it thing by thing, and a test holds the two pictures together.
      - **Passenger diesels** (the user, 2027-01-01: "hardly anyone has one"; all three before the release). Without wires a
        passenger train had its theme's freight diesel, a suburban electric was towed by it.
        1. ✅ the Soviet `sov-diesel`; `THEMES.*.diesel` (js/consist.js) is by the kind of train now.
        2. ✅ v=135 suburban diesel sets: `sov-dmu-end`, `eur-dmu-end`, `asia-dmu`; the preset `railcar`, met where there
           are no wires. Where the wires end **only the car at the head of a suburban electric is changed** (`CONSIST.TWIN`;
           the user: the cars fit), its tail and its motor cars stay, one's own set made in the depot too — unless a locomotive is chosen
           for it. Nothing in the depot is limited in length (the user). `v.electric` (js/stock.js) is a car with a pantograph as
           well: those of the sets had been down under the wires.
        3. ✅ v=136 the European `eur-pass-diesel` (`THEMES.european.diesel.pass`).
      - after the release: a queue of destinations.
      - *An idea, not now* (the user): **great journeys** — named trips of several cities (the Trans-Siberian, Cairo – Cape
        Town, Istanbul – Xi'an) started by one click, their progress in the log, an award at the end; it needs the queue.
      - Not wanted: a card "while you were away", the moon's phases and eclipses, a script that packs the upload; the camera
        under way stays as it is (a click on a wagon follows it).
    - ✅ (v=124, 2026-12-27) **An app one can install** (the user, 2026-12-25): the public page as a PWA — js/app.js, sw.js,
      `manifest.webmanifest`, `icons/` (all drawn from `icons/icon.svg`: `tools/test.ps1 -c tools/icons.config.js`).
      - *Where*: on the web only (`APP.web`); not in Wallpaper Engine, not from the disk (a page there may ask for no
        file), nor on localhost or in a test unless `?app`; `?app=0` never.
      - *A version is kept whole or not at all*: `V` in sw.js is the cache-buster; a new worker reads the files out of the
        page and fetches them, the sounds and the icons into a store of its own (`sleeper-vN`), then takes over; the
        store before stays, for a page still open. The page itself comes from the network (so a start with one is always
        the newest), from the store with none, or none in 4 s. **A new sound goes into `PLAIN` in sw.js** (tested).
      - A page open for weeks looks once an hour; the word of a new version (`#fresh`, then a row in the settings) waits
        for a click.
      - The radio's tracks are kept only in the installed app, 20 s after they begin, the last 24 (`APP.track`); with no
        network the radio draws from them alone (`APP.only`).
      - The screen is held (Wake Lock) while the app is in sight: the row "Keep the screen on", there only when installed. A
        browser's full screen (F11) counts as installed: the two cannot be told apart.
      - The other wallpapers' pages share the site's origin, so its stores too: only `sleeper-…` is ever deleted.
