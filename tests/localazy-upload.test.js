const test = require('node:test');
const assert = require('node:assert/strict');
const { searchUrl } = require('../src/localazy-upload');

test('searchUrl builds the sorted, filtered source-language search URL', () => {
  const url = searchUrl('backofficev2', 'voucher_pack_drawer_subtitle');
  assert.equal(
    url,
    'https://localazy.com/p/backofficev2/source-language?sort=-1&sortBy=key&pageSize=100&search=voucher_pack_drawer_subtitle'
  );
});

test('searchUrl URL-encodes keys with special characters', () => {
  const url = searchUrl('backofficev2', 'voucher pack/title');
  assert.ok(url.includes('search=voucher%20pack%2Ftitle'));
});
