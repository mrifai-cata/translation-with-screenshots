#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { loadKeys } = require('../src/keys-input');

const ROOT = path.join(__dirname, '..');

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

// Merges rows from every run-<id>-summary.json under logs/, oldest first, so
// a later incremental rerun (e.g. only the keys a previous run missed)
// overrides that key's row without losing keys the rerun didn't touch.
function mergeAllRuns(logsDir) {
  const files = fs.readdirSync(logsDir).filter((f) => /^run-.+-summary\.json$/.test(f));
  if (!files.length) throw new Error(`No run-*-summary.json files found in ${logsDir}`);
  files.sort((a, b) => fs.statSync(path.join(logsDir, a)).mtimeMs - fs.statSync(path.join(logsDir, b)).mtimeMs);
  const rowByKey = new Map();
  const runIds = [];
  for (const f of files) {
    const runId = f.replace(/^run-/, '').replace(/-summary\.json$/, '');
    runIds.push(runId);
    const { rows } = JSON.parse(fs.readFileSync(path.join(logsDir, f), 'utf8'));
    for (const r of rows) rowByKey.set(r.key, r);
  }
  return { rowByKey, runIds };
}

function table(rows) {
  const header = '| key | value | screenshot path |\n|---|---|---|';
  const esc = (s) => String(s).replace(/\|/g, '\\|');
  const lines = rows.map((r) => `| ${esc(r.key)} | ${esc(r.value)} | ${esc(r.shot)} |`);
  return [header, ...lines].join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const keysPath = args.keys ? path.resolve(args.keys) : path.join(ROOT, 'docs/prompts/sample-keys.json');
  const logsDir = path.join(ROOT, 'logs');

  const keys = loadKeys(keysPath);
  let rowByKey, runIds;
  if (args.run) {
    const runJsonPath = path.join(logsDir, `run-${args.run}-summary.json`);
    const { rows } = JSON.parse(fs.readFileSync(runJsonPath, 'utf8'));
    rowByKey = new Map(rows.map((r) => [r.key, r]));
    runIds = [args.run];
  } else {
    ({ rowByKey, runIds } = mergeAllRuns(logsDir));
  }

  const done = [];
  const missing = [];
  for (const [key, { text }] of Object.entries(keys)) {
    const row = rowByKey.get(key);
    const shot = row ? row.shotLoc : '(no screenshot)';
    const entry = { key, value: text, shot };
    if (shot && shot !== '(no screenshot)') done.push(entry);
    else missing.push({ ...entry, shot: '-' });
  }

  const ts = timestamp();
  const relKeysPath = path.relative(ROOT, keysPath);

  const header = (label, count) =>
    `# Screenshot Coverage — ${label}\n\n` +
    `- Keys file: \`${relKeysPath}\`\n` +
    `- Runs: ${runIds.map((r) => `\`${r}\``).join(', ')}\n` +
    `- Count: ${count}\n` +
    `- Generated: ${ts}\n\n`;

  const summariesDir = path.join(ROOT, 'docs', 'summaries');
  fs.mkdirSync(summariesDir, { recursive: true });
  const doneFile = path.join(summariesDir, `screenshot-summary-done-${ts}.md`);
  const missingFile = path.join(summariesDir, `screenshot-summary-missing-${ts}.md`);

  fs.writeFileSync(doneFile, header('Done', done.length) + table(done));
  fs.writeFileSync(missingFile, header('Not Done', missing.length) + table(missing));

  console.log(`Done:    ${done.length} -> ${doneFile}`);
  console.log(`Missing: ${missing.length} -> ${missingFile}`);
}

main();
