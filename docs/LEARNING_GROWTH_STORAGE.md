# Learning & Growth storage foundation

- Database: `cybersecurity-workspace-db`
- Schema version: 3; existing version 2 databases upgrade in place.
- The migration creates missing stores only. It does not rewrite or delete existing records.

Existing stores retained: `records`, `files`, `noteVersions`, `noteFolders`, `noteAttachments`, `noteSettings`.

New stores: `learningLogs`, `learningGoals`, `learningTargets`, `learningMilestones`, `learningSkills`, `learningAssessments`, `learningReports`, `learningReminders`, `learningBackups`.

All stores use `id` as the key path. Specialized indexes will be introduced alongside finalized data models.

Load `db.js` before page-specific scripts that access IndexedDB. It exposes `window.CyberVaultDB` with a shared schema version, open/close handling, transaction helpers and basic CRUD helpers. Connections close on `versionchange`; blocked upgrades emit `cybervault:db-blocked`.

The dashboard, Planning, Notes and Workspace pages use the shared opener. Existing record shapes and store operations remain unchanged. Roadmap checklist progress remains in LocalStorage.

Manual test: serve the repository and open `tests/db-migration.test.html`. It creates a temporary v2 database, seeds legacy records and a file Blob, upgrades through the v3 service, verifies data and new stores, then deletes the test database.
