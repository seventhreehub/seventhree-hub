# Owner decisions · controlled beta

## Current decision list · 22 December 2026

For the consolidated 1.0.0 baseline (`1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29))), the remaining sequence is:

- Confirm Apple and Android developer signing and both testing distribution routes. No paid commitment is authorised.
- Review [My Hub privacy and retention](release/MY_HUB_PRIVACY_REVIEW.md), controller/publisher, moderation cover and safeguarding approvals.
- Complete [signed-device acceptance](release/SIGNED_DEVICE_ACCEPTANCE.md) against the exact consolidated application revision in Phase 3. Do not repeat earlier accepted rounds wholesale.
- Verify hosted recovery and controlled cutover, then review the store listing and external adult invitation gate.
- Decide whether optional native live-score delivery is ready separately from the base app. Website development is paused.

The historical 13 December evidence and action details below remain available; the previous counts and named drafts are not today's release baseline.

1.0.0 • Approve the [proposed privacy and retention policy](release/MY_HUB_PRIVACY_REVIEW.md), confirm signing, complete the consolidated Phase 3 device round and decide on controlled production beta separately. Leave both native score channels disabled until individually approved.

## Android acceptance update · 13 December 2026

Android emulator acceptance (13 Dec 2026): 35/35 on application baseline `0cf2fb7` (#21), QA commit `a0ce1030beca8baf0d27179bc98006980aa89d96`; [Android CI](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090004) and [Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090041) both independently confirmed successful. Owner handover reports 11 guest, 6 sign-in, 6 sign-out, 7 member and 5 role checks; 72 regression, 20 Expo Doctor, 6 deletion checks. Emulator is not physical-device acceptance. #23 matching schema rollback rehearsal reported passed, not persistently applied; native #23 acceptance remains open. Investigate private image removal latency; physical YouTube signed-out playback, Instagram close overlap, fullscreen/audio, camera/picker, signed builds and approved push remain open. Retain QA infrastructure after review, monitor free quota, remove temporary QA secret and rotate credentials after use (removal unconfirmed). Offline access and desktop Administration Centre deferred. External beta is genuine production soft launch with invited adults, not fictional data; junior activation separately gated. Owner privacy #21 19/19 already closed.


**19/19 passed. No phone action today.** All eleven product decisions recorded. [Implementation](release/CONTROLLED_BETA.md) · [Evidence](release/CONTROLLED_EVIDENCE.md).

1. Confirm controller and publisher identity, CSF role, Apple membership or fee waiver, Play access, Android volunteer and zero-cost signing capacity. No spending.
2. Identify the second trusted adult moderator, independent safeguarding contact, coverage and appeal route. Obtain specialist scope review for UK and Australia, transfers, age assurance and retention before invitations. Keep unresolved jurisdictions closed.
3. Later, select 5–10 trusted adults for genuine production use. No names or passwords needed now. Only after technical gates pass, separately approve staging acceptance, merge, backup, production cutover, signing, delivery tests, invitations and distribution. Junior activation remains separate.

## Historical instructions only

Earlier tasks below are archived. Do not execute old rollout instructions or repeat historical tests.

The first Phase 3 source accepted on iPhone was `034c49a`. The development branch is `phase3-security-reliability`. Use the isolated test project for device testing. Keep access credentials out of messages and commits. Record schema changes in `supabase/migrations/` and verify them in isolation before any approved live rollout.

The [PC guide](PHASE3_PC_TEST.txt) and double-click launcher are available on `main` in GitHub Desktop. Check the **Changes** tab on the PC before pulling. Start with guest browsing, then use synthetic accounts to verify the signed-in flows.

**iPhone passes recorded on 3 December 2026.** The sign-in keyboard, disposable account deletion, Join Requests in Clubs, announcements on Home, and fixtures, results and availability alerts in Matches all passed. Include any follow-up checks below in the next round for the affected features.

**Isolated Expo Go round complete.** The owner passed guest access, signup confirmation, password reset and the signed-in screen checks, and deleted the disposable account. Hotmail delivered the signup email to Junk. Signed builds, native push and live-only checks have their own verification steps.

The [store-readiness audit](RELEASE_AUDIT.md) covers the rest of the app, independent fundraising options and the live test-data cleanup.

## International mobile acceptance

Use the [consolidated international device round](MOBILE_CHAMPIONSHIPS.md#consolidated-device-acceptance) after PR integration. Confirm Australian organisers, current national/state rules, active clubs and the 2027 calendar before publishing data. Review the permission set before nominating an Australian administrator. Review content reuse, safeguarding and store declarations before activating embeds or public championship data.

## One consolidated phone round

Run this round against the isolated Supabase test environment. Use Expo Go for supported app flows and a native development or standalone build for push, splash and Android appearance. The owner has an iPhone. Record the Android device checks as pending until a device is available.

| Check | What should happen |
| --- | --- |
| Guest and sign-in | Clubs, official club leader names, public fixtures, news, standings and marketplace listings load. Private roster rows, availability, announcements, contact details and marketplace comments stay hidden. Sign in, pull to refresh, leave the app idle for five minutes, then switch accounts. The new session shows its own data. |
| Member and scoped admin | Check an approved teammate, a pending applicant, a member in another club, a scoped club manager and a global admin. Approved teammates can see each other's club roles. Pending applications are visible to the applicant and authorised managers. The manager sees Join Requests in Clubs and a red dot on the tab and affected membership card. Approve or decline the last test request and check that the dot clears. Ordinary members cannot see others’ emails. |
| Announcements and availability | As a club leader, post a notice for one role. The intended audience sees it on Home and can dismiss it there. Double-tap Publish and check that one notice and at most one push were submitted. Open availability for the home and away clubs separately. Confirm the Home shortcut opens the alerts in Matches. Repeat for one club within 15 minutes. The two clubs can receive separate alerts, and the repeat is suppressed. Confirm Going and Not Going with test members on both teams. Each sees the relevant same-team replies. Ordinary members cannot send club alerts. |
| Standings and fixtures | With a test team, add 2.5 points, apply a quick points adjustment and check the fraction, ranking and saved value after restarting. Automated checks cover negative points. Played rejects fractions. Points reject more than three decimal places. Check a scoped standings admin can edit only the assigned league. Confirm existing whole-number rows, fixture editing, scoring and follows still work. |
| Native notification delivery | Receive an announcement, availability alert, result alert, targeted news alert and seller comment alert on opted-in test accounts only. Test one tap with the app open and each route from a fully closed app. An announcement tap opens Home. On one signed-build phone, sign out of the first test account and then sign in as a second test account. Send a targeted test alert to each account and confirm that only the currently signed-in account receives its alert. Confirm that settings and blocks suppress relevant alerts and private text stays off the lock screen. Verify local match reminders separately. |
| Discussion photos | Use synthetic accounts to attach a photo to a club thread and to a reply. Check it opens for an approved teammate and disappears after switching to a guest or account outside the club. Pull to refresh in a thread to renew its photo links. Confirm public discussion photos, marketplace photos and fixture attachments (match photos and scoresheets) still display. |
| Shared links and moderation | From the installed test app, share a fixture, a listing and a discussion, then open each link with the app running and closed. Check that a guest cannot open a club-only thread and that switching accounts respects blocked members. Use the report dialog to block without filing a report. In Moderation, review a report, confirm removal and check the original content is gone. |
| Native appearance and launch | Check splash, Android icon masks, Light/Dark/System and glass fallback. On throwaway accounts verify confirmation, reset-code delivery and password change after the email sender is configured. Verify privacy and terms links from the app and release listing. |
| Live logos, fixtures and account access | The owner passed the live Expo Go check for club logos, fixtures and account access. The six attachments on Northern Fours – Round 6 are match photos and were checked in the app. |

Record pass, fail or skipped for each row, with device, build and branch commit. Capture the screen or exact message for failures. Test only with accounts and recipients you control.

## Internal build setup

The `phase3-test` EAS profile creates an internal standalone build with its JavaScript bundled, so the phone can open it away from a computer. The profile sets the isolated project reference and uses `EXPO_PUBLIC_PHASE3_SUPABASE_URL` and `EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY` in the EAS `preview` environment. The build check rejects the live project, a mismatched URL or an administrative key.

- iPhone installation requires access to the existing Expo project, Apple signing and a device registered for internal distribution.
- A free Apple account can sign a local test build on the owner's iPhone through Xcode on a Mac. The provisioning profile expires after seven days. TestFlight and iPhone remote push require Apple Developer Program membership. [Apple developer accounts](https://developer.apple.com/help/account/basics/about-your-developer-account/) · [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- Android push requires `GOOGLE_SERVICES_JSON` as an EAS file variable and separate FCM v1 credentials in Expo.
- The `phase3-android-smoke` profile makes a signed Android APK with the same isolated backend for testing installation, screens and shared links before Firebase is configured. Use the full `phase3-test` profile for the Android push test.
- The first Android installation candidate uses the source that passed the clean install, regression tests, Expo Doctor and both bundle exports. [Internal Android build](https://expo.dev/accounts/seventhree-hub/projects/seventhree-hub/builds/b7ed1a49-3d33-4cf1-9023-a000ff586a29)
- Build account credentials, Apple signing and push keys belong in their provider credential stores.

## Release decisions and access

- **Email setup.** The isolated test project sends as `SevenThree Hub <seventhreehub@gmail.com>` through `smtp.gmail.com` on port `587`. Keep the dedicated Google App Password in Supabase. Both the confirmation message and the recovery message reached the controlled Gmail inbox. [Isolated SMTP settings](https://supabase.com/dashboard/project/djinsuxoqmbuxorfiqzd/auth/smtp)
- **Email verification.** Live signup requires email confirmation. The live signup link confirmed a disposable account and returned to `https://seventhreehub.github.io/seventhree-hub/`. Sign-in was denied before confirmation and succeeded afterwards. The live reset email delivered the one-time code using `{{ .Token }}`. The owner completed the password-change flow on the isolated iPhone app. Review Gmail's sending limits ahead of public registration. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Gmail sending limits](https://support.google.com/mail/answer/22839)
- **Moderation coverage.** The SevenThree Hub owner handles reports in the navigation menu (**Open all sections → Moderation**) or **Global Admin → Moderation**, including decisions on removals and dismissals. Confirm coverage when the owner is away and review the content-filtering process before store submission.
- **Legal review.** Ask the Cycle Speedway Federation to verify the data-controller name, safeguarding wording, contact address and updated roster privacy. The published pages are already reachable. [Privacy notice](https://seventhreehub.github.io/seventhree-hub/privacy.html) · [Terms](https://seventhreehub.github.io/seventhree-hub/terms.html)
- **Distribution.** Keep development at £0. Verify Apple nonprofit fee-waiver eligibility and Google Play registration costs before creating any paid account. Confirm a release approach that handles the Supabase Free project inactivity pause. Android icon assets are already configured. Physical appearance and native system-theme support still need verification.

## Live rollout

1. Compare the live migration history, policies and function versions with the tested baseline. The owner approved the backend rollout and verified a private archive on 3 December 2026. Record the event, fixture attachment and logo inventories immediately before applying changes. If recovery requires the archive, preserve or reapply the 19 newer logo assignments from the captured mapping and the retained PNGs.
2. **Complete.** The six Phase 3 migrations were applied in order. `send-push` v8 and `delete-account` v2 are active with JWT verification. Read-only guest and signed-in access checks passed. Real notification delivery is part of the phone round.
3. **Inventory verified.** All events, fixture attachment references, 19 logo assignments and both existing Storage buckets matched the pre-rollout checks. Preserve all nine existing objects in `discussion-photos`. Review a separate [legacy club photo transfer](RELEASE_AUDIT.md#legacy-club-photo-transfer) that respects this retention instruction before changing access to the original file.
4. **Live email verified.** Confirmed signup and recovery-code delivery through SevenThree Gmail. Obtain the CSF's review of the privacy wording before publishing it.
5. Complete the consolidated phone checks and signed push checks, then distribute the approved app build. Review the exact cleanup list before removing any live test accounts or test posts.

Set `SEVENTHREE_PHASE3_LIVE_READY=1` in the EAS **production** environment only after completing the live backend rollout and verifying the release checks. The build check blocks the production profile and any EAS profile targeting the live project until that environment setting is present. The PC launcher and Phase 3 internal profiles use the isolated test project.
