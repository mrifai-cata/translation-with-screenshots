const fs = require('fs');
const path = require('path');

// shots: { key: [{ file }] } — empty array means a route was set but capture failed.
function buildRows({ keys, usage, allCodeKeys, shots }) {
  const rows = [];
  for (const [key, { text }] of Object.entries(keys)) {
    const matches = usage[key] || [];
    const componentLoc = matches.length
      ? [...new Set(matches.map((m) => `${m.file}:${m.line}`))].join(', ')
      : '(not found)';
    const shot = shots[key];
    const shotLoc = shot && shot.length ? shot.map((s) => s.file).join(', ') : '(no screenshot)';

    const flags = [];
    if (matches.length === 0) flags.push('orphan');
    if (new Set(matches.map((m) => m.file)).size > 1) flags.push('multi-occurrence');
    if (/\{[^}]+\}/.test(text)) flags.push('interpolated');

    rows.push({ key, componentLoc, shotLoc, flags: flags.join('|') || '-' });
  }

  const untracked = [...allCodeKeys].filter((k) => !(k in keys)).sort();
  return { rows, untracked };
}

function toMarkdownTable(rows) {
  const header = '| keys | lokasi komponent | lokasi screenshot | flags |\n|---|---|---|---|';
  const lines = rows.map((r) => `| ${r.key} | ${r.componentLoc} | ${r.shotLoc} | ${r.flags} |`);
  return [header, ...lines].join('\n');
}

function toCsv(rows) {
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const header = 'key,component_location,screenshot_location,flags';
  const lines = rows.map((r) => [r.key, r.componentLoc, r.shotLoc, r.flags].map(esc).join(','));
  return [header, ...lines].join('\n');
}

function toJson(rows, untracked) {
  return JSON.stringify({ rows, untracked }, null, 2);
}

function writeRunOutputs(outDir, runId, { rows, untracked }) {
  fs.mkdirSync(outDir, { recursive: true });
  const mdPath = path.join(outDir, `run-${runId}-summary.md`);
  const csvPath = path.join(outDir, `run-${runId}-summary.csv`);
  const jsonPath = path.join(outDir, `run-${runId}-summary.json`);

  let md = toMarkdownTable(rows);
  if (untracked.length) {
    md += '\n\n### Untracked keys (found in code, missing from input)\n' + untracked.map((k) => `- ${k}`).join('\n');
  }

  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(csvPath, toCsv(rows));
  fs.writeFileSync(jsonPath, toJson(rows, untracked));
  return { mdPath, csvPath, jsonPath };
}

module.exports = { buildRows, toMarkdownTable, toCsv, toJson, writeRunOutputs };
