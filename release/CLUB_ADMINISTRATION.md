# Mobile club administration handover

**22 December 2026 baseline note.** This document preserves the recorded earlier design, rehearsal or evidence. The current frozen mobile development baseline is `1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)). Use [current release status](README.md) and the [consolidated signed-device plan](SIGNED_DEVICE_ACCEPTANCE.md); do not execute older branch-specific instructions without reconciling them with the candidate. No production changes or distribution are authorised.

Branch `feature/mobile-club-administration` is based on accepted PR #23 commit `89caf19b4cf71e0f60e3b2fc111c554e3e6e3ab0`. Keep it as a separate draft until reviewed. The feature uses existing club roles and capability grants. It introduces no payments, federation eligibility decisions or junior registration changes.

## Workflow

- **Clubs → Join requests** and **Club Hub → Membership requests** open the same club-scoped queue. Search by name. The approved roster also filters by role. Lists page 25 records at a time and can be refreshed.
- Approve, decline, role changes, removal and self-withdrawal use the same checked database action. The action compares the membership revision after locking the row. A stale approval cannot change or delete a newer decision. The app refreshes the list and prompts the official to review the current state. Decline and removal ask for confirmation. A former member keeps their account and can request to rejoin.
- Scoped managers and membership delegates can review ordinary requests and basic role tags. Club secretaries and Global Admins retain the wider manager and removal actions. Protected officer roles require a Global Admin. Use the existing guardian workflow where it applies.
- **Club management → Membership history** shows recorded requests, decisions, role changes and exits. The projection omits actor and member IDs. Names are shown only where a current membership and the existing visibility rules allow them. History begins at migration. Older global audit entries are preserved.
- A Global Admin can review active and recently revoked grants. The server checks the scope, keeps grant details immutable and dates revocation itself. A different scope is issued separately. Grant and revocation entries appear in the existing audit log.
- **Training and availability** and **Fixtures and scorekeepers** filter by title, venue, competition and date. Use **All dates** for old fixtures without a verified time. Secretaries and approved club managers can review named replies for their club. Training uses the existing timezone-aware schedule editor, checks the current revision and preserves RSVP rows when details change. Removing or leaving an approved membership clears that rider’s future replies only where no other participating membership qualifies. Historic replies and the underlying sporting records stay intact.
- Announcements and training writes are audited by the database. Removing an announcement now checks for an actual deleted row. The UI distinguishes a published in-app announcement or availability request from Phase 3 simulated phone alerts.

## Staging and rollback

Apply `20261219112355_club_administration_workflow.sql` after the controlled-admission and Match Centre reliability migrations on the matching isolated release candidate. Pair the client with this migration. The previous client uses direct administrative membership mutations. The new schema requires the checked action.

The synthetic Phase 3 audit uses the existing Alder Vale and Birchbridge fixture clubs. It exercises real PostgreSQL RLS and functions with synthetic session claims, checks private history, grant immutability and attendance retention, compares existing fixture and standings records, and rolls back. [Reproducible SQL audit](../supabase/audits/club-administration.sql)

Before any approved rollout, take the same private backup and restore precautions as the release candidate. For rollback, pause membership edits and retain membership activity and audit evidence. Restore a compatible client and database workflow together. Do not discard the history or change verified fixtures, grants or past attendance as a rollback shortcut. [Release candidate procedure](INTEGRATED_RELEASE_CANDIDATE.md#deployment-and-rollback)

## Mobile acceptance

1. As a secretary, open a synthetic club from **Clubs → Join requests**. Search a pending applicant and approve them. From another secretary or manager session, try the stale decline and confirm the newer decision remains.
2. Find the approved rider by name and role. As a scoped delegate, edit a basic tag. Confirm there is no manager, protected officer or removal action. As the secretary, remove an ordinary member and verify the history and rejoin path. Confirm an unrelated club official cannot see the roster or history.
3. As Global Admin, issue a club grant, revoke it and inspect the revoked list. Refresh **My admin tools** on the former delegate’s phone and check that a stale screen cannot save.
4. Create and edit a synthetic training session with a rider reply. Verify the time preview, filters and retained reply. Try a stale training edit. Remove the rider from that club and confirm that the future response is cleared while historical and other eligible club responses stay intact.
5. Publish and remove a targeted fictional announcement. Check visibility, confirmation and zero genuine push delivery. Verify the audit entries and test error and refresh behaviour after losing connectivity.

## Decisions before rollout

Agree how long to retain membership activity and whether any old audit entries should be made visible to clubs. Decide separately whether to introduce training cancellation or notifications on schedule amendments. Existing notification preferences, safeguarding appointments and federation rules remain governed by the release process.
