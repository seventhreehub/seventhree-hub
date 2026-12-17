# Media transition for the controlled admission candidate

| Surface | Current access | Candidate treatment |
| --- | --- | --- |
| Club discussion photos | Existing private bucket references resolve to short-lived signed URLs after membership checks. | New topics and replies use text entry. When reviewed photos are enabled, the club thread author can submit photos for review from the saved thread. The candidate Storage policy blocks new client uploads into both legacy buckets. Reviewed reply attachments need their own ownership and moderation model. |
| Historical public discussion and marketplace images | Link-backed images can remain reachable outside the app. Junior views use reviewed projections. | Preserve existing adult views and references. Use reviewed media for new restricted listing images. A legacy URL must never become the fallback for a restricted image. |
| Scoresheets and match photos | Historical attachments live on fixture records and may reference public Storage. | Preserve match and attachment identifiers and their current displays. Keep new legacy uploads on hold under the candidate policy. Provide an approved sporting-record upload path before enabling that workflow for beta. |
| Club logos, published Featured media and regulation PDFs | Separate buckets with their own publication controls. | Retain existing paths and permissions. Restricted community media stays in reviewed-photos. |

For legacy private photos, an issued signed URL was still usable for at least 12 seconds after the object deletion request in Phase 3. Before importing a restricted legacy attachment, establish its audience and retention basis, preserve the sporting record and reference, copy only the authorised bytes into reviewed storage, review the new record, and recheck permitted and denied reads before switching the app reference. Reconcile old object paths only after a separate approved inventory and removal plan. Public links already issued may need separate containment.

The Phase 3 runtime rehearsal verified that new reviewed-media requests are denied after review withdrawal or session revocation. That mechanism cannot retract copies already delivered to a device. Existing legacy paths are outside that result. The rollout gate remains closed until the remaining restricted legacy material and official attachment workflow have been reviewed.
