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
