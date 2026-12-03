# Owner checklist for Phase 3

The Phase 3 source is on `main`, with the latest tested development snapshot on `phase3-security-reliability` at `510b427`. The pre-Phase 3 source baseline is `267738f`. Use the isolated test project until the live rollout. Keep access credentials out of messages and commits.

The [PC guide](PHASE3_PC_TEST.txt) and double-click launcher are available on `main` in GitHub Desktop. Start with guest browsing, then use synthetic accounts to verify the signed-in flows.

**iPhone passes recorded on 3 December 2026.** The sign-in keyboard, disposable account deletion, Join Requests in Clubs, announcements on Home, and fixtures, results and availability alerts in Matches all passed. Include any follow-up checks below in the next round for the affected features.

The [store-readiness audit](RELEASE_AUDIT.md) covers the rest of the app, independent fundraising options and the live test-data cleanup.

## One consolidated phone round

Run this round once the candidate app and server changes are both set up on an isolated Supabase test environment. Use Expo Go for supported app flows and a native development or standalone build for push, splash and Android appearance. Check iPhone and Android in the same round where devices are available.

| Check | What should happen |
| --- | --- |
| Guest and sign-in | Clubs, official club leader names, public fixtures, news, standings and marketplace listings load. Private roster rows, availability, announcements, contact details and marketplace comments stay hidden. Sign in, pull to refresh, leave the app idle for five minutes, then switch accounts. The new session shows its own data. |
| Member and scoped admin | Check an approved teammate, a pending applicant, a member in another club, a scoped club manager and a global admin. Approved teammates can see each other's club roles. Pending applications are visible to the applicant and authorised managers. The manager sees Join Requests in Clubs and a red dot on the tab and affected membership card. Approve or decline the last test request and check that the dot clears. Ordinary members cannot see others’ emails. |
| Announcements and availability | As a club leader, post a notice for one role. The intended audience sees it on Home and can dismiss it there. Double-tap Publish and check that one notice and at most one push were submitted. Open availability for the home and away clubs separately. Confirm the Home shortcut opens the alerts in Matches. Repeat for one club within 15 minutes. The two clubs can receive separate alerts, and the repeat is suppressed. Confirm Going and Not Going with test members on both teams. Each sees the relevant same-team replies. Ordinary members cannot send club alerts. |
| Standings and fixtures | With a test team, add 2.5 points, apply a quick points adjustment and check the fraction, ranking and saved value after restarting. Automated checks cover negative points. Played rejects fractions. Points reject more than three decimal places. Check a scoped standings admin can edit only the assigned league. Confirm existing whole-number rows, fixture editing, scoring and follows still work. |
| Native notification delivery | Receive an announcement, availability alert, result alert, targeted news alert and seller comment alert on opted-in test accounts only. Test one tap with the app open and each route from a fully closed app. An announcement tap opens Home. On one signed-build phone, sign out of the first test account and then sign in as a second test account. Send a targeted test alert to each account and confirm that only the currently signed-in account receives its alert. Confirm that settings and blocks suppress relevant alerts and private text stays off the lock screen. Verify local match reminders separately. |
| Discussion photos | Use synthetic accounts to attach a photo to a club thread and to a reply. Check it opens for an approved teammate and disappears after switching to a guest or account outside the club. Pull to refresh in a thread to renew its photo links. Confirm public discussion photos, marketplace photos and scoresheets still display. |
| Shared links and moderation | From the installed test app, share a fixture, a listing and a discussion, then open each link with the app running and closed. Check that a guest cannot open a club-only thread and that switching accounts respects blocked members. Use the report dialog to block without filing a report. In Moderation, review a report, confirm removal and check the original content is gone. |
| Native appearance and launch | Check splash, Android icon masks, Light/Dark/System and glass fallback. On throwaway accounts verify confirmation, reset-code delivery and password change after the email sender is configured. Verify privacy and terms links from the app and release listing. |

Record pass, fail or skipped for each row, with device, build and branch commit. Capture the screen or exact message for failures. Test only with accounts and recipients you control.

## Internal build setup

The `phase3-test` EAS profile creates an internal standalone build with its JavaScript bundled, so the phone can open it away from a computer. The profile sets the isolated project reference and uses `EXPO_PUBLIC_PHASE3_SUPABASE_URL` and `EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY` in the EAS `preview` environment. The build check rejects the live project, a mismatched URL or an administrative key.

- iPhone installation requires access to the existing Expo project, Apple signing and a device registered for internal distribution.
- Android push requires `GOOGLE_SERVICES_JSON` as an EAS file variable and separate FCM v1 credentials in Expo.
- The `phase3-android-smoke` profile makes a signed Android APK with the same isolated backend for testing installation, screens and shared links before Firebase is configured. Use the full `phase3-test` profile for the Android push test.
- Build account credentials, Apple signing and push keys belong in their provider credential stores.

## Release decisions and access

- **Email setup.** Start with `seventhreehub@gmail.com` in the isolated test project. Enable Google 2-Step Verification and create a dedicated App Password. In Supabase SMTP Settings, enter `smtp.gmail.com`, port `587`, the Gmail address as both username and sender, and `SevenThree Hub` as the sender name. Enter the App Password directly in Supabase. [Google App Passwords](https://support.google.com/accounts/answer/185833) · [Isolated SMTP settings](https://supabase.com/dashboard/project/djinsuxoqmbuxorfiqzd/auth/smtp)
- **Email verification.** Once SMTP is connected, set the test project Site URL to `https://seventhreehub.github.io/seventhree-hub/` so the confirmation link returns to the Hub website. Enable **Confirm email** and use `{{ .ConfirmationURL }}` in the confirmation email and `<p>Your SevenThree Hub reset code is <strong>{{ .Token }}</strong></p>` in the reset email. Sign up with a controlled test inbox and verify confirmation, then reset its password using the code in the app. Review Gmail's sending limits before configuring the live project. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Gmail sending limits](https://support.google.com/mail/answer/22839)
- **Moderation coverage.** Assign a SevenThree admin or moderator to check **More → Moderation** or **Global Admin → Reports**, review flagged posts and listings, and act on abuse. Agree who covers the queue when that person is away. Check the content-filtering process before submitting to the stores.
- **Legal review.** Ask the Cycle Speedway Federation to verify the data-controller name, safeguarding wording, contact address and updated roster privacy. The published pages are already reachable. [Privacy notice](https://seventhreehub.github.io/seventhree-hub/privacy.html) · [Terms](https://seventhreehub.github.io/seventhree-hub/terms.html)
- **Distribution.** Keep development at £0. Verify Apple nonprofit fee-waiver eligibility and Google Play registration costs before creating any paid account. Confirm a release approach that handles the Supabase Free project inactivity pause. Android icon assets are already configured. Physical appearance and native system-theme support still need verification.

## Live rollout

1. Confirm the CSF's approval and complete the remaining checks with the signed test build and a configured email sender.
2. Compare the live migration history, policies and function versions with the tested baseline. Schedule the rollout with the owner and take the backup immediately before applying the first live change.
3. Apply the Phase 3 migrations in version order and deploy the candidate `send-push` and `delete-account` with JWT verification enabled. Check guest and signed-in access, club permissions and notification delivery against the upgraded backend.
4. Complete the approved [legacy club photo transfer](RELEASE_AUDIT.md#legacy-club-photo-transfer). Confirm the original public URL is inaccessible and the event and scoresheet inventory is intact.
5. Publish the reviewed privacy notice once the live backend reflects it. Distribute the approved app build after the live checks pass.
