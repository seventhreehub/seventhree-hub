// Runner-only synthetic transport. No login, storage writes or real user credentials.
const sample = require('./capture-data.json');
const uid='00000000-0000-4000-8000-000000001111';
const session={user:{id:uid,user_metadata:{}}};
const profile={id:uid,full_name:'Club Member',base_roles:[]};
const tables={
  clubs:sample.clubs,club_logos:sample.logos,profiles:[profile],
  user_roles:[{id:1,user_id:uid,club_id:sample.club,roles:['rider'],status:'approved'}],
  club_announcements:[{id:1,club_id:sample.club,title:sample.title,body:sample.body,target_roles:['rider'],created_at:new Date().toISOString()}],
  account_access:{band:'adult'},app_list_profiles:[profile],
};
const localFetch=async(url,init)=>{
 const name=String(url).split('?')[0].split('/').pop();
 const rows=tables[name]||[];
 const data=name==='profiles' ? profile : rows;
 return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
};
