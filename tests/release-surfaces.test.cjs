const test=require('node:test');
const assert=require('node:assert/strict');
const read=p=>require('node:fs').readFileSync(p,'utf8');
test('closed surfaces cover raw, contact, reaction and mediated reads',()=>{
 const sql=read('supabase/migrations/20261224180000_mobile_surface_gates.sql');
 for(const table of ['discussion_channels','discussion_threads','discussion_posts','thread_reactions','marketplace_listings','marketplace_comments','listing_contacts'])assert(sql.includes("'"+table+"'"));
 assert.match(sql,/as restrictive for all to anon,authenticated[\s\S]+with check/);
 assert.match(sql,/check \(juniors is false\)/);
 for(const kind of ['listing','thread','reply'])assert(sql.includes("when '"+kind+"' then app_private.surface_enabled"));
 const app=read('App.js');
 for(const key of ['community','marketplace'])assert(app.includes('adult&&access.'+key+'===true'));
 assert(!read('src/safety/Access.js').includes('options.juniors'));
});
test('simulation verifies seller and comment with caller access',()=>{
 const push=read('supabase/functions/send-push/index.ts').split("kind === 'listing_comment'")[1];
 assert.match(push,/access.marketplace !== true/);
 assert.equal(push.match(/userClient\s+\.from\('marketplace_/g).length,2);
 assert.match(push,/simulated: true/);
});
