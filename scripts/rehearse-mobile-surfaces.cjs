// Disposable local PostgreSQL contract test. No URL or credentials accepted.
// Supply PGlite through NODE_PATH as in rehearse-my-hub. No runtime dependency.
const {PGlite}=require('@electric-sql/pglite');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const read=name=>readFileSync('supabase/'+name+'.sql','utf8');
const original=read('migrations/20261213150000_controlled_access');
const migration=read('migrations/20261224180000_mobile_surface_gates');
const audit=read('audits/mobile-surfaces');
const roles=original.slice(original.indexOf('create function app_private.band('),original.indexOf('-- Notifications, reports'));
const run=async()=>{
 const db=new PGlite();
 try{
 await db.exec(`
 create role authenticated;create role anon;create role service_role;
 create schema auth;create schema app_private;
 create function auth.jwt() returns jsonb language sql as $$select current_setting('request.jwt.claims')::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now());
 create table auth.sessions(id uuid default gen_random_uuid(),user_id uuid,created_at timestamptz default now(),not_after timestamptz);
 insert into auth.users(id,email) values ('94d3e1ba-f2cc-4c9d-901c-000000000001','rc241-a@example.invalid'),('94d3e1ba-f2cc-4c9d-901c-000000000006','rc241-b@example.invalid');
 insert into auth.sessions(user_id) select id from auth.users;
 create table app_private.accounts(uid uuid,band text,state text,media_deletion_started_at timestamptz);
 insert into app_private.accounts select id,'adult','active',null from auth.users;
 create table app_private.admission(singleton boolean,mode text,juniors boolean,community boolean,marketplace boolean,photos boolean);
 insert into app_private.admission values(true,'closed',false,true,true,true);
 ${roles}
 create table discussion_channels(id uuid default gen_random_uuid(),scope text,club_id uuid);
 insert into discussion_channels(scope) values('national');
 create table discussion_threads(id uuid default gen_random_uuid(),channel_id uuid,author_id uuid,title text);
 create table discussion_posts(id uuid default gen_random_uuid(),thread_id uuid,author_id uuid,body text);
 create table thread_reactions(id uuid);
 create table marketplace_listings(id uuid default gen_random_uuid(),seller_id uuid,title text,price numeric,condition text,description text,image_urls text[]);
 create table marketplace_comments(id uuid);create table listing_contacts(id uuid);
 grant select,insert,update,delete on all tables in schema public to anon,authenticated;
 grant usage on schema auth to anon,authenticated;
 -- Deliberately broad permissive policies exercise the restrictive layer.
 do $$declare t text;begin for t in select tablename from pg_tables where schemaname='public' loop
 execute format('create policy baseline on public.%I for all using (true) with check (true)',t);end loop;end$$;
 create function create_discussion_with_first_post(c uuid,t text,b text,p text) returns setof discussion_threads language plpgsql as $$
 declare x uuid;begin insert into discussion_threads(channel_id,author_id,title) values(c,auth.uid(),t) returning id into x;
 insert into discussion_posts(thread_id,author_id,body)values(x,auth.uid(),b);return query select * from discussion_threads where id=x;end$$;
 create table app_private.media(id uuid,owner_id uuid,kind text,subject uuid,status text,rights_at timestamptz);
 create table app_private.fixture_attachments(id uuid);
 create table app_private.audience_reviews(kind text,item uuid);
 create table app_private.decisions(actor uuid,subject uuid,action text,reason text);
 create function app_private.case_visible(text,uuid)returns boolean language sql as $$select true$$;
 create function app_private.marketplace_interaction_allowed(uuid)returns boolean language sql as $$select true$$;
 create function public.is_approved_club_member(uuid)returns boolean language sql as $$select false$$;
 create function public.junior_catalogue()returns table(id uuid) language sql as $$select null::uuid where false$$;
 create function public.junior_discussion(uuid,uuid default null)returns table(id uuid) language sql as $$select null::uuid where false$$;
 create function public.can_moderate()returns boolean language sql as $$select right(auth.uid()::text,1)='6'$$;
 create function app_private.media_readable(app_private.media,boolean)returns boolean language sql as $$select $2$$;
 `);
 await db.exec(migration);
 await db.exec(`begin;${audit}`);
 assert.equal((await db.query('select count(*)::int n from discussion_threads')).rows[0].n,0);
 const actor="94d3e1ba-f2cc-4c9d-901c-000000000006";
 const tables=['discussion_channels','discussion_threads','discussion_posts','thread_reactions',
   'marketplace_listings','marketplace_comments','listing_contacts'];
 await db.exec(`begin;select set_config('request.jwt.claims',json_build_object('sub',user_id,'session_id',id)::text,true)
 from auth.sessions where user_id='${actor}';set local role authenticated;`);
 for(const table of tables) {
   await db.exec('insert into '+table+'(id) values(gen_random_uuid())');
   assert.ok((await db.query('update '+table+' set id=id returning id')).rows.length);
 }
 await db.exec('reset role;update app_private.admission set community=false,marketplace=false;set local role authenticated');
 for(const table of tables) {
   await db.exec('savepoint denied');
   await assert.rejects(db.exec('insert into '+table+'(id) values(gen_random_uuid())'),{code:'42501'});
   await db.exec('rollback to denied');
   assert.equal((await db.query('update '+table+' set id=id returning id')).rows.length,0);
 }
 await db.exec('rollback');
 console.log('PASS: all seven surfaces enabled writes, closed insert denial and invisible updates');
 const asset="40000000-0000-4000-8000-000000000008";
 await db.query("insert into app_private.media values($1,$2,'listing',gen_random_uuid(),'pending',now())",[asset,actor]);
 const fetch=async purpose=>(await db.query("select public.media_authorise($1,$2,$3,null,false,(select id::text from auth.sessions where user_id=$1)) path",[actor,asset,purpose])).rows[0].path;
 assert.equal(await fetch(null),null);
 assert.equal(await fetch('queue'),actor+'/'+asset+'.jpg');
 await db.exec("update app_private.media set status='approved'");
 assert.equal(await fetch('queue'),null);
 await db.exec(`
 create table audit_logs(actor_id uuid,actor_name text,action text,entity_type text,entity_id text,details text);
 alter table audit_logs enable row level security;
 grant insert on audit_logs to authenticated;
 create policy "Authenticated users insert audit logs" on audit_logs for insert with check(auth.uid() is not null);
 create table clubs(id uuid,track_timezone text);
 create table leagues(id uuid default gen_random_uuid());
 create table news_posts(id uuid);
 create table app_suggestions(id uuid);
 create table league_standings(id uuid);
 create table club_events(id uuid,event_type text,scorekeeper_ids uuid[],score_revision int);
 grant insert on leagues,club_events to authenticated;
 `);
 await db.exec(read('migrations/20261227120000_server_audit'));
 await db.exec(`set request.jwt.claims='{"sub":"${actor}"}';set role authenticated;`);
 await assert.rejects(db.exec("insert into audit_logs(action)values('forged')"),{code:'42501'});
 await db.exec("insert into leagues default values;insert into club_events(id,event_type)values(gen_random_uuid(),'match');reset role;");
 assert.deepEqual((await db.query("select action from audit_logs where actor_id=$1 order by action",[actor])).rows,[{action:'create_league'},{action:'create_match'}]);
 await db.exec("begin;set local role authenticated;insert into leagues default values;rollback;");
 assert.equal((await db.query('select count(*)::int n from audit_logs')).rows[0].n,2);
 console.log('PASS: direct audit denial, server actor and rollback');
 console.log('PASS: restrictive policy matrix, rollback, closure and explicit pending queue');
 } finally {await db.close()}
};
run().catch(error=>{console.error(error.message,error.where);process.exitCode=1;});
