// Review sheets of the stage: the hemisphere maps with a journey under way, and the ask card (review/*.png)
const fs = require('fs'),
  path = require('path');
const { test } = require('../tests/support/harness');
const OUT = path.resolve(__dirname, '..', 'review');
fs.mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { name: 'east-transsib', query: 'ts=240', to: ['Vladivostok', 'RU'], run: 1500 },
  { name: 'east-europe-asia', query: 'ts=240', to: ['Lisbon', 'PT'], run: 600 },
  { name: 'east-ferry', query: 'ts=240', to: ['Auckland', 'NZ'], run: 0 },
  { name: 'west-coast-to-coast', query: 'hemi=W&ts=240', to: ['Los Angeles', 'US'], run: 500 },
];
for (const s of SHOTS)
  test(s.name, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1920, height: 1080 });
    await wp.boot({ query: s.query });
    await wp.eval(
      ([s]) => {
        JOURNEY.go(WORLD.byName(s.to[0], s.to[1]).id);
        __t.sim(s.run);
        HUD.update(true);
        MAP.draw();
        document.getElementById('splash').remove(); // (its fade needs frames the harness does not run)
      },
      [s]
    );
    await wp.page.screenshot({ path: path.join(OUT, s.name + '.png') });
  });

test('ask-card', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 1920, height: 1080 });
  await wp.boot();
  const [x, y] = await wp.eval(() => MAP.cityScreen(WORLD.byName('Tokyo', 'JP').id));
  await wp.page.mouse.move(x, y);
  await wp.page.mouse.click(x, y);
  await wp.eval(() => {
    MAP.draw();
    document.getElementById('splash').remove();
  });
  await wp.page.screenshot({ path: path.join(OUT, 'ask-card.png') });
});
