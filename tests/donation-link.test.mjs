import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPreviewDonationPage } from '../donationLink.js';

test('release builds never display the donation link, even with a configured URL', () => {
  for (const flag of [undefined, '', '0', 'true']) {
    assert.equal(getPreviewDonationPage(flag, 'https://brillay.com/seventhreehub'), null);
  }
});

test('isolated previews retain the existing link and can use an HTTPS override', () => {
  assert.equal(getPreviewDonationPage('1'), 'https://brillay.com/seventhreehub');
  assert.equal(getPreviewDonationPage('1', ' https://example.test/fund '), 'https://example.test/fund');
});

test('invalid or credential-bearing preview URLs stay hidden', () => {
  for (const url of ['http://example.test', 'https://user:password@example.test', 'file:///tmp/test', 'garbage', ' ']) {
    assert.equal(getPreviewDonationPage('1', url), null);
  }
});
