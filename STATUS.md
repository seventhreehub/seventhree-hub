# STATUS (last updated 2 Dec 2026 by ChatGPT)

## Current position
- Phase 0 changes (privacy, safety, push, account deletion) are live on Supabase and in GitHub.
- **Owner iPhone testing on 2 Dec 2026: 13 tests passed, 1 partial (password recovery email link points to localhost). Request-loop fix: 6/6 owner regression tests passed; automated checks passed; API logs show a substantial reduction in requests. Not launch-ready.**
- Dependencies (commit 3d5e633): expo ~58.1.0, expo-notifications ~58.1.10, expo-splash-screen ~58.0.15 added.
- Automated checks (GitHub Actions, 1 Dec 2026): Expo Doctor 20/20; `expo install --check` was up to date in the earlier dependency run; Android export passed; iPhone export passed.
- Security update (commit cd7cbcd): cross-spawn updated from 7.0.6 to 7.1.2 in package-lock.json only; package.json unchanged.
- Security audit: 3 moderate minimatch findings remain; the critical cross-spawn finding is resolved.

## What the automated checks prove, and don't
Prove: the code bundles for both platforms, imports and images resolve, config and package versions are valid, Hermes accepted the code.
Don't prove: the app runs correctly; sign-in, database rules, server functions, push, layout, splash or icons on a real phone.

## Open security audit findings
- cross-spawn 7.1.2: updated to a patched version (patched from 7.1.0); the critical GHSA-ghv9-86vm-4v8m finding is no longer reported.
- minimatch 10.2.6, 3 moderate findings (GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4, counted through the Expo dependency tree): potential denial of service via globparts amplification and an escape-output mismatch. Build-time tool; Expo intentionally stays on v10 (patched is v11). Decision: leave, re-check when Expo updates.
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
- Claude reported approximately 265,000 Supabase requests in 24 hours. Confirmed in code: startup effect depended on clubs while updating clubs.
- Separate auth subscription, identity-based data loading and notification listener. Avoid re-registering push tokens on every club update or token refresh. Remove duplicate signup loading.
- Guard account-specific startup results against a changed auth identity; clear cached profile, membership and admin data on identity changes.
- Supabase URL guard normalises a trailing /rest/v1 and validates the project base URL and required environment values.
- Owner confirmed all six regression tests passed: guest clubs/fixtures, sign-in/profile/memberships, five minutes idle, pull-to-refresh, sign-out/back in, and News & Notices/My Clubs.
- Commit 6dc9da19910e83025d4d93724cc7039527308063; Checks run 46889671861: npm ci successful, Expo Doctor 20/20, SDK dependencies up to date, Android export 746 modules, iOS export 738 modules. Actual logs inspected.
- Supabase edge_logs (2 Dec GMT): 18,758 requests at 12:43, 12,800 at 12:44, 13,282 at 12:48, 6,485 at 12:49; after fix 246 at 13:18, 52 at 13:19, 12 at 13:20. Since 13:16:45, query returned 313 gateway requests including 14 clubs, 33 user_roles, 18 profile PATCH requests (not necessarily all push-token updates). Strong evidence of loop resolution; latest minute may be incomplete and comparison is not a controlled benchmark. Continue observing normal usage.
- New sign-up, reminder delivery and remote push not independently retested in this six-test round; remote push requires a development/standalone build. No database changes in this task.
- Owner has authorised ChatGPT to take over development from Claude. Approved backlog: SMTP/reset/confirmation; public marketplace listings with protected member-only comments/contact details and seller alerts; dismiss suggestions without deleting; secretary/global-admin member removal with reapplication; scoped local grants and league creation. CSF approval for updated marketplace privacy wording reported by owner. Implement and test in controlled changes.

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
- Explicit confirmation before deletion; owner-only app controls and seller_id-filtered database queries. Listing deletion cascades to comments and private contact row under existing foreign keys. No direct data deletion performed by ChatGPT. Removed photos are no longer shown by the listing but stored image files are not purged; storage cleanup remains outstanding.
- Owner confirmed all nine tests passed: edit/cancel, photo retention/add/remove, private contact/comment retention, marking sold/relisting, deletion confirmation/cancel, guest and other-member restrictions and actual test listing deletion. Checks run 46894737579: Expo Doctor 20/20, dependencies up to date, Android/iOS exports passed; detailed logs inspected. No schema or function changes in seller management update.

