# CyberMap Advanced Notes Module

## Included

- CodeMirror 6 Markdown editor loaded on demand from esm.sh, with a plain-text fallback when the CDN is unavailable.
- Live Markdown preview with safe HTML escaping, fenced code blocks, internal `[[Note title]]` links, external HTTPS links, and optional Mermaid diagram rendering.
- Autosave after the first explicit save, manual save, keyboard save (`Ctrl/Cmd+S`), word count, Markdown export, and note templates.
- Note types: technical note, CTF journal, lab journal, command, CVE, MITRE ATT&CK, OWASP, IOC and investigation.
- Collections, tags, search, assessment links, recently updated notes and a relationship graph based on internal links, tags and categories.
- Note attachments stored in IndexedDB with a 50 MB per-file limit and SHA-256 digest where Web Crypto is available.
- Version snapshots when note content changes and restore support.
- Workspace backup includes note versions, collections and note attachments while retaining the existing `cyber-workspace-backup-v1` format. Older backups remain importable.
- Optional cloud synchronization adapter. AI is intentionally not connected.

## Run

Open `workspace.html` through a local web server (recommended):

```bash
cd cyberMap
python3 -m http.server 8000
```

Then visit `http://localhost:8000/workspace.html`.

IndexedDB requires a browser origin. Do not rely on `file://` mode for persistent data.

## Storage and compatibility

The existing database name remains `cybersecurity-workspace-db`. The schema version is upgraded from 1 to 2. Existing `records` and `files` stores are preserved. The new stores are `noteVersions`, `noteFolders`, `noteAttachments` and `noteSettings`.

The existing assessment, findings, screenshots, evidence, links and reports flows are not replaced. Notes continue to be records in the existing `records` store with `kind: "notes"` and additional `noteType` metadata.

## Optional cloud sync API contract

The UI expects a user-operated HTTPS endpoint (or localhost during development) that supports:

- `GET /.../sync` returning JSON: `{ "schemaVersion": 1, "notes": [], "folders": [] }`
- `PUT /.../sync` accepting the same JSON shape and returning a successful 2xx response
- Optional `Authorization: Bearer <token>` header

The client merges records by ID and `updatedAt`, then sends the merged snapshot. This is a basic last-updated-wins merge, not a full conflict-resolution system. Deletes are not propagated as tombstones. Attachments and version history remain local and are included in the workspace backup, not cloud sync. The token is held in page memory only and is not saved in IndexedDB.

A production endpoint must authenticate and authorize each user, validate payload sizes and fields, use TLS, apply rate limits, and store user data with appropriate access controls. No cloud server or account system is bundled in this static project.

## Dependencies

CodeMirror 6 and Mermaid are loaded dynamically from esm.sh. If those external modules cannot be reached, the editor falls back to a textarea and Mermaid source remains readable in the preview. No AI API calls are made.
