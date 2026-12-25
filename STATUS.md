# SevenThree Hub — release gates (24 December 2026)

**HOLD external distribution and production writes.** Application candidate `1dc385bbcdd9b32a4d00176cd068b6061ad813f5` remains frozen; subsequent changes in this audit are documentation only. [CI #248](https://github.com/seventhreehub/seventhree-hub/actions/runs/51139791979) logged 124 tests, 124 pass, zero fail; Expo Doctor, package checks, Android and iOS JS bundle exports passed. Not a signed-device pass.

| Gate | Owner | Target (proposed) | Status |
|---|---|---|---|
| Android signed APK, isolated synthetic accounts and device checks (including camera photos) | Danny / development | 4 Jan 2027 | Pending fresh build and device results |
| CSF mailbox, authority, D-U-N-S, nonprofit enrolment / publisher decision | Danny / Phil / CSF | 8 Jan 2027 checkpoint | Mailbox and verification pending; fee waiver unconfirmed |
| Google Play publisher and tester plan | Danny / CSF | 8 Jan 2027 | Pending; personal account requires 12 continuous opted-in testers for 14 days |
| Independent critical-code review, junior and feature lockdown, controller/notice/ICO assessment and moderator cover | Danny / nominated reviewer / CSF | 11 Jan 2027 | Open |
| Production connection recovery, schema comparison, fresh encrypted backup + storage export / hosted restore | Danny / development | 11 Jan 2027 | Blocked by production postgres 28P01; no hosted restore |
| Production-only variants of app, Edge functions and configuration; approved migrations and deny-path tests | Development / reviewer | Before external beta | Blocked by backup/restore and authority; no deployment |
| Real Android/iOS camera, push and auth email delivery, signed-device acceptance | Danny / invited internal testers | Before external beta | Pending devices and store access |
| Invitations, limits, billing decision, store privacy/metadata, support and explicit go/no-go | Danny / CSF | Before external beta | Open; public release separately approved |

[Cutover inventory, ordered candidates and recovery](release/CUTOVER.md) · [Signed device checks](release/SIGNED_DEVICE_ACCEPTANCE.md) · [Privacy](release/MY_HUB_PRIVACY_REVIEW.md).

PR reconciliation 24 Dec: #13–25 inclusive closed because each head is an ancestor of main (zero ahead); #10, #12, #26, #27, #29 are merged; #28 closed/superseded. #1–9 and #11 have divergent unique commit history: retain until patch-equivalence review; do not merge blindly. #30 is open documentation only and needs reconciliation with this update. No branches were deleted. Roadmap references to all PRs 1–16 being open are stale.

## Historical status (superseded where conflicting)

**Current position · 22 December 2026.** Version 1.0.0 is feature frozen on main at `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)); visual polish and My Hub are consolidated. [post-merge Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/50871494904) completed successfully. The final development handover records 124/124 regressions and Expo Doctor 20/20; both JavaScript exports passed. These checks do not establish signed-device acceptance.

- My Hub's timing-method and training/competition comparisons, linked-statistics wording, map/list visit entry and collapsed venue search are included in this candidate. Browser navigation clearance was checked; physical-device layout and accessibility remain to be verified. See [My Hub](release/MY_HUB.md).
- Controlled offline scoring is part of the candidate, not a blanket offline mode; the [offline scoring handover](release/OFFLINE_SCORING.md) describes recovery and permission checks. Native live-score delivery concepts remain independently gated and optional.
- Internal acceptance uses the isolated Phase 3 practice system and fictional data. First external beta is a small invited adult cohort using the real app and real data only after all relevant gates pass. Junior registration, general registration and genuine push delivery are not being enabled by this update.
- The website remains a separate private preview; further website development is paused. No production release or live app-to-web scoring claim.
- Remaining: Apple and Android signing/distribution arrangements, [signed-device acceptance](release/SIGNED_DEVICE_ACCEPTANCE.md), [privacy and retention decisions](release/MY_HUB_PRIVACY_REVIEW.md), safeguarding and publisher/controller approval, hosted recovery, authorised cutover, invitation-only beta and final release approval.

[Current release index](release/README.md) · [Owner action list](OWNER_TODO.md) · [Changelog](CHANGELOG.md)

## Earlier milestones (historical)

The following dated sections describe older revisions. Their test counts, branch instructions, and deferred features are not the present candidate's status.

## Android acceptance update · 13 December 2026

Android emulator acceptance (13 Dec 2026): 35/35 on application baseline `0cf2fb7` (#21), QA commit `a0ce1030beca8baf0d27179bc98006980aa89d96`; [Android CI](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090004) and [Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090041) both independently confirmed successful. Owner handover reports 11 guest, 6 sign-in, 6 sign-out, 7 member and 5 role checks; 72 regression, 20 Expo Doctor, 6 deletion checks. Emulator is not physical-device acceptance. #23 matching schema rollback rehearsal reported passed, not persistently applied; native #23 acceptance remains open. Investigate private image removal latency; physical YouTube signed-out playback, Instagram close overlap, fullscreen/audio, camera/picker, signed builds and approved push remain open. Retain QA infrastructure after review, monitor free quota, remove temporary QA secret and rotate credentials after use (removal unconfirmed). Offline access and desktop Administration Centre deferred. External beta is genuine production soft launch with invited adults, not fictional data; junior activation separately gated. Owner privacy #21 19/19 already closed.


## Controlled adult soft launch · 13 December 2026

**Hold distribution.** #21 [owner privacy checks](release/PRIVACY_SPOT_CHECK.md) passed 19/19. Eleven decisions supersede the earlier pilot and junior proposals. [Candidate and sequence](release/CONTROLLED_BETA.md) · [Verification limits](release/CONTROLLED_EVIDENCE.md) · [Safeguarding gates](release/CONTROLLED_SAFETY.md). No production change. Earlier entries are historical.

## Safeguarding review · 13 December 2026

#19 remains frozen and accepted. #21 approved for [two owner checks](release/PRIVACY_SPOT_CHECK.md), both pending. [Isolated database review](release/ADVISOR_REVIEW.md) and [junior proposal](release/JUNIOR_PROPOSAL.md) ready for review. Verified 18+ only with fictional data for any future private pilot. No distribution or implementation approval.

## Isolated beta safety candidate · 12 December 2026

[Preparation and evidence](release/README.md). No external release. Separate candidate for bilateral Marketplace protection, immediate cache clearing and restricted public officer fields. Two isolated migrations applied. 72 Node tests passed. Native checks, policy review and [owner gates](OWNER_TODO.md) remain. The following acceptance evidence applies to the frozen parent.

## Feature freeze · 12 December 2026

[Final owner acceptance](OWNER_SIGNOFF_2026-12-12.md) complete on a708b0dd, draft #19. Physical iPhone checks passed 107/107 after 235/235 active Round 3 checks. Three superseded or deferred championship groups remain separate. All applicable [mobile QA items](ROUND_3_CLOSURE.md) reconciled.

**External beta on hold.** Follow the [prioritised release plan](RELEASE_READINESS.md) and [owner decisions](OWNER_TODO.md). Central championship administration stays backend-only. The [desktop proposal](POST_LAUNCH_ROADMAP.md) is deferred. No new features, broad retest or release authority.

## Historical context

The sections below describe earlier milestones. Old prompts for acceptance or rollout are superseded by the current release plan.

## Round 2 · 12 December 2026

Draft testing branch only. [Remediation and QA matrix](ROUND_2_REMEDIATION.md) · [Round 3 checks](ROUND_3.md). Phase 3 only, production unchanged.

Updated 12 December 2026. See the [development changelog](CHANGELOG.md) for earlier changes and evidence.

## Owner acceptance remediation · 11 December 2026

The remediation branch is based on the 11 December isolated owner build. Database changes and synthetic data were applied only to Phase 3. The two official results workflows passed server-side rollback tests. The iPhone editor, native PDF viewing, signed builds and remote push remain device acceptance items. See the [role-by-role retest and QA matrix](OWNER_ACCEPTANCE_REMEDIATION.md).

## Fixture timezones

The app and separate SevenThree Hub website source use the same fixture time module. The migration is applied in Phase 3. The read-only live audit verified 37 of 39 scheduled or historical rows against their UK wall-time labels and identified two for review. Native acceptance and browser QA in the Sites preview remain pending. [Timezone handover](FIXTURE_TIMEZONES.md)

## International mobile work

External fixture reports, Rules & Regulations, championship management, scoped international permissions and sharing tools are under review in focused development PRs. Development writes and synthetic tests use the isolated Phase 3 project. See [mobile architecture, rollout dependencies and device checklist](MOBILE_CHAMPIONSHIPS.md), and [international sources](INTERNATIONAL_COMPETITION_SOURCES.md).

## Source and live backend

- `main` contains the Phase 3 source. The `pre-phase3-stable` tag points to `267738f`, the last Phase 2 source accepted after device testing and independent CI. [Rollback tag](https://github.com/seventhreehub/seventhree-hub/tree/pre-phase3-stable)
- The six Phase 3 migrations are live on Supabase. `send-push` v8 and `delete-account` v2 match the tested source and require JWT verification. The live checks confirmed fractional standings storage, unique device push binding, private club photo storage, scoped moderation and one announcement rule each for reads and inserts.
- EAS blocks production builds and build profiles targeting the live project until the verified rollout is enabled. Keep testing with the isolated Phase 3 project. [Rollout checklist](OWNER_TODO.md#live-rollout)
- The owner created a private PostgreSQL custom archive at 15:52 GMT on 3 December 2026. The dump, archive listing and full archive read all exited successfully. A restore rehearsal remains outstanding.
- The live inventory contains 19 events, comprising 18 fixtures and one training session. Northern Fours – Round 6 on 18 October 2026 has six match photos stored as fixture attachments. The event fingerprint matched the previous inventory. The nine existing objects in `discussion-photos` are protected from cleanup during this rollout. The owner accepted retaining those objects without a separate media backup. [Read-only inventory](supabase/audits/launch-inventory.sql)
- Preflight and post-rollout fingerprints matched for all events, logo assignments and both existing Storage buckets. All 19 logo files returned HTTP 200 as PNGs, and the owner passed the live in-app logo check on iPhone. The private archive predates the uploads. The rollout used that archive with a separately captured logo mapping and the owner's retained PNGs.
- After rollout, all nine guest startup API reads succeeded. A guest could read the 18 public fixtures and 19 logos and saw zero membership rows. A scoped member could read their own membership and approved teammates, with zero unrelated membership rows returned. Unauthenticated requests to both Edge Functions returned HTTP 401.

## Verification

| Check | Current evidence |
| --- | --- |
| Automated | The Phase 3 checks pass the clean install, regression suite, Expo Doctor, SDK version checks and Android and iOS bundle exports. Staging independently verified a saved `-0.125` standing, scoped club access and server-side notification deduplication. The earlier owner-reported handset standings write was not corroborated by the backend logs. |
| Owner iPhone | The owner passed the isolated Expo Go round for guest access, signup confirmation, password reset, signed-in screens and test account deletion. The live Expo Go round also passed for club logos, fixtures, match photos and account access. Earlier passes covered keyboard visibility, Join Requests in Clubs, announcements on Home, and fixtures, results and availability in Matches. Signed installation and native push still need device checks. |
| Android | Expo produced an internal APK using the isolated backend and existing signing credentials. Installation, appearance and push delivery await a device. This build profile omits Firebase. [Android build](https://expo.dev/accounts/seventhree-hub/projects/seventhree-hub/builds/b7ed1a49-3d33-4cf1-9023-a000ff586a29) |
| Email | The owner completed isolated signup and password reset on iPhone after finding the signup email in Hotmail's Junk folder. The development app reminds users to check Junk or Spam. Live signup requires email confirmation. Disposable live tests verified that SevenThree Gmail delivers both confirmation and six-digit recovery emails, that sign-in is blocked before confirmation, and that the confirmation link returns to the Hub website and enables sign-in. Both live test accounts were deleted. |

## Open release checks

- Follow the [phone checklist](OWNER_TODO.md#one-consolidated-phone-round). The owner handles content reports. Keep the app-store submission, public Phase 3 privacy notice and approved live test-data cleanup on the [release checklist](RELEASE_AUDIT.md).
- Phase 3 skips signed-in requests during guest startup. Follow normal live traffic before closing the historical permission-denied finding. Signed-device push delivery and the separately scoped legacy photo transfer remain open.
- The development branch moves the Home announcements display out of `App.js`. Announcement data, permissions and actions still come from the existing app code.
- The Cloud checkout had no uncommitted files before this update. Check the **Changes** tab in GitHub Desktop on the owner's PC for any local TypeScript setup files or package changes before retesting. [PC guide](PHASE3_PC_TEST.txt)
- The dependency scan still traces two moderate advisories to `minimatch` through Expo's tooling, with zero high or critical findings. Recheck when Expo ships a compatible patch. [First advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [Second advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4)
