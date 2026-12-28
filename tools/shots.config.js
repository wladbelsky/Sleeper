// The pictures of README.md and the Workshop's thumbnail: see tools/shots.spec.js
const path = require('path');
const base = require('../playwright.config.js');

module.exports = {
  ...base,
  testDir: __dirname,
  testMatch: /shots\.spec\.js/,
  workers: 3,
  webServer: { ...base.webServer, cwd: path.resolve(__dirname, '..') },
};
