const test = require('node:test');
const assert = require('node:assert/strict');
const { createMarker, parseMarkers } = require('../notes-inline-images.js');

test('round-trips an image marker and keeps text around its insertion point', () => {
  const marker = createMarker('image-123', 'Router output');
  assert.deepEqual(parseMarkers(`Before\\n\\n${marker}\\n\\nAfter`), [
    { type: 'text', value: 'Before\\n\\n' },
    { type: 'image', id: 'image-123', description: 'Router output' },
    { type: 'text', value: '\\n\\nAfter' },
  ]);
});

test('parses multiple screenshots in their original order', () => {
  const source = `${createMarker('first', 'First')}\\n${createMarker('second', 'Second')}`;
  assert.deepEqual(parseMarkers(source).filter(part => part.type === 'image').map(part => part.id), ['first', 'second']);
});

test('round-trips captions containing punctuation and markup-looking text as plain text', () => {
  const description = `Router [WAN] <script>alert('x')</script> (port 443)`;
  const parts = parseMarkers(createMarker('safe-id', description));
  assert.equal(parts[0].description, description);
});

test('leaves malformed markers as ordinary text', () => {
  const malformed = '{{cybervault-image:broken|caption';
  assert.deepEqual(parseMarkers(malformed), [{ type: 'text', value: malformed }]);
});

test('rejects unsafe attachment identifiers', () => {
  assert.throws(() => createMarker('bad id', 'caption'), /Invalid screenshot attachment ID/);
});
