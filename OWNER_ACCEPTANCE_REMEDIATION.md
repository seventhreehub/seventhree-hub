# SevenThree Hub owner acceptance retest

Use `fix/owner-acceptance-remediation` for this round. It is based on the first acceptance build at `2ba91a2` and connects only to the isolated Phase 3 project `djinsuxoqmbuxorfiqzd`. The production database, website, stores and real push delivery are outside this testing session.

Review the [draft pull request](https://github.com/seventhreehub/seventhree-hub/pull/17).

## Start the app on iPhone

1. In GitHub Desktop open the SevenThree Hub repository and check **Changes**. Keep any local changes you recognise. With a clean working folder, click **Fetch origin**.
2. Click **Current branch**, search for `fix/owner-acceptance-remediation` and select it. Click **Pull origin** if shown.
3. Choose **Repository → Show in Explorer**. Double-click **Start-Phase3-Test.cmd**. On first use, follow its prompt for the Phase 3 **Publishable** key. The launcher validates the project before starting Expo.
4. On the same Wi-Fi, scan the QR code with the iPhone Camera and open it in an updated Expo Go. Keep the PC window open.
5. To start from Command Prompt in the checked-out folder instead, use `npm ci` and then `npm run start:phase3`.

Keep the private test sign-in files out of GitHub, screenshots and chat. The new disposable account is **Rowan Field**. Use it exclusively for account deletion. Existing sign-ins are **Alex Rowan Test** (member), **Morgan Ellis** (Global Admin), **Jo Taylor** (secretary), **Robin Quinn** (delegated fixtures and standings), **Kris Morgan** (Australian championship organiser) and **Sam Brooks** (scorekeeper). No restricted junior account is supplied. Use protected entry codes in the championship tests to verify the public privacy behaviour.

## Retest in this order

1. **Guest.** In Club Directory open QA Alder Vale or QA Birchbridge and check the logo. Open QA Gdańsk Riverside and check the initials fallback. Confirm its private discussions and roster are unavailable. In Discussions open **QA Community Workshop → QA Winter bike maintenance** and distinguish the original post from the reply. In Marketplace find the QA bike through search and confirm seller contact is hidden. In Regulations check that neither the draft PDF nor superseded versions are in the public library. In Matches check month grouping and the **QA Live Score Practice** fixture while live.
2. **Sam Brooks.** Open **QA North & Scotland League unpublished opener** and **QA Northern Fours unpublished opener** from Matches. If the account is unassigned on either fixture, have Morgan or Jo assign Sam through **Edit Fixture** first. Enter distinct race points across at least three teams, including a fractional value and one absent team. Scroll with the keyboard open, switch fields and dismiss the keyboard. Before publishing, confirm the draft fields stay intact and reopening the fixture produces no duplicate-key warning. Use **Preview league points**, confirm that preview has no standings effect, then publish. Reopen, check totals, amend one result, then check the latest total. Try a tie requiring official order and confirm the message explains what to enter. Flip the device between light and dark to check the form and preview. Verify Sam cannot assign another scorekeeper or edit the standings configuration.
3. **Alex Rowan Test.** Check the private but fictional bike contact appears only when signed in. Use title and description terms with **For Sale**, **Sold** and **All**, then clear a no-match query. Confirm **QA Alder Vale Members** is accessible and **QA Birchbridge Members** is hidden. In Profile, find a club by name or country and check the existing or pending label. Use an expendable membership for removal. Save one display-name change, attempt a second change and check the next eligibility date.
4. **Jo Taylor.** Open QA Alder Vale and check the Club Hub panels for announcements, sessions, fixtures, members, discussions and requests. Mark a targeted notice read, respond to one training or fixture request, and approve or decline a fictional membership application if one is available. Check the outstanding indicators. Add or remove Sam from both fixture entry points and confirm the assignment matches.
5. **Robin Quinn.** Under **More → My admin tools** check the fixture and standings grants and their scopes. Open the linked tools and confirm unrelated club and Global Admin controls remain unavailable.
6. **Kris Morgan.** Use **QA Adelaide Carnival Draft** to add a category and choose a format. Open **QA Adelaide State Carnival** and confirm published categories explain the structure lock and that permitted entries and draws remain editable. Check South Australia track times and that a UK championship cannot be edited.
7. **Morgan Ellis.** Open **Global Admin → Users**, search, open a member and return twice. Check the search and scroll position. Use a fictional member for an audited name correction. In Moderation, dismiss the QA marketplace report and remove **QA Moderation Practice — Duplicate Notice**. Under Manage league records, archive and restore a QA league, verify the app rejects deletion of **QA Winter Test League** with existing records, then create and remove a fresh empty league.
8. **Morgan Ellis, regulations and editorial.** Open **QA Alder Vale Practice Regulations**. Check the draft opens for an editor, publish with a verification date and no source URL, and verify guest access and the browser fallback. Save a separate incomplete draft. Publish a replacement and confirm the old version remains in admin history. In Featured, add a photo without alt text, verify a manually uploaded cover wins, and test **Publish now**, scheduling, ordinary edit and archive. Check the preview before publication and confirm the schedule remains hidden to guests until due.
9. **Morgan Ellis, championship and sharing.** Create a new single final through all six steps. Reopen the British pathway and use the **Ready to Confirm** and **Boundary Tie** examples to check preview, progression, fresh draws and safe handling of an unresolved tie. Test the print, CSV, native Share and PNG flow on **QA Winter League Round 1** and an individual or pairs result. Check long names, decimals, dark and light appearance and VoiceOver where possible.
10. **Rowan Field.** Sign in with the new private disposable login, choose **Delete My Account**, then confirm it cannot sign back in. Leave the six role logins available for future tests.

## Expected official scores

Sam Brooks is already assigned to both openers. Enter the race scores in the visible team order, with the final team marked absent.

| Fixture | Example race points | Expected league points in the same order |
| --- | --- | --- |
| QA North & Scotland League unpublished opener | 98.125, 96.125, 94.125, absent | 5, 4, 3, 0 |
| QA Northern Fours unpublished opener | 98.125, 96.125, 94.125, 92.125, 90.125, absent | 6, 5, 4, 3, 2, 0 |

Change the leading score from 98.125 to 99.375 without changing the order. League points should stay the same. If you assign first and second equal race points, the preview should ask for official finishing positions. Reversing the fixture with a reason removes its standings contribution.

## Verified in Phase 3

- Both official-results workflows passed preview, publication, duplicate submission, amendment and reversal within rollback transactions. Both fixtures were left unpublished.
- A second disposable account was deleted through the acceptance endpoint. Its login, session refresh and old-token user lookup were rejected. The profile, membership, listing, seller contact and one file in each discussion photo bucket were gone. The official fixture/result and attachment fingerprint matched the pre-test value. Rowan Field remains available.
- The new migrations are `20261211174016`, `20261211174324` and `20261211174753`. To roll back the app for further testing, return to `test/owner-acceptance-2026-12-11`. Preserve the Phase 3 records and additive schema. Review any database rollback separately so it does not drop uploaded documents, publication records or audit evidence.

## Device and release gates

Both platforms exported and the Phase 3 configuration fails closed. Expo Go supports the acceptance UI, but installed signed-build behaviour, remote APNs/FCM transport and cold-start notification taps require native builds and real devices. Notifications sent from this acceptance build use the transport-disabled acceptance function. Production link handling, controlled-inbox email retests, junior safeguarding sign-off and store approval remain separate release gates.

## QA closure matrix

All application files below are included in the remediation pull request unless noted as Stage-only. “Retest” means device acceptance is still due.

| QA | Cause and implementation | Verification and remaining check |
| --- | --- | --- |
| 001 | Acceptance clubs had no assigned art. Stage-only badges for QA Alder Vale, Birchbridge and Southern Dunes. Existing `HubUI.js` uses initials on missing or failed art. | Three public objects checked as PNGs. Retest app placement and no-logo fallback. |
| 002 | Public list included superseded documents. `RegulationsLibrary.js` filters to current for ordinary users. Profile/regulations migration atomically supersedes the selected current version. | Transaction verified preservation of the old version. Retest library and historical links. |
| 003 | Official result and external report siblings had the same fixture/user key. `App.js` now assigns distinct component identities. | Source and bundles verified. Reopen both fixture screens repeatedly on iPhone. |
| 004 | Marketplace filtering only considered sold state. `App.js` and `acceptanceLists.mjs` now compose search over title and description with availability. | Automated search test. Retest clearing and empty state. |
| 005 | All tab had redundant count. `App.js` removes it. | Bundle verified. Check other tabs retained. |
| 006 | Fixture data had no private contact. Stage-only fictional seller contact on the QA bike. | REST check confirmed member access and guest denial. |
| 007 | Existing private channel belonged to another club. Stage-only seeded public and two private club discussions; `App.js` mirrors approved membership. | REST checked public plus own private channel, with other club denied. Guest names continue using the public-safe member label. |
| 008 | The original and comments shared the same styling. `App.js` identifies the actual original row and styles it distinctly. | Stage data includes an original and a reply. Retest in app. |
| 009 | No disposable moderation examples. Stage-only seeded remove and dismiss items using existing moderation. | Two open reports verified. Retest both outcomes. |
| 010 | Direct profile writes had no cooldown. Profile/regulations migration guards seven days and audits Global Admin correction. `App.js` displays the next time. | Transaction verified initial update, cooldown and ordinary-member denial of correction. Retest presentation and admin workflow. |
| 011 | Memberships used an unfiltered list. `App.js` uses searchable options with region, country and connection state, plus removal confirmation. | Bundle verified. Retest pending, approved and protected administrator memberships. |
| 012 | Championship cards appeared outside calendar groups. `App.js`, `ChampionshipHub.js` and `acceptanceLists.mjs` group them by track date and archive year. | Automated grouping test. Retest filtered fixture and follow views. |
| 013 | Video covers had no provider thumbnail path. `FeaturedEditor.js` can fetch a YouTube oEmbed JPEG when the editor confirms image rights. A manual cover wins. | App bundles compile. Provider import awaits a permitted video test; Instagram retains manual cover and fallback. |
| 014 | The list and member profile replaced one another inside a long admin scroll view. `App.js` keeps a Users page, query and return offset. | Retest repeated navigation and sign-out. |
| 015 | Global Admin stacked all panels in one view. `App.js` adds tiles and routes into the existing managers. Permissions opens Users with per-member delegation. | Retest tiles, returning to dashboard and access boundaries. |
| 016 | Club pages stacked unrelated tasks. `App.js` groups actions under role-aware panels with unread or outstanding counts. | Retest announcement and availability counts, membership scope and secretary workflows. |
| 017 | Delegation appeared only in Update Score/Report. `App.js` reuses the same assignment controls and guards on both screens. | Retest on same fixture from both screens and with scorekeeper credentials. |
| 018 | Field was labelled Original HTTPS link. `FixtureReports.js` uses URL and a date picker. | Bundle verified. |
| 019 | Leagues had no lifecycle screen and deletion lacked protections for name-linked records. Guard migration and `App.js` add archive/restore and dependency-protected removal. | Transaction rejected protected league deletion and verified archival/removal of an unused league. |
| 020 | Matching sibling keys were a verified defect. The inline editor also had limited keyboard space. `AutomaticStandings.js` uses a dedicated keyboard-aware editor. | Phase 3 transactions exercised preview, publish, duplicate request, amendment and reversal on both openers. The original iPhone typing symptom remains the P1 retest. |
| 021 | The edited screens mixed locale and ISO formats. `displayDates.mjs`, `fixtureTimes.mjs` and mobile screens now render numeric dates. | Timezone regressions passed. Historical free-text labels remain as recorded. |
| 022 | Championship dates, editorial scheduling and regulation dates used text. Shared native date/time controls now serve these workflows and match reports. Fixtures retain their timezone-aware pickers. | Retest native time selection and cross-date timezone conversion. |
| 023 | Championship setup exposed all configuration pages as equal tabs. `ChampionshipEditor.js` groups editing into six steps with category-aware qualification and review. | Existing result and permission checks retained. Complete all four owner scenarios. |
| 024 | Long scrolling entry points made tasks hard to find. Admin, Club Hub and championship views now progressively reveal controls. | Screen reader, large text, appearance and device walkthrough due. |
| 025 | A combined validator obscured which field was invalid. `RegulationsLibrary.js` validates fields separately. | Draft and publication exercised against Phase 3. Retest messages. |
| 026 | Source URL was always required. The migration and library allow incomplete drafts, source-only, PDF-only or both on publication. | Phase 3 PDF-only draft verified. Retest publishing it. |
| 027 | Library had no PDF workflow. Private 5 MB PDF bucket, editor upload, published access and iOS viewer with external fallback. | Admin signed and downloaded the test draft and guest was denied. Native PDF rendering and supported fallbacks still due. |
| 028 | Region was free text. `RegulationsLibrary.js` filters selectors using existing club regions for the selected country. | Retest GB and AU, including national scope. |
| 029 | Client and database required cover alt text and article photo descriptions. `FeaturedEditor.js`, model and migration make them optional. | Model and database tests accepted empty descriptions on a published post. |
| 030 | Publish Now used the device time and scheduling required ISO entry. Editor now submits the server time and provides calendar and time controls. Normal edits preserve the timestamp. | Transaction confirmed server timestamp and preservation. Retest future visibility. |
| 031 | Common actions needed the manager. `Featured.js` shows Edit and confirmed Archive to authorised editors. | Retest delegated editor and ordinary member views. |
| 032 | Grants were difficult to discover. `App.js` adds My admin tools with capabilities and scopes. | Existing Robin grants retained. Retest visibility and routes. |
| 033 | The previous checklist left account choice unclear and Casey was already deleted. This guide assigns roles and supplies new private Rowan Field credentials. | New disposable login authenticated. Owner deletion retest pending. |
| 034 | Published category guard was indistinguishable from missing permission. `ChampionshipEditor.js` explains the lock; Stage-only AU draft added. | Stage verified Kris can see and manage both editions under existing grants; guest sees only published. |
| 035 | Past classification compared timestamps before checking live state. `acceptanceLists.mjs` keeps live matches in Upcoming. | Automated past-started live fixture test. Retest live-to-completed transition. |
| 036 | Old graphic put small rows between widely spaced metadata. `PublicityCard.js` adapts the 4:5 layout with strong score alignment, team marks, dates and pagination. | Numeric precision test. Review rendered team, individual and pairs samples, then verify native PNG/share. |
