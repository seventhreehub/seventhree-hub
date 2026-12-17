# Match Centre reliability handover

Apply `20261218140000_match_write_reliability.sql` after controlled admission and the previously rehearsed sporting migrations. Existing fixtures receive revision defaults. This migration does not recalculate standings, rewrite stored scores or change historical attachments.

## Scoring and recovery

- A score editor holds the revisions it opened. The database locks the fixture, checks the authenticated adult session and current scorekeeper or fixture-manager permissions, then compares both revisions. A second device with an older draft must load the latest result before resubmitting. Discarding the local draft needs confirmation.
- A save reference is bound to the actor, fixture and exact payload. The same request can confirm an earlier commit after a response is lost. Changed content cannot reuse a reference. The server records the result once and leaves the existing notification deduplication in charge. A competing write returns SQLSTATE 40001, which the app displays as a conflict.
- An open match checks the latest server data when the app returns to the foreground and every 15 seconds while active. The editor retains its draft when a refresh fails. An unconfirmed write remains retryable while the editor is open. After app termination, sign-out or account access loss, reopen the match to see the last committed score. Unsent rider entries are held in memory and can be lost in those cases.
- A currently authorised scorekeeper can enter live scores and submit an initial manual final. Fixture managers can correct or reopen a saved manual final with a reason. Final versions are retained in a private history. The ordinary fixture editor cannot erase published or withdrawn results or rewrite historical attachment references.
- Fixture edits and scorekeeper assignment use a separate compare-and-set revision. Fixture creation keeps a single ID through an uncertain response in the open form, and fixture deletion checks both revisions. This covers retries of the same creation attempt. Two independently created fixtures can still resemble each other, since identical times and titles can be legitimate.
- Report-only edits preserve the saved score and do not create a publication. The automatic standings and championship tools remain authoritative for their results. A championship live summary is provisional. Clear provisional scores when ending live scoring so the approved championship path can record the result. A manual standings table still requires its existing separate update.

## Supported scoring rules

Northern Fours and North & Scotland retain their existing calculators and published test examples. Live scoring never contributes league points. The Fours acceptance case publishes through the automatic result editor once and leaves contributions stable after the same result is sent again. The North & Scotland later-round two-team tie continues to split the fractional points. Championship scoring continues to use its own revision and progression rules.

**Questions for Danny and the league recorders**

- Confirm the finishing order to use for tied Round 1 North & Scotland or Northern Fours races, and the allocation for a later North & Scotland tie involving more than two teams. The existing safeguards requiring official input remain in place.
- Confirm the Northern Fours run-off recording process and resolve the historical 2026 discrepancies before importing or changing historical standings.
- Confirm whether any manual competition needs scores beyond the existing whole-number rider editor, and how officials want to handle a provisional championship summary once live scoring ends.

## Evidence and device acceptance

The isolated rehearsal used synthetic fixtures, genuine test Auth accounts and simultaneous HTTP requests from separate clients. Resuming a device, switching networks and closing the app still require acceptance on signed iOS and Android.

1. Open the same synthetic live fixture on two devices as different authorised scorekeepers. Save a different score on each. Check one succeeds and the other keeps its draft and shows a conflict. Compare the score on a third viewing session.
2. While a draft is open, go into aeroplane mode and try to save. Restore connectivity and retry the same save. Check that an uncertain response never produces a second revision or a duplicate result. Confirm what happens when the app is backgrounded, forcibly closed or signed out.
3. Revoke the scorer's session during a match. Check that the old session cannot submit or retry. Sign in with an eligible account and reload the match. Verify a fixture edit or scorekeeper assignment from another device also makes an older draft stale.
4. Submit a synthetic manual final, then correct and reopen it as a fixture manager with a reason. Confirm the scorekeeper cannot amend or reopen that final. Verify the old result, fixture, report and attachments remain in the appropriate history or fixture view.
5. For a synthetic automatic round, enter live scores and check totals remain unchanged. Then publish through the structured result editor, retry the publication, amend it and reverse it through that same workflow. Check the fixture display and the league totals after each action. Check an ordinary championship meeting follows its own official workflow.
