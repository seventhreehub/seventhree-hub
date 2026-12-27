// Offline source overlays only. No credentials, network, push sender or repository mutations.
const { readFileSync, mkdirSync, writeFileSync, mkdtempSync } = require('node:fs');
const { join, dirname } = require('node:path');
const testRef = 'djinsuxoqmbuxorfiqzd';
const releaseRef = 'iluasrnckksqpabfhgyg';
function overlays() {
  const result = {};
  function copy(path, changes = []) {
    let s = readFileSync(require.resolve('../' + path), 'utf8');
    for (const [from, to] of changes) {
      if (s.split(from).length !== 2) throw Error('Review changed mapping in ' + path);
      s = s.replace(from, to);
    }
    if ([testRef, 'send-push-acceptance', 'delete-account-media'].some((key) => s.includes(key)))
      throw Error('Mixed target ' + path);
    result[path] = s;
  }
  copy('supabase.js', [
    [testRef, releaseRef],
    ['EXPO_PUBLIC_PHASE3_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_URL'],
    ['EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'],
    [
      "process.env.EXPO_PUBLIC_PHASE3_TEST !== '1'",
      "process.env.EXPO_PUBLIC_PHASE3_TEST || process.env.EXPO_PUBLIC_RELEASE_TARGET !== 'approved-live'",
    ],
    ['Launch this owner testing branch with npm run start:phase3.', 'Explicit live target required.'],
    [
      'This owner testing build accepts only the isolated Phase 3 project and its publishable key.',
      'Unexpected release project or key.',
    ],
    ['sth-acceptance-20261211', 'sth-live-v1'],
  ]);
  copy('src/scoring/scoreVault.js', [['sth-phase3-score', 'sth-live-score']]);
  const deletion = ['delete-account-media', 'delete-account'];
  copy('src/safety/Access.js', [deletion]);
  copy('App.js', [
    deletion,
    [
      "await supabase.functions.invoke('send-push-acceptance',{body:payload})",
      "{data:null,error:'Delivery disabled'}",
    ],
  ]);
  copy('src/championships/ChampionshipHub.js', [
    [
      "await supabase.functions.invoke('send-push-acceptance',{body:{kind:'championship',edition_id:id,notice_kind:noticeKind}});",
      'return; // Dispatch requires separate approval.',
    ],
  ]);
  for (const fn of ['delete-account', 'reviewed-media'])
    copy('supabase/functions/' + fn + '/index.ts', [[testRef, releaseRef]]);
  copy('supabase/functions/delete-account/cleanup.ts');
  copy('supabase/functions/_shared/photo.mjs');
  return result;
}
module.exports = overlays;
if (require.main === module) {
  const files = overlays();
  const root = mkdtempSync(join(require('node:os').tmpdir(), 'sth-review-'));
  for (const [path, s] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), s, { flag: 'wx' });
  }
  console.log('Review only', root);
}
