# Sleeper — design concept

Status: stage 0 built (world data, graph, map, routing); see CLAUDE.md for the plan and what is true now. Written 2026-12-21 from the lessons of CarrierWallpaper, Forward Air Base, Code 3,
Danger Close, Wireframe Skies, Pit Wall, Motherbase, Earth Fleet Task Force and Fishy (its CLAUDE.md above all).

## 0. Decisions (user, 2026-12-21)

- Name: **Sleeper**. Fifth theme: **Indian**.
- The train **always runs**, also while the wallpaper is closed, capped by a "max time away" property.
- **Train ferries** for long sea gaps (bridges / tunnels for short ones); **no Bering link**.
- **Country flags** at border posts.
- Station signs in the **local script with Latin beside it**.
- **Full rolling-stock editor**: passenger and freight cars mixed freely; the stations the train calls at follow the
  consist (passenger station, freight terminal by cargo, or both).
- Later, to be estimated: **landmarks** for cities of 1M+.

## 1. Pitch

A train crosses the real planet, left to right, forever. You pick a city anywhere on your hemisphere; the train
works out a route over a graph of the world's cities (≥ 100k people), sometimes stops on the way, crosses borders,
changes gauge and locomotives, and arrives — in real time by default, days for a long trip. The scenery is made up
on the fly but always *belongs* where the train is: steppe in Kazakhstan, the mountains behind Almaty, beech woods
and villages in Germany, rice terraces in southern China, the taiga in December under snow because it is December.

Rules carried over from the earlier wallpapers:
- **Not a visualiser** (Fishy `MOOD`): music changes how the world moves, never what the world is; a beat only picks
  the moment for something that was coming anyway.
- **Clicks only, the cursor steers nothing**; no wheel, no keys (Wallpaper Engine passes neither).
- **No director by default**: the camera is fixed on the train and moves only for a reason the viewer can see.
- **Original designs**: rolling stock "after" real families, no real marques, logos or operators. Real geography
  (city and country names) is fact, not brand.
- **Like Fishy, no money and no management**: a log, an atlas of cities, awards that unlock liveries.

## 2. The real world (data baked offline, shipped as `.js`)

Data ships as classic scripts (`js/data/*.js`): a plain browser opening the page from disk refuses `fetch` and
images. Fishy measured on 2026-12-21 that WE itself does let a wallpaper `fetch` files in its own folder, so binary
grids may later move to files read in WE, keeping the `.js` copy as the disk fallback.
`tools/build_world.py` turns open data into `js/data/*.js`:

| Data | Source | Use |
|---|---|---|
| Cities ≥ 100k: name, ascii name, country, lat/lon, population | GeoNames `cities15000` (CC BY 4.0, credit in README) | graph nodes, stations, skyline size |
| Land, coast, lakes, rivers, countries | Natural Earth 1:50m / 1:10m (public domain) | map panel, river bridges, lakes / sea in the far band, border posts |
| Elevation | ETOPO 2022 (public domain), 0.25° | grade profile, tunnels, viaducts, far ridges |
| Climate | Köppen–Geiger 1 km (Beck et al., CC BY 4.0), resampled to 0.25° | biome lookup |
| Region table (hand-written) | — | country → rail theme, gauge, electrification share, architecture style, border kind |

