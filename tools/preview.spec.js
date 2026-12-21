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
  { name: 'high-standing', query: 'hour=12', run: 3 },
  { name: 'west-cruise', query: 'hemi=W&hour=10&ts=60', to: ['Los Angeles', 'US'], run: 60 },
];
for (const s of SHOTS)
  test(s.name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: s.query });
    await wp.eval(
      ([s]) => {
        if (s.to) JOURNEY.go(WORLD.byName(s.to[0], s.to[1]).id);
        __t.sim(s.run);
        HUD.update(true);
        MAP.draw();
        __t.render();
      },
      [s]
    );
    await wp.page.screenshot({ path: path.join(OUT, s.name + '.png') });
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
    ONCOMING.st.wait = 0;
    __t.sim(0.1);
    while (ONCOMING.st.x > TRAIN.st.x - 30) __t.sim(0.5);
    HUD.update(true);
    MAP.draw();
    __t.render();
  });
  await wp.page.screenshot({ path: path.join(OUT, 'models-on-the-line.png') });
});
