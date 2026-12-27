# Mobile candidate • review plan and evidence

The starting point is 0b16418, including the documentation reconciliation on top of frozen application 1dc385b. Keep this branch separate. Priority order and exit conditions follow.

1. Lock down disabled surfaces across the app, database and media paths. Rehearse with explicit Auth claims in a rollback-only transaction and preserve controlled access.
2. Separate acceptance and cutover targets. Protect sessions, verify notification and deletion safeguards, reconcile privacy disclosures. No production release.
3. Improve interaction, return navigation, scrolling, access feedback and media cost. Compare original and revised screens using identical local data and exercise reduced motion.
4. Verify tests and CI, pursue an encrypted isolated Android build, document iOS/device and operational gates. Perform independent design, engineering and security passes before handover.

## 27 December 2026 · branch evidence

**Hold release.** Development is on `release/mobile-interaction-security`. Main remains the recovery reference. These gates supersede old Android and Expo Go passes for this candidate only.

| Change | Review point |
| --- | --- |
| 485f745 | Restrictive policies and adult-only client checks, media and simulated notification checks |
| 1fd4bb5 | Device-bound session storage with serialised writes |
| 5854059 | Draft notice and isolated cutover preparation tool |
| 37b5426 | Shared interaction, back handling, position memory, availability and gallery changes |
| 975bd37 and d0933e5 | Listing cover RPC, URL protection and authenticated binary reads |
| c0a4337 and 6f1d094 | Expo SDK 58 patch set and compatible locked native peers |
| 88d402c | On-device provisioning for the internal ARM64 smoke test. Supersedes earlier workflow key handoff attempts |

### Screen review and design decisions

- **Home and navigation.** Keep the established charcoal and orange identity, tab hierarchy, selected marker, haptic preference and safe-area layout. More compact header, dock corners and surfaces. One action from Home to availability. The reference ideas were quick scanning of scores and schedules, a visible return path, personal priority and clear attribution. Keep the local sport and club names prominent.
- **Matches, results, standings and championships.** Availability folds into a labelled control, keeping replies and their saving state accessible. Open the first upcoming month by default. A live sample fixture is visible on the first screen where six expanded requests previously hid the entire schedule. Preserve sorting, provisional labels, decimal points and corrections. Keep the original date rules and 2027 automatic standings boundary to protect historical tables. The manual season selector is a rolling three-year window. Confirm widening this with the competition owner before changing historical access.
- **Clubs, training, applications and administration.** Directory and club return steps use the existing panel structure. Keep role management, delegated edits and request queues intact. Existing admin return offsets take precedence. Check narrow volunteer flows and destructive confirmations on hardware.
- **My Hub, settings, profile, admission, guest and restricted screens.** Use shared controls, heading semantics, form spacing and status feedback. Signed-in views require confirmed adult status. Sign in again on upgrade. A paused account retains support, sign-out and any existing retry-deletion action. Account checks continue in the background on the existing schedule.
- **Marketplace, discussions and moderation.** Protect unsent detail replies and contact changes on the new back paths. Preserve separate sale, share and open actions. The report chooser aligns toward the bottom of the window. Failed private images have a retry route. The first two community gallery images mount on opening, then two per explicit request. Official photos use their separate review process.
- **News, Featured, rules, notifications, live and offline scoring.** Reuse shared button feedback and existing form, report and sheet conventions. Keep notification preferences, external link validation, editor status, idempotency and offline draft ownership separate from visual state. No expansion of the scoring model.

### Interaction and performance review

Expo Router owns the application entry. App.js still owns most internal sections and is over 7,000 lines. Moving forms and scoring to new native-stack screens would change component lifetimes. Keep the existing shell, avoid another navigation library and isolate motion in useSectionMotion. Use native-driver 155 ms section and 195 ms detail transitions. Reduced motion jumps to the end state. The iOS edge action is a threshold gesture on supported read paths, without interactive native-stack animation. Android back delegates unsupported cases to the OS. It remains necessary to check in-flight edits, tab changes and exits from nested editors individually. No blanket claim of form preservation.

The shared Action wrapper preserves roles and exposes disabled state. The design target is 48 logical pixels, high-contrast text, tabular scores, smaller surface radii and readable labels without essential animation. Explicit local sizing can still override the target. Retain the wrapped navigation dock. Static loading bars appear on initial list reads. Keep ready rows during refresh and clear failed private results. Avoid repeated reloads on Home, News and Standings reselect. Offset memory is bounded to 32 root keys within the access-keyed tree. It contains numbers and route identifiers only.

Cover lookup is debounced 180 ms and bounded to 16 ids per RPC. A page may still trigger up to 16 separate protected image reads. Adding a page can repeat earlier metadata reads. Do not cache private bytes across accounts. Keep explicit pagination and month grouping until device profiling justifies replacing the parent ScrollView. No measured claim about startup time, battery, peak memory or FPS.