**Graph.** Nodes = cities. Candidate edges from a relative-neighbourhood graph (Gabriel as fallback), kept only
when they run over land; each kept edge is routed on a coarse grid with A* (cost: slope, altitude, lakes, sea) and
simplified to a polyline at ~2–5 km. Edge attributes: length, elevation profile, river crossings, border crossings,
electrified (seeded by the countries' shares), max speed class.

**Assumed links.** Water gaps are closed only by a hand list of "assumed" bridges/tunnels — Japan, Britain (real
tunnel), Sri Lanka, Gibraltar, Bab-el-Mandeb, the Indonesian chain to Australia, Taiwan, the Philippines, Iceland,
New Zealand, Caribbean, optionally Bering. They render as long sea viaducts (an assumption on purpose; the
compressed stretch keeps them short on screen).

**Hemispheres** (setting): **East** = Eurasia, Africa, Oceania; **West** = the Americas. The train lives in one; a
switch starts a new journey from the largest city near the last one (or from a chosen start).

Budget: cities ≈ 150 KB, edges as int16 delta polylines ≈ 0.6–1 MB, climate + elevation grids ≈ 1–2 MB base64.
Loaded once, before the splash ends; pure (`world` file rule: no THREE / DOM / Date / Math.random).

## 3. Journey: route, stops, two clocks

- **Destination.** The map panel shows the current hemisphere; a click anywhere → the nearest city in that
  hemisphere → Dijkstra over the graph (weight = time, not km: speed class, grades, border delays). The route is
  drawn on the map and in the line strip; a confirm card (EFTF `#ask`) prevents stray clicks.
- **Stops.** The destination is a stop. Cities on the route are either *passed* (the train runs through the
  station, skyline in the far band) or *stopped at* — chosen at random when the route is made, weighted by
  population and distance since the last stop (a 5M city ~70 %, a 150k town ~10 %, never two within ~150 km).
  Border posts and gauge breaks are always stops. Dwell by station size: 2 min (halt) … 20 min (hub).
- **On arrival** a postcard comes up; after a pause the autopilot picks the next destination (favours unvisited
  cities, keeps to the hemisphere), unless the viewer clicks one first. Property: autopilot on / off.
- **Two clocks.**
  - *Geographic progress*: km along the route at the theme's average speed (Soviet 65 km/h, European 95, North
    American freight 50 / passenger 80, East Asian 160–260, South 45) × the **time scale** (Realistic 1× / 5× / 20×
    / 60× / 240×). Moscow → Vladivostok at 1× ≈ 6 days, at 60× ≈ 2.5 h.
  - *The visible train* always runs at a believable 40–160 km/h (300 for high-speed). The ratio between the two is
    the **compression** `k` = geographic km per visible km. At 1× `k ≈ 1` (honest distances); at 60× the stretch
    between two stations is shortened, and what is shown is a representative sample of the land under the current
    lat/lon. Every city on the route is still met; every river and border crossed is still crossed (events are
    placed by geographic position and mapped into the visible stretch).
  - Dwell, border and gauge stops run in visible time (watchable), not scaled.
- **Time away.** Fishy's `AWAY`: hidden / paused time is worked off, capped (default 30 min); the wallpaper closed
  or the machine asleep counts nothing. Option *"keep going by the real clock"* (the trip advances by wall time,
  e.g. arriving overnight, with a "while you were away" card listing the cities passed).

## 4. The line on screen

