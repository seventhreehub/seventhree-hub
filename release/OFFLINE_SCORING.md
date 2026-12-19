# Offline Match Centre scoring

Available in the mobile score and report editor for adult fixture managers and delegated scorekeepers. Automatic standings and championship official results still use their existing online publication tools. A manual entry saved locally never changes a fixture, sends a notification or contributes league points.

## Recovery and safeguards

- Open the fixture while connected. The app verifies the account, Auth session and fixture authority before preparing it for offline use. The recovery screen opens those fixtures during a connection failure for the same account and device session for up to 12 hours from the last preparation. A known authority loss locks the cached access. Remote revocation cannot be detected during an outage, and access is always checked before sending a score. On reconnect, reopen the fixture from Match Centre. An eligible account can recover its own draft after a new sign-in.
- The device holds the score, report, rider input that has yet to be added, and the fixture and score revisions opened by the editor. Each account has an AES-256-GCM key in iOS Keychain or Android Keystore via Expo SecureStore. The ciphertext is stored in local AsyncStorage. It is scoped to the Phase 3 app and account. No draft contents are written to logs or sent before an explicit save. Keep reports and review reasons free of private personal details.
- Wait for **Local draft · saved on this device** before forcibly closing the app. A process killed before the storage acknowledgement can lose its last keystrokes. The device can hold up to 24 prepared matches subject to its encrypted storage limit. Completed or discarded drafts free space. An unreadable or full store is reported and never silently reset.
- Use **Save score and report to server** after reconnecting. The app checks current access and the fixture revision using the active session. The recovery screen never submits automatically. Closing the editor keeps the local copy. **Discard local draft** removes the local copy and cannot undo a server result.
- Server submissions are saved locally before transmission with the exact original request and save reference. **Retry pending save** can confirm a previous commit after a lost response, even after restarting the app or if the server revision moved because of that commit. A stale new draft enters conflict. Review it alongside the current match score before discarding and re-entering the intended changes. No automatic rebase or last-write-wins behaviour applies.
- A live score remains provisional after a server save. Publishing a final requires explicit confirmation. Final corrections and reopening still require a fixture manager and a reason. The original scoring and standings rules are unchanged.

## Dependencies and rollback

This change uses the existing revisioned score RPC, account access check and fixture permission check. There is no new migration or Edge Function. Device verification uses the Phase 3 release-candidate migrations. Keep junior registration disabled and keep test invitations and fixtures fictional.

Expo SecureStore is the only added dependency. It supplies Keychain and Keystore protection for the existing Expo Crypto API. The supported SDK's Expo Go can exercise this path. Confirm actual platform behaviour on a native candidate containing the module before external beta. An older signed binary that lacks SecureStore needs the next signed build for this feature. An OTA update cannot add that native module.

Reverting the client commit removes the offline UI without changing server scores or standings. Pending local submissions remain encrypted on the device. Recover or explicitly discard them with a compatible client before a downgrade or app removal. The score RPC and its receipts must remain available until any outstanding submissions have been reconciled. App removal, device replacement and lost Keychain or Keystore entries are outside draft recovery. No cloud synchronisation is provided.

## Signed-device acceptance

Use the [ordered signed-device plan](SIGNED_DEVICE_ACCEPTANCE.md), especially steps 4, 5 and 8.
