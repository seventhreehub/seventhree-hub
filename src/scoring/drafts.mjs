import {captureMatchRevisions, matchHasScore, prepareScoreRequest} from '../../matchEdits.mjs';

const schema = 1;
const maxFixtures = 24;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const uuid = value => typeof value === 'string' && uuidPattern.test(value);
const text = (value, max) => typeof value === 'string' && value.length <= max;
const nonNegativeInt = value => Number.isSafeInteger(value) && value >= 0;
export const offlineScoreWindow = 12 * 60 * 60 * 1000;

// React Native does not consistently supply the browser's atob function.
function decodeJwtPayload(token) {
  const parts = token.split('.');
  const encoded = parts[1];
  if (parts.length !== 3 || !encoded || encoded.length > 16384 || encoded.length % 4 === 1) throw new Error('Invalid JWT');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const bytes = new Uint8Array(Math.floor(encoded.length * 6 / 8));
  let bits = 0, value = 0, position = 0;
  for (const character of encoded) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error('Invalid JWT');
    value = (value << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[position++] = value >>> bits;
      value &= (1 << bits) - 1;
    }
  }
  if (value !== 0) throw new Error('Invalid JWT');
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function scoringIdentity(session) {
  try {
    const claims = decodeJwtPayload(session.access_token);
    if (uuid(session.user.id) && claims.sub === session.user.id && uuid(claims.session_id)) {
      return {owner: session.user.id, sessionId: claims.session_id};
    }
  } catch {}
  return null;
}

export function fieldsForFixture(fixture) {
  return {
    live: Boolean(fixture.is_live), mode: fixture.score_mode || 'team', summary: fixture.result_summary || '',
    riders: (fixture.individual_scores || []).map(({rider, points}) => ({rider, points})),
    report: fixture.match_report || '', reason: '', riderName: '', riderPoints: '',
  };
}

export function newScoreDraft(identity, fixture, manager, now = Date.now()) {
  const initial = fieldsForFixture(fixture);
  return {
    owner: identity.owner,
    fixture: {id: fixture.id, title: fixture.title, date: fixture.event_date || ''},
    base: captureMatchRevisions(fixture),
    initial,
    fields: initial,
    formerlyFinal: !fixture.is_live && matchHasScore(fixture),
    pending: null,
    lease: {sessionId: identity.sessionId, checkedAt: now, manager},
  };
}

function validFields(fields) {
  return fields && typeof fields.live === 'boolean' && ['team', 'individual'].includes(fields.mode)
    && text(fields.summary, 500) && text(fields.report, 12000) && text(fields.reason, 500)
    && text(fields.riderName, 120) && text(fields.riderPoints, 16)
    && Array.isArray(fields.riders) && fields.riders.length <= 200
    && fields.riders.every(row => row && text(row.rider, 120) && Number.isSafeInteger(row.points)
      && Math.abs(row.points) <= 999999999999999);
}

function payload(fields) {
  return {
    live: fields.live, mode: fields.mode, summary: fields.summary.trim() || null, riders: fields.riders,
    report: fields.report.trim() || null, reason_text: fields.reason.trim() || null,
  };
}

export function sameScoreRevision(record, fixture) {
  return record.base.event === fixture.id && record.base.expected_fixture === fixture.fixture_revision
    && record.base.expected_score === fixture.score_revision;
}

export function offlineScoreAllowed(record, identity, now = Date.now()) {
  const lease = record.lease;
  return !!identity && record.owner === identity.owner && lease?.sessionId === identity.sessionId
    && now >= lease.checkedAt && now - lease.checkedAt < offlineScoreWindow;
}

export function scoreDraftChanged(record) {
  return JSON.stringify(record.initial) !== JSON.stringify(record.fields);
}

