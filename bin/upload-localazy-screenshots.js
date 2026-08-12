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

  console.error('Live upload not implemented yet (see Tasks 3-4 of the plan).');
  process.exit(1);
}

main().catch((err) => {
  console.error(`ABORTED: ${err.message}`);
  process.exit(1);
});
