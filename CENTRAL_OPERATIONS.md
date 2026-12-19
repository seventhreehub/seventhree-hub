# Central operations · Phase 3 only

Use only project `djinsuxoqmbuxorfiqzd`. Organisers can use Matches → Submit championship information by email to reach seventhreehub@gmail.com. Request edition, dates, verified rules, public entry codes, official draws and organiser confirmation. Do not solicit private junior details. Verify authority independently. No remote push dispatch.

## Operator session

The runnable [transaction example](supabase/audits/championship-management.sql) is a synthetic exercise. Keep its rollback. For actual isolated work, use a private, access-controlled postgres session with the authorised operator's own verified Global Admin profile ID and non-sensitive work reference. Never share the database login. The named Global Admin must have an active Auth session and eligible adult access before opening the transaction. Sign in to the isolated app first. The private operator function binds the current session internally, so the operator supplies the ID and work reference only. The database operator is trusted to supply their own ID. This is attribution by the operator, without independent person-to-profile attestation. Reconcile references against access logs. Never put database credentials or operator functions in a client.

```sql
begin;
select competition_private.begin_championship_work(:'operator_id'::uuid, :'work_reference');
set local role authenticated;
-- For an existing edition, lock it and check the expected version.
select id,revision,status from public.championship_editions
where id=:'edition_id'::uuid for update;
-- Run one reviewed task here using the examples below.
rollback;
```

Bind the psql variables privately. Omit the lock when creating a new edition. Stop on errors, unexpected counts or changed revisions. First rehearse with rollback. For authorised Phase 3 writes repeat with the same verified inputs and commit instead. Re-read public and restricted projections, work reference, affected IDs and audit records. Transaction-local context expires on exit. Never run the task as a table owner or service key. Never remove guards to make a change pass.

## Checked championship tasks

Use the named tables and functions from the runnable example with approved values. Store returned UUIDs, never resolve by display name alone.

1. Create a draft in championship_editions with name, season, organiser, country_code, starts_on and ends_on. Link a verified series, club or league where applicable. For reuse call duplicate_championship_structure(source, name, season, start, end) and verify the empty roster and calendar. Inspect the draft privately.
2. Insert championship_categories with edition_id, title and format (individual, pairs or team). Keep protected_entries true unless public sporting names are approved. Insert championship_stages in stage_no order with category_id, edition_id, title, kind and scoring_mode. Use manual for unverified rules. fixture_team and fixture_individual describe existing scoring formats. Live scores never constitute official championship results.
3. Insert championship_meetings with edition_id, category_id, stage_id and verified event_id. Check venue, track date, UTC, IANA zone and local time. Resolve ambiguous times first. Each fixture links once. The operator also needs fixture rights. Do not repurpose historical events. For a genuine schedule change check dates and status, update the linked event under the same session, then verify both views.
4. Register independent competition_teams by kind and name with parent_club_id where appropriate. Use championship_entries with category, edition, unique entry_code and the correct team_id. Use only approved public labels. Use championship_entry_members for private rosters and authorised account links. No account is required. Record reserve, withdrawn or replaced via entry status. Retain original codes and results. Promote a replacement to entered only on confirmation. Do not transfer prior scores.
5. Use add_championship_route(edition, category, target_stage, title, method, places, rule_source, meeting_ids). Check earlier source stages. Position, run_off and points use one meeting. Aggregate sums finished points and overall_ranking uses the highest finished score. Use only where verified. Use manual, direct or seeded when appropriate. For a scheduled run-off include its own stage and fixture before publication. Do not invent tie-breaks.
6. Generate fresh riding numbers from the confirmed official order. In the same locked transaction review all IDs, counts, status, category and eligibility against confirmed qualifiers and authorised direct entries. For a contiguous draw starting at one use the following. For non-contiguous numbers use explicit tuples as in the audit. Do not randomise without a prescribed method.

```sql
insert into public.championship_draws
  (edition_id,category_id,meeting_id,entry_id,riding_number)
select :'edition_id', :'category_id', :'meeting_id', entry, n::integer
from unnest(:'approved_order'::uuid[]) with ordinality as d(entry,n)
returning meeting_id,entry_id,riding_number;
```

7. Verify every category has scheduled stages and all later stages have routes. Call set_championship_status(edition,'published',revision). Published stage definitions and routes lock. Draws and public codes become visible. Review the schedule and progression as a guest. Never publish provisional private data.
8. End live scoring. Call publish_championship_result(meeting, expected_revision, request_uuid, rows). Start at revision zero. Use the same request UUID only to retry the identical submission. Supply a JSON array with one row per drawn entry containing entry_id, points, outcome and finishing_position. Only finished entries have a position. Other outcomes are withdrawn, absent and disqualified. Check returned revision and public rows.
9. Call preview_championship_route(route). Stop if pending. Review all eligible entries and any boundary_tie. Obtain the official run-off result or written adjudication. Call confirm_championship_route(route, approved_uuid_array, preview_sources_json, reason) with exactly the required places and the unchanged sources from the preview. Re-preview on conflict. Confirmation never allocates riding numbers. Repeat step 6 separately.
10. For a correction inspect championship_affected_stages(meeting), qualifiers, draws, results and source revisions. If dependencies exist, obtain and record a decision for every affected stage first. Use publish_championship_result with current revision, new request UUID, full corrected rows, reason and explicit reconciliation flag only once resolved. The flag acknowledges review. It does not rewrite downstream decisions. Changed confirmed qualifiers or closed editions need separate reviewed remediation. Never delete history or bypass locks.
11. Check each non-cancelled meeting has its final official result. Call set_championship_status(edition,'completed',revision). This is the historical archive. The edition remains public and closed. Use cancelled only for an actual cancellation. There is no destructive archive step.

## Regulations and automatic standings

Use the central Global Admin session and [existing operational steps](ROUND_2_REMEDIATION.md#central-operator-runbook) for these separate workflows. The postgres-only gate above is specific to championships.

- Verify issuing body, territorial scope, publication rights and version. Start regulation_documents in draft. Use an official HTTPS source or upload an authorised PDF up to 5 MiB into private regulation-pdfs under the operator UUID and a new UUID.pdf. Check the object before referencing it. Use a new version with supersedes_id for replacement. Set verified_on to the real verification date and status to current. Verify guest opening, historical associations and audit. Missing sources, missing verification and nonexistent PDF paths must fail.
- Reconcile before enabling automatic scoring. Use save_standings_season with the entire reviewed roster and retained team IDs for an unlocked eligible season from 2027 onwards. Then configure_standings_fixture with the fixture, round, section and season team IDs. North & Scotland uses group_a/group_b then division_one/division_two. Northern Fours uses fours and the registered roster. Verify standings_rounds and standings_history. Keep other leagues manual and historical 2026 totals untouched. Never override a configuration lock.
