# Inline screenshots in Notes — design

## Intent
Let a user place screenshots at the exact cursor position inside any CyberVault note, add a human-readable description, and see the image inline both while editing and when reading the note.

## Goals
- Insert PNG, JPEG, WebP, GIF and other browser-supported image files at the editor cursor.
- Require a short description/caption for each inserted screenshot.
- Persist image blobs in the existing IndexedDB `noteAttachments` store and associate each image with its note.
- Preserve image order and placement among normal Markdown paragraphs.
- Render inline images in the live preview and note detail view.
- Allow removing an image by deleting its marker from the note; existing attachment download behavior remains available.
- Keep old notes and existing generic attachments compatible.

## Non-goals
- Replacing CodeMirror/Markdown with a block editor.
- Uploading image data to the optional cloud sync endpoint (that API currently synchronizes notes and folders only).
- Changing the IndexedDB version or migrating existing records.
- Rewriting Markdown export into a ZIP/binary bundle.

## Approaches
1. **Cursor-inserted Markdown-compatible image marker (chosen):** insert a small, explicit CyberVault marker at the editor selection, store the Blob in IndexedDB, and hydrate the marker into an image plus caption in previews. This reuses the current editor and attachment store with minimal disruption.
2. Block-based rich-text editor: more WYSIWYG flexibility, but a large editor replacement and higher risk to existing Markdown notes.
3. Separate attachment gallery with links: easiest, but does not satisfy the requirement to place screenshots between lines.

## Design decisions
- The editor remains Markdown/CodeMirror.
- Each screenshot marker contains an attachment ID and URL-encoded description; the binary stays in IndexedDB.
- For an existing note, insertion uses its current record. For a new note, clicking Insert screenshot first saves it once the title is present, then opens the image picker.
- Images are local-first, with object URLs created only for rendering and revoked when no longer needed.
- Missing/deleted attachment blobs render a clear placeholder rather than breaking the note.
- Existing note export remains text Markdown; markers are retained, while local image binaries remain in the browser as they do today.

## Constraints and compatibility
- Reuse the existing `noteAttachments` object store and existing note ID relationship.
- No database version change.
- Keep existing non-image attachment controls and downloads unchanged.
- Do not trust marker text as HTML; descriptions and IDs must be escaped/validated before rendering.