**Corridor.** The world is a 1D corridor along +X: the track, a verge, a near band, a mid band, a far band and the
sky. It is built in seeded **segments** (~250 m visible) ahead of the train and dropped behind it — Fishy cells:
each from its own seed (route id + segment index), memoised, never builds its neighbours; built by generator jobs
inside a few-ms budget (Fishy `jobs`), shown when complete; dropped past the left edge with geometry disposed and
`forget()` (three keeps a render object per mesh drawn until its material is disposed — Fishy's 5 MB/h leak).
Floating origin with `rebase(dx)` on every system that stores positions.

**Real context, sampled under the train.**
- **Biome** from Köppen + elevation (Pit Wall `BIOMES`: one parameter row each): tundra, taiga, mixed / broadleaf
  forest, farmland & plains, steppe, semi-desert, desert, mediterranean, savanna, tropical forest, monsoon / rice
  terraces, alpine, coast. Blended over a few km; within a biome, seeded variation (fields vs. woods, villages).
- **Region dressing** from the theme: house shapes and roofs, fences, level crossings, catenary masts, signals,
  station buildings, road vehicles (fictional), signage style.
- **Relief** from the elevation profile: embankments, cuttings, viaducts over valleys, tunnels through ridges.
  **Far ridges are real**: the far band samples elevation 20–60 km off the line on the camera's side, so the Alps,
  the Tian Shan behind Almaty or the Rockies stand where they are.
- **Water**: real river crossings → bridges (Volga, Yenisei, Rhine, Mississippi…), lakes and sea coasts in the far
  band (Baikal, the Black Sea coast, the Pacific in California).
- **Sky**: the sun from real UTC at the train's actual lat/lon — riding east brings the night earlier; the
  camera-relative sun follows the route heading (going north the noon sun is behind the camera). **Seasons** by
  latitude and hemisphere (snow in Siberia in December, summer in Australia), weather drawn from the climate
  (Fishy's single wandering weather number, biased by Köppen: dry steppe rarely rains, monsoon in season). Aurora
  at high latitudes.

**Track & infrastructure.** Ballast + sleeper decal ribbon and rail meshes (Danger Close `planRail` /
`sleeperTex`), gauge-correct; catenary on electrified edges; parallel tracks near cities; sidings; signals that
change aspect as the train passes; level crossings with barriers and waiting cars; mileposts.
- **Stations by population**: < 300k *town station* (2–3 tracks, side platforms); 300k–1M *city station* (4–6 tracks,
  island platforms, footbridge); 1–5M *big station* (canopy / train shed, many tracks); > 5M *hub* (terminal-sized
  hall, skyline of towers). Architecture by **region style** — ten of them, apart from the five themes of trains
  (`MODELS.md` §5: Russian, northern European, Mediterranean, North American, Latin American, Chinese, Japanese,
  Indian, Arabian, African) — and the town round the station by the same style and by its size (`MODELS.md` §6).
  Departure board with split-flap animation; passengers boarding; mail / parcels.
- **Marshalling yards** before big cities: a fan of 10–30 tracks, a hump, cars rolling down; a yard stop can
  re-shuffle a freight consist (cars dropped, cars picked up — the consist really changes).
- **Border posts**: stop, inspection walk along the train, signal, (optionally) loco change; Schengen-like open
  borders are only a sign.
- **Gauge breaks** (1520 ↔ 1435, 1668 Iberia, 1676 India, 1067 Japan / southern Africa, 1000 SE Asia / East Africa):
  a bogie-exchange shed — the cars are lifted on jacks, bogies rolled out and in; a variable-gauge passenger set
  runs through a gauge changer slowly instead.
- **Depots & servicing**: fuel racks for diesel (no steam: decided 2026-12-22); electric → diesel loco change
  where the catenary ends.
- **Junctions**: where the route leaves the line it came on, the switch fan is shown and the train diverges.

## 5. Camera

Perspective, long lens (~18–24° FOV — parallax for free, near band rushes, far ridges crawl), never an
`OrthographicCamera` in the scene pass (Fishy / EFTF: it rebuilt every shader on the first view change).

- **Cruise**: three-quarter side view from low (10–16° down), locomotive ~⅓ from the left, horizon ~30 % from the
  top, the train moving left → right, the world sliding the other way. Gentle lag on curves and grades.
- **Rise at stations, junctions, yards and borders** (user's idea): ~800 m before the home signal the camera eases
  up to 40–50° and back, so the tracks **in front of the train** (between it and the viewer: parallel tracks,
  platforms, the switch fan) become readable while the train stays in frame; it comes back down past the last
  switch. Critically damped spring, never a cut.
- **Long consists**: in motion the locomotive leads; stopped, the camera pulls back to take the whole train (or as
  much as fits). A click on a car centres the camera on it until the next stop.
- **Tunnels**: the hill in front is cut away along a soft clipping band (the train stays visible, lit windows at
  night), or a simple portal fade — to try both.
- Optional rare *trackside* shot (the train passes a fixed camera) — off by default.
- Zoom property; taskbar-px property to keep the train above the taskbar.

## 6. Rolling stock — five themes

All fictional, built from one kit (Fishy `kit`: parts, two-sided material, decals as short triangles), shown first in
`models.html`. Each theme: 2–3 locomotives and a car set; liveries per theme, more unlocked by awards.

| Theme | Feel | Locomotives | Cars |
|---|---|---|---|
| **Soviet / 1520** | broad gauge, long, heavy, green-and-red | twin-section electric, six-axle diesel | coaches with roof vents, sleeper, diner, tank, hopper, box, log flat |
| **European** | short, clean, catenary everywhere | Bo-Bo electric, cab-control push-pull, diesel shunter | double-deck coaches, couchettes, car-carrier, sliding-wall vans |
| **North American** | very long freight, horns at crossings | six-axle road diesel ×2–3 (lashup), cab unit for passenger | double-stack containers, coal hoppers, autoracks, tanks, caboose, bilevel coaches |
| **East Asian** | precise, fast, quiet | high-speed EMU (long nose), commuter EMU, freight electric | EMU sets (no separate cars), container flats |
| **Indian** | broad gauge, colourful, crowded, long | rugged six-axle diesel, WAP-like electric | packed coaches with people at the doors, sleeper and AC coaches, goods vans, container flats |

- Settings: theme `auto` (follows the region: locomotive changes at borders; consist changes at gauge breaks) or a
  fixed theme; livery.
- **Consist editor (depot panel)**: locomotive(s) (single, double-headed, banker), then any cars from the theme's
  catalogue, passenger and freight mixed freely — add, remove, reorder, presets (passenger express, night sleeper,
  intermodal, unit coal, mixed freight, mixed train) as starting points, a length cap.
- **Stations follow the consist**: passenger cars → passenger stations; freight cars → freight terminals chosen by
  cargo and the city (containers → container terminal / port, hoppers → mine, grain elevator, coal tipple, tanks →
  oil depot, logs → sawmill, autoracks → car plant / port); a mixed train calls at the station and its goods yard.
- **Loads are visible**: hoppers heaped or empty, containers on or off, logs, cars on the autorack; loading at
  freight stations (container crane, grain silo chute, coal tipple, oil rack, sawmill) and unloading at the next.
- **Motion**: train position `s` along the sampled track (Pit Wall `RACE` / `TRACK_DS`), each bogie placed on the
  rails, cars hung between bogies; coupler slack running through the train on start and braking; speed profile
  with limits, grades and braking curves (Code 3 `Way`); sway; exhaust.

## 7. Life on the line

Opposing trains on the parallel track (a whoosh of colour), overtaking a slow freight, freight trains waiting in
loops, level crossings with fictional cars and trucks, animals by biome (cows, horses, camels, deer, reindeer,
kangaroos — always more visible than in reality, Fishy), farmers, a river boat, wind farms, aircraft on approach
near big cities. Rare wonders: aurora, a rocket launch on the horizon near a cosmodrome region, a meteor, a ghost
train at night. Lit windows at night: houses, the train's own carriages (passengers silhouetted in the diner).

## 8. Music & sound

(Settled 2026-12-23, and where they differ the list in CLAUDE.md, stage 11, holds.)

- **Wallpaper Engine audio** (Fishy `MOOD`: every parameter `floor + (1 − floor) · music`, fast attack 0.1, slow
  release 0.55, soft knee): bass → carriage sway and rumble, mid → exhaust plume, highs → pantograph
  sparks, brake sparks, glints; loudness → wind, grass, smoke drift. Tempo: rail-joint clicks lock
  to the beat when within ~10 % of a multiple (never change the train's speed for it). A strong beat may pick the
  moment for the horn at a crossing or the lightning in a storm (≥ 5 s apart, never a strobe).
- **Browser-only own sound** (Fishy `.mp3.js` packing, limiter, nothing until the first click): wheels and joints,
  horn / whistle per theme, station chimes, rain, bridges booming, tunnel pressure; every sound with a cause on
  screen.

## 9. Log, atlas, awards (Fishy-like)

- **Log**: km, days on the rails, cities visited (atlas by country and continent, a map of lines travelled), borders
  crossed, gauge changes, tonnes carried, passengers carried.
- **Postcard** on arrival: city name, country, population, local time and weather, km and days since the start.
- **Awards** (ids never reused, log changes additive): crossing the equator, the Arctic circle, coast to coast,
  10 / 50 borders, every gauge, a night through the taiga, the highest pass, the longest assumed bridge, 100 cities…
  They unlock liveries and ornaments (holiday garlands on calendar dates, like Fishy).
- **Save code** (`XX1-…`, deflate + base64url), import via WE `textinput` property once.

## 10. Interface

Paged panels, 44 px targets, hidden by default except a slim strip:
- **Line strip** (top): the route as a metro-style line — passed / next / stop / border dots, ETA, local time,
  current country and biome.
- **Map** (2D canvas, EFTF `CHART`): hemisphere, cities as dots by size, the route, lines travelled; click to choose.
- **Depot**: theme, locomotive, consist, car count, livery.
- **Log / Atlas / Awards**.
- **Dispatcher radio** subtitles (house `radioLine` pools, tiered by situation: departure, signal, border, weather),
  short and rare; property off / on.
- Split-flap board at stations (in the scene, not the HUD).

## 11. Tech base (what the earlier wallpapers already solved)

- three.js **r187** vendored, `WebGPURenderer` + TSL node materials, WebGL 2 fallback (`?gl=webgl2`); built by
  `tools/build_three.sh`.
- Plain `'use strict'` classic scripts in global scope, load order line checked by a test; cache-buster `?v=N`;
  `project.json` → `tools/gen_properties.py` → `js/properties.js`; `WECACHE` (WE sends properties once);
  localStorage keys prefixed; dropdown labels ≤ 18 characters.
- Pure files (`world`, `route`, `log`, `awards`) — no THREE / DOM / Date / Math.random, `mulberry32` streams, one per
  thing drawn (a new feature never shifts existing ones).
- Shader warm-up + 4 settle frames under the splash; every later-appearing thing exists hidden at warm-up; ≤ 8
  vertex buffers per pipeline; no `DynamicDrawUsage`; lamps are not lights (3 fixed lights + emissive / sprites /
  baked lamp maps); NaN guard before bloom; `WATCH` fallback chain (black frames → no bloom → WebGL 2).
- Instanced vegetation per segment, merged static meshes per material kind, pools for spawned things, time
  accumulators; `forget()` on drop; geometries must plateau over a soak run.
- Quality presets (`weakGPU`, `AUTOQ`, `RES`, `VSYNC`); `perfReport(60)` through the WE devtools port.
- Tests: Playwright in Docker (`tools/test.ps1`), deterministic harness (`__t.sim`), invariants every step, soak,
  `repo.spec.js`, review sheets — **read the pictures**; `tools/serve.py` (no caching) for the preview.

## 12. Stages (stop for review after each, screenshots)

0. Data bake (`build_world.py`), graph, map panel with routing — testable without 3D.
1. Corridor + track + one biome + camera (cruise and rise) + sky from lat/lon.
2. One theme's locomotive and 3 car types; motion, couplers, `models.html`.
3. Stations by population, stops, dwell, line strip; two clocks and the time scale.
4. All biomes, region dressing, real relief / far ridges, rivers and coasts, seasons, weather.
5. Five themes, borders, gauge breaks, loco changes, yards, loads.
6. Life on the line, music mood, browser sound.
7. Log, postcards, atlas, awards, liveries, save code.
8. Polish, quality presets, preview GIF / screenshots, Workshop.

## 13. Names

House style: one or two words, the trade's own jargon (Code 3, Danger Close, Pit Wall).

| Name | Why |
|---|---|
| **Highball** | railroad slang for "clear to go at full speed" (from the ball signal); short, odd, memorable |
| **Meridian** | a train crossing the globe; works in Russian (Меридиан) too |
| **Overland** | the long overland route; also the name of classic transcontinental trains in spirit |
| **Green Board** | "all signals green" in railway talk |
| **Sleeper** | the sleeper car, the sleepers under the rails, and the wallpaper that runs while you sleep |
| Milepost | the marker passed every kilometre; a quiet name for a log-driven wallpaper |
| Through Train | runs through without changing — fits the endless journey |
| Departures | the split-flap board; a little generic |
| Iron Meridian | more epic, less house-style |
| Peregon | Russian «перегон» — the stretch between two stations; a nod to the 1520 theme |

Chosen: **Sleeper**.

## 14. Open questions

Answered on 2026-12-21 (see section 0). New ones go here.
