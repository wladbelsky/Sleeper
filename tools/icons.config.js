// The app's icons out of icons/icon.svg: powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/icons.config.js
module.exports = {
  testDir: __dirname,
  testMatch: /icons\.spec\.js/,
  reporter: 'list',
  use: { browserName: 'chromium', deviceScaleFactor: 1 },
};
