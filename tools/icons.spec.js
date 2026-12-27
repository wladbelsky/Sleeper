// icons/icon.svg → the PNGs the manifest and the page name. `maskable`: a system cuts it to a shape of its own (a circle,
// a drop), so the drawing is smaller, the wall round it larger.
const fs = require('fs'),
  path = require('path');
const { test } = require('@playwright/test');
const dir = path.resolve(__dirname, '..', 'icons');

const OUT = [
  ['icon-32', 32, 1],
  ['icon-180', 180, 1],
  ['icon-192', 192, 1],
  ['icon-512', 512, 1],
  ['icon-maskable', 512, 0.88],
];
test('icons', async ({ page }) => {
  const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
  for (const [name, n, k] of OUT) {
    const pad = ((1 / k - 1) * 512) / 2,
      box = `viewBox="${-pad} ${-pad} ${512 + 2 * pad} ${512 + 2 * pad}"`;
    await page.setViewportSize({ width: n, height: n });
    await page.setContent(
      `<body style="margin:0">${svg.replace(/viewBox="[^"]*"/, box + ` width="${n}" height="${n}" style="display:block"`)}</body>`
    );
    await page.screenshot({ path: path.join(dir, name + '.png') });
  }
});
