# Sleeper

A Wallpaper Engine web wallpaper: a train crosses the real world, city to city, while you work.

Pick any point on your hemisphere and the train finds its way to the nearest city over a network of the world's
cities of 100,000 people and more — stopping on the way now and then, crossing borders, and crossing the seas by
train ferry. By default it travels in real time (Moscow to Vladivostok takes about six days); it can go faster.

**Status: stage 0** — the world data, the rail network and the hemisphere map. The train itself and its scenery come
in the next stages (see `CLAUDE.md`, "Plan").

## Properties

| Property | What it does |
|---|---|
| Hemisphere | East (Eurasia, Africa, Oceania) or West (the Americas); each keeps its own journey |
| Journey speed | Real time, or 5× / 20× / 60× / 240× faster |
| Runs while closed, up to | The train keeps going while the wallpaper is closed or hidden; this caps how much of that time it makes up |

In a browser: `?hemi=W`, `?ts=60` (time scale), `?seed=N`.

## Running it

- Wallpaper Engine: "Open from File" → `project.json`.
- Browser: `python tools/serve.py 8779`, then `http://localhost:8779/`.

## Building the world data

`powershell -ExecutionPolicy Bypass -File tools/build_world.ps1` (Docker) downloads the sources into `data_src/` and
writes `js/data/*.js`.

## Tests

`powershell -ExecutionPolicy Bypass -File tools/test.ps1` (Docker, Playwright).

## Credits

- City data: [GeoNames](https://www.geonames.org/), licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (filtered, merged and re-encoded).
- Countries, lakes, rivers: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data (SRTM, ETOPO1, GMTED and
  other sources; see the dataset's attribution).

## License

PolyForm Noncommercial 1.0.0 — see `LICENSE.md`.
