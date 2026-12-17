import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {createCipheriv, createDecipheriv, randomBytes, randomUUID} from 'node:crypto';
import test from 'node:test';
import {
  CorruptScoreDraftsError, createScoreVault, newScoreDraft, offlineScoreAllowed, offlineScoreWindow,
  scoreAction, scoreDraftChanged, scoringIdentity, submitScoreDraft,
} from '../src/scoring/drafts.mjs';

const identity = {owner: randomUUID(), sessionId: randomUUID()};
const other = {owner: randomUUID(), sessionId: randomUUID()};
const fixture = {id: randomUUID(), title: 'Synthetic speedway final', score_revision: 4, fixture_revision: 2, is_live: true};
const ready = {state: 'ready', fixture, manager: false};
const sample = newScoreDraft(identity, fixture, false);
const draft = {...sample, fields: {...sample.fields, summary: 'Alder Vale 20–18 Gorse Bank', riderName: 'Fictional Rider', riderPoints: '3'}};

function device() {
  const disk = new Map(), keys = new Map();
  return {
    disk,
    restart() {
      return createScoreVault({
        read: async owner => disk.get(owner) ?? null,
        write: async (owner, encrypted) => disk.set(owner, encrypted),
        remove: async owner => disk.delete(owner),
        async seal(owner, value) {
          if (!keys.has(owner)) keys.set(owner, randomBytes(32));
          const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', keys.get(owner), iv);
          cipher.setAAD(Buffer.from(owner));
          return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString('base64');
        },
        async open(owner, encrypted) {
          try {
            const bytes = Buffer.from(encrypted, 'base64');
            const decipher = createDecipheriv('aes-256-gcm', keys.get(owner), bytes.subarray(0, 12));
            decipher.setAAD(Buffer.from(owner));
            decipher.setAuthTag(bytes.subarray(-16));
            return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]).toString();
          } catch { throw new CorruptScoreDraftsError(); }
        },
      });
    },
  };
}
const noWrite = () => assert.fail('No score should be sent');
function submit(vault, record, overrides = {}) {
  return submitScoreDraft({vault, record, identity, authorize: async () => ready, send: noWrite, makeId: randomUUID, ...overrides});
}

test('an encrypted draft survives process restart with its pinned revisions and unfinished rider entry', async () => {
  const storage = device();
  await storage.restart().authorize(draft);
  assert.ok(!storage.disk.get(identity.owner).includes('Fictional Rider'));
  const [recovered] = await storage.restart().list(identity.owner);
  assert.deepEqual(recovered, draft);
  assert.equal(scoreDraftChanged(recovered), true);
  assert.equal(offlineScoreAllowed(recovered, identity), true);
  assert.equal(offlineScoreAllowed(recovered, identity, sample.lease.checkedAt + offlineScoreWindow), false);
  assert.equal(offlineScoreAllowed(recovered, identity, sample.lease.checkedAt - 1), false);
});

test('account switching and a new session never inherit the offline authorization', async () => {
  const vault = device().restart();
  await vault.authorize(draft);
  assert.deepEqual(await vault.list(other.owner), []);
  assert.equal(offlineScoreAllowed(draft, other), false);
  assert.equal(offlineScoreAllowed(draft, {...identity, sessionId: other.sessionId}), false);
  assert.equal((await submit(vault, draft, {identity: other})).state, 'denied');
  await vault.revokeOffline(identity.owner);
  assert.equal(offlineScoreAllowed((await vault.list(identity.owner))[0], identity), false);
  assert.equal((await vault.list(identity.owner))[0].fields.summary, draft.fields.summary);
  await assert.rejects(vault.put(draft), /Scoring access changed/);
});

test('offline recovery verifies the owner and session ID in the cached token scope', () => {
  const makeSession = claims => ({
    user: {id: identity.owner}, access_token: 'header.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.signature',
  });
  assert.deepEqual(scoringIdentity(makeSession({sub: identity.owner, session_id: identity.sessionId, user_metadata: {name: 'Łucja Żółć'}})), identity);
  assert.equal(scoringIdentity({...makeSession({}), access_token: 'header.ab=.signature'}), null);
  assert.equal(scoringIdentity(makeSession({sub: other.owner, session_id: identity.sessionId})), null);
  assert.equal(scoringIdentity(makeSession({sub: identity.owner})), null);
  assert.equal(scoringIdentity(null), null);
});

test('corrupted or transplanted ciphertext is never interpreted as an empty draft or overwritten', async () => {
  const storage = device(), vault = storage.restart();
  await vault.authorize(draft);
  const envelope = storage.disk.get(identity.owner);
  storage.disk.set(other.owner, envelope);
  await assert.rejects(vault.list(other.owner), CorruptScoreDraftsError);
  storage.disk.set(identity.owner, envelope.slice(0, -4) + 'abcd');
  await assert.rejects(vault.put(draft), CorruptScoreDraftsError);
  await vault.discardCorrupt(identity.owner);
  assert.deepEqual(await vault.list(identity.owner), []);
});

