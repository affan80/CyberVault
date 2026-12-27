(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CyberVaultInlineImages = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function createMarker(id, description) {
    const safeId = String(id || '');
    if (!/^[A-Za-z0-9_-]+$/.test(safeId)) throw new TypeError('Invalid screenshot attachment ID');
    return `{{cybervault-image:${safeId}|${encodeURIComponent(String(description || ''))}}}`;
  }

  function parseMarkers(source) {
    const text = String(source || '');
    const marker = /\\{\\{cybervault-image:([A-Za-z0-9_-]+)\\|([^{}]*)\\}\\}/g;
    const parts = [];
    let cursor = 0;
    let match;
    while ((match = marker.exec(text))) {
      let description;
      try { description = decodeURIComponent(match[2]); }
      catch { continue; }
      if (match.index > cursor) parts.push({ type: 'text', value: text.slice(cursor, match.index) });
      parts.push({ type: 'image', id: match[1], description });
      cursor = marker.lastIndex;
    }
    if (cursor < text.length || parts.length === 0) parts.push({ type: 'text', value: text.slice(cursor) });
    return parts;
  }

  return { createMarker, parseMarkers };
});
