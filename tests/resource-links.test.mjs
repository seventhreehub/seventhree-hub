import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceUrl, optionalDate } from '../src/resources/links.mjs';

test('original HTTPS links retain their query and fragment', () => {
  assert.equal(sourceUrl(' https://3318news.co.uk/meeting/?day=1#scores '), 'https://3318news.co.uk/meeting/?day=1#scores');
  assert.equal(sourceUrl('https://findonskidkids.com/rules/'), 'https://findonskidkids.com/rules/');
});

test('external URLs exclude unsafe schemes, credentials, private addresses and parser ambiguities', () => {
  for (const url of [
    'javascript:alert(1)', 'http://3318news.co.uk', '//3318news.co.uk',
    'https://safe.org@evil.org', 'https://safe.org:22', 'https://localhost',
    'https://127.0.0.1', 'https://[::1]', 'https://safe.internal',
    'https://safe.org\\@evil.org', 'https://safe.org/a b', 'https://safe.org/a\u0000b',
  ]) assert.equal(sourceUrl(url), null, url);
});

test('dates are optional but invalid calendar dates are rejected', () => {
  assert.equal(optionalDate(''), null);
  assert.equal(optionalDate('2028-02-29'), '2028-02-29');
  assert.throws(() => optionalDate('2027-02-29'));
});
