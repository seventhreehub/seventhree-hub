# Mobile candidate • review plan and evidence

The starting point is 0b16418, including the documentation reconciliation on top of frozen application 1dc385b. Keep this branch separate. Priority order and exit conditions follow.

1. Lock down disabled surfaces across the app, database and media paths. Rehearse with explicit Auth claims in a rollback-only transaction and preserve controlled access.
2. Separate acceptance and cutover targets. Protect sessions, verify notification and deletion safeguards, reconcile privacy disclosures. No production release.
3. Improve interaction, return navigation, scrolling, access feedback and media cost. Compare original and revised screens using identical local data and exercise reduced motion.
4. Verify tests and CI, pursue an encrypted isolated Android build, document iOS/device and operational gates. Perform independent design, engineering and security passes before handover.
