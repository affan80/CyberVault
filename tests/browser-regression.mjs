import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const requested = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(root, '.' + requested);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const listen = () => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

let browser;
try {
  const port = await listen();
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  // The existing migration page seeds a real v2 IndexedDB database, upgrades it,
  // and checks that legacy records and a Blob survive.
  await page.goto(`http://127.0.0.1:${port}/tests/db-migration.test.html`);
  await page.waitForFunction(() =>
    document.getElementById('testStatus')?.dataset.status === 'passed' ||
    document.getElementById('testStatus')?.dataset.status === 'failed',
    null,
    { timeout: 15000 }
  );
  const migration = await page.locator('#testResults li').allTextContents();
  assert.equal(await page.locator('#testStatus').getAttribute('data-status'), 'passed',
    'Version 2 → 3 IndexedDB migration must pass in Chromium');
  assert.equal(migration.length, 6, 'All six migration assertions must execute');
  assert(migration.every(line => line.startsWith('PASS')), migration.join('\n'));
  console.log('PASS: v2 → v3 migration preserves legacy stores, records, folders and Blob evidence.');

  // Smoke-test each application entry point in one isolated browser profile.
  const pages = [
    'index.html',
    'phase-1.html',
    'phase-2.html',
    'phase-3.html',
    'planning.html',
    'workspace.html',
    'notes.html',
    'learning.html'
  ];
  for (const file of pages) {
    const before = pageErrors.length;
    await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    assert.equal(pageErrors.length, before, `${file} raised a browser JavaScript exception: ${pageErrors.slice(before).join('; ')}`);
    assert((await page.title()).trim().length > 0, `${file} must set a document title`);
    console.log(`PASS: ${file} loads without uncaught browser exceptions.`);
  }

  // Verify the shared v3 database can write, read and delete a Learning record.
  const integrity = await page.evaluate(async () => {
    const db = await window.CyberVaultDB.open();
    const expectedStores = [
      'records', 'files', 'noteVersions', 'noteFolders', 'noteAttachments',
      'noteSettings', 'learningLogs', 'learningGoals', 'learningTargets',
      'learningMilestones', 'learningSkills', 'learningAssessments',
      'learningReports', 'learningReminders', 'learningBackups'
    ];
    const missing = expectedStores.filter(name => !db.objectStoreNames.contains(name));
    const id = 'browser-integrity-' + crypto.randomUUID();
    const record = { id, title: 'Browser integrity probe', date: '2099-01-01', durationMinutes: 17 };
    await window.CyberVaultDB.put(db, 'learningLogs', record);
    const stored = await window.CyberVaultDB.get(db, 'learningLogs', id);
    await window.CyberVaultDB.delete(db, 'learningLogs', id);
    const deleted = await window.CyberVaultDB.get(db, 'learningLogs', id);
    return {
      version: db.version,
      missing,
      roundTrip: stored?.title === record.title && stored?.durationMinutes === 17,
      deleteWorked: deleted === undefined
    };
  });
  assert.equal(integrity.version, 3, 'Application database must use schema version 3');
  assert.deepEqual(integrity.missing, [], 'All expected legacy and Learning stores must exist');
  assert(integrity.roundTrip, 'Learning log must survive IndexedDB write/read');
  assert(integrity.deleteWorked, 'Learning log test record must be deleted cleanly');
  assert.equal(pageErrors.length, 0, pageErrors.join('; '));
  console.log('PASS: IndexedDB v3 store inventory and Learning log write/read/delete integrity.');
  console.log('Browser regression checks passed.');
  await context.close();
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
