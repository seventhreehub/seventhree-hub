# SevenThree Stats in My Hub

The owner acceptance build remains isolated. Never use a production password or publishable key there. The test project has the claims workflow but lacks the published overlays and active approval list. Real account handover must be checked in an authorised release environment before rollout.

## Read path

For a signed-in adult, My Hub and My Statistics verify the current account and request stats_my_claim. Only an approved claim in stats_claimed_rider_ids can read the matching published rider. A second ownership check and current active list are required before display. Stats public overlays take precedence for the rider's own biography, club history and seasons. No names or email addresses are matched. No user or rider IDs are sent to the archive download. There is no background write, profile claim, role change or membership change.

The adapter reads JSON literals from the public Stats release. It never runs downloaded code. A format change or missing catalogue fails closed. The 1 January 2027 public archive was about 5.3 MB before compression. Consider a versioned, compact Stats JSON feed as the archive grows. Heat points exclude event totals. Results remain separate from Hub competition results.

## Release checks

- Use an authorised confirmed adult account with an approved active profile. Check name, club, published results, career, season edits and the profile link against Stats. Repeat with a new Hub profile and with no club memberships.
- Check pending, unlinked, withdrawn, suspended, junior and guest access. Switch accounts during the request and confirm the previous data disappears. Recheck after returning from Stats or refreshing.
- Verify both native platforms with large type, reduced motion, network failure and a slow connection. Confirm the sign-in guidance matches the selected environment.
- The isolated build, unit tests and sample previews cannot certify a production login. No production database migration is required for the current Stats API.
