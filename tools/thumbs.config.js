// The depot's thumbnails: powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/thumbs.config.js
// → js/data/thumbs.js (run it again when a vehicle's model or its first livery changes)
const path = require('path');
const base = require('../playwright.config.js');

module.exports = {
  ...base,
  testDir: __dirname,
  testMatch: /thumbs\.spec\.js/,
  workers: 1,
  webServer: { ...base.webServer, cwd: path.resolve(__dirname, '..') },
};
