// The postcards' cut-outs: powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/cards.config.js
// → js/data/cards.js (run it again when a landmark, a town's style or a vehicle's first livery changes)
const path = require('path');
const base = require('../playwright.config.js');

module.exports = {
  ...base,
  testDir: __dirname,
  testMatch: /cards\.spec\.js/,
  workers: 1,
  webServer: { ...base.webServer, cwd: path.resolve(__dirname, '..') },
};
