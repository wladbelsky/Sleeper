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
