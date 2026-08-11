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

// Picks the newest run-<id>-summary.json under logs/ when --run isn't given.
function latestRunJsonPath(logsDir) {
  const files = fs.readdirSync(logsDir).filter((f) => /^run-.+-summary\.json$/.test(f));
  if (!files.length) throw new Error(`No run-*-summary.json files found in ${logsDir}`);
  files.sort((a, b) => fs.statSync(path.join(logsDir, b)).mtimeMs - fs.statSync(path.join(logsDir, a)).mtimeMs);
  return path.join(logsDir, files[0]);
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
  const runJsonPath = args.run
    ? path.join(logsDir, `run-${args.run}-summary.json`)
    : latestRunJsonPath(logsDir);

  const keys = loadKeys(keysPath);
  const { rows } = JSON.parse(fs.readFileSync(runJsonPath, 'utf8'));
  const rowByKey = new Map(rows.map((r) => [r.key, r]));

  const done = [];
  const missing = [];
  for (const [key, { text }] of Object.entries(keys)) {
    const row = rowByKey.get(key);
    const shot = row ? row.shotLoc : '(no screenshot)';
    const entry = { key, value: text, shot };
    if (shot && shot !== '(no screenshot)') done.push(entry);
    else missing.push({ ...entry, shot: '-' });
  }

  const runId = path.basename(runJsonPath).replace(/^run-/, '').replace(/-summary\.json$/, '');
  const ts = timestamp();
  const relKeysPath = path.relative(ROOT, keysPath);

  const header = (label, count) =>
    `# Screenshot Coverage — ${label}\n\n` +
    `- Keys file: \`${relKeysPath}\`\n` +
    `- Run: \`${runId}\`\n` +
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