export function scoreAction(record) {
  const {fields, initial, formerlyFinal} = record;
  const scoreChanged = fields.live !== initial.live || fields.mode !== initial.mode
    || fields.summary.trim() !== initial.summary.trim() || JSON.stringify(fields.riders) !== JSON.stringify(initial.riders);
  if (formerlyFinal && scoreChanged) return fields.live ? 'reopen' : 'correct';
  if (!formerlyFinal && !fields.live && (fields.summary.trim() || fields.riders.length)) return 'publish';
  return 'save';
}

export function withPendingScore(record, makeId) {
  if (record.pending) return record;
  return {...record, pending: prepareScoreRequest(record.base, payload(record.fields), null, makeId).args};
}

function validDraft(record, owner, id) {
  if (record?.owner !== owner || record.fixture?.id !== id || !uuid(id)
    || !text(record.fixture.title, 500) || !text(record.fixture.date, 500) || record.base?.event !== id
    || !nonNegativeInt(record.base.expected_fixture) || !nonNegativeInt(record.base.expected_score)
    || !validFields(record.initial) || !validFields(record.fields) || typeof record.formerlyFinal !== 'boolean') return false;
  const {lease, pending} = record;
  return (lease === null || (uuid(lease?.sessionId) && nonNegativeInt(lease.checkedAt) && typeof lease.manager === 'boolean'))
    && (pending === null || (uuid(pending?.request_id)
      && JSON.stringify(withPendingScore({...record, pending: null}, () => pending.request_id).pending) === JSON.stringify(pending)));
}

export class CorruptScoreDraftsError extends Error {}

// Serialize the whole read-modify-write transaction so overlapping editor mounts
// and rapid field updates cannot replace another fixture's stored draft.
export function createScoreVault({read, seal, open, write, remove, purge = remove}) {
  let tail = Promise.resolve();
  function run(action) {
    const next = tail.then(action);
    tail = next.catch(() => {});
    return next;
  }
  async function load(owner) {
    if (!uuid(owner)) throw new Error('Missing scoring identity');
    const raw = await read(owner);
    if (raw === null) return {};
    const plaintext = await open(owner, raw);
    try {
      const doc = JSON.parse(plaintext);
      if (doc.version !== schema || doc.owner !== owner || !doc.items || Array.isArray(doc.items)
        || typeof doc.items !== 'object' || Object.keys(doc.items).length > maxFixtures
        || !Object.entries(doc.items).every(([id, record]) => validDraft(record, owner, id))) throw new Error();
      return doc.items;
    } catch {
      throw new CorruptScoreDraftsError('Stored score drafts could not be read');
    }
  }
  async function save(owner, items) {
    if (Object.keys(items).length === 0) return remove(owner);
    const encoded = await seal(owner, JSON.stringify({version: schema, owner, items}));
    if (encoded.length > 1500000) throw new Error('Scoring storage is full');
    await write(owner, encoded);
  }
  return {
    list: owner => run(async () => Object.values(await load(owner))),
    authorize: fresh => run(async () => {
      const {owner, fixture} = fresh;
      const items = await load(owner);
      const previous = items[fixture.id];
      const record = previous && (previous.pending || scoreDraftChanged(previous)) ? {...previous, lease: fresh.lease} : fresh;
      if (!validDraft(record, owner, fixture.id)) throw new Error('Invalid score draft');
      if (!previous && Object.keys(items).length === maxFixtures) {
        const clean = Object.keys(items).find(id => !items[id].pending && !scoreDraftChanged(items[id]));
        if (!clean) throw new Error('Finish or discard a draft before adding more');
        delete items[clean];
      }
      await save(owner, {...items, [fixture.id]: record});
      return record;
    }),
    put: record => run(async () => {
      const {owner, fixture} = record;
      if (!validDraft(record, owner, fixture.id)) throw new Error('Invalid score draft');
      const items = await load(owner);
      const lease = items[fixture.id]?.lease;
      if (!lease || lease.sessionId !== record.lease?.sessionId || lease.checkedAt !== record.lease.checkedAt) {
        throw new Error('Scoring access changed');
      }
      await save(owner, {...items, [fixture.id]: record});
    }),
    confirm: (owner, id, requestId) => run(async () => {
      const items = await load(owner);
      if (items[id]?.pending?.request_id !== requestId) return;
      delete items[id];
      await save(owner, items);
    }),
    discard: (owner, id) => run(async () => {
      const items = await load(owner);
      delete items[id];
      await save(owner, items);
    }),
    discardCorrupt: owner => run(async () => {
      try { await load(owner); }
      catch (error) {
        if (error instanceof CorruptScoreDraftsError) return purge(owner);
        throw error;
      }
    }),
    revokeOffline: (owner, id) => run(async () => {
      const items = await load(owner);
      for (const record of Object.values(items)) {
        if (!id || record.fixture.id === id) record.lease = null;
      }
      await save(owner, items);
    }),
  };
}

