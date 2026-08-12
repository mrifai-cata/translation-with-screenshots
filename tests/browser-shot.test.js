const test = require('node:test');
const assert = require('node:assert/strict');
const { anchorText, locateText, locateHoverTrigger } = require('../src/browser-shot');

test('anchorText picks the longest literal segment around placeholders', () => {
  assert.equal(anchorText('{count} voucher packs selected'), 'voucher packs selected');
  assert.equal(anchorText('Deactivated {done} of {total} voucher packs'), 'voucher packs');
  assert.equal(anchorText('Plain text, no placeholder'), 'Plain text, no placeholder');
  assert.equal(anchorText('{onlyPlaceholder}'), '');
});

function fakeLocator(count) {
  return { first: () => ({ count: async () => count }) };
}

test('locateText falls back to getByLabel when getByText finds nothing', async () => {
  const page = {
    getByText: () => fakeLocator(0),
    getByLabel: () => fakeLocator(1),
  };
  const loc = await locateText(page, 'Select all');
  assert.equal(await loc.count(), 1);
});

test('locateText returns the getByText match when found', async () => {
  const page = {
    getByText: () => fakeLocator(1),
    getByLabel: () => fakeLocator(0),
  };
  const loc = await locateText(page, 'Select all');
  assert.equal(await loc.count(), 1);
});

test('locateText returns null when neither text, label, nor placeholder match', async () => {
  const page = {
    getByText: () => fakeLocator(0),
    getByLabel: () => fakeLocator(0),
    getByPlaceholder: () => fakeLocator(0),
  };
  assert.equal(await locateText(page, 'Select all'), null);
});

function fakeButtonLocator(count) {
  return { first: () => ({ count: async () => count }) };
}

test('locateHoverTrigger returns the button found on the 2nd ancestor level', async () => {
  const label = {
    count: async () => 1,
    locator: (xpath) => {
      const level = Number(xpath.match(/\[(\d+)\]/)[1]);
      return { getByRole: () => fakeButtonLocator(level === 2 ? 1 : 0) };
    },
  };
  const page = { getByText: () => ({ first: () => label }) };
  const trigger = await locateHoverTrigger(page, 'Active Packs');
  assert.equal(await trigger.count(), 1);
});

test('locateHoverTrigger returns null when no ancestor has a button', async () => {
  const label = {
    count: async () => 1,
    locator: () => ({ getByRole: () => fakeButtonLocator(0) }),
  };
  const page = { getByText: () => ({ first: () => label }) };
  assert.equal(await locateHoverTrigger(page, 'Active Packs'), null);
});
