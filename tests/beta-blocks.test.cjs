const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');

// Exercise the app's safety handlers with a deferred database response.
const app = readFileSync(require.resolve('../App.js'),'utf8');
const handlers = app.slice(app.indexOf('async function fetchBlockedUsers('),app.indexOf('async function submitReport('));
function setup(error=null,read=async()=>({data:[]})) {
  const closed=[];
  const authIdentity={current:{userId:'self',revision:1}};
  const state={ids:[]};
  const query={insert:async()=>({error}),select:()=>({eq:read})};
  const actions=runInNewContext(handlers+';({blockUser,fetchBlockedUsers})',{
    session:{user:{id:'self'}},authIdentity,blockListRevision:{current:0},
    supabase:{from:()=>query},Alert:{alert:()=>closed.push('error')},
    selectedListing:{seller_id:'seller'},selectedThread:{author_id:'writer'},
    replyingToPost:{authorId:'reply'},
    closeListingDetail:()=>closed.push('listing'),closeDiscussionThread:()=>closed.push('thread'),
    setReplyingToPost:()=>closed.push('reply'),
    setBlockedUserIds:change=>{state.ids=typeof change==='function'?change(state.ids):change;},
  });
  return {actions,state,authIdentity,closed};
}

test('blocking clears only the affected cached safety surface',async()=>{
  for(const [id,view] of [['seller','listing'],['writer','thread'],['reply','reply'],['other',null]]) {
    const {actions,state,closed}=setup();
    await actions.blockUser(id);
    assert.deepEqual(closed,view?[view]:[]);
    assert.deepEqual([...state.ids],[id]);
  }
});

test('failed and stale block writes do not affect another session',async()=>{
  const failure=setup({message:'Denied'});
  await failure.actions.blockUser('seller');
  assert.deepEqual(failure.closed,['error']);
  const stale=setup();
  const pending=stale.actions.blockUser('seller');
  stale.authIdentity.current.revision++;
  await pending;
  assert.deepEqual(stale.closed,[]);
  assert.equal(stale.state.ids.length,0);
});

test('an older block list refresh cannot bring a blocked seller back',async()=>{
  let resolve;
  const {actions,state}=setup(null,()=>new Promise(done=>{resolve=done;}));
  const stale=actions.fetchBlockedUsers('self');
  await actions.blockUser('seller');
  resolve({data:[]});
  await stale;
  assert.deepEqual([...state.ids],['seller']);
});
