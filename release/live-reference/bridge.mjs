// Not imported by the app. Feed only authenticated live_score_preview responses.
// Allocate one bridge per explicit subscription and retire it on account/consent changes.
import { start, receive, display, stop } from '../../src/liveMatch/contract.mjs';

export function scoreBridge({ platform, gates, fixture, version, generation }) {
  const allowed =
    ['ios', 'android'].includes(platform) &&
    gates?.[platform] === true &&
    Number.isSafeInteger(version) &&
    version >= 0 &&
    Number.isSafeInteger(generation) &&
    generation > 0 &&
    typeof fixture === 'string' &&
    /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(fixture);
  let state = allowed ? start(fixture, version) : stop();
  const cancel = () => {
    state = stop();
    return allowed ? { command: 'clear', fixture, generation } : null;
  };
  return {
    cancel,
    project(row, epoch, now) {
      if (epoch !== generation || ['stopped', 'official'].includes(state.status)) return null;
      if (!Number.isSafeInteger(now) || (state.deadline && state.deadline <= now)) return cancel();
      const next = receive(state, row, now);
      if (next === state) return null;
      const card = display(next, now);
      if (!card) return cancel();
      const { first, second, score, revision, official, deadline } = card;
      const initial = state.status === 'waiting';
      if (initial && official) return cancel();
      if (
        !initial &&
        first === state.first &&
        second === state.second &&
        revision === state.revision &&
        deadline === state.deadline
      )
        return null;
      state = next;
      return {
        command: official ? 'finish' : initial ? 'start' : 'update',
        generation,
        fixture,
        url: 'seventhreehub://match/' + fixture,
        content: { first, second, score, revision, deadline, official },
      };
    },
  };
}
