-- Optional, independently reversible. No match is approved by default.
begin;
create table app_private.live_clearance(
 event_id uuid primary key references public.club_events on delete cascade,
 fixture_revision integer not null,
 -- Public team labels in the explicit order of the official summary. No rider names.
 first_label text not null check(length(btrim(first_label)) between 1 and 40),
 second_label text not null check(length(btrim(second_label)) between 1 and 40),
 expires_at timestamptz not null check(isfinite(expires_at))
);
alter table app_private.live_clearance enable row level security;
revoke all on app_private.live_clearance from public,anon,authenticated;

create function public.live_score_preview(fixture uuid,expected_user uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('fixture',f.id,'revision',f.score_revision,'version',f.fixture_revision,
 'first',c.first_label,'second',c.second_label,'score',btrim(f.result_summary),
 'state',case when f.is_live then 'provisional' else 'official' end,
 'checked',floor(extract(epoch from now()))::bigint,
 'expires',floor(extract(epoch from c.expires_at))::bigint)
 from public.club_events f join app_private.live_clearance c
 on c.event_id=f.id and c.fixture_revision=f.fixture_revision and c.expires_at>now()
 where auth.uid()=expected_user and app_private.my_band()='adult' and f.id=fixture and f.event_type='match'
 and f.score_mode='team' and f.score_revision>0
 and exists(select 1 from public.match_follows u where u.event_id=f.id and u.user_id=auth.uid() and u.notify_results)
 and btrim(f.result_summary) ~ '^[0-9]{1,4} *[-–:] *[0-9]{1,4}$'
 and (f.is_live or (f.is_live is false and exists(select 1 from app_private.match_result_history h
 where h.event_id=f.id and h.revision=f.score_revision and h.next_result->>'summary'=f.result_summary)))
$$;
revoke all on function public.live_score_preview(uuid,uuid) from public,anon;
grant execute on function public.live_score_preview(uuid,uuid) to authenticated;
commit;