### Verification register

- Existing Node suite 124 passes. Candidate 137 passes. Tests include denial guards, credential persistence order, MIME handling, size and error cases, route offsets, swipe direction, native peer guard and isolation. The VM storage test uses a mock cipher. Device keychain, crash behaviour, session refresh and actual image re-encoding still need a signed phone.
- Targeted TypeScript check with allowJs/checkJs on interaction, photoRead and sessionStore passed. External Expo ESLint configuration used for changed JS and review setup. No repository-wide TypeScript contract. Use the hosted clean install for the updated dependency tree. [Candidate checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/52135084593). [Private ARM64 workflow](https://github.com/seventhreehub/seventhree-hub/actions/runs/52135084590).
- Browser comparison used React Native Web adapters and the app components, intercepted local data and image bytes, matching 430 × 932 viewports at 3x in two themes. Baseline main and candidate UI through the binary reader correction, before final lockfile and build-only changes. Verified request toggle, Home shortcut and listing detail return. Narrow 320 × 667 browser runs with reduced motion requested reported zero overflowing right edges among headings and tabs on Home, Matches, expanded availability, My Hub, Standings and Marketplace in both themes. These checks cannot establish platform motion settings, all text fit, accessible focus, gestures or native performance.
- A failed browser preview exposed the SDK's JPEG-to-text conversion. The client now reads a Blob from the fixed-origin Edge endpoint with bearer authentication, no-store intent, MIME and size checks, cancellation and timeout. Verify the actual native network stack and screen-reader loading behaviour. Existing remote imagery remains subject to publication permissions.
- [Security review](SECURITY.md), [rollback rehearsal](CUTOVER.md) and [device plan](SIGNED_DEVICE_ACCEPTANCE.md) define the remaining gates. No emulator or physical-device result is carried over from earlier candidates.

### Second pass and housekeeping

1. **Design.** Rechecked the two themes after spotting hidden schedules and a missing Marketplace photo. Opening one upcoming month and correcting the binary reader addressed both findings. Device testing must verify text scaling, return focus and bottom clearance.
2. **Engineering.** JS checks did not detect the Worklets 0.15 native C++ incompatibility. Keep the previous 0.14.2 and Reanimated 4.8.1 pair locked. Recheck compilation on SDK updates. Profile large lists and split App.js incrementally behind behaviour tests.
3. **Security and release.** Rechecked anonymous and disabled reads, revoked session claims and media policy coverage. Treat direct definer routines, moderator exceptions and rollback access as independent review surfaces. Keep the launch on hold until device, organisational, legal and recovery gates close.

PRs 26, 27 and 29 are integrated. Treat 23–25 and 28 as historical, superseded work. Review #30 against main's documentation reconciliation before closing. Compare the remaining open #1–9 and #11 by patch and current behaviour, especially privacy, deletion, standings and Featured. Close only proven duplicates after owner review. Preserve branches and historical evidence.

### Independent review

9701c65 adds guards before resolving deep links and notification targets, restricts privileged review and media paths and keeps moderation withdrawal available. The local SQL contract passed after this revision. Hosted testing of this final delta is open. See the [security findings](SECURITY.md) for the independently established issues.

[SH-01 through SH-29](SH-register.csv) records verification, files, tests and restrictions. The first four rows follow the requested priority. Earlier evidence above is retained as a checkpoint.

Run `python3 scripts/export-review.py HEAD /tmp/new-review-directory` for a clean committed snapshot and separate UTF-8 root review copy. Check the full commit in both manifests. Keep the app entry point intact in the build. The line-range pieces are for review only.

### Third review checkpoint

9475789 and 55194da incorporate the audit, sharing, external provider, session, journal, address lookup and notification changes. 141 tests passed after the initial local subprocess restriction was resolved by running in the permitted test environment. Changed JS lint passed. Both PGlite rehearsals passed, including all seven surface gates, trigger rollback, session denial, journal capacity and preservation of official results. The hosted database was inspected read-only for audit grants and columns. The combined write rehearsal confirmation expired. Do not describe this as a staged update.

[Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/52139808785) and [internal Android](https://github.com/seventhreehub/seventhree-hub/actions/runs/52139808728) succeeded. SHA-256 of the 55194da APK matches the runner, 0aed12c40907c34837892f3b9d8022acee9a316b140408a5da0ec51710de4192. Installation, native behaviour and signed release acceptance remain open. Do not test administrative writes until server audit is staged.

External links always ask before opening a report. The internal roadmap is hidden unless EXPO_PUBLIC_INTERNAL_ROADMAP is 1. Leave unset. Instagram is external only. The earlier browser images precede these changes. The test APK still uses draft notice text. The additional privacy worksheet needs approval before integration.
