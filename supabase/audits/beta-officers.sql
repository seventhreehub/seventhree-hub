begin read only;
set local role anon;
select club_id,full_name,roles from public.club_leaders_public limit 0;
do $test$
begin
  if has_column_privilege(current_user,'public.club_leaders_public','user_id','SELECT')
    then raise exception 'Guest may still read officer account identifiers'; end if;
  if exists(select from public.club_leaders_public where
    not (roles <@ array['manager','club_secretary']::text[]) or cardinality(roles)=0)
    then raise exception 'Unexpected public role'; end if;
end;
$test$;
set local role authenticated;
select club_id,full_name,roles from public.club_leaders_public limit 0;
do $test$
begin
  if has_column_privilege(current_user,'public.club_leaders_public','user_id','SELECT')
    then raise exception 'Member projection still includes account identifiers'; end if;
end;
$test$;
select 'Officer cards readable, account IDs withheld' as result;
rollback;
