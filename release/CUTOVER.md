# Production change control · plan only

**Use the 27 December addendum below for this branch.** Earlier inventories and PR references are historical. Production remains blocked.

**Current direction, 13 December** · [Controlled production beta](CONTROLLED_BETA.md) and [safety drafts](CONTROLLED_SAFETY.md) supersede conflicting earlier instructions below. [Evidence and open gates](CONTROLLED_EVIDENCE.md). No distribution.

The current candidate is covered by the [integrated deployment and rollback procedure](INTEGRATED_RELEASE_CANDIDATE.md#deployment-and-rollback).

No live queries, cleanup, backup or migration in this review. Never promote the acceptance client's settings. No live work is required for the isolated pilot.

1. After approval verify project identity twice, assign operator and reviewer, record the UTC maintenance window and write pause, last compatible clients, function versions and authentication settings. Agree acceptable downtime and data loss. Stop if recovery cannot meet either.
2. Compare installed definitions, grants, triggers and policies with [the Phase 3 inventory](migration-ledger.csv). Matching names or timestamps alone cannot establish compatibility. Review [launch inventory](../supabase/audits/launch-inventory.sql) before any authorised use. Record counts and stable hashes by ID for events, standings, rosters, logos, attachments, match photos, scoresheets, results, championship records, accounts and permission history. The earlier 19-event baseline is historical.
3. Make a fresh encrypted private database export immediately before the approved change. Use a compatible PostgreSQL client, TLS and private credentials outside command history. Check exit codes, archive listing, full read and SHA-256. Test key recovery. The 3 December archive predates later changes. Never assume free-tier recovery.
4. Separately export Storage bytes using authenticated access, bucket settings, paths, reference IDs, sizes, types and hashes. Include originals, public and club media, Featured and PDFs. A database dump cannot restore bytes. Inventory Auth, SMTP, redirects, templates, Edge versions, JWT checks, secrets recovery and scheduled tasks separately. Never store exports in Git.
5. Rehearse restoration on an approved private disposable target with outbound mail, push and webhooks disabled. Do not overwrite Phase 3 or put production data on a developer machine. Use supported Supabase restoration methods. Verify sequences, extensions, foreign keys, account recovery, RLS, role boundaries and media hashes. Time the recovery. Unrecoverable identity or storage state is a stop condition.
6. Earlier Phase 3 rollout was previously recorded as complete. Skip verified existing changes. Review missing privacy controls before dependent standings, content, timezones, reports, regulations, championship structure, progression, acceptance guards, central configuration, links and final safety policies. Review each transaction and old-client compatibility first. Never bulk replay timestamps, reinterpret historical times or recalculate 2026. Keep real push paused. Compare functions and clients against the target before switching. Never run synthetic write tests on live.
7. Separate cleanup by exact ID. Review foreign-key effects, legitimate sporting history, references and retention holds. No deletion by label or email suffix. Preserve existing photos, fixtures and club records. Obtain separate authorisation for the reviewed list.
8. On errors pause writes and affected access, roll back open transactions and prefer forward repair. Restore compatible clients or functions without removing stronger protections. Never automatically regrant retired rights or expose contact details. If data was corrupted, restore separately, reconcile writes since backup, replay lawful deletions and verify before seeking cutover approval. Record backup IDs, timings, evidence, approval references and outcome privately.

## Earlier ledger finding

43 local SQL files and 33 hosted Phase 3 entries. Six match name and version, 24 additional names have different versions, 13 early local names have no individual entry and three hosted names have no local counterpart. Inspect phase3_test_schema_baseline, tighten_public_photo_uploads and consolidate_announcement_and_marketplace_policies. A consolidated baseline may explain missing names. No proof of absent objects or matching SQL from ledger labels. Before creating another environment recover and compare those definitions, rehearse a clean install and confirm older upload and write rules cannot return. Do not rename ledger entries automatically.


## 24 December 2026 — proposed production delta and release guards (not approved)

Code baseline: `1dc385bbcdd9b32a4d00176cd068b6061ad813f5`. Production migration listing returned PostgreSQL 28P01; Phase 3 listing returned 36 records, not the 37 previously reported. Do not infer missing migrations from counts. Both targets report ACTIVE_HEALTHY; production only exposes send-push v8 and delete-account v2. No production SQL, backup or restoration was performed.

Ordered repository candidates (skip only after comparing installed definitions, grants, policies and actual migration SQL; do not blindly push):
1. `20261130000000_phase0_privacy_and_safety.sql`
2. `20261130000100_phase0_grants_fix.sql`
3. `20261201000000_news_and_follows.sql`
4. `20261202121151_local_admins_leagues_marketplace_privacy.sql`
5. `20261202121255_guest_can_view_public_matches.sql`
6. `20261202121405_service_role_reads_for_push.sql`
7. `20261202134912_marketplace_comment_push_deduplication.sql`
8. `20261202140821_scoped_admin_and_fixture_guards.sql`
9. `20261202141550_targeted_news_visibility_and_push.sql`
10. `20261202142128_separate_guest_news_policy.sql`
11. `20261202162554_match_follows_and_result_publications.sql`
12. `20261202170935_public_club_logos_global_admin_upload.sql`
13. `20261202171208_qualify_club_logo_storage_path_policy.sql`
14. `20261202204500_phase3_membership_privacy.sql`
15. `20261202204600_phase3_fractional_standings.sql`
16. `20261202204700_phase3_club_push_claims.sql`
17. `20261203090220_phase3_device_push_binding.sql`
18. `20261203095810_private_club_discussion_photos.sql`
19. `20261203134309_resolve_content_reports_atomically.sql`
20. `20261204151742_automatic_league_standings.sql`
21. `20261204152754_guard_automatic_fixture_reclassification.sql`
22. `20261205133313_add_australian_and_polish_clubs.sql`
23. `20261206190000_filter_community_text.sql`
24. `20261208191003_featured_editorial.sql`
25. `20261208191551_featured_headline_order.sql`
26. `20261209084755_fixture_timezones.sql`
27. `20261210090619_fixture_report_links.sql`
28. `20261210090722_regulations_library.sql`
29. `20261210091354_championship_structure.sql`
30. `20261210091355_championship_results_progression.sql`
31. `20261210091356_championship_following.sql`
32. `20261210092434_championship_editor_transactions.sql`
33. `20261210092650_championship_draft_visibility.sql`
34. `20261210094624_championship_route_sources_editor.sql`
35. `20261210094933_verified_fixture_exports.sql`
36. `20261211174016_acceptance_profile_and_regulations.sql`
37. `20261211174324_acceptance_featured_optional_image_descriptions.sql`
38. `20261211174753_acceptance_guard_league_archiving.sql`
39. `20261212180000_central_configuration.sql`
40. `20261212200000_championship_operators.sql`
41. `20261212200100_ordinary_website_links.sql`
42. `20261212222000_marketplace_block_privacy.sql`
43. `20261212234000_minimise_public_officers.sql`
44. `20261213150000_controlled_access.sql`
45. `20261218140000_match_write_reliability.sql`
46. `20261219112355_club_administration_workflow.sql`
47. `20261220170000_my_hub.sql`
48. `20261220171000_live_preview.sql` (optional, leave preview access disabled)
49. `20261224180000_mobile_surface_gates.sql` (unmerged branch only)
50. `20261227120000_server_audit.sql` (branch only)
51. `20261227121000_bound_journal.sql` (branch only)

Before the later content migrations, separately reconstruct and review the hosted-only `tighten_public_photo_uploads` and `consolidate_announcement_and_marketplace_policies` definitions; never replay the synthetic baseline. Preserve legitimate fixtures, results, logo mappings and media bytes. Follow LEGACY_MEDIA_TRANSITION.md: remove legacy public client upload/write rights, migrate approved references to reviewed private media, validate hashes and audience, and only withdraw public reads after verified replacements. Existing objects must not be deleted by heuristic. Treat `my_hub` as a separate privacy gate; defer `live_preview` and revoke execution until separately approved.

Production variant must use the exact live origin and publishable key in supabase.js (including scoring session client), distinct production auth storage namespace, no isolated or preview flags. Keep the EAS rollout guard fail-closed; set live-ready only after signed release approval. Review scripts/start-phase3.cjs and test profiles as isolated-only. The reviewed-media, delete-account and send-push source each reject the production host today. Replace each test-host assertion with an explicit approved production host assertion in reviewed production source; retain verified JWT and session/role checks. Only deploy canonical reviewed-media, delete-account and send-push under their real slugs; no delete-account-acceptance, delete-account-media, delete-account-runtime, or send-push-acceptance deployment. Verify absence by inventory (no production variant presently verified). Push transport remains disabled pending approval. Junior, community, marketplace, photos and live-preview switches remain off for 1.0 unless specifically approved, enforced in DB/Edge not merely UI. Direct anonymous, adult, junior/disputed, cross-club and revoked-session attempts must fail as appropriate.

Hosted restore rehearsal: choose a private disposable project separate from live and Phase 3; resolve access and project quota/cost first. Export encrypted fresh database and separate storage bytes/settings; verify archive, SHA-256 and restore credentials. Disable mail/push/webhooks before restoring; restore schema, auth, data, roles and media, reapply settings independently, compare counts and hashes, test recovery and direct API denial, time RPO/RTO. Stop if any identity or bytes are unrecoverable. Do not overwrite the live or acceptance project. Only then obtain explicit production write and distribution approval. No hosted restore has been run in this audit.

### Specific client route conversions and staged-state discrepancy

- App.js and src/championships/ChampionshipHub.js invoke send-push-acceptance. Production variants may invoke send-push only after delivery approval; until then fail closed or skip dispatch. App.js and src/safety/Access.js invoke delete-account-media; production must invoke the canonical delete-account. src/safety/Media.js already invokes reviewed-media. Replace the project-host guard with exact approved production host, retain no-public-fallback behavior. Audit all release config and direct API routes before signed build.
- App.js has the double PHASE3_TEST / LIVE_PREVIEW gate; keep both unset in store builds and revoke unapproved server preview access. No acceptance endpoint or test-only URL may remain reachable in the production bundle.
- Read-only Phase 3 catalog checks on 24 December confirmed public.my_hub(uuid) and public.live_score_preview(uuid,uuid) exist despite their names missing from the 36-record migration listing. Admission is closed, juniors false, community/marketplace/photos true in Phase 3. Never copy these feature flags to production. Production state cannot be verified until authentication is recovered.

## 27 December 2026 · candidate deployment and rollback

**Plan only. Stop before any live operation.** The [ledger](migration-ledger.csv) compares 51 repository SQL files to 36 isolated ledger rows. Version equality is insufficient. My Hub and live-preview RPCs exist in Phase 3 without corresponding ledger names. The production inventory is still unavailable (28P01). No credentials were rotated. Do not infer missing migrations or prepare a blind database push.

| Operation | Isolated mapping | Future live mapping and restriction |
| --- | --- | --- |
| Delete account and retry | delete-account-media v1 | delete-account, currently v2. Compare the newer cleanup and session checks before replacing it. Never deploy an isolated hostname guard to live. |
| Private JPEG reads and uploads | reviewed-media v6 | reviewed-media absent from the inspected live list. Require JWT verification, fresh Auth session check and object reauthorisation, including explicit pending review purpose. |
| Alerts | send-push-acceptance v4, simulation only | Existing send-push v8 remains untouched. Offline overlay suppresses dispatch. Never deploy the simulation over a live sender. |
| Other isolated endpoints | delete-account-acceptance v1, delete-account v3, delete-account-runtime v4, send-push v2 | No mobile promotion. Inventory callers and revoke obsolete routes separately after approval. |

Remote function inventories reported JWT verification enabled. Versions do not prove equal source. The repository sender is a newer simulation candidate. No function was published. Do not treat configured community, Marketplace or photo flags as product approval.

1. **Freeze and capture.** Record the authorised operator, target reference, time, Git SHA, app versions, baseline function hashes, Auth configuration, redirects, templates, SMTP, grant inventory, policies, storage quotas, admission settings and current queue positions. Pause external delivery, signups, scheduled writes and editors under an approved maintenance plan. Reject unresolved identities. Record change tickets and owners.
2. **Recovery point.** Use an encrypted, access-restricted complete logical export and inventory, verified archive read and object-by-object encrypted Storage export with paths, byte lengths and hashes. Cover profiles, permissions, journal, audit, cases, block lists, timezones, fixtures, results, standings, versions and all linked attachments. Record changes since the last backup. Preserve deletion tombstones and withdrawals separately. Restore to an approved private disposable target with outgoing services off. Compare hashes, counts, foreign keys, sequences, Auth sign-in and role denials, media withdrawal and score revisions. Record actual recovery duration. Neither production nor shared Phase 3 is a restoration target.
3. **Review and order.** Compare installed SQL definitions including triggers, policies, definer search paths, grants and historical patches against steps 1–51 above. Inline transactions in each migration matter. Execute only confirmed deltas with a restore point before each dependency group. Controlled access requires reviewed account backfill. Never assume adult status. Keep registration closed and juniors off. Stage switch restrictions before allowing clients, with community, Marketplace and photo access closed unless each is approved. The new constraint rejects a true junior flag. Recheck mutation triggers and cases, and retain the original controlled-access function definitions for comparison.
4. **Old objects.** Inventory references before bucket restriction. Separate published historical fixture records from community and personal material. Quarantine unresolved access, then copy only authorised material with checksums and subject ownership. Reconcile all consumers. Remove anonymous listing, uploads and reading of private content and verify previous public/signed paths cannot grant fresh access before opening the service. Avoid breaking existing public sporting records. See LEGACY_MEDIA_TRANSITION.md. Automatic deletion and irreversible redaction require separate decisions.
5. **Configuration.** Run `node scripts/cutover-review.cjs` only for offline source review. It creates a fresh partial overlay in the temporary directory and performs no deployment. Compare each affected path. Confirm independently held public key and exact production URL, explicit target and existing EAS hold, separate session and score vault keys, no Phase 3 test settings, donation preview or experimental live flags. No server secrets on device. Validate both old and new clients with an isolated replica before considering deploy. Review media and deletion first, then the client, leaving dispatch disabled.
6. **Verification.** Before deployment use only disposable synthetic checks. After a separately approved cutover use read-only checks for record counts, hashes, club/season links, private bucket policies, blocked surfaces, access-denied responses, case availability and unexpected errors. Never seed production. Reconcile changes against the recovery point. Require two-person sign-off before lifting holds.
7. **Stop and rollback.** Any unintended access, live delivery, corruption, stale permissions, unexpected migration state, missing bytes or failure to sign in stops rollout. Freeze affected access and isolate clients. Roll back open transactions. For committed changes favour reviewed forward repair. Revert compatible app and function artefacts together while preserving tighter policies. Never remove the restrictive layer just to restore an old client. Restore approved backup to a clean private target only after evaluating newer writes, reapply withdrawals, deletions, moderation, bans and corrected sporting results, invalidate obsolete sessions and repeat verification before routing users. Record reconciliation and incident notifications. Account erasure, emails, push and already downloaded copies cannot be undone by a database rollback.

### Rehearsal evidence

Use authenticated disposable synthetic sessions. For Phase 3 only, combine the migration without its final COMMIT with `supabase/audits/mobile-surfaces.sql` in one transaction ending with its ROLLBACK. Do not commit the test. Check zero test threads, listings and trial policies afterwards. Original gate and extended discussion rehearsal passed and rolled back. The later moderator/definer amendments still require a hosted rerun. The isolated local contract rehearsal uses a partial schema with synthetic helpers and permissive policies, via `NODE_PATH=/path/to/test/node_modules node scripts/rehearse-mobile-surfaces.cjs` with PGlite supplied externally. It cannot verify deployed Edge behaviour or replace the hosted rehearsal.

### Third review deployment dependencies

Rehearse 49–51 on a private copy before moving the client. The final combined hosted rehearsal did not execute because confirmation expired. Preserve the acceptance environment. Check effective grants including inherited and column privileges. Verify the eight audited tables, existing definer logging, score corrections, deletion anonymisation and moderator actions. A new client against old policies misses client-originated audit events. Old clients may attempt redundant audit writes after 50, which must be rejected. Keep the new audit protections through any client rollback. Investigate historical rows independently. No prior row becomes trustworthy through this migration.

Compare the installed save_my_hub definition with 20261220170000 before replacing it. Stop on drift. Review counts without inspecting journal contents. Verify concurrent inserts near the limit, continued edits and deletion and the stable error codes. If rollback is necessary retain all rows and restore the previously verified function definition under maintenance controls. Never truncate user journals.