## Seller comment alerts (2 Dec 2026; app and server processing verified)
- Applied migration 20261202134912_marketplace_comment_push_deduplication: server-only claim table, primary key per comment, RLS on, no anonymous/authenticated privileges; service_role INSERT only and SELECT user_blocks. Verified privileges.
- Updated listing_comment path to require a specific recent comment by authenticated caller, notify only the seller, suppress self alerts and either-direction blocked users, respect notify_marketplace, claim once atomically before transport. Generic lock-screen text contains no comment text or author details. No automatic retries; delivery is best effort.
- App invokes push after successful comment insertion; separate Marketplace Alerts settings toggle. Notification tap while app is running opens the seller's own listing after ownership check. Cold-start notification routing and actual remote delivery still require native development/standalone testing; Expo Go cannot prove delivery.
- Owner confirmed all six phone tests passed (Marketplace Alerts toggle, persistence, re-enable, another member's comment and seller's own comment). GitHub Checks 46895776455: Expo Doctor 20/20, dependencies up to date, Android export 746 modules, iOS export 738 modules; actual logs inspected.
- Live Supabase verification since 13:49:12 GMT: two comments (one by another member and one by seller); one processing claim for the other-member comment and zero self-comment claims; one send-push POST returned HTTP 200 at 13:52:54 GMT. This proves the observed server request and claim, not Expo acceptance or handset delivery. Duplicate replay and blocked-user suppression have not been independently exercised. Native build delivery and cold-start routing remain release tests.
- Existing other notification paths intentionally unchanged. No real-user test pushes initiated by ChatGPT.

## Suggestion dismissal (2 Dec 2026; dismissal tests and database retention verified)
- Existing public.app_suggestions already has open/dismissed status, dismissal timestamp and actor columns. Confirmed live RLS requires global admin for SELECT/UPDATE, guests cannot SELECT, authenticated users have column-level update grants for status/dismissal metadata but not message or delete. Existing submission policy retained. One open suggestion before this update.
- Global Admin suggestion card always visible, defaults to Open; Dismissed tab, refresh, status-filtered 20-record pages, loading/empty/error states, confirmation before dismissal, original record preserved, records dismissing user and timestamp, best-effort separate audit log. Added 2,000-character UI submission limit matching existing database constraint.
- Owner can review retained records in Supabase Table Editor → public.app_suggestions, filter status=dismissed, or in the app Dismissed tab. No live suggestions dismissed by ChatGPT; no database migration needed.
- Owner reported six passed tests: Open view, cancellation, dismissal, Dismissed view, persistence after reopening and ordinary member restriction. New suggestion submission was untested in this round; retain as a regression test (including 2,000-character limit). Guest restriction not independently exercised in this round. GitHub Checks 46896959400: npm ci, Expo Doctor 20/20, dependency compatibility, Android export 746 modules and iOS export 738 modules passed; detailed logs inspected.
- Live database verification: two suggestions (one open and one dismissed); both retain non-empty messages; dismissed record retains timestamp and actor; one dismissal audit entry. No database records modified by ChatGPT during verification. Review broader admin-role integrity and public insert policy as part of permissions hardening.

## Major batch A: membership, fixture editing, searchable picks, collapsed months (pending tests)
- Club secretary/global-admin Remove Member confirmation uses existing audited remove_club_member RPC. Normal managers see no remove button; secretary/admin removal restrictions retained. Reapplication via existing join flow. No memberships removed by ChatGPT.
- Full match metadata editor for global admins and host club leaders; keeps score/report/scorekeeper/sold-independent data untouched, host club fixed for non-global editors, selected clubs/competition/date/time/venue editable. Existing RLS remains; direct API field-level fixture restrictions still require security hardening. Scorekeeper-only users do not get metadata editor.
- Reusable searchable picker for clubs and competitions; host first. Upcoming months collapsed by default. Past matches grouping and other picker areas remain to extend.
- Await automated checks and consolidated owner tests. Remaining: dynamic leagues, local-admin UI/scope hardening, targeted news audience enforcement and push review.

## Major batch B: league catalogue and selection improvements (pending tests)
- Read live leagues table with standings fetch; global admins create league/competition with name, grouping, region, optional standings. New leagues appear in fixture pickers, league standings (if enabled), Match Centre category filters. Retain historical/static options for compatibility.
- Searchable league and region standings selectors, Match Centre category selector and global-admin club assignment picker. No live league records created by ChatGPT.
- Grant management, scoped authority and targeted news still require implementation/verification; existing name-based scope is not treated as complete.

