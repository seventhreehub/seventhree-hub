# Release documentation

## Current release index · 22 December 2026

`1dc385b` ([merged PR #29](https://github.com/seventhreehub/seventhree-hub/pull/29)) is the feature-frozen mobile 1.0.0 development baseline on main. [post-merge Checks](https://github.com/seventhreehub/seventhree-hub/actions/runs/50871494904) passed. The development handover records 124/124 regressions and Expo Doctor 20/20. Internal Phase 3 testing is isolated; no production rollout, external distribution or native delivery approval.

| Use | Current reference |
| --- | --- |
| Status, next decisions and change history | [Status](../STATUS.md), [readiness](../RELEASE_READINESS.md), [owner actions](../OWNER_TODO.md), [changelog](../CHANGELOG.md) |
| One planned native acceptance round | [Signed-device checks](SIGNED_DEVICE_ACCEPTANCE.md) |
| Personal sporting workflows | [My Hub](MY_HUB.md), [privacy and retention proposal](MY_HUB_PRIVACY_REVIEW.md) |
| Match scoring and club access | [Match reliability](MATCH_CENTRE_RELIABILITY.md), [offline scoring](OFFLINE_SCORING.md), [media transition](LEGACY_MEDIA_TRANSITION.md) |
| Adult beta and safety | [Controlled beta](CONTROLLED_BETA.md), [safety drafts](CONTROLLED_SAFETY.md), [privacy](PRIVACY.md), [safeguarding](SAFEGUARDING.md) |
| Store drafts and approval-controlled cutover | [Store](STORE.md), [cutover](CUTOVER.md) |

Signed iOS/Android acceptance, developer signing, both testing routes, hosted recovery, privacy and safeguarding approvals and release approval remain outstanding. Internal tests use fictional data. The external adult beta uses real data only after its own clearance; no junior registration or public release. The optional native live-score integrations have independent gates.

## Historical release-index notes

The 12–13 December notes below describe earlier revisions and do not define the current device test scope.

**Current direction, 13 December** · [Controlled production beta](CONTROLLED_BETA.md) and [safety drafts](CONTROLLED_SAFETY.md) supersede conflicting earlier instructions below. [Evidence and open gates](CONTROLLED_EVIDENCE.md). No distribution.

## 13 December update · distribution held

[Two iPhone checks](PRIVACY_SPOT_CHECK.md) · [Safeguarding decision](JUNIOR_PROPOSAL.md) · [Advisor review](ADVISOR_REVIEW.md) · [Regulatory evidence](SOURCES.md). These supersede earlier admission, scan and source availability notes. Use only the two checks for owner verification.

**Hold distribution.** #19 remains the accepted build. This separate candidate contains targeted privacy remediation and release evidence. Earlier acceptance exercises remain closed. Recheck only affected security behaviour and native-only gates. No signing, release, website change, real push or production migration occurred.

| Priority | Work and evidence | Outstanding gate |
| --- | --- | --- |
| 1 | [Security and dependency analysis](SECURITY.md), [Phase 3 SQL checks](../supabase/audits/beta-safety.sql) | Device block exercise, remaining advisor and legacy client review |
| 2 | [Safeguarding and moderation](SAFEGUARDING.md), [privacy and store disclosures](PRIVACY.md) | Enforce invitation containment, verify coverage and rights handling, assess junior protections |
| 3 | [Native, web and pilot runbook](PILOT.md), [feedback template](feedback.csv) | Signed hardware evidence, actual build profiles, age and tester eligibility |
| 4 | [Listing copy and reviewer brief](STORE.md) | Publisher access, conditional fundraising exclusion, policy review and explicit approval |
| 5 | [Future production runbook](CUTOVER.md), [migration comparison](migration-ledger.csv) | Authorised live reconciliation, current backup and restoration rehearsal |

[One owner decision list](../OWNER_TODO.md) · [Frozen evidence](../OWNER_SIGNOFF_2026-12-12.md) · [Post-launch proposal only](../POST_LAUNCH_ROADMAP.md)
