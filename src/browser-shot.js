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

// Some strings (aria-label, input placeholder, etc.) never appear as visible
// text content — fall back to accessible-name, then placeholder, matching
// before giving up.
async function locateText(page, text) {
  const anchor = anchorText(text);
  if (!anchor) return null;
  const byText = page.getByText(anchor, { exact: false }).first();
  if ((await byText.count()) > 0) return byText;
  const byLabel = page.getByLabel(anchor, { exact: false }).first();
  if ((await byLabel.count()) > 0) return byLabel;
  const byPlaceholder = page.getByPlaceholder(anchor, { exact: false }).first();
  return (await byPlaceholder.count()) > 0 ? byPlaceholder : null;
}

// Radix Accordion.Content unmounts its children when closed (no forceMount),
// so any string living inside a collapsed section is simply absent from the
// DOM until its trigger is clicked — not a locator problem. Opens every
// closed accordion on the page up front so capture sees the full form.
async function expandAllAccordions(page) {
  for (let guard = 0; guard < 20; guard++) {
    const trigger = page.locator('[data-slot="accordion-trigger"][data-state="closed"]').first();
    if ((await trigger.count()) === 0) break;
    await trigger.click();
    await page.waitForTimeout(150); // accordion open animation
  }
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

// Generic pre-capture UI actions, driven from a key's optional "steps"
// array — reaches content gated behind a toggle, a drawer/dialog opener,
// or a control a plain text search can't resolve (e.g. a row checkbox).
//
// force: true on every click — a sticky header/toolbar reliably intercepts
// a plain click at this viewport size on both the toggle switch and the
// row-checkbox controls (observed live), so Playwright's actionability
// wait never resolves without it.
async function runSteps(page, steps) {
  for (const step of steps || []) {
    let target;
    if (step.selector) {
      target = page.locator(step.selector).first();
      if ((await target.count()) === 0) continue;
    } else if (step.action === 'toggle') {
      // The Switch is rendered immediately before its label in the JSX, so
      // it's reliably the nearest [role=switch] preceding the label text
      // in document order — an ancestor-then-first() search instead picks
      // up an unrelated earlier switch sharing a grid ancestor.
      target = page
        .getByText(anchorText(step.text), { exact: false })
        .first()
        .locator('xpath=preceding::*[@role="switch"][1]');
      if ((await target.count()) === 0) continue;
    } else {
      target = await locateText(page, step.text);
      if (!target) continue;
    }
    await target.scrollIntoViewIfNeeded().catch(() => {});
    if (step.action === 'fill') {
      await target.fill(step.value);
    } else {
      for (let i = 0; i < (step.times || 1); i++) {
        await target.click({ force: true });
      }
    }
    await page.waitForTimeout(step.wait ?? 300);
  }
}

async function drawRedBox(page, loc) {
  // boundingBox() is relative to the current scroll position, not the
  // document -- on a page where the target rendered below/above the fold
  // (e.g. the last accordion section, or the bottom of a long edit-locked
  // view), the box lands off-screen and the non-fullPage screenshot below
  // just shows whatever's currently in the viewport, with no red mark on it.
  await loc.scrollIntoViewIfNeeded().catch(() => {});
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
async function captureKey(browser, { feHost, route, text, key, viewport, storageState, outDir, suffix, hoverAnchor, steps, skipAccordionExpand }) {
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
    // Opt-out escape hatch: on /promotions/voucher/create, expanding this
    // page's own (unrelated) accordions leaves the Available-For-Voucher-Pack
    // switch's onCheckedChange no longer firing on click -- reproduced with a
    // raw dispatchEvent and keyboard Space, so it's a real render-cascade
    // side effect of that page, not a locator problem. Keys whose target
    // isn't behind an accordion should skip the expand instead of eating it.
    if (!skipAccordionExpand) await expandAllAccordions(page);
    await runSteps(page, steps);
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
