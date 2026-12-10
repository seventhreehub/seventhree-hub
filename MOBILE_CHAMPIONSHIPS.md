# International mobile development

## Fixture reports

Match Centre exposes multiple attributed links on the fixture detail screen beside the existing original report. The app opens public HTTPS sources in the device browser. Links use the same fixture visibility as their parent. The database grants creation, editing and removal to existing fixture editors, records each change in the existing audit log, and prevents a link from being reassigned to another fixture. Scorekeeper-only access does not grant editing.

Migration `20261210090619_fixture_report_links` adds the table and URL validator. In Phase 3, the transactional audit verified guest reads, two links per fixture, duplicate and invalid URL rejection, the scorekeeper boundary and audit rows. Synthetic fixtures, profiles and links were rolled back.

Apply the migration before distributing an app build using the new section. To recover from an app regression, revert the app change and leave the additive table available. Keep any entered links before removing the table. No legacy fixtures or reports are changed by this migration.

## Future website work

Use the shared Supabase interface for championships, schedules, results, progression, organisers, rules, external reports, Featured associations, result exports and publicity graphics. Add public deep-link destinations for confirmed results when the website phase is authorised. Desktop can use additional space for administration and stage relationships.

Website-only backlog includes the Get Into Cycle Speedway guide, directory and track-map links, and public beginner/taster discovery using opt-in club events, equipment and loan guidance, age, cost, venue, dates and external contact or booking. Historical results and honours remain subject to source agreements. Volunteering is excluded.

## Rules & Regulations

The More menu library searches document metadata and filters by country, region or linked league. It identifies current and superseded issues and displays source verification and effective dates. The source opens in the device browser or PDF viewer. The app does not copy or cache the document. Global Admins may delegate the standalone Manage Rules & Regulations capability. A new draft preserves the citation for an older published version. League links refer to individual versions.

Migration `20261210090722_regulations_library` follows the fixture report URL validator and the earlier Featured grant constraint change. The Phase 3 audit verified delegated writes, draft visibility, historic public versions and immediate grant revocation. Before rollout verify each source and version, and preserve all published references during app rollback. No documents are seeded as current by the migration.

## Championship data and integration

The Match Centre groups published editions. Fixtures keep their existing identities, official match details, track timezone, Club Hub visibility, follow links and media. Countries and subdivisions are explicit. Editions can span years and contain multiple category formats. Stage meetings reuse timezone-aware fixtures, including simultaneous meetings and multiple venues. Separate entry codes and team records let one club field more than one entry. A separate private roster can associate an account without requiring one. Account deletion clears that optional relationship without deleting sporting results.

New migrations depend on the fixture-link validator, Rules & Regulations and the timezone-aware fixture migration in PR #10. The championship app branch copies its verified date formatter so preview displays share the same implementation. Fixture creation with the timezone selector still needs the complete PR #10 integration.

Organisers can configure stages from basic templates, link fixtures, set entries and draws, add source links, review and publish a draft, publish structured official results, preview qualification and confirm it independently of the draw. Preview supports positions, points, aggregate points, best results across groups, manual, direct, seeded and run-off decisions. A calculation requires an explicit verified source link. The server flags ties at the boundary and keeps request IDs, immutable result revisions and the source revisions used for a decision. Corrections with downstream activity require explicit reconciliation and preserve subsequent decisions and results.

Database interfaces include `championship_editions`, `championship_categories`, `championship_stages`, `championship_meetings`, `championship_entries`, `championship_draws`, `championship_routes`, `championship_route_sources`, `championship_qualifiers`, `championship_result_revisions` and `championship_result_rows`. Public read policies follow edition visibility. Private rosters are available only to scoped entries administrators. API writes use distinct capabilities on the existing `admin_grants` table. The server checks Global Admin, specific championship, country, country-plus-region, league, or host club scope. New country scopes are limited to championship capabilities.

Harleigh is a potential contributor. Suggested first grants, after written owner approval, are existing club-scoped fixture or club-information rights only for named Australian clubs and separate championship permissions only for agreed events. Add an AU or AU:South Australia championship grant only when the actual remit warrants it. Each capability is separately revocable. Leave membership, reporting, Featured and Global Admin rights outside those grants unless independently approved.

There are no historical imports, no production grants and no new store activation. Apply #10 and the report-link migration before Rules & Regulations and championship migrations. If Featured is included, apply its existing grants migration before Rules & Regulations. The matching send-push candidate follows the championship follow/outbox migration. Roll back the mobile release first if necessary and keep additive data and audit history. Disable dispatch by restoring the previous Edge Function after retaining the outbox. Do not reverse fixture timezone backfills through this feature.

The Phase 3 transaction exercised AU scope and UK isolation, simultaneous Australian qualifiers, an international venue, a 2026/27 edition, draft visibility, private roster, distinct draws, fractional aggregate points, qualification ties, idempotent publish and confirmation, consequence preview, stale result detection, separate copy and notification deduplication. Live mobile push, signed installation and physical device verification remain pending.
