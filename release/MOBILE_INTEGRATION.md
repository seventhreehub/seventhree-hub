# Internal mobile integration candidate

**22 December 2026 baseline note.** This document preserves the recorded earlier design, rehearsal or evidence. The current frozen mobile development baseline is `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)). Use [current release status](README.md) and the [consolidated signed-device plan](SIGNED_DEVICE_ACCEPTANCE.md); do not execute older branch-specific instructions without reconciling them with the candidate. No production changes or distribution are authorised.

Base 89caf19, club administration 49a6ec1 and mobile quality 362beff. Use the [single signed-device round](SIGNED_DEVICE_ACCEPTANCE.md) on the integration revision. Treat earlier hardware results as historical evidence.

## Rehearsal and rollback

Phase 3 djinsuxoqmbuxorfiqzd only. Starting ledger 20261212234530. In one transaction enable plpgsql.check_asserts, apply the migrations in timestamp order 20261213150000, 20261218140000, 20261219112355. Run supabase/audits/club-administration.sql, match-write-reliability.sql, moderation-cases.sql and controlled-access.sql each inside a separate savepoint and roll back to each savepoint. Check registration closed and juniors false, then roll back the outer transaction. Abort on any error.

All four synthetic SQL suites passed together. Before and after, the ledger matched, admission and match receipt tables and membership revision column were absent, 22 events had the same ordered row digest (4eb1b297d7c47c6c03ef44f8bbbfed04), with 12 roles, 13 Auth users and 20 storage objects. This checks database behaviour with simulated claims. Fresh device sessions, Storage byte retrieval and Edge integration require a staged candidate. For a committed staging rollback freeze writes, reconcile drafts and receipts, preserve audit history and use the [existing recovery procedure](INTEGRATED_RELEASE_CANDIDATE.md). Do not downgrade a client into incompatible club policies.

DEV-010 reproduced when Cloud returned EPERM capturing even a trivial Node child process. The preflight test now checks spawn errors explicitly before testing status or diagnostics. Run npm test where child process pipes work. The live block and message assertions remain required.

## Before authorising internal builds

- Pin the reviewed integration SHA, clean checkout, npm ci, passing regression, Expo Doctor, dependency and bundle checks. Verify EAS CLI >=27.11.0, project access, free capacity, remote build numbers and signing ownership for com.seventhreehub.app. Inspect upload exclusions and isolate existing installations.
- Select phase3-test with preview environment. Verify EXPO_PUBLIC_PHASE3_TEST=1 and SEVENTHREE_TEST_SUPABASE_REF=djinsuxoqmbuxorfiqzd. Supply EXPO_PUBLIC_PHASE3_SUPABASE_URL and EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY with that project's HTTPS URL and publishable key. Verify the pair and isolated push simulator. Keep unapproved video providers disabled. Confirm SecureStore, WebView, picker permissions, notifications and seventhreehub scheme in the native configuration.
- iOS requires Apple Developer Programme team access, matching App ID, registered device UDIDs, distribution certificate, ad hoc provisioning and appropriate entitlements. Verify APNs credentials before any approved transport test.
- Android requires the matching keystore, test hardware and GOOGLE_SERVICES_JSON as a private EAS file for the full profile. Check package match and FCM v1 credentials before transport. The phase3-android-smoke APK omits Firebase coverage.
- Before installation stage the above migrations with reviewed synthetic account mapping and matching JWT-verified functions, verify SMTP, reset and confirmation routes, simulator and synthetic roles. Keep junior admission disabled. Store beta requires separate distribution profiles, review, privacy disclosures and approval.

## Adult pilot and feedback

1. Before enrolment confirm a named support owner, independent escalation cover, safeguarding procedure, privacy notice, retention review dates and explicit distribution approval. Verify adults 18+ privately. Record eligibility only. Use fictional personas and an anonymous code per tester. No real club, child or case data.
2. Start with internal staff on both platforms. After acceptance and approval, issue individual expiring invitations privately. Explain isolation, consent, withdrawal and support hours. Start with guest and ordinary member tasks. Assign temporary scoped roles only for approved scenarios. Pause expansion until triage and retest.
3. Receive reports privately through the approved support channel. Use the [feedback fields](feedback.csv) in a restricted tracker outside Git. Record code, build, device, OS, scenario, steps, expected and observed outcome and sanitised evidence. Exclude credentials and personal information. Route sensitive reports directly to the designated safeguarding lead using the confidential procedure.
4. P0 covers exposure, safeguarding risk, production crossover or record corruption. Stop the round immediately, contain and escalate privately. P1 blocks a core journey or accessible use without a workaround. Hold the affected build. P2 impairs a task with a safe workaround. P3 covers cosmetic issues. Triage daily, assign an owner, mark new → confirmed → fixed → independently retested → closed or reopen. Require zero open P0/P1 and documented lower-risk decisions before expansion.
5. On withdrawal or close revoke access, expire outstanding invitations, reconcile pending work, remove synthetic bindings and review evidence for deletion. Record approval separately before any distribution.
