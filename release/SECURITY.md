# Isolated security review · 12 December 2026

**Current direction, 13 December** · [Controlled production beta](CONTROLLED_BETA.md) and [safety drafts](CONTROLLED_SAFETY.md) supersede conflicting earlier instructions below. [Evidence and open gates](CONTROLLED_EVIDENCE.md). No distribution.

[13 December follow-up](ADVISOR_REVIEW.md) supersedes the scan counts below. Owner rights remain under review.

Scope is the mobile client, its package lock and Phase 3 project djinsuxoqmbuxorfiqzd. No production inspection or changes. The accepted a708b0dd client remains on #19. This candidate changes only blocking behaviour in the client and database. Prior acceptance does not cover the patch.

## Dependency decision

**Retain the lock. Monitor build tooling.** SHA-256 of package-lock.json on both source snapshots was 8d90f68a2fd6ca004d49c53e0f8fa2de5665139b9ea615996daa4ae1505a7a9e. Two npm audit runs reported 35 and 3 moderate package findings respectively across 577 dependencies. Both had zero high/critical findings and exactly the same two underlying advisories. The difference is in the list of dependent packages npm propagated them to. No evidence of remediation between runs. The first offered no automatic fix. The second proposed Expo 52.0.49, a major downgrade from 58.1.3. Neither force-fix nor an untested override is appropriate.

The [35-row inventory](dependency-review.csv) records npm's immediate attribution and both run memberships. npm ls minimatch --all showed expo 58.1.3 → @expo/fingerprint 0.22.0 → minimatch 10.2.6. The lock contains one minimatch installation. Fingerprinting constructs Minimatch objects for file and directory ignore patterns in build/utils/Path.js. No direct import in app code or Edge Functions was identified.

| Advisory | Relevance |
| --- | --- |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) · glob handling can exhaust resources | Installed version in affected range. A build evaluating untrusted patterns could stall. Review changes to ignore files, build scripts and dependencies before running them. Never supply member content as patterns. |
| [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) · escaped patterns may not match literally | Installed version in affected range. No direct use of minimatch.escape in the inspected fingerprint path. Treat path exclusion as a convenience, never as a secret boundary. Inspect the build upload separately. |

Offline mobile exports with dummy Phase 3 settings and source maps were generated for the accepted code and candidate. In each run 1,326 iOS and 1,328 Android source entries contained zero minimatch or @expo/fingerprint module paths. No route from app input to this build-time path was found. This does not certify the native dependency graph, CI runner, or future OTA updates. Keep signing material out of untrusted jobs. Check again before signing and when Expo updates. Test any compatible upstream fix on a separate branch with clean install, Doctor, unit tests and both exports. Keep private maps out of Git and store uploads.

## Confirmed privacy defect and remediation

Member-only contacts and comments previously allowed all authenticated readers. Blocking filtered app lists but did not restrict cross-block contact reads or posting a new comment on the other party's listing. A previously open detail could still hold a contact. The pre-change [transaction test](../supabase/audits/beta-safety.sql) failed at “Blocker sees contact”.

[marketplace_block_privacy](../supabase/migrations/20261212222000_marketplace_block_privacy.sql) was rehearsed under rollback and applied **only to Phase 3**. Three restrictive policies complement existing grants. A stable private helper uses the authenticated caller, checks either direction and discloses no block list. RLS hides seller contacts, hides comments where either author or seller is blocked, and prevents new comments on blocked listings. Moderator resolution still uses the privileged checked RPC. The client closes the affected seller or author detail, cancels a reply addressed to that person, invalidates pending reads and ignores responses from a previous login.

The transaction passed after migration, including ordinary access, unrelated buyers, comment filtering, blocked posting, report confidentiality, denial of ordinary moderation, one audited removal, idempotent retry, unblock and guest denial. No test listings remained. No account was added or removed. Three Node handler tests cover cached state, failed writes, session changes and stale block list reads. Total 72/72 with the six existing deletion-path tests. Expo Doctor 20/20, online package compatibility current, TypeScript no-emit JS integration check passed. Scoped ESLint zero errors and four existing hook dependency warnings. Both candidate JS exports passed (1,350 iOS and 1,354 Android modules). No native signing or notification delivery.

