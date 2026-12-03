# SevenThree Hub status

Updated 3 December 2026. See the [development changelog](CHANGELOG.md) for earlier changes and evidence.

## Source and live backend

- `main` contains the Phase 3 source. The `pre-phase3-stable` tag points to `267738f`, the last Phase 2 source accepted after device testing and independent CI. [Rollback tag](https://github.com/seventhreehub/seventhree-hub/tree/pre-phase3-stable)
- Live Supabase still runs the previous backend. Six Phase 3 migrations and the candidate `send-push` and `delete-account` functions are pending. The live announcement policies still include three insert and two select rules. The Phase 3 membership migration replaces those sets with one rule each.
- EAS blocks production builds and build profiles targeting the live project until the verified rollout is enabled. Keep testing with the isolated Phase 3 project. [Rollout checklist](OWNER_TODO.md#live-rollout)
- The owner approved the backend rollout. The next step is a fresh private backup before the first live change. Cloud could verify the live inventory but could not open the database connection required to take the backup. The inventory contains 18 fixtures and one other event, with one event carrying scoresheet links. Preserve those records and links during rollout and cleanup. [Read-only inventory](supabase/audits/launch-inventory.sql)

## Verification

| Check | Current evidence |
| --- | --- |
| Automated | The Phase 3 checks pass the clean install, regression suite, Expo Doctor, SDK version checks and Android and iOS bundle exports. Staging independently verified a saved `-0.125` standing, scoped club access and server-side notification deduplication. The earlier owner-reported handset standings write was not corroborated by the backend logs. |
| Owner iPhone | Expo Go passes were reported for keyboard visibility, disposable account deletion, Join Requests in Clubs, club announcements on Home and fixtures, results and availability in Matches. A signed iPhone installation, push delivery and the end-to-end password change still need device checks. |
| Android | Expo produced an internal APK using the isolated backend and existing signing credentials. Installation, appearance and push delivery await a device. This build profile omits Firebase. [Android build](https://expo.dev/accounts/seventhree-hub/projects/seventhree-hub/builds/b7ed1a49-3d33-4cf1-9023-a000ff586a29) |
| Email | The isolated Gmail sender delivered signup and recovery emails. The signup link confirmed the disposable account and returned to the Hub website. The reset email contained the one-time code. Live email configuration is a separate rollout step. |

## Open release checks

- Follow the [phone checklist](OWNER_TODO.md#one-consolidated-phone-round). The owner handles content reports. Keep the app-store submission, public Phase 3 privacy notice and approved live test-data cleanup on the [release checklist](RELEASE_AUDIT.md).
- Phase 3 skips signed-in requests during guest startup. All nine guest startup reads succeeded on the isolated project. Recheck the production logs after rollout before closing the historical permission-denied finding.
- The development branch moves the Home announcements display out of `App.js`. Announcement data, permissions and actions still come from the existing app code.
- The Cloud checkout had no uncommitted files before this update. Check the **Changes** tab in GitHub Desktop on the owner's PC for any local TypeScript setup files or package changes before retesting. [PC guide](PHASE3_PC_TEST.txt)
- The dependency scan still traces two moderate advisories to `minimatch` through Expo's tooling, with zero high or critical findings. Recheck when Expo ships a compatible patch. [First advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [Second advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4)
