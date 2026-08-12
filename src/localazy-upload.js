const fs = require('fs');
const path = require('path');

// Playwright only needed for real browser runs -- lazy require so
// --dry-run and unit tests of the pure helpers below never need it
// installed, same reasoning as src/browser-shot.js's loadPlaywright().
function loadPlaywright() {
  try {
    return require('@playwright/test').chromium;
  } catch (e) {
    throw new Error('playwright not installed — run: npm i && npx playwright install chromium');
  }
}

async function launch({ headed } = {}) {
  return loadPlaywright().launch({ headless: !headed });
}

// Localazy auth is Google SSO -- Playwright cannot fill Google's login
// form unattended (2FA/consent screens vary per account), so this opens a
// headed browser, waits for a human to finish the Google round-trip, then
// saves the resulting storageState to reuse headlessly on every later run.
async function interactiveLogin(browser, { loginUrl, storageStatePath }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(loginUrl, { waitUntil: 'load' });
  console.log('Complete Google sign-in in the opened browser window...');
  // Landing on any URL that is not /login is the signal the SSO round-trip
  // finished -- Localazy's project pages redirect unauthenticated sessions
  // back to /login, same pattern as browser-shot.js's login wait.
  await page.waitForURL((u) => !/\/login(\/|$)/.test(u.pathname), { timeout: 300000 });
  const state = await context.storageState();
  fs.mkdirSync(path.dirname(storageStatePath), { recursive: true });
  fs.writeFileSync(storageStatePath, JSON.stringify(state));
  await context.close();
  return state;
}

// Localazy key IDs are opaque hashes (e.g. "_a6422522009095121353"), not
// the key name -- this is the only entry point that reaches a key's own
// page, by searching the source-language table filtered to that key.
function searchUrl(project, key) {
  return `https://localazy.com/p/${project}/source-language?sort=-1&sortBy=key&pageSize=100&search=${encodeURIComponent(key)}`;
}

module.exports = { launch, interactiveLogin, searchUrl };
