import fs from 'node:fs';
import assert from 'node:assert/strict';

const html = fs.readFileSync('learning.html', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const idSet = new Set(ids);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicates)], [], 'learning.html must not contain duplicate IDs');

const orderedScripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(match => match[1]);
const requiredOrder = ['db.js','learning-data.js','learning-goals.js','learning-skills.js','learning-logs.js','learning-reports.js','learning-reminders.js','learning-backups.js'];
let previous = -1;
for (const script of requiredOrder) {
  const index = orderedScripts.indexOf(script);
  assert(index > previous, script + ' must load in the correct order');
  previous = index;
  assert.equal(orderedScripts.filter(item => item === script).length, 1, script + ' must load exactly once');
}

for (const file of ['learning-goals.js','learning-skills.js','learning-logs.js','learning-reports.js','learning-reminders.js','learning-backups.js']) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/\$\('([^']+)'\)/g)) {
    assert(idSet.has(match[1]), file + ' references missing DOM id: ' + match[1]);
  }
}

for (const file of ['index.html','phase-1.html','phase-2.html','phase-3.html','planning.html','workspace.html','notes.html','learning.html']) {
  const source = fs.readFileSync(file, 'utf8');
  const dbIndex = source.indexOf('src="db.js"');
  const backupIndex = source.indexOf('src="learning-backups.js"');
  assert(dbIndex >= 0 && backupIndex > dbIndex, file + ' must load db.js before the backup service');
  assert.equal((source.match(/src="learning-backups.js"/g) || []).length, 1, file + ' must load the backup service exactly once');
}

const db = fs.readFileSync('db.js', 'utf8');
assert(db.includes('DB_VERSION=3'), 'database schema version must remain 3');
assert(db.includes("'learningBackups'"), 'database must include the backup store');
const backup = fs.readFileSync('learning-backups.js', 'utf8');
assert(backup.includes("DB.STORES.filter(name=>name!=='learningBackups')"), 'backup snapshots must not recursively include the backup store');
const planningDashboard = fs.readFileSync('planning-dashboard.js', 'utf8');
assert(!planningDashboard.includes('db.close()'), 'shared database connections must not be closed by a page-specific module');

const reports = fs.readFileSync('learning-reports.js', 'utf8');
assert(reports.includes('sum+(Number(x.durationMinutes)||0)'), 'report duration must count each session once');

console.log('CyberVault static integration checks passed.');
