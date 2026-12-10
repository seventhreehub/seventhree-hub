# International mobile development

## Fixture reports

Match Centre exposes multiple attributed links on the fixture detail screen beside the existing original report. The app opens public HTTPS sources in the device browser. Links use the same fixture visibility as their parent. The database grants creation, editing and removal to existing fixture editors, records each change in the existing audit log, and prevents a link from being reassigned to another fixture. Scorekeeper-only access does not grant editing.

Migration `20261210090619_fixture_report_links` adds the table and URL validator. In Phase 3, the transactional audit verified guest reads, two links per fixture, duplicate and invalid URL rejection, the scorekeeper boundary and audit rows. Synthetic fixtures, profiles and links were rolled back.

Apply the migration before distributing an app build using the new section. To recover from an app regression, revert the app change and leave the additive table available. Keep any entered links before removing the table. No legacy fixtures or reports are changed by this migration.

## Future website work

Use the shared Supabase interface for championships, schedules, results, progression, organisers, rules, external reports, Featured associations, result exports and publicity graphics. Add public deep-link destinations for confirmed results when the website phase is authorised. Desktop can use additional space for administration and stage relationships.

Website-only backlog includes the Get Into Cycle Speedway guide, directory and track-map links, and public beginner/taster discovery using opt-in club events, equipment and loan guidance, age, cost, venue, dates and external contact or booking. Historical results and honours remain subject to source agreements. Volunteering is excluded.
