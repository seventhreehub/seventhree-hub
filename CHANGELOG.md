# SevenThree Hub development changelog

## 21 December 2026 · 1.0.0 consolidated and feature frozen

- `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)) is the consolidated development baseline; PRs #27 and #28 are not separate merge tasks.
- My Hub final refinements, linked individual championship coverage, private visits and self-reported times are included. Timing and activity contexts are separated. The final integrated handover reports 124/124 regression tests and Expo Doctor 20/20; [post-merge Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/50871494904) passed.
- The isolated deletion exercise and browser visual evidence are recorded in [My Hub](release/MY_HUB.md). Signed-device, privacy, hosted recovery and store distribution gates remain separate.
- No production deployment or public release. See [status](STATUS.md), [release index](release/README.md) and [single device round](release/SIGNED_DEVICE_ACCEPTANCE.md).

The original candidate and earlier dated records below are retained as historical evidence.

PR 29 • Consolidated mobile visual refinements and My Hub, isolated timing series by method and context, clarified linked statistics, added map visit entry and tested the optional platform-neutral live adapter. See [acceptance evidence](release/MY_HUB.md).

## Android acceptance update · 13 December 2026

Android emulator acceptance (13 Dec 2026): 35/35 on application baseline `0cf2fb7` (#21), QA commit `a0ce1030beca8baf0d27179bc98006980aa89d96`; [Android CI](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090004) and [Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090041) both independently confirmed successful. Owner handover reports 11 guest, 6 sign-in, 6 sign-out, 7 member and 5 role checks; 72 regression, 20 Expo Doctor, 6 deletion checks. Emulator is not physical-device acceptance. #23 matching schema rollback rehearsal reported passed, not persistently applied; native #23 acceptance remains open. Investigate private image removal latency; physical YouTube signed-out playback, Instagram close overlap, fullscreen/audio, camera/picker, signed builds and approved push remain open. Retain QA infrastructure after review, monitor free quota, remove temporary QA secret and rotate credentials after use (removal unconfirmed). Offline access and desktop Administration Centre deferred. External beta is genuine production soft launch with invited adults, not fictional data; junior activation separately gated. Owner privacy #21 19/19 already closed.


## Controlled admission candidate · 13 December 2026

- Closed the two owner privacy checks. Drafted invitation-only real-data rollout and restricted age bands. Added diagnostics, admission and moderation controls, private media candidate and transaction-only coverage. Junior access remains off. No rollout.

## 13 December 2026 · release documentation only

- Recorded owner verification scope, isolated Advisor triage, refreshed guidance and proposed 13–17 safeguards. No runtime, package, policy or production changes.

## Isolated beta preparation · 12 December 2026

- Restricted blocked Marketplace contact and conversations in Phase 3. Cleared affected mobile details on block. Withheld account identifiers from public officer cards.
- Added [security evidence, privacy and safeguarding procedures, listing drafts, beta and recovery plans](release/README.md). No package upgrades, website edits, external delivery or production changes.

## Feature freeze and beta preparation · 12 December 2026

- Recorded [107/107 final iPhone passes](OWNER_SIGNOFF_2026-12-12.md) on #19 and retained 235/235 active checks on #18. Reconciled the QA matrix and archived prior checklists.
- Prioritised release gates, consolidated owner decisions and deferred the desktop Administration Centre. Documentation only. No application or backend changes.

## Round 3 final remediation (12 December 2026)

- Retired mobile championship management and four isolated grants. Added audited operator access, linked schedule protection, public draw display and organiser contact.
- Normalised ordinary links across reports and Featured. Retained secure provider and document checks. [Evidence and rollback](ROUND_3_CLOSURE.md).

## Round 2 remediation (12 December 2026)

- Added focused club, regional, league and championship administration. Separated memberships from applications, added Featured readiness checks and limited scoring setup and regulation edits to central operators.
- Updated SDK 58 packages, assigned four Phase 3 Australian logos and verified a synthetic guest PDF. [Evidence, rollback and QA matrix](ROUND_2_REMEDIATION.md). Device acceptance pending.


## Owner acceptance remediation (11 December 2026)

- Fixed the conflicting fixture detail keys and moved official scoring into a keyboard-aware editor. Added Marketplace search and date-grouped championship cards and prioritised live fixture status.
- Added role-aware administration and Club Hub panels, a six-step championship editor, reusable native date controls, and clearer editorial and discussion actions.
- Added isolated migrations for profile name cooldown and correction, PDF regulations and versioning, optional Featured image descriptions and guarded league removal. Added fictional Stage-only acceptance records. [QA and owner retest](OWNER_ACCEPTANCE_REMEDIATION.md)

## International mobile development (10 December 2026)

- Added attributed fixture report links, versioned regulation documents, and a championship data model and Match Centre views. Separate permissions use the administrator grant table.
- Added timezone-aware championship schedule display, official result revisions, qualification previews, private entry rosters, follow preferences, and iOS/Android export candidates. Specific integration and device checks are recorded in [MOBILE_CHAMPIONSHIPS.md](MOBILE_CHAMPIONSHIPS.md).

Archived from `STATUS.md` on 3 December 2026. See [current status](STATUS.md) for the live rollout and active checks.

## 9 December 2026 · Fixture timezones

- Added track timezone defaults and overrides, an editor conversion preview, start-time validation at DST changes, track-local archive grouping, and UTC calendar export. Linked the separate Sites source branch and verified the isolated migration. [Timezone handover](FIXTURE_TIMEZONES.md)

## Current position
- **Phase 3 source promotion is approved.** The pre-Phase 3 source baseline is `267738f`. The latest candidate adds shared-link and moderation improvements to the membership privacy, private club photos, push reliability and standings changes. The isolated project confirmed hosted signup and recovery email delivery. Live backend rollout and signed-device checks are tracked in [OWNER_TODO.md](OWNER_TODO.md).
- Verified the prior Phase 3 candidate `1b23c7b` passed strict [GitHub Checks 46948577340](https://github.com/seventhreehub/seventhree-hub/actions/runs/46948577340). Entries below describe earlier phases unless stated otherwise.
- Phase 0 changes (privacy, safety, push, account deletion) are live on Supabase and in GitHub.
- **Owner iPhone testing on 2 Dec 2026: 13 tests passed, 1 partial (password recovery email link points to localhost). Request-loop fix: 6/6 owner regression tests passed; automated checks passed; API logs show a substantial reduction in requests. Not launch-ready.**
- Dependencies (commit 3d5e633): expo ~58.1.0, expo-notifications ~58.1.10, expo-splash-screen ~58.0.15 added.
- Automated checks (GitHub Actions, 1 Dec 2026): Expo Doctor 20/20; `expo install --check` was up to date in the earlier dependency run; Android export passed; iPhone export passed.
- Security update (commit cd7cbcd): cross-spawn updated from 7.0.6 to 7.1.2 in package-lock.json only; package.json unchanged.
- The 3 December dependency audit traced 27 moderate dependency entries to two minimatch advisories. It reported zero high or critical findings.

## What the automated checks prove, and don't
Prove: the code bundles for both platforms, imports and images resolve, config and package versions are valid, Hermes accepted the code.
Don't prove: the app runs correctly; sign-in, database rules, server functions, push, layout, splash or icons on a real phone.

## Open security audit findings
- cross-spawn 7.1.2: updated to a patched version (patched from 7.1.0); the critical GHSA-ghv9-86vm-4v8m finding is no longer reported.
- Fresh npm audit on 2 Dec 2026 reports 3 moderate, 0 high and 0 critical. Two minimatch advisories ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)) propagate through `@expo/fingerprint@0.22.0` to Expo. It requires `minimatch ^10.2.6`; 11.0.8 or newer is needed for both advisories. Android and iOS Metro source maps contain neither minimatch nor cross-spawn. Keep the tested lockfile and reassess when Expo ships a compatible patch.
- Rechecked on 3 Dec 2026. npm counts 27 affected dependency entries across the Expo package chain, with the same two moderate advisories at the root. The newest compatible Expo version is still 58.1.1 and its fingerprint package still requires minimatch 10.x. npm reports no available fix for this tree.
- Do NOT run `npm audit fix --force` (it would downgrade Expo to 52).

## Recent changes
- Database/server (live): emails and push tokens no longer public; `app_list_profiles()` and `get_seller_email()` functions; `content_reports` and `user_blocks` tables; authors and admins can delete posts and comments; missing permissions fixed for the suggestions box and marketplace comments; `send-push` and `delete-account` server functions (an older unused `send-push` was replaced).
- App: no emails or tokens on phones; push via server; delete account; report/block/delete with admin Reports list; password reset by emailed code; terms tick-box and 8-character minimum password; in-app privacy notice and terms; pull-to-refresh; current-year standings seasons.
- Android icons: new foreground (logo inside safe zone), background and monochrome layers, wired up in `app.json`. Expo Go always shows Expo's own icon and splash, so these only show in a real build.
- Splash: moved to the `expo-splash-screen` plugin (SDK 58 removed the old setting). Android uses the transparent 7-3 mark; iPhone uses the wordmark.

## Update 2 Dec 2026: new features (owner tested before request-loop fix)
- News & Notices screen (regional and global admins post; everyone reads, including guests); latest news card on the home screen; optional push to all members for global admins. Table news_posts; the send-push function has a new "news" type.
- Follow a club (club page, for non-members) plus a "My Clubs" filter chip in the Match Centre (clubs you joined or follow). Table club_follows.
- Match reminders: local notifications set on the phone the day before and 2 hours before any fixture/session marked Going; on/off switch in Settings > Notifications.
- Deliberately not built: auto league tables (points vary too much), rulebook, weather, offline cache, rider stats.

## Owner test checklist (baseline results: 13 passed, 1 partial; rerun affected tests after changes)
1. Guest: clubs, fixtures, tables show; club secretary names show; forum authors show as "Member".
2. Create an account (spare email); name, role and chosen clubs appear.
3. Sign out, then Forgot password (needs the email template change in OWNER_TODO.md).
4. Admin: Admin screen shows emails; a normal member must not see anyone's email anywhere.
5. Marketplace: guests can open public listings but cannot read comments or optional contact details; members can read/post comments; sellers can set/update/remove optional private contact details. Seller notifications pending hardening and standalone testing.
6. Forum: post, comment, reply; delete your own comment; report another post and choose "Also block"; confirm their content disappears; unblock in Settings > Profile.
7. Admin > Reports: Dismiss one; Remove content on a test post.
8. Club secretary: send an announcement and a Team alert; remote push delivery requires a suitable development or standalone build; Expo Go does not establish that it works.
9. Settings > Help: send a suggestion; confirm it appears in the admin screen.
10. Delete My Account on a throw-away test account only; confirm it's gone in Supabase > Authentication.
11. As admin: News screen > post an item, confirm it shows on the Home screen and in News; delete it. Test all-user pushes only in a controlled test environment.
12. As a normal member: confirm there is no "Post news" box.
13. As a non-member: open a club page > Follow; Match Centre > "My Clubs" chip shows only that club's fixtures; unfollow.
14. Mark yourself Going on a fixture more than 2 hours away; check Settings > Notifications > Match Reminders is on. Reminders appear 24h and 2h before; to test quickly use a fixture about 2 hours 5 minutes ahead.

## Request-loop fix (2 Dec 2026; regression tests passed)
- A previous review reported approximately 265,000 Supabase requests in 24 hours. Confirmed in code: startup effect depended on clubs while updating clubs.
- Separate auth subscription, identity-based data loading and notification listener. Avoid re-registering push tokens on every club update or token refresh. Remove duplicate signup loading.
- Guard account-specific startup results against a changed auth identity; clear cached profile, membership and admin data on identity changes.
- Supabase URL guard normalises a trailing /rest/v1 and validates the project base URL and required environment values.
- Owner confirmed all six regression tests passed: guest clubs/fixtures, sign-in/profile/memberships, five minutes idle, pull-to-refresh, sign-out/back in, and News & Notices/My Clubs.
- Commit 6dc9da19910e83025d4d93724cc7039527308063; Checks run 46889671861: npm ci successful, Expo Doctor 20/20, SDK dependencies up to date, Android export 746 modules, iOS export 738 modules. Actual logs inspected.
- Supabase edge_logs (2 Dec GMT): 18,758 requests at 12:43, 12,800 at 12:44, 13,282 at 12:48, 6,485 at 12:49; after fix 246 at 13:18, 52 at 13:19, 12 at 13:20. Since 13:16:45, query returned 313 gateway requests including 14 clubs, 33 user_roles, 18 profile PATCH requests (not necessarily all push-token updates). Strong evidence of loop resolution; latest minute may be incomplete and comparison is not a controlled benchmark. Continue observing normal usage.
- New sign-up, reminder delivery and remote push not independently retested in this six-test round; remote push requires a development/standalone build. No database changes in this task.
- The owner approved the following backlog: SMTP/reset/confirmation; public marketplace listings with protected member-only comments/contact details and seller alerts; dismiss suggestions without deleting; secretary/global-admin member removal with reapplication; scoped local grants and league creation. CSF approval for updated marketplace privacy wording reported by owner. Implement and test in controlled changes.

## Live backend reconciliation (2 Dec 2026)
- Read-only inspection found three additional migrations already applied to Supabase: 20261202121151_local_admins_leagues_marketplace_privacy, 20261202121255_guest_can_view_public_matches, 20261202121405_service_role_reads_for_push. Recovered their recorded SQL verbatim into GitHub; do not reapply on the live project.
- Recovered exact deployed send-push v4 source (JWT verification enabled). No deployment or database mutation performed. Backend was ahead of the app; app UI must be brought into alignment and role boundaries tested before treating any of these features as accepted.
- Confirmed guests can read marketplace_listings but lack SELECT on marketplace_comments and listing_contacts; authenticated members can read both private tables. get_seller_email no longer exists. One existing listing; simple contact-pattern scan found no matching email/phone in its text, not a guarantee against every disclosure.
- Review outstanding: contact trigger coverage (public title/description, not all fields or photos), contact UPDATE ownership invariant, duplicate/overlapping permissions, notification replay and safe delivery. Local admin permissions, suggestions and club member removal remain unaccepted pending UI and database permission tests.
- SMTP/password recovery/confirmation temporarily blocked by Google account verification; retain as pre-launch gates.
- Owner requests: full fixture editing (teams, leagues, dates, times, addresses), collapsed Match Centre months by default, searchable club/league and other selection controls, targeted News & Notices (individuals, clubs, roles). All are queued; see Drive development roadmap.

## Marketplace app privacy update (2 Dec 2026; owner regression tests passed)
- Removed Email Seller UI and obsolete RPC; signed-in members alone request comments and listing_contacts. Guest prompt directs people to sign in or register. Seller can optionally provide or update a separate protected contact field, or clear it; public listing form warns against contact information in public text/images.
- Updated in-app and published privacy wording following owner-reported CSF approval.
- Owner confirmed all eight Marketplace phone tests passed after pulling the correct commit. Guest/member separation, listing creation, optional contact editing/removal and commenting verified in Expo Go. The initial three-pass test used an old build and is superseded. Checks run 46892769473: Expo Doctor 20/20, SDK dependencies up to date, both bundles exported. No database or edge function changes; further backend hardening remains outstanding. Existing public-text contact detection is imperfect; public photos/text must not contain contact details. Review backend contact validation/ownership before release.
- Seller comment notification server support exists but app invocation deferred until replay protection and private notification-content review. Expo Go cannot prove remote push delivery.
- SMTP remains blocked; no email confirmation change.

## Seller listing management (2 Dec 2026; owner regression tests passed)
- Owner requested edit/delete controls. Sellers can edit their own listing title, price, condition, description and photos; optional contact details remain separately editable. Existing comments, sold status and listing identity are preserved on edit.
- Explicit confirmation before deletion; owner-only app controls and seller_id-filtered database queries. Listing deletion cascades to comments and private contact row under existing foreign keys. No direct data deletion performed. Removed photos are no longer shown by the listing but stored image files are not purged; storage cleanup remains outstanding.
- Owner confirmed all nine tests passed: edit/cancel, photo retention/add/remove, private contact/comment retention, marking sold/relisting, deletion confirmation/cancel, guest and other-member restrictions and actual test listing deletion. Checks run 46894737579: Expo Doctor 20/20, dependencies up to date, Android/iOS exports passed; detailed logs inspected. No schema or function changes in seller management update.

## Seller comment alerts (2 Dec 2026; app and server processing verified)
- Applied migration 20261202134912_marketplace_comment_push_deduplication: server-only claim table, primary key per comment, RLS on, no anonymous/authenticated privileges; service_role INSERT only and SELECT user_blocks. Verified privileges.
- Updated listing_comment path to require a specific recent comment by authenticated caller, notify only the seller, suppress self alerts and either-direction blocked users, respect notify_marketplace, claim once atomically before transport. Generic lock-screen text contains no comment text or author details. No automatic retries; delivery is best effort.
- App invokes push after successful comment insertion; separate Marketplace Alerts settings toggle. Notification tap while app is running opens the seller's own listing after ownership check. Cold-start notification routing and actual remote delivery still require native development/standalone testing; Expo Go cannot prove delivery.
- Owner confirmed all six phone tests passed (Marketplace Alerts toggle, persistence, re-enable, another member's comment and seller's own comment). GitHub Checks 46895776455: Expo Doctor 20/20, dependencies up to date, Android export 746 modules, iOS export 738 modules; actual logs inspected.
- Live Supabase verification since 13:49:12 GMT: two comments (one by another member and one by seller); one processing claim for the other-member comment and zero self-comment claims; one send-push POST returned HTTP 200 at 13:52:54 GMT. This proves the observed server request and claim, not Expo acceptance or handset delivery. Duplicate replay and blocked-user suppression have not been independently exercised. Native build delivery and cold-start routing remain release tests.
- Existing other notification paths intentionally unchanged. No real-user test pushes initiated.

## Suggestion dismissal (2 Dec 2026; dismissal tests and database retention verified)
- Existing public.app_suggestions already has open/dismissed status, dismissal timestamp and actor columns. Confirmed live RLS requires global admin for SELECT/UPDATE, guests cannot SELECT, authenticated users have column-level update grants for status/dismissal metadata but not message or delete. Existing submission policy retained. One open suggestion before this update.
- Global Admin suggestion card always visible, defaults to Open; Dismissed tab, refresh, status-filtered 20-record pages, loading/empty/error states, confirmation before dismissal, original record preserved, records dismissing user and timestamp, best-effort separate audit log. Added 2,000-character UI submission limit matching existing database constraint.
- Owner can review retained records in Supabase Table Editor → public.app_suggestions, filter status=dismissed, or in the app Dismissed tab. No live suggestions dismissed; no database migration needed.
- Owner reported six passed tests: Open view, cancellation, dismissal, Dismissed view, persistence after reopening and ordinary member restriction. New suggestion submission was untested in this round; retain as a regression test (including 2,000-character limit). Guest restriction not independently exercised in this round. GitHub Checks 46896959400: npm ci, Expo Doctor 20/20, dependency compatibility, Android export 746 modules and iOS export 738 modules passed; detailed logs inspected.
- Live database verification: two suggestions (one open and one dismissed); both retain non-empty messages; dismissed record retains timestamp and actor; one dismissal audit entry. No database records modified during verification. Review broader admin-role integrity and public insert policy as part of permissions hardening.

## Major batch A: membership, fixture editing, searchable picks, collapsed months (pending tests)
- Club secretary/global-admin Remove Member confirmation uses existing audited remove_club_member RPC. Normal managers see no remove button; secretary/admin removal restrictions retained. Reapplication via existing join flow. No memberships removed.
- Full match metadata editor for global admins and host club leaders; keeps score/report/scorekeeper/sold-independent data untouched, host club fixed for non-global editors, selected clubs/competition/date/time/venue editable. Existing RLS remains; direct API field-level fixture restrictions still require security hardening. Scorekeeper-only users do not get metadata editor.
- Reusable searchable picker for clubs and competitions; host first. Upcoming months collapsed by default. Past matches grouping and other picker areas remain to extend.
- Await automated checks and consolidated owner tests. Remaining: dynamic leagues, local-admin UI/scope hardening, targeted news audience enforcement and push review.

## Major batch B: league catalogue and selection improvements (pending tests)
- Read live leagues table with standings fetch; global admins create league/competition with name, grouping, region, optional standings. New leagues appear in fixture pickers, league standings (if enabled), Match Centre category filters. Retain historical/static options for compatibility.
- Searchable league and region standings selectors, Match Centre category selector and global-admin club assignment picker. No live league records created.
- Grant management, scoped authority and targeted news still require implementation/verification; existing name-based scope is not treated as complete.

## Major batch C: scoped Local Admin controls (pending tests)
- Recovered applied 20261202140821_scoped_admin_and_fixture_guards migration into source. Added grant/revoke controls, stable league IDs, per-feature club controls, scoped fixture/standings actions, moderation view, global-only news/moderation grants, and no legacy blanket regional access. No live grants assigned. Existing server permissions and app role boundaries need regression tests. No member emails in Local Admin view. Scope choices restricted to supported feature scopes. League creation global admin only at present. Targeted news remains to add.

## Major batch D: targeted News & Notices (pending tests)
- Applied 20261202141550_targeted_news_visibility_and_push. Existing news public; new posts target public, all registered members, selected approved clubs, selected roles or selected users. Author/global admin review access retained. Database RLS enforces private visibility; push tokens resolved by server-only RPC, one claim per post. Verified anon/authenticated cannot execute token lookup or insert claim; service role can. Audience criteria based on current membership/roles, not a fixed recipient snapshot. Multiple selections within one audience type; no combined club+role intersections.
- App composer adds searchable audience/recipient pickers; private posts cleared on identity change and guarded by request revision. Push requires global send_notifications plus post_news (global admin implicit); push request exact news ID, generic lock-screen content. Existing public news retained. Push delivery and cross-account visibility require tests. No real notices or test pushes posted.
- send-push source updated with stable league grant IDs and approved global admin rows; no scorekeeper/creator-only event push authority. Deploy and verify source before testing.
- Major batch C detailed checks 46900369126: Expo Doctor 20/20, dependencies compatible, Android and iOS bundles exported.

## Major batch E: final UI and access checks (pending tests)
- Past matches now also grouped in collapsed months; searchable sign-up club picker, archive season, news category, marketplace condition. Photo carousels retained; short role chips retained where useful. News refresh and navigation reload; guarded standings/score actions and club admin access. League creation enabled for global/region standings grants, server rules still authoritative.
- Major consolidated phone regression tests outstanding; native push delivery, SMTP/confirmation, wider security review and all-role access tests remain release gates. No test membership/grant/league/news records created in this commit.

## Major batch F: targeted news and scoped grant database verification
- First isolated rollback test found a real guest news failure: public RLS policy referenced profiles, which anon cannot read. Applied separate guest-only public visibility policy via 20261202142128_separate_guest_news_policy; authenticated policy retains full audience logic. Did not grant anonymous profile access.
- Reran rollback-only SQL assertions successfully: guest sees public only; selected member sees public/members/individual/club plus applicable role; outsider cannot see individual/club notices and role eligibility checked; global admin sees all. Temporary stable-ID league fixture grant works only for the granted league/permission, local admin cannot see emails or suggestions, cannot revoke grant, outsider cannot see grant, global admin can revoke and authority disappears immediately. Temporary rows rolled back; counts verified zero news/grants/claims. No pushes sent.
- Deployed send-push v6 ACTIVE, JWT verification on, exact GitHub source match. Native push delivery and phone-based audience testing outstanding.
- Latest app source 5a884c4; combined build run 46901289596. No application code changes in this migration-record commit.

## Major update consolidated owner tests and standings correction (2 Dec 2026)
- Owner reports 21/26 passed, 1 failed (test 14 add/amend standings for new league), 4 untested (9 scoped fixture operation, 11 local admin privacy, 18 scorekeeper/ordinary member fixture restrictions, 20 selector regression). New suggestion submission passed, superseding earlier untested status. All five news audience/notification UI tests plus public notice visibility passed by owner report.
- Verified detailed checks 46901836637: Expo Doctor 20/20, dependencies compatible, Android 746 modules/iOS 738 modules exported. Live records: Test League created 14:29:02 GMT National with standings enabled; zero standing rows. Nine retrieved standings gateway requests, none POST/PATCH. Three suggestions (all dismissed), one remove_member audit, one create_league, one create_match, one edit_fixture, three post_news and three delete_news audits in test window. No current news or grants; cannot independently verify every reported post/grant from current records. No cleanup performed.
- Rollback-only database assertions passed on Test League: global admin insert/update, delegated league-specific standings grant insert/update, revocation denies subsequent update. No temporary rows remained. Existing RLS and schema retained. Exact handset failure not reproduced; no write reached database in retrieved logs.
- Improved standings UX: Add Team next to selectors; explicit direct Edit and save, cancel/reset when league or season changes, keyboard taps handled, validation (existing integer points), actual affected-row confirmation for saves/adjustments/removal; explicit errors and destructive confirmation. Re-test failed item plus four untested checks. No claim that original failure resolved until owner retest.

## Major update focused owner retest (2 Dec 2026)
- Owner reports all five outstanding tests (9, 11, 14, 18, 20) passed: cumulative functional result 26/26. GitHub Checks 46905802591 on app commit 6e5a436: actual logs show Expo Doctor 20/20, compatible dependencies, Android export 746 modules and iOS export 738 modules.
- Live database evidence does not yet corroborate the reported standings write. At 15:51:32 GMT Test League remained enabled for standings but had zero team rows; latest standings update across the table was 26 Nov 2026, latest audit 14:39:59 GMT on 2 Dec. Retrieved gateway logs after the correction build show two successful standings GETs and three successful grants GETs at 15:49 GMT, no standings/grants POST/PATCH/DELETE; no retained grants. Correct project is receiving reads. Previous rollback-only database permission tests remain passed. No live data modified during verification.
- Record all owner functional tests as passed, but keep independent standings persistence verification open until a retained test row and its write can be observed; clarify whether test data was removed. No new code or migrations required by these reported results.
- Owner subsequently confirmed removing the test standings row and Local Admin grants after testing. This explains the absence of retained records. All 26 owner functional tests accepted; automated builds and earlier rollback-only database assertions passed. The actual handset write/delete requests were not independently observed in retrieved logs; retain that distinction. Major development milestone functionally accepted, with release security, SMTP and native push verification still outstanding.

## Phase 2A — visual design foundation (pending device tests)
- Restore point a793445 (26/26 owner functional tests accepted). New HubUI.js contains reusable line icons, animated five-tab bottom dock, real-data home dashboard (personal/followed fixture preference, all-sport fallback, latest eligible news, club update count, shortcut cards). Existing Match Centre/member action cards, permissions and data flows retained.
- Home is default section; bottom navigation Home/Matches/News/Clubs/More plus existing all-sections drawer; settings via header. Navigation uses existing reset/fetch handlers, page fade/lift and active tab animation respect reduced-motion; dock hides on keyboard events. Shared charcoal/orange theme refined: depth, typography, cards, controls and contrast.
- No package or DB changes. Glass-inspired dock uses layered translucent-colour styling, NOT native Liquid Glass or actual blur yet. Club initials (not fabricated club logos). Native glass, richer screen-specific redesigns, haptics, skeleton loading and light theme remain future work. Device layout/interaction and automated build checks required.

## Phase 2B — screen-specific refinement (pending tests)
- New reusable month disclosure and sports-style fixture/result cards, with animated disclosure indicator (respect reduced motion), actual match dates, clubs, results, report/share actions retained. Multi-club fixture title and names preserved. Login brand panel, improved standings rank/table presentation, marketplace no-photo fallback and image count.
- No database or dependency changes. Native Liquid Glass, actual backdrop blur, haptics, loading skeletons and light appearance not yet implemented. Full Expo export and device smoke testing required.

## Phase 2C — personalised dashboard fixture
- Owner likes Phase 2 redesign. Home fixture is now strictly personalised for signed-in users: earliest dated upcoming match involving an approved membership or followed club, or personally marked Going. No unrelated fallback. Guests keep a public next fixture preview; no relevant fixture shows an appropriate empty state. New users without interests can open Club Directory from the tile. Pull-to-refresh also reloads followed clubs with auth-revision protection.
- Eight pure selector assertions passed (earliest relevant, away/participating club, follows, Going, no matches/interests, guest public preview, past/training/invalid dates excluded). No database or dependency changes. Phone test pending.
- Phase 2B Checks 46922225336: both Android/iOS exports passed; Expo Doctor 19/20 and SDK compatibility check failed for newly recommended Expo ~58.1.1 and notifications ~58.1.11 patch versions. Dependency updates remain outstanding. Do not interpret overall workflow success as all checks passing.

## Phase 2D — individual match follows and optional final result alerts (pending tests)
- Applied 20261202162554_match_follows_and_result_publications and reconciled exact migration history. Private account-owned follows, unique user/match, match-only insert, optional result alerts, cascade on match/account deletion. No club membership or edit access granted. Signed-in match detail Follow/Unfollow, per-match result switch, Match Centre Following filter and personalised dashboard eligible matches. Follow state cleared on identity change, reload on sign-in/refresh.
- Server-owned publication trigger records first genuine non-live score/individual-score publication after migration; subsequent saves, live changes and report-only updates do not generate extra alerts. Only recent matching publisher can claim a result, server-only token lookup honors opt-in and blocks; no guest/client outbox or token access. Existing notify_events setting remains roll-call-only; match alert is a separate preference. Best-effort single attempt, no guaranteed delivery or automatic retry. Existing historical results not backfilled. Notification tap opens match in running app; native/cold-start testing outstanding.
- send-push v7 deployed ACTIVE with JWT verification and exact source match. Rollback-only assertions passed: own follow/opt-in/unfollow, impersonation and training follow rejected, cross-account read/update/delete denied, live score does not publish, final score creates exactly one publication even after corrections/report saves, duplicate claims denied, server token lookup callable. Verified zero retained temporary rows, follows or publications. Anon cannot read follows; authenticated cannot modify keys or read publication/token data. No actual push sent. Owner functional tests 6/6 passed on 2 Dec 2026. Live gateway logs corroborate subscription GET 200 at 16:38:22, POST 201 at 16:38:30, subsequent GET 200 at 16:38:48 and DELETE 200 at 16:39:06 GMT; zero retained subscriptions, consistent with unfollow. Preference persistence accepted from owner test; retrieved logs do not expose the value. Zero result publications/claims; actual result alert delivery remains untested. GitHub push-run lookup and REST run lookup returned no runs for app commit 238abe0 or verification commit d3680d6 at verification time; do not claim latest build passed. Previous UI build 46922225336 exported both platforms with known Expo patch mismatch. No application or database changes.

## Phase 2E — native glass and motion (accepted; 10/10 owner tests passed)
- Native Liquid Glass on supported iOS, dark blur fallback on older iOS and Android API 31+, opaque fallback for reduced transparency/disabled glass/older Android. Floating dock overlaps scroll content with measured bottom clearance; sliding spring selection indicator and press animation.
- Device-local glass and haptic preferences; respects system reduced motion/transparency. Selection haptics on dock, dashboard shortcuts/fixture and month toggles. Initial dashboard loading skeleton; preserves profile initialization ordering and does not block on the notification permission request.
- Owner-generated package-lock.json committed on candidate d19c163; manifest matches lock root exactly. Expo 58.1.1, notifications 58.1.11, glass 58.0.6, blur 58.0.6, haptics 58.0.8. Owner npm ci succeeded and expo install --check reported dependencies up to date. Expo Doctor 19/20; remaining warning is local .expo Git-ignore check (repository .gitignore already contains .expo/, Git CLI not on owner's CMD PATH; cause not conclusively verified). npm audit reported three moderate vulnerabilities; review separately, no forced upgrades.
- Owner supplied successful Android Metro export (761 modules, 8466ms) and iOS export (753 modules, 8557ms) for candidate. GitHub Actions run visibility still unavailable; exports are owner-reported local checks, not CI verification or native device builds. Temporary dependency-validation workflow omitted from main. No Supabase changes. Owner iPhone/Expo Go test round accepted (2 Dec 2026), 10/10 passed: launch without errors; glass effect displayed; content scrolls behind dock; smooth sliding selection indicator; navigation haptics; glass disabled in Settings; haptics disabled in Settings; both preferences persist after restart; keyboard entry unobstructed; personalised next fixture and match following regression passed. These are owner-reported observations, not independently observed device tests. Android export passed but Android device appearance/blur remains untested; reduced-motion/transparency behavior not separately tested. GitHub main merge d40ffb8 verified; package manifest matches lockfile, and no later app commit was present at verification. Both workflow lookup methods returned no runs for d40ffb8. Expo start prompted for TypeScript ~6.0.3 and @types/react ~19.3.0 locally; resulting local changes have not been reviewed or committed, and are not included in this accepted repository snapshot. No app or database changes in this acceptance update. Restore points: pre-glass daeeae1; accepted glass code d40ffb8.

## Phase 2F — appearance, branding and club badges (accepted; 14/14 device tests and CI passed)
- Shared React theme context with Light / Dark / System device preference, persisted in AsyncStorage; existing dark remains default. All original screen styles, forms, legal screens, navigation glass, status bar and iOS date-picker/keyboard appearance now use the active palette. Android standalone system-appearance configuration requires expo-system-ui before release (not added in this dependency-free update). Native alerts/system UI may still follow the device setting.
- Login/registration use existing bundled SevenThree icon, clearer form headings and appearance selector. Initial loading placeholders for matches, news, standings, directory, clubs, marketplace and discussions. Preserve established navigation, role/permission and fixture selection flows; no new npm packages or lockfile changes.
- Club badges on two-team dashboard/fixture cards, match detail, directory, My Clubs, club hub and standings (exact unique team-name match if no club ID). Missing/unreadable artwork uses initials. Global Admin only can upload approved PNG/JPEG/WebP (512 KB max), replace or remove in club hub. Dedicated public club-logos bucket, separate public-read logo registry; no external artwork sourced/published. Public image URLs accessible to anyone; only approved public artwork should be uploaded. Failed/abandoned upload or club deletion may leave an orphaned image; storage cleanup audit outstanding. Upload uses image signature checks in UI and bucket MIME/size constraints, not server-side full image decoding.
- Supabase migrations 20261202170935_public_club_logos_global_admin_upload and 20261202171208_qualify_club_logo_storage_path_policy applied and exact recorded SQL included. Rollback-only SQL tests: global admin simulated storage metadata insert, registry create/replace/remove, unknown club rejected, guest/member read, guest/member writes denied, member storage metadata insert/enumeration denied. Mobile upload, display, replacement, removal and guest viewing passed in owner device testing. Post-test database verification: both migrations present, 38 clubs retained, zero published logos, zero storage objects and zero orphan objects. Aggregate Supabase logs since 17:09 UTC show 8 storage log entries (3 POST, 2 GET, 3 DELETE) and 11 gateway log entries (2 POST, 7 GET, 2 DELETE) matching club_logos/club-logos; these are request/activity counts, not independent verification of each successful operation. No test artwork retained. Security advisor returned no club_logos-specific findings; pre-existing findings remain.
- In-app and public privacy notice now explain match follows/result alert preferences and public club branding. Legal review remains required before launch. No changes to personal profile or club records.
- Owner iPhone/Expo Go acceptance on 2 Dec 2026: 14/14 passed — Light mode, readability across Matches/News/Standings/Clubs/Marketplace, Dark mode, System follows iPhone appearance, restart persistence, glass in both modes, sign-in/registration, Global Admin upload, badge display across relevant views, replacement, removal/initials fallback, ordinary member restrictions, guest logo viewing, and existing fixture/scoring/admin forms.
- Independent CI verification recovered 2 Dec 2026: candidate a8088eb, Checks run 46933062487 / job 143647104000, npm ci success, Expo Doctor 20/20, package versions up to date, Android export 763 modules and iOS export 755 modules, both successful. Owner also confirmed running the full chained export/start command and all 14 iPhone tests passed. Earlier delayed failure emails refer to pre-lockfile Phase 2E commits c1d59ce/c018314 and npm ci lock mismatch; corrected at d19c163, strict CI run 46930361075 passed all checks. Main 44658bd CI run 46931450769 also passed 20/20 and both exports. Phase 2F accepted for main merge, with no app or database changes beyond validated candidate. Restore point 44658bd. Android physical device, native standalone configuration, security audit and independent native build/push delivery remain open.

## Phase 3A–C — initial reliability candidate (not merged)
- Strict CI on phase3-security-reliability: npm ci, Expo Doctor, SDK compatibility and both JS bundle exports must pass. Removed continue-on-error; export labels no longer imply native compilation.
- Push token registration checks the identity revision before permission prompts, after asynchronous permission/token retrieval and before/after the verified profile update. A failed/zero-row write no longer returns a successful token result.
- Push invocation returns explicit success/partial/failure status; news, club announcement and availability handlers distinguish saved content from push submission. Expo ticket acceptance is not proof of phone delivery. Club secretary contact and availability timestamp writes verify affected rows.
- Existing backend availability permission mismatch for away-club leaders remains; the client now reports failure instead of claiming success. Per-club availability, server deduplication, cold-start notification routing and retry policy require further backend review. No production DB changes in this commit. Device acceptance remains pending. Strict CI passed in run 46948577340.
- Stable restore point 267738f; candidate only. No new dependencies or costs.

## Phase 3D — privacy, delivery and standings candidate

- The membership migration limits roster rows to the owner, approved teammates (approved rows only), scoped managers and global admins. Guest club secretary/manager display uses the existing public projection. The safe signed-in name lookup remains. Direct access to its underlying profile view is revoked. Account switches clear private club data and announcement drafts.
- Announcements require the signed-in author and club authority. Reads are scoped to the chosen roles, author and authorised managers. Availability replies require approved membership in a participating club; a member can read their own and same-team replies. Global admins retain cross-club read access. The identity of a stored availability response is immutable.
- Club announcement delivery claims the exact saved announcement once. Existing clients can still ask for their most recent post and share the same claim. Club availability claims are atomic per fixture and club with a 15-minute cooldown. The server updates the existing event-wide availability marker, including for away clubs. The marker can appear for both teams, and only the chosen club is pushed. Permission checks use the signed-in caller and the database's scoped permission functions.
- Club alerts use generic lock-screen text. Expo acceptance and partial submission are reported separately from in-app saves. The server bounds individual transport calls and does not automatically retry claimed sends. Cold-start taps wait for the session and data, and local reminder writes run in sequence across refresh or account changes. Native delivery, Expo receipts and device token lifecycle remain separate verification work.
- Standings accept negative and positive points with up to three decimal places. Postgres stores exact numeric values, preserves existing integers and rejects excess precision. Played remains a non-negative whole number. Quick adjustments preserve fractions and compare the original values before updating.
- Guest startup skips the profile/member list and three private club requests. Independent reads run in parallel. Standings edits refresh the rows without fetching the league catalogue again. The club audience lookup uses a database join with token deduplication. The migration adds indexes for club membership lookup and recent announcements. Production request metrics remain to be measured after release.
- Verification in Cloud on 2 Dec 2026: npm ci, Expo Doctor 20/20, Expo SDK package check, Android and iOS bundle exports, standings JavaScript typecheck and Deno typecheck. Local Postgres applied all three SQL files to a synthetic fixture assembled from live policy definitions. Assertions covered guest, pending, approved, scoped and global visibility, club announcement authorship/audience, away-team replies, claim restrictions and cooldown, retained integer values and exact decimal storage. Mocked Edge Function responses covered permission denial, repeat calls, token lookup failure, deduplicated recipients and partial/malformed Expo tickets. No real pushes or production writes.
- A disposable Expo ESLint setup reported existing diagnostics in App.js. The repository has no lint or TypeScript configuration for the full app. The standings helper passed targeted lint and JavaScript typechecking, and the Edge Function passed Deno typechecking.
- The migration directory contains historical extracts and does not bootstrap the complete live schema. For staging, first reconcile live migration versions and constraints against an isolated copy with synthetic accounts. Apply the Phase 3 migrations in order, verify grants and RLS, and deploy the candidate `send-push` with JWT verification enabled. Test the candidate app and Edge Function against that same environment. The existing production function cannot confirm the candidate availability marker.
- Launch status remains pending. Privacy and terms pages both returned HTTP 200 on 2 Dec 2026. The candidate privacy wording describes scoped rosters and availability and requires the Federation's review alongside the existing legal text. Custom SMTP, email confirmation/recovery, native notifications, Android system appearance and the release distribution decision remain open. See the consolidated round in [OWNER_TODO.md](OWNER_TODO.md).

## Phase 3 integration and CI verification — 2 December 2026

- Candidate `a3f03a1` passed strict [GitHub Checks 46968826001](https://github.com/seventhreehub/seventhree-hub/actions/runs/46968826001), including npm ci, Expo Doctor, Expo SDK compatibility and both mobile bundle exports.
- Applied the three branch migrations to PostgreSQL 17 using a schema-only snapshot of the nine relevant production tables, their policies, grants, views and helper functions. Supabase Auth issued real test sessions for eight synthetic accounts. PostgREST checks confirmed guest, teammate, pending, scoped manager and global admin visibility, plus access to private profile data and restrictions on server-only functions.
- Ran the branch's Deno `send-push` function against that Auth and PostgREST stack. Two rounds of eight concurrent requests each produced one send and seven duplicate responses, one round for an announcement and one for an away-club availability alert. Verified that the legacy announcement request shares the claim, separate clubs can send separate availability alerts, duplicate calls leave the marker untouched, and a partial provider response reports the accepted count. Expo responses were simulated and all requests stayed local.
- Confirmed home and away availability writes, teammates-only response visibility, scoped standings edits, exact positive and negative decimal persistence, and rejection of excess precision through PostgREST.
- Verified account confirmation and the reset-code template through a local SMTP sink. Unconfirmed sign-in failed, the confirmation link worked, and the recovery code let a test user change their password. Production SMTP delivery, a device-accessible test target, physical-device notification delivery and cold-start taps still require verification. Production Supabase was queried for schema metadata only. No paid services were used.

## Phase 3 phone build preparation — 2 December 2026

- Added the internal standalone EAS profile `phase3-test`. Its build hook requires the explicit isolated Supabase project reference and matching HTTPS URL, accepts a public app key only, and rejects the production project. The Android profile also requires the Firebase app configuration file through EAS.
- Prepared an Android notification channel before permission requests and configured it as the FCM default. Added the Expo SDK-compatible System UI module for native Android Light, Dark and System support. Android prebuild generated the channel metadata and DayNight theme.
- Locally verified the complete schema-only phone-test bootstrap and the three candidate migrations in PostgreSQL. The resulting baseline has 30 public tables with RLS and two storage bucket definitions. Production rows and file objects were excluded.
- Expo CLI reports that the Cloud session is signed out. A signed installable build remains pending Expo access, signing and an approved device-accessible test backend. Hosted email delivery and the device round remain open.

## Hosted Phase 3 phone-test backend — 2 December 2026

- Created `SevenThree Hub Phase 3 Test` in the existing Supabase Free organisation after a £0 monthly quote and owner approval. It is a separate London project, reference `djinsuxoqmbuxorfiqzd`. The baseline uses production schema definitions and synthetic fixtures. It contains no copied production users, rows or files.
- Applied the schema baseline and all three Phase 3 migrations. Deployed `send-push` and `delete-account` with JWT verification enabled. Verified 30 public tables with RLS and both storage bucket definitions.
- The hosted smoke test signed in eight synthetic users, checked guest and role boundaries, and sent four simultaneous requests for one announcement. One claim succeeded and three were suppressed. Verified away-club availability, same-team response visibility, exact negative standings points, precision constraints, and deletion of a disposable account. The only-admin deletion guard held. There were zero registered devices and zero pushes. Reset smoke-test alerts, replies and standings and retained seven synthetic accounts for phone testing.
- [GitHub Checks 46973689724](https://github.com/seventhreehub/seventhree-hub/actions/runs/46973689724) passed for native-build preparation commit `423b8b3`. Expo authentication and Apple signing still gate the installable iPhone build. Native push delivery and external SMTP verification remain open. Stable main is `267738f`.

## Expo access and phone-build configuration — 2 December 2026

- The scoped Expo token authenticated against `@seventhree-hub/seventhree-hub`. EAS reported the Free plan, 0 of 15 included iOS builds used and a £0 estimated bill. No build was submitted.
- Configured dedicated Phase 3 variables in EAS preview and verified that they match the isolated Supabase project. The profile selects these variables and runs the isolated project check. Other profiles continue to use the existing app configuration.
- The Phase 3 iOS JavaScript bundle exported successfully. Checks also verified that regular startup uses the existing variables and that the Phase 3 profile fails on missing or incorrect staging configuration.
- Expo returned zero linked Apple teams and zero iOS signing records for this project. An active Apple Developer team, signing credentials, a registered test iPhone and an APNs key are needed for the native test round. Payment and software distribution remain pending verification of the £0 route.

## Automated release regression tests — 2 December 2026

- Added `npm test` and integrated it into GitHub Checks. The suite covers exact fractional standings, regular and Phase 3 Supabase selection, failure when test settings are missing, production-project rejection, administrative-key rejection and Android Firebase configuration. Tests use synthetic inputs and make no network requests.
- All 10 tests passed with Node 22. Five read-only hosted checks also confirmed that guest fixture and leader access works and private rosters remain hidden.
- The Android build check now requires the Firebase setting to resolve to a file. Both a missing path and a directory fail in the preflight.
- CSF approval and an Apple Developer Program membership with signing configured remain prerequisites for the native iPhone round. No additional build or service was purchased.

## Windows PC test kit — 3 December 2026

- Added a double-click Windows launcher and a plain-English PC guide. The ZIP includes the Phase 3 source and the isolated project's publishable app settings. The launcher disables dotenv loading, selects the Phase 3 profile, validates the backend, and opens Expo Go over the local network.
- A clean dependency installation and launcher run produced a valid iOS Metro bundle using the test URL. The Windows batch file and physical iPhone scan still need to be exercised on the owner's devices.
- GitHub Desktop can pull the same launcher if the ZIP download is unavailable. The launcher prompts once for the isolated project's publishable key, verifies it against the test API, and saves it in a Git-ignored local file. The first-run prompt and later startup were verified on the local checkout.
- Start with guest fixtures, standings and roster privacy. Continue with controlled test accounts when the guest screen is working. Native push and signing remain a separate round.

## Owner iPhone test follow-up — 3 December 2026

- The owner reported that the guest checks and the other available Expo Go checks passed. Negative standings entry was partial because the iPhone's numeric keyboard did not offer a minus sign. The owner accepted that limitation, and decimal standings support remains in the candidate.
- The shared authentication scroll view now uses iOS keyboard insets to bring the active field above the keyboard. The owner passed the iPhone sign-in keyboard retest.
- The owner passed the iPhone deletion test with the disposable non-admin account. The earlier hosted deletion smoke test also passed.
- External confirmation and password-reset email require a configured sender. Signed-build push delivery remains a later check.

## Club navigation follow-up — 3 December 2026

- Join requests appear in Clubs for managers with approval permissions. The Clubs tab and affected club cards show a red dot while requests await review.
- Club announcements appear on Home with their existing audience, dismiss and delete controls. Announcement notification taps open Home and refresh announcements. Match availability alerts remain in Matches, with a shortcut from Home. The latest news preview appears on Home.
- The owner reported that Join Requests in Clubs, announcements on Home, and fixtures, results and availability alerts in Matches all passed on iPhone. Badge clearance and announcement dismissal were not reported separately. Check announcement notification taps in the signed-build round.

## Device push registration — 3 December 2026

- Five synthetic accounts on the test backend shared one Expo device token. The migration clears shared entries and adds a unique index so each token can have one owner. The app registers the device to the current signed-in account and attempts to release that exact token before signing out. The next successful registration repairs a binding if sign-out cleanup could not reach the server.
- Saving a notification preference updates only the signed-in profile and its local state, removing a full directory refresh.
- Local PostgreSQL checks passed for duplicate cleanup, token transfer, idempotence, guest and account boundaries, sign-out, compatibility with profile updates and service-role cleanup. The migration was applied to the isolated hosted test project. A rolled-back check there confirmed registration, transfer and release with zero duplicate bindings after the migration. Client checks covered sign-out during registration and when the cleanup request fails.
- Signed-build verification includes using two test accounts on one phone and checking who receives each alert. Push receipt polling remains open.

## Main branch integration — 3 December 2026

- Integrated the Phase 3 candidate at the owner's request after the reported Expo Go passes and successful [GitHub checks on the candidate](https://github.com/seventhreehub/seventhree-hub/actions/runs/47073473856). The signed Phase 3 test build and PC launcher use the isolated test project.
- The source integration leaves the public GitHub Pages privacy notice aligned with the live app. Publish the [draft Phase 3 wording](https://github.com/seventhreehub/seventhree-hub/blob/40f88fcaa2e96ea86a7c1e0ca22779d50c63cf69/docs/privacy.html) after the CSF review and once the scoped roster and availability rules are live.
- Before release, complete the signed-build and email checks, then coordinate the four Phase 3 migrations and `send-push` deployment. See the [live rollout order](OWNER_TODO.md#live-rollout).

## Store-readiness audit — 3 December 2026

- Reviewed the app’s feature areas and both stores’ requirements. A rollback-only test against the hosted Phase 3 project verified discussions, replies, reactions, marketplace permissions, reports, blocks, follows, club approval, fractional standings, news, availability, fixture scoring and suggestions. See the [feature audit](RELEASE_AUDIT.md) for existing iPhone evidence and the remaining signed-build checks.
- Added the web account-deletion page for Google Play and switched image selection to the system picker without full-library permission. Android prebuild generated removal entries for the broad storage and media permissions. Verify the final merged manifest and picker on real devices.
- Replaced the donation placeholder with an optional HTTPS link that opens externally. The owner accepts payouts to a personal account if supporters see SevenThree Hub and the payment flow keeps the owner’s personal details private. Brillay documents support for this setup in the UK. Verify the live supporter experience and store treatment before enabling the link.
- A read-only live inventory counted 18 fixtures and one other event. It recorded six accounts and test-labelled content leads for review. A pre-launch cleanup must preserve the full event snapshot and its scoresheet links. The [inventory query](supabase/audits/launch-inventory.sql) reports counts and a fixture fingerprint without modifying data.
- Store release remains pending. The audit identifies club-only photo access, incoming share links, moderation, signing, email delivery and native checks as open.

## Private club discussion photos — 3 December 2026

- Added a private bucket for club discussion photos. The app signs eligible photo paths for five minutes, batches requests per thread and clears discussion state when the account changes. Public discussion, marketplace and scoresheet uploads continue through their existing bucket.
- A database guard rejects new public or cross-club photo references on club posts. The isolated project has the new migration and the updated account-deletion function, which clears both photo buckets for the deleted account.
- Local permission checks and hosted upload and download tests passed. Approved members and global admins could open the file. Guests and another club’s member could not. A disposable-account test verified that deletion removed its login and both uploaded photos. One legacy live photo still needs the authorised transfer described in the [release audit](RELEASE_AUDIT.md#legacy-club-photo-transfer).
- The live fixture fingerprint matched the precheck. Device photo checks are part of the consolidated round.

## Release fixes integrated into main — 3 December 2026

- Integrated the store-readiness audit, public account-deletion instructions, system photo picker, support link configuration and private club discussion photos. The development snapshot passed regression tests, Expo validation and both mobile bundle exports. [GitHub checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/47111461733)
- The public privacy page adds a link to the account-deletion instructions. The private-photo migration, server deployment and legacy live file transfer remain part of the approved [live rollout](OWNER_TODO.md#live-rollout). The Windows PC launcher uses the isolated test project.

## Sharing, moderation and internal build preparation — 3 December 2026

- Expo Router now passes shared fixture, listing and discussion links to the correct screen after the app resolves the session. Restricted threads use the existing permission checks, and club thread shares omit the title and post preview. Device tests cover cold launch and repeated links.
- The report dialog offers direct blocking. Moderator takedowns require confirmation, and the isolated database migration resolves reports and records removals in one transaction. Local and hosted checks verified permission boundaries, successful removals, duplicate reports and dismissal.
- The isolated app opens the verified Brillay page. The owner reports Brillay confirmed the public payment name on receipts and statements. Store builds use the configured donation URL after review.
- Queued an internal Android APK using the existing signing credentials and isolated backend. The source passed a clean dependency install, all 17 regression tests, Expo Doctor and both platform bundle exports. The APK covers installation and shared-link checks before Firebase credentials are available. Native iPhone signing requires the Apple Developer team. [Internal Android build](https://expo.dev/accounts/seventhree-hub/projects/seventhree-hub/builds/b7ed1a49-3d33-4cf1-9023-a000ff586a29)
- The isolated project delivered signup and recovery emails through the SevenThree Gmail sender. The signup link returned to the Hub website, confirmed the synthetic account and enabled sign-in. The configured recovery template delivered the one-time code. The phone round covers entering the code and changing the password. Take the backup immediately before the live rollout.

## Live rollout preflight — 3 December 2026

- The owner approved the rollout and took responsibility for the in-app reports queue. An iPhone is available for the owner round. Android device testing remains pending; the Android internal build uses isolated test data.
- The live project is healthy. Its six Phase 3 migrations are pending, and its `send-push` and `delete-account` functions are active with JWT verification. The read-only inventory found 19 events, including 18 fixtures and one event with scoresheet links. Take and verify the secure backup immediately before any live backend changes. Preserve those event records and scoresheet references throughout rollout and the later cleanup.

## Known gaps and decisions
- Deleting an account deletes threads that person started, including others' replies.
- Removing a reported listing doesn't delete its photos from storage.
- No ban-user tool yet.
- The live backend still has publicly readable membership rows. The Phase 3 staging candidate scopes access before release.
- Supabase advisor: the two "public" views are intentionally security-definer; `is_admin`, `has_club_role`, `is_approved_club_member` must stay callable because database rules use them.
- The live legacy backend can resend an announcement within 15 minutes. The Phase 3 staging candidate claims each announcement once.
- App.js still contains most screen logic. Broader modularisation remains outside this Phase 3 batch.
