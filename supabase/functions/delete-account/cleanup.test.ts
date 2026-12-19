import test from 'node:test';
import assert from 'node:assert/strict';
import { completeDeletion, LIST_LIMIT, referencesUserAttachment } from './cleanup.ts';

const uid = '5efc8065-6518-49d9-9f49-6e7232c65f45';
const pub = 'discussion-photos';
const priv = 'club-discussion-photos';
const entry = (name: string) => ({ id: name, name });

function fixture() {
  const calls: string[] = [];
  const files: Record<string, { id: string | null; name: string }[]> = {
    [pub]: Array.from({ length: LIST_LIMIT + 1 }, (_, i) => entry(`image-${i}.jpg`)),
    [priv]: [entry('club.photo.jpg')], 'reviewed-photos': [entry('review.jpg')],
  };
  const io = {
    protectedFixture: async () => false,
    list: async (bucket: string) => files[bucket].slice(0, LIST_LIMIT),
    remove: async (bucket: string, paths: string[]) => {
      calls.push(`remove:${bucket}:${paths.length}`);
      files[bucket] = files[bucket].filter((f) => !paths.includes(`${uid}/${f.name}`));
    },
    scrub: async () => { calls.push('scrub'); },
    deleteLogin: async () => { calls.push('deleteLogin'); },
  };
  return { calls, files, io };
}

test('protects canonical, alternative and percent-encoded fixture attachment paths', () => {
  assert.equal(referencesUserAttachment(`https://example.test/storage/v1/object/public/${pub}/${uid}/race.jpg`, uid), true);
  assert.equal(referencesUserAttachment(`https://example.test/storage/v1/object/sign/${priv}/${uid}/race.jpg?token=example`, uid), true);
  assert.equal(referencesUserAttachment(`${pub}%2F${uid}%2Frace.jpg`, uid), true);
  assert.equal(referencesUserAttachment(`${pub}/${uid}-other/race.jpg`, uid), false);
});

test('protected fixture prevents all storage and account mutations', async () => {
  const { io, calls } = fixture();
  io.protectedFixture = async () => true;
  assert.equal(await completeDeletion(uid, io), 'protected-fixture');
  assert.deepEqual(calls, []);
});

test('all batches in all three buckets are verified empty before data scrub and login deletion', async () => {
  const { io, calls, files } = fixture();
  assert.equal(await completeDeletion(uid, io), 'deleted');
  assert.deepEqual(calls, [`remove:${pub}:100`, `remove:${pub}:1`, `remove:${priv}:1`, 'remove:reviewed-photos:1', 'scrub', 'deleteLogin']);
  assert.deepEqual(files, { [pub]: [], [priv]: [], 'reviewed-photos': [] });
});

test('list error stops deletion and preserves login', async () => {
  const { io, calls } = fixture();
  io.list = async () => { throw new Error('list failed'); };
  await assert.rejects(completeDeletion(uid, io), /list failed/);
  assert.deepEqual(calls, []);
});

test('remove error preserves login and later retry resumes remaining cleanup', async () => {
  const { io, calls } = fixture();
  const remove = io.remove;
  io.remove = async (bucket, paths) => {
    if (bucket === priv) throw new Error('remove failed');
    return remove(bucket, paths);
  };
  await assert.rejects(completeDeletion(uid, io), /remove failed/);
  assert.deepEqual(calls, [`remove:${pub}:100`, `remove:${pub}:1`]);
  io.remove = remove;
  assert.equal(await completeDeletion(uid, io), 'deleted');
  assert.deepEqual(calls.slice(2), [`remove:${priv}:1`, 'remove:reviewed-photos:1', 'scrub', 'deleteLogin']);
});

test('silent no-op, unsafe folder and scrub failure do not delete login', async () => {
  const noop = fixture();
  noop.io.remove = async () => {};
  await assert.rejects(completeDeletion(uid, noop.io), /did not finish/);
  assert.deepEqual(noop.calls, []);
  const folder = fixture();
  folder.files[pub] = [{ id: null, name: 'unexpected-folder' }];
  await assert.rejects(completeDeletion(uid, folder.io), /Unexpected account photo path/);
  assert.deepEqual(folder.calls, []);
  const scrub = fixture();
  scrub.io.scrub = async () => { throw new Error('scrub failed'); };
  await assert.rejects(completeDeletion(uid, scrub.io), /scrub failed/);
  assert.ok(!scrub.calls.includes('deleteLogin'));
});

test('an in-flight upload stops deletion before Storage changes and a retry is safe', async () => {
  const { calls, io } = fixture();
  let pending = true;
  const protectedFixture = io.protectedFixture;
  const guarded = {
    ...io, protectedFixture,
    freezeMedia: async () => {
      calls.push('freeze');
      if (pending) throw new Error('upload still finishing');
    },
  };
  await assert.rejects(completeDeletion(uid, guarded), /upload still finishing/);
  assert.deepEqual(calls, ['freeze']);
  pending = false;
  assert.equal(await completeDeletion(uid, guarded), 'deleted');
  assert.deepEqual(calls, ['freeze', 'freeze', `remove:${pub}:100`, `remove:${pub}:1`,
    `remove:${priv}:1`, 'remove:reviewed-photos:1', 'scrub', 'deleteLogin']);
});
