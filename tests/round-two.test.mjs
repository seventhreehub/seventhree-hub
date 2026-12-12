import test from 'node:test';
import assert from 'node:assert/strict';
import { scopedRecords,fixtureStatus } from '../src/acceptanceLists.mjs';
import { categoryProgress,toggleChoice } from '../src/championships/model.mjs';
import { publicationIssues,editorialValues } from '../src/featured/model.mjs';

const clubs=[{id:'a',region:'SA'},{id:'b',region:'North'}];
const leagues=[{id:'one',name:'Open',region:'North',in_standings:true},{id:'two',name:'State',region:'SA',in_standings:true}];
const fixtures=[{club_id:'a',competition:'State'},{club_id:'b',competition:'Open',participating_club_ids:['a']}];
const grant={permission:'manage_fixtures',scope_type:'club',scope_value:'a'};

test('only host fixtures are included for club delegates, even for away appearances',()=>{
  assert.deepEqual(scopedRecords(grant,fixtures,clubs,leagues),[fixtures[0]]);
  assert.deepEqual(scopedRecords({...grant,revoked_at:'today'},fixtures,clubs,leagues),[]);
  assert.deepEqual(scopedRecords({...grant,permission:'manage_members'},fixtures,clubs,leagues),[]);
});
test('standings respect region, explicit league limits and archived records',()=>{
  const regional={permission:'manage_standings',scope_type:'region',scope_value:'North'};
  const options=[...leagues,{...leagues[0],archived_at:'yesterday'},{...leagues[0],in_standings:false}];
  assert.deepEqual(scopedRecords(regional,options,clubs,leagues),[leagues[0]]);
  assert.deepEqual(scopedRecords({...regional,scope_type:'league',scope_value:'two'},options,clubs,leagues),[leagues[1]]);
});
test('live, early official completion and reversal keep one status',()=>{
  const event={event_timestamp:'2027-01-01T10:00:00Z',result_summary:'44–42'};
  assert.equal(fixtureStatus({...event,is_live:true},0),'Live');
  assert.equal(fixtureStatus(event,0),'Past');
  assert.equal(fixtureStatus({...event,result_summary:''},0),'Upcoming');
});
const data={categories:[{id:1},{id:2}],stages:[{id:'f',stage_no:2,category_id:1,title:'Final'},
  {id:'q',stage_no:1,category_id:1,title:'Heats'}],meetings:[{id:'h',stage_id:'q'},{id:'end',stage_id:'f'}],
  entries:[{category_id:1}],routes:[{id:'r',method:'position',target_stage_id:'f',title:'Top four'}]};
test('each category gets separate entry counts and actionable publication checks',()=>{
  const [first,second]=categoryProgress(data);
  assert.equal(first.entries,1);
  assert.equal(second.entries,0);
  assert.match(second.missing[0],/format/);
  assert.match(first.missing[0],/source meetings/);
  assert.match(categoryProgress({...data,routes:[]})[0].missing[0],/reach Final/);
});
test('a draw cannot feed itself and manual decisions do not invent a source',()=>{
  const check=id=>categoryProgress({...data,route_sources:[{route_id:'r',source_meeting_id:id}]})[0].missing;
  assert.match(check('end')[0],/earlier/);
  assert.deepEqual(check('h'),[]);
  assert.deepEqual(categoryProgress({...data,routes:[{...data.routes[0],method:'manual'}]})[0].missing,[]);
});
test('title-only draft, separate publication prompts and optional descriptions',()=>{
  const draft={title:'Draft',description:'',attribution:'',cover_alt:'',body:'',format:'article'};
  assert.equal(editorialValues(draft,'draft',0).status,'draft');
  assert.deepEqual(Object.keys(publicationIssues(draft)),['description','attribution','body','reviewed']);
  const post={...draft,body:'![](a.jpeg)',cover_path:'a.jpeg',description:'Race',attribution:'Author',reviewed:true};
  assert.deepEqual(publicationIssues(post),{});
  assert.equal(editorialValues(post,'published',0).article[0].text,'');
  assert.ok(publicationIssues({...post,format:'youtube',source_url:'javascript:alert(1)'}).source_url);
});

test('fresh draws and qualification selections retain arrays when picking several IDs',()=>{
  const selected=toggleChoice(['first'],'tie');
  assert.deepEqual(selected,['first','tie']);
  assert.deepEqual(toggleChoice(selected,'tie'),['first']);
});
