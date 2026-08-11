const test = require('node:test');
const assert = require('node:assert/strict');
const { buildRows, toMarkdownTable, toCsv, toJson } = require('../src/report');

test('buildRows flags orphan, multi-occurrence, interpolated, and diffs untracked keys', () => {
  const keys = {
    found_once: { text: 'Plain text' },
    found_twice: { text: 'Also plain' },
    missing: { text: 'Never used' },
    has_placeholder: { text: 'Edit {name}' },
  };
  const usage = {
    found_once: [{ file: 'a.tsx', line: 1 }],
    found_twice: [
      { file: 'a.tsx', line: 2 },
      { file: 'b.tsx', line: 5 },
    ],
    missing: [],
    has_placeholder: [{ file: 'a.tsx', line: 3 }],
  };
  const allCodeKeys = new Set(['found_once', 'found_twice', 'missing', 'has_placeholder', 'used_but_untracked']);
  const shots = { found_once: [{ file: 'screenshots/x/shot-found_once.png' }] };

  const { rows, untracked } = buildRows({ keys, usage, allCodeKeys, shots });

  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(byKey.found_once.flags, '-');
  assert.equal(byKey.found_once.shotLoc, 'screenshots/x/shot-found_once.png');
  assert.equal(byKey.found_twice.flags, 'multi-occurrence');
  assert.equal(byKey.missing.flags, 'orphan');
  assert.equal(byKey.has_placeholder.flags, 'interpolated');
  assert.deepEqual(untracked, ['used_but_untracked']);
});

test('toMarkdownTable, toCsv, and toJson render every row', () => {
  const rows = [{ key: 'k', componentLoc: 'a.tsx:1', shotLoc: '(no screenshot)', flags: '-' }];
  assert.match(toMarkdownTable(rows), /\| k \| a\.tsx:1 \| \(no screenshot\) \| - \|/);
  assert.match(toCsv(rows), /"k","a\.tsx:1","\(no screenshot\)","-"/);
  assert.deepEqual(JSON.parse(toJson(rows, ['untracked_key'])), { rows, untracked: ['untracked_key'] });
});
