# Signed device acceptance for draft PR 23

Use the existing EAS `phase3-test` internal profile for iOS and Android. The preflight and app both require Phase 3 Test (`djinsuxoqmbuxorfiqzd`) and its publishable key. Use the EAS `preview` environment with the Phase 3 URL and publishable key. The app uses `com.seventhreehub.app` on both platforms. Record the PR head, application version and EAS build identifiers with the results.

## Before building

- Confirm Apple Developer Programme enrolment, the iOS signing team and registered internal test devices. Confirm Android signing access and a test device. Reserve fresh build identifiers before any store upload.
- Confirm the candidate schema and JWT-verified reviewed-media and delete-account-media functions in Phase 3. Restore the isolated test roster by explicitly admitting synthetic adults for this round. Keep junior enrolment off.
- Confirm the Phase 3 mail sender and confirmation destination. Use an invited address you control. Confirm and sign in manually if the confirmation link opens a browser. Test the actual link before promising an in-app return.
- For Android push, provide the Phase 3 `GOOGLE_SERVICES_JSON` EAS file and matching FCM v1 credentials. For iOS push, confirm APNs credentials and entitlements. The existing `phase3-android-smoke` profile can verify installation without Firebase.
- The candidate's acceptance path stops before external push transport. Test token registration and recipient selection there first. Remote delivery needs a separately authorised isolated run with transport enabled and a synthetic device allowlist.
- Confirm final beta cohort, store disclosures, approved embedding settings and publishing credentials separately. Use the internal profile for this acceptance round.

## Device checks

| Area | Verify on signed iOS and Android |
| --- | --- |
| Authentication | Launch against Phase 3. Try a closed or uninvited signup and verify the generic unavailable message. Use an adult invitation, check the confirmation email and destination, confirm, then sign in. Check unconfirmed sign-in and password reset. |
| Account restrictions | With the same account open twice, have an authorised operator suspend it. Resume both sessions and check protected data and reviewed photos cease loading. Reinstate the account and sign in again. Repeat after an age classification correction and after deleting a disposable test account. |
| Photo permissions | Deny library permission, cancel the picker, then submit synthetic thread, reply, listing and profile photos. Verify the correct owner, review queue, approved audience, blocked and unrelated accounts, and withdrawal after reopening. Verify authorised legacy attachments still display separately. |
| Official attachments | Open a synthetic completed match, choose Update Score / Report and add a scoresheet draft. Check legibility in the large viewer, draft privacy, publication after the result, same-fixture replacement, withdrawal and denial for another club's manager and a delegated scorekeeper. On a second account confirm only the approved images appear. |
| Deletion retry and retention | With synthetic test data, check a paused delete can resume from Retry account deletion. Verify the user's personal images are gone, their fixture and result survive, and previously published official images from that uploader await privacy review before republication. |
| Notifications | Verify permission and preference changes plus synthetic recipient selection. In the separately authorised delivery run, send one notification and check receipt, deduplication, foreground handling and an authorised deep link from a closed app. |
| Moderation | File a synthetic club report. Check relevant secretary access, safe previews and denied cross-club access. Escalate it using the simulated safeguarding roster. Verify the ordinary queue and history lose access. Check a previous reviewer cannot decide an appeal and a revoked session cannot load case content. Report a synthetic official photo and verify the image is held while the result remains visible. |
| Match Centre and scoring | Use two authorised devices and the [Match Centre checklist](MATCH_CENTRE_RELIABILITY.md). Cover lost save responses, stale drafts, reconnection, closure, role revocation, official publication and standings. Run the [offline scoring checks](OFFLINE_SCORING.md) on iOS and Android. |
| Embedded video | With each approved provider enabled in isolation, verify tap-to-load, fullscreen, audio, close-button reachability, unavailable content and the external fallback. Test signed-out YouTube on a handset because the emulator requested human verification. |

Capture results by platform, OS and candidate build. Keep account identifiers, email codes, credentials and device tokens out of screenshots and logs.
