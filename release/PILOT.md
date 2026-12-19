# Isolated beta runbook · distribution on hold

**Current direction, 13 December** · [Controlled production beta](CONTROLLED_BETA.md) and [safety drafts](CONTROLLED_SAFETY.md) supersede conflicting earlier instructions below. [Evidence and open gates](CONTROLLED_EVIDENCE.md). No distribution.

## Native build readiness

- Record revision, lock digest, build ID, signing team, channel, EAS quota and reviewer. Use a clean isolated workspace. Inspect upload contents for local settings, credentials, private maps, backups and test sign-ins. No remote builds or uploads authorised here.
- Static Expo config resolved com.seventhreehub.app on both platforms, 1.0.0, local build values 1, remote version source, tablet support and seventhreehub scheme. Check remote build numbers, certificate ownership and app links. The same app identifiers could replace another installation.
- Expo introspection emitted iOS photo library purpose text. Check it covers every upload. Android config removes camera, microphone, broad media and legacy storage permissions. The template lists SYSTEM_ALERT_WINDOW. Inspect the final merged release manifest and remove unnecessary overlay capability if present. Final target API, Apple SDK, entitlements, privacy manifests, icons and hardware are unverified.
- phase3-android-smoke is an internal APK without a Firebase requirement. Android can proceed independently of Apple after a device, free capacity, signing and permission are available. Other Phase 3 Android builds require private GOOGLE_SERVICES_JSON. iOS phase3-test inherits internal distribution. Ad hoc devices need registration and signing. Free Personal Team testing cannot distribute through TestFlight.
- Prepare a separate reviewed store-distribution configuration before store beta. Use isolated variables, no production inheritance, incremented build numbers, Android AAB and App Store provisioning. Extend the preinstall profile checks for new names first. Verify the actual project-key pairing privately. The preflight recognises legacy anon keys while the runtime requires a publishable key. Use only a Phase 3 publishable key. Do not repurpose the live profile. The preview donation link defaults on with the Phase 3 flag. Exclude it from distributable builds pending review.
- Test a clean install and upgrade. Verify backend identity, login, offline recovery, sign-out, PDFs, links, cold starts, iPad, Android Back, photos, voice and text accessibility. Repeat only the [affected safety paths](SAFEGUARDING.md). The inspected send-push-acceptance v1 checks JWT and simulates zero sends. Native token registration may occur. For a later separately approved real trial restrict devices, audiences and time window. Test duplicates, opt-out, account switch, lock-screen privacy, cold-start and return navigation. Re-disable and verify.

## Pilot sequence

1. Meet [owner gates](../OWNER_TODO.md). Prepare revocable restricted accounts, privacy terms and support hours. No open invites, junior accounts, personal data in fixtures or sharing owner credentials.
2. After signing and upload approval, verify internal installs first. Apple requires an active team and an internal group before external TestFlight groups. Use an externally eligible build, export compliance, contact details and first external beta review. Disable automatic invitations. Check Play Console account-specific production access requirements separately from internal testing.
3. After explicit distribution approval, select adult testers across devices and timezones. Use the [private tester brief](STORE.md). Keep rollout small until reviewed.
4. Triage twice daily and at close. Store only redacted issues in a private copy of [feedback.csv](feedback.csv), never in Git. Sanitise spreadsheet formula prefixes. Give testers random codes. Separate safety incidents from normal feedback. Review retention at closure.
5. Stop for wrong backend, unintended delivery, abuse, privacy exposure, data loss, account crossover or incorrect official results. Pause invitations, contain access and escalate privately. Resolve major defects and retest affected devices. Defer enhancements. Require reviewed feedback and no unresolved critical or safety issues before expansion.

## Website contract

Read-only inspection of the successful SevenThree Hub Sites deployment v9, source 27a41f9af2e79cd61a3deb7efc50f3907d1734b8. Admin.tsx is a browser-local demo. LiveHub.tsx gates Staging.tsx scoring and league grants on staging and session. Options are manage_fixtures and manage_standings. No championship administration or automatic setup calls found. Never rely on browser roles for authorisation.

[Six Phase 3 guest projections](../supabase/audits/beta-website-contract.sql) passed with all v9 fields plus newer timezone fields. LIMIT 0 checks only column presence and access. v9 orders using timestamps but displays event_date without the new zone and review fields. Reconcile international display before relying on shared links. Verify result labels, old clients, redirects and any separate Cloudflare version before rollout. No website changes. [Desktop Administration Centre](../POST_LAUNCH_ROADMAP.md) remains post-launch.