test('concurrent local edits never lose another fixture or replace the final typed entry', async () => {
  const storage = device(), vault = storage.restart();
  const second = newScoreDraft(identity, {...fixture, id: randomUUID()}, true);
  const latest = {...draft, fields: {...draft.fields, summary: '42–40'}};
  await Promise.all([vault.authorize(draft), vault.authorize(second), vault.put(latest)]);
  assert.deepEqual(await storage.restart().list(identity.owner), [latest, second]);
  await vault.discard(identity.owner, fixture.id);
  assert.deepEqual(await vault.list(identity.owner), [second]);
});

test('a lost final response remains pending and replays the exact request even after app restart', async () => {
  const storage = device(), vault = storage.restart();
  const final = {...draft, fields: {...draft.fields, live: false, riderName: '', riderPoints: ''}};
  await vault.authorize(final);
  assert.equal(scoreAction(final), 'publish');
  let receipt, publications = 0;
  const incomplete = await submit(vault, final, {send: async request => {
    receipt = request;
    publications++;
    assert.deepEqual((await storage.restart().list(identity.owner))[0].pending, request);
    throw new Error('Connection interrupted after the server committed');
  }});
  assert.equal(incomplete.state, 'pending');
  const restarted = storage.restart();
  const [recovered] = await restarted.list(identity.owner);
  const replay = await submit(restarted, recovered, {
    authorize: async () => ({...ready, fixture: {...fixture, score_revision: 5}}),
    makeId: noWrite,
    send: async args => {
      assert.deepEqual(args, receipt);
      return {data: {replayed: true, published: true, revision: 5}};
    },
  });
  assert.equal(replay.state, 'confirmed');
  assert.equal(publications, 1);
  assert.deepEqual(await restarted.list(identity.owner), []);
});

test('connection failures, permission revocation and a changed fixture revision block new submissions', async () => {
  const storage = device(), vault = storage.restart();
  await vault.authorize(draft);
  assert.equal((await submit(vault, draft, {authorize: async () => ({state: 'offline'})})).state, 'offline');
  for (const revision of ['score_revision', 'fixture_revision']) {
    assert.equal((await submit(vault, draft, {
      authorize: async () => ({...ready, fixture: {...fixture, [revision]: fixture[revision] + 1}}),
    })).state, 'conflict');
  }
  assert.equal((await submit(vault, draft, {authorize: async () => ({state: 'denied'})})).state, 'denied');
  assert.equal(offlineScoreAllowed((await storage.restart().list(identity.owner))[0], identity), false);
});

test('server rejects a pending retry without overwriting a newer score or discarding the original attempt', async () => {
  const storage = device(), vault = storage.restart();
  await vault.authorize(draft);
  const outcome = await submit(vault, draft, {send: async () => ({})});
  assert.equal(outcome.state, 'pending');
  const conflict = await submit(vault, outcome.record, {send: async () => ({error: {code: '40001'}})});
  assert.equal(conflict.state, 'conflict');
  assert.equal(conflict.record.pending.request_id, outcome.record.pending.request_id);
  const denied = await submit(vault, outcome.record, {send: async () => ({error: {status: 403}})});
  assert.equal(denied.state, 'denied');
  assert.equal((await storage.restart().list(identity.owner))[0].lease, null);
});

test('no request is sent if durable save fails or the editor closes while permissions are being checked', async () => {
  const vault = device().restart();
  await assert.rejects(submit({...vault, put: async () => { throw new Error('Storage full'); }}, draft), /Storage full/);
  const closed = await submit(vault, draft, {stillActive: () => false});
  assert.equal(closed.state, 'closed');
  assert.deepEqual(await vault.list(identity.owner), []);
});

test('provisional saves and official corrections remain different actions', async () => {
  assert.equal(scoreAction(draft), 'save');
  const recorded = {...fixture, is_live: false, result_summary: '14–10'};
  const result = newScoreDraft(identity, recorded, true);
  const correction = {...result, fields: {...result.fields, summary: '15–10', reason: 'Corrected event total'}};
  assert.equal(scoreAction(correction), 'correct');
  assert.equal((await submit(device().restart(), correction, {
    authorize: async () => ({...ready, fixture: recorded}),
  })).state, 'manager');
});

test('an official standings or championship route rejection leaves the provisional draft editable', async () => {
  const storage = device(), vault = storage.restart();
  const final = {...draft, fields: {...draft.fields, live: false}};
  await vault.authorize(final);
  const message = 'Publish the result through automatic standings';
  const outcome = await submit(vault, final, {send: async () => ({error: {code: '42501', status: 403, message}})});
  assert.equal(outcome.state, 'invalid');
  assert.equal(outcome.detail, message);
  const [saved] = await storage.restart().list(identity.owner);
  assert.equal(saved.pending, null);
  assert.equal(saved.fields.summary, draft.fields.summary);
  assert.equal(offlineScoreAllowed(saved, identity), true);
});
