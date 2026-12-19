// Hold the original revisions for the life of the editor. Refreshing a match
// updates the displayed server state without rebasing an unsaved draft.
export function captureMatchRevisions(event) {
  if (!Number.isInteger(event.fixture_revision) || !Number.isInteger(event.score_revision)) return null;
  return { event: event.id, expected_score: event.score_revision, expected_fixture: event.fixture_revision };
}

export function matchHasScore(event) {
  return Boolean(event.result_summary?.trim() || event.individual_scores?.length);
}

export function prepareScoreRequest(base, fields, pending, makeId) {
  const payload = { ...base, ...fields };
  const signature = JSON.stringify(payload);
  if (pending?.signature === signature) return pending;
  return { signature, args: { ...payload, request_id: makeId() } };
}

export function isStaleScoreError(error) {
  return error?.code === '40001';
}

// Abort only the HTTP wait. The database may already have committed the request.
export async function boundedMatchRequest(createRequest, waitMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), waitMs);
  try {
    return await createRequest(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}
