# International mobile development

## Fixture reports

Match Centre exposes multiple attributed links on the fixture detail screen beside the existing original report. The app opens public HTTPS sources in the device browser. Links use the same fixture visibility as their parent. The database grants creation, editing and removal to existing fixture editors, records each change in the existing audit log, and prevents a link from being reassigned to another fixture. Scorekeeper-only access does not grant editing.

Migration `20261210090619_fixture_report_links` adds the table and URL validator. In Phase 3, the transactional audit verified guest reads, two links per fixture, duplicate and invalid URL rejection, the scorekeeper boundary and audit rows. Synthetic fixtures, profiles and links were rolled back.

Apply the migration before distributing an app build using the new section. To recover from an app regression, revert the app change and leave the additive table available. Keep any entered links before removing the table. No legacy fixtures or reports are changed by this migration.

## Future website work

Use the shared Supabase interface for championships, schedules, results, progression, organisers, rules, external reports, Featured associations, result exports and publicity graphics. Add public deep-link destinations for confirmed results when the website phase is authorised. Desktop can use additional space for administration and stage relationships.

Website-only backlog includes the Get Into Cycle Speedway guide, directory and track-map links, and public beginner/taster discovery using opt-in club events, equipment and loan guidance, age, cost, venue, dates and external contact or booking. Historical results and honours remain subject to source agreements. Volunteering is excluded.

## Rules & Regulations

The Rules & Regulations library in the navigation menu (Open all sections) searches document metadata and filters by country, region or linked league. It identifies current and superseded issues and displays source verification and effective dates. The source opens in the device browser or PDF viewer. The app does not copy or cache the document. Global Admins may delegate the standalone Manage Rules & Regulations capability. A new draft preserves the citation for an older published version. League links refer to individual versions.

Migration `20261210090722_regulations_library` follows the fixture report URL validator and the earlier Featured grant constraint change. The Phase 3 audit verified delegated writes, draft visibility, historic public versions and immediate grant revocation. Before rollout verify each source and version, and preserve all published references during app rollback. No documents are seeded as current by the migration.

## Championship data and integration

The Match Centre groups published editions. Fixtures keep their existing identities, official match details, track timezone, Club Hub visibility, follow links and media. Countries and subdivisions are explicit. Editions can span years and contain multiple category formats. Stage meetings reuse timezone-aware fixtures, including simultaneous meetings and multiple venues. Separate entry codes and team records let one club field more than one entry. A separate private roster can associate an account without requiring one. Account deletion clears that optional relationship without deleting sporting results.

New migrations depend on the fixture-link validator, Rules & Regulations and the timezone-aware fixture migration in PR #10. The championship app branch copies its verified date formatter so preview displays share the same implementation. Fixture creation with the timezone selector still needs the complete PR #10 integration.

Organisers can configure stages from basic templates, link fixtures, set entries and draws, add source links, review and publish a draft, publish structured official results, preview qualification and confirm it independently of the draw. Preview supports positions, points, aggregate points, best results across groups, manual, direct, seeded and run-off decisions. A calculation requires an explicit verified source link. The server flags ties at the boundary and keeps request IDs, immutable result revisions and the source revisions used for a decision. Corrections with downstream activity require explicit reconciliation and preserve subsequent decisions and results.

Database interfaces include `championship_editions`, `championship_categories`, `championship_stages`, `championship_meetings`, `championship_entries`, `championship_draws`, `championship_routes`, `championship_route_sources`, `championship_qualifiers`, `championship_result_revisions` and `championship_result_rows`. Public read policies follow edition visibility. Private rosters are available only to scoped entries administrators. API writes use distinct capabilities on the existing `admin_grants` table. The server checks Global Admin, specific championship, country, country-plus-region, league, or host club scope. New country scopes are limited to championship capabilities.

Harleigh is a potential contributor. Suggested first grants, after written owner approval, are existing club-scoped fixture or club-information rights only for named Australian clubs and separate championship permissions only for agreed events. Add an AU or AU:South Australia championship grant only when the actual remit warrants it. Each capability is separately revocable. Leave membership, reporting, Featured and Global Admin rights outside those grants unless independently approved.

There are no historical imports, no production grants and no new store activation. Apply #10 and the report-link migration before Rules & Regulations and championship migrations. If Featured is included, apply its existing grants migration before Rules & Regulations. The matching send-push candidate follows the championship follow/outbox migration. Roll back the mobile release first if necessary and keep additive data and audit history. Disable dispatch by restoring the previous Edge Function after retaining the outbox. Do not reverse fixture timezone backfills through this feature.

