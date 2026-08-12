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

// Finds the single matching key's own page from the search results table.
// First-pass selector: any link into a key detail page
// ("/p/<project>/source-language/_<id>"). Q2 confirmed the search always
// returns exactly one row for an exact key, so .first() is safe.
async function findKeyPageUrl(page, project, key) {
  await page.goto(searchUrl(project, key), { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  // An expired storageState makes every navigation land on /login -- catch
  // that here so it surfaces as a distinct error instead of masquerading as
  // "key not found" for every single key.
  if (/\/login(\/|$)/.test(new URL(page.url()).pathname)) {
    throw new Error('Localazy session expired — re-run: node bin/upload-localazy-screenshots.js --login');
  }
  const link = page.locator(`a[href*="/p/${project}/source-language/_"]`).first();
  if ((await link.count()) === 0) return null;
  const href = await link.getAttribute('href');
  return href ? new URL(href, 'https://localazy.com').toString() : null;
}

// Uploads `file` from the key's own Screenshots tab -- attaching it there
// (instead of the project-wide bulk uploader) scopes the screenshot to
// this exact key directly, so no OCR link-approval step is needed.
async function uploadScreenshot(page, { project, key, file }) {
  const keyUrl = await findKeyPageUrl(page, project, key);
  if (!keyUrl) return { ok: false, reason: 'key not found in search results' };
  await page.goto(`${keyUrl}#screenshots`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  // Prefer an accept="image/*"-style input first -- a screenshot widget's
  // file input very likely narrows to images, which scopes past unrelated
  // file inputs elsewhere on the page (project-wide import, avatar, etc).
  // Still a first-pass guess pending live DOM calibration, not a guarantee.
  let input = page.locator('input[type="file"][accept*="image"]').first();
  if ((await input.count()) === 0) {
    input = page.locator('input[type="file"]').first();
  }
  if ((await input.count()) === 0) return { ok: false, reason: 'no file input found on screenshots tab' };
  await input.setInputFiles(file);
  await page.waitForTimeout(1500); // upload request + thumbnail render
  return { ok: true };
}

module.exports = { launch, interactiveLogin, searchUrl, findKeyPageUrl, uploadScreenshot };
