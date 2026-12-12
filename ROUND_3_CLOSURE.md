# Round 3 closure · 12 December 2026

Draft `fix/round-3-final-remediation` stacked on [#18](https://github.com/seventhreehub/seventhree-hub/pull/18). Owner-tested parent `e81896c49dc65c97cc929536127587a819de8599`. Phase 3 only. The previous championship editor instructions and contingency are retired. [Short iPhone check](FINAL_IPHONE_CHECK.md) · [Central procedures](CENTRAL_OPERATIONS.md) · [Separate release gates](RELEASE_READINESS.md).

## Acceptance matrix

Owner evidence on the parent covers 12 groups. Nine passed and three championship groups were superseded or deferred. All 235 active checks, six of seven requested mobile improvements and four Australian logos passed. No new confirmed defect. The replacement workflow and flexible URLs are new in this draft.

| QA | Outcome and basis |
| --- | --- |
| 001–017, 019–021, 030–031, 033, 036 | Prior owner closures carried forward. See the [previous matrix](ROUND_2_REMEDIATION.md). |
| 018, 046 | Report controls accepted. Revised criterion pending spot check. Accept a trimmed public domain with optional path, query or fragment. Default to HTTPS and retain explicit HTTP for ordinary browser links. Reject unsafe schemes, credentials, private literals, malformed domains and escapes with a field error. Automated coverage passed. |
| 022 | Applicable report, fixture and Featured date controls covered by owner acceptance. Championship controls superseded. No new device claim. |
| 023, 024, 034, 042 | Mobile setup, organiser tools and qualification groups superseded. Central creation, structural locks, scoring, draws, results and permission denial verified in Phase 3. Confirm removal and public views on the final branch. |
| 025, 026 | Central workflow passed source, verification, PDF existence, delegation and version checks. No public editor required. |
| 027, 028, 044 | Public regulations, filtering, PDF/browser, central setup removal and both automatic formats accepted by owner. Central policies and scoring regression passed. |
| 029, 045 | Featured review, publication and optional accessibility descriptions accepted. New source input covered by 046. |
| 032, 039–041, 043 | Owner accepted membership, club, delegated tools and consolidated League Management. Scoped fixture and league checks passed. |
| 035 | Owner confirmed live-to-completed transition. Linked fixture live toggle exercised separately in rollback. |
| 037, 038 | No supplied findings. No inferred outcome. |

## Changes and evidence

- Removed the editor, decision UI, management tile, permission options, shortcuts and mobile permission lookup. Retained Match Centre, public draws, categories, progression, historical results, follows, ordinary scoring and email contact. The branch pins the isolated origin and uses the acceptance push endpoint.
- Phase 3 received `20261212200000_championship_operators.sql` then `20261212200100_ordinary_website_links.sql` by migration name. Check actual ledger versions before any later rollout. The first revokes four active grants with audit entries, prevents reactivation, gates RLS and RPCs on an operator transaction and protects linked schedules. Retired identifiers are manage_championships, manage_championship_entries, publish_championship_results and confirm_championship_progression. Kris retains a login. No base roles or identities removed.
- The second migration changes ordinary report and Featured source checks and the article block trigger. App normalisation applies before storage and opening. No new server fetch. Video formats retain provider and HTTPS constraints. Official resources and signed media stay secure. Explicit HTTP can expose traffic and the browser may block it. The inspected clubs schema and editor have no website field. Reuse websiteUrl if added. Contact, maps, internal deep links and storage paths have separate semantics.
- Before and after counts remained 13 Auth users, six continuing profiles, six ordinary active grants, eight editions, 12 meetings, nine championship result rows and 22 club events. Four active championship grants became zero with four retirement audit entries. All six existing credentials authenticated and returned empty championship permissions. Each account and guest saw four public editions and zero drafts.
- Seven SQL rollback suites passed in supabase/audits. championship-management covers protected rosters, team IDs, draft isolation, creation, published lock, aggregate, run-off position, boundary tie, reserves, withdrawals, fresh draw, idempotent publication, correction guards, closure and deduplication. round-three covers schedule denial, live updates, rules sources and HTTP. fixture-report-links, featured-regression, regulations-library, automatic-standings-checks and round-two cover the other workflows. No real delivery exercised.
- Final local Node run 69/69. An initial optional-date regression was fixed before the rerun. Expo Doctor 20/20, Expo dependency check current. TypeScript no-emit with allowJs passed as a syntax and integration check. ESLint on App.js, AutomaticStandings.js, acceptanceLists and championship, Featured and resources modules reported zero errors and four exhaustive dependency warnings (two App effects, standings and Featured editor). Node reported module type inference and Metro colour flag notices. Both exports completed, iOS 1,350 modules and Android 1,354. These are JavaScript bundles. Signed hardware acceptance remains separate.
- The available seventhree-timezone-review website source snapshot and repository previews contained no corresponding championship management screens. The deployed website version and any separate admin client remain unverified. Follow the release checklist before shared backend rollout. No website modification, main merge, production access, push enablement, store submission or additional spend.

## Rollback and integration

Review after #18 and its prerequisites. Never ship this isolated client. Compare installed definitions, ACLs, grants and migration history before replay. Rehearse on a private restore and rerun the seven transaction suites. Require separate approval for any production work.

For a client regression stop testing and revert the draft commit on a review branch. Keep operator protections in place. The old client may show blocked controls. Avoid editing HTTP posts with it. For a database issue pause operator writes, retain logs, roll back the current transaction and prepare a reviewed forward fix. To reverse ordinary links inventory HTTP sources and article blocks first. Resolve each with permission, never silently upgrade or delete. Restore the previous fixture and Featured checks and prepare_post from the report, editorial and optional-description migrations, then remove the unused helper. For operator rollback preserve retired grants and restrict all mutation endpoints before restoring previous functions or policies from the championship structure migration. Remove new triggers only after equivalent guards exist. Never automatically regrant rights. Recheck guest visibility, mobile admin denial, historical results, ordinary scoring and counts. No automatic downgrade or production rollback authorised.
