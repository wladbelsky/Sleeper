// Review sheets of the stage (review/*.png): the scene at several hours, the camera's two poses, the mini and the full
// map. powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/preview.config.js [-g name]
const fs = require('fs'),
  path = require('path');
const { test } = require('../tests/support/harness');
const OUT = path.resolve(__dirname, '..', 'review');
fs.mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { name: 'cruise-noon', query: 'hour=12&ts=60', to: ['Saint Petersburg', 'RU'], run: 40 },
  { name: 'cruise-evening', query: 'hour=16.3&ts=60', to: ['Saint Petersburg', 'RU'], run: 40 },
  { name: 'cruise-night', query: 'hour=23&ts=60', to: ['Saint Petersburg', 'RU'], run: 40 },
  { name: 'train-american-box', query: 'hour=14&ts=60&train=american:box:14', to: ['Saint Petersburg', 'RU'], run: 40 },
  { name: 'train-asian-fast', query: 'hour=14&ts=60&train=asian:fast:8', to: ['Saint Petersburg', 'RU'], run: 40 },
  {
    name: 'train-european-fast',
    query: 'hour=14&ts=60&train=european:fast:6',
    to: ['Saint Petersburg', 'RU'],
    run: 40,
  },
  { name: 'train-indian-night', query: 'hour=14&ts=60&train=indian:night:10', to: ['Saint Petersburg', 'RU'], run: 40 },
  { name: 'train-soviet-mixed', query: 'hour=14&ts=60&train=soviet:mixed:16', to: ['Saint Petersburg', 'RU'], run: 40 },
  {
    name: 'train-american-express',
    query: 'hour=14&ts=60&train=american:express:9',
    to: ['Saint Petersburg', 'RU'],
    run: 40,
  },
  {
    name: 'depot-panel',
    query: 'hour=14&ts=60&train=soviet:mixed:12',
    to: ['Saint Petersburg', 'RU'],
    run: 40,
    depot: 3,
  },
  {
    name: 'depot-panel-west',
    query: 'hemi=W&hour=10&ts=60&train=american:express:9',
    to: ['Los Angeles', 'US'],
    run: 60,
    depot: 0,
  },
  { name: 'high-standing', query: 'hour=12', run: 3 },
  { name: 'line-start', query: 'hour=15', run: 4 },
  // the cities' own landmarks: from the platform, and under way as the train leaves
  { name: 'mark-paris', query: 'hour=13&from=Paris,FR', run: 3 },
  { name: 'mark-paris-cruise', query: 'hour=13&from=Paris,FR&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-london', query: 'hour=11&from=London,GB', run: 3 },
  { name: 'mark-london-cruise', query: 'hour=11&from=London,GB&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-moscow', query: 'hour=15&from=Moscow,RU', run: 3 },
  { name: 'mark-moscow-cruise', query: 'hour=15&from=Moscow,RU&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-sf', query: 'hour=15&from=San Francisco,US&hemi=W', run: 3 },
  { name: 'mark-sf-cruise', query: 'hour=15&from=San Francisco,US&hemi=W&ts=1', to: ['Los Angeles', 'US'], run: 34 },
  { name: 'mark-dubai', query: 'hour=16&from=Dubai,AE', run: 3 },
  { name: 'mark-dubai-cruise', query: 'hour=16&from=Dubai,AE&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-capetown', query: 'hour=10&from=Cape Town,ZA', run: 3 },
  { name: 'mark-capetown-cruise', query: 'hour=10&from=Cape Town,ZA&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-rio', query: 'hour=10&from=Rio de Janeiro,BR&hemi=W', run: 3 },
  { name: 'mark-rio-cruise', query: 'hour=10&from=Rio de Janeiro,BR&hemi=W&ts=1', to: ['Los Angeles', 'US'], run: 34 },
  { name: 'mark-agra', query: 'hour=9&from=Agra,IN', run: 3 },
  { name: 'line-turan-shymkent', query: 'hour=11&from=Shymkent,KZ', run: 3 },
  { name: 'line-turan-out', query: 'hour=11&from=Shymkent,KZ&ts=1&month=9', to: ['Tashkent', 'UZ'], run: 34 },
  { name: 'line-turan-land', query: 'hour=11&from=Shymkent,KZ&ts=1&month=9', to: ['Tashkent', 'UZ'], run: 20, wild: 1 },
  { name: 'line-turan-winter', query: 'hour=14&from=Karagandy,KZ&ts=1&month=1', to: ['Astana', 'KZ'], run: 34 },
  { name: 'line-turan-night', query: 'hour=22&from=Shymkent,KZ&ts=1&month=9', to: ['Tashkent', 'UZ'], run: 20 },
  { name: 'mark-agra-cruise', query: 'hour=9&from=Agra,IN&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'mark-newcastle', query: 'hour=11&from=Newcastle upon Tyne,GB', run: 3 },
  { name: 'mark-busan', query: 'hour=10&from=Busan,KR', run: 3 },
  { name: 'mark-london-bridge', query: 'hour=11&from=Portland,US&hemi=W', run: 3 },
  { name: 'mark-sydney', query: 'hour=10&from=Sydney,AU', run: 3 },
  { name: 'mark-almaty', query: 'hour=10&from=Almaty,KZ', run: 3 },
  { name: 'land-almaty', query: 'hour=10&from=Almaty,KZ&ts=1&month=6', to: ['Bishkek', 'KG'], run: 60, wild: 1 },
  { name: 'land-almaty-winter', query: 'hour=10&from=Almaty,KZ&ts=1&month=1', to: ['Bishkek', 'KG'], run: 60, wild: 1 },
  { name: 'land-innsbruck', query: 'hour=11&from=Innsbruck,AT&ts=1&month=9', to: ['Munich', 'DE'], run: 60, wild: 1 },
  {
    name: 'land-denver',
    query: 'hour=10&from=Denver,US&ts=1&month=7&hemi=W',
    to: ['Colorado Springs', 'US'],
    run: 60,
    wild: 1,
  },
  {
    name: 'land-thin-snow',
    query: 'hour=9&from=Seoul,KR&ts=1&month=1&weather=fog',
    to: ['Daejeon', 'KR'],
    run: 80,
    wild: 1,
  },
  {
    name: 'land-thin-snow-day',
    query: 'hour=12&from=Seoul,KR&ts=1&month=1&weather=clear',
    to: ['Daejeon', 'KR'],
    run: 80,
    wild: 1,
  },
  {
    name: 'land-thin-snow-half',
    query: 'hour=12&from=Vladivostok,RU&ts=1&month=1&weather=clear',
    to: ['Khabarovsk', 'RU'],
    run: 80,
    wild: 1,
  },
  { name: 'town-moscow-winter', query: 'hour=12&from=Moscow,RU&month=1', run: 3 },
  { name: 'town-tver-winter', query: 'hour=12&from=Tver,RU&month=1&ts=1', to: ['Moscow', 'RU'], run: 50 },
  { name: 'town-dubai', query: 'hour=15&from=Al Ain City,AE&month=3&ts=1', to: ['Dubai', 'AE'], run: 40 },
  { name: 'town-paris-winter', query: 'hour=12&from=Paris,FR&month=1', run: 3 },
  { name: 'land-astana', query: 'hour=14&from=Astana,KZ&ts=1&month=7', to: ['Karagandy', 'KZ'], run: 60, wild: 1 },
  { name: 'land-dubai', query: 'hour=15&from=Dubai,AE&ts=1&month=3', to: ['Abu Dhabi', 'AE'], run: 60, wild: 1 },
  { name: 'land-nairobi', query: 'hour=10&from=Nairobi,KE&ts=1&month=8', to: ['Kampala', 'UG'], run: 60, wild: 1 },
  { name: 'land-manaus', query: 'hour=11&from=Manaus,BR&ts=1&month=5&hemi=W', to: ['Belém', 'BR'], run: 60, wild: 1 },
  { name: 'land-yakutsk', query: 'hour=12&from=Yakutsk,RU&ts=1&month=3', to: ['Chita', 'RU'], run: 60, wild: 1 },
  {
    name: 'land-phoenix',
    query: 'hour=16&from=Phoenix,US&ts=1&month=5&hemi=W',
    to: ['Tucson', 'US'],
    run: 60,
    wild: 1,
  },
  { name: 'land-naples', query: 'hour=16&from=Naples,IT&ts=1&month=7', to: ['Rome', 'IT'], run: 60, wild: 1 },
  { name: 'land-amsterdam', query: 'hour=14&from=Amsterdam,NL&ts=1&month=5', to: ['Berlin', 'DE'], run: 60, wild: 1 },
  { name: 'land-moscow-winter', query: 'hour=12&from=Moscow,RU&ts=1&month=1', to: ['Tver', 'RU'], run: 60, wild: 1 },
  { name: 'land-tver-autumn', query: 'hour=12&from=Tver,RU&ts=1&month=10', to: ['Moscow', 'RU'], run: 60, wild: 1 },
  { name: 'land-paris-leafless', query: 'hour=12&from=Lyon,FR&ts=1&month=1', to: ['Paris', 'FR'], run: 60, wild: 1 },
  { name: 'land-lhasa', query: 'hour=12&from=Lhasa,CN&ts=1&month=7', to: ['Xining', 'CN'], run: 60, wild: 1 },
  { name: 'land-norilsk', query: 'hour=12&from=Norilsk,RU&ts=1&month=7', to: ['Moscow', 'RU'], run: 60, wild: 1 },
  // the water: -g water-
  {
    name: 'water-stream',
    query: 'hour=11&from=Tver,RU&ts=1&month=6',
    to: ['Saint Petersburg', 'RU'],
    run: 60,
    river: '',
  },
  { name: 'water-volga', query: 'hour=17&from=Balakovo,RU&ts=1&month=6', to: ['Syzran', 'RU'], run: 5, river: 'Volga' },
  {
    name: 'water-volga-winter',
    query: 'hour=12&from=Balakovo,RU&ts=1&month=1',
    to: ['Syzran', 'RU'],
    run: 5,
    river: 'Volga',
  },
  {
    name: 'water-rhine',
    query: 'hour=10&from=Karlsruhe,DE&ts=1&month=9',
    to: ['Strasbourg', 'FR'],
    run: 5,
    river: 'Rhine',
  },
  { name: 'water-nile', query: 'hour=16&from=Omdurman,SD&ts=1&month=3', to: ['Ad-Damir', 'SD'], run: 5, river: 'Nile' },
  {
    name: 'weather-clear',
    query: 'hour=14&ts=1&from=Tver,RU&weather=clear',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-fair',
    query: 'hour=14&ts=1&from=Tver,RU&weather=fair',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-fair-dusk',
    query: 'hour=17.7&ts=1&from=Tver,RU&weather=fair&month=9',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-cloudy',
    query: 'hour=14&ts=1&from=Tver,RU&weather=cloudy',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-rain',
    query: 'hour=14&ts=1&from=Tver,RU&weather=rain',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-storm',
    query: 'hour=17&ts=1&from=Tver,RU&weather=storm',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
    bolt: 1,
  },
  {
    name: 'weather-snow',
    query: 'hour=13&ts=1&from=Tver,RU&weather=rain&month=1',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-fog',
    query: 'hour=8&ts=1&from=Tver,RU&weather=fog&month=9',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-dust',
    query: 'hour=15&ts=1&from=Tver,RU&weather=dust&biome=desert&relief=60,200,300&lat=28',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  {
    name: 'weather-rain-night',
    query: 'hour=23&ts=1&from=Tver,RU&weather=rain',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'meadow',
  },
  { name: 'weather-station', query: 'hour=14&weather=rain&from=Reims,FR', run: 2 },
  {
    name: 'country-bend',
    query: 'hour=15&ts=1&from=Yazd,IR',
    to: ['Kāshmar', 'IR'],
    run: 1,
    skip: 60,
    bend: 1,
  },
  {
    name: 'country-bend-in',
    query: 'hour=15&ts=1&from=Yazd,IR',
    to: ['Kāshmar', 'IR'],
    run: 1,
    skip: 60,
    bend: -1,
  },
  {
    name: 'region-terraces',
    query: 'hour=10&ts=1&from=Guilin,CN&month=7',
    to: ['Liuzhou', 'CN'],
    run: 1,
    country: 'terraces',
  },
  {
    name: 'region-terraces-gold',
    query: 'hour=16.5&ts=1&from=Guilin,CN&month=10',
    to: ['Liuzhou', 'CN'],
    run: 1,
    country: 'terraces',
  },
  {
    name: 'region-oasis',
    query: 'hour=16&ts=1&from=Riyadh,SA&month=3',
    to: ['Buraydah', 'SA'],
    run: 1,
    country: 'oasis',
  },
  {
    name: 'region-camp',
    query: 'hour=17&ts=1&from=Karagandy,KZ&month=6',
    to: ['Taldykorgan', 'KZ'],
    run: 1,
    skip: 160,
    country: 'camp',
  },
  {
    name: 'region-mesas',
    query: 'hour=16.5&ts=1&hemi=W&from=Albuquerque,US&month=6',
    to: ['Mesa', 'US'],
    run: 1,
    skip: 150,
    country: 'wild',
  },
  {
    name: 'region-savanna',
    query: 'hour=16&ts=1&from=Dodoma,TZ&month=8',
    to: ['Tabora', 'TZ'],
    run: 1,
    skip: 90,
    country: 'wild',
  },
  {
    name: 'region-olives',
    query: 'hour=17&ts=1&from=Córdoba,ES&month=6',
    to: ['Jaén', 'ES'],
    run: 1,
    skip: 40,
    country: 'farm',
  },
  {
    name: 'region-australia',
    query: 'hour=9&ts=1&from=Melbourne,AU&month=1',
    to: ['Canberra', 'AU'],
    run: 1,
    skip: 200,
    country: 'wild',
  },
  {
    name: 'water-riviera',
    query: 'hour=16&from=Nice,FR&ts=1&month=6',
    to: ['Toulon', 'FR'],
    run: 60,
    skip: 34,
    wild: 1,
  },
  {
    name: 'water-riviera-dusk',
    query: 'hour=19.2&from=Nice,FR&ts=1&month=6',
    to: ['Toulon', 'FR'],
    run: 60,
    skip: 34,
    wild: 1,
  },
  {
    name: 'water-baikal',
    query: 'hour=9&from=Irkutsk,RU&ts=1&month=7',
    to: ['Ulan-Ude', 'RU'],
    run: 60,
    skip: 120,
    wild: 1,
  },
  {
    name: 'water-baikal-ice',
    query: 'hour=11&from=Irkutsk,RU&ts=1&month=2',
    to: ['Ulan-Ude', 'RU'],
    run: 60,
    skip: 120,
    wild: 1,
  },
  {
    name: 'water-danube-night',
    query: 'hour=22.5&from=Pécs,HU&ts=1&month=8',
    to: ['Subotica', 'RS'],
    run: 5,
    river: 'Danube',
  },
  {
    name: 'water-chicago',
    query: 'hour=8&from=Chicago,US&ts=1&month=8&hemi=W',
    to: ['South Bend', 'US'],
    run: 60,
    skip: 30,
    wild: 1,
  },
  { name: 'water-naples', query: 'hour=16&from=Naples,IT&ts=1&month=5', to: ['Salerno', 'IT'], run: 60, wild: 1 },
  { name: 'throat-moscow', query: 'hour=12&from=Moscow,RU', run: 3, yard: 'throat' },
  { name: 'throat-tver', query: 'hour=12&from=Tver,RU', run: 3, yard: 'throat' },
  { name: 'throat-tver-stand', query: 'hour=12&from=Tver,RU', run: 3 },
  { name: 'throat-tver-cruise', query: 'hour=12&from=Tver,RU&ts=1', to: ['Berlin', 'DE'], run: 24 },
  { name: 'mark-paris-night', query: 'hour=22&from=Paris,FR', run: 3 },
  { name: 'mark-paris-night-cruise', query: 'hour=22&from=Paris,FR&ts=1', to: ['Berlin', 'DE'], run: 34 },
  { name: 'line-leaving', query: 'hour=15&ts=5', to: ['Saint Petersburg', 'RU'], run: 70 },
  { name: 'line-suburb', query: 'hour=15&ts=5', to: ['Saint Petersburg', 'RU'], run: 200 },
  { name: 'line-arrive', query: 'hour=17&ts=240', to: ['Saint Petersburg', 'RU'], run: 1, arrive: 6 },
  { name: 'line-arrive-town', query: 'hour=11&ts=60', to: ['Tver', 'RU'], run: 1, arrive: 6 },
  { name: 'line-night', query: 'hour=22.5&ts=5', to: ['Saint Petersburg', 'RU'], run: 90 },
  { name: 'line-town', query: 'hour=15&ts=1&from=Tver,RU', to: ['Saint Petersburg', 'RU'], run: 75 },
  { name: 'line-town-edge', query: 'hour=15&ts=1&from=Tver,RU', to: ['Saint Petersburg', 'RU'], run: 150 },
  {
    name: 'line-freight',
    query: 'hour=14&ts=240&from=Tver,RU&train=soviet:bulk:12',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    arrive: 22,
  },
  {
    name: 'line-box',
    query: 'hour=10&ts=240&from=Tver,RU&train=european:box:10',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    arrive: 30,
  },
  {
    name: 'line-mixed',
    query: 'hour=16&ts=240&from=Tver,RU&train=soviet:mixed:14',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    arrive: 30,
  },
  {
    name: 'line-yard',
    query: 'hour=13&ts=240&from=Tver,RU',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    arrive: 4,
    yard: 1,
  },
  { name: 'country-farm', query: 'hour=14&ts=1&from=Tver,RU', to: ['Saint Petersburg', 'RU'], run: 1, country: 'farm' },
  {
    name: 'country-village',
    query: 'hour=16&ts=1&from=Tver,RU',
    to: ['Saint Petersburg', 'RU'],
    run: 1,
    country: 'village',
  },
  { name: 'country-meadow', query: 'hour=11&ts=1&from=Lyon,FR', to: ['Paris', 'FR'], run: 1, country: 'meadow' },
  { name: 'country-wind', query: 'hour=17&ts=1&from=Hamburg,DE', to: ['Berlin', 'DE'], run: 1, country: 'wind' },
  { name: 'country-tropical-farm', query: 'hour=10&ts=1&from=Vinh,VN', to: ['Hanoi', 'VN'], run: 1, country: 'farm' },
  {
    name: 'country-tropical-village',
    query: 'hour=15&ts=1&from=Lampang,TH',
    to: ['Bangkok', 'TH'],
    run: 1,
    country: 'village',
  },
  {
    name: 'country-tropical-meadow',
    query: 'hour=16&ts=1&from=Lampang,TH',
    to: ['Bangkok', 'TH'],
    run: 1,
    country: 'meadow',
  },
  { name: 'country-wild', query: 'hour=10&ts=1&from=Tver,RU', to: ['Saint Petersburg', 'RU'], run: 1, country: 'wild' },
  { name: 'country-asia', query: 'hour=13&ts=1&from=Wuhan,CN', to: ['Beijing', 'CN'], run: 1, country: 'farm' },
  {
    name: 'board-country',
    query: 'hour=20&ts=240&from=Kyoto,JP&train=asian:express:8',
    to: ['Tokyo', 'JP'],
    run: 1,
    arrive: 14,
  },
  { name: 'board-flaps', query: 'hour=15&ts=240&from=Tver,RU', to: ['Moscow', 'RU'], run: 1, arrive: 2, flaps: 1 },
  { name: 'board-size-town', query: 'hour=12&from=Kostroma,RU', run: 6 },
  { name: 'board-size-town-us', query: 'hour=12&from=Santa Rosa,US&hemi=W', run: 6 },
  { name: 'board-size-city', query: 'hour=12&from=Tver,RU', run: 6 },
  { name: 'board-size-big', query: 'hour=12&from=Lyon,FR', run: 6 },
  { name: 'board-delhi', query: 'hour=9&from=Delhi,IN&train=indian:night:8', run: 13 },
  { name: 'board-cairo', query: 'hour=9&from=Cairo,EG', run: 13 },
  {
    name: 'strip-borders',
    query: 'hour=11&ts=240&from=Copenhagen,DK&train=european:fast:6',
    to: ['Istanbul', 'TR'],
    run: 60,
  },
  {
    name: 'country-shut',
    query: 'hour=15&ts=5&from=Wichita,US&hemi=W&train=american:mixed:20',
    to: ['Chicago', 'US'],
    run: 1,
    country: 'farm',
  },
  { name: 'front-cruise', query: 'hour=15&ts=1&from=Berlin,DE&train=european:fast:6', to: ['Hamburg', 'DE'], run: 42 },
  { name: 'front-night', query: 'hour=22&ts=1&from=Chicago,US&hemi=W', to: ['Detroit', 'US'], run: 34 },
  { name: 'front-winter', query: 'hour=12&ts=1&from=Tver,RU&month=1', to: ['Moscow', 'RU'], run: 41 },
  { name: 'front-winter-night', query: 'hour=23&ts=1&from=Tver,RU&month=1', to: ['Moscow', 'RU'], run: 41 },
  { name: 'front-japan', query: 'hour=10&ts=1&from=Osaka,JP', run: 8 },
  { name: 'front-village', query: 'hour=15&ts=1&from=Krasnodar,RU', to: ['Tbilisi', 'GE'], run: 30 },
  { name: 'west-cruise', query: 'hemi=W&hour=10&ts=60', to: ['Los Angeles', 'US'], run: 60 },
  { name: 'british-stand', query: 'hour=11&from=Birmingham,GB&train=european:fast:6', run: 3 },
  {
    name: 'british-cruise',
    query: 'hour=11&ts=1&from=Birmingham,GB&train=european:fast:6',
    to: ['Manchester', 'GB'],
    run: 60,
  },
  {
    name: 'british-edge',
    query: 'hour=15&ts=1&from=Birmingham,GB&train=european:fast:6',
    to: ['Manchester', 'GB'],
    run: 130,
  },
  {
    name: 'british-farm',
    query: 'hour=14&ts=1&from=Birmingham,GB&train=european:fast:6',
    to: ['Manchester', 'GB'],
    run: 1,
    country: 'farm',
  },
];
for (const s of SHOTS)
  test(s.name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: s.query });
    await wp.eval(
      ([s]) => {
        if (s.to) JOURNEY.go(WORLD.byName(s.to[0], s.to[1]).id);
        __t.sim(s.run);
        if (s.arrive) {
          for (let k = 0; k < 3000 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); k++) __t.sim(1);
          __t.sim(s.arrive);
        }
        if (s.flaps) {
          // (on till the board begins to turn, and half a second into it)
          for (let k = 0; k < 400 && !BOARD.turning(); k++) __t.sim(0.05);
          __t.sim(0.45);
        }
        if (s.wild) {
          // (on till no town is in the frame)
          for (let k = 0; k < 900; k++) {
            const cx = CAM.view.position.x + ORIGIN.x;
            if (!LINE.places.some(p => Math.abs(p.x - cx) < p.half + 1300)) break;
            __t.sim(1);
          }
        }
        if (s.skip) {
          JOURNEY.advance((s.skip / JOURNEY.speed()) * 3600);
          __t.sim(60);
        }
        if (s.river != null) {
          // (on till that river — '': a stream — is in the frame's middle: a jump to 9 km before it first)
          const r = JOURNEY.route,
            q = s.river && r.rivers.find(q => DATA_WATER.names[q.river] === s.river);
          if (q && q.km > 14) JOURNEY.advance(((q.km - 9 - JOURNEY.st.km) / JOURNEY.speed()) * 3600);
          for (let k = 0; k < 3000; k++) {
            __t.sim(0.5);
            const cx = CAM.view.position.x + ORIGIN.x;
            if (WATER.rivers.some(w => w.name === s.river && Math.abs(cx - w.x - (s.off || 0)) < 20)) break;
          }
        }
        // (on till the road beside the line leaves it, or comes to it: bend: 1 or -1)
        if (s.bend)
          for (let k = 0; k < 3000; k++) {
            __t.sim(0.5);
            const cx = CAM.view.position.x + ORIGIN.x,
              q = Math.floor(cx / COUNTRY.LEN);
            if (COUNTRY.bends(q).includes(s.bend) && Math.abs(cx - (q + (s.bend > 0 ? 0.15 : 0.85)) * COUNTRY.LEN) < 12)
              break;
          }
        if (s.country) {
          // (on till a stretch of that kind is in the frame's middle, its road over the line if it can have one)
          for (let k = 0; k < 1500; k++) {
            __t.sim(1);
            const cx = CAM.view.position.x + ORIGIN.x,
              q = COUNTRY.stretches.get(Math.floor(cx / COUNTRY.LEN));
            if (
              q &&
              q.kind === s.country &&
              // (none of it under a town)
              !LINE.places.some(p => Math.abs(p.x - cx) < p.half + 260) &&
              Math.abs(cx - q.x0 - 215) < 14 &&
              q.made &&
              (k > 1100 || q.made.cross || !/farm|village/.test(s.country))
            )
              break;
          }
        }
        if (s.yard) {
          // (the frame moved along the line to the place's yard, from high up)
          const kind = s.yard === 'throat' ? 'throat' : 'yard',
            p = LINE.places.find(q => q.lay.rows.some(r => r.kind === kind)),
            r = p && p.lay.rows.find(q => q.kind === kind);
          s.yardAt = r ? p.x + (r.x0 + r.x1) / 2 - ORIGIN.x : null;
        }
        if (s.depot) {
          DEPOT.open(true);
          document.querySelector('#depot .car[data-arg="' + s.depot + '"]').click();
        }
        if (s.depot) __t.sim(6);
        // (on till lightning strikes)
        if (s.bolt) for (let k = 0; k < 4000 && !(WEATHER.flash > 0.7); k++) __t.sim(0.05);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        if (s.yardAt != null) {
          const v = CAM.view;
          v.position.set(s.yardAt - 150, 70, 240);
          v.lookAt(s.yardAt, 0, -45);
          LINE.update(0, v, Infinity);
          LAND.update(v, Infinity);
        }
        __t.render();
      },
      [s]
    );
    await wp.page.screenshot({ path: path.join(OUT, s.name + '.png') });
  });

