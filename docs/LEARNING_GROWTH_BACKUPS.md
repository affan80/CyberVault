# Backup and recovery

## Automatic snapshots
On app visits, CyberVault creates a daily, weekly and monthly snapshot when one does not already exist for that period. Rotation retains seven daily, four weekly and six monthly snapshots.

Snapshots are stored in the existing `learningBackups` IndexedDB store and use structured-clone data, so Blobs in Workspace files and Notes attachments remain Blobs rather than Base64 strings. The snapshot includes every application store except `learningBackups` itself.

A snapshot is written and validated before old snapshots are pruned. If creation fails, existing valid backups are retained.

Roadmap checklist progress is mirrored into the shared `records` store as `roadmap-phase-progress` records. Existing localStorage-only progress is migrated when CyberVault opens. This makes all three phases part of automatic and manual backups without changing the IndexedDB schema. After restore, the phase pages and main dashboard refresh their localStorage compatibility cache from the restored IndexedDB records.

## Restore
The UI shows a record-count preview and requires the exact word `RESTORE`. Restore validates the snapshot, then clears and restores all application stores in one IndexedDB read-write transaction. If any write fails, the transaction aborts and the current data remains. The backup-history store is preserved.

## Limits
These snapshots are local to the current browser profile and device. Persistent storage is requested where supported but cannot protect against device loss, browser-profile deletion or user-cleared site data. This V1 does not upload backups to a server or cloud service.

## Manual acceptance checks
1. Open CyberVault on a new day and verify daily, weekly and monthly snapshots are created.
2. Reopen during the same periods and verify duplicate snapshots are not created.
3. Confirm rotation retains at most 7 daily, 4 weekly and 6 monthly snapshots.
4. Verify snapshots include records, files, Notes attachments, Learning & Growth data and all three roadmap phase-progress records.
5. Preview a restore and confirm record counts before proceeding.
6. Enter an incorrect confirmation phrase and verify restore is blocked.
7. Restore a valid snapshot and verify all app stores return to the snapshot state.
8. Attempt to restore a corrupted snapshot and verify it is rejected without clearing current data.
9. Complete a phase checklist, create a snapshot, alter the current progress, restore the snapshot and verify the checked tasks return on the phase page and dashboard.