The Phase 3 transaction exercised AU scope and UK isolation, simultaneous Australian qualifiers, an international venue, a 2026/27 edition, draft visibility, private roster, distinct draws, fractional aggregate points, qualification ties, idempotent publish and confirmation, consequence preview, stale result detection, separate copy and notification deduplication. Live mobile push, signed installation and physical device verification remain pending.

## Exports and publicity

Matches with a recorded official publication unlock a native summary, CSV, print and branded PNG preview. The official-publication query exposes a boolean without exposing publisher or notification data. Legacy individual scores are exported with anonymous row labels. Team summary parsing limits output to the fixture's known clubs and numeric scores, with an in-app link fallback if the data is incomplete. Avoid sharing ad-hoc organiser text with personal details. Public championship exports use reviewed display labels or protected entry codes. Print HTML escapes all supplied fields and CSV protects text cells against formula interpretation.

Upcoming fixtures, verified weekend fixtures, league standings, finals, official championship results and winners can also be previewed. Graphics paginate at eight rows. They use existing SevenThree Hub colours and show track times for fixture announcements. CSV shares through the device, and PNG rendering happens locally. The website needs verified HTTPS destinations for championship and result sharing before an app can include them. Match exports can use the existing app link.

Published Featured posts with eligible source links may be shown in a matching championship through existing fixture, host club or league associations. The public Featured switch is obeyed, and an external source opens only after user action. Direct championship associations and opening in-app only articles from a championship await the final Featured integration. Its existing embed switches, attribution and safeguarding review remain in force.

## Consolidated device acceptance

Use an isolated build and synthetic records. On iOS and Android, exercise the following in light, dark and system modes, with screen-reader navigation and larger text where available.

1. Follow an Australian championship across a year boundary. Confirm the card groups meetings, fixture details are reachable from Schedule, and Club Hub still shows club fixtures. Change the device timezone and verify Adelaide track time and the equivalent local time. Confirm the current stage, provisional live label, postponed/cancelled status and final classifications.
2. Use separate organiser, scorekeeper, entry administrator and guest accounts. Verify grant and revocation while the app is open, an AU administrator’s ability to manage the agreed edition, refusal of a UK or Polish action and the private-roster boundary.
3. Create a short final and a multi-stage competition with different individual, pairs and team categories. Link timezone-aware fixtures, create distinct team entries from one club, assign official draws, preview and publish. Copy a previous season and confirm that historical entries, results and fixtures are absent from the copy.
4. Record an individual score and an ordinary team score through the existing fixture screens. Publish separate structured championship results, resolve a tied qualification manually and enter a fresh draw. Check that live scores never appear as official. Amend an earlier result after a subsequent draw or result exists and confirm that the published subsequent meeting is preserved.
5. Follow a championship with alerts off, then on. Test schedule, live, final, result and progression delivery on signed devices, blocked users, account switching, removal of notification permission, repeats, and notification taps from a closed app. Verify the existing local reminder preference and timezone behaviour.
6. Open multiple reports for one fixture alongside an original report. Add and revoke a regulations editor and check current and previous rules, competition associations, guest search and filters, and offline or unavailable-source fallback. Check a credited Featured source while its public switch is enabled in isolation.
7. Share a match link, anonymised scores, championship results, league standings and a spreadsheet. Print a long table. Generate fixtures, a weekend preview, a final, results, standings and winners graphics. Inspect the saved 1080 × 1350 files and each page for long names, legibility and private rider information.
8. Compare ordinary matches, previous league standings, genuine club photos and the existing website-facing backend models against the pre-development inventory before any production approval. Complete signed device and store disclosure checks separately from JavaScript export checks.

## Integration and verified release boundary

Review PRs #12–15 in order, then integration PR #16 for the resolved PR #10 timezone and dependency changes. Scope of the integrated stack is mobile and its shared backend. Review #2 for international directory visibility and #1 independently for the two verified league formulas. Preserve the dormant Featured switches and review #9 separately because it also contains earlier website work outside this mobile phase.

The integration preview covers guest grouping, track/local times, the stage path, rules discovery and an official result export preview with fictional entries. The earlier mobile stack passed 31 regression tests and both native bundles. The timezone integration passed 37 tests locally. Phase 3 send-push v2 matched the checked-in candidate, retained JWT verification and returned HTTP 401 without a session. The outbox check did not send notifications. Published historical standings, fixture records, photographs and existing accounts were not changed.

The initial editor retains a manual path for unsupported scoring. Confirmed downstream decisions are preserved rather than reopened automatically. Browser/PDF-viewer access is available for regulations; authorised offline caching and integrated PDF browsing are deferred. Advanced graphical bracket controls and automated Featured-to-championship editorial associations remain follow-up work. Store compliance, physical-device testing, final fixture jurisdiction and source validation, and the production deployment decision remain open.
