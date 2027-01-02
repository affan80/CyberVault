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

const pages = [
  'index.html', 'phase-1.html', 'phase-2.html', 'phase-3.html',
  'planning.html', 'workspace.html', 'notes.html', 'learning.html'
];
const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'small mobile', width: 320, height: 740 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
];

let browser;
try {
  const port = await listen();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);

  for (const file of pages) {
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load' });
      const layout = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        main: !!document.querySelector('main#main-content'),
        skipLink: !!document.querySelector('a.skip-link[href="#main-content"]')
      }));
      assert(layout.main, `${file} must expose a main landmark at ${viewport.name} width.`);
      assert(layout.skipLink, `${file} must expose a skip link at ${viewport.name} width.`);
      assert(
        layout.document <= layout.viewport + 1,
        `${file} has horizontal page overflow at ${viewport.width}px (document ${layout.document}px).`
      );
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load' });
    await page.keyboard.press('Tab');
    const firstFocus = await page.evaluate(() => ({
      href: document.activeElement?.getAttribute('href')
    }));
    assert.equal(firstFocus.href, '#main-content', `${file} first keyboard tab must focus the skip link.`);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.hash === '#main-content');
    console.log(`PASS: ${file} fits mobile/tablet/desktop widths and supports keyboard skip navigation.`);
  }

  console.log('Responsive and accessibility browser checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