/* the bar, the mini map, the buttons: at four widths, under way, waiting, the full map (review/bar-*.png) */
test('bar', async ({ wp }) => {
  test.setTimeout(400000);
  for (const [n, w, h, q] of [
    ['wide', 2560, 1080, 'hour=12&ts=20&from=Moscow,RU'],
    ['hd', 1920, 1080, 'hour=17&ts=20&from=Moscow,RU'],
    ['mid', 1366, 768, 'hour=12&ts=20&from=Moscow,RU'],
    ['small', 1000, 700, 'hour=12&ts=20&from=Moscow,RU'],
  ]) {
    await wp.page.setViewportSize({ width: w, height: h });
    await wp.boot({ query: q + '&weather=fair' });
    await wp.eval(() => {
      HUD.update(true);
      MAP.draw();
      __t.sim(1);
      __t.render();
    });
    if (n === 'hd') await wp.page.screenshot({ path: 'review/bar-idle.png' });
    await wp.eval(() => {
      JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
      __t.sim(120);
      HUD.update(true);
      STRIP.draw(true);
      MAP.draw();
      __t.render();
    });
    await wp.page.screenshot({ path: `review/bar-${n}.png` });
    if (n !== 'hd') continue;
    await wp.page.click('#mapbtn');
    await wp.eval(() => (MAP.draw(), STRIP.draw(true)));
    await wp.page.screenshot({ path: 'review/bar-map.png' });
  }
});
/* the loading screen and the way through its window (review/splash-*.png) */
test('splash', async ({ wp }) => {
  await wp.boot({ query: 'hour=20&from=Moscow,RU&train=soviet:express:9' });
  await wp.eval(() => (JOURNEY.go(WORLD.byName('Berlin', 'DE').id), __t.sim(40), HUD.update(true), __t.render()));
  for (const [name, width, height] of [
    ['wide', 1600, 900],
    ['phone', 390, 844],
  ]) {
    await wp.page.setViewportSize({ width, height });
    await wp.eval(() => {
      const n = document.getElementById('splash');
      n.classList.remove('off');
      n.hidden = false;
      n.style.cssText = 'display:flex; animation:none';
      SPLASH.say('Moscow → Berlin', 0.65);
      __t.render();
      for (const a of document.getAnimations()) {
        if (a.animationName === 'splashflap') a.finish();
        if (a.animationName === 'splashgo') (a.pause(), (a.currentTime = 20500));
      }
    });
    await wp.page.waitForTimeout(900);
    await wp.page.screenshot({ path: `review/splash-${name}.png` });
    for (const t of [250, 900, 1200]) {
      await wp.eval(t => {
        document.getElementById('splash').classList.add('off');
        void document.body.offsetWidth;
        for (const a of document.getAnimations()) if (a instanceof CSSTransition) (a.pause(), (a.currentTime = t));
      }, t);
      await wp.page.screenshot({ path: `review/splash-${name}-${t}.png` });
    }
  }
});
/* the lands a climate does not tell, and what is grown there: -g "lands" (review/land-<name>.png) */
for (const [name, from, to, o = {}] of [
  ['moor', 'Aberdeen,GB', 'Glasgow,GB', { km: 90 }],
  ['fjord', 'Bergen,NO', 'Trondheim,NO'],
  ['redland-au', 'Perth,AU', 'Adelaide,AU', { km: 900 }],
  ['redland-us', 'Albuquerque,US', 'Las Vegas,US', { q: '&hemi=W', km: 200 }],
  ['marsh', 'Pinsk,BY', 'Homyel’,BY'],
  ['karst', 'Guilin,CN', 'Nanning,CN'],
  ['rice', 'Hanoi,VN', 'Vinh,VN'],
  ['cane', 'Ribeirão Preto,BR', 'Campinas,BR', { q: '&hemi=W' }],
  ['tea', 'Guwahati,IN', 'Dibrugarh,IN'],
  ['palms', 'Kuala Lumpur,MY', 'Ipoh,MY'],
])
  test('lands ' + name, async ({ wp }) => {
    test.setTimeout(300000);
    await wp.page.setViewportSize({ width: 1600, height: 900 });
    await wp.boot({ query: `hour=15&weather=fair&ts=20&postcards=0&from=${from}${o.q || ''}` });
    const said = await wp.eval(to => {
      const [n, c] = to.split(','),
        t =
          WORLD.byName(n, c) ||
          WORLD.cities.filter(q => q.cc === c && q.id !== JOURNEY.origin()).sort((a, b) => b.pop - a.pop)[0];
      for (const k of ['hud', 'map', 'mapbtn', 'btns', 'gear']) document.getElementById(k).style.display = 'none';
      JOURNEY.go(t.id);
      return [WORLD.cities[JOURNEY.origin()].name, t.name];
    }, to);
    if (o.km)
      await wp.eval(
        km => (
          JOURNEY.advance((km / JOURNEY.KMH.land / CFG.timeScale) * 3600),
          CLIME.reset(),
          anew(true),
          CAM.update(0, true)
        ),
        o.km
      );
    for (let i = 0; i < 4; i++) {
      // (between the towns)
      const at = await wp.eval(() => {
        __t.sim(20);
        for (let n = 0; n < 40 && LINE.places.some(p => Math.abs(p.x - TRAIN.st.x - 60) < p.half + 150); n++)
          __t.sim(4);
        __t.render();
        const P = CLIME.at(TRAIN.st.x);
        return [
          P.a,
          P.b,
          +P.t.toFixed(2),
          Math.round(P.near),
          Math.round(P.far),
          +P.wet.toFixed(2),
          COUNTRY.stretches.get(Math.floor(TRAIN.st.x / 400))?.kind,
        ];
      });
      await wp.page.screenshot({ path: `review/land-${name}-${i}.png` });
      console.log(name, said.join(' → '), i, JSON.stringify(at));
    }
  });
/* the books by night (review/night-*.png) */
test('books by night', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.page.setViewportSize({ width: 1600, height: 900 });
  await wp.boot({ query: 'hour=23&from=Moscow,RU&train=soviet:express:9' });
  await wp.eval(() => {
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    for (const c of WORLD.cities)
      if (['JP', 'KZ', 'PL'].includes(WORLD.countries[c.country].iso)) LOG.stop(c.id, false, 1, Date.now() - 1e9, []);
    CFG.train.paint = 'midnight';
    TRAIN.set();
    __t.sim(4);
    HUD.update(true);
    BOOK.open(true, null, 'atlas');
  });
  await wp.page.mouse.move(700, 330);
  await wp.page.waitForTimeout(400);
  await wp.page.screenshot({ path: 'review/night-atlas.png' });
  await wp.eval(() => (BOOK.open(true, null, 'awards'), 1));
  await wp.page.mouse.move(420, 480);
  await wp.page.waitForTimeout(300);
  await wp.page.screenshot({ path: 'review/night-awards.png' });
  await wp.eval(() => (BOOK.open(false), DEPOT.open(true)));
  await wp.page.click('#depot .car[data-arg="1"]');
  await wp.page.click('#depot [data-act=tab][data-arg=paints]');
  await wp.page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
  await wp.page.mouse.move(900, 600);
  await wp.eval(() => (__t.sim(6), __t.render()));
  await wp.page.screenshot({ path: 'review/night-depot.png' });
  await wp.page.click('#depot [data-act=tab][data-arg=train]');
  await wp.page.click('#depot [data-act=win]');
  await wp.page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
  await wp.page.mouse.move(640, 420);
  await wp.page.waitForTimeout(300);
  await wp.page.screenshot({ path: 'review/night-window.png' });
});
/* a phone upright and on its side: the scene, the map, the depot, the log (review/phone-*.png, then "phone sheet") */
test('phone', async ({ wp }) => {
  test.setTimeout(900000);
  for (const [n, w, h] of [
    ['up', 390, 844],
    ['side', 844, 390],
  ]) {
    await wp.page.setViewportSize({ width: w, height: h });
    await wp.boot({ query: 'hour=14&from=Tver,RU&train=soviet:express:9&ts=20&weather=fair' });
    await wp.eval(() => {
      for (const a of AWARDS.LIST) if (a.id !== 'road384') LOG.S.awards[a.id] = 1;
      __t.props({ postcards: false });
      CFG.train.paint = 'breeze';
      TRAIN.set();
      JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
      __t.sim(60);
    });
    const shot = async k => {
      await wp.page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
      await wp.eval(() => (__t.sim(5), HUD.update(true), STRIP.draw(true), MAP.draw(), __t.render()));
      await wp.page.waitForTimeout(150);
      await wp.page.screenshot({ path: `review/phone-${n}-${k}.png` });
    };
    await shot('0');
    await wp.page.click('#mapbtn');
    await wp.eval(() => MAP.ask(WORLD.byName('Almaty', 'KZ').id));
    await shot('1map');
    await wp.page.click('#ask [data-act=no]');
    await wp.page.click('#mapbtn');
    await wp.page.click('#trainbtn');
    await wp.page.click('#depot .car[data-arg="1"]');
    await shot('2train');
    for (const t of ['whole', 'paints', 'wear']) {
      await wp.page.click(`#depot [data-act=tab][data-arg=${t}]`);
      await shot('3' + t);
    }
    await wp.page.click('#depot [data-act=close]');
    await wp.page.click('#bookbtn');
    await shot('4log');
    await wp.page.click('#book [data-arg=awards]');
    await shot('5awards');
    await wp.page.click('#book [data-act=close]');
    await wp.page.click('#gear');
    await shot('6settings');
  }
});
test('phone sheet', async ({ page }) => {
  await sheet(page, 'phone-up', 390, 5);
  await sheet(page, 'phone-side', 640, 3);
});
/* the depot's book, page by page, on a large screen and a small one (review/depot-*.png) */
test('depot book', async ({ wp }) => {
  test.setTimeout(900000);
  for (const [n, w, h] of [
    ['hd', 1920, 1080],
    ['small', 1366, 768],
  ]) {
    await wp.page.setViewportSize({ width: w, height: h });
    await wp.boot({ query: 'hour=14&from=Tver,RU&train=soviet:express:11&ts=20&weather=fair' });
    await wp.eval(() => {
      for (const a of AWARDS.LIST) if (!['road384', 'rocket1', 'newyear1'].includes(a.id)) LOG.S.awards[a.id] = 1;
      for (const c of WORLD.cities)
        if (['JP', 'KZ'].includes(WORLD.countries[c.country].iso)) LOG.stop(c.id, false, 1, Date.now() - 1e9, []);
      __t.props({ postcards: false });
      CFG.train.paint = 'tropics';
      CFG.train.deco = { on: ['plate', 'boards', 'flag'] };
      CFG.train.custom = CONSIST.list(CFG.train, 1);
      CFG.train.custom[2].paint = 'aurora';
      CFG.train.custom[3].paint = '';
      TRAIN.set();
      JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
      __t.sim(60);
    });
    const shot = async k => {
      await wp.page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
      await wp.eval(() => (__t.sim(6), __t.render()));
      await wp.page.waitForTimeout(150);
      await wp.page.screenshot({ path: `review/depot-${n}-${k}.png` });
    };
    const click = q => wp.page.click('#depot ' + q);
    await wp.page.click('#trainbtn');
    await shot('0');
    await click('.car[data-arg="2"]');
    await shot('train');
    await click('[data-act=win]');
    await shot('coat');
    await click('[data-act=shut]');
    await click('[data-act=tab][data-arg=whole]');
    await click('[data-act=keep]');
    await shot('whole');
    await click('[data-act=tab][data-arg=paints]');
    await shot('paints');
    await click('[data-act=leaf][data-arg="1"]');
    await shot('paints2');
    await click('[data-act=tab][data-arg=wear]');
    await shot('wear');
    await click('[data-act=win][data-arg=name]');
    await shot('name');
  }
});
/* the full map: nearer, a city's card with the way there, Wallpaper Engine's arrows (review/map-*.png) */
test('map views', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: 'hour=12&ts=20&from=Moscow,RU' });
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
    __t.sim(20);
    HUD.mapView('full');
    HUD.update(true);
    MAP.ask(WORLD.byName('Almaty', 'KZ').id);
    MAP.draw();
  });
  await wp.page.screenshot({ path: 'review/map-whole.png' });
  for (const [n, c, z] of [
    ['europe', ['Prague', 'CZ'], 4],
    ['near', ['Warsaw', 'PL'], 12],
  ]) {
    await wp.eval(
      ([c, z]) => {
        const q = WORLD.byName(...c);
        MAP.ask(q.id);
        MAP.look(q.lat, q.lon, z);
        MAP.settle();
        if (z > 9) document.body.classList.add('we');
        MAP.draw();
      },
      [c, z]
    );
    await wp.page.screenshot({ path: `review/map-${n}.png` });
  }
});
test('full-map-ask', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: 'hour=12' });
  await wp.page.locator('#mapbtn').click();
  const [x, y] = await wp.eval(() => MAP.cityScreen(WORLD.byName('Tokyo', 'JP').id));
  await wp.page.mouse.move(x, y);
  await wp.page.mouse.click(x, y);
  await wp.eval(() => MAP.draw());
  await wp.page.screenshot({ path: path.join(OUT, 'full-map-ask.png') });
});