**Remaining limits.** Public listings and public discussions can be seen signed out. Forum hiding is a local visibility control. A block cannot recall previously disclosed details, screenshots or another device's cache. Other signed-in users can still see optional contact details. A blocked person may infer a change in access. Blocking is neither a suspension nor a child access control. Verify any affected third-party listing conversation and forum reply on hardware before pilot. If a regression occurs, pause marketplace testing and preserve server restrictions while fixing forward. Revert the client independently if necessary. Reverting the three policies would restore broad access. Only consider that in an isolated closed project after alternative protections and review, then remove the helper after policy dependencies. Re-run the audit before reopening.

## Remaining checks

All inspected ordinary public-schema tables had RLS enabled. This alone cannot prove every policy correct. Storage metadata showed public club-logos and discussion-photos, private club-discussion-photos, featured-media and regulation-pdfs. The public photo insert rule requires the caller's own folder. Do not promise removal of all copies or links. Review existing public legacy objects, role scopes, backup restore, signed URL expiry, denial of non-member access and actual storage deletion before production. No legacy files moved. See [safeguarding](SAFEGUARDING.md) and [cutover](CUTOVER.md).

## Supabase advisor review

- One error-class finding on club_leaders_public. The owner-context view reads approved secretaries and managers, including a user_id the mobile card never selects. Both guest and member roles had permission to select it. [Column minimisation](../supabase/migrations/20261212234000_minimise_public_officers.sql) removes broad SELECT and allows only club_id, full_name and roles. Rehearsed and applied to Phase 3 only. [Guest and member checks](../supabase/audits/beta-officers.sql) passed, including denial of the identifier. Existing callers selecting an explicit user_id or wildcard may break. Inspect all legacy clients before rollout. Prefer changing callers to explicit safe fields. Keep restrictions on rollback. The view still uses owner rights, so the advisor finding is not closed. Review ownership and the approved-name publication basis before broader access. Do not grant direct roster or profile access to silence the warning.
- Six informational RLS-without-policy entries concern notification or publication claim tables. Default-deny is appropriate for backend-only records. Do not create broad client policies.
- Two anonymous and 15 authenticated definer function warnings. Anonymous has_club_role and is_admin use the caller's identity. Authenticated routines include standings, profile, role and club operations. Existing targeted permission tests cover subsets, not all combinations. Check each execute grant, fixed search path, caller check and role scope before rollout. Disabling all would disrupt normal operations.
- Leaked-password protection is flagged off. No paid upgrade. Verify current password strength, email verification, recovery throttles and abuse monitoring before expansion. Do not claim compromised-password screening.

Isolated guest REST check with zero returned rows requested the launcher's club_id and app's club_id,full_name,roles projections. Both returned HTTP 200. A request for user_id returned HTTP 401. No names or IDs were collected.

## 27 December 2026 · v1 branch findings

