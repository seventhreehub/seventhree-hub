# Development tooling

SevenThree Hub uses Expo, GitHub and Supabase. Keep production data and credentials out of test runs. Use the existing Phase 3 project for backend tests that write data.

## Checks

| Check | When to use it |
| --- | --- |
| App regression tests | Run `npm test` from the repository root. The existing GitHub Actions job also runs Expo Doctor, Expo SDK dependency checks and Android and iOS bundle exports. |
| Public website | Run `npm --prefix e2e/site ci`, then `npm --prefix e2e/site exec -- playwright install chromium` and `npm --prefix e2e/site test`. Chromium tests the files in `docs/` on a local server at the GitHub Pages subpath. It verifies the landing redirect, legal navigation, account-deletion contact, mobile layout and absence of third-party requests. Axe checks the three legal pages in light and dark mode. These test dependencies are separate from the app. |
| Android device | On a disposable Android Studio emulator, install the existing isolated **Phase 3 Android smoke** APK. Install Java 17 or newer and the local Maestro CLI, then run `maestro test .maestro/guest-smoke.yaml` from the repository root. The flow clears app state, then checks guest access, the match archive and marketplace. Use an emulator reserved for the isolated APK, since it shares the production app ID. |

The **Checks** workflow runs for pull requests and pushes to `main`. Open a draft pull request or use the workflow’s **Run workflow** button for an early branch check. Maestro runs locally without Maestro Cloud or Apple signing. Its flow still needs a first emulator run. Keep the test APK and signed-device push acceptance separate from the browser checks. [Playwright CI](https://playwright.dev/docs/ci) · [Maestro local installation](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) · [Isolated Android build instructions](OWNER_TODO.md#internal-build-setup)

## Updates and documentation

- Dependabot opens weekly version-update pull requests for the app, Playwright and GitHub Actions once the configuration lands on the default branch. Minor and patch updates are grouped where possible. Keep Expo SDK packages within the versions accepted by the existing Expo check. The existing manual dependency repair workflows are for targeted recovery.
- The repository owner can verify **Dependency graph**, **Dependabot alerts** and **Dependabot security updates** under repository **Settings → Advanced Security**. Enable any that are off. Scheduled version updates and vulnerability alerts serve separate purposes. No additional GitHub or Supabase connection is needed for the new checks. [GitHub security settings](https://github.com/seventhreehub/seventhree-hub/settings/security_analysis) · [Dependabot documentation](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/configure-dependabot-alerts)
- **Context7** can supplement version-matched vendor documentation. Install it from the workspace plugin catalog when you want it available in a session. Keep confidential project data and keys out of documentation lookups.
- **Superpowers** can help with reproducing bugs, writing focused regression tests and reviewing changes. Install it from the workspace plugin catalog if you want the guided workflow. Quick copy or configuration fixes can use the existing repository checks.
- **Official Expo skills** can be installed for a local Codex CLI using `codex plugin add expo2@openai-curated-remote`. Reopen Codex after installation. For documentation alone, the versioned Expo pages remain sufficient. Use the existing Expo account for any EAS operations. [Expo Codex setup](https://docs.expo.dev/agents/codex/) · [Context7 installation](https://context7.com/docs/installation)

## Analytics and error tracking

PostHog is deferred. The app and public website collect no PostHog events, and session recording is disabled by design because no SDK is installed. Existing Supabase diagnostics and Expo release checks remain available without introducing a new processor.

If the owner decides error tracking is needed, start with a test-only pilot of explicitly allowed error codes and app version. Keep recording, autocapture, location enrichment, user identification and automatic exception collection off by default. Exclude names, emails, member IDs, club or roster membership, age and dates of birth, comments, URLs, request bodies, tokens and device identifiers. Verify the actual outbound payload and honour opt-out before expanding the pilot. Review processing for junior riders, retention, access, hosting region, privacy wording and store disclosures before considering production. PostHog currently offers a free allowance with no payment card required. Any spending requires owner approval. [PostHog React Native options](https://posthog.com/docs/libraries/react-native) · [PostHog pricing](https://posthog.com/pricing)
