# SevenThree Hub · Final iPhone spot check

**Completed 12 December 2026 · [107/107 passed](OWNER_SIGNOFF_2026-12-12.md).** Archived instructions for the accepted commit. No further walkthrough requested.

Use the separate private Round 3 sign-ins. This replaces the previous walk-through. Keep account details out of screenshots. Sign out in Settings between accounts.

1. **Start safely.** Close the old Expo window. GitHub Desktop → SevenThree Hub → Changes. Keep any personal edits safe. Fetch origin → Current branch → search for `fix/round-3-final-remediation` → switch → pull if offered. Repository → Show in Explorer → type `cmd` in the address bar and press Enter. Run each line separately.

       git branch --show-current
       git rev-parse HEAD
       npm ci
       npm run start:phase3

   Compare branch and hash with the handover before launching. If prompted, use only the [Phase 3 publishable key](https://supabase.com/dashboard/project/djinsuxoqmbuxorfiqzd/settings/api-keys). Keep the window open. On the same Wi-Fi scan the QR code with iPhone Camera → Expo Go. Confirm **Isolated Phase 3 · Remote push off** when signed in. Stop if missing.
2. **Guest** → Matches → Upcoming → December 2026. After December use Past Matches → 2026. Clear any club or league filters. Open QA Adelaide State Carnival → Schedule → tap a drawn meeting and return. Check Results and category selection. Open QA Regional Qualifiers — Boundary Tie → Progression. Expect a pending decision with no confirmation button. QA Adelaide Carnival Draft and QA Round 3 Sprint must be hidden.
3. **Morgan Ellis** → Matches. No Create or Manage championship, even inside QA British Open Pathway. Open Submit championship information by email and check the address, then cancel without sending. More → Global Admin → Permissions → Kris Morgan → Permission. Check that no championship choices remain. Do not grant anything. League Management should still open.
4. **Morgan** → Matches → Upcoming → December 2026 → QA Winter League Round 2 → External match reports → + Add report link. Use title QA Link Check and publisher QA. Try `javascript:test` and `bad..org` → Save report link. Both should give an article URL error. Save ` www.example.com/report ` → Edit link. Expect `https://www.example.com/report`. Repeat with `example.com/report` and then `http://example.org/report`. Only the last should keep HTTP. Cancel editing and remove only QA Link Check. No need to visit these example pages.
5. **Morgan** → More → Manage Featured Content → Create a post. Save a written draft titled QA Link Draft with original source `example.org/story`. Reopen and check HTTPS. Explicit HTTP should work for an article but fail for a YouTube video. Leave unpublished. More → Rules & Regulations → Australia → South Australia → QA Round 3 PDF viewer check → View PDF.
6. **Kris Morgan** → Matches → QA Adelaide State Carnival. Confirm public views and Follow remain, without organiser tools. **Robin Quinn** → More → My admin tools → Manage fixtures → Open tools → QA Winter League Round 2. Open Edit fixture and cancel. Return to Manage standings → Open tools → QA Winter Test League → Manage 2026. Expect normal controls with no automatic configuration. **Jo Taylor** → Clubs → QA Alder Vale CSC → Manage Club → Fixtures and scorekeepers. Check the assignments without changing them. **Sam Brooks** → Matches → Past Matches → 2026 → December → QA Live Score Practice. Check the finished score and the assigned scoring controls where assigned. Do not restart it.

Report only failures with role, screen, last action and actual message. No deletions of accounts, real notifications, website testing or full acceptance rerun.
