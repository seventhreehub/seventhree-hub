import assert from 'node:assert/strict';
import test from 'node:test';
import { allowedSurfaceLink, getSharedContent, parseShareLink } from '../shareLinks.js';
import { redirectSystemPath } from '../src/app/+native-intent.js';

const id = '36e1bbc4-6b23-4e35-b076-0be2c3401791';

test('native links resolve each shareable content type', () => {
  for (const kind of ['match', 'marketplace', 'thread']) {
    assert.deepEqual(parseShareLink(`seventhreehub://${kind}/${id}`), { kind, id });
    assert.deepEqual(parseShareLink(`/${kind}/${id.toUpperCase()}/`), { kind, id });
  }
});

test('only known targets and UUIDs are accepted', () => {
  assert.equal(getSharedContent('settings', id), null);
  assert.equal(getSharedContent(['match', 'thread'], id), null);
  assert.equal(getSharedContent('match', [id]), null);
  for (const path of [
    null, 'seventhreehub://match/123', 'seventhreehub://admin',
    `https://example.test/match/${id}`, `/thread/${id}/edit`, `/thread/${id}?untrusted=1`,
  ]) assert.equal(parseShareLink(path), null);
});

test('Expo Router redirects initial and repeated links to the app screen', () => {
  const path = `seventhreehub://thread/${id}`;
  const first = new URL(redirectSystemPath({ path, initial: true }), 'https://example.test');
  const again = new URL(redirectSystemPath({ path, initial: false }), 'https://example.test');
  assert.equal(first.pathname, '/');
  assert.equal(first.searchParams.get('shareKind'), 'thread');
  assert.equal(first.searchParams.get('shareId'), id);
  assert.notEqual(first.searchParams.get('shareRequest'), again.searchParams.get('shareRequest'));
  assert.equal(redirectSystemPath({ path: '/', initial: true }), '/');
});

test('shared content and notification entry require explicit adult access and a valid id', () => {
  for (const [kind,key] of [['marketplace','marketplace'],['thread','community']]) {
    const adult = {band:'adult',[key]:true};
    assert(allowedSurfaceLink(adult,kind,id));
    assert(!allowedSurfaceLink(adult,kind,''));
    for (const band of ['junior','guest','disputed','offline_scoring',null]) {
      assert(!allowedSurfaceLink({...adult,band},kind,id));
    }
    for (const flag of [undefined,false,'true',1]) {
      assert(!allowedSurfaceLink({...adult,[key]:flag},kind,id));
    }
  }
});