/* The models (stage 2), in the showroom: -g models */
const MODELS = [
  { name: 'models-loco', q: 'm=sov-electric&az=38&el=9&d=30&look=3,2.6,2&hour=14' },
  { name: 'models-sleeper', q: 'm=sov-sleeper&az=62&el=8&d=40&look=-2,2.6,2&hour=14' },
  { name: 'throat-stops', q: 'm=none&i=station-throat:in-3,station-big:northern&view=fit&hour=11' },
  { name: 'models-train', q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue&view=fit&hour=11' },
  { name: 'models-night', q: 'm=sov-electric,sov-sleeper,sov-sleeper&hour=22.8&az=76&el=5&d=58&look=-6,3,2&doors=1' },
  {
    name: 'models-freight',
    q: 'm=sov-gondola,sov-gondola:ore@brown,sov-gondola:none@blue,sov-flat:c20x2&az=66&el=18&d=62&look=0,2.4,2&hour=15',
  },
  { name: 'models-flat-loads', q: 'm=sov-flat:*&az=76&el=13&d=178&look=0,3,2&hour=15' },
  {
    name: 'models-locos',
    q: 'm=sov-freight-electric,sov-freight-diesel,sov-shunter&az=62&el=10&d=120&look=0,3,2&hour=10',
  },
  { name: 'models-cab', q: 'm=sov-freight-electric&az=32&el=8&d=24&look=14,2.8,2&hour=9' },
  {
    name: 'models-coaches',
    q: 'm=sov-baggage,sov-diner,sov-first,sov-compartment,sov-sleeper&az=80&el=8&d=200&look=0,3,2&hour=11',
  },
  {
    name: 'models-coaches-night',
    q: 'm=sov-baggage,sov-diner,sov-first,sov-compartment&az=80&el=6&d=150&look=0,3,2&hour=22.6',
  },
  { name: 'models-diner', q: 'm=sov-diner,sov-baggage~&az=68&el=8&d=52&look=6,2.8,2&hour=15&doors=1' },
  {
    name: 'models-wagons',
    q: 'm=sov-boxcar,sov-hopper,sov-tank,sov-timber,sov-carrier&az=70&el=11&d=118&look=0,3,2&hour=14&doors=1',
  },
  {
    name: 'models-wagons-close',
    q: 'm=sov-hopper@yellow,sov-tank@grey,sov-carrier@blue&az=64&el=9&d=60&look=-2,2.8,2&hour=15',
  },
  {
    name: 'models-liveries',
    q: 'm=sov-electric@green,sov-electric@blue,sov-electric@red,sov-electric@grey&az=70&el=10&d=92&look=0,3,2&hour=13',
  },
  // the European theme: -g eur
  { name: 'eur-locos', q: 'm=eur-electric,eur-diesel,eur-shunter&az=60&el=10&d=100&look=0,2.8,2&hour=10' },
  { name: 'eur-cab', q: 'm=eur-electric@blue&az=34&el=8&d=24&look=3,2.6,2&hour=10' },
  { name: 'eur-nose-side', q: 'm=eur-electric&az=88&el=4&d=26&look=5,1.8,1&hour=10' },
  { name: 'nose-eur-diesel', q: 'm=eur-diesel&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'nose-eur-pass-diesel', q: 'm=eur-pass-diesel&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'epd-face', q: 'm=eur-pass-diesel&az=20&el=6&d=22&look=6,2.3,0&hour=10' },
  { name: 'epd-front', q: 'm=eur-pass-diesel@blue&az=40&el=9&d=36&look=3,2.4,2&hour=14' },
  { name: 'epd-side', q: 'm=eur-pass-diesel@green&az=90&el=6&d=50&look=0,2.4,0&hour=12' },
  { name: 'epd-roof', q: 'm=eur-pass-diesel&az=66&el=34&d=46&look=0,3,0&hour=12' },
  { name: 'epd-train', q: 'm=eur-pass-diesel@red,eur-coach@red,eur-bistro@red,eur-coach@red&view=fit&hour=11' },
  { name: 'epd-night', q: 'm=eur-pass-diesel@white,eur-coach@white&az=40&el=6&d=46&look=6,2.4,2&hour=22.6' },
  { name: 'nose-eur-shunter', q: 'm=eur-shunter&az=90&el=4&d=34&look=3,1.8,1&hour=10' },
  { name: 'nose-asia-electric', q: 'm=asia-electric&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'nose-asia-diesel', q: 'm=asia-diesel&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'nose-asia-express', q: 'm=asia-express&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'nose-asia-twin', q: 'm=asia-twin&az=90&el=4&d=34&look=3,1.8,1&hour=10' },
  { name: 'nose-ind-electric', q: 'm=ind-electric&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'nose-ind-diesel', q: 'm=ind-diesel&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'nose-sov-electric', q: 'm=sov-electric&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'nose-sov-diesel', q: 'm=sov-diesel&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'pd-front', q: 'm=sov-diesel&az=38&el=9&d=34&look=4,2.6,2&hour=14' },
  { name: 'pd-side', q: 'm=sov-diesel@blue&az=90&el=6&d=58&look=0,2.6,0&hour=12' },
  { name: 'pd-roof', q: 'm=sov-diesel@red&az=70&el=34&d=56&look=0,3,0&hour=12' },
  { name: 'pd-both', q: 'm=sov-diesel,sov-electric&az=64&el=9&d=92&look=0,2.6,2&hour=14' },
  { name: 'pd-train', q: 'm=sov-diesel,sov-baggage,sov-sleeper,sov-sleeper&view=fit&hour=11' },
  { name: 'pd-night', q: 'm=sov-diesel@grey,sov-sleeper&az=40&el=6&d=50&look=8,2.6,2&hour=22.6' },
  { name: 'nose-sov-dmu', q: 'm=sov-dmu-end@red&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'sd-front', q: 'm=sov-dmu-end@red,sov-emu-car@red&az=26&el=8&d=30&look=6,2.6,2&hour=10' },
  { name: 'sd-side', q: 'm=sov-dmu-end@blue&az=90&el=6&d=54&look=0,2.6,0&hour=12' },
  { name: 'sd-roof', q: 'm=sov-dmu-end@green&az=70&el=34&d=54&look=0,3,0&hour=12' },
  { name: 'sd-train', q: 'm=sov-dmu-end@red,sov-emu-motor@red,sov-emu-car@red,sov-emu-end@red~&view=fit&hour=11' },
  {
    name: 'sd-paints',
    q: 'm=sov-dmu-end@green,sov-dmu-end@red~,sov-dmu-end@blue,sov-dmu-end@grey~&az=70&el=8&d=130&look=0,2.8,2&hour=13',
  },
  { name: 'sd-night', q: 'm=sov-dmu-end@grey,sov-emu-car@grey&az=40&el=6&d=50&look=8,2.6,2&hour=22.6&doors=1' },
  { name: 'nose-asia-dmu', q: 'm=asia-dmu@cream&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'ad-front', q: 'm=asia-dmu,asia-commuter-car&az=26&el=8&d=30&look=6,2.2,2&hour=10' },
  { name: 'ad-side', q: 'm=asia-dmu@cream&az=90&el=6&d=54&look=0,2.4,0&hour=12' },
  { name: 'ad-roof', q: 'm=asia-dmu@vermilion&az=50&el=30&d=50&look=0,2.6,0&hour=12' },
  { name: 'ad-train', q: 'm=asia-dmu,asia-commuter-car,asia-commuter-car,asia-commuter-end~&view=fit&hour=11' },
  { name: 'ad-pair', q: 'm=asia-dmu@white,asia-dmu@cream~&az=34&el=8&d=60&look=4,2.2,2&hour=22.6&doors=1' },
  { name: 'dmu-face-asia', q: 'm=asia-dmu@cream&az=14&el=5&d=16&look=9,2.1,0&hour=10' },
  { name: 'dmu-face-asia-steel', q: 'm=asia-dmu&az=14&el=5&d=16&look=9,2.1,0&hour=10' },
  { name: 'dmu-face-eur', q: 'm=eur-dmu-end&az=16&el=5&d=17&look=9,2.1,0&hour=10' },
  { name: 'dmu-face-sov', q: 'm=sov-dmu-end&az=14&el=5&d=17&look=9,2.4,0&hour=10' },
  { name: 'nose-eur-dmu', q: 'm=eur-dmu-end&az=90&el=4&d=34&look=7,1.8,1&hour=10' },
  { name: 'ed-front', q: 'm=eur-dmu-end,eur-dmu-end~&az=26&el=8&d=30&look=6,2.2,2&hour=10' },
  { name: 'ed-side', q: 'm=eur-dmu-end@green&az=90&el=6&d=54&look=0,2.4,0&hour=12' },
  { name: 'ed-roof', q: 'm=eur-dmu-end@blue&az=50&el=30&d=54&look=0,2.6,0&hour=12' },
  { name: 'ed-train', q: 'm=eur-dmu-end,eur-dmu-end~&view=fit&hour=11&doors=1' },
  { name: 'ed-night', q: 'm=eur-dmu-end@yellow,eur-dmu-end@yellow~&az=36&el=7&d=60&look=6,2.2,2&hour=22.6' },
  { name: 'nose-sov-freight-electric', q: 'm=sov-freight-electric&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'nose-sov-freight-diesel', q: 'm=sov-freight-diesel&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'nose-sov-shunter', q: 'm=sov-shunter&az=90&el=4&d=34&look=5,1.8,1&hour=10' },
  { name: 'nose-am-road', q: 'm=am-road&az=90&el=4&d=34&look=8,1.8,1&hour=10' },
  { name: 'nose-am-streamliner', q: 'm=am-streamliner&az=90&el=4&d=34&look=6,1.8,1&hour=10' },
  { name: 'nose-am-switcher', q: 'm=am-switcher&az=90&el=4&d=34&look=5,1.8,1&hour=10' },
  { name: 'eur-nose-low', q: 'm=eur-electric@white,eur-diesel&az=40&el=3&d=26&look=5,1.6,1&hour=10' },
  { name: 'eur-train', q: 'm=eur-electric,eur-coach,eur-bistro,eur-couchette&az=72&el=8&d=150&look=6,3,2&hour=11' },
  { name: 'eur-control', q: 'm=eur-control@red,eur-double@red&az=36&el=8&d=32&look=22,2.8,2&hour=10' },
  { name: 'eur-round', q: 'm=eur-diesel@blue,eur-shunter@green&az=48&el=10&d=46&look=6,2.6,2&hour=10' },
  { name: 'eur-coach', q: 'm=eur-coach,eur-bistro&az=62&el=8&d=58&look=6,2.6,2&hour=14&doors=1' },
  { name: 'eur-pushpull', q: 'm=eur-control,eur-double,eur-electric~&az=52&el=9&d=84&look=6,2.8,2&hour=10' },
  {
    name: 'eur-night',
    q: 'm=eur-control,eur-double,eur-coach,eur-bistro&az=80&el=6&d=160&look=0,3,2&hour=22.6&doors=1',
  },
  {
    name: 'eur-wagons-a',
    q: 'm=eur-van,eur-open,eur-hopper@yellow,eur-tank&az=64&el=11&d=92&look=0,2.6,2&hour=14&doors=1',
  },
  {
    name: 'eur-wagons-b',
    q: 'm=eur-flat:c20x3,eur-flat:c40c20@brown,eur-flat:tanks@grey,eur-flat:swap@green&az=70&el=12&d=130&look=0,2.6,2&hour=14',
  },
  {
    name: 'eur-wagons-c',
    q: 'm=eur-coil@blue,eur-timber,eur-carrier@red&az=66&el=12&d=96&look=0,2.6,2&hour=14&doors=1',
  },
  // the North American theme: -g "am-"
  { name: 'am-locos', q: 'm=am-road,am-streamliner,am-switcher&az=60&el=10&d=110&look=0,2.8,2&hour=10' },
  { name: 'am-road', q: 'm=am-road@yellow,am-road@blue~&az=40&el=9&d=40&look=14,2.8,2&hour=10' },
  { name: 'am-streamliner', q: 'm=am-streamliner@silver&az=36&el=8&d=30&look=3,2.6,2&hour=10' },
  {
    name: 'am-train',
    q: 'm=am-streamliner,am-streamliner~,am-baggage,am-sleeper,am-diner,am-lounge,am-coach&az=74&el=8&d=250&look=40,3,2&hour=11',
  },
  { name: 'am-cars', q: 'm=am-baggage,am-lounge,am-coach&az=62&el=8&d=90&look=6,2.8,2&hour=14&doors=1' },
  {
    name: 'am-night',
    q: 'm=am-streamliner,am-baggage,am-sleeper,am-diner,am-lounge&az=80&el=6&d=190&look=0,3,2&hour=22.6&doors=1',
  },
  {
    name: 'am-freight-a',
    q: 'm=am-boxcar,am-hopper,am-gondola,am-tank&az=64&el=11&d=110&look=0,2.8,2&hour=14&doors=1',
  },
  {
    name: 'am-freight-b',
    q: 'm=am-well:c40c53,am-well:c53x2@blue,am-well:c20x2c40@yellow,am-well:none@grey&az=70&el=12&d=150&look=0,3,2&hour=14',
  },
  {
    name: 'am-freight-c',
    q: 'm=am-autorack,am-centerbeam,am-logs,am-caboose&az=66&el=12&d=140&look=0,3,2&hour=14',
  },
  { name: 'am-caboose', q: 'm=am-centerbeam:none@red,am-caboose&az=118&el=9&d=40&look=-20,2.6,2&hour=15' },
  {
    name: 'am-liveries',
    q: 'm=am-streamliner@blue,am-coach@blue,am-streamliner@green,am-coach@green,am-streamliner@tuscan,am-coach@tuscan,am-streamliner@orange,am-coach@orange&az=78&el=9&d=330&look=0,3,2&hour=13',
  },
  // infrastructure (stage 2.4): -g "infra-"
  { name: 'infra-catenary', q: 'm=none&i=group:catenary&az=62&el=14&d=420&look=0,5,0&hour=10' },
  { name: 'infra-catenary-a', q: 'm=eur-electric&i=cat-arm,cat-portal&az=48&el=10&d=120&look=-40,5,0&hour=10' },
  { name: 'infra-catenary-b', q: 'm=none&i=cat-fast,cat-lattice&az=48&el=10&d=120&look=-40,5,0&hour=10' },
  { name: 'infra-catenary-c', q: 'm=none&i=cat-tube,cat-headspan&az=48&el=10&d=130&look=-40,6,0&hour=10' },
  { name: 'infra-signals', q: 'm=none&i=group:signal&az=150&el=8&d=34&look=0,3.4,-5&hour=17&aspect=caution' },
  { name: 'infra-signals-night', q: 'm=none&i=group:signal&az=150&el=8&d=34&look=0,3.4,-5&hour=22.6&aspect=clear' },
  { name: 'infra-track', q: 'm=none&i=track-panel:*,track-buffer:*&az=70&el=24&d=120&look=0,1,-6&hour=11' },
  {
    name: 'infra-crossover',
    q: 'm=none&i=track-crossover,track-turnout:far&az=74&el=30&d=110&look=0,0,-2&hour=11&open=1',
  },
  { name: 'infra-points', q: 'm=none&i=track-crossover&az=58&el=22&d=40&look=-24,0.6,1&hour=11' },
  {
    name: 'infra-lineside',
    q: 'm=none&i=side-post:*,side-gradient,side-cabinet:*,side-pole&az=80&el=8&d=44&look=0,1.6,-5&hour=14',
  },
  { name: 'infra-fences', q: 'm=none&i=side-fence:*,side-pylon&az=70&el=10&d=170&look=0,5,-8&hour=14' },
  // stage 2.4, part 2: level crossings, bridges, tunnels
  { name: 'infra-cross-half', q: 'm=none&i=cross-half:*&az=64&el=16&d=70&look=0,1.5,1&hour=15' },
  { name: 'infra-cross-half-open', q: 'm=none&i=cross-half:*&az=64&el=16&d=70&look=0,1.5,1&hour=15&open=1' },
  { name: 'infra-cross-manned', q: 'm=none&i=cross-manned:*&az=62&el=18&d=86&look=0,1.5,0&hour=15' },
  { name: 'infra-cross-manned-open', q: 'm=none&i=cross-manned:*&az=62&el=18&d=86&look=0,1.5,0&hour=15&open=1' },
  { name: 'infra-cross-open', q: 'm=none&i=cross-open:*,cross-half:red&az=118&el=14&d=64&look=0,1.5,1&hour=11' },
  { name: 'infra-cross-night', q: 'm=none&i=cross-half:*,cross-manned:plates&az=66&el=14&d=84&look=0,1.5,1&hour=22.6' },
  {
    name: 'infra-cross-train',
    q: 'm=sov-electric,sov-sleeper&i=cross-manned:plates&az=58&el=12&d=60&look=6,2,1&hour=16',
  },
  {
    name: 'infra-bridge-truss',
    q: 'm=none&i=bridge-abutment,bridge-truss:warren,bridge-truss:parker@green,bridge-truss:arch@red,bridge-abutment:concrete~&az=66&el=9&d=420&look=0,2,0&hour=10',
  },
  {
    name: 'infra-bridge-truss-train',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner&i=bridge-abutment,bridge-truss:warren,bridge-truss:warren,bridge-abutment~&az=74&el=6&d=150&look=-20,4,2&hour=16',
  },
  {
    name: 'infra-bridge-deck',
    q: 'm=none&i=bridge-abutment,bridge-deck:truss,bridge-deck:truss@green,bridge-abutment~&az=68&el=4&d=330&look=0,-8,0&hour=10',
  },
  {
    name: 'infra-bridge-steelarch',
    q: 'm=none&i=bridge-abutment,bridge-deck:arch@red,bridge-deck:arch@red,bridge-abutment~&az=68&el=4&d=360&look=0,-12,0&hour=10',
  },
  {
    name: 'infra-bridge-girder',
    q: 'm=none&i=bridge-abutment:concrete,bridge-girder:deck,bridge-girder:deck,bridge-girder:through@black,bridge-girder:through@black,bridge-abutment:concrete~&az=64&el=7&d=200&look=0,-2,0&hour=10',
  },
  {
    name: 'infra-bridge-arch',
    q: 'm=none&i=bridge-abutment,bridge-arch:stone,bridge-arch:stone,bridge-arch:stone,bridge-arch:brick,bridge-arch:brick,bridge-arch:brick,bridge-abutment~&az=66&el=5&d=260&look=0,-6,0&hour=10&floor=grass',
  },
  {
    name: 'infra-bridge-viaduct',
    q: 'm=none&i=bridge-abutment:concrete,bridge-viaduct:box,bridge-viaduct:box,bridge-viaduct:beam,bridge-viaduct:beam,bridge-abutment:concrete~&az=64&el=6&d=270&look=0,-4,0&hour=10&floor=grass',
  },
  {
    name: 'infra-bridge-sea',
    q: 'm=none&i=bridge-sea:span,bridge-sea:span,bridge-sea:stayed,bridge-sea:span,bridge-sea:span&az=62&el=7&d=800&look=0,14,0&hour=17',
  },
  {
    name: 'infra-bridge-sea-train',
    q: 'm=asia-hs-end,asia-hs-car,asia-hs-panto,asia-hs-car,asia-hs-end~&i=bridge-sea:span,bridge-sea:stayed,bridge-sea:span&az=70&el=8&d=260&look=10,8,2&hour=18.5',
  },
  {
    name: 'infra-bridge-sea-night',
    q: 'm=none&i=bridge-sea:span,bridge-sea:span,bridge-sea:stayed,bridge-sea:span,bridge-sea:span&az=62&el=7&d=800&look=0,14,0&hour=22.6',
  },
  { name: 'infra-bridge-road', q: 'm=none&i=bridge-road:*&az=74&el=8&d=130&look=0,-2,0&hour=14&floor=grass&depth=6.5' },
  {
    name: 'infra-bridge-deep',
    q: 'm=none&i=bridge-abutment,bridge-arch:stone,bridge-arch:stone,bridge-arch:stone,bridge-arch:stone,bridge-abutment~&az=66&el=4&d=300&look=0,-14,0&hour=10&floor=grass&depth=34',
  },
  {
    name: 'infra-tunnel-portals',
    q: 'm=none&i=tunnel-portal:stone,tunnel-portal:brick&az=146&el=10&d=110&look=0,4,0&hour=17&gap=30',
  },
  {
    name: 'infra-tunnel-portals-b',
    q: 'm=none&i=tunnel-portal:concrete,tunnel-portal:box,tunnel-portal:hood&az=146&el=12&d=150&look=0,4,0&hour=17&gap=30',
  },
  {
    name: 'infra-tunnel-stone',
    q: 'm=sov-electric,sov-sleeper&i=tunnel-portal:stone,tunnel-lining:stone,tunnel-lining:stone&az=128&el=9&d=90&look=-40,4,0&hour=17',
  },
  {
    name: 'infra-tunnel-hood',
    q: 'm=none&i=tunnel-portal:hood,tunnel-lining:concrete,tunnel-lining:concrete&az=132&el=10&d=90&look=-50,4,0&hour=17',
  },
  {
    name: 'infra-tunnel-inside',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue&i=tunnel-lining:concrete,tunnel-lining:concrete,tunnel-lining:stone,tunnel-lining:box&az=84&el=8&d=120&look=10,3,0&hour=14',
  },
  // stage 2.4, part 3: the train ferry
  {
    name: 'infra-ferry-slip',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-96&i=ferry-slip,ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=62&el=12&d=230&look=-10,3,0&hour=10&open=1',
  },
  {
    name: 'infra-ferry-aboard',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-30&i=ferry-slip,ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=70&el=9&d=130&look=20,3,2&hour=10&open=1',
  },
  { name: 'infra-ferry-slip-up', q: 'm=none&i=ferry-slip,ferry-end:stern&az=58&el=14&d=110&look=42,4,0&hour=15' },
  {
    name: 'infra-ferry-sea',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-64&i=ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=76&el=7&d=300&look=0,3,2&hour=17',
  },
  {
    name: 'infra-ferry-sea-side',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-64&i=ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=90&el=5&d=160&look=10,4,2&hour=11',
  },
  {
    name: 'infra-ferry-bridge',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-64&i=ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=56&el=10&d=70&look=0,5,0&hour=15',
  },
  {
    name: 'infra-ferry-bow',
    q: 'm=none&i=ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=24&el=9&d=120&look=70,3,0&hour=10',
  },
  {
    name: 'infra-ferry-night',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-64&i=ferry-end:stern,ferry-deck,ferry-deck:open,ferry-bridge,ferry-deck:open,ferry-deck,ferry-end:bow&az=76&el=7&d=300&look=0,3,2&hour=22.6',
  },
  {
    name: 'infra-ferry-liveries',
    q: 'm=none&i=ferry-end:stern@blue,ferry-bridge@blue,ferry-end:bow@blue,ferry-end:stern@white,ferry-bridge@white,ferry-end:bow@white,ferry-end:stern@green,ferry-bridge@green,ferry-end:bow@green,ferry-end:stern@red,ferry-bridge@red,ferry-end:bow@red&az=70&el=8&d=560&look=0,3,0&hour=13&gap=20',
  },
  // stage 2.5, part 1: the ten styles' stations of a town
  {
    name: 'station-small-1',
    q: 'm=none&i=station-small:russian,station-small:northern&az=74&el=11&d=150&look=0,4,-4&hour=11&gap=6',
  },
  {
    name: 'station-small-2',
    q: 'm=none&i=station-small:mediterranean,station-small:american&az=74&el=11&d=150&look=0,4,-4&hour=11&gap=6',
  },
  {
    name: 'station-small-3',
    q: 'm=none&i=station-small:latin,station-small:chinese&az=74&el=11&d=150&look=0,4,-4&hour=11&gap=6',
  },
  {
    name: 'station-small-4',
    q: 'm=none&i=station-small:japanese,station-small:indian&az=74&el=11&d=150&look=0,4,-4&hour=11&gap=6',
  },
  {
    name: 'station-small-5',
    q: 'm=none&i=station-small:arabian,station-small:african&az=74&el=11&d=150&look=0,4,-4&hour=11&gap=6',
  },
  {
    name: 'station-small-train',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue&mx=-40&i=station-platform:russian,station-small:russian,station-platform:russian&az=66&el=9&d=110&look=0,3,0&hour=16',
  },
  {
    name: 'station-small-euro',
    q: 'm=eur-electric,eur-coach,eur-coach&mx=-40&i=station-platform:northern,station-small:northern,station-platform:northern&az=112&el=9&d=110&look=0,3,0&hour=10',
  },
  {
    name: 'station-small-night',
    q: 'm=none&i=station-small:japanese,station-small:indian,station-small:chinese&az=76&el=10&d=210&look=0,4,-4&hour=22.6&gap=6',
  },
  { name: 'station-small-close', q: 'm=none&i=station-small:arabian&az=62&el=12&d=62&look=-2,4,-10&hour=10' },
  {
    name: 'station-small-high',
    q: 'm=none&i=station-small:mediterranean,station-small:african&az=80&el=34&d=170&look=0,2,-6&hour=14&gap=6',
  },
  // stage 2.5, part 2: the ten styles' stations of a city
  {
    name: 'station-city-russian',
    q: 'm=none&i=station-cross:russian,station-city:russian,.station-people:russian,station-wide:russian,.station-people:russian&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-northern',
    q: 'm=none&i=station-cross:northern,station-city:northern,.station-people:northern,station-wide:northern,.station-people:northern&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-mediterranean',
    q: 'm=none&i=station-cross:mediterranean,station-city:mediterranean,.station-people:mediterranean,station-wide:mediterranean,.station-people:mediterranean&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-american',
    q: 'm=none&i=station-cross:american,station-city:american,.station-people:american,station-wide:american,.station-people:american&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-latin',
    q: 'm=none&i=station-cross:latin,station-city:latin,.station-people:latin,station-wide:latin,.station-people:latin&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-chinese',
    q: 'm=none&i=station-cross:chinese,station-city:chinese,.station-people:chinese,station-wide:chinese,.station-people:chinese&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-japanese',
    q: 'm=none&i=station-cross:japanese,station-city:japanese,.station-people:japanese,station-wide:japanese,.station-people:japanese&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-indian',
    q: 'm=none&i=station-cross:indian,station-city:indian,.station-people:indian,station-wide:indian,.station-people:indian&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-arabian',
    q: 'm=none&i=station-cross:arabian,station-city:arabian,.station-people:arabian,station-wide:arabian,.station-people:arabian&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-african',
    q: 'm=none&i=station-cross:african,station-city:african,.station-people:african,station-wide:african,.station-people:african&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-train',
    q: 'm=eur-electric,eur-coach,eur-coach,eur-coach&mx=-50&i=station-cross:northern,.station-people:northern,station-city:northern,.station-people:northern,station-wide:northern&az=64&el=8&d=130&look=0,3,0&hour=16',
  },
  {
    name: 'station-city-high',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper&mx=-40&i=station-cross:russian,.station-people:russian,station-city:russian,.station-people:russian,station-wide:russian&az=84&el=38&d=230&look=0,2,-10&hour=14',
  },
  {
    name: 'station-city-night',
    q: 'm=none&i=station-cross:indian,station-city:indian,.station-people:indian,station-wide:indian&az=72&el=13&d=190&look=10,5,-14&hour=22.6',
  },
  {
    name: 'station-city-cross',
    q: 'm=none&i=station-cross:russian,station-cross:chinese,station-cross:japanese,station-cross:northern,station-cross:american&az=60&el=18&d=170&look=0,3,-12&hour=14&gap=0',
  },
  {
    name: 'station-city-people',
    q: 'm=none&i=station-wide:mediterranean,.station-people:mediterranean&az=66&el=10&d=42&look=0,2.4,0&hour=15',
  },
  // stage 2.5, part 3: the great stations
  {
    name: 'station-big-russian',
    q: 'm=none&i=station-big-hall:russian,station-big:russian,station-big-hall:russian&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-northern',
    q: 'm=none&i=station-big-hall:northern,station-big:northern,station-big-hall:northern&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-mediterranean',
    q: 'm=none&i=station-big-hall:mediterranean,station-big:mediterranean,station-big-hall:mediterranean&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-american',
    q: 'm=none&i=station-big-hall:american,station-big:american,station-big-hall:american&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-latin',
    q: 'm=none&i=station-big-hall:latin,station-big:latin,station-big-hall:latin&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-chinese',
    q: 'm=none&i=station-big-hall:chinese,station-big:chinese,station-big-hall:chinese&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-japanese',
    q: 'm=none&i=station-big-hall:japanese,station-big:japanese,station-big-hall:japanese&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-indian',
    q: 'm=none&i=station-big-hall:indian,station-big:indian,station-big-hall:indian&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-arabian',
    q: 'm=none&i=station-big-hall:arabian,station-big:arabian,station-big-hall:arabian&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-big-african',
    q: 'm=none&i=station-big-hall:african,station-big:african,station-big-hall:african&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-hub-russian',
    q: 'm=none&i=station-hub-hall:russian,station-hub:russian,station-hub-hall:russian&az=62&el=18&d=460&look=0,8,-44&hour=11',
  },
  {
    name: 'station-hub-chinese',
    q: 'm=none&i=station-hub-hall:chinese,station-hub:chinese,station-hub-hall:chinese&az=62&el=18&d=460&look=0,8,-44&hour=11',
  },
  {
    name: 'station-hub-arabian',
    q: 'm=none&i=station-hub-hall:arabian,station-hub:arabian,station-hub-hall:arabian&az=62&el=18&d=460&look=0,8,-44&hour=11',
  },
  {
    name: 'station-hub-indian',
    q: 'm=none&i=station-hub-hall:indian,station-hub:indian,station-hub-hall:indian&az=62&el=18&d=460&look=0,8,-44&hour=11',
  },
  {
    name: 'station-big-train',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper@blue,sov-diner,sov-sleeper&mx=-70&i=station-big-hall:russian,.station-people:russian,station-big:russian,station-big-hall:russian,.station-people:russian&az=80&el=7&d=190&look=-10,6,0&hour=16',
  },
  {
    name: 'station-big-back',
    q: 'm=none&i=station-big:northern,station-big:indian&az=-66&el=14&d=330&look=0,10,-60&hour=11&gap=20',
  },
  {
    name: 'station-big-night',
    q: 'm=none&i=station-big-hall:latin,station-big:latin,station-big-hall:latin&az=64&el=12&d=330&look=0,8,-30&hour=22.6',
  },
  {
    name: 'station-big-high',
    q: 'm=eur-electric,eur-coach,eur-coach,eur-coach&mx=-50&i=station-big-hall:northern,station-big:northern,station-big-hall:northern&az=86&el=40&d=330&look=0,2,-24&hour=14',
  },
  // what towns are built of: -g "town-"
  {
    name: 'town-russian-low',
    q: 'm=none&i=town-russian:house-a@a,town-russian:house-a@b,town-russian:house-b@c,town-russian:house-b@d,town-russian:house-c@a,town-russian:house-c@b,town-russian:shop@c,town-russian:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-russian-high',
    q: 'm=none&i=town-russian:block-low@a,town-russian:block-mid@b,town-russian:block-high@c,town-russian:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-northern-low',
    q: 'm=none&i=town-northern:house-a@a,town-northern:house-a@b,town-northern:house-b@c,town-northern:house-b@d,town-northern:house-c@a,town-northern:house-c@b,town-northern:shop@c,town-northern:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-northern-high',
    q: 'm=none&i=town-northern:block-low@a,town-northern:block-mid@b,town-northern:block-high@c,town-northern:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-mediterranean-low',
    q: 'm=none&i=town-mediterranean:house-a@a,town-mediterranean:house-a@b,town-mediterranean:house-b@c,town-mediterranean:house-b@d,town-mediterranean:house-c@a,town-mediterranean:house-c@b,town-mediterranean:shop@c,town-mediterranean:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-mediterranean-high',
    q: 'm=none&i=town-mediterranean:block-low@a,town-mediterranean:block-mid@b,town-mediterranean:block-high@c,town-mediterranean:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-american-low',
    q: 'm=none&i=town-american:house-a@a,town-american:house-a@b,town-american:house-b@c,town-american:house-b@d,town-american:house-c@a,town-american:house-c@b,town-american:shop@c,town-american:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-american-high',
    q: 'm=none&i=town-american:block-low@a,town-american:block-mid@b,town-american:block-high@c,town-american:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-latin-low',
    q: 'm=none&i=town-latin:house-a@a,town-latin:house-a@b,town-latin:house-b@c,town-latin:house-b@d,town-latin:house-c@a,town-latin:house-c@b,town-latin:shop@c,town-latin:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-latin-high',
    q: 'm=none&i=town-latin:block-low@a,town-latin:block-mid@b,town-latin:block-high@c,town-latin:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-chinese-low',
    q: 'm=none&i=town-chinese:house-a@a,town-chinese:house-a@b,town-chinese:house-b@c,town-chinese:house-b@d,town-chinese:house-c@a,town-chinese:house-c@b,town-chinese:shop@c,town-chinese:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-chinese-high',
    q: 'm=none&i=town-chinese:block-low@a,town-chinese:block-mid@b,town-chinese:block-high@c,town-chinese:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-japanese-low',
    q: 'm=none&i=town-japanese:house-a@a,town-japanese:house-a@b,town-japanese:house-b@c,town-japanese:house-b@d,town-japanese:house-c@a,town-japanese:house-c@b,town-japanese:shop@c,town-japanese:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-japanese-high',
    q: 'm=none&i=town-japanese:block-low@a,town-japanese:block-mid@b,town-japanese:block-high@c,town-japanese:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-indian-low',
    q: 'm=none&i=town-indian:house-a@a,town-indian:house-a@b,town-indian:house-b@c,town-indian:house-b@d,town-indian:house-c@a,town-indian:house-c@b,town-indian:shop@c,town-indian:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-indian-high',
    q: 'm=none&i=town-indian:block-low@a,town-indian:block-mid@b,town-indian:block-high@c,town-indian:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-arabian-low',
    q: 'm=none&i=town-arabian:house-a@a,town-arabian:house-a@b,town-arabian:house-b@c,town-arabian:house-b@d,town-arabian:house-c@a,town-arabian:house-c@b,town-arabian:shop@c,town-arabian:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-arabian-high',
    q: 'm=none&i=town-arabian:block-low@a,town-arabian:block-mid@b,town-arabian:block-high@c,town-arabian:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-african-low',
    q: 'm=none&i=town-african:house-a@a,town-african:house-a@b,town-african:house-b@c,town-african:house-b@d,town-african:house-c@a,town-african:house-c@b,town-african:shop@c,town-african:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-african-high',
    q: 'm=none&i=town-african:block-low@a,town-african:block-mid@b,town-african:block-high@c,town-african:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-brazilian-low',
    q: 'm=none&i=town-brazilian:house-a@a,town-brazilian:house-a@b,town-brazilian:house-b@c,town-brazilian:house-b@d,town-brazilian:house-c@a,town-brazilian:house-c@b,town-brazilian:shop@c,town-brazilian:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-brazilian-high',
    q: 'm=none&i=town-brazilian:block-low@a,town-brazilian:block-mid@b,town-brazilian:block-high@c,town-brazilian:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-brazilian-hill',
    q: 'm=none&i=town-brazilian:hill@a,town-brazilian:hill-b@b,town-brazilian:hill@c,town-brazilian:hill@d&az=80&el=10&d=150&look=0,7,-20&hour=14&gap=0',
  },
  {
    name: 'town-brazilian-close',
    q: 'm=none&i=town-brazilian:house-b@c,town-brazilian:shop@b,town-brazilian:landmark@a&az=74&el=8&d=85&look=2,8,-16&hour=14&gap=4',
  },
  {
    name: 'town-brazilian-flats',
    q: 'm=none&i=town-brazilian:block-low@c,town-brazilian:block-mid@b,town-brazilian:block-high@a,town-brazilian:point-b@d,town-brazilian:point-c@b&az=70&el=10&d=260&look=0,24,-16&hour=14&gap=4',
  },
  {
    name: 'town-brazilian-night',
    q: 'm=none&i=town-brazilian:house-b@c,town-brazilian:hill@b,town-brazilian:block-mid@d,town-brazilian:block-high@a,town-brazilian:landmark@a&az=70&el=10&d=240&look=0,18,-16&hour=22.6&gap=6',
  },
  {
    name: 'station-small-brazilian',
    q: 'm=none&i=station-small:brazilian,station-platform:brazilian&az=74&el=11&d=90&look=-8,5,-6&hour=11',
  },
  {
    name: 'station-city-brazilian',
    q: 'm=none&i=station-cross:brazilian,station-city:brazilian,.station-people:brazilian,station-wide:brazilian,.station-people:brazilian&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-big-brazilian',
    q: 'm=none&i=station-big-hall:brazilian,station-big:brazilian,station-big-hall:brazilian&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-hub-brazilian',
    q: 'm=none&i=station-hub-hall:brazilian,station-hub:brazilian,station-hub-hall:brazilian&az=62&el=18&d=460&look=0,8,-44&hour=22.4',
  },
  {
    name: 'town-landmarks-a',
    q: 'm=none&i=town-russian:landmark@c,town-northern:landmark@a,town-mediterranean:landmark@b,town-american:landmark@a,town-latin:landmark@b&az=70&el=10&d=200&look=0,12,-16&hour=11&gap=8',
  },
  {
    name: 'town-landmarks-b',
    q: 'm=none&i=town-chinese:landmark@a,town-japanese:landmark@a,town-indian:landmark@b,town-arabian:landmark@a,town-african:landmark@b&az=70&el=10&d=200&look=0,12,-16&hour=11&gap=8',
  },
  {
    name: 'town-night',
    q: 'm=none&i=town-russian:block-mid,town-chinese:block-high,town-american:tower,town-northern:house-c,town-latin:shop&az=66&el=10&d=300&look=0,20,-16&hour=22.6&gap=6',
  },
  // Central Asia: -g turan
  {
    name: 'town-turan-low',
    q: 'm=none&i=town-turan:house-a@a,town-turan:house-a@b,town-turan:house-b@c,town-turan:house-b@a,town-turan:house-c@b,town-turan:house-c@d,town-turan:shop@b,town-turan:landmark@a&az=70&el=12&d=190&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-turan-houses',
    q: 'm=none&i=town-turan:house-a@b,town-turan:house-b@a,town-turan:house-c@a&az=76&el=14&d=62&look=0,2.5,-16&hour=11&gap=3',
  },
  {
    name: 'town-turan-shop',
    q: 'm=none&i=town-turan:shop@b,town-turan:landmark@a&az=74&el=12&d=78&look=0,7,-18&hour=11&gap=6',
  },
  {
    name: 'town-turan-high',
    q: 'm=none&i=town-turan:block-low@b,town-turan:block-mid@c,town-turan:block-high@a,town-turan:tower@a&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-turan-blocks',
    q: 'm=none&i=town-turan:block-low@b,town-turan:block-mid@c,town-turan:block-high@a&az=66&el=9&d=200&look=0,17,-16&hour=15&gap=8',
  },
  {
    name: 'town-turan-night',
    q: 'm=none&i=town-turan:house-a@b,town-turan:shop@b,town-turan:landmark@a,town-turan:block-low@b,town-turan:block-high@a&az=70&el=10&d=210&look=0,14,-16&hour=22.6&gap=6',
  },
  {
    name: 'station-small-turan',
    q: 'm=none&i=station-platform:turan,station-small:turan,.station-people:turan,station-platform:turan&az=72&el=11&d=92&look=0,4,-4&hour=11',
  },
  {
    name: 'station-city-turan',
    q: 'm=none&i=station-cross:turan,station-city:turan,.station-people:turan,station-wide:turan,.station-people:turan&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-big-turan',
    q: 'm=none&i=station-big-hall:turan,station-big:turan,station-big-hall:turan&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  {
    name: 'station-hub-turan',
    q: 'm=none&i=station-hub-hall:turan,station-hub:turan,station-hub-hall:turan&az=70&el=14&d=380&look=0,10,-50&hour=16',
  },
  {
    name: 'station-big-turan-night',
    q: 'm=none&i=station-big-hall:turan,station-big:turan,station-big-hall:turan&az=74&el=12&d=240&look=0,10,-34&hour=22.5',
  },
  {
    name: 'city-turan-village',
    q: 'm=none&city=turan:village&s=-300,300&az=70&el=14&d=420&look=0,4,-50&hour=14',
  },
  {
    name: 'city-turan-town',
    q: 'm=none&city=turan:town&s=-300,300&az=70&el=16&d=520&look=0,6,-70&hour=14',
  },
  {
    name: 'city-turan-city',
    q: 'm=none&city=turan:city&s=-400,400&az=66&el=20&d=760&look=0,6,-120&hour=14',
  },
  {
    name: 'city-turan-big',
    q: 'm=none&city=turan:big&s=-500,500&az=64&el=22&d=1100&look=0,10,-200&hour=14',
  },
  {
    name: 'city-turan-night',
    q: 'm=none&city=turan:big&s=-400,400&az=68&el=14&d=700&look=0,10,-120&hour=22.5',
  },
  {
    name: 'city-turan-street',
    q: 'm=none&city=turan:town&s=500,900&az=72&el=11&d=150&look=700,4,-40&hour=14',
  },
  {
    name: 'cam-turan-suburb',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=turan:city&s=1300,1900&view=cruise&hour=13&mx=1600&look=1600,12,0',
  },
  {
    name: 'cam-turan-city',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=turan:city&s=300,900&view=cruise&hour=13&mx=600&look=600,12,0',
  },
  {
    name: 'field-cotton',
    q: 'm=none&i=field:cotton,field:wheat,field:cotton&az=84&el=9&d=130&look=0,3,-20&hour=15&gap=4',
  },
  // South-East Asia's style: -g tropical
  {
    name: 'town-tropical-low',
    q: 'm=none&i=town-tropical:house-a@a,town-tropical:house-a@b,town-tropical:house-b@c,town-tropical:house-b@d,town-tropical:house-c@a,town-tropical:house-c@b,town-tropical:shop@c,town-tropical:landmark@a&az=70&el=12&d=170&look=0,5,-16&hour=11&gap=2',
  },
  {
    name: 'town-tropical-high',
    q: 'm=none&i=town-tropical:block-low@a,town-tropical:block-mid@b,town-tropical:block-high@c,town-tropical:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
  },
  {
    name: 'town-tropical-huts',
    q: 'm=none&i=town-tropical:house-a@b,town-tropical:house-b@c&az=62&el=11&d=62&look=0,3,-12&hour=10&gap=3',
  },
  {
    name: 'town-tropical-tubes',
    q: 'm=none&i=town-tropical:house-c@b,town-tropical:shop@a&az=66&el=10&d=88&look=0,7,-14&hour=10&gap=3',
  },
  { name: 'town-tropical-temple', q: 'm=none&i=town-tropical:landmark@a&az=64&el=10&d=92&look=0,11,-16&hour=10' },
  {
    name: 'town-tropical-flats',
    q: 'm=none&i=town-tropical:block-low@c,town-tropical:block-mid@a&az=68&el=8&d=150&look=0,12,-16&hour=10&gap=4',
  },
  {
    name: 'town-tropical-night',
    q: 'm=none&i=town-tropical:house-a@a,town-tropical:house-c@a,town-tropical:shop@c,town-tropical:landmark@a,town-tropical:block-low@b&az=70&el=10&d=190&look=0,8,-16&hour=22.6&gap=3',
  },
  { name: 'station-small-tropical', q: 'm=none&i=station-small:tropical&az=74&el=10&d=100&look=0,4,-6&hour=11' },
  {
    name: 'station-city-tropical',
    q: 'm=none&i=station-cross:tropical,station-city:tropical,.station-people:tropical,station-wide:tropical,.station-people:tropical&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
  },
  {
    name: 'station-city-tropical-roof',
    q: 'm=none&i=station-city:tropical,station-wide:tropical,.station-people:tropical&az=64&el=12&d=130&look=20,4,-10&hour=11',
  },
  {
    name: 'station-big-tropical',
    q: 'm=none&i=station-big-hall:tropical,station-big:tropical,station-big-hall:tropical&az=64&el=16&d=330&look=0,8,-30&hour=11',
  },
  { name: 'station-hub-tropical-night', q: 'm=none&i=station-hub:tropical&az=72&el=14&d=330&look=0,8,-40&hour=22.6' },
  { name: 'city-tropical', q: 'm=none&city=tropical:city&s=-400,400&az=66&el=20&d=760&look=0,6,-120&hour=14' },
  { name: 'city-tropical-low', q: 'm=none&city=tropical:city&s=-400,600&az=86&el=5&d=300&look=330,14,-30&hour=10' },
  {
    name: 'city-tropical-suburb',
    q: 'm=none&city=tropical:city&s=1200,1800&az=68&el=18&d=420&look=1500,5,-60&hour=14',
  },
  { name: 'city-tropical-town', q: 'm=none&city=tropical:town&s=-300,400&az=66&el=14&d=330&look=230,6,-50&hour=10' },
  {
    name: 'city-tropical-village',
    q: 'm=none&city=tropical:village&s=-300,300&az=70&el=13&d=280&look=0,4,-45&hour=10',
  },
  {
    name: 'city-tropical-night',
    q: 'm=none&city=tropical:city&s=-400,600&az=74&el=10&d=420&look=300,10,-70&hour=22.5',
  },
  {
    name: 'fauna-buffalo',
    q: 'm=none&i=animal-buffalo:*,animal-cow@brown&az=65&el=10&d=22&look=0,1,-12&hour=14&gap=1.2',
  },
  // the railway places: -g "place-"
  { name: 'place-hump', q: 'm=none&i=yard-hump:8,yard-tracks:8,yard-tracks:8&az=66&el=20&d=300&look=10,2,-22&hour=11' },
  {
    name: 'place-yard',
    q: 'm=none&i=yard-throat:in-8,yard-tracks:8,yard-tracks:8,depot-shed:shed,depot-fuel,freight-container&az=62&el=24&d=480&look=0,2,-22&hour=11',
  },
  { name: 'place-yard-throat', q: 'm=none&i=yard-throat:in-8,yard-tracks:8&az=70&el=16&d=220&look=-20,2,-14&hour=15' },
  {
    name: 'place-yard-whole',
    q: 'm=none&i=yard-throat:in-8,yard-tracks:8,yard-throat:neck-8,yard-hump:8,yard-tracks:8,yard-throat:out-8&az=50&el=30&d=900&look=0,2,-22&hour=11',
  },
  { name: 'place-yard-round', q: 'm=none&i=yard-throat:in-8,depot-shed:round&az=66&el=24&d=330&look=20,2,-26&hour=11' },
  {
    name: 'place-yard-4',
    q: 'm=none&i=yard-throat:in-4,yard-tracks:4,yard-tracks:4&az=64&el=22&d=260&look=10,2,-14&hour=11',
  },
  {
    name: 'place-yard-16',
    q: 'm=none&i=yard-throat:in-16,yard-tracks:16,yard-throat:neck-16,yard-hump:16,yard-tracks:16,depot-shed:plaster&az=48&el=32&d=1100&look=0,2,-40&hour=11',
  },
  {
    name: 'place-yard-12',
    q: 'm=none&i=yard-hump:12,yard-tracks:12,depot-shed:round&az=60&el=30&d=520&look=40,2,-34&hour=11',
  },
  {
    name: 'place-yard-ends',
    q: 'm=none&i=yard-tracks:8,depot-shed:timber,depot-fuel&az=58&el=20&d=170&look=20,2,-22&hour=15',
  },
  { name: 'place-yard-stops', q: 'm=none&i=yard-tracks:4&stop=striped&az=62&el=14&d=45&look=22,1,-18&hour=13' },
  { name: 'place-stops', q: 'm=none&i=track-buffer:*&az=60&el=14&d=26&look=0,1.2,-6&hour=13' },
  { name: 'place-track-close', q: 'm=none&i=yard-tracks:8,yard-tracks:8&az=80&el=9&d=60&look=0,1,-8&hour=16' },
  { name: 'city-village', q: 'm=none&city=russian:village&s=-300,300&az=70&el=14&d=420&look=0,4,-50&hour=14' },
  { name: 'city-town-centre', q: 'm=none&city=northern:town&s=-300,300&az=70&el=16&d=520&look=0,6,-70&hour=14' },
  { name: 'city-town-low', q: 'city=northern:town&s=-300,300&m=eur-electric&az=86&el=5&d=260&look=0,8,-30&hour=14' },
  { name: 'city-city-centre', q: 'm=none&city=russian:city&s=-400,400&az=66&el=20&d=760&look=0,6,-120&hour=14' },
  { name: 'city-big-centre', q: 'm=none&city=american:big&s=-500,500&az=64&el=22&d=1100&look=0,10,-200&hour=14' },
  { name: 'city-metropolis', q: 'm=none&city=chinese:metropolis&s=-600,600&az=60&el=24&d=1500&look=0,10,-260&hour=14' },
  {
    name: 'city-metropolis-low',
    q: 'm=none&city=chinese:metropolis&s=-600,600&az=84&el=6&d=420&look=0,30,-60&hour=14',
  },
  { name: 'city-suburb', q: 'm=none&city=japanese:city&s=1200,1800&az=68&el=18&d=620&look=1500,5,-80&hour=14' },
  { name: 'city-edge', q: 'm=none&city=indian:city&s=2400,3000&az=70&el=16&d=520&look=2700,4,-50&hour=14' },
  { name: 'city-night', q: 'm=none&city=russian:big&s=-400,400&az=68&el=14&d=700&look=0,10,-120&hour=22.5' },
  { name: 'city-street', q: 'm=none&city=mediterranean:town&s=-100,200&az=60&el=10&d=120&look=60,4,-34&hour=14' },
  { name: 'city-brazilian-big', q: 'm=none&city=brazilian:big&s=-500,500&az=64&el=22&d=1100&look=0,10,-200&hour=14' },
  { name: 'city-brazilian-low', q: 'm=none&city=brazilian:big&s=-800,800&az=86&el=6&d=330&look=0,30,-60&hour=14' },
  {
    name: 'city-brazilian-city',
    q: 'm=none&city=brazilian:city&s=500,1500&az=68&el=16&d=700&look=1000,10,-140&hour=14',
  },
  { name: 'city-brazilian-town', q: 'm=none&city=brazilian:town&s=-400,400&az=70&el=15&d=560&look=0,8,-90&hour=14' },
  {
    name: 'city-brazilian-village',
    q: 'm=none&city=brazilian:village&s=-300,300&az=70&el=12&d=300&look=0,4,-50&hour=14',
  },
  {
    name: 'city-brazilian-night',
    q: 'm=none&city=brazilian:big&s=-400,400&az=72&el=11&d=620&look=0,20,-120&hour=22.5',
  },
  { name: 'city-brazilian-street', q: 'm=none&city=brazilian:town&s=-100,200&az=62&el=11&d=110&look=60,4,-34&hour=14' },
  { name: 'flora-trees', q: 'm=none&i=group:flora&az=75&el=8&d=70&look=0,5,-14&hour=14&gap=2' },
  {
    name: 'flora-trees-b',
    q: 'm=none&i=tree-spruce:b,tree-pine:b,tree-birch:b,tree-oak:b@autumn,tree-oak:a@blossom,tree-poplar:b,tree-cypress:b,tree-palm:b,tree-acacia:b,tree-bamboo:b&az=80&el=8&d=60&look=0,6,-14&hour=16&gap=2',
  },
  {
    name: 'cam-village',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=russian:village&s=-300,300&view=cruise&hour=13',
  },
  {
    name: 'cam-village-b',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=russian:village&s=-300,300&view=cruise&mx=-60&hour=18.5',
  },
  {
    name: 'cam-suburb',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=russian:city&s=1300,1900&view=cruise&hour=13&mx=1600&look=1600,12,0',
  },
  {
    name: 'cam-town',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=northern:town&s=-400,400&view=cruise&hour=13&mx=-40',
  },
  {
    name: 'road-cars',
    q: 'm=none&i=car-sedan,car-hatch,car-wagon,car-suv,car-pickup,car-van,car-minibus,car-bus,car-truck,car-tractor,car-rickshaw&az=62&el=10&d=62&look=0,1.2,-12&hour=14&gap=1.5',
  },
  {
    name: 'road-cars-night',
    q: 'm=none&i=car-sedan,car-suv,car-bus,car-truck,car-rickshaw&az=40&el=10&d=46&look=0,1.5,-12&hour=22.5&gap=2',
  },
  { name: 'road-street', q: 'm=none&city=russian:city&s=600,1000&az=66&el=22&d=300&look=800,3,-80&hour=14' },
  {
    name: 'works-factories',
    q: 'm=none&i=works-factory:*,works-warehouse:*&az=68&el=14&d=330&look=0,12,-40&hour=14&gap=8',
  },
  {
    name: 'works-power',
    q: 'm=none&i=works-factory:power,works-cooling,works-cooling,works-chimney:*&az=60&el=10&d=420&look=20,30,-40&hour=16&gap=10',
  },
  {
    name: 'works-moving',
    q: 'm=none&i=works-turbine,works-turbine,works-pumpjack,works-pumpjack,port-crane&az=70&el=8&d=260&look=0,30,-30&hour=11&gap=30',
  },
  {
    name: 'works-pumpjack',
    q: 'm=none&i=works-pumpjack,port-crane@yellow&az=55&el=10&d=70&look=4,8,-30&hour=11&gap=12',
  },
  {
    name: 'water-boats',
    q: 'm=none&i=boat-barge:tug,boat-barge:coal,boat-small:*,boat-fishing,port-quay:*&az=70&el=14&d=190&look=0,3,-30&hour=14&gap=6',
  },
  {
    name: 'water-ship',
    q: 'm=none&i=boat-ship,boat-fishing@red,boat-small:sail&az=62&el=10&d=170&look=0,6,-30&hour=17&gap=8',
  },
  { name: 'city-works', q: 'm=none&city=russian:city&s=2300,2900&az=66&el=18&d=560&look=2600,6,-120&hour=14' },
  {
    name: 'fauna-farm',
    q: 'm=none&i=animal-cow:*,animal-horse:*,animal-sheep:*,animal-goat:*&az=65&el=10&d=26&look=0,1,-12&hour=14&gap=1.2',
  },
  {
    name: 'fauna-wild',
    q: 'm=none&i=animal-camel:*,animal-deer,animal-reindeer,animal-kangaroo:*,animal-elephant:*&az=65&el=10&d=40&look=0,1.6,-12&hour=14&gap=1.5',
  },
  {
    name: 'fauna-walk',
    q: 'm=none&i=animal-horse@grey,animal-cow@black,animal-elephant,bird-flock&walk=1&az=80&el=8&d=44&look=0,1.6,-12&hour=17&gap=2',
  },
  {
    name: 'sky-things',
    q: 'm=none&i=sky-airliner,sky-helicopter,sky-balloon,sky-balloon@blue&az=62&el=10&d=120&look=0,10,-40&hour=14&gap=6',
  },
  {
    name: 'flora-seasons',
    q: 'm=none&i=tree-birch:a@autumn,tree-oak:b@autumn,tree-poplar:b@autumn,tree-birch:bare,tree-oak:bare,tree-poplar:bare,tree-spruce:b@snow,tree-pine:a@snow,tree-shrub:b@snow&az=80&el=8&d=62&look=0,6,-14&hour=13&gap=2',
  },
  { name: 'flora-fields', q: 'm=none&i=field:*&az=70&el=13&d=330&look=0,2,-30&hour=15&gap=0' },
  {
    name: 'flora-fields-low',
    q: 'i=field:vineyard,field:maize,field:wheat,field:paddy,field:hay&m=eur-electric&az=84&el=5&d=170&look=0,6,-10&hour=16&gap=0',
  },
  {
    name: 'cam-village-autumn',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=russian:village&s=-300,300&season=autumn&view=cruise&hour=15',
  },
  {
    name: 'cam-village-winter',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper,sov-diner,sov-compartment,sov-compartment,sov-baggage&city=russian:village&s=-300,300&season=winter&view=cruise&hour=13',
  },
  {
    name: 'cam-suburb-spring',
    q: 'm=none&city=japanese:city&s=1300,1900&season=spring&az=68&el=18&d=520&look=1600,5,-80&hour=11',
  },
  {
    name: 'city-winter',
    q: 'm=none&city=russian:city&s=600,1000&season=winter&az=66&el=22&d=300&look=800,3,-80&hour=13',
  },
  { name: 'place-hump-low', q: 'm=none&i=yard-hump:8,yard-tracks:8&az=84&el=6&d=230&look=-10,6,-10&hour=16' },
  { name: 'place-hump-night', q: 'm=none&i=yard-hump:8,yard-tracks:8&az=70&el=16&d=260&look=10,6,-20&hour=22.6' },
  {
    name: 'place-depot-looks',
    q: 'm=none&i=depot-shed:shed,depot-shed:plaster,depot-shed:timber,depot-shed:modern&az=60&el=16&d=420&look=0,6,-22&hour=10&gap=0',
  },
  { name: 'place-depot-modern', q: 'm=none&i=depot-shed:modern&az=40&el=12&d=150&look=-6,6,-22&hour=15' },
  { name: 'place-border-gate', q: 'm=none&i=border-post:gate@de-nl&az=62&el=14&d=230&look=0,5,-10&hour=11&open=1' },
  {
    name: 'place-border-gate-low',
    q: 'm=sov-electric,sov-sleeper&mx=-60&i=border-post:gate&az=80&el=6&d=170&look=-6,6,0&hour=16&open=1',
  },
  { name: 'place-border-halt', q: 'm=none&i=border-post:halt@at-hu&az=62&el=12&d=150&look=0,4,-6&hour=11' },
  { name: 'place-depot-shed', q: 'm=none&i=depot-shed:shed&az=52&el=14&d=150&look=0,6,-22&hour=10' },
  { name: 'place-depot-round', q: 'm=none&i=depot-shed:round&az=72&el=24&d=230&look=0,3,-36&hour=11' },
  { name: 'place-depot-round-low', q: 'm=none&i=depot-shed:round&az=84&el=7&d=200&look=0,6,-20&hour=15' },
  {
    name: 'place-depot-side',
    q: 'm=none&i=depot-water:*,depot-fuel,yard-mast:*&az=70&el=9&d=120&look=0,9,-10&hour=10&gap=6',
  },
  {
    name: 'place-container',
    q: 'm=am-road,am-well,am-well:c40x2,am-well:c40,am-well:none,am-well&mx=-55&i=freight-container&az=62&el=16&d=260&look=0,8,-14&hour=11&work=0.4',
  },
  {
    name: 'place-container-low',
    q: 'm=sov-freight-diesel,sov-flat:c40,sov-flat:c20x2,sov-flat:none,sov-flat:c40&mx=-60&i=freight-container@blue&az=84&el=6&d=200&look=0,9,0&hour=16&work=0.58',
  },
  {
    name: 'place-container-high',
    q: 'm=eur-flat,eur-flat,eur-flat,eur-flat&mx=-40&i=freight-container@red&az=88&el=36&d=260&look=0,2,-12&hour=13&work=0.6',
  },
  {
    name: 'place-grain',
    q: 'm=none&i=freight-grain:silo,freight-grain:wood,freight-grain:bins@green&az=70&el=12&d=470&look=0,12,-14&hour=11&gap=0',
  },
  {
    name: 'place-grain-train',
    q: 'm=am-switcher,am-hopper,am-hopper,am-hopper&mx=-28&i=freight-grain:wood&az=58&el=10&d=150&look=0,8,-6&hour=16&work=0.5',
  },
  {
    name: 'place-coal',
    q: 'm=none&i=freight-coal:silo,freight-coal:tipple@ore&az=68&el=14&d=380&look=0,10,-18&hour=11&gap=0',
  },
  {
    name: 'place-coal-train',
    q: 'm=sov-freight-electric,sov-gondola,sov-gondola,sov-gondola:none,sov-gondola:none&mx=-52&i=freight-coal:silo&az=74&el=9&d=180&look=0,9,-4&hour=15&work=0.5',
  },
  {
    name: 'place-oil',
    q: 'm=eur-diesel,eur-tank,eur-tank,eur-tank,eur-tank&mx=-45&i=freight-oil&az=62&el=15&d=250&look=0,5,-14&hour=11&work=0.5',
  },
  {
    name: 'place-oil-close',
    q: 'm=sov-tank,sov-tank,sov-tank&mx=-18&i=freight-oil@silver&az=66&el=10&d=70&look=0,4,0&hour=15&work=0.5',
  },
  {
    name: 'place-timber',
    q: 'm=am-switcher,am-logs,am-logs:none,am-centerbeam&mx=-36&i=freight-timber&az=62&el=16&d=250&look=0,4,-16&hour=11&work=0.5',
  },
  {
    name: 'place-cars',
    q: 'm=eur-shunter,eur-carrier,eur-carrier:none&mx=-40&i=freight-cars&az=62&el=18&d=250&look=0,2,-18&hour=11',
  },
  {
    name: 'place-goods',
    q: 'm=none&i=freight-goods:brick,freight-goods:wood@ochre&az=66&el=12&d=320&look=0,5,-10&hour=11&gap=0',
  },
  {
    name: 'place-goods-b',
    q: 'm=none&i=freight-goods:modern@green,freight-goods:yard&az=66&el=14&d=320&look=0,5,-14&hour=11&gap=0&work=0.4',
  },
  {
    name: 'place-goods-train',
    q: 'm=sov-shunter,sov-boxcar,sov-boxcar,sov-boxcar&mx=-34&i=freight-goods:brick&az=60&el=9&d=130&look=-6,4,-4&hour=16&doors=1',
  },
  {
    name: 'place-freight-night',
    q: 'm=none&i=freight-container,freight-oil&az=66&el=14&d=380&look=0,8,-14&hour=22.6&gap=0',
  },
  {
    name: 'place-border',
    q: 'm=sov-electric,sov-sleeper,sov-sleeper&mx=-70&i=border-post&az=62&el=14&d=230&look=0,4,-10&hour=11&open=0',
  },
  {
    name: 'place-border-low',
    q: 'm=eur-electric,eur-coach,eur-coach&mx=-62&i=border-post@de-nl&az=82&el=6&d=170&look=6,6,0&hour=16&open=1',
  },
  { name: 'place-border-night', q: 'm=none&i=border-post@at-hu&az=66&el=12&d=220&look=0,5,-10&hour=22.6' },
  {
    name: 'place-gauge',
    q: 'm=sov-sleeper,sov-sleeper,sov-sleeper&mx=-37&i=gauge-shed:jacks&az=64&el=14&d=220&look=0,5,-2&hour=11&lift=1',
  },
  {
    name: 'place-gauge-high',
    q: 'm=sov-sleeper,sov-sleeper,sov-sleeper&mx=-37&i=gauge-shed:jacks,gauge-shed:jacks&az=84&el=36&d=300&look=0,2,-4&hour=13&lift=0.5',
  },
  {
    name: 'place-gauge-close',
    q: 'm=sov-sleeper&mx=-12&i=gauge-shed:jacks&az=50&el=8&d=46&look=0,3,2&hour=15&lift=1',
  },
  {
    name: 'place-gauge-changer',
    q: 'm=eur-electric,eur-coach,eur-coach&mx=-20&i=gauge-shed:changer&az=60&el=12&d=140&look=0,4,0&hour=11',
  },
  { name: 'place-offices', q: 'm=none&i=yard-office:*&az=74&el=10&d=230&look=0,5,-10&hour=14&gap=4' },
  // the Indian theme: -g "ind-"
  // what only some countries have: -g "dress-"
  {
    name: 'dress-all',
    q: 'm=none&i=dress-yurt,dress-yurt@blue,dress-termites:*,dress-reeds:*,dress-pool&az=60&el=14&d=120&hour=14&gap=4',
  },
  { name: 'dress-terrace', q: 'm=none&i=dress-terrace:*&az=90&el=14&d=420&look=0,8,-30&hour=14&gap=0' },
  { name: 'dress-mesa', q: 'm=none&i=dress-mesa:*&az=90&el=6&d=1100&look=0,40,0&hour=14&gap=30' },
  {
    name: 'dress-trees',
    q: 'm=none&i=tree-baobab:*,tree-olive:*,tree-date:*,tree-eucalyptus:*&az=80&el=8&d=150&look=0,6,0&hour=14&gap=4',
  },
  { name: 'ind-locos', q: 'm=ind-electric,ind-diesel&az=56&el=10&d=70&look=4,2.8,2&hour=10' },
  { name: 'ind-electric', q: 'm=ind-electric,ind-general&az=36&el=9&d=30&look=14,2.6,2&hour=10' },
  { name: 'ind-diesel', q: 'm=ind-diesel@blue&az=44&el=10&d=30&look=2,2.6,2&hour=10' },
  {
    name: 'ind-train',
    q: 'm=ind-electric,ind-pantry,ind-ac,ind-sleeper,ind-general,ind-guard&az=70&el=8&d=170&look=10,3,2&hour=11',
  },
  { name: 'ind-doors', q: 'm=ind-general,ind-sleeper&az=64&el=7&d=44&look=4,2.4,2&hour=15' },
  { name: 'ind-tail', q: 'm=ind-ac,ind-guard&az=122&el=8&d=44&look=-16,2.6,2&hour=15&doors=1' },
  {
    name: 'ind-night',
    q: 'm=ind-electric,ind-pantry,ind-ac,ind-sleeper,ind-general,ind-guard&az=80&el=6&d=200&look=0,3,2&hour=22.6',
  },
  {
    name: 'ind-freight',
    q: 'm=ind-diesel,ind-open,ind-open:ore@grey,ind-van,ind-tank,ind-flat:c40,ind-brake&az=68&el=12&d=150&look=0,2.8,2&hour=14&doors=1',
  },
  {
    name: 'ind-liveries',
    q: 'm=ind-general@sun,ind-sleeper@fire,ind-ac@blue,ind-general@maroon,ind-ac@red,ind-electric@red&az=74&el=9&d=220&look=0,3,2&hour=13',
  },
  // the East Asian theme: -g "asia-"
  { name: 'asia-express', q: 'm=asia-express,asia-van~&az=38&el=9&d=30&look=14,2.6,2&hour=10' },
  { name: 'asia-night-train', q: 'm=asia-sleeper,asia-diner,asia-van&az=118&el=7&d=64&look=-8,2.6,2&hour=15&doors=1' },
  {
    name: 'asia-hs',
    q: 'm=asia-hs-end,asia-hs-car,asia-hs-panto,asia-hs-car,asia-hs-end~&az=72&el=9&d=190&look=30,3,2&hour=11',
  },
  { name: 'asia-nose', q: 'm=asia-hs-end,asia-hs-panto&az=38&el=9&d=40&look=18,2.4,2&hour=10' },
  { name: 'asia-nose-side', q: 'm=asia-hs-end@red&az=86&el=4&d=46&look=3,2.4,2&hour=14' },
  {
    name: 'asia-commuter',
    q: 'm=asia-commuter-end,asia-commuter-car,asia-commuter-end~&az=58&el=9&d=70&look=10,2.6,2&hour=10&doors=1',
  },
  { name: 'asia-locos', q: 'm=asia-electric,asia-twin,asia-express&az=58&el=10&d=100&look=4,2.8,2&hour=10' },
  {
    name: 'asia-train',
    q: 'm=asia-express,asia-coach,asia-sleeper,asia-diner,asia-sleeper,asia-van&az=70&el=8&d=170&look=10,3,2&hour=11',
  },
  {
    name: 'asia-night',
    q: 'm=asia-hs-end,asia-hs-car,asia-commuter-end@orange,asia-commuter-car@orange,asia-sleeper,asia-diner,asia-van&az=82&el=6&d=250&look=0,3,2&hour=22.6',
  },
  {
    name: 'asia-freight-a',
    q: 'm=asia-container,asia-container:c12x3@grey,asia-container:c31x2@red,asia-tank&az=66&el=12&d=130&look=0,2.6,2&hour=14',
  },
  {
    name: 'asia-freight-b',
    q: 'm=asia-gondola,asia-boxcar@brown,asia-hopper,asia-flat:logs,asia-carrier&az=68&el=12&d=140&look=0,2.8,2&hour=14&doors=1',
  },
  {
    name: 'asia-liveries',
    q: 'm=asia-hs-end@red,asia-hs-end@green~,asia-hs-end@silver,asia-hs-end@yellow~,asia-coach@green,asia-coach@cream,asia-coach@silver,asia-coach@brown&az=78&el=9&d=310&look=0,3,2&hour=13',
  },
  ...[
    ['road-day', '&hour=13'],
    ['road-night', '&hour=23'],
  ].map(([name, q]) => ({
    name,
    q:
      'm=none&i=car-semi@white,car-ambulance@white,car-police@white,car-police-us@black,car-ambulance@yellow,car-bus@white&az=62&el=12&d=36&look=0,1,0' +
      q,
  })),
  ...[
    ['sov-emu', 'm=sov-emu-end,sov-emu-motor,sov-emu-car,sov-emu-end~&az=62&el=9&d=120&look=14,2.6,2&hour=10&doors=1'],
    ['sov-emu-nose', 'm=sov-emu-end@green,sov-emu-motor@green&az=34&el=8&d=30&look=22,2.8,2&hour=10'],
    [
      'sov-emu-night',
      'm=sov-emu-end@red,sov-emu-motor@red,sov-emu-car@red&az=60&el=8&d=80&look=14,2.8,2&hour=22.6&doors=1',
    ],
    [
      'sov-emu-liveries',
      'm=sov-emu-end@green,sov-emu-end@red~,sov-emu-end@blue,sov-emu-end@grey~&az=70&el=8&d=130&look=0,2.8,2&hour=13',
    ],
    ['eur-hs', 'm=eur-hs-end,eur-hs-panto,eur-hs-bistro,eur-hs-car,eur-hs-end~&az=72&el=9&d=190&look=30,3,2&hour=11'],
    ['eur-hs-nose', 'm=eur-hs-end,eur-hs-panto&az=38&el=9&d=40&look=24,2.4,2&hour=10'],
    ['eur-hs-side', 'm=eur-hs-end@navy&az=86&el=4&d=46&look=3,2.4,2&hour=14'],
    ['eur-hs-night', 'm=eur-hs-end@red,eur-hs-bistro@red,eur-hs-car@red&az=62&el=8&d=110&look=20,2.8,2&hour=22.6'],
    [
      'eur-hs-liveries',
      'm=eur-hs-end@silver,eur-hs-end@navy~,eur-hs-end@cream,eur-hs-end@red~,eur-hs-end@graphite&az=74&el=8&d=210&look=0,2.8,2&hour=13',
    ],
  ].map(([name, q]) => ({ name, q })),
  {
    name: 'eur-liveries',
    q: 'm=eur-electric@red,eur-coach@white,eur-coach@blue,eur-coach@red,eur-coach@green,eur-coach@two&az=76&el=9&d=230&look=0,3,2&hour=13',
  },
  // the British style (stage 11): -g british
  ...[
    [
      'town-british-low',
      'town-british:house-a@a,town-british:house-a@b,town-british:house-b@a,town-british:house-b@c,town-british:house-c@a,town-british:house-c@c,town-british:shop@a,town-british:landmark@a&az=78&el=12&d=330&look=0,5,-16&hour=11&gap=3',
    ],
    [
      'town-british-low-night',
      'town-british:house-a@a,town-british:house-b@c,town-british:house-c@a,town-british:shop@a&az=78&el=10&d=150&look=0,5,-16&hour=22.3&gap=3',
    ],
    [
      'town-british-high',
      'town-british:block-low@a,town-british:block-mid@a,town-british:block-high@b,town-british:tower@d&az=66&el=10&d=520&look=0,50,-16&hour=15&gap=6',
    ],
    [
      'town-british-blocks',
      'town-british:block-low@b,town-british:block-mid@a,town-british:block-high@c&az=74&el=10&d=210&look=0,14,-16&hour=11&gap=8',
    ],
    [
      'town-british-terrace',
      'town-british:house-a@a,town-british:house-a@b&az=74&el=9&d=62&look=0,4,-16&hour=11&gap=4',
    ],
    [
      'town-british-homes',
      'town-british:house-b@a,town-british:house-c@a,town-british:house-b@c&az=74&el=9&d=72&look=0,4,-16&hour=11&gap=6',
    ],
    ['town-british-street', 'town-british:shop@a,town-british:block-low@a&az=76&el=8&d=62&look=0,5,-16&hour=11'],
    ['town-british-church', 'town-british:landmark@a&az=70&el=9&d=90&look=0,8,-22&hour=15'],
    ['car-decker', 'car-decker@red,car-bus@red,car-decker@green~,car-hatch&az=62&el=9&d=40&look=0,2,-12&hour=14&gap=2'],
    [
      'station-small-british',
      'station-platform:british,station-small:british,station-platform:british&az=74&el=11&d=120&look=0,4,-6&hour=11',
    ],
    ['station-small-british-close', 'station-small:british&az=66&el=9&d=62&look=0,4,-8&hour=15'],
    [
      'station-city-british',
      'station-cross:british,station-city:british,.station-people:british,station-wide:british,.station-people:british&az=72&el=13&d=190&look=10,5,-14&hour=11&canopy=0',
    ],
    [
      'station-city-british-canopy',
      'station-cross:british,station-city:british,.station-people:british,station-wide:british&az=72&el=11&d=110&look=0,5,-12&hour=15',
    ],
    [
      'station-big-british',
      'station-big-hall:british,station-big:british,station-big-hall:british&az=64&el=16&d=330&look=0,8,-30&hour=11',
    ],
    [
      'station-hub-british',
      'station-hub-hall:british,station-hub:british,station-hub-hall:british&az=70&el=26&d=420&look=0,8,-60&hour=11',
    ],
  ].map(([name, q]) => ({ name, q: 'm=none&i=' + q })),
  { name: 'city-british-village', q: 'm=none&city=british:village&s=-300,300&az=70&el=14&d=420&look=0,4,-50&hour=14' },
  { name: 'city-british-town', q: 'm=none&city=british:town&s=-300,300&az=70&el=16&d=520&look=0,6,-70&hour=14' },
  { name: 'city-british-city', q: 'm=none&city=british:city&s=-400,400&az=66&el=20&d=760&look=0,6,-120&hour=14' },
  { name: 'city-british-suburb', q: 'm=none&city=british:city&s=1200,1800&az=72&el=14&d=360&look=1500,5,-60&hour=11' },
  { name: 'city-british-big', q: 'm=none&city=british:big&s=-500,500&az=64&el=22&d=1100&look=0,10,-200&hour=14' },
  { name: 'city-british-street', q: 'm=none&city=british:big&s=-900,-500&az=72&el=9&d=200&look=-700,8,-40&hour=11' },
  { name: 'city-british-night', q: 'm=none&city=british:big&s=-400,400&az=68&el=14&d=700&look=0,10,-120&hour=22.5' },
];
for (const s of MODELS)
  test(s.name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ page: 'models.html', query: s.q });
    await wp.eval(() => {
      __t.sim(4);
      __t.render();
      document.getElementById('bar').style.display = 'none';
    });
    await wp.page.screenshot({ path: path.join(OUT, s.name + '.png') });
  });
/* and on the line: the train under way, a freight passing the other way */
test('models-on-the-line', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: 'hour=16&ts=60' });
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    __t.sim(60);
    // the freight called in, and let run until its locomotive is past ours
    TRAFFIC.ask('meet');
    while (!TRAFFIC.st.on || TRAFFIC.st.x > TRAIN.st.x - 30) __t.sim(0.5);
    HUD.update(true);
    MAP.draw();
    __t.render();
  });
  await wp.page.screenshot({ path: path.join(OUT, 'models-on-the-line.png') });
});
/* the depot's catalogue, a theme each: review/cat-*.png */
test('catalogues', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: 'hour=12&from=Paris,FR' });
  await wp.eval(async () => {
    await later('js/data/thumbs.js');
    DEPOT.open(true);
    __t.sim(6);
  });
  for (const t of ['soviet', 'european', 'asian']) {
    await wp.page.click(`#depot [data-act="theme"][data-arg="${t}"]`);
    await wp.eval(() => __t.render());
    await wp.page.screenshot({ path: path.join(OUT, `cat-${t}.png`) });
  }
});
/* a suburban electric where the wires end: under them, its head changed, beyond them: review/dmu-line-*.png */
test('dmu line', async ({ wp }) => {
  test.setTimeout(600000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot({ query: 'hour=12&ts=60&train=soviet:local:6' });
  const shot = async n => {
    await wp.eval(() => __t.render());
    await wp.page.screenshot({ path: path.join(OUT, `dmu-line-${n}.png`) });
  };
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Beijing', 'CN').id);
    __t.sim(60);
  });
  await shot('wires');
  await wp.eval(() => {
    const ev = RAILS.along(JOURNEY.route).filter(m => m.ev && JOURNEY.swap(m.ev))[0].ev;
    for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - 3.1; i++)
      skip(Math.max(1, Math.min(600, ((ev.km - 2.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
    for (let i = 0; i < 2400 && (TRAIN.shunting || {}).stage !== 'on'; i++) __t.sim(0.25);
    for (let i = 0; i < 400 && TRAIN.vehicles()[0].mesh.position.x > 14; i++) __t.sim(0.1);
  });
  await shot('change');
  await wp.eval(() => {
    for (let i = 0; i < 400 && TRAIN.shunting; i++) __t.sim(0.25);
    const p = LINE.places.find(q => q.wire);
    for (let i = 0; i < 2000 && TRAIN.st.x < p.wire.x + 900; i++) __t.sim(0.25);
  });
  await shot('beyond');
});
/* every flag, with its country's code: -g flags */
test('flags', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1920, height: 1560 });
  await wp.page.setContent(
    '<body style="margin:0;background:#24313d"><canvas id="f" width="1920" height="1560"></canvas>'
  );
  await wp.page.addScriptTag({ path: path.resolve(__dirname, '..', 'js/flags.js') });
  await wp.page.evaluate(() => {
    const g = document.getElementById('f').getContext('2d');
    Object.keys(FLAGS.SPEC).forEach((iso, i) => {
      const x = 10 + (i % 15) * 127,
        y = 8 + Math.floor(i / 15) * 129;
      FLAGS.paint(g, iso, x, y + 14, 117, 78);
      g.fillStyle = '#e8eef3';
      g.font = '12px sans-serif';
      g.fillText(iso, x, y + 10);
      FLAGS.trio(iso).forEach((c, k) => {
        g.fillStyle = '#' + c.toString(16).padStart(6, '0');
        g.fillRect(x + 30 + k * 14, y, 13, 11);
      });
    });
  });
  await wp.page.screenshot({ path: path.join(OUT, 'flags.png') });
});
/* the border's things in the showroom, and a border on the line: the train looked at, by day and by night; an open
   one run past: -g border- */
