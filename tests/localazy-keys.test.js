const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { latestSummaryDone, parseSummaryDone, loadAllowlist, resolveUploadItems } = require('../src/localazy-keys');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'localazy-keys-test-'));
}

const SAMPLE_MD = `# Screenshot Coverage — Done

- Keys file: \`docs/keys/feat-voucher-pack-keys.json\`
- Runs: \`abc\`
- Count: 3
- Generated: 20260812-125102

| key | value | screenshot path |
|---|---|---|
| voucher_pack_title | Voucher Pack | screenshots/feat-voucher-pack-1920x1080/shot-voucher_pack_title.png |
| voucher_pack_kpi_active_packs | Active Packs | screenshots/feat-voucher-pack-1920x1080/shot-voucher_pack_kpi_active_packs.png |
| voucher_pack_orphan_key | Orphan | (no screenshot) |
`;

test('parseSummaryDone reads key/value/shot rows, skipping header and separator', () => {
  const dir = tmpDir();
  const mdPath = path.join(dir, 'screenshot-summary-done-20260812-125102.md');
  fs.writeFileSync(mdPath, SAMPLE_MD);
  const rows = parseSummaryDone(mdPath);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], {
    key: 'voucher_pack_title',
    value: 'Voucher Pack',
    shot: 'screenshots/feat-voucher-pack-1920x1080/shot-voucher_pack_title.png',
  });
  assert.equal(rows[2].shot, '(no screenshot)');
});

test('parseSummaryDone unescapes \\| in cell values', () => {
  const dir = tmpDir();
  const mdPath = path.join(dir, 'screenshot-summary-done-20260812-125102.md');
  const mdWithEscapedPipe = `# Screenshot Coverage — Done

- Generated: 20260812-125102

| key | value | screenshot path |
|---|---|---|
| button_choice | Yes \\| No | screenshots/shot-button_choice.png |
`;
  fs.writeFileSync(mdPath, mdWithEscapedPipe);
  const rows = parseSummaryDone(mdPath);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].key, 'button_choice');
  assert.equal(rows[0].value, 'Yes | No');
  assert.equal(rows[0].shot, 'screenshots/shot-button_choice.png');
});

test('latestSummaryDone picks the lexicographically-max filename (newest timestamp)', () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'screenshot-summary-done-20260811-130308.md'), SAMPLE_MD);
  fs.writeFileSync(path.join(dir, 'screenshot-summary-done-20260812-125102.md'), SAMPLE_MD);
  fs.writeFileSync(path.join(dir, 'screenshot-summary-missing-20260812-999999.md'), SAMPLE_MD);
  const latest = latestSummaryDone(dir);
  assert.equal(path.basename(latest), 'screenshot-summary-done-20260812-125102.md');
});

test('loadAllowlist returns the set of top-level JSON keys', () => {
  const dir = tmpDir();
  const p = path.join(dir, 'allowlist.json');
  fs.writeFileSync(p, JSON.stringify({ voucher_pack_title: 'Voucher Pack', voucher_pack_orphan_key: 'Orphan' }));
  const set = loadAllowlist(p);
  assert.equal(set.size, 2);
  assert.ok(set.has('voucher_pack_title'));
});

test('resolveUploadItems intersects summary x allowlist, resolves file paths, and reports skips', () => {
  const dir = tmpDir();
  const mdPath = path.join(dir, 'screenshot-summary-done-20260812-125102.md');
  fs.writeFileSync(mdPath, SAMPLE_MD);

  const allowlistPath = path.join(dir, 'allowlist.json');
  fs.writeFileSync(allowlistPath, JSON.stringify({
    voucher_pack_title: 'Voucher Pack',
    voucher_pack_orphan_key: 'Orphan',
    voucher_pack_not_in_summary: 'Missing',
  }));

  const root = tmpDir();
  const shotDir = path.join(root, 'screenshots', 'feat-voucher-pack-1920x1080');
  fs.mkdirSync(shotDir, { recursive: true });
  fs.writeFileSync(path.join(shotDir, 'shot-voucher_pack_title.png'), 'fake-png');
  // voucher_pack_kpi_active_packs is in the allowlist's complement (not allowlisted) -> must be excluded
  // voucher_pack_orphan_key is allowlisted but has no screenshot -> must be skipped
  // voucher_pack_not_in_summary is allowlisted but absent from the summary entirely -> missingFromSummary

  const { items, skipped, missingFromSummary } = resolveUploadItems({ summaryPath: mdPath, allowlistPath, root });

  assert.equal(items.length, 1);
  assert.equal(items[0].key, 'voucher_pack_title');
  assert.equal(items[0].file, path.join(root, 'screenshots/feat-voucher-pack-1920x1080/shot-voucher_pack_title.png'));

  assert.ok(skipped.some((s) => s.key === 'voucher_pack_orphan_key' && /no screenshot/.test(s.reason)));
  assert.deepEqual(missingFromSummary, ['voucher_pack_not_in_summary']);
});