| Finding | Disposition | Residual review |
| --- | --- | --- |
| B1 high, switches | Confirmed missing surface checks. Candidate migration 49 makes both policies restrictive for all ordinary operations across seven tables. Read and write checks also apply to admins operating as authenticated clients. The client requires explicit adult and enabled flags. | Hosted rehearsal rolled back. Apply only after approval. Recheck definer functions, service role, moderator access and legacy links separately. |
| Junior access | Existing admission band already fails closed for juniors while disabled. Additional database constraint prevents activation in 1.0. Registration has adult declaration only. | Self-declaration alone cannot establish age. Verify invitations, age disputes, applicable minimum ages and personal review. |
| B2 high, environments | Acceptance functions and client were deliberately isolated and could not be promoted unchanged. Offline overlay preparation and canonical mappings in CUTOVER.md. | Keep real notification dispatch blocked. A reviewed production build and rehearsal are still required. |
| B3 high, disclosures | The prior public-photo and junior wording conflicted with intended access. Revised legal.js is draft text only. | Controller, publisher, Federation role, territories, lawful bases, transfers, retention, complaints and store disclosures need review. |
| Auth persistence | Plain AsyncStorage replaced by authenticated encryption with a device-only SecureStore key and per-slot associated data. Legacy unsealed values invalidated on read. Offline scoring reads the same session store. | Test upgrade, reauthentication, sign-out while locked, reinstall and local deletion. Revocation must be verified on reconnect. An offline phone cannot discover a new suspension immediately. |
| Media / account deletion | Legacy fixture references block deletion intentionally to prevent silent loss. Keep manual redaction and review paths. Routine cleanup stops on folders, failed deletes or unchanged batches. A failed upload can leave unfinalised private bytes. | Reconcile each bucket against reservations and official references with access paused. Never delete on an ambiguous timeout. Obtain a retention decision and preserve sporting records. No production cleanup authorised. |
| Notification input | Body validation already rejected null and arrays. Defensive clipping and token extraction now tolerate null values. Seller comment claims use caller RLS and the Marketplace flag. | No new recipient or reply subscription. Check opt-ins, blocks, age, quotas, deduplication and denial on real deployment candidate with simulated delivery. |
| Dependency audit | 37 moderate baseline entries, 3 remaining with the candidate lock, zero high or critical. The remaining dependency path is Expo, fingerprint and minimatch. Two upstream advisories are discussed above. | No evidence of a member-controlled glob reaching fingerprint. Restrict build inputs and monitor compatible patches. Avoid unrelated forced upgrades. |

### Security review before promotion

- [ ] Retest invitation replay, closed registration, missing or disputed age, suspended and banned sessions. Verify no protected data persists after account switch, foregrounding or deletion.
- [ ] Verify grant and role revocation with stale JWTs across unrelated clubs. Confirm roster, application history, moderation confidentiality, conflicts and appeal authority.
- [ ] Check every switch independently by PostgREST, RPC, Storage and Edge. Include privileged reads, background refresh, cached signed links, inactive sessions and hidden media. Test moderator cleanup without ordinary access.
- [ ] Verify missing, oversized, malformed and metadata-bearing files, inspected JPEG bytes, withdrawal and denial after revocation. Confirm both orphan directions and account deletion interrupted before and after login removal.
- [ ] Confirm signed-device key storage, protected offline drafts and draft conflict resolution. Check notification privacy, blocked recipients, replay and no outbound delivery.
- [ ] Reassess link redirects and WebViews, existing throttles, service logs, database grants, advisor warnings and deployment secrets independently. Review of selected flows here is not a penetration test or full policy certification.

### Third review controls

Use [the register](SH-register.csv) for remaining restrictions. Require an uninvolved reviewer for migrations, account checks, privileged routines, uploaded content, release environments and signing. Record reviewer, commit, negative tests and unresolved objections. SH-05 removes client-supplied audit identities. Audit events record a server-determined operation, ID and authenticated actor without copying titles, names or free text. Never rely on historical actor labels as proof. Legitimate high-volume changes can still generate many rows.

Listing comments retain seller-only notification scope. Buyer participation does not authorise disclosing another buyer's identity or sending alerts outside existing preferences. Genuine delivery remains disabled.

The [Supabase pricing table](https://supabase.com/pricing) lists 500,000 included Free Edge invocations. At 20 protected image requests per active person per day for 30 days, five people use 3,000 (0.6%), ten use 6,000 (1.2%) and 500 use 300,000 (60%). At 40 per day the latter uses 600,000 (120%). These are scenarios before uploads, retries, other functions and projects. Check actual shared usage and egress weekly, pause expansion at 70% projected use and investigate before raising any limit. Preserve permission checks on every retrieval.
