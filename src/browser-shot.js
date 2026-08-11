const fs = require('fs');
const path = require('path');

// Playwright only needed for --shots — lazy require so the usage-scan phase
// and unit tests don't need a browser installed.
function loadPlaywright() {
  try {
    return require('@playwright/test').chromium;
  } catch (e) {
    throw new Error('playwright not installed — run: npm i && npx playwright install chromium');
  }
}

async function launch() {
  return loadPlaywright().launch();
}

// Logs in once and returns a storageState to reuse across contexts — logging
// in per-screenshot hammers the login endpoint and trips the app's own
// throttling, which leaves the submit button permanently disabled.
async function loginAndGetStorageState(browser, feHost, { username, password }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    // 'load' (not 'domcontentloaded') — fill() before the app hydrates sets
    // the raw DOM value without reaching React state, leaving the submit
    // button permanently disabled since getValidInput() never sees it.
    await page.goto(`${feHost}/login`, { waitUntil: 'load' });
    await page.locator('#email').fill(username);
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /log ?in/i }).click();
    await page.waitForURL((u) => !/\/login(\/|$)/.test(u.pathname), { timeout: 30000 });
    await page.getByRole('button', { name: /^skip$/i }).click({ timeout: 3000 }).catch(() => {});
    return await context.storageState();
  } finally {
    await context.close();
  }
}

// Interpolated keys ("{count} voucher packs" / "Edit {name}") won't render
// literally — match on the longest literal segment between placeholders,
// since the leading segment alone can be empty or too short to anchor on.
function anchorText(text) {
  const segments = text
    .split(/\{[^}]*\}/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!segments.length) return '';
  return segments.reduce((a, b) => (b.length > a.length ? b : a));
}

// Some strings (aria-label, etc.) never appear as visible text content —
// fall back to accessible-name matching before giving up.
async function locateText(page, text) {
  const anchor = anchorText(text);
  if (!anchor) return null;
  const byText = page.getByText(anchor, { exact: false }).first();
  if ((await byText.count()) > 0) return byText;
  const byLabel = page.getByLabel(anchor, { exact: false }).first();
  return (await byLabel.count()) > 0 ? byLabel : null;
}

// Radix tooltip triggers have no accessible name/testid — the icon sits near
// its label in a shared container, so proximity-to-label is the only generic
// way to target it. Walks up to 3 ancestor levels looking for a role=button
// descendant, returning the first match found.
//
// exact match (unlike locateText's substring match): labelAnchor is a short,
// static KPI label, and substring matching false-positives against unrelated
// copy that happens to contain the same words (e.g. a page subtitle mentioning
// "outstanding liability" in prose beat the actual "Outstanding Liability"
// label for .first() since it sits earlier in the DOM).
async function locateHoverTrigger(page, labelAnchor) {
  const anchor = anchorText(labelAnchor);
  if (!anchor) return null;
  const label = page.getByText(anchor, { exact: true }).first();
  if ((await label.count()) === 0) return null;
  for (let level = 1; level <= 3; level++) {
    const button = label.locator(`xpath=ancestor::*[${level}]`).getByRole('button').first();
    if ((await button.count()) > 0) return button;
  }
  return null;
}

async function drawRedBox(page, loc) {
  const box = await loc.boundingBox();
  if (!box) return false;
  await page.evaluate((b) => {
    const el = document.createElement('div');
    el.id = '__ts_overlay';
    el.style.position = 'fixed';
    el.style.left = `${b.x - 4}px`;
    el.style.top = `${b.y - 4}px`;
    el.style.width = `${b.width + 8}px`;
    el.style.height = `${b.height + 8}px`;
    el.style.border = '3px solid red';
    el.style.zIndex = '2147483647';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);
  }, box);
  return true;
}

// Navigates to `route`, finds the element rendering `text`, boxes it in red,
// screenshots the page. Returns { ok, file } or { ok: false, reason }.
async function captureKey(browser, { feHost, route, text, key, viewport, storageState, outDir, suffix, hoverAnchor }) {
  const context = await browser.newContext({
    viewport: viewport || { width: 1280, height: 800 },
    storageState,
  });
  const page = await context.newPage();
  try {
    // 'load' + networkidle — same class of race as the login page: content
    // is skeleton-loading placeholders until the client-side data fetch
    // finishes, so an immediate text search after domcontentloaded misses it.
    await page.goto(`${feHost}${route}`, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    if (hoverAnchor) {
      const trigger = await locateHoverTrigger(page, hoverAnchor);
      if (trigger) {
        await trigger.hover();
        await page.waitForTimeout(150); // TooltipInfo's Radix open delay is 100ms
      }
    }
    const loc = await locateText(page, text);
    if (!loc) return { ok: false, reason: 'rendered text not found on page' };
    await drawRedBox(page, loc);
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `shot-${key}${suffix || ''}.png`);
    await page.screenshot({ path: file });
    return { ok: true, file };
  } catch (err) {
    return { ok: false, reason: err.message };
  } finally {
    await context.close();
  }
}

module.exports = { launch, captureKey, loginAndGetStorageState, anchorText, locateText, locateHoverTrigger };
