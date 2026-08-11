const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { findKeyUsage, scanAllTranslationKeys, featureFolder } = require('../src/find-usage');

function makeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttws-'));
  const componentDir = path.join(dir, 'src', 'feat', 'voucher-pack');
  fs.mkdirSync(componentDir, { recursive: true });
  fs.writeFileSync(
    path.join(componentDir, 'index.tsx'),
    [
      "import { t } from 'i18n';",
      "const subtitle = t('voucher_pack_create_subtitle');",
      "const details = t('voucher_pack_details');",
      "const alsoDetails = t('voucher_pack_details'); // second call site",
      "<Trans i18nKey=\"voucher_pack_publish_changes\" />;",
    ].join('\n'),
  );
  return dir;
}

test('findKeyUsage finds matches and line numbers, flags missing keys', () => {
  const repo = makeRepo();
  const keys = {
    voucher_pack_create_subtitle: { text: 'Bundle vouchers...' },
    voucher_pack_details: { text: 'Pack Details' },
    voucher_pack_never_used: { text: 'nope' },
  };

  const usage = findKeyUsage(repo, keys);

  assert.equal(usage.voucher_pack_create_subtitle.length, 1);
  assert.equal(usage.voucher_pack_create_subtitle[0].line, 2);
  assert.equal(usage.voucher_pack_details.length, 2); // multi-occurrence
  assert.equal(usage.voucher_pack_never_used.length, 0); // orphan
});

test('scanAllTranslationKeys extracts t() and i18nKey calls', () => {
  const repo = makeRepo();
  const found = scanAllTranslationKeys(repo);

  assert.ok(found.has('voucher_pack_create_subtitle'));
  assert.ok(found.has('voucher_pack_details'));
  assert.ok(found.has('voucher_pack_publish_changes'));
});

test('featureFolder groups by dir under src, hyphen-joined', () => {
  const repo = '/repo';
  const file = '/repo/src/feat/voucher-pack/index.tsx';
  assert.equal(featureFolder(repo, file), 'feat-voucher-pack');
});
