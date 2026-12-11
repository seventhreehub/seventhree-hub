# SevenThree Hub owner acceptance

**Branch:** `test/owner-acceptance-2026-12-11`
**Backend:** SevenThree Hub Phase 3 Test (`djinsuxoqmbuxorfiqzd`)
**Use:** isolated iPhone and Expo Go testing. The sign-in screen identifies the owner acceptance build.

## Start on Windows

Close any Expo terminal already running. In GitHub Desktop, select the SevenThree Hub repository, click **Fetch origin**, switch to `test/owner-acceptance-2026-12-11` and click **Pull origin** if offered. Choose **Repository → Show in Explorer**, type `cmd` into the address bar, then press Enter.

If you prefer to switch branches from that command window, run:

```cmd
git fetch origin
git switch --track origin/test/owner-acceptance-2026-12-11
```

If that branch already exists locally, use `git switch test/owner-acceptance-2026-12-11` followed by `git pull --ff-only`. Preserve any unrelated local changes before switching. Then run:

```cmd
git rev-parse HEAD
npm ci --no-audit --no-fund
npm run start:phase3 -- --clear
```

Use Node.js 22 LTS or later. The first launch asks for the **Publishable** key from the Phase 3 project's API Keys page. Copy it from the dashboard to the command window. The launcher saves it in an ignored PC settings file. The branch accepts the exact Phase 3 address and a publishable key and refuses normal app settings. [Phase 3 API Keys](https://supabase.com/dashboard/project/djinsuxoqmbuxorfiqzd/settings/api-keys)

Connect Windows and the iPhone to the same Wi-Fi. Install or update Expo Go from the App Store. Scan the QR with the iPhone Camera, tap **Open in Expo Go**, and keep the command window open. If iOS prompts for local network access, allow it for Expo Go. If the QR times out, check that neither device is on a VPN or guest Wi-Fi and allow Node.js through Windows Firewall on private networks. Keep the app on the “Owner acceptance · Isolated Phase 3” sign-in build. A different project key will fail on first launch. If an old cached key is rejected, rename `phase3-test-settings.local.json` and rerun the launcher to enter the Phase 3 publishable key again.

## Included and excluded work

| PR | Owner build |
| --- | --- |
| #1 | North & Scotland and Northern Fours automatic standings. Other competitions keep manual tables. |
| #2 | International club directory and existing international data migration. |
| #3, #11 | Simplified fixture tabs and Sold tab label. The newer Expo SDK dependency baseline from #11 is included via #16. |
| #4 | Existing mobile guest smoke flow included. Website tests, website pages and CI/tooling changes are outside the phone build. |
| #5 | Excluded. The PR contains public website support/legal pages only. |
| #6 | Retryable account deletion and attachment safeguards, using the matching isolated `delete-account-acceptance` function. |
| #7 | Phase 3-only donation-link guard. Verify the destination only. |
| #8 | Community-text safeguard and atomic thread creation, using the isolated migration. |
| #9 | Mobile Featured editing and playback, using a relocated mobile model. Website assets and hosting changes are excluded. |
| #10, #12–16 | Fixture timezones, reports, regulations, championships, official exports, publicity and integration. |

The app uses `send-push-acceptance` for server alert processing. It validates permissions, resolves eligible recipients and records claims, then returns without contacting Expo's push transport. The usual Phase 3 push endpoint is separate. Local reminders can still be tested on the iPhone. The private sign-in sheet is delivered separately. A junior-restricted account is unavailable because that policy is not implemented on these PRs.

## Fictional test records

| Where | Find |
| --- | --- |
| Directory | QA Alder Vale and Birchbridge in the UK, Southern Dunes and Banksia Park in Australia, and Gdańsk Riverside in Poland. |
| Match Centre | QA Winter League Rounds 1 and 2, QA Live Score Practice, QA Adelaide Evening Meeting, and QA Polish Open Practice. Round 1 has an original report, an external report and a confirmed team score. |
| Standings | QA Winter Test League, 2026, with fractional points. The 2027 North & Scotland and Northern Fours openers exercise supported automatic points with unpublished structured result forms. |
| Club Hub and News | QA Winter Training, Going and Not Going responses, join requests, QA Training update and a targeted Alder Vale notice. |
| Marketplace | QA bike, 18T freewheel and sold wheelset, plus a buyer and seller exchange on the bike. |
| Featured | QA Match day at Alder Vale and a draft interview, plus the previously reviewed YouTube sample and Harleigh Rochester's credited Instagram Reel. |
| Rules & Regulations | QA Fixture procedures, versions QA 1 and QA 2, linked to the test league. These are fictional references. |

## Suggested iPhone round

1. **Guest.** Open Matches, League Standings, Rules & Regulations, Featured, Marketplace and the three countries in the directory. Confirm private rosters, drafts, targeted notices, marketplace comments and admin controls do not appear. Check the tracks show the correct date and time conversion.
2. **Ordinary member.** Confirm the Alder Vale targeted notice is visible and the unrelated notices remain hidden. Open Training and change availability. Follow a fixture or championship. Compare the Marketplace item and comments with guest view. Add a harmless test comment and check the wording safeguard separately.
3. **Secretary and scoped administrator.** Review join requests, publish a fictional announcement, update an authorised fixture and try to open unrelated club management. Notification audience logic runs in simulation. Check the scoped permissions before making the next change.
4. **Scorekeeper.** Open **QA Live Score Practice**, edit the score, and verify that fixture administration and standings adjustments stay unavailable. Use the unpublished automatic opener to check the structured result workflow after choosing the correct season.
5. **Global Admin.** Open **QA Alder Vale Single Final**. It is a draft with a confirmed draw and no official result. Review and publish it, then enter an individual result. Check that the other accounts still cannot see private roster data.
6. **British progression.** Open **QA British Open Pathway** to follow qualifiers, semi-final and final. Record the qualifying result, confirm qualifiers, then enter a fresh draw. Publish the next result only when ready.
7. **Australian administration.** Sign in as the Australian championship administrator. Open **QA Adelaide State Carnival**, switch between Individual, Pairs and Teams, and inspect the two Southern Dunes teams and the official Pairs result. Check Adelaide track time and UK local time. Confirm the account cannot manage the UK or Polish events.
8. **Qualification decisions.** The two **QA Regional Qualifiers** championships each have an official qualifier and no final draw. The Ready to Confirm example has two clear qualifiers. The Boundary Tie example has two tied entries competing for the last spot. Record a fictional official resolution before saving the draw.
9. **Publish and share.** Review an official result, print preview, export CSV, and preview or share a PNG. Check long text, fractional points and privacy. Verify provisional scores are never presented as official. Keep any sample files private.
10. **Featured and references.** Test visible, draft, scheduled and archived posts as appropriate. Test YouTube and the permitted Instagram example only after choosing to load them. Test the original-site fallback. Open the external match report and both rule versions.
11. **Appearance and regression.** Check light/dark/system, larger text, back navigation, sign-out and changing accounts. Use only **Disposable account deletion** for Delete My Account. The fictional mailbox addresses cannot receive reset or signup messages. Use a controlled inbox for a separate mail-delivery check.

## Expo Go and signed-device checks

Expo Go can cover the application screens, backend permissions and manual workflows supported by its installed SDK. Try local reminders, WebView playback, preview, print and device file sharing where Expo Go exposes those modules. Provider availability and fullscreen behaviour may differ on a signed device. A signed isolated build is required for native remote push delivery, background and cold-start remote notification taps, production app links, icons/splash, native entitlements and store-only behaviour. Keep outbound push disabled during this acceptance round. No storefront submission or Android device test is part of this session.
