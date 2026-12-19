# Phase 3 database review · 13 December 2026

Read-only [Supabase Security Advisor](https://supabase.com/docs/guides/observability/advisors) and catalogue review of djinsuxoqmbuxorfiqzd against #21. **0 errors, 18 warnings, 6 informational.** No production inference. Severity below is our assessment of potential harm and current exposure. Function execution rights alone do not demonstrate a bypass. No destructive or adversarial testing performed.

## Two anonymous and fifteen authenticated warnings

Each row counts once per listed function per role. All 15 distinct SECURITY DEFINER functions have a configured search path. Retain only trusted schemas, qualify objects, review ownership and prevent untrusted schema creation. These functions can operate with elevated rights even under RLS. Enforce caller and object checks inside them. Recheck effective grants including PUBLIC and inherited access after migration.

| Routine and role | Impact and realistic exposure | Required action |
| --- | --- | --- |
| is_admin, has_club_role · both roles, four warnings | Low. Caller identity and approved role checks. Guest lacks a user identity. No arbitrary subject lookup seen. | Map guest policy dependencies. Test null identity denies, then revoke unnecessary guest execution without breaking public reads. |
| is_app_admin, is_approved_club_member · signed in | Low for caller predicates. Different admin sources could leave stale privileges. | Compare base and approved roles after revocation. Test pending membership and removed admin. |
| has_permission, can_moderate, can_create_league · signed in | Medium. Active scope grants, moderation wrapper and global or regional standings grant for league creation. A repeated region label across countries merits review. | Verify resource checks at each write. Test revoked grants and same-name regions before international delegation. Prefer stable scope IDs. |
| app_list_profiles · signed in | High privacy priority. Ordinary callers can obtain directory identifiers, names and roles through intended access. Email limited to admins. Potential enumeration requires only membership. | Fictional pilot only. Before real users restrict fields and audience by purpose, check blocking, pagination and rate limits. Exclude juniors from lookup. Test web and app callers. |
| correct_profile_name · signed in | Medium residual, high integrity impact. Global guard, reason and audit reduce exposure. | Verify missing reason, revoked admin denial, audit access and retention. |
| remove_club_member · signed in | Medium. Secretary or global checks with status, target role and self restrictions. Wrong-club action would affect access. | Test another club, protected roles, pending requests and revoked secretary. |
| save_standings_season, configure_standings_fixture · signed in | Medium residual, high impact. Global guard limits season and fixture changes. | Test global revocation, scoped denial and mismatched seasons in isolation. |
| adjust_automatic_standings · signed in | Medium. League permission helper, locking and repeat protection. Name-based scope deserves review. | Confirm league identity, audit reason, replay handling and denial across competitions. |
| preview_standings_result, publish_standings_result · signed in | Medium, high publication impact. Shared helper accepts fixture managers, host secretary or manager, or assigned scorer. | Confirm exact fixture and competition binding, removed scorer, cancellation, stale and repeated publication. Keep unverified scoring disabled. |

## Remaining warnings and information

- **One Auth warning · medium, high for privileged reuse.** Leaked-password protection disabled. Risk depends on reused credentials and access to sign-in. Verify unique generated credentials, verified emails, throttling, recovery, privileged MFA and monitoring before invitations. No paid change. Before public signup evaluate supported screening or document residual risk with controller sign-off. Never export passwords.
- **Six informational · low while restricted.** RLS enabled without policies on championship_notifications, club_announcement_push_claims, club_event_push_claims, marketplace_comment_push_claims, match_result_publications and news_push_claims. No guest or member table SELECT observed. Keep default denial. Verify client write denial and restrict backend keys, definer paths and retention. Do not add permissive policies for a clean scan.

## Residual release gates

The former club_leaders_public error was absent on this scan. The view still runs with owner rights. Both client roles lack broad SELECT and user_id access. Only club_id, full_name and roles should be selected. [Prior guest checks](SECURITY.md) returned 200 for permitted projections and 401 for the identifier. Retain [column tests](../supabase/audits/beta-officers.sql), inspect legacy wildcard consumers and confirm the approved officer name publication basis. Never expose the underlying roster. Repeat [bilateral block tests](../supabase/audits/beta-safety.sql) on changes.

Before invitations verify private admission, sign-in safeguards, least privilege and safe projections. Before real data resolve directory scope and run the role matrix above against synthetic records, including expired sessions and revoked access. Repeat Advisor after changes. Escalate any cross-scope read or write as a release blocker. These are open gates, not additional owner phone tests.

Dependency lock SHA-256 remains `8d90f68a2fd6ca004d49c53e0f8fa2de5665139b9ea615996daa4ae1505a7a9e`. Keep the [existing assessment](SECURITY.md) and versions pending a compatible verified fix or material risk.
