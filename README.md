# Sleeper

A Wallpaper Engine web wallpaper: a train crosses the real world, city to city, while you work.

Pick any point on your hemisphere and the train finds its way to the nearest city over a network of the world's
cities of 100,000 people and more — stopping on the way now and then, crossing borders, and crossing the seas by
train ferry. By default it travels in real time (Moscow to Vladivostok takes about six days); it can go faster.

At a border the train stops before the barrier, under the two countries' flags, and guards walk along it, with a fence running off
to the horizon on both sides; free
borders, as within the Schengen area, are only a sign it runs past.

The main lines of the world are under wires about as they really are. Where the wires end, or another country's railways
begin, the locomotive is changed while the coaches wait.

**Status: nearly done, before the release** — trains of five themes, cities with their stations and landmarks, the land,
its rivers and its weather are there, at a break of gauge the cars get other bogies, and the train crosses the sea by a long bridge or aboard a ferry (with passport control on both quays when the other shore is another country);
marshalling yards are at work, other lines branch off and join; lamps, traffic, animals and aircraft are in. The scene answers to your music, and fireworks go up on New Year and on national days.

## Properties

| Property | What it does |
|---|---|
| Hemisphere | East (Eurasia, Africa, Oceania) or West (the Americas); each keeps its own journey |
| Journey speed | Real time, or 5× / 20× / 60× / 240× faster |
| Time of day | *Where the train is*: the sky and the clock as they really are there now (riding east brings the night sooner); *My PC's clock*: your own hour, wherever the train is |
| Weather | *By the climate*: it rains, snows, thunders or stays dry as often as it does there at that time of the year; or always one kind |
| Temperature in | °C or °F, for the bar along the top: no report, but what is likely there on that day and at that hour |
| Choose the next city by itself | Off: the train stands where it has arrived until you pick a city on the map. On: it goes on by itself a minute after arriving |
| Picture quality | *Automatic*, by the graphics card: low on graphics built into the processor, high on all others (a card too slow for it gets low from the next start on); or always one of them. Low: no smoothing of edges, plainer light and shadows, 30 frames a second, fewer pixels where that is still too much |
| The scene answers to your music | Sparks from the wires, exhaust, wind and lightning go with what plays; it is believable with no music as well |
| Show the track on boards and hoardings | The track's title on a station's departure board, its cover on the hoardings beside the line; with nothing playing, posters of the cities on the way |
| Taskbar space | Wallpaper Engine only: how much room, in pixels, is left at the foot for Windows' taskbar |
| Zoom | The camera's distance |
| Mini map | Shown in a corner (a click opens the full map to choose where to go) or hidden |
| Postcard on arrival | A card of the city slides in when the train stops there for the first time, or at a trip's end |
| Load a save code | The code copied from the log on another computer: it replaces the log, the train and the journeys here |
| Runs while closed, up to | The train keeps going while the wallpaper is closed or hidden; this caps how much of that time it makes up |

**The line strip.** The bar along the top shows the cities ahead: a ring is a stop. Click a city and the train will stop there; click a ring and it will run through.

**Your train.** The train's button (under the mini map) opens the depot: your train above, a book under it. **Train**: the row of vehicles; choose one (there, or in the picture) to move it, turn it round, replace it, take it out, paint it — each vehicle can have a paint of its own —, load it; on the right page a catalogue of locomotives, coaches and wagons in five themes (Soviet, European, North American, East Asian, Indian). **Presets**: a whole train by a click (express, night train, fast train, mixed freight, coal and ore, tank train, containers), your own trains kept, and what pulls it abroad — the country's own locomotive, changed at the border, or always yours (then another stands in only where yours cannot run, an electric without wires: *Without wires* opens a list of the diesels to choose from). **Paints** and **Ornaments**: what the awards gave. The train changes at once, under way too. The trains you meet are those of the country you are in.

**The log.** The book's button opens it: the numbers of the journey, a map of every line the train has run on, a postcard of each city it has stopped in, an atlas of countries and cities (a click on a city sends the train there), and the awards. **Copy save code** puts all of it on the clipboard as one line of text.

**Awards** come by themselves, for kilometres, cities, countries, borders, mountains, landmarks… and four secret things. Each opens a paint for the whole train (some with pictures on the sides: palms, waves, the Earth over the Moon's horizon), an ornament or a special car — a rotary snow plough, a sightseeing car, a workshop car (the depot's *Paints* and *Ornaments*). Stop in all the great cities of Russia, Japan, India, France, the United States, Kazakhstan, China, Egypt or Mexico that its award names, and the train may wear a paint in that country's manner; six of these open a car as well: a dining car with a samovar, a panorama car, a maharaja's state car, an Art Deco saloon, a dome car, a yurt on wheels. Kilometres are counted as the train really runs on the screen, so a faster journey speed earns no more of them.

In a browser — a phone's too, upright or on its side —: the settings' button at the lower left, or `?hemi=W`, `?ts=60` (time scale), `?hour=14`, `?cam=high`, `?weather=rain`, `?q=low`, `?seed=N`.

In a browser there is also a radio (62 quiet tracks, chosen by where the train is, the sun and the season) and the sounds of the train and of the land. Both begin with your first click and have switches in the settings. In Wallpaper Engine there are none: your own music plays there.

## As an app

[The page](https://wladbelsky.github.io/Sleeper/) can be installed, on a computer as on a phone:

- Chrome, Edge: the settings' **Install**, or the browser's own button in the address bar or menu.
- iPhone, iPad: *Share* → *Add to Home Screen*. The app begins a log of its own there: copy the save code from the log in Safari and paste it into the app's settings.

It starts without a network; of the radio, the last 24 tracks you heard in the app are there then. The screen stays on while the app is in sight (a switch in the settings). A new version is fetched in the background and says so; it is loaded when you click, or at the next start.

## Running it

- Wallpaper Engine: "Open from File" → `project.json`.
- Browser: `python tools/serve.py 8779`, then `http://localhost:8779/`.
- The models on their own (rolling stock, loads, liveries, day and night): `http://localhost:8779/models.html` —
  drag to turn, wheel to zoom, buttons for the hour, doors, pantograph, load.

## Building the world data

`powershell -ExecutionPolicy Bypass -File tools/build_world.ps1` (Docker) downloads the sources into `data_src/` and
writes `js/data/*.js`.

## Tests

`powershell -ExecutionPolicy Bypass -File tools/test.ps1` (Docker, Playwright).

## Credits

- City data: [GeoNames](https://www.geonames.org/), licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (filtered, merged and re-encoded).
- Countries, coasts, lakes, rivers and where the lines cross them: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data (SRTM, ETOPO1, GMTED and
  other sources; see the dataset's attribution).
- Climate: Köppen-Geiger map 1991–2020 by Beck, H. E., McVicar, T. R., Vergopolan, N. et al., *High-resolution (1 km)
  Köppen-Geiger maps for 1901–2099 based on constrained CMIP6 projections*, Scientific Data 10, 724 (2023),
  [gloh2o.org/koppen](https://www.gloh2o.org/koppen/), Creative Commons Attribution (sampled along the lines and
  re-encoded).

## License

PolyForm Noncommercial 1.0.0 — see `LICENSE.md`.
