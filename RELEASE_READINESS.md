# External beta readiness

## Current launch gates · 22 December 2026

The consolidated development baseline is `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)). [post-merge Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/50871494904) passed; the development handover records 124/124 regressions and Expo Doctor 20/20. No public release has taken place.

1. Confirm Apple Developer Programme and Android signing/testing distribution routes.
2. Approve the [privacy and retention proposal](release/MY_HUB_PRIVACY_REVIEW.md), controller/publisher arrangements and safeguarding/moderation coverage. Do not activate junior accounts.
3. Complete the [single signed-device acceptance round](release/SIGNED_DEVICE_ACCEPTANCE.md) on the consolidated candidate in isolated Phase 3, including offline recovery, My Hub, access revocation, email and native-only checks. Prior Expo Go and emulator results are not this evidence.
4. Finish [store compliance review](release/STORE.md), hosted database, Auth, Storage and function recovery verification, and obtain separate [cutover approval](release/CUTOVER.md).
5. Open only an approved, invitation-only adult external beta on the real app and real data after both testing routes and eligibility/privacy gates are cleared. Recruitment remains closed until then.
6. Review beta findings and obtain explicit approval for public release. Native live score delivery is separately gated, optional and not a reason to delay the base app.

[Current project status](STATUS.md) and [owner decisions](OWNER_TODO.md) are the working reference. No rollout, spending, external invitation, website change or store submission is authorised here.

## Historical readiness review · 12 December

The remaining sections record the earlier frozen owner-acceptance baseline and related work, not new instructions to run on 1.0.0.

[Current release materials](release/README.md) include two isolated privacy fixes, candidate verification and outstanding gates. The statements below describe the accepted baseline. The Sites v9 source has since been inspected. Separate deployments remain unverified.

**Feature freeze. Owner acceptance closed. External distribution on hold.** [Evidence](OWNER_SIGNOFF_2026-12-12.md) · [Consolidated owner actions](OWNER_TODO.md). No repeat of the full owner round. Restrict further changes to release-critical issues and the agreed release scope.

## 1 · Preserve the candidate and close safety gaps

**Completed without release actions**

- Verified draft #19 head a708b0dd and [successful GitHub checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/49031498851). The accepted revision remains unchanged. The earlier iOS and Android bundle exports, 20/20 Doctor and seven rollback suites are recorded in the [QA matrix](ROUND_3_CLOSURE.md).
- Repeated the 69 Node tests on an archive of the accepted commit. All passed. TypeScript no-emit syntax/integration check produced no diagnostics. Scoped lint returned zero errors and four existing hook warnings. No signed build or device coverage is inferred.
- Read the lockfile audit. npm reports 35 moderate package findings, zero high or critical. Two underlying advisories affect minimatch 10.2.6 through Expo tooling, including @expo/fingerprint. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). No automatic fix offered. Avoid untrusted glob input and forced major overrides. Recheck a supported Expo patch before signing and record residual risk.
- Checked static Expo configuration and ran both isolated iOS phase3-test and Android phase3-android-smoke preflight scripts with dummy credentials. Confirmed version 1.0.0, com.seventhreehub.app on both platforms, tablet support and seventhreehub scheme. This does not verify remote EAS settings, available quota, certificates, identifiers in developer portals or a usable signed binary.
- Verified the Phase 3 runtime pins djinsuxoqmbuxorfiqzd and requires its test flag and publishable key format. Read the deployed send-push-acceptance v1 code. It checks JWT, simulates delivery and returns zero sent. No push was invoked. Native token registration can still occur if permission is granted. Include this distinction in privacy review.

**Before sharing any binary**

- [ ] Keep the isolated backend, synthetic fixtures and simulated send path. Recheck the final binary's resolved backend, auth links, EAS project, upload contents, build numbers and update channels. Reject live configuration. Do not switch on production flags. The same app identifiers can replace another installation on a tester's device. Use a dedicated test device or plan for replacement.
- [ ] Provision separate minimal beta access only after approval. Never distribute the owner acceptance sign-ins. Check draft/roster privacy, role revocation, junior and contact restrictions, restricted media, moderation response, deletion, session isolation and tester data removal. Establish a stop procedure for exposure or data corruption.
- [ ] Review public links and admin routes against the actual deployed website source. The earlier preview snapshot gives no assurance about current production. Keep any incompatible integration disabled. The [desktop proposal](POST_LAUNCH_ROADMAP.md) is outside this release.

## 2 · Start the publisher and signing tracks in parallel

**iPhone.** A [free Apple Personal Team](https://developer.apple.com/support/compare-memberships/) permits limited personal Xcode testing. TestFlight requires an active Apple Developer Programme team. Confirm legal authority, two-factor authentication, organisation identity, D‑U‑N‑S where applicable, domain email and public website under [Apple enrolment](https://developer.apple.com/programs/enroll/). The legal entity becomes the seller. CSF support alone does not establish eligibility. Apple decides [fee waivers](https://developer.apple.com/help/account/membership/fee-waivers/) for eligible organisations. Check paid agreements, digital sales and the independent donation arrangement before enrolment. Do not pay or accept agreements on the owner's behalf.

- [ ] Once approved, verify App Store Connect access, bundle registration, signing assets, available build capacity and app record. Existing phase3-test inherits [internal distribution](https://docs.expo.dev/build/internal-distribution/) and is unsuitable for TestFlight. Prepare a separate reviewed store-distribution configuration retaining isolated runtime checks and simulated push. The existing production profile targets live configuration. Do not reuse it for this beta.
- [ ] Plan an internal group first. Prepare contact and review information, restricted credentials, feedback address, test notes, privacy information, encryption answers and a build eligible for external testing. Only after upload authorisation, validate the signed build internally, then request [TestFlight Beta App Review](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/) for the first external build. Keep automatic invitations disabled. Approval and explicit owner permission precede invitations.

**Android.** Android smoke testing can proceed independently of Apple once a device, signing access, free build capacity and permission are available. phase3-android-smoke is an internal APK without a Firebase file requirement. It cannot establish FCM delivery. The Android phase3-test profile requires GOOGLE_SERVICES_JSON. Keep files private.

- [ ] For Play, check an existing verified publisher account and its current Console requirements, upload key, Play App Signing, store-format AAB, supported target API and review access. Distinguish internal testing from the [closed-test production access requirement](https://support.google.com/googleplay/android-developer/answer/14151465) for affected personal accounts. Verify the actual account's thresholds before planning dates. No account registration or fee assumed.

## 3 · Native-only validation and controlled external pilot

- [ ] On authorised signed builds run targeted installs, offline recovery, login, account changes, deletion, PDFs, photo permissions, app links, cold-start routing, large text and VoiceOver/TalkBack on iPhone, iPad where supported and physical Android. Use synthetic identities. For isolated mail verify signup, expiry and recovery links return to the intended build.
- [ ] Keep remote delivery off. If specifically authorised later, limit real APNs and FCM trials to named isolated devices. Check opt-out, deduplication, logout, account switch, foreground, background, cold-start and lock-screen privacy. If recruiting for a silent beta, explicitly exclude delivery from the test scope.
- [ ] After safety review and channel approval start with a small invite-only adult cohort. Record platform, OS, build, scenario, expected and observed outcome, severity and redacted evidence. Ask for guest browsing, club discovery, championship viewing, fixtures, links and signed-in privacy feedback. No administrative access. Freeze expansion on privacy leakage, data loss, wrong backend, unexpected sends or repeat crashes. Pause invitations, withdraw affected builds where authorised, preserve redacted logs and retest only affected paths.

## 4 · Separate public release gates

The original Phase 3 rollout was previously recorded as complete. Do not replay it wholesale. Reconcile later migrations and functions individually, including timezone discrepancies, protected historical standings and operator controls. No live system was queried for this sign-off. Production cleanup, rollout and public release are outside the isolated pilot.

- [ ] Review the stacked changes and reconcile the production migration ledger and existing website consumers. Prepare a separate release build with reviewed environment controls. Verify production sign-in, email confirmation, password recovery, junk guidance, redirect allowlist and cold/warm deep links with approved accounts only after authorisation.
- [ ] Inspect the current deployed website source and all admin routes. Remove championship creation, editing, assignment, results and qualification actions. Retain published reads, personal follows, ordinary scoring, contact and ordinary URL compatibility. Confirm old clients fail safely. No website changes in this round.
- [ ] Obtain an up-to-date private database and storage backup and rehearse restoration. Compare fixture, score, standings, photo and logo inventories. Identify test-only dependencies individually, separate store review accounts and obtain sign-off before any cleanup. Preserve authentic history. Check policies, functions, grants, rollback and indexes in staging before requesting production approval.
- [ ] Confirm junior role restrictions, protected entry codes, safe contact, reporting, blocking, moderation ownership, retention of sporting records, export privacy and account deletion including media. Review external link warnings, third-party embeds, privacy policy, deletion URL, Apple privacy labels and Google Data safety. Keep experimental playback off pending review.
- [ ] Resolve Apple Developer Programme enrolment, organisation authority and fee waiver. Obtain approval before any cost. Verify signing certificates, provisioning, identifiers, supported SDKs, privacy manifests, entitlements and Android upload keys. Produce signed iOS and Android builds against an isolated backend. Bundle exports do not establish signing.
- [ ] Test on physical iPhone and Android including accessibility, timezone changes, offline recovery, PDF handling, external links, scoring and deletion. With separate permission, verify APNs and FCM opt-in, delivery, duplication, logout and account switches, lock-screen privacy, foreground, background and cold-start routing on isolated devices. Keep real push off until authorised.
- [ ] Prepare TestFlight internal invitations, review notes and external beta review as required. Check Play Console account type, verification, current closed testing and production access requirements, target API, app signing, AAB, pre-launch report and reviewer credentials.
- [ ] Review dependency findings, security advisories, child safety declarations, age ratings, rights to media, support contact, screenshots, listing copy, export compliance, reviewer instructions and monitoring/rollback ownership. Require explicit approval separately for merge, migration, distribution and store submission.
