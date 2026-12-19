# iPhone check · two privacy fixes only

**Owner-reported pass · 19/19.** Recorded 13 December 2026. iPhone 17 Pro Max, iOS 27.0.1, isolated Phase 3, remote push disabled. No unexpected errors. This closes the phone checks on #21. The instructions below are archived.

| Check | Evidence | Result |
| --- | --- | --- |
| PC001 | Guest and member saw appropriate officer information without a visible private ID. Database denial has separate evidence. | 10/10 |
| PC002 | Authorised contact, both block directions, hidden comments, restoration after unblocking and temporary block cleanup. | 9/9 |

The owner performed the device exercise. It does not cover subsequent changes.

**PC** · In GitHub Desktop check Changes is empty, Fetch origin, choose **release/isolated-beta-safety** (#21) and open Command Prompt in the project folder. Run `git rev-parse HEAD`. Stop unless it returns

`0cf2fb7f4d5332f8165127739433ba6b38610a65`

Run `npm ci` then `npm run start:phase3`. If prompted use only the Phase 3 Test publishable key (project `djinsuxoqmbuxorfiqzd`). On the same Wi-Fi, scan the QR with iPhone Camera and open Expo Go. Stop if **Isolated Phase 3** or **Remote push off** is missing. Use the private Round 3 sheet. Menu means the top-left **Open all sections** button. Switch via Menu → Sign Out or Sign In / Create Account.

## 1 · Club officer display

- [x] As a guest open Menu → Club Directory → United Kingdom → North & Scotland → QA Alder Vale CSC → **Club information**. Check **Jo Taylor** under Club Secretary. Repeat signed in as **Sam Brooks** (scorekeeper). Both should load without errors or an account identifier. No manager is expected here.

This checks display only. Database permissions for the hidden account identifier were checked separately. A club contact field is separate.

## 2 · Marketplace blocking

Use Menu → CS Marketplace → All → Search listings → **QA 26-inch Cycle Speedway bike**. To undo a block use the blocking account → Menu → Settings & Help → Profile & Club Memberships → Blocked Members → Unblock beside the name.

- [x] As **Sam**, open the bike and check **Alex Rowan Test** (member) has a Contact line. Tap Report this listing → Block member → Block member. Choose no report reason. The detail must close immediately. Search again and check the bike stays hidden. Unblock Alex and reopen to confirm contact returns.
- [x] Switch to **Alex**. Open the bike → Questions & Offers → Report beside **Sam’s existing comment** → Block member → Block member. Sam’s comment should disappear. Switch to Sam and reopen. Public listing text may remain, but Alex’s private Contact line must be absent. Switch back to Alex and **unblock Sam** even if a check failed. Sign out.

If a starting record is missing, mark blocked and stop. Do not post, submit reports or copy contact details. Return one line with iPhone model, iOS, date, club pass/fail and Marketplace pass/fail/blocked plus any failing step.