## Major batch C: scoped Local Admin controls (pending tests)
- Recovered applied 20261202140821_scoped_admin_and_fixture_guards migration into source. Added grant/revoke controls, stable league IDs, per-feature club controls, scoped fixture/standings actions, moderation view, global-only news/moderation grants, and no legacy blanket regional access. No live grants assigned by ChatGPT. Existing server permissions and app role boundaries need regression tests. No member emails in Local Admin view. Scope choices restricted to supported feature scopes. League creation global admin only at present. Targeted news remains to add.

## Major batch D: targeted News & Notices (pending tests)
- Applied 20261202141550_targeted_news_visibility_and_push. Existing news public; new posts target public, all registered members, selected approved clubs, selected roles or selected users. Author/global admin review access retained. Database RLS enforces private visibility; push tokens resolved by server-only RPC, one claim per post. Verified anon/authenticated cannot execute token lookup or insert claim; service role can. Audience criteria based on current membership/roles, not a fixed recipient snapshot. Multiple selections within one audience type; no combined club+role intersections.
- App composer adds searchable audience/recipient pickers; private posts cleared on identity change and guarded by request revision. Push requires global send_notifications plus post_news (global admin implicit); push request exact news ID, generic lock-screen content. Existing public news retained. Push delivery and cross-account visibility require tests. No real notices or test pushes posted by ChatGPT.
- send-push source updated with stable league grant IDs and approved global admin rows; no scorekeeper/creator-only event push authority. Deploy and verify source before testing.
- Major batch C detailed checks 46900369126: Expo Doctor 20/20, dependencies compatible, Android and iOS bundles exported.

## Major batch E: final UI and access checks (pending tests)
- Past matches now also grouped in collapsed months; searchable sign-up club picker, archive season, news category, marketplace condition. Photo carousels retained; short role chips retained where useful. News refresh and navigation reload; guarded standings/score actions and club admin access. League creation enabled for global/region standings grants, server rules still authoritative.
- Major consolidated phone regression tests outstanding; native push delivery, SMTP/confirmation, wider security review and all-role access tests remain release gates. No test membership/grant/league/news records created by ChatGPT in this commit.

## Major batch F: targeted news and scoped grant database verification
- First isolated rollback test found a real guest news failure: public RLS policy referenced profiles, which anon cannot read. Applied separate guest-only public visibility policy via 20261202142128_separate_guest_news_policy; authenticated policy retains full audience logic. Did not grant anonymous profile access.
- Reran rollback-only SQL assertions successfully: guest sees public only; selected member sees public/members/individual/club plus applicable role; outsider cannot see individual/club notices and role eligibility checked; global admin sees all. Temporary stable-ID league fixture grant works only for the granted league/permission, local admin cannot see emails or suggestions, cannot revoke grant, outsider cannot see grant, global admin can revoke and authority disappears immediately. Temporary rows rolled back; counts verified zero news/grants/claims. No pushes sent.
- Deployed send-push v6 ACTIVE, JWT verification on, exact GitHub source match. Native push delivery and phone-based audience testing outstanding.
- Latest app source 5a884c4; combined build run 46901289596. No application code changes in this migration-record commit.

## Major update consolidated owner tests and standings correction (2 Dec 2026)
- Owner reports 21/26 passed, 1 failed (test 14 add/amend standings for new league), 4 untested (9 scoped fixture operation, 11 local admin privacy, 18 scorekeeper/ordinary member fixture restrictions, 20 selector regression). New suggestion submission passed, superseding earlier untested status. All five news audience/notification UI tests plus public notice visibility passed by owner report.
- Verified detailed checks 46901836637: Expo Doctor 20/20, dependencies compatible, Android 746 modules/iOS 738 modules exported. Live records: Test League created 14:29:02 GMT National with standings enabled; zero standing rows. Nine retrieved standings gateway requests, none POST/PATCH. Three suggestions (all dismissed), one remove_member audit, one create_league, one create_match, one edit_fixture, three post_news and three delete_news audits in test window. No current news or grants; cannot independently verify every reported post/grant from current records. No cleanup performed by ChatGPT.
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

## Known gaps and decisions
- Deleting an account deletes threads that person started, including others' replies.
- Removing a reported listing doesn't delete its photos from storage.
- No ban-user tool yet.
- Membership records (`user_roles`) are readable by anyone including guests; decide if acceptable.
- Supabase advisor: the two "public" views are intentionally security-definer; `is_admin`, `has_club_role`, `is_approved_club_member` must stay callable because database rules use them.
- Announcements re-send if the button is pressed twice within 15 minutes.
- Not started: splitting up App.js (Phase 1) and new features (Phase 2).