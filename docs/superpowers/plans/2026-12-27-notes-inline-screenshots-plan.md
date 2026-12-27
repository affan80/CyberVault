# Inline screenshots in Notes — implementation plan

## Acceptance criteria
- A user can choose an image and insert it at the current cursor/selection in an existing note or a newly auto-saved note.
- A description is collected and appears as a caption in preview and read view.
- Image markers retain their position among surrounding text after save/reopen.
- Multiple screenshots in one note render in order.
- Missing attachment blobs show a safe fallback.
- Existing generic attachments, Markdown notes, and old records continue working.
- Object URLs are revoked when preview/detail content is replaced or closed.

## Tasks
1. Add a small dependency-free marker utility and Node built-in tests for round-trip parsing, multiple markers, malformed markers, and captions containing Markdown/HTML punctuation. Run tests red before implementation.
2. Add a dedicated “Insert screenshot” control and image-only file picker to the note editor. Collect a non-empty description, persist the image Blob as a note attachment, and insert its marker at the active CodeMirror/textarea selection.
3. Update Markdown rendering to turn markers into inert placeholders, then hydrate those placeholders from the current note's IndexedDB attachments. Apply the same renderer to live preview and note detail view.
4. Add responsive inline image and caption styles, safe missing-image fallback, and object-URL cleanup. Preserve the existing generic Attach flow.
5. Run Node tests, JavaScript syntax checks, HTML/static reference checks, inspect the final diff, and update the existing Notes feature PR only if the prior PR state permits it; otherwise create a new PR targeting `dev`.

## Review focus
- Caption text containing HTML, Markdown delimiters, brackets, or parentheses must not become executable markup or corrupt marker parsing.
- A marker for another note's attachment must not render; only attachments belonging to the current note may hydrate.
- Repeated preview updates must not leak object URLs.
- Removing a marker must not delete an attachment automatically, preserving current attachment retention semantics.
