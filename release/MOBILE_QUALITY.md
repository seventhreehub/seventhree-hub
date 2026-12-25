# Mobile usability, accessibility and performance handover

**22 December 2026 baseline note.** This document preserves the recorded earlier design, rehearsal or evidence. The current frozen mobile development baseline is `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)). Use [current release status](README.md) and the [consolidated signed-device plan](SIGNED_DEVICE_ACCEPTANCE.md); do not execute older branch-specific instructions without reconciling them with the candidate. No production changes or distribution are authorised.

Baseline `89caf19b4cf71e0f60e3b2fc111c554e3e6e3ab0` from draft PR #23. Development is on `feature/mobile-usability-accessibility`, separate from the existing release and club administration drafts. The charcoal and orange palette, primary navigation, layout conventions and safeguarding rules remain in place. This change requires no migration, dependency or native build.

## Screen review and changes

| Screen or flow | Review and outcome |
| --- | --- |
| Welcome, sign-in, registration and recovery | Existing keyboard avoidance and age gate retained. Persistent field names, autofill hints, keyboard next/go, selected mode and agreement state give assistive technology the same information as the visible form. Registration still requires the existing confirmation and terms checks. |
| Home, bottom dock and More menu | Existing routes retained. A large type or narrow viewport gets a wrapped dock with selected-tab styling. The account and menu targets allow room for scaling. The drawer and report dialog expose labelled close or dismiss controls a screen reader can find. The report dialog scrolls at large type sizes. Home distinguishes news failure from a genuinely empty feed. |
| Match Centre, live scores, availability and championships | Match cards announce date/time, status, result and venue with the title. Share is a separate larger action. Availability choices and Upcoming/Past expose their selected state. The current match and championship read on refresh. Existing offline scoring and publication controls apply unchanged. |
| Standings, News, Featured and regulations | Legacy standings rows load on first use, returning distinct loading and retry states. Refresh targets the visible section. Regulations and championship detail refresh without resetting their local selection. Existing Featured display and rights checks remain. |
| Clubs, directory and delegated administration | Existing management paths remain. Shared picker labels, touch sizes and outlines improve selection and forms across these screens. The separate membership changes remain in draft PR #24. |
| Marketplace | Search and filters run against the authorised loaded set before applying the display limit. The first 16 matches mount one preview image each. Listing details keep the complete gallery. Share, listing details and selling status are separate controls. A stale selling-status change prompts refresh. |
| Discussions and safety | Discussion loading, genuine empty and failed reads are distinct. Replies use an index based on the existing filtered view. Reactions announce label, count and selection. Reporting keeps the existing scope and confirmation. The access gate offers a manual retry and continues to restrict offline access to the existing scoring path. |
| Settings, help and legal | Shared label and button treatment applies. Sign-out, privacy, blocked members, deletion and support paths were reviewed. Check signed hardware for screen-reader order, links and touch targets. |

## Reproducible before-and-after evidence

Run `node scripts/measure-mobile-quality.mjs` from the app checkout.

The read counts follow the baseline and candidate request paths for the scenarios below. They assume an existing adult profile, a manual standings season and successful responses. They count data reads, excluding token refresh and notification permission or delivery. The Marketplace counts use 120 synthetic eligible listings with three legacy photos each. They describe mounted elements, without assuming a platform-specific network-cache hit rate.

| Metric | Baseline | Candidate |
| --- | ---: | ---: |
| Guest startup data reads | 9 | 7 |
| Adult startup data reads | 21 | 19 |
| Adult manual standings refresh reads | 20 | 5 |
| Adult News refresh reads | 20 | 4 |
| Initial Marketplace cards in the synthetic case | 120 | 16 |
| Initial Marketplace image components in the synthetic case | 360 | 16 |
| Dark input boundary contrast | 1.59:1 | 3.74:1 |
| Light input boundary contrast | 1.33:1 | 4.00:1 |
| Dark danger text against the elevated surface | 4.05:1 | 5.74:1 |

A Cloud Node run indexed 600 profiles and 1,200 memberships, then looked up 120 authors. Median work was 0.322 ms before and 0.125 ms after, including construction of the index each time. The real index is reused across renders while its inputs are stable. This is a synthetic lookup timing. Cold-start latency, native frame time, image memory and accessibility announcements need measurement on signed devices.

Explicit refreshes and mutations still read through Supabase. A late response becomes invalid when a newer request starts for the same resource or the identity changes. Account transitions clear account-scoped Marketplace rows and secondary read status. Protected reads continue to use the existing account gate and database policies. Marketplace uses incremental display of the current result set. Server-side paging and native image-cache tuning are outside these changes.

## Signed-device acceptance

Capture before-and-after screens from the exact base and candidate at the same normal and maximum practical font settings. The Cloud review had no runnable iPhone or Android target for genuine screenshots. Use fictional data and the isolated backend.

1. On iOS and Android, use VoiceOver or TalkBack with default and large system text. Navigate Home, Matches, News, Clubs and More, then dismiss the drawer, picker and report dialog. Check headings, selected states, independent Share/Mark as sold controls, readable labels and the wrapped dock on a narrow handset. Repeat in light and dark themes and with reduced motion.
2. Exercise sign-in, registration, reset, fixture date/time, listing title/price and discussion reply with the keyboard and password manager visible. Verify the highlighted field and submit button remain reachable. Confirm checking terms is announced and hardware back closes or escapes the active overlay.
3. On news, standings, Marketplace and Discussions, compare loading, no results and connection failure, then restore connectivity and retry. Switch accounts while a read is pending. Confirm a former account's rows do not reappear. Refresh a fixture, championship, regulation filters and listing details and check that the correct selection stays visible.
4. Load a synthetic Marketplace with 120 listings. Search for a match initially beyond the displayed batch, use Load more, open a gallery, and return to the original results. Profile cold starts, scroll frame time and image memory on matching builds. Preserve the existing offline scoring acceptance, including force-quit recovery and the requirement to reconnect before saving.

## 1.0.0 visual review candidate

Baseline 8ff4d59. The mobile palette and layout helpers feed existing screens. Scores stay as supplied text. Manual and automatic tables use the same presentation with caller-supplied positions and unrounded points. Only changed detail scores fade briefly when motion is enabled. No changes to data sources or scoring rules are required.

Run `node --test tests/sports-presentation.test.mjs` for sports layout, status and opaque text contrast, then `npm test` for integration. The existing synthetic measurement script still models 7 guest and 19 adult startup reads, 5 manual standings and 4 news refresh reads, and 16 initial previews across 120 listings. These are counts, not latency measurements. Glass, haptics, native text metrics, assistive technologies, scrolling and image memory remain subject to [signed acceptance](SIGNED_DEVICE_ACCEPTANCE.md). No emulator or signed capture was available in this review.

### Deferred proposals for 1.1.0 or later

Interactive score progression graphs, heat-by-heat visualisations, advanced club comparisons, historical points progression, enhanced sporting analytics, further championship visualisation and global search improvements require separate approval and scope.
