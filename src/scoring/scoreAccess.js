import {scoreSessionClient} from '../../supabase';
import {boundedMatchRequest, captureMatchRevisions} from '../../matchEdits.mjs';

export function isScoreNetworkFailure(response) {
  return response.status === 0 && !response.error?.code;
}

// Supply the token that opened the editor. A queued request must never pick up
// credentials for a different user through the shared client's token callback.
function matchRequest(session, build) {
  const client = scoreSessionClient(session);
  return boundedMatchRequest(signal => build(client).abortSignal(signal));
}
function failed(response) {
  if (isScoreNetworkFailure(response)) return {state: 'offline'};
  if ([401, 403].includes(response.status) || response.error?.code === '42501') return {state: 'denied', status:response.status};
  return {state: 'unavailable'};
}
export function checkScoringAccount(session) {
  return matchRequest(session, client => client.rpc('account_access'));
}
export async function authorizeScoring(session, id) {
  const account = await checkScoringAccount(session);
  if (account.error) return failed(account);
  if (account.data?.band !== 'adult') return {state: 'denied'};
  const [fixture, permission] = await Promise.all([
    matchRequest(session, client => client.from('club_events')
      .select('id,title,event_date,event_type,fixture_revision,score_revision,scorekeeper_ids,result_summary,individual_scores,is_live,score_mode,match_report')
      .eq('id', id).eq('event_type', 'match').maybeSingle()),
    matchRequest(session, client => client.rpc('can_edit_fixture_report_links', {p_event_id: id})),
  ]);
  if (fixture.error || permission.error) return failed(fixture.error ? fixture : permission);
  if (!fixture.data || (!permission.data && !fixture.data.scorekeeper_ids?.includes(session.user.id))) return {state: 'denied'};
  if (!captureMatchRevisions(fixture.data)) return {state: 'unavailable'};
  return {state: 'ready', fixture: fixture.data, manager: permission.data === true};
}
export async function sendScoreRequest(session, args) {
  const response = await matchRequest(session, client => client.rpc('save_match_score', args));
  return {data: response.data, error: response.error && {
    code: response.error.code, message: response.error.message, status: response.status,
  }};
}
