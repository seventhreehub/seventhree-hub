import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUB_DISCUSSION_PHOTO_BUCKET, resolveDiscussionPhotos } from '../discussionPhotos.js';

const clubId = 'b55d32d5-22d2-4ff3-9ab9-d8858f15f91a';
const otherClubId = 'c3f2290c-c58b-4785-81f1-5ce03bc82b83';
const authorId = 'a5aa4ea9-23e5-408a-9a4b-5f1753ed4fc9';
const path = `${authorId}/${clubId}.1764770000_xyz.png`;
const reference = `${CLUB_DISCUSSION_PHOTO_BUCKET}/${path}`;

test('public discussion photos use their existing URLs', async () => {
  const posts = [{ id: 1, image_url: 'https://example.test/public.jpg' }];
  assert.equal(await resolveDiscussionPhotos(posts, null, undefined), posts);
});

test('club photos are signed once per path and legacy or cross-club URLs stay hidden', async () => {
  const posts = [
    { id: 1, image_url: reference },
    { id: 2, image_url: reference },
    { id: 3, image_url: 'https://example.test/old-public.jpg' },
    { id: 4, image_url: reference.replace(clubId, otherClubId) },
    { id: 5, image_url: null },
  ];
  const signedUrl = 'https://example.test/signed.jpg';
  const storage = {
    from(bucket) {
      assert.equal(bucket, CLUB_DISCUSSION_PHOTO_BUCKET);
      return {
        async createSignedUrls(paths, expiration) {
          assert.deepEqual(paths, [path]);
          assert.equal(expiration, 300);
          return { data: [{ path, signedUrl, error: null }] };
        },
      };
    },
  };
  const resolved = await resolveDiscussionPhotos(posts, clubId, storage);
  assert.deepEqual(resolved.map((post) => post.image_url), [signedUrl, signedUrl, null, null, null]);
  assert.equal(posts[0].image_url, reference);
});

test('a rejected or failed signature leaves club post text visible', async () => {
  const posts = [{ id: 1, image_url: reference, body: 'Club notes' }];
  const denied = {
    from: () => ({
      createSignedUrls: async () => ({ data: [{ path, error: 'Access denied' }] }),
    }),
  };
  const offline = { from: () => ({ createSignedUrls: async () => { throw new Error('Offline'); } }) };
  for (const storage of [denied, offline]) {
    assert.deepEqual(await resolveDiscussionPhotos(posts, clubId, storage), [
      { id: 1, image_url: null, body: 'Club notes' },
    ]);
  }
});
