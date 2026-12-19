import {performance} from 'node:perf_hooks';
import {authorDirectory, contrastRatio, marketplacePageSize, mobileContrast, refreshReads, startupReads} from '../src/mobileQuality.mjs';

const calls = {
  guest: {directory:4, events:1, catalog:1, marketplace:1, standings:2, news:1},
  adult: {identity:3, directory:7, events:4, catalog:1, marketplace:1, standings:2, news:1,
    blocked:1, followedClubs:1, matchFollows:1, automaticStandings:0},
};
const count = (reads, actor) => reads.reduce((sum, key) => sum + calls[actor][key], 0);
const oldStartup = ['directory', 'marketplace', 'events', 'standings', 'news'];
const oldAdultRefresh = [...oldStartup, 'identity', 'followedClubs', 'matchFollows'];
console.table([
  {scenario:'Guest startup', before:count(oldStartup,'guest'), after:count(startupReads,'guest')},
  {scenario:'Adult startup', before:count(['identity',...oldStartup,'blocked','followedClubs','matchFollows'],'adult'),
    after:count(['identity',...startupReads,'blocked','followedClubs','matchFollows'],'adult')},
  {scenario:'Adult manual standings refresh', before:count(oldAdultRefresh,'adult'), after:count(refreshReads('standings',true),'adult')},
  {scenario:'Adult news refresh', before:count(oldAdultRefresh,'adult'), after:count(refreshReads('news',true),'adult')},
]);

const total = 120;
console.table([{scenario:'Initial Marketplace cards, 120 matches',before:total,after:marketplacePageSize},
  {scenario:'Initial image components, three legacy photos per listing',before:total*3,after:marketplacePageSize}]);
console.table([
  {scenario:'Dark input border on input background',before:contrastRatio('#34343B','#0B0B0E').toFixed(2),after:contrastRatio(mobileContrast.dark.controlBorder,'#0B0B0E').toFixed(2)},
  {scenario:'Light input border on input background',before:contrastRatio('#D4D4DB','#F3F3F5').toFixed(2),after:contrastRatio(mobileContrast.light.controlBorder,'#F3F3F5').toFixed(2)},
  {scenario:'Dark danger text on elevated card',before:contrastRatio('#EF4444','#25252B').toFixed(2),after:contrastRatio(mobileContrast.dark.dangerText,'#25252B').toFixed(2)},
]);

const profiles=Array.from({length:600},(_,id)=>({id,full_name:'Synthetic rider '+id,base_roles:['spectator']}));
const memberships=Array.from({length:1200},(_,id)=>({user_id:id%600,status:'approved',roles:['rider']}));
const authors=Array.from({length:120},(_,i)=>i*5);
function baseline() {
  for (const id of authors) {
    const profile=profiles.find(p=>p.id===id);
    const roles=memberships.filter(m=>m.user_id===id&&m.status==='approved').flatMap(m=>m.roles);
    if(new Set([...profile.base_roles,...roles]).size!==2)throw new Error('Incorrect baseline result');
  }
}
function candidate() {
  const lookup=authorDirectory(profiles,memberships);
  for(const id of authors)if(lookup.get(id).roles.length!==2)throw new Error('Incorrect indexed result');
}
function median(samples) {return samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)];}
const before=[],after=[];
for(let i=0;i<18;i++){
  let start=performance.now(); for(let j=0;j<30;j++)baseline(); let duration=(performance.now()-start)/30;
  if(i>=3)before.push(duration);
  start=performance.now(); for(let j=0;j<30;j++)candidate(); duration=(performance.now()-start)/30;
  if(i>=3)after.push(duration);
}
console.log('Synthetic author lookup median in ms per 120 lookups, including index construction:',{
  before:median(before).toFixed(3), after:median(after).toFixed(3),
});
