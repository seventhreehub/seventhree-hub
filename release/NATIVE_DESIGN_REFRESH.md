# Native design refresh — January 2027

This change is an isolated visual development pass on the current owner-acceptance app. It does not merge or release the app, enable production access, change account eligibility, modify database rules or ship a signed build.

## Scope

- Brand: navy/ink neutral surfaces, existing orange identity, accessible semantic colours, coherent spacing and rounded corners. Light and dark themes are both refreshed.
- Home: prioritised race centre, direct access to the Match Centre, a compact bento-style group of shortcuts, and news with less visual duplication.
- Match Centre: reusable team scoreboards that keep the score attached to the team at narrow widths. A live result is labelled provisional; a past fixture without a score is marked result pending. Free-text and individual results are not parsed into two-team scores.
- Standings: stronger rank treatment, clearer league points versus race points, consistent exact values (including fractions and equal positions).
- Championships: vertical stage progression and explicit confirmed/pending qualification sections. Existing route sources and rule-based qualification logic remain authoritative.
- My Hub: clearer statistic tiles and selectable chart columns with stronger selection and contrast.
- Featured: native editorial cards use existing authorised media; absent covers do not generate fake photos.
- Shared components: refresh form, chip, header, card and action styling used by clubs, marketplace, discussions, settings and admin. Existing permissions and screen behaviours are intentionally preserved.

## Implementation approach

The React Bits bento/pill navigation patterns and motion principles, curated UI libraries and sports-chart references inform the design. This is native React Native code rather than imported browser-only components. Existing Expo glass, accessibility and reduced-motion mechanisms remain in place. No app dependencies, new native modules or external image requests have been added.

## Owner acceptance before release

1. Run the app with the existing isolated Phase 3 test environment; do not switch to production.
2. On iPhone, test light/dark and large text, VoiceOver, reduced motion, dock selection, keyboard, fixture timezones, live/official score labels, fractional standings and championship progression.
3. Repeat member and guest checks for the club hub, marketplace, discussions, featured content, settings and admin access. Confirm existing safeguards and test-project restrictions remain unchanged.
4. Repeat Android device checks and existing release readiness checklist. A successful JavaScript export is not a signed binary or a device acceptance test.
5. Once the Apple Developer account is ready, use the existing controlled EAS/TestFlight workflow and appropriate signing credentials. Do not submit or release until the owner accepts the redesign and release checks pass.
