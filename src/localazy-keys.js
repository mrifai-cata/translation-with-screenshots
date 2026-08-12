const fs = require('fs');
const path = require('path');

// Picks the newest screenshot-summary-done-*.md by filename -- the
// generator (bin/screenshot-coverage-summary.js) suffixes files with
// YYYYMMDD-HHmmss, so lexicographic max == newest, same trick as that
// script's own run-id sorting.
function latestSummaryDone(summariesDir) {
  const files = fs
    .readdirSync(summariesDir)
    .filter((f) => /^screenshot-summary-done-\d{8}-\d{6}\.md$/.test(f))
    .sort();
  if (!files.length) throw new Error(`No screenshot-summary-done-*.md found in ${summariesDir}`);
  return path.join(summariesDir, files[files.length - 1]);
}

// Parses this project's own generated table format (see
// bin/screenshot-coverage-summary.js's `table()`): a fixed header line,
// a separator line, then one "| key | value | screenshot path |" row per
// line until a non-table line or EOF. We control this format (we generate
// it), so a fixed-position parse is safe here -- unlike hand-written docs,
// there's no header-row-looks-like-a-data-row ambiguity to guard against.
// Note: the generator escapes literal pipes as \| in cell content. We
// temporarily replace escaped pipes with a placeholder before splitting
// on the delimiter to avoid splitting inside escaped sequences.
function parseSummaryDone(mdPath) {
  const lines = fs.readFileSync(mdPath, 'utf8').split('\n');
  const headerIdx = lines.findIndex((l) => l.trim() === '| key | value | screenshot path |');
  if (headerIdx === -1) throw new Error(`No "| key | value | screenshot path |" table found in ${mdPath}`);
  const rows = [];
  for (const line of lines.slice(headerIdx + 2)) {
    if (!line.trim().startsWith('|')) break;
    // Replace escaped pipes with a placeholder to avoid splitting them
    const safeLine = line.replace(/\\\|/g, '\x00');
    const cells = safeLine.split('|').slice(1, -1).map((c) => c.trim().replace(/\x00/g, '|'));
    if (cells.length !== 3) continue;
    const [key, value, shot] = cells;
    rows.push({ key, value, shot });
  }
  return rows;
}

function loadAllowlist(allowlistPath) {
  const raw = JSON.parse(fs.readFileSync(allowlistPath, 'utf8'));
  return new Set(Object.keys(raw));
}

// Intersects the local summary's done rows with an external allowlist (a
// translation-cata-<date>-done.json's key set) so uploading only sends the
// subset that's actually been reviewed/approved for Localazy, even if the
// local summary covers a broader in-progress batch.
function resolveUploadItems({ summaryPath, allowlistPath, root }) {
  const rows = parseSummaryDone(summaryPath);
  const allowlist = loadAllowlist(allowlistPath);
  const matchedKeys = new Set();
  const items = [];
  const skipped = [];

  for (const row of rows) {
    if (!allowlist.has(row.key)) continue;
    matchedKeys.add(row.key);
    if (!row.shot || row.shot === '-' || row.shot === '(no screenshot)') {
      skipped.push({ key: row.key, reason: 'no screenshot in summary' });
      continue;
    }
    const file = path.join(root, row.shot);
    if (!fs.existsSync(file)) {
      skipped.push({ key: row.key, reason: `file not found: ${file}` });
      continue;
    }
    items.push({ key: row.key, value: row.value, file });
  }

  const missingFromSummary = [...allowlist].filter((k) => !matchedKeys.has(k));
  return { items, skipped, missingFromSummary };
}

module.exports = { latestSummaryDone, parseSummaryDone, loadAllowlist, resolveUploadItems };