const officialResultMessages = new Set([
  'Use the official championship workflow for this result',
  'Use the automatic standings result editor',
  'Publish the result through automatic standings',
]);

export async function submitScoreDraft({record, identity, authorize, send, vault, makeId, stillActive = () => true}) {
  if (record.owner !== identity?.owner) return {state: 'denied', record: null};
  const access = await authorize();
  if (!stillActive()) return {state: 'closed', record};
  if (access.state === 'denied') {
    await vault.revokeOffline(record.owner, record.fixture.id).catch(() => {});
    return {state: 'denied', record: null};
  }
  if (access.state !== 'ready') return {state: access.state, record};
  if (!record.pending && !sameScoreRevision(record, access.fixture)) return {state: 'conflict', record};
  if (!record.pending && ['reopen', 'correct'].includes(scoreAction(record)) && !access.manager) {
    return {state: 'manager', record};
  }
  const pending = withPendingScore(record, makeId);
  await vault.put(pending);
  if (!stillActive()) return {state: 'closed', record: pending};
  const {data, error} = await send(pending.pending).catch(() => ({}));
  if (error?.code === '40001') return {state: 'conflict', record: pending};
  const officialResultRequired = error?.code === '42501' && officialResultMessages.has(error.message);
  if (!officialResultRequired && (error?.code === '42501' || error?.status === 401 || error?.status === 403)) {
    await vault.revokeOffline(record.owner, record.fixture.id).catch(() => {});
    return {state: 'denied', record: null};
  }
  if (officialResultRequired || error?.code === '22023') {
    const editable = {...pending, pending: null};
    await vault.put(editable);
    return {state: 'invalid', record: editable, detail: error.message};
  }
  if (!data || error) return {state: 'pending', record: pending};
  try {
    await vault.confirm(record.owner, record.fixture.id, pending.pending.request_id);
  } catch {
    // Keep the receipt on disk if cleanup failed. Reopening can safely confirm it.
    return {state: 'confirmedOnServer', record: pending, data};
  }
  return {state: 'confirmed', record: null, data};
}

// One renewal budget per submission. Never transfer a queued command to another login.
export function renewableSubmission({session, current, renew, check, send}) {
  let active = session;
  let renewed = false;
  const expected = scoringIdentity(active);
  const matches = candidate => {
    const id = scoringIdentity(candidate);
    return !!expected && expected.owner === id?.owner && expected.sessionId === id.sessionId;
  };
  async function retry() {
    if (renewed || !matches(current())) return {state:'denied'};
    renewed = true;
    try {
      const fresh = await renew(active);
      if (!matches(fresh) || !matches(current())) return {state:'denied'};
      active = fresh;
      return await check(active);
    } catch { return {state:'unavailable'}; }
  }
  return {
    async authorize() {
      if (!matches(current())) return {state:'denied'};
      const access = await check(active);
      return access.status === 401 ? retry() : access;
    },
    async send(args) {
      const denied = {error:{status:403}};
      if (!matches(current())) return denied;
      const result = await send(active,args);
      if (result.error?.status !== 401) return result;
      const access = await retry();
      if (access.state === 'denied' || !matches(current())) return denied;
      if (access.state !== 'ready') return {};
      return send(active,args);
    },
  };
}
