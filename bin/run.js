#!/usr/bin/env node
const path = require('path');
const fs = require('fs');
const { loadConfig } = require('../src/config');
const { loadKeys } = require('../src/keys-input');
const { findKeyUsage, scanAllTranslationKeys } = require('../src/find-usage');
const { buildRows, writeRunOutputs } = require('../src/report');

function randomId() {
  try {
    return require('nanoid').nanoid(8);
  } catch (e) {
    return Math.random().toString(36).slice(2, 10);
  }
}

// run-<datetime>-<hash> keeps run files sortable by name and still unique
// when two runs start in the same second.
function runTimestamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function parseArgs(argv) {
  const flags = {};
  for (const a of argv) {
    if (!a.startsWith('--')) continue;
    const [k, ...rest] = a.slice(2).split('=');
    flags[k] = rest.length ? rest.join('=') : true;
  }
  return flags;
}

function parseViewport(v) {
  if (!v) return null;
  const [w, h] = v.split('x').map(Number);
  return w && h ? { width: w, height: h } : null;
}

const DEFAULT_VIEWPORT = { width: 1280, height: 800 };

// All screenshots for a keys-input file land in one folder named after it
// plus the capture resolution, e.g. "feat-voucher-pack-keys.json" at
// 1920x1080 -> "feat-voucher-pack-1920x1080".
function featureNameFromKeysPath(keysPath, viewport) {
  const feature = path.basename(keysPath).replace(/\.[^.]+$/, '').replace(/-keys$/, '');
  const { width, height } = viewport || DEFAULT_VIEWPORT;
  return `${feature}-${width}x${height}`;
}

const ROOT = path.join(__dirname, '..');

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = loadConfig();

  const keysPath = args.keys ? path.resolve(args.keys) : path.join(ROOT, 'docs/prompts/sample-keys.json');
  const repo = args.repo ? path.resolve(args.repo) : cfg.repo;
  const feHost = args['fe-host'] ? String(args['fe-host']).replace(/\/+$/, '') : cfg.feHost;
  const wantShots = Boolean(args.shots);
  const viewport = parseViewport(args.viewport);

  if (!repo) {
    console.error('Missing target repo. Pass --repo=<path> or set TARGET_REPO in .env');
    process.exit(1);
  }
  if (!fs.existsSync(keysPath)) {
    console.error(`Keys file not found: ${keysPath}`);
    process.exit(1);
  }

  const keys = loadKeys(keysPath);
  const runId = `${runTimestamp()}-${randomId()}`;
  const log = [];
  const pushLog = (line) => {
    log.push(line);
    console.log(line);
  };

  pushLog(`Run ${runId} — keys=${keysPath} repo=${repo}`);

  const usage = findKeyUsage(repo, keys);
  const allCodeKeys = scanAllTranslationKeys(repo);

  const shots = {};
  if (wantShots) {
    if (!feHost) {
      pushLog('WARN: --shots requested but no --fe-host / FE_HOST set — skipping screenshots.');
    } else {
      const { launch, captureKey, loginAndGetStorageState } = require('../src/browser-shot');
      const login = cfg.username && cfg.password ? { username: cfg.username, password: cfg.password } : null;
      const browser = await launch();
      const outDir = path.join(ROOT, 'screenshots', featureNameFromKeysPath(keysPath, viewport));
      try {
        const storageState = login ? await loginAndGetStorageState(browser, feHost, login) : undefined;
        for (const [key, { text, route, steps, skipAccordionExpand }] of Object.entries(keys)) {
          if (!route) {
            pushLog(`SKIP ${key}: no "route" set in keys input, cannot screenshot.`);
            continue;
          }

          const tooltipMatch = key.match(/^(.+)_tooltip$/);
          const hoverAnchor = tooltipMatch && keys[tooltipMatch[1]] ? keys[tooltipMatch[1]].text : undefined;

          const res = await captureKey(browser, { feHost, route, text, key, viewport, storageState, outDir, hoverAnchor, steps, skipAccordionExpand });
          if (res.ok) {
            shots[key] = [{ file: path.relative(ROOT, res.file) }];
            pushLog(`SHOT ${key} -> ${res.file}`);
          } else {
            shots[key] = [];
            pushLog(`FAIL ${key}: ${res.reason}`);
          }
        }
      } finally {
        await browser.close();
      }
    }
  } else {
    pushLog('Screenshot phase skipped (pass --shots to enable).');
  }

  const { rows, untracked } = buildRows({ keys, usage, allCodeKeys, shots });
  const { mdPath, csvPath, jsonPath } = writeRunOutputs(path.join(ROOT, 'logs'), runId, { rows, untracked });
  const logPath = path.join(ROOT, 'logs', `run-${runId}.log`);
  fs.writeFileSync(logPath, log.join('\n'));

  console.log('\n' + '='.repeat(60));
  console.log('Summary');
  console.log('='.repeat(60));
  console.log(`Run ID:    ${runId}`);
  console.log(`Keys:      ${Object.keys(keys).length}`);
  console.log(`Orphan:    ${rows.filter((r) => r.flags.includes('orphan')).length}`);
  console.log(`Untracked: ${untracked.length} (found in code, missing from input)`);
  console.log(`Log:       ${logPath}`);
  console.log(`Report:    ${mdPath}`);
  console.log(`CSV:       ${csvPath}`);
  console.log(`JSON:      ${jsonPath}`);
}

main().catch((err) => {
  console.error(`ABORTED: ${err.message}`);
  process.exit(1);
});
