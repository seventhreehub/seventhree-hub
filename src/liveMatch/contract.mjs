// Consumes only the private, clearance-checked RPC projection. Never parse local draft fields.
/**
 * @typedef {{fixture:string,version:number,revision:number,first:string,second:string,score:string,checked:number}} Score
 * @typedef {Score & {state:string,expires:number}} Projection
 * @typedef {{status:string} & Partial<Score> & {deadline?:number}} Subscription
 */
export const freshness = 60;
/** @param {string} fixture @param {number} version */
export function start(fixture, version) {
  return { fixture, version, revision: -1, status: 'waiting' };
}
export function stop() {
  return { status: 'stopped' };
}
/** @param {Subscription} previous @param {Projection|null} row @param {number} now */
export function receive(previous, row, now) {
  if (previous.status === 'stopped' || previous.status === 'official') return previous;
  if (
    !row ||
    row.fixture !== previous.fixture ||
    row.version !== previous.version ||
    !Number.isSafeInteger(row.revision) ||
    row.revision < 1 ||
    !Number.isSafeInteger(row.checked) ||
    !Number.isSafeInteger(row.expires) ||
    !['official', 'provisional'].includes(row.state) ||
    typeof row.score !== 'string' ||
    !/^[0-9]{1,4} *[-–:] *[0-9]{1,4}$/.test(row.score) ||
    ![row.first, row.second].every(
      (n) => typeof n === 'string' && n.trim() && n.length <= 40 && !/[\r\n]/.test(n),
    )
  )
    return stop();
  if (row.revision < (previous.revision ?? -1) || row.checked < (previous.checked ?? 0)) return previous;
  if (row.checked > now + 10 || now >= row.expires || row.checked + freshness <= now) return stop();
  if (
    previous.revision === row.revision &&
    (row.score !== previous.score ||
      row.state !== previous.status ||
      previous.first !== row.first ||
      previous.second !== row.second)
  )
    return stop();
  return {
    fixture: row.fixture,
    version: row.version,
    revision: row.revision,
    checked: row.checked,
    status: row.state,
    score: row.score,
    first: row.first,
    second: row.second,
    deadline: Math.min(row.expires, row.checked + freshness),
  };
}
/** @param {Subscription} state @param {number} now */
export function display(state, now) {
  if (!state.deadline || state.deadline <= now) return null;
  return {
    fixture: state.fixture,
    revision: state.revision,
    first: state.first,
    second: state.second,
    score: state.score,
    official: state.status === 'official',
    deadline: state.deadline,
  };
}
