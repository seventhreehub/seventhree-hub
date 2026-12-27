// Disposable PGlite only. No database URL, production secrets or persistent volume.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { PGlite } = createRequire(import.meta.url)('@electric-sql/pglite');
const db = new PGlite();
const migration = (name) =>
  readFileSync(new URL('../supabase/migrations/' + name + '.sql', import.meta.url), 'utf8');
const access = migration('20261213150000_controlled_access');
const sql = migration('20261220170000_my_hub') + migration('20261227121000_bound_journal');
const uid = (i) => '40000000-0000-4000-8000-' + String(i).padStart(12, '0');
const a = uid(1),
  b = uid(2),
  track = uid(3);
const run = async (q, params = []) => (await db.query(q, params)).rows;
const read = async (id = a) => (await run('select public.my_hub($1) as hub', [id]))[0].hub;
const write = (item, owner = a, del = false) =>
  run('select public.save_my_hub($1,$2,$3)', [owner, JSON.stringify(item), del]);
const login = async (id, session = id) =>
  db.exec(
    "reset role;set test.actor='" + id + "';set test.sid='" + session + "';set role authenticated;",
  );
try {
  await db.exec(`
 create role authenticated;create role anon;create schema auth;create schema app_private;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create table auth.sessions(user_id uuid,id uuid,not_after timestamptz);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.sid'))$$;
 ${access.slice(access.indexOf('create table app_private.admission'), access.indexOf('create table app_private.decisions'))}
 ${access.slice(access.indexOf('create function app_private.band('), access.indexOf('-- Notifications, reports'))}
 insert into auth.users values ('${a}',now()),('${b}',now());
 insert into auth.sessions select id,id,null from auth.users;
 insert into app_private.accounts(uid,band) select id,'adult' from auth.users;
 create table clubs(id uuid primary key,track_address text,track_timezone text);
 insert into clubs values ('${track}','Demo Track','Australia/Adelaide');
 create table club_events(id uuid primary key,club_id uuid,event_timestamp timestamptz,event_timezone text,is_live boolean,venue text);
 insert into club_events values('${uid(4)}','${track}','2026-01-01T16:00Z','Australia/Adelaide',false,'Demo Track');
 create table championship_editions(id int,name text,season text,status text);
 insert into championship_editions values(1,'Demo','2025/26','published');
 create table championship_categories(id int,format text);
 insert into championship_categories values(2,'individual');
 create table championship_entry_members(entry_id int,user_id uuid references auth.users on delete set null,category_id int,edition_id int);
 insert into championship_entry_members values(8,'${a}',2,1);
 create table championship_meetings(id int,category_id int,event_id uuid,status text);
 insert into championship_meetings values(3,2,'${uid(4)}','scheduled');
 create table championship_result_revisions(id int,meeting_id int,revision int);
 insert into championship_result_revisions values(5,3,1),(6,3,2);
 create table championship_result_rows(entry_id int,result_id int,outcome text,points numeric);
 insert into championship_result_rows values(8,5,'finished',9),(8,6,'finished',0);
 `);
  await db.exec(sql.replace(/commit;\s*begin;/, '').replace('commit;', 'rollback;'));
  assert.equal((await run("select to_regclass('app_private.hub_records') r"))[0].r, null);
  await db.exec(sql);
  await db.exec('set role anon');
  await assert.rejects(read(), { code: '42501' });
  await login(a);
  if (process.argv.includes('--live')) {
    const live = migration('20261220171000_live_preview');
    const check = async () =>
      (await run('select public.live_score_preview($1,$2) data', [uid(4), a]))[0].data;
    await db.exec(`reset role;
    alter table club_events add column score_mode text default 'team',add column fixture_revision int default 1,
    add column score_revision int default 2,add column result_summary text default '41-39',add column event_type text default 'match';
    create table match_follows(user_id uuid,event_id uuid,notify_results boolean);
    insert into match_follows values ('${a}','${uid(4)}',true);
    create table app_private.match_result_history(event_id uuid,revision int,next_result jsonb);
    `);
    await db.exec(live.replace('commit;', 'rollback;'));
    assert.equal((await run("select to_regclass('app_private.live_clearance') r"))[0].r, null);
    await db.exec(live);
    await login(a);
    assert.equal(await check(), null);
    const change = (q) => db.exec('reset role;' + q + ';set role authenticated');
    await change(
      `insert into app_private.live_clearance values('${uid(4)}',1,'East','West',now()+interval '1 hour');update club_events set is_live=true`,
    );
    assert.equal((await check()).state, 'provisional');
    await assert.rejects(run('delete from app_private.live_clearance'), { code: '42501' });
    await login(b);
    assert.equal(await check(), null);
    await login(a, b);
    assert.equal(await check(), null);
    await login(a);
    for (const q of [
      'update match_follows set notify_results=false',
      "update match_follows set notify_results=true;update club_events set result_summary='private'",
      "update club_events set result_summary='41-39',fixture_revision=2",
      'update club_events set fixture_revision=1,is_live=false',
    ]) {
      await change(q);
      assert.equal(await check(), null);
    }
    await change(
      `insert into app_private.match_result_history values ('${uid(4)}',2,jsonb_build_object('summary','41-39'))`,
    );
    assert.equal((await check()).state, 'official');
    await change('delete from app_private.live_clearance');
    assert.equal(await check(), null);
    console.log(
      'PASS: optional migration rollback, explicit clearance, subscription, revoked sessions, provisional and official snapshots',
    );
  }
  const { results } = await read();
  assert.equal(results.length, 1);
  assert.equal(results[0].points, 0);
  assert.equal(results[0].day, '2026-01-02');
  assert.equal(results[0].track, track);
  await assert.rejects(run('select * from app_private.hub_records'), { code: '42501' });
  const visit = { track, day: '2025-11-03', kind: 'trained' };
  await write(visit);
  await assert.rejects(write(visit), { code: '23505' });
  await assert.rejects(write({ ...visit, day: '2999-01-01' }), { code:'22007' });
  const time = {
    ...visit,
    kind: 'standing',
    ms: 15400,
    method: 'manual',
    context: 'training',
    note: '16T',
  };
  await assert.rejects(write({ ...time, ms: 0 }));
  await write(time);
  const row = (await read()).records.find((r) => r.ms);
  await write({ ...row, ms: 14400 });
  await assert.rejects(write(row));
  await login(b);
  assert.deepEqual((await read(b)).records, []);
  assert.deepEqual((await read(b)).results, []);
  await assert.rejects(read(), { code: '42501' });
  await assert.rejects(write(visit), { code: '42501' });
  await assert.rejects(write({ ...row, revision: 2 }, b, true));
  await login(a, b);
  await assert.rejects(read(), { code: '42501' });
  await assert.rejects(write(visit), { code: '42501' });
  await login(a);
  await write({ ...row, revision: 2 }, a, true);
  assert.equal((await read()).records.length, 1);
  for (const state of [
    "state='suspended'",
    "state='active',band='junior'",
    "band='adult',media_deletion_started_at=now()",
  ]) {
    await db.exec('reset role;update app_private.accounts set ' + state + ';set role authenticated');
    await assert.rejects(read(), { code: '42501' });
  }
  await db.exec(`reset role;update app_private.accounts set media_deletion_started_at=null;insert into app_private.hub_records(owner_id,track,day,kind,ms,method,context)
    select '${a}','${track}',current_date-1,'standing',14000,'manual','training'
    from generate_series(1,5000-(select count(*)::int from app_private.hub_records where owner_id='${a}'))`);
  await login(a);
  await assert.rejects(write(time), {code:'54000'});
  await db.exec("reset role;delete from auth.users where id='" + a + "'");
  assert.equal((await run('select * from app_private.hub_records')).length, 0);
  assert.equal((await run('select * from championship_result_rows')).length, 2);
  assert.equal((await run('select user_id from championship_entry_members'))[0].user_id, null);
  console.log(
    'PASS: rollback, isolation, session gate, revisions, visit and time validation, deletion and preserved results',
  );
} finally {
  await db.close();
}