const POST_VIEW = 'az=90&el=13&d=172&look=2,7,-4';
for (const [name, q] of [
  // every family by day: the usual post, the guarded one
  ...[
    ['slab', 'PL-BY', 'RU-FI'],
    ['gable', 'RU-FI', 'BY-PL'],
    ['south', 'GR-TR', 'EH-MA'],
    ['east', 'VN-CN', 'KR-KP'],
    ['desert', 'JO-SA', 'IQ-IR'],
    ['american', 'MX-US', 'MX-US'],
    ['indian', 'BD-IN', 'PK-IN'],
  ].flatMap(([f, a, b]) => [
    [`border-house-${f}`, `m=none&i=border-post:house-${f}@${a}&${POST_VIEW}&hour=13`],
    [`border-gate-${f}`, `m=none&i=border-post:gate-${f}-b@${b}&${POST_VIEW}&hour=13`],
    [`border-halt-${f}`, `m=none&i=border-post:halt-${f}@${a}&${POST_VIEW}&hour=13`],
    [`border-light-${f}`, `m=none&i=border-post:light-${f}@${a}&${POST_VIEW}&hour=13`],
  ]),
  // the lands
  ['border-land-pass', `m=none&i=border-post:house-south@AR-CL,.border-land:pass&${POST_VIEW}&hour=13`],
  ['border-land-desert', `m=none&i=border-post:halt-desert@LY-DZ,.border-land:desert@sand&${POST_VIEW}&hour=13`],
  ['border-land-woods', `m=none&i=border-post:house-gable@BY-LV,.border-land:woods&${POST_VIEW}&hour=13`],
  ['border-gate-night', `m=none&i=border-post:gate-slab@PL-BY&${POST_VIEW}&hour=23`],
  ['border-models-d', 'm=none&i=border-open@FR-DE&az=90&el=9&d=140&look=0,4,-6&hour=13'],
  ['border-models-e', 'm=none&i=border-guard:*&az=70&el=8&d=16&look=0,1,-8&hour=13'],
])
  test(name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ page: 'models.html', query: q });
    await wp.eval(() => {
      __t.sim(4);
      __t.render();
      document.getElementById('bar').style.display = 'none';
    });
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
for (const [name, q, a, b, from, to, wait] of [
  ['border-poland', 'hour=13&ts=20', ['Berlin', 'DE'], ['Minsk', 'BY'], 'PL', 'BY', 20],
  ['border-poland-night', 'hour=23&ts=20', ['Berlin', 'DE'], ['Minsk', 'BY'], 'PL', 'BY', 20],
  ['border-lifting', 'hour=16&ts=20&train=european:box:14', ['Berlin', 'DE'], ['Minsk', 'BY'], 'PL', 'BY', 'go'],
  ['border-guards', 'hour=11&ts=20&zoom=300', ['Berlin', 'DE'], ['Minsk', 'BY'], 'PL', 'BY', 30],
  ['border-korea', 'hour=17&ts=20', ['Seoul', 'KR'], ['Pyongyang', 'KP'], 'KR', 'KP', 12],
  ['border-mongolia', 'hour=15&ts=20', ['Ulan Bator', 'MN'], ['Beijing', 'CN'], 'MN', 'CN', 20],
  ['border-open', 'hour=13&ts=20', ['Berlin', 'DE'], ['Warsaw', 'PL'], 'DE', 'PL', 0],
  ['border-kazakh', 'hour=13&ts=20', ['Almaty', 'KZ'], ['Tashkent', 'UZ'], 'KZ', 'UZ', 20],
  ['border-andes', 'hour=13&ts=20&hemi=W', ['Mendoza', 'AR'], ['Santiago', 'CL'], 'AR', 'CL', 20],
  ['border-riogrande', 'hour=13&ts=20&hemi=W', ['Monterrey', 'MX'], ['San Antonio', 'US'], 'MX', 'US', 20],
  ['border-punjab', 'hour=13&ts=20', ['Lahore', 'PK'], ['Delhi', 'IN'], 'PK', 'IN', 20],
  ['border-mekong', 'hour=13&ts=20', ['Bangkok', 'TH'], ['Vientiane', 'LA'], 'TH', 'LA', 20],
  ['border-riogrande-night', 'hour=23&ts=20&hemi=W', ['Monterrey', 'MX'], ['San Antonio', 'US'], 'MX', 'US', 20],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a.join(',') });
    const at = await wp.eval(
      ([b, from, to, wait]) => {
        const iso = i => WORLD.countries[i].iso,
          B = WORLD.byName(...b);
        if (wait === 30) CFG.zoom = 260;
        JOURNEY.go(B.id);
        const r = JOURNEY.route,
          ev = r.events.find(e => e.kind === 'border' && iso(e.from) === from && iso(e.to) === to);
        for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - 2; i++)
          skip(Math.max(1, Math.min(600, ((ev.km - 1.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
        const p = () => LINE.places.find(q => q.border && iso(q.border.from) === from);
        for (let i = 0; i < 1200; i++) {
          __t.sim(0.25);
          if (!p()) continue;
          if (wait === 0 ? TRAIN.st.x > p().x + 18 : TRAIN.st.v < 0.01 && JOURNEY.st.phase === 'dwell') break;
        }
        if (wait === 'go') while (JOURNEY.st.wait > 3) __t.sim(0.25);
        else __t.sim(wait);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return { wait: JOURNEY.st.wait, phase: JOURNEY.st.phase, x: TRAIN.st.x - (p() ? p().x : 0) };
      },
      [b, from, to, wait]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* the overhead line and the change of locomotives (js/wires.js, js/rails.js, js/train.js): the parts in the showroom;
   under way in one country and another; at the marks of a route (`mark`: which of them that is a stop), at a stage of
   the change: -g rails- */
for (const [name, q] of [
  ['rails-models-diesel', 'm=asia-diesel&view=high&hour=13'],
  ['rails-models-end', 'm=none&i=cat-end&az=62&el=14&d=160&look=0,4,0&hour=13'],
])
  test(name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ page: 'models.html', query: q });
    await wp.eval(() => {
      __t.sim(4);
      __t.render();
      document.getElementById('bar').style.display = 'none';
    });
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
for (const [name, q, a, b, o] of [
  ['rails-soviet', 'hour=13&ts=1', 'Moscow,RU', 'Vladimir,RU', { run: 90 }],
  ['rails-european', 'hour=13&ts=1', 'Paris,FR', 'Lyon,FR', { run: 90 }],
  ['rails-german', 'hour=11&ts=1', 'Berlin,DE', 'Hamburg,DE', { run: 90 }],
  ['rails-chinese', 'hour=13&ts=1', 'Beijing,CN', 'Shanghai,CN', { run: 90 }],
  ['rails-japanese', 'hour=13&ts=1', 'Tokyo,JP', 'Osaka,JP', { run: 90 }],
  ['rails-indian', 'hour=13&ts=1', 'Delhi,IN', 'Agra,IN', { run: 90 }],
  ['rails-tropical-start', 'hour=13&ts=1', 'Hanoi,VN', 'Vinh,VN', { run: 3 }],
  ['rails-tropical', 'hour=13&ts=1', 'Hanoi,VN', 'Vinh,VN', { run: 90 }],
  ['rails-tropical-left', 'hour=10&ts=1', 'Bangkok,TH', '', { run: 3 }],
  ['rails-american', 'hour=13&ts=1&hemi=W', 'Chicago,US', 'Dallas,US', { run: 90 }],
  ['rails-brazilian', 'hour=13&ts=1&hemi=W', 'Campinas,BR', 'São Paulo,BR', { run: 45 }],
  ['rails-brazilian-town', 'hour=9&ts=1&hemi=W', 'Rio Claro,BR', 'Campinas,BR', { run: 30 }],
  ['rails-brazilian-suburb', 'hour=10&ts=1&hemi=W', 'Campinas,BR', 'São Paulo,BR', { run: 260 }],
  ['rails-brazilian-hill', 'hour=16&ts=1&hemi=W', 'Belo Horizonte,BR', 'Rio de Janeiro,BR', { run: 170 }],
  ['rails-brazilian-night', 'hour=21.5&ts=1&hemi=W', 'Belo Horizonte,BR', 'Rio de Janeiro,BR', { run: 45 }],
  ['rails-station-soviet', 'hour=13&ts=1', 'Moscow,RU', '', { run: 3 }],
  ['rails-station-european', 'hour=13&ts=1', 'Berlin,DE', '', { run: 3 }],
  ['rails-station-chinese', 'hour=13&ts=1', 'Beijing,CN', '', { run: 3 }],
  ['rails-swap-off', 'hour=13&ts=60', 'Moscow,RU', 'Beijing,CN', { mark: 0, stage: 'off', run: 9 }],
  ['rails-swap-on', 'hour=13&ts=60', 'Moscow,RU', 'Beijing,CN', { mark: 0, stage: 'on', run: 14 }],
  ['rails-swap-couple', 'hour=13&ts=60', 'Moscow,RU', 'Beijing,CN', { mark: 0, stage: 'couple', run: 1 }],
  ['rails-swap-left', 'hour=13&ts=60', 'Moscow,RU', 'Beijing,CN', { mark: 0, stage: '', run: 26 }],
  ['rails-border-off', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', { mark: 0, stage: 'off', run: 9 }],
  ['rails-border-on', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', { mark: 0, stage: 'on', run: 16 }],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a });
    const at = await wp.eval(
      ([b, o]) => {
        const at = () => [LINE.standing(), (TRAIN.shunting || {}).stage, JOURNEY.st.phase, TRAIN.headKey()];
        if (b) JOURNEY.go(WORLD.byName(...b.split(',')).id);
        const r = JOURNEY.route,
          out = { marks: RAILS.along(r).map(m => [Math.round(m.km), m.wire, m.theme, !!m.ev && JOURNEY.swap(m.ev)]) };
        if (o.mark !== undefined) {
          const ev = RAILS.along(r).filter(m => m.ev && JOURNEY.swap(m.ev))[o.mark].ev;
          for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - 3; i++)
            skip(Math.max(1, Math.min(600, ((ev.km - 2.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
          out.before = at();
          for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
          for (let i = 0; i < 800 && ((TRAIN.shunting || {}).stage || '') !== o.stage; i++) __t.sim(0.25);
        }
        __t.sim(o.run);
        out.at = at();
        out.off = (TRAIN.shunting || {}).off;
        out.wait = JOURNEY.st.wait;
        out.laid = WIRES.list().length;
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return out;
      },
      [b, o]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* where the gauge changes (js/gauge.js): on to the first such place of a route, to a stage of the change (js/train.js;
   'through': the changer with the train half in it), `run` s of it: -g gauge- */
for (const [name, q, a, b, stage, run] of [
  ['gauge-come', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'come', 0],
  ['gauge-off', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'off', 7],
  ['gauge-lift', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'lift', 9],
  ['gauge-out-a', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'out', 14],
  ['gauge-out-b', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'out', 22],
  ['gauge-in-a', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'in', 9],
  ['gauge-in-b', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'in', 16],
  ['gauge-on', 'hour=13&ts=20', 'Warsaw,PL', 'Minsk,BY', 'on', 14],
  ['gauge-near', 'hour=13&ts=20&zoom=190', 'Warsaw,PL', 'Minsk,BY', 'out', 14],
  ['gauge-night', 'hour=1&ts=20', 'Beijing,CN', 'Ulan Bator,MN', 'out', 18],
  ['gauge-freight', 'hour=16&ts=20&train=soviet:box:20', 'Almaty,KZ', 'Ürümqi,CN', 'out', 20],
  ['gauge-changer', 'hour=13&ts=5', 'Barcelona,ES', 'Toulouse,FR', 'through', 0],
  ['gauge-changer-near', 'hour=13&ts=5&zoom=190', 'Barcelona,ES', 'Toulouse,FR', 'through', 0],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a });
    const at = await wp.eval(
      ([b, stage, run, zoom]) => {
        if (zoom) CFG.zoom = +zoom[1];
        JOURNEY.go(WORLD.byName(...b.split(',')).id);
        const r = JOURNEY.route,
          ev = r.events.find(e => e.kind === 'gauge');
        if (!ev) return r.events.map(e => e.kind + ':' + (e.to ?? e.city));
        for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - 3; i++)
          skip(Math.max(1, Math.min(600, ((ev.km - 2.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
        const p = () => LINE.places.find(q => q.gauge),
          is = () =>
            stage === 'come'
              ? p() && LINE.stopX() - TRAIN.st.x < 90 && LINE.border() === p()
              : stage === 'through'
                ? p() && TRAIN.st.x - p().x > 45
                : TRAIN.shunting && p() && LINE.border() === p() && TRAIN.shunting.stage === stage;
        let n = 0;
        while (n++ < 4000 && !is()) __t.sim(0.25);
        __t.sim(run);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return {
          n,
          g: ev.g,
          jacks: ev.jacks,
          units: p() && p().n,
          nose: p() && TRAIN.st.x - p().x1,
          x1: p() && p().x1 % 100,
          cars: TRAIN.length(),
          v: TRAIN.st.v,
          sh: TRAIN.shunting && [TRAIN.shunting.stage, TRAIN.shunting.lift, TRAIN.shunting.tug],
          calls: renderer.info.render.drawCalls,
          tris: renderer.info.render.triangles,
          wait: JOURNEY.st.wait,
        };
      },
      [b, stage, run, q.match(/zoom=(\d+)/)]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* the straits (js/strait.js): on to the first of a route (?ts small: the sea is as wide as it is), to a moment of it
   — 'come' to the port, 'roll' aboard, 'stand', 'up' the ramps, 'sail': `run` s after it has cast off, 'mid': in the
   middle of it (laid anew there), 'land': the other slip near, 'off': rolling ashore, 'gone': ashore; 'shore': the
   bridge's first spans, 'stay': its stayed one —: -g strait- */
for (const [name, q, a, b, stage, run] of [
  ['strait-come', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'come', 0],
  ['strait-quay', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'quay', 0],
  ['strait-quay-es', 'hour=16&ts=20&train=european:box:16', 'Barcelona,ES', 'Palma,ES', 'quay', 6],
  ['strait-check', 'hour=13&ts=20', 'Fuzhou,CN', 'Hsinchu,TW', 'check', 20],
  ['strait-check-in', 'hour=13&ts=20', 'Fuzhou,CN', 'Hsinchu,TW', 'checkin', 20],
  ['strait-check-on', 'hour=13&ts=20', 'Fuzhou,CN', 'Hsinchu,TW', 'quay', 0],
  ['strait-check-us', 'hour=15&ts=20&hemi=W&train=american:mixed:14', 'Miami,US', 'Matanzas,CU', 'check', 30],
  ['strait-check-night', 'hour=22&ts=20', 'Fuzhou,CN', 'Hsinchu,TW', 'check', 20],
  ['strait-roll', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'roll', 0],
  ['strait-stand', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'stand', 5],
  ['strait-sail', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'sail', 45],
  ['strait-mid', 'hour=10&ts=1', 'Hakodate,JP', 'Aomori,JP', 'mid', 60],
  ['strait-mid-evening', 'hour=16.4&ts=1', 'Glasgow,GB', 'Belfast,GB', 'mid', 60],
  ['strait-mid-night', 'hour=23&ts=1', 'Glasgow,GB', 'Belfast,GB', 'mid', 60],
  ['strait-land', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'land', 0],
  ['strait-off', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'off', 25],
  ['strait-gone', 'hour=13&ts=20', 'Hakodate,JP', 'Aomori,JP', 'gone', 0],
  ['strait-freight', 'hour=15&ts=20&train=european:box:16', 'Barcelona,ES', 'Palma,ES', 'sail', 60],
  ['strait-port-night', 'hour=23&ts=20', 'Barcelona,ES', 'Palma,ES', 'stand', 5],
  ['strait-tunnel-in', 'hour=13&ts=1', 'Lille,FR', 'London,GB', 'shore', 0],
  ['strait-tunnel-cliff', 'hour=13&ts=1', 'Lille,FR', 'London,GB', 'cliff', 0],
  ['strait-tunnel', 'hour=13&ts=1', 'Lille,FR', 'London,GB', 'mid', 60],
  ['strait-tunnel-ship', 'hour=16.5&ts=5&train=european:express:9', 'Lille,FR', 'London,GB', 'ship', 0],
  ['strait-tunnel-night', 'hour=22&ts=1&train=european:box:16', 'Lille,FR', 'London,GB', 'mid', 60],
  ['strait-tunnel-out', 'hour=10&ts=1', 'Lille,FR', 'London,GB', 'out', 0],
  ['strait-tunnel-post', 'hour=10&ts=20', 'Lille,FR', 'London,GB', 'post', 10],
  ['strait-shore', 'hour=13&ts=5', 'Novorossiysk,RU', 'Kerch,UA', 'shore', 0],
  ['strait-bridge', 'hour=16&ts=1', 'Haikou,CN', 'Zhanjiang,CN', 'mid', 30],
  ['strait-stay', 'hour=13&ts=5', 'Haikou,CN', 'Zhanjiang,CN', 'stay', 0],
  ['strait-stay-night', 'hour=23&ts=5', 'Haikou,CN', 'Zhanjiang,CN', 'stay', 0],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a });
    const at = await wp.eval(
      ([b, stage, run]) => {
        JOURNEY.go(WORLD.byName(...b.split(',')).id);
        const s = JOURNEY.route.seas[0],
          to =
            stage === 'mid'
              ? (s.km0 + s.km1) / 2
              : stage === 'out' || stage === 'post'
                ? s.km1 - 1.2
                : s.km0 - (s.cross ? 5 : stage === 'come' || s.kind === 'ferry' ? 3 : 1.5);
        for (let i = 0; i < 40000 && JOURNEY.st.km < to; i++)
          skip(Math.max(1, Math.min(600, ((to + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
        const L = () => STRAIT.list.find(q => q.sea === s),
          S = () => STRAIT.ship,
          x = () => TRAIN.st.x,
          is = {
            come: () => S() && x() > L().x0 - 60,
            check: () => L() && L().a && LINE.standing() && x() < L().x0,
            checkin: () => L() && L().b && L().b.ashore && LINE.standing() && x() > L().x1 + 100,
            quay: () => S() && x() > L().x0 + 20,
            roll: () => S() && x() > L().x0 + 190,
            stand: () => S() && STRAIT.aboard(),
            sail: () => S() && S().at === 'sea',
            mid: () => true,
            land: () => S() && L().b && L().x1 - x() < 160,
            off: () => S() && S().at === 'b',
            gone: () => L() && L().b && x() > L().x1 + 330,
            shore: () => L() && x() > L().x0 + 40,
            stay: () => L() && x() > L().x0 + 735,
            ship: () => L() && L().ships && [...L().ships.values()].some(q => q.x - x() < 60 && q.x > x() - 20),
            cliff: () => L() && x() > L().x0 + 400,
            out: () => L() && L().b && x() > L().x1 - 60,
            post: () => LINE.border() && LINE.standing(),
          }[stage];
        let n = 0;
        while (n++ < 9000 && !is()) __t.sim(0.25);
        __t.sim(run);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return {
          n,
          km: JOURNEY.st.km,
          sea: [s.km0, s.km1],
          phase: JOURNEY.st.phase,
          at: S() && S().at,
          open: S() && S().open,
          len: S() && S().len,
          nose: L() && x() - L().x0,
          wide: L() && L().x1 - L().x0,
          train: TRAIN.length(),
          v: S() && S().v,
          boats: WATER.boats.length,
          calls: renderer.info.render.drawCalls,
          tris: renderer.info.render.triangles,
        };
      },
      [b, stage, run]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* the yards at work (js/yard.js): on to a city, to a moment there — 'come': the train stands beside the yard, 'off':
   its last wagons are drawn away, 'on': the others come, 'left': the yard's diesel goes, 'pass': `run` m before the
   yard's middle —: -g yards- */
for (const [name, q, a, b, stage, run] of [
  ['yards-come', 'hour=13&ts=1&train=soviet:mixed:16', 'Khimki,RU', 'Moscow,RU', 'come', 3],
  ['yards-off', 'hour=13&ts=1&train=soviet:mixed:16', 'Khimki,RU', 'Moscow,RU', 'off', 10],
  ['yards-on', 'hour=13&ts=1&train=soviet:mixed:16', 'Khimki,RU', 'Moscow,RU', 'on', 22],
  ['yards-left', 'hour=16&ts=1&train=soviet:mixed:16', 'Khimki,RU', 'Moscow,RU', 'left', 6],
  ['yards-tokyo', 'hour=10&ts=1&train=asian:box:14', 'Saitama,JP', 'Tokyo,JP', 'come', 40],
  ['yards-delhi', 'hour=15&ts=1&train=indian:bulk:18', 'Gurugram,IN', 'Delhi,IN', 'off', 5],
  ['yards-night', 'hour=23&ts=1&train=soviet:mixed:16', 'Khimki,RU', 'Moscow,RU', 'come', 30],
  ['yards-pass', 'hour=13&ts=1&train=soviet:express:9', 'Khimki,RU', 'Moscow,RU', 'pass', 0],
  ['yards-pass-hump', 'hour=11&ts=1&train=asian:express:9', 'Saitama,JP', 'Tokyo,JP', 'pass', 0],
])
  test(name, async ({ wp }) => {
    test.setTimeout(300000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a });
    const at = await wp.eval(
      ([b, stage, run]) => {
        const c = WORLD.byName(...b.split(',')).id;
        JOURNEY.go(c);
        const r = JOURNEY.route,
          to = r.length - 4;
        for (let i = 0; i < 9000 && JOURNEY.st.km < to; i++)
          skip(Math.max(1, Math.min(600, ((to + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
        const P = () => LINE.places.find(q => q.city === c),
          E = () => TRAIN.exchanging,
          is = {
            come: () => P() && P().came && LINE.standing(),
            off: () => E() && E().stage === 'off',
            on: () => E() && E().stage === 'on',
            left: () => E() && E().stage === 'leave',
            pass: () => P() && P().yard && P().x + P().yard.mid - TRAIN.st.x < run,
          }[stage];
        let n = 0;
        while (n++ < 9000 && !is()) __t.sim(0.25);
        if (stage !== 'pass') __t.sim(run);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        const Y = P() && P().yard;
        return {
          n,
          phase: JOURNEY.st.phase,
          shunt: P() && P().lay.shunt,
          rows: P() && P().lay.rows.map(q => [q.kind, Math.round(q.x0), Math.round(q.x1)].join(' ')),
          job: Y && [Y.job, Y.cut.length, Y.moving.length, !!Y.w.hump],
          ex: E() && [E().stage, E().off, E().d],
          calls: renderer.info.render.drawCalls,
          tris: renderer.info.render.triangles,
        };
      },
      [b, stage, run]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* the junctions (js/junction.js): on from a to b, to the branch at the city c, the train's nose `at` metres past where
   it leaves ours: -g junction- */
for (const [name, q, a, b, c, way, at] of [
  ['junction-out', 'hour=13&ts=1', 'Dijon,FR', 'Lyon,FR', 'Dijon,FR', 'out', 40],
  ['junction-out-on', 'hour=13&ts=1', 'Dijon,FR', 'Lyon,FR', 'Dijon,FR', 'out', 150],
  ['junction-out-end', 'hour=13&ts=1', 'Dijon,FR', 'Lyon,FR', 'Dijon,FR', 'out', 420],
  ['junction-in', 'hour=15&ts=1', 'Lyon,FR', 'Grenoble,FR', 'Grenoble,FR', 'in', -120],
  ['junction-in-on', 'hour=15&ts=1', 'Lyon,FR', 'Grenoble,FR', 'Grenoble,FR', 'in', 20],
  ['junction-russia', 'hour=10&ts=1&train=soviet:mixed:14', 'Tver,RU', 'Velikiy Novgorod,RU', 'Tver,RU', 'out', 60],
  [
    'junction-winter',
    'hour=12&ts=1&month=1&train=soviet:mixed:14',
    'Tver,RU',
    'Velikiy Novgorod,RU',
    'Tver,RU',
    'out',
    60,
  ],
  ['junction-india', 'hour=16&ts=1&train=indian:express:12', 'Jaipur,IN', 'Tonk,IN', 'Jaipur,IN', 'out', 70],
  ['junction-night', 'hour=22&ts=1', 'Dijon,FR', 'Lyon,FR', 'Dijon,FR', 'out', 60],
])
  test(name, async ({ wp }) => {
    test.setTimeout(300000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&from=' + a });
    const o = await wp.eval(
      ([b, c, way, at]) => {
        const id = s => WORLD.byName(...s.split(',')).id;
        JOURNEY.go(id(b));
        const r = JOURNEY.route,
          to = way === 'in' ? r.length - 9 : 0;
        for (let i = 0; i < 9000 && JOURNEY.st.km < to; i++)
          skip(Math.max(1, Math.min(600, ((to + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
        const P = () => LINE.places.find(q => q.city === id(c)),
          Q = () => P() && P().forks && P().forks[way];
        let n = 0;
        while (n++ < 9000 && !(Q() && TRAIN.st.x - P().x - Q().x >= at)) __t.sim(0.25);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        const p = P();
        return {
          n,
          half: p && p.half,
          rows: p && p.lay.rows.map(q => [q.kind, Math.round(q.x0), Math.round(q.x1)].join(' ')),
          fork: Q() && { ...Q(), e: 0, units: Q().units && Q().units.length },
          text: JUNCTION.text(),
          calls: renderer.info.render.drawCalls,
          tris: renderer.info.render.triangles,
        };
      },
      [b, c, way, at]
    );
    console.log(name, JSON.stringify(o));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* smoke and wet ground (js/smoke.js, `KIT.pools`): on from a (to b), `run` s of it; `leave`: till the train has set out,
   then `run` s: -g smoke-, -g wet- */
for (const [name, q, b, run, leave] of [
  ['smoke-start', 'hour=13&ts=1&from=Tver,RU&train=soviet:mixed:16', 'Moscow,RU', 7, true],
  ['smoke-start-us', 'hour=15&ts=1&from=Wichita,US&hemi=W&train=american:mixed:16', 'Chicago,US', 9, true],
  ['smoke-run', 'hour=13&ts=1&from=Wichita,US&hemi=W&train=american:mixed:16', 'Chicago,US', 110, true],
  ['smoke-winter', 'hour=11&ts=1&from=Tver,RU&month=1', 'Moscow,RU', 95, false],
  ['smoke-village', 'hour=9&ts=1&from=Krasnodar,RU&month=1', 'Tbilisi,GE', 75, false],
  ['smoke-night', 'hour=22&ts=1&from=Wichita,US&hemi=W&train=american:mixed:16', 'Chicago,US', 9, true],
  ['wet-town', 'hour=13&ts=1&weather=rain&from=Berlin,DE', 'Hamburg,DE', 30, false],
  ['wet-night', 'hour=22&ts=1&weather=rain&from=Chicago,US&hemi=W', 'Detroit,US', 34, false],
  ['wet-country', 'hour=14&ts=1&weather=rain&from=Krasnodar,RU', 'Tbilisi,GE', 75, false],
  ['wet-after', 'hour=17&ts=1&weather=fair&from=Berlin,DE', 'Hamburg,DE', 30, false],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q });
    const at = await wp.eval(
      ([b, run, leave, after]) => {
        JOURNEY.go(WORLD.byName(...b.split(',')).id);
        if (leave) for (let k = 0; k < 4000 && !(JOURNEY.st.phase === 'run' && TRAIN.st.v > 0.05); k++) __t.sim(0.25);
        __t.sim(run);
        // (the rain is over, the ground is not dry)
        if (after) {
          WEATHER.cur.wet = 0.8;
          __t.sim(0.1);
        }
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return { v: TRAIN.st.v, wet: KIT.U.wet.value, ...SMOKE.stats, eng: TRAIN.vehicles()[0].name };
      },
      [b, run, leave, name === 'wet-after']
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* works and houses that smoke, on the line: the nearest of them brought into the frame's middle: -g smokes- */
for (const [name, q, b, kind] of [
  ['smokes-works', 'hour=16&ts=1&from=Tver,RU&train=soviet:mixed:16', 'Moscow,RU', 'stack'],
  ['smokes-hearths', 'hour=10&ts=1&from=Tver,RU&month=1', 'Moscow,RU', 'hearth'],
])
  test(name, async ({ wp }) => {
    test.setTimeout(300000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q });
    const at = await wp.eval(
      ([b, kind]) => {
        JOURNEY.go(WORLD.byName(...b.split(',')).id);
        let k = 0;
        const near = () => {
          const cx = CAM.view.position.x + ORIGIN.x;
          return SMOKE.list.filter(s => s.q.kind === kind && !s.out && !s.unit && Math.abs(s.x - cx) < 45 && s.z > -500)
            .length;
        };
        while (k++ < 5000 && near() < (kind === 'hearth' ? 5 : 1)) __t.sim(0.5);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return { k, n: near(), ...SMOKE.stats };
      },
      [b, kind]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });

/* what else runs on the line (stage 7, part 3): -g traffic- */
for (const [name, q, to, kind, at] of [
  ['traffic-meet', 'hour=15&ts=1&from=Lyon,FR&train=european:express:8', 'Paris,FR', 'meet', -30],
  ['traffic-over', 'hour=11&ts=1&from=Nagoya,JP&train=asian:mixed:16', 'Tokyo,JP', 'over', 40],
  ['traffic-slow', 'hour=17&ts=1&from=Wichita,US&hemi=W&train=american:express:9', 'Denver,US', 'slow', 12],
  ['traffic-slow-by', 'hour=11&ts=1&from=Tver,RU&train=soviet:express:9', 'Saint Petersburg,RU', 'slow', -32],
  ['traffic-aside', 'hour=16&ts=1&from=Tver,RU&train=soviet:express:9', 'Saint Petersburg,RU', 'aside', 60],
  ['traffic-aside-night', 'hour=22&ts=1&from=Lyon,FR&train=european:express:9', 'Paris,FR', 'aside', 60],
  ['traffic-loop-night', 'hour=22&ts=1&from=Lyon,FR&train=european:mixed:12', 'Paris,FR', 'over', 45],
  ['traffic-loop-in', 'hour=10&ts=1&from=Tver,RU&train=soviet:mixed:10', 'Saint Petersburg,RU', 'loop', 0],
  ['traffic-held', 'hour=13&ts=1&from=Tver,RU&train=soviet:express:8', 'Saint Petersburg,RU', 'held', -25],
  ['traffic-held-night', 'hour=23&ts=1&from=Tver,RU&train=soviet:express:8', 'Saint Petersburg,RU', 'held', -25],
  ['traffic-signal', 'hour=20&ts=1&from=Lyon,FR&train=european:express:5', 'Paris,FR', 'meet', 0],
  ['traffic-call', 'hour=12&ts=1&from=Tver,RU&train=soviet:express:8', '', 'call', 0],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q });
    const r = await wp.eval(
      ([to, kind, at, name]) => {
        const S = TRAFFIC.st;
        if (to) {
          JOURNEY.go(WORLD.byName(...to.split(',')).id);
          __t.sim(150);
        } else {
          __t.sim(5);
          JOURNEY.st.wait = 1e9;
        }
        TRAFFIC.ask(kind === 'loop' ? 'over' : kind);
        if (kind === 'aside') kind = 'meet';
        for (
          let k = 0;
          k < 900 && !(kind === 'loop' ? LOOP.own && TRAIN.st.x > LOOP.own.a + 45 : S.on && S.kind === kind);
          k++
        )
          __t.sim(0.5);
        if (name === 'traffic-signal') {
          // (behind our train: the signal it has passed)
          CAM.focus(TRAIN.vehicles().length - 1);
          for (let k = 0; k < 4000; k++) {
            __t.sim(0.25);
            if (!S.on && [...TRAFFIC.sigs.values()].some(s => Math.abs(TRAIN.st.x - TRAIN.length() - 30 - s.x) < 5))
              break;
          }
        }
        // (how far its nose is ahead of ours — of ours behind it, if it comes toward us)
        if (kind === 'call') for (let k = 0; k < 400 && !(S.doors >= 1); k++) __t.sim(0.5);
        else if (name !== 'traffic-signal')
          for (let k = 0; k < 900 && S.on && (S.kind === 'over' ? S.x - TRAIN.st.x < at : S.x - TRAIN.st.x > at); k++)
            __t.sim(0.2);
        HUD.update(true);
        __t.render();
        return [S.kind, S.on, Math.round(S.x - TRAIN.st.x), Math.round(S.v * 3.6), Math.round(TRAIN.st.v * 3.6)];
      },
      [to, kind, at, name]
    );
    console.log(name, JSON.stringify(r));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });
/* a level crossing: shut before the train, and open again behind it: -g crossing- */
for (const [name, q, to, kind, at] of [
  ['crossing-shut', 'hour=15&ts=1&from=Tver,RU&train=soviet:express:8', 'Saint Petersburg,RU', 'village', -28],
  ['crossing-field', 'hour=11&ts=1&from=Lyon,FR&train=european:express:8', 'Paris,FR', 'farm', 30],
  ['crossing-us', 'hour=18&ts=1&from=Wichita,US&hemi=W&train=american:express:9', 'Denver,US', 'farm', -30],
  ['crossing-night', 'hour=23&ts=1&from=Tver,RU&train=soviet:express:8', 'Saint Petersburg,RU', '', -28],
  ['crossing-open', 'hour=13&ts=1&from=Tver,RU&train=soviet:express:3', 'Saint Petersburg,RU', '', 'open'],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q });
    const r = await wp.eval(
      ([to, kind, at]) => {
        JOURNEY.go(WORLD.byName(...to.split(',')).id);
        __t.sim(150);
        TRAFFIC.st.wait = 1e9;
        const mine = c => c && (!kind || (kind === 'village') === !!c.village),
          open = at === 'open';
        // (behind the train: the frame moved back to its last car)
        if (open) CAM.focus(TRAIN.vehicles().length - 1);
        for (let k = 0; k < 4000; k++) {
          __t.sim(0.25);
          const c = CROSSING.at,
            d = c ? TRAIN.st.x - c.x - (open ? TRAIN.length() + 45 : at) : -1;
          if (mine(c) && !TRAFFIC.st.on && d > 0 && d < 12) break;
        }
        __t.render();
        return (
          CROSSING.at && [
            CROSSING.at.x - TRAIN.st.x,
            CROSSING.at.shut,
            CROSSING.cars().map(c => [c.u.name, +c.v.toFixed(1), Math.round(c.u.mesh.position.z)]),
          ]
        );
      },
      [to, kind, at]
    );
    console.log(name, JSON.stringify(r));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });

// coming to a border post and to the hall where the gauge changes: the train stays in the frame
test('border-coming', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  for (const kind of ['border', 'gauge']) {
    await wp.boot({ query: 'hour=13&ts=20&from=Warsaw,PL&train=european:night:9' });
    for (const d of [300, 120, 0]) {
      await wp.eval(
        ([kind, d]) => {
          if (d === 300) {
            JOURNEY.go(WORLD.byName('Minsk', 'BY').id);
            const ev = JOURNEY.route.events.find(e => e.kind === kind);
            JOURNEY.advance(Math.max(0, ((ev.km - 22 - JOURNEY.st.km) / JOURNEY.speed()) * 3600));
          }
          const off = () => {
            const b = LINE.border();
            return b && !!b.gauge === (kind === 'gauge') ? LINE.stopX() - TRAIN.st.x : 1e9;
          };
          // (from afar: the one it was put down at, if it was, is not it)
          for (let i = 0; d === 300 && i < 6000 && !(off() > 400 && off() < 1e8); i++) __t.sim(0.1);
          for (let i = 0; i < 6000 && off() > d + 0.5; i++) __t.sim(0.1);
          if (!d) __t.sim(8);
          __t.render();
        },
        [kind, d]
      );
      await wp.page.screenshot({ path: path.join(OUT, `border-coming-${kind}-${d}.png`) });
    }
  }
});

// stage 7, part 4: what lives, what flies, the wonders
// (name, query, to, what: herd:kind:how | aloft:kind | wonder:kind | '', seconds to it, seconds after it)
for (const [name, q, to, what, before, after, month] of [
  ['live-horses', 'hour=17&ts=1&from=Oral,KZ&train=soviet:express:8', 'Aktobe,KZ', 'herd:horse:run', 170, 9],
  ['live-deer', 'hour=9&ts=1&from=Lyon,FR&train=european:express:7', 'Paris,FR', 'herd:deer:start', 170, 8],
  [
    'live-reindeer',
    'hour=12&ts=1&month=2&from=Murmansk,RU&train=soviet:mixed:9',
    'Petrozavodsk,RU',
    'herd:reindeer:run',
    700,
    9,
  ],
  ['live-kangaroo', 'hour=16&ts=1&from=Perth,AU&train=american:mixed:9', 'Adelaide,AU', 'herd:kangaroo:run', 170, 8],
  ['live-elephants', 'hour=15&ts=1&from=Nairobi,KE&train=indian:express:8', 'Mombasa,KE', 'herd:elephant:walk', 170, 7],
  ['live-camels', 'hour=8&ts=1&from=Turkistan,KZ&train=soviet:mixed:9', 'Qyzylorda,KZ', 'herd:camel:walk', 170, 7],
  ['live-birds', 'hour=9&ts=1&from=Tver,RU&train=soviet:express:8', 'Saint Petersburg,RU', 'aloft:birds', 150, 8],
  ['live-airliner', 'hour=13&ts=1&from=Lyon,FR&train=european:express:7', 'Paris,FR', 'aloft:airliner', 130, 9],
  ['live-airliner-night', 'hour=21&ts=1&from=Lyon,FR&train=european:express:7', 'Paris,FR', 'aloft:airliner', 130, 9],
  ['live-helicopter', 'hour=11&ts=1&from=Lyon,FR&train=european:express:7', 'Paris,FR', 'aloft:helicopter', 130, 7],
  ['live-balloons', 'hour=7&ts=1&from=Lyon,FR&train=european:express:7', 'Paris,FR', 'aloft:balloon', 150, 8],
  [
    'wonder-stars',
    'hour=0&ts=1&month=1&weather=clear&from=Tver,RU&train=soviet:night:8',
    'Saint Petersburg,RU',
    '',
    170,
    0,
  ],
  [
    'wonder-aurora',
    'hour=23&ts=1&month=1&weather=clear&from=Murmansk,RU&train=soviet:night:8',
    'Petrozavodsk,RU',
    'wonder:aurora',
    700,
    70,
  ],
  [
    'wonder-meteor',
    'hour=23&ts=1&month=1&weather=clear&from=Tver,RU&train=soviet:night:8',
    'Saint Petersburg,RU',
    'wonder:meteor',
    170,
    0.45,
  ],
  [
    'wonder-rocket',
    'hour=10&ts=1&from=Qyzylorda,KZ&weather=clear&train=soviet:express:8',
    'Aktobe,KZ',
    'wonder:rocket',
    700,
    13,
  ],
  [
    'wonder-rocket-after',
    'hour=10&ts=1&from=Qyzylorda,KZ&weather=clear&train=soviet:express:8',
    'Aktobe,KZ',
    'wonder:rocket',
    700,
    60,
  ],
  [
    'wonder-rocket-night',
    'hour=22&ts=1&from=Qyzylorda,KZ&weather=clear&train=soviet:express:8',
    'Aktobe,KZ',
    'wonder:rocket',
    700,
    14,
  ],
])
  test(name, async ({ wp }) => {
    test.setTimeout(400000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q });
    const r = await wp.eval(
      ([to, what, before, after]) => {
        const [w, kind, how] = what.split(':');
        TRAFFIC.st.wait = 1e9;
        JOURNEY.go(WORLD.byName(...to.split(',')).id);
        __t.sim(before);
        let n = 0;
        if (w === 'herd') {
          HERD.reset();
          HERD.ask(kind, how);
          for (; n < 400 && !HERD.herd; n++) __t.sim(0.5);
          // (till they are in the frame)
          for (; n < 800 && HERD.herd && HERD.herd.beasts[0].x > CAM.view.position.x + ORIGIN.x + 14; n++) __t.sim(0.1);
        } else if (w === 'aloft') {
          ALOFT.ask(kind);
          for (; n < 60 && !ALOFT.list.length; n++) __t.sim(0.5);
          for (; n < 900 && ALOFT.list.length; n++) {
            const b = ALOFT.list[0],
              d = Math.abs(b.x - CAM.view.position.x - ORIGIN.x);
            if (d < (CAM.view.position.z - b.z) * 0.1) break;
            __t.sim(0.1);
          }
        } else if (w === 'wonder') {
          WONDER.ask(kind);
          for (; n < 600 && !(kind === 'aurora' || WONDER.count[kind]); n++) __t.sim(0.25);
          __t.sim(after);
        }
        __t.render();
        return {
          n,
          x: TRAIN.st.x,
          v: TRAIN.st.v,
          herd: HERD.count,
          aloft: ALOFT.count,
          wonder: WONDER.count,
          clear: WONDER.clear,
          a: CLIME.here.a,
          text: WONDER.text(),
        };
      },
      [to, what, before, after]
    );
    console.log(name, JSON.stringify(r));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });

/* The tunnels through the hills (js/tube.js). */
for (const [name, q, a, b, stage] of [
  ['hill-alps-in', 'hour=13', 'Innsbruck,AT', 'Bolzano,IT', 'in'],
  ['hill-alps', 'hour=13', 'Innsbruck,AT', 'Bolzano,IT', 'mid'],
  ['hill-alps-out', 'hour=16', 'Innsbruck,AT', 'Bolzano,IT', 'out'],
  ['hill-alps-night', 'hour=22', 'Innsbruck,AT', 'Bolzano,IT', 'mid'],
  ['hill-alps-winter', 'hour=12&month=1', 'Innsbruck,AT', 'Bolzano,IT', 'in'],
  ['hill-alps-snow', 'hour=12&month=1', 'Innsbruck,AT', 'Bolzano,IT', 'mid'],
  ['hill-japan', 'hour=11', 'Nagano,JP', 'Takasaki,JP', 'in'],
  ['hill-andes', 'hour=15&hemi=W', 'Cusco,PE', 'Arequipa,PE', 'mid'],
])
  test(name, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: q + '&ts=1&from=' + a });
    const at = await wp.eval(
      ([b, stage]) => {
        JOURNEY.go(WORLD.byName(...b.split(',')).id);
        const x = () => TRAIN.st.x;
        let L = null;
        for (let n = 0; n < 60 && !L; n++) {
          skip(240);
          for (let i = 0; i < 200 && !L; i++) {
            __t.sim(1);
            L = TUBE.hills.find(h => h.x0 > x() + 300 && h.L > (stage === 'mid' ? 380 : 0));
          }
        }
        if (!L) return null;
        const to = stage === 'mid' ? L.x : stage === 'out' ? L.x1 + 70 : L.x0 - 40;
        for (let i = 0; i < 4000 && x() < to; i++) __t.sim(0.25);
        __t.sim(0.5);
        HUD.update(true);
        MAP.draw();
        STRIP.draw(true);
        __t.render();
        return { x: x() - L.x0, L: L.L, shape: L.shape, built: L.built, near: CLIME.at(L.x).near };
      },
      [b, stage]
    );
    console.log(name, JSON.stringify(at));
    await wp.page.screenshot({ path: path.join(OUT, name + '.png') });
  });

/* the postcards: cities of every kind, at hours and seasons of every kind */
test('cards', async ({ wp }) => {
  test.setTimeout(600000);
  await wp.page.setViewportSize({ width: 1500, height: 1340 });
  await wp.boot({ query: 'hour=12' });
  await wp.eval(async () => {
    const LIST = [
        ['Paris,FR', '2026-05-12T17:10Z', 'eur-electric,eur-coach'],
        ['Moscow,RU', '2026-01-15T11:00Z', 'sov-electric,sov-sleeper'],
        ['Istanbul,TR', '2026-09-02T16:20Z', 'eur-electric,eur-coach'],
        ['Cairo,EG', '2026-07-02T05:00Z', 'eur-diesel,eur-van'],
        ['Rio de Janeiro,BR', '2026-02-02T15:00Z', 'am-road,am-boxcar'],
        ['Kyoto,JP', '2026-11-20T21:30Z', 'asia-electric,asia-sleeper'],
        ['Almaty,KZ', '2026-10-20T04:00Z', 'sov-freight-diesel,sov-boxcar,sov-tank'],
        ['Lhasa,CN', '2026-06-20T06:00Z', 'asia-diesel,asia-sleeper'],
        ['New York City,US', '2026-12-20T02:00Z', 'am-streamliner,am-coach'],
        ['Tver,RU', '2026-06-20T20:30Z', 'sov-shunter,sov-hopper'],
        ['Jaipur,IN', '2026-03-20T07:00Z', 'ind-electric,ind-sleeper'],
        ['Norilsk,RU', '2026-01-10T06:00Z', 'sov-freight-diesel,sov-tank'],
        ['Valencia,ES', '2026-08-10T12:00Z', 'eur-electric,eur-coach'],
        ['Kano,NG', '2026-04-10T12:00Z', 'ind-diesel,ind-van'],
        ['Samarkand,UZ', '2026-04-10T03:00Z', 'sov-electric,sov-sleeper'],
      ],
      box = document.createElement('div');
    box.style.cssText =
      'position:fixed;inset:0;z-index:99;background:#456;display:flex;flex-wrap:wrap;gap:10px;padding:10px';
    document.body.append(box);
    for (const [n, t, tr] of LIST) {
      const id = WORLD.byName(...n.split(','));
      if (!id) {
        console.log('no such city', n);
        continue;
      }
      const c = document.createElement('canvas');
      c.style.cssText = 'width:480px;height:320px;flex:none';
      if (LIST.length > 12) c.style.cssText = 'width:362px;height:241px;flex:none';
      box.append(c);
      await CARD.draw(c, id.id, { n: 1, t: Date.parse(t), no: 37, at: 12480, tr, w: '', h: -1 }, 480);
    }
  });
  await wp.page.screenshot({ path: 'review/cards.png' });
});

/* the log's pages, after some journeys */
test('book', async ({ wp }) => {
  test.setTimeout(600000);
  await wp.boot({ query: 'hour=15&ts=240&from=Lisbon,PT' });
  await wp.eval(() => {
    const go = n => {
      JOURNEY.go(WORLD.byName(...n.split(',')).id);
      const r = JOURNEY.route;
      for (let i = 0; i < 20000 && JOURNEY.route === r && JOURNEY.st.phase !== 'arrived'; i++) JOURNEY.advance(10);
    };
    for (const n of [
      'Vienna,AT',
      'Moscow,RU',
      'Tokyo,JP',
      'Bangkok,TH',
      'Mumbai,IN',
      'Istanbul,TR',
      'Cape Town,ZA',
      'Cairo,EG',
    ])
      go(n);
    skip(1);
    __t.sim(2);
    __t.render();
  });
  const shot = async n => {
    await wp.page.waitForTimeout(1500);
    await wp.page.screenshot({ path: `review/book-${n}.png` });
  };
  await wp.eval(() => {
    BOOK.arrive(JOURNEY.route.to);
    __t.sim(4);
  });
  await shot('arrival');
  await wp.eval(() => BOOK.open(true));
  for (const t of ['journey', 'map', 'cards', 'atlas']) {
    await wp.page.click(`#book button[data-arg="${t}"]`);
    await shot(t);
  }
  await wp.page.locator('#book button[data-act="land"].been').first().click();
  await shot('country');
  await wp.page.click('#book button[data-arg="cards"]');
  await wp.page.locator('#book button[data-act="card"]').first().click();
  await shot('card');
});

/* the doors: a passenger train at a platform, vans at the goods terminal; as the frame is there, and near */
test('doors', async ({ wp }) => {
  test.setTimeout(600000);
  for (const [n, from, to, train] of [
    ['eur', 'Vienna,AT', 'Budapest,HU', 'european:express:7'],
    ['sov', 'Tver,RU', 'Moscow,RU', 'soviet:night:8'],
    ['box', 'Vienna,AT', 'Budapest,HU', 'european:box:10'],
    ['coal', 'Tver,RU', 'Saint Petersburg,RU', 'soviet:bulk:12'],
  ]) {
    await wp.boot({ query: `hour=12&ts=240&from=${from}&train=${train}` });
    await wp.eval(
      ([to, n]) => {
        if (n === 'box') TRAIN.set({ custom: ['eur-electric', ...Array(9).fill('eur-van')].map(name => ({ name })) });
        JOURNEY.go(WORLD.byName(...to.split(',')).id);
        for (let i = 0; i < 6000 && !(JOURNEY.st.phase === 'arrived' && LINE.standing()); i++) __t.sim(0.5);
        __t.sim(14);
        __t.render();
      },
      [to, n]
    );
    await wp.page.screenshot({ path: `review/doors-${n}.png` });
    await wp.eval(() => {
      CAM.focus(3);
      __t.sim(5);
      __t.render();
    });
    await wp.page.screenshot({ path: `review/doors-${n}-near.png` });
  }
});

/* every award is won; a paint that none opens yet (`soon`) gets one of its own */
const won = wp =>
  wp.eval(() => {
    for (const k in AWARDS.PAINTS)
      if (AWARDS.PAINTS[k].soon) AWARDS.LIST.push({ id: 'soon-' + k, name: k, of: 1, get: () => 1, paint: k });
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
  });
/* what the awards give (js/flair.js): the heads of every theme with all of the ornaments; every paint */
test('flair', async ({ wp }) => {
  test.setTimeout(900000);
  await wp.boot({ query: 'hour=14&from=Vienna,AT&train=european:express:5&dof=0' });
  const all = await wp.eval(() => {
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    for (const c of WORLD.cities)
      if (WORLD.countries[c.country].iso === 'JP') LOG.stop(c.id, false, 1, Date.now() - 1e9, []);
    CFG.train.deco = { on: ['plate', 'names', 'boards', 'wreath', 'bunting', 'flag', 'buoy'], name: 'Polar Star' };
    __t.props({ postcards: false, zoom: 200 });
    for (const c of WORLD.countries.slice(0, 60)) LOG.S.countries[c.iso] ||= [1, 1];
    return STOCK.names().filter(n => STOCK.DEFS[n].kind === 'loco' && !STOCK.DEFS[n].part);
  });
  const COACH = { sov: 'sov-sleeper', eur: 'eur-coach', am: 'am-coach', asia: 'asia-coach', ind: 'ind-sleeper' };
  for (const n of all) {
    await wp.eval(
      ([list]) => {
        TRAIN.set({ custom: list.map(name => ({ name })), made: true, auto: false });
        CAM.focus(0);
        __t.sim(6);
        // (from right before it)
        CAM.view.position.x = TRAIN.head() - TRAIN.vehicles()[0].length / 2;
        CAM.view.updateMatrixWorld();
        __t.render();
      },
      [[n, COACH[n.split('-')[0]]]]
    );
    await wp.page.screenshot({ path: `review/flair-${n}.png`, clip: { x: 160, y: 380, width: 960, height: 300 } });
  }
});
test('paints', async ({ wp }) => {
  test.setTimeout(900000);
  await wp.boot({ query: 'hour=14&from=Vienna,AT&train=european:express:5&dof=0' });
  const all = await wp.eval(() => {
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    __t.props({ postcards: false, zoom: 170 });
    return AWARDS.told();
  });
  const L = ['eur-electric', 'sov-electric', 'am-streamliner', 'asia-express', 'ind-electric'],
    C = ['eur-coach', 'sov-sleeper', 'am-coach', 'asia-coach', 'ind-sleeper'];
  for (const [i, p] of all.entries()) {
    await wp.eval(
      ([p, l, c]) => {
        CFG.train.paint = p;
        TRAIN.set({ custom: [l, c, c].map(name => ({ name })), made: true, auto: false });
        CAM.focus(0);
        __t.sim(5);
        CAM.view.position.x = TRAIN.head() - TRAIN.vehicles()[0].length;
        CAM.view.updateMatrixWorld();
        __t.render();
      },
      [p, L[i % 5], C[i % 5]]
    );
    await wp.page.screenshot({ path: `review/paint-${p}.png`, clip: { x: 0, y: 400, width: 1280, height: 230 } });
  }
});
/* the paints with pictures (js/art.js; SHOT=moon,atlas: these alone), out on the line, on trains of every theme, near and
   by night: "art", then "art sheet" (review/sheet-art.png, sheet-artnear.png) */
const PAINTS = (process.env.SHOT || '').split(',').filter(Boolean);
/* a train in a paint, taken so that its x from `a` to `b` (m behind its head) fills the picture's width */
async function artShot(wp, path, paint, list, a, b, { up = 5.2, down = -0.6 } = {}) {
  const clip = await wp.eval(
    ([paint, list, a, b, up, down]) => {
      CFG.train.paint = paint;
      TRAIN.set({ custom: list.map(name => ({ name })), made: true, auto: false });
      CAM.view.zoom = 1;
      CAM.view.clearViewOffset();
      CAM.focus(0);
      __t.sim(3);
      const L = TRAIN.vehicles().reduce((n, v) => n + v.length, 0),
        [m, n] = [a, b ?? L].map(v => TRAIN.head() - v),
        at = (x, y) => new THREE.Vector3(x, y, 0).project(CAM.view);
      CAM.view.position.x = (m + n) / 2;
      // (nearer, or further, until it is as wide as the picture)
      CAM.view.zoom *= 1.96 / (at(m, 2).x - at(n, 2).x);
      CAM.view.updateProjectionMatrix();
      CAM.view.updateMatrixWorld();
      // (… and in the middle of it, seen from where one stands)
      const mid = at((m + n) / 2, (up + down) / 2).y;
      CAM.view.setViewOffset(innerWidth, innerHeight, 0, (-mid * innerHeight) / 2, innerWidth, innerHeight);
      __t.render();
      const [t, f] = [at((m + n) / 2, up), at((m + n) / 2, down)].map(v => ((1 - v.y) / 2) * innerHeight),
        y = Math.max(0, t);
      return { x: 0, y, width: innerWidth, height: Math.min(innerHeight, f) - y };
    },
    [paint, list, a, b, up, down]
  );
  await wp.page.screenshot({ path, clip });
}
async function artLine(wp, hour, zoom, deco = []) {
  await wp.page.setViewportSize({ width: 1600, height: 900 });
  await wp.boot({ query: `hour=${hour}&from=Tver,RU&train=european:express:5&dof=0&ts=20&weather=clear` });
  await won(wp);
  return wp.eval(
    ([zoom, deco]) => {
      CFG.train.deco = { on: deco };
      __t.props({ postcards: false, zoom });
      JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
      __t.sim(70);
      // (nothing over the picture)
      for (const e of document.body.children) if (e.id !== 'c') e.style.display = 'none';
      return {
        paints: ['', ...Object.keys(AWARDS.PAINTS).filter(k => ART.has(k))],
        locos: STOCK.names().filter(n => STOCK.DEFS[n].kind === 'loco' && !STOCK.DEFS[n].part),
      };
    },
    [zoom, deco]
  );
}
test('art', async ({ wp }) => {
  test.setTimeout(1500000);
  const T5 = [
    ['eur-electric', 'eur-coach', 'eur-coach', 'eur-coach'],
    ['sov-electric', 'sov-sleeper', 'sov-sleeper', 'sov-sleeper'],
    ['am-streamliner', 'am-coach', 'am-coach', 'am-coach'],
    ['asia-hs-end', 'asia-coach', 'asia-coach', 'asia-coach'],
    ['ind-diesel', 'ind-sleeper', 'ind-sleeper', 'ind-sleeper'],
  ];
  for (const hour of [13, 23]) {
    // (with the plate and the boards, in the paint's colours)
    const all = (await artLine(wp, hour, 150, ['plate', 'boards'])).paints.filter(
      k => !PAINTS.length || PAINTS.includes(k || 'own')
    );
    for (const p of all)
      for (const l of hour === 13 ? T5 : [T5[1]]) {
        const n = `${p || 'own'}-${l[0]}${hour === 13 ? '' : '-night'}`;
        await wp.eval(() => __t.props({ zoom: 150 }));
        await artShot(wp, `review/art-${n}.png`, p, l, 0, 60);
        if (l !== T5[1] && l !== T5[0]) continue;
        await wp.eval(() => __t.props({ zoom: 300 }));
        await artShot(wp, `review/artnear-${n}.png`, p, l, 0, 32);
      }
  }
});
/* a whole train in each paint as the wallpaper shows it, from the side, by day and by night:
   review/arttrain-*.png */
test('art trains', async ({ wp }) => {
  test.setTimeout(1500000);
  const T = {
    khokhloma: ['sov-electric', 'sov-sleeper', 'sov-sleeper', 'sov-diner', 'sov-sleeper'],
    sakura: ['asia-hs-end', 'asia-hs-car', 'asia-hs-car', 'asia-hs-car', 'asia-hs-end'],
    palace: ['ind-electric', 'ind-sleeper', 'ind-sleeper', 'ind-pantry', 'ind-sleeper'],
    artdeco: ['eur-electric', 'eur-coach', 'eur-coach', 'eur-bistro', 'eur-coach'],
    route: ['am-streamliner', 'am-coach', 'am-lounge', 'am-coach', 'am-coach'],
    ornament: ['sov-freight-diesel', 'sov-sleeper', 'sov-sleeper', 'sov-diner', 'sov-sleeper'],
    porcelain: ['asia-electric', 'asia-coach', 'asia-coach', 'asia-coach', 'asia-coach'],
    pharaoh: ['eur-diesel', 'eur-coach', 'eur-coach', 'eur-coach', 'eur-coach'],
    muertos: ['am-road', 'am-coach', 'am-coach', 'am-coach', 'am-coach'],
  };
  for (const hour of [13, 22]) {
    await artLine(wp, hour, 100);
    for (const p of PAINTS.length ? PAINTS : Object.keys(T)) {
      const n = `${p}${hour === 13 ? '' : '-night'}`;
      await artShot(wp, `review/arttrain-${n}.png`, p, T[p] || T.artdeco, -3, 64, { up: 9, down: -3 });
    }
  }
});
/* the closed wagons in the paints of SHOT: review/artcar-*.png, then "art sheet" */
test('art wagons', async ({ wp }) => {
  test.setTimeout(900000);
  await artLine(wp, 13, 220);
  const T = [
    ['sov-boxcar', 'sov-hopper', 'sov-tank'],
    ['eur-van', 'eur-hopper', 'eur-tank'],
    ['am-boxcar', 'am-autorack', 'am-caboose'],
    ['am-hopper', 'am-tank', 'asia-hopper'],
    ['asia-boxcar', 'asia-carrier', 'asia-tank'],
    ['ind-van', 'ind-tank', 'ind-brake'],
  ];
  for (const p of PAINTS.length ? PAINTS : ['moon', 'aurora', 'breeze', 'express'])
    for (const l of T)
      await artShot(wp, `review/artcar-${p}-${l[0]}.png`, p, ['sov-shunter', ...l], 8, null, { up: 6.4 });
});
/* every locomotive from near in one paint (SHOT=moon), or some of them in several (SHOT=moon,atlas):
   review/artloco-*.png, then "art sheet" */
test('art locos', async ({ wp }) => {
  test.setTimeout(900000);
  const { locos } = await artLine(wp, 13, 300),
    some = [
      'sov-electric',
      'sov-emu-end',
      'eur-electric',
      'eur-hs-end',
      'am-road',
      'asia-electric',
      'asia-hs-end',
      'ind-diesel',
    ],
    list = PAINTS.length ? PAINTS : ['moon'];
  for (const p of list)
    for (const n of list.length > 1 ? some.filter(n => locos.includes(n)) : locos)
      await artShot(wp, `review/artloco-${p}-${n}.png`, p, [n], -0.5, null, { up: 5.6 });
});
test('art sheet', async ({ page }) => {
  await sheet(page, 'art', 1300, 2);
  await sheet(page, 'artnear', 1600, 1);
  await sheet(page, 'artloco', 1000, 2);
  await sheet(page, 'artcar', 1200, 2);
  await sheet(page, 'arttrain', 1600, 1);
});
/* pictures put one under another: SHEET of review/<prefix>-*.png */
async function sheet(page, prefix, w, cols = 1) {
  const fs = require('fs'),
    names = fs
      .readdirSync('review')
      .filter(f => f.startsWith(prefix + '-') && f.endsWith('.png'))
      .filter(f => !prefix.startsWith('art') || !PAINTS.length || PAINTS.some(p => f.includes('-' + p)));
  if (!names.length) return;
  await page.setViewportSize({ width: w * cols, height: 2000 });
  await page.setContent(
    `<body style="margin:0;background:#222;display:flex;flex-wrap:wrap">${names
      .map(
        f =>
          `<div style="position:relative;font:13px sans-serif;color:#fff"><img width="${w}" style="display:block" src="data:image/png;base64,${fs
            .readFileSync('review/' + f)
            .toString(
              'base64'
            )}"><span style="position:absolute;left:4px;top:2px">${f.slice(prefix.length + 1, -4)}</span></div>`
      )
      .join('')}</body>`
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: `review/sheet-${prefix}.png`, fullPage: true });
}
test('award sheets', async ({ page }) => {
  await sheet(page, 'flair', 960, 2);
  await sheet(page, 'paint', 900, 2);
  await sheet(page, 'nose', 640, 3);
});
/* … from near: by day and by night; the page of medals, the one that slides in, the depot's tab */
test('awards ui', async ({ wp }) => {
  test.setTimeout(900000);
  for (const [n, hour, train, paint, on] of [
    [
      'day',
      14,
      ['eur-electric', 'spec-view', 'eur-coach', 'spec-work'],
      '',
      ['plate', 'boards', 'wreath', 'bunting', 'flag', 'buoy'],
    ],
    ['primer', 10, ['sov-electric', 'sov-sleeper', 'sov-sleeper'], 'primer', ['plate']],
    ['snow', 13, ['sov-freight-diesel', 'sov-tank', 'sov-tank'], '', ['rotary']],
    ['stars', 22, ['ind-electric', 'ind-sleeper', 'spec-work'], 'stars', ['spooky']],
    ['rosy', 23, ['asia-diesel', 'asia-coach', 'asia-coach'], 'gold', ['rosy']],
  ]) {
    await wp.boot({
      query: `hour=${hour}&from=Tver,RU&train=european:express:5&dof=0&ts=20&weather=clear${n === 'snow' ? '&month=1' : ''}`,
    });
    await wp.eval(
      ([list, paint, n, on]) => {
        for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
        for (const c of WORLD.cities)
          if (WORLD.countries[c.country].iso === 'JP') LOG.stop(c.id, false, 1, Date.now() - 1e9, []);
        CFG.train.deco = { on };
        for (const c of WORLD.countries.slice(0, 60)) LOG.S.countries[c.iso] ||= [1, 1];
        CFG.train.paint = paint;
        __t.props({ postcards: false, zoom: 200 });
        TRAIN.set({ custom: list.map(name => ({ name })), made: true, auto: false });
        JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
        __t.sim(60);
        CAM.focus(0);
        __t.sim(6);
        __t.render();
      },
      [train, paint, n, on]
    );
    await wp.page.screenshot({ path: `review/near-${n}.png` });
    await wp.eval(() => (CAM.focus(1), __t.sim(6), __t.render()));
    await wp.page.screenshot({ path: `review/near-${n}-coach.png` });
  }
  await wp.eval(() => {
    delete LOG.S.awards.rocket1;
    LOG.S.road = 123456;
    BOOK.won([AWARDS.BY.equator1]);
    __t.sim(3);
    __t.render();
  });
  await wp.page.waitForTimeout(1200);
  await wp.page.screenshot({ path: 'review/award-pin.png' });
  await wp.page.click('#trainbtn');
  await wp.page.click('#depot button[data-arg="wear"]');
  await wp.page.screenshot({ path: 'review/award-depot.png' });
  await wp.eval(() => BOOK.open(true, null, 'awards'));
  await wp.page.screenshot({ path: 'review/award-page.png' });
  await wp.page.click('#book button[data-act="next"]');
  await wp.page.click('#book button[data-act="next"]');
  await wp.page.screenshot({ path: 'review/award-page3.png' });
  await wp.page.click('#book button[data-arg="journey"]');
  await wp.page.screenshot({ path: 'review/award-journey.png' });
});

/* the special cars in the showroom: SHEET of review/spec-*.png */
test('specials', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.page.setViewportSize({ width: 1400, height: 520 });
  for (const n of ['spec-rotary', 'spec-view', 'spec-work'])
    for (const [k, q] of [
      ['side', 'az=90&el=8&hour=14'],
      ['front', 'az=40&el=12&hour=10'],
      ['night', 'az=80&el=8&hour=23'],
    ]) {
      await wp.boot({ page: 'models.html', query: `m=${n}&d=46&look=0,2.4,0&${q}` });
      // (the crane is up after five seconds at a stand; from the front: as it goes)
      await wp.eval(([k]) => (__t.sim(k === 'front' ? 0.1 : 8), __t.render()), [k]);
      await wp.page.screenshot({ path: `review/spec-${n.slice(5)}-${k}.png` });
    }
});
test('special sheet', async ({ page }) => {
  await sheet(page, 'spec', 700, 3);
});

/* the awards' cars (js/stock-award.js); SHOT picks some of them: review/award-car-*.png */
test('award cars', async ({ wp }) => {
  test.setTimeout(900000);
  await wp.page.setViewportSize({ width: 1400, height: 520 });
  for (const n of ['samovar', 'panorama', 'maharaja', 'saloon', 'dome', 'yurt'].filter(
    n => !process.env.SHOT || process.env.SHOT.includes(n)
  ))
    for (const [k, q] of [
      ['side', 'az=90&el=9&hour=14&d=46'],
      ['quarter', 'az=52&el=13&hour=11&d=44'],
      ['near', 'az=78&el=8&hour=14&d=20'],
      ['night', 'az=80&el=9&hour=23&d=46'],
      ['second', 'az=112&el=12&hour=14&d=46&livery=1&doors=1'],
    ]) {
      await wp.boot({ page: 'models.html', query: `m=award-${n}&look=0,2.4,0&${q}` });
      await wp.eval(() => (__t.sim(6), __t.render()));
      await wp.page.screenshot({ path: `review/award-car-${n}-${k}.png` });
    }
});
/* … all of them by night; each in a train on the wallpaper, where they smoke too */
test('award cars night', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1900, height: 620 });
  for (const [k, q] of [
    ['a', 'm=award-samovar,award-panorama,award-maharaja&look=0,2,0'],
    ['b', 'm=award-saloon,award-dome,award-yurt&look=0,2,0'],
  ]) {
    await wp.boot({ page: 'models.html', query: `${q}&az=90&el=9&d=74&hour=23` });
    await wp.eval(() => (__t.sim(6), __t.render()));
    await wp.page.screenshot({ path: `review/award-cars-night-${k}.png` });
  }
});
test('award cars train', async ({ wp }) => {
  test.setTimeout(600000);
  for (const [k, from, to, hour, list] of [
    ['ru', 'Tver,RU', ['Moscow', 'RU'], 14, ['sov-electric', 'sov-sleeper', 'award-samovar', 'sov-sleeper']],
    ['kz', 'Tver,RU', ['Moscow', 'RU'], 22, ['sov-electric', 'award-samovar', 'award-yurt', 'sov-first']],
    ['eu', 'Paris,FR', ['Brussels', 'BE'], 13, ['eur-electric', 'eur-coach', 'award-saloon', 'eur-coach']],
    ['in', 'Paris,FR', ['Brussels', 'BE'], 17, ['eur-electric', 'award-maharaja', 'award-panorama', 'award-dome']],
  ]) {
    await wp.boot({ query: `hour=${hour}&from=${from}&ts=20&weather=clear&dof=0` });
    await wp.eval(
      ([list, to]) => {
        __t.props({ postcards: false, zoom: 200 });
        TRAIN.set({ custom: list.map(name => ({ name })), made: true, auto: false });
        JOURNEY.go(WORLD.byName(...to).id);
        __t.sim(60);
        CAM.focus(2);
        __t.sim(6);
        __t.render();
      },
      [list, to]
    );
    await wp.page.screenshot({ path: `review/award-train-${k}.png` });
  }
});
