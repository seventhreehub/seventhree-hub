# Store listing drafts · UK English

**Current scope · 22 December 2026.** Draft copy only, based on the frozen 1.0.0 candidate. My Hub is part of the development baseline, including linked individual championship statistics, private Track Passport and self-reported Personal Bests. Coverage is limited to linked official individual results; personal times are not official records. Verify availability, disclosures, age controls, account deletion, reviewer paths and signed builds before using the copy. No claim of launch, native live score delivery or publisher agreement. The older dated test evidence below is historical.

## Android acceptance update · 13 December 2026

Android emulator acceptance (13 Dec 2026): 35/35 on application baseline `0cf2fb7` (#21), QA commit `a0ce1030beca8baf0d27179bc98006980aa89d96`; [Android CI](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090004) and [Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/49163090041) both independently confirmed successful. Owner handover reports 11 guest, 6 sign-in, 6 sign-out, 7 member and 5 role checks; 72 regression, 20 Expo Doctor, 6 deletion checks. Emulator is not physical-device acceptance. #23 matching schema rollback rehearsal reported passed, not persistently applied; native #23 acceptance remains open. Investigate private image removal latency; physical YouTube signed-out playback, Instagram close overlap, fullscreen/audio, camera/picker, signed builds and approved push remain open. Retain QA infrastructure after review, monitor free quota, remove temporary QA secret and rotate credentials after use (removal unconfirmed). Offline access and desktop Administration Centre deferred. External beta is genuine production soft launch with invited adults, not fictional data; junior activation separately gated. Owner privacy #21 19/19 already closed.


**Current direction, 13 December** · [Controlled production beta](CONTROLLED_BETA.md) and [safety drafts](CONTROLLED_SAFETY.md) supersede conflicting earlier instructions below. [Evidence and open gates](CONTROLLED_EVIDENCE.md). No distribution.

See the [13 December source recheck](SOURCES.md) for updated availability and open policy checks.

Keep private. Use the following copy only after the corresponding release services have passed review.

| Field | Draft |
| --- | --- |
| App Store name and Play title | SevenThree Hub |
| Apple subtitle | Cycle Speedway in one place |
| Play short description | Follow Cycle Speedway fixtures, live scores, standings and club news. |
| Apple keywords | cycling,racing,fixtures,results,standings,championships,clubs,marketplace,heats |
| Apple promotional text | Follow your club from the first fixture to the final standings. Check track times, race results and championship progress in SevenThree Hub. |
| Suggested category | Sports, subject to confirmation of principal use and community features |
| Support contact | seventhreehub@gmail.com |

## Shared long description

Follow Cycle Speedway throughout the season with SevenThree Hub.

Open Match Centre to check fixtures, venues and results. Follow live scores when a meeting has a scorekeeper providing updates. See how teams are doing in league standings, or follow a championship through its schedule, qualification stages and published results.

Find clubs and tracks, read club news and keep up with the sport through Featured articles and links to original creators. Browse the Marketplace for Cycle Speedway bikes and equipment.

You can explore public information as a guest. Eligible signed-in accounts can follow matches, apply to join a club and take part in community discussions. My Hub brings together personal fixtures, linked individual championship results, private track visits and self-reported personal times, subject to availability and account eligibility. Approved club members can respond to availability requests and see relevant updates. You can report inappropriate content and block members.

Coverage depends on the clubs, organisers and contributors providing information. The Marketplace connects members. SevenThree Hub does not process purchases or arrange delivery.

## Beta and reviewer materials

**What to test.** On the isolated build, compare your local time with track time, find an upcoming fixture, open a championship schedule and result, browse rules and use an assigned synthetic account to test member navigation. Report device model, OS, build number, steps and what happened. No real transactions, personal media or junior records. Remote delivery is disabled.

**Reviewer notes draft.** Guest access is available from the welcome screen. Matches → December 2026 → QA Adelaide State Carnival exercises public schedules and results in Phase 3. Check Past Matches → 2026 after December. Account-only flows need a dedicated non-admin login provided privately to the review channel. From a synthetic listing use Report or Block member. Settings → Profile & Club Memberships → Delete My Account is destructive. Supply a replaceable test identity. Verify paths and replace sample references for the actual submission environment. No public reviewer passwords or owner accounts.

## Release gates

- [ ] Confirm publisher, authority, copyright, support and durable privacy, terms and deletion URLs. Verify each on a signed-out phone. Prepare accurate age rating, audience, violence, external web, interaction and user-generated content answers. An adult pilot does not establish the final audience. Check applicable Play social app child-safety requirements, reporting point of contact and public safety standards. No Kids Category or family claims without review.
- [ ] Complete the [data worksheet](PRIVACY.md). Check Apple required-reason APIs and SDK signatures, privacy manifests, export compliance, Play declarations, SDK and target API deadlines, content ratings, restricted permissions and account-specific testing requirements in the respective consoles.
- [ ] Verify filtering, reporting, response coverage, blocking and account enforcement against [Apple 1.2 and 5.1](https://developer.apple.com/app-store/review/guidelines/) and [Play UGC](https://support.google.com/googleplay/android-developer/answer/9876937). Check account deletion and off-app flow. Confirm whether Play child-safety or UK online safety requirements apply with qualified review.
- [ ] The Phase 3 flag can enable Brillay even without a URL override. Keep fundraising out of the store beta until the recipient, external payment mechanism, Apple fundraising rules and Play payments policy are reviewed. Preserve financial independence. No claim that this is a registered charity. Physical marketplace sales are separate from fundraising.
- [ ] Capture genuine signed-build imagery in the current store dimensions, including iPad if supported. Suggested order is fixtures, live scoring, table, championship results, Club Hub and Marketplace. Use fictional adult content, licensed logos and photos, no private details, staging banners, fabricated scores presented as real or misleading push claims. Obtain separate promotional approval for Harleigh material. No assumed 33/18 partnership.
- [ ] Prepare invitation-only TestFlight and Play internal tracks with accurate test details, reviewed support contacts and credentials in secure fields. Keep invitations and distribution off. Google and ICO reference pages could not be retrieved in this session. Revalidate their current text and account-specific thresholds before uploading. Do not treat this document as store clearance.
