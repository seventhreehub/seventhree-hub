# Round 2 remediation · 12 December 2026

**Draft for isolated testing.** Branch `fix/round-2-acceptance` stacks on #17 (`fix/owner-acceptance-remediation`, tested at `933cee80a5f59f856c94a3b9c5f54a448902448b`). Review the difference against #17 first. Do not merge this testing client into a release as it is deliberately restricted to Phase 3. No production changes, website changes, remote push, paid services or store publication. [Focused iPhone checklist](ROUND_3.md).

## QA closure matrix

Owner evidence for the previous build covers 20 groups, 13 passed, three partial and four intentionally deferred. 399 of 449 assessed attempts passed. The list below reconciles the original 36 identifiers against the twelve provisional open items in the brief. The 24 inherited closures are owner-reported, not a new run of all 449 attempts. The [earlier register](OWNER_ACCEPTANCE_REMEDIATION.md#qa-closure-matrix) contains the original causes.

| QA references | Disposition | Evidence and next acceptance |
| --- | --- | --- |
| 001–009 | Closed in Round 2 | Logos, public versions, keys, marketplace, forum and moderation. New Australian assets checked separately. |
| 010–017 | Closed in Round 2 | Name controls, club lookup, calendar grouping, thumbnails, admin and Club Hub navigation, scorekeeper controls. |
| 018 | Implemented, device pending | Persistent Article URL label and HTTPS requirement. Check date picker and invalid URL. |
| 019–021 | Closed in Round 2 | League protection, scoring editor and date presentation. Layout changes still need targeted checks. |
| 022 | Device pending | Exercise native report, championship, fixture and publication dates and times. |
| 023, 024, 034, 042 | Implemented, usability pending | Guided creation, task dashboard, draft category editing, protected entry codes, source meeting selection, draws, readiness checks, lock messages, Results and Progression shortcuts. Verify as Morgan and Kris. |
| 025, 026 | Superseded by 044 | Central operator verifies sources. Draft may be incomplete. Publication requires a verification date and PDF or official URL. Test version history and refusal of delegated edits. |
| 027, 028 | Revised under 044 | Operator owns upload and country metadata. Test current-only browsing, country/region filters and native PDF opening. Signed guest download verified. |
| 029, 045 | Implemented, device pending | Title-only drafts, separate missing-field prompts, tappable text corrections, image rights review and optional image descriptions. |
| 030, 031, 033, 036 | Closed in Round 2 | Scheduling, direct editorial controls, retest guide and publicity outputs. |
| 032, 041 | Implemented, device pending | Per-grant tools, date/status/competition filters, in-scope season actions and return navigation. Robin tested through the app and database. |
| 035 | Implemented, device pending | Live wins over the date, a non-live final summary is past even before scheduled start. Verify the actual finish transition. |
| 039 | Implemented, device pending | Branded approved memberships, pending applications independent of search, confirmation and protected officer roles. |
| 040 | Implemented, device pending | Role-based club tiles with pending count. Contact, branding and timezone share a panel. Separate match and training availability. |
| 043 | Implemented, device pending | Single Global Admin area for creation, record details, status, timezone, archive, restore, protected removal and access to standings. |
| 044 | Phase 3 applied, device pending | Rules library, support email, server-enforced central configuration. Adjustment history and result actions retained. |

No findings numbered 037 or 038 were supplied. Do not infer closure for either.

## Evidence

- Node 24, locked Expo SDK 58 dependencies. 66 tests passed with no failures or skips, including deletion cleanup, Phase 3 isolation, standings precision, timezones, scope filtering, qualification selections, category readiness and Featured drafts. Expo Doctor passed 20/20. Expo install compatibility passed. Android and iOS Hermes exports succeeded.
- Temporary Expo ESLint configuration on changed app areas reported zero errors and four hook dependency warnings (reminders, initial data, automatic scoring and Featured). TypeScript parsed the JavaScript entry graph with allowJs and noEmit. There is no strict TypeScript project. These checks do not certify native behaviour.
- Phase 3 rollback suites passed in supabase/audits — automatic-standings-checks.sql, championship-management.sql, regulations-library.sql, featured-regression.sql and round-two.sql. The last one uses Robin's actual grants to allow and reject synthetic fixture edits. The previous Featured test assumed an empty disabled catalogue and the standings guard predated the six acceptance accounts. The updated tests isolate synthetic posts, preserve existing content and recognise the acceptance roster.
- Expo web rendering of the mobile client with read-only requests to Phase 3 confirmed the member sections, secretary dashboard, delegated fixture editor and return, scoped standings navigation, Australian dashboard, category editor, central league area and Featured creation. Captures are private previews. No website code was built into a deployment. This repository's static pages contain no corresponding configuration UI. A separate hosted administration codebase was not independently inspected. Review any separate client before rollout because old configuration calls will now fail for delegates.
- Storage and records verified for Findon (1000049058.jpg), Murraylands (1000049060.png), Le Fevre (1000049059.jpg) and Salisbury (1000049057.jpg). Working copies were trimmed, resized proportionally and padded to 512 px PNGs under 512 KB. Matched only empty assignments on existing Australian records. Read-back matched each file. Rendered directory, Findon hub and illustrative local fixture cards. No creator branding imported. Original Drive files unchanged.
- Rowan Field's previous login and named profile were absent. No orphan Auth sessions, active refresh tokens, profiles, roles, listings, contacts, marketplace comments, threads, posts, reactions, availability records or user-folder photos in either discussion bucket were found. No previous token or retained identity mapping was available for replay or a per-ID forensic comparison. Previously issued JWTs can remain valid until expiry. No account was recreated. All six continuing fictional sign-ins worked. Keep the private file separate.
- Phase 3 retained the new logo assignments and one synthetic public QA Round 3 PDF viewer check. A guest signed URL failed before publication, succeeded afterwards and returned PDF bytes. Robin received no drafts and an insert returned 403. Existing drafts and genuine documents were left alone.

## Central operator runbook

Only designated SevenThree Hub Global Admins operate these endpoints. This assumes all Global Admins are team members. Reassess that assumption before wider delegation. Existing rules grants are retained but no longer authorise editing. Never grant a volunteer Global Admin to handle a document. Direct users to seventhreehub@gmail.com. Check source authority, version, territorial scope, rights and safeguarding before accepting material.

Use a private authenticated Supabase JS session pinned to `https://djinsuxoqmbuxorfiqzd.supabase.co` with the Phase 3 publishable key. Use the existing operator login, never service_role or an owner SQL session. Verify auth.getUser(), then rpc('is_app_admin') returns true. Stop on any error. Do not log credentials, tokens or signed URLs.

1. Look up the exact issuer, title, version and country in regulation_documents first. Create a draft using the Data API with title, issuer, version, category, country_code (two uppercase letters), region, description, status draft and applicable dates. Use a verified public HTTPS source_url or a permitted PDF. A replacement gets its own row with supersedes_id set to the current document ID.
2. For a PDF verify type, PDF signature, size up to 5 MB and permission. Upload to the private regulation-pdfs bucket with contentType application/pdf, upsert false and path `<authenticated user UUID>/<new UUID>.pdf`. Set pdf_path on the draft. Clear verified_on whenever changing sources. Sign a short-lived URL and open the document to check it. Never store the signed URL.
3. Using the authenticated client, update only the selected draft by ID and previous updated_at. Require exactly one returned row. Set verified_on to the actual check date and status to current. The trigger supersedes the old row. Link league_regulations via league_id and regulation_id, preserving historical associations. Verify audit_logs, guest filters and unauthorised denial. Archive by status only. Correct mistakes by issuing another reviewed version.
4. For scoring, reconcile the requested season against existing official results and manual rows first. Inspect league and team IDs, review the complete proposed roster and retain existing IDs. Use only the authenticated RPCs below. The first replaces the full unlocked season roster. Never use it for partial edits. Never edit points tables directly.
   - save_standings_season(p_league, p_year, p_automatic, p_group_a, p_division_one, p_teams). Use 2027 or later. Each team has name, optional club_id and existing id where applicable. Only North & Scotland League uses group and division sizes. For Northern Fours use null sizes. Other leagues remain manual.
   - configure_standings_fixture(p_event, p_round, p_section, p_team_ids). Use season team IDs, not club IDs. North & Scotland uses group_a or group_b for round one, then division_one or division_two. Fours uses fours with all registered teams. Re-read standings_rounds and standings_history. A fixture or adjustment locks season configuration. Do not bypass a lock.
   - Leave preview, publication, revision, reversal and reasoned adjustments to the existing authorised screens. Verify no change to historic results. Review changes with a second team member before any later approved rollout.

## Integration and rollback

Migration in source is 20261212180000_central_configuration.sql. Phase 3 MCP records the migration by name central_configuration. Compare migration history and installed definitions before applying elsewhere. It changes seven existing RLS policies and inserts an admin check into both installed scoring functions. Preserve the pre-change function definitions and ACLs. No schema drop, recalculation or data rewrite is required.

For client rollback switch to #17 at 933cee80, reinstall and launch Phase 3. Keep server restrictions in force even if older controls become visible. If a database rollback is explicitly approved, restore the two prior function definitions from the reviewed snapshot (original 20261204151742 migration) and the seven prior policy expressions from 20261210090722 and 20261211174016 using ALTER POLICY in a transaction. Recheck permissions before commit. This restores broader authority and needs a separate security decision. Do not replay whole migrations, delete storage, remove grants or discard audit history.

If Round 3 still finds championship configuration too difficult, proposed launch contingency only: central staff prepare formats, categories and routes from approved regulations. Organisers retain their authorised day-to-day entry, draw, scoring and progression tools. This fallback is not enabled.

Open gates include Round 3 iPhone usability, larger text and VoiceOver, native PDF and calendar behaviour, signed builds, Android hardware, real delivery and cold-start taps, junior safeguarding, creator rights, email and privacy checks, review of external clients, release branch separation and owner approval. No change to the £0 budget.
