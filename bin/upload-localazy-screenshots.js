#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { loadConfig } = require('../src/config');
const { latestSummaryDone, resolveUploadItems } = require('../src/localazy-keys');

const ROOT = path.join(__dirname, '..');
const STORAGE_STATE_PATH = path.join(ROOT, '.localazy-storage-state.json');

function parseArgs(argv) {
  const flags = {};
  for (const a of argv) {
    if (!a.startsWith('--')) continue;
    const [k, ...rest] = a.slice(2).split('=');
    flags[k] = rest.length ? rest.join('=') : true;
  }
  return flags;
}

function timestamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = loadConfig();

  if (args.login) {
    const { launch, interactiveLogin } = require('../src/localazy-upload');
    const browser = await launch({ headed: true });
    try {
      await interactiveLogin(browser, {
        loginUrl: 'https://localazy.com/login',
        storageStatePath: STORAGE_STATE_PATH,
      });
      console.log(`Saved session -> ${STORAGE_STATE_PATH}`);
    } finally {
      await browser.close();
    }
    return;
  }

  const project = args.project || cfg.localazyProject;
  const allowlistPath = args.allowlist ? path.resolve(args.allowlist) : null;
  const summaryPath = args.summary
    ? path.resolve(args.summary)
    : latestSummaryDone(path.join(ROOT, 'docs', 'summaries'));

  if (!project) {
    console.error('Missing Localazy project. Pass --project=<slug> or set LOCALAZY_PROJECT in .env');
    process.exit(1);
  }
  if (!allowlistPath || !fs.existsSync(allowlistPath)) {
    console.error('Missing or not-found --allowlist=<path to translation-cata-<date>-done.json>');
    process.exit(1);
  }

  const { items: allItems, skipped, missingFromSummary } = resolveUploadItems({ summaryPath, allowlistPath, root: ROOT });
  const items = args.only ? allItems.filter((i) => i.key === args.only) : allItems;
  if (args.only && items.length === 0) {
    console.error(`No item matched --only=${args.only} -- check the key (or the flag has no '=') before running a real batch.`);
    process.exit(1);
  }

  console.log(`Summary:    ${summaryPath}`);
  console.log(`Allowlist:  ${allowlistPath}`);
  console.log(`To upload:  ${items.length}${args.only ? ` (--only=${args.only})` : ''}`);
  console.log(`Skipped:    ${skipped.length}`);
  for (const s of skipped) console.log(`  SKIP ${s.key}: ${s.reason}`);
  if (missingFromSummary.length) {
    console.log(`WARN: ${missingFromSummary.length} allowlisted key(s) not found in summary: ${missingFromSummary.join(', ')}`);
  }

  if (args['dry-run']) {
    for (const item of items) console.log(`  DRY-RUN ${item.key} -> ${item.file}`);
    return;
  }

  if (!fs.existsSync(STORAGE_STATE_PATH)) {
    console.error('No saved Localazy session. Run: node bin/upload-localazy-screenshots.js --login');
    process.exit(1);
  }

  console.log('NOTE: no de-dup check — rerunning the same summary/allowlist will re-upload and double-attach screenshots.');

  const { launch, uploadScreenshot } = require('../src/localazy-upload');
  const storageState = JSON.parse(fs.readFileSync(STORAGE_STATE_PATH, 'utf8'));
  const delay = args.delay ? Number(args.delay) : 800;
  const browser = await launch({ headed: Boolean(args.headed) });
  const results = [];
  try {
    const context = await browser.newContext({ storageState });
    const page = await context.newPage();
    for (const item of items) {
      // Per-item try/catch: a thrown error (network blip, closed page, etc.)
      // must not abort the whole batch and lose the log for keys already
      // uploaded -- record it as a failed result and keep going instead.
      let res;
      try {
        res = await uploadScreenshot(page, { project, key: item.key, file: item.file });
      } catch (err) {
        res = { ok: false, reason: err.message };
      }
      results.push({ key: item.key, ...res });
      console.log(res.ok ? `OK   ${item.key}` : `FAIL ${item.key}: ${res.reason}`);
      await page.waitForTimeout(delay);
    }
    await context.close();
  } finally {
    // Browser close AND log write both happen here so a mid-batch crash
    // (e.g. context.close() itself throwing) still leaves a durable record
    // of whatever succeeded -- there's no de-dup, so losing the log means a
    // rerun would double-upload the keys that already went through.
    // close() itself is wrapped so a throw there can't skip the log write
    // that follows.
    try {
      await browser.close();
    } catch (err) {
      console.error(`WARN: browser.close() failed: ${err.message}`);
    }
    const ts = timestamp();
    const logsDir = path.join(ROOT, 'logs');
    fs.mkdirSync(logsDir, { recursive: true });
    const outPath = path.join(logsDir, `upload-${ts}-summary.json`);
    fs.writeFileSync(outPath, JSON.stringify({ project, summaryPath, allowlistPath, results }, null, 2));
    console.log(`\nUploaded: ${results.filter((r) => r.ok).length}/${results.length}`);
    console.log(`Log: ${outPath}`);
  }
}

main().catch((err) => {
  console.error(`ABORTED: ${err.message}`);
  process.exit(1);
});
