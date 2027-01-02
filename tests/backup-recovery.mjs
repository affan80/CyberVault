import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8' };
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const requested = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(root,'.'+requested);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end('Forbidden');
  fs.readFile(file,(error,data) => {
    if (error) return res.writeHead(404).end('Not found');
    res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
  });
});
const listen = () => new Promise((resolve,reject) => {
  server.once('error',reject);
  server.listen(0,'127.0.0.1',()=>resolve(server.address().port));
});

let browser;
try {
  const port = await listen();
  browser = await chromium.launch({headless:true});
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on('dialog',async dialog => { console.log('BROWSER DIALOG:',dialog.message()); await dialog.dismiss(); });
  await page.goto(`http://127.0.0.1:${port}/learning.html`,{waitUntil:'load'});
  await page.waitForFunction(() => {
    const title = document.getElementById('backupStatusTitle')?.textContent || '';
    return title !== 'Checking local backups…';
  },null,{timeout:15000});

  // Seed realistic local data, including binary evidence, then seed old snapshots
  // to exercise the actual automatic rotation path on the next page load.
  const seeded = await page.evaluate(async () => {
    const db = await CyberVaultDB.open();
    const stores = CyberVaultDB.STORES.filter(name => name !== 'learningBackups');
    const textBlob = new Blob(['cybervault evidence survives restore'],{type:'text/plain'});
    const note = {id:'backup-test-note',kind:'notes',noteType:'note',title:'Original recovery note',content:'Original note body',createdAt:'2027-01-01T00:00:00.000Z',updatedAt:'2027-01-01T00:00:00.000Z'};
    await CyberVaultDB.put(db,'records',note);
    await CyberVaultDB.put(db,'noteFolders',{id:'backup-test-folder',name:'Recovery evidence'});
    await CyberVaultDB.put(db,'noteVersions',{id:'backup-test-version',noteId:note.id,title:note.title,content:note.content,savedAt:note.updatedAt});
    await CyberVaultDB.put(db,'noteAttachments',{id:'backup-test-attachment',noteId:note.id,fileName:'evidence.txt',size: textBlob.size,type:'text/plain',sha256:'test-hash',blob:textBlob,createdAt:note.createdAt});
    await CyberVaultDB.put(db,'files',{id:'backup-test-file',fileName:'workspace-evidence.txt',size:textBlob.size,type:'text/plain',blob:textBlob,createdAt:note.createdAt});
    await CyberVaultDB.put(db,'learningLogs',{id:'backup-test-log',title:'Original learning log',durationMinutes:23,date:'2027-01-01'});
    const existing = await CyberVaultDB.getAll(db,'learningBackups');
    for (const item of existing) await CyberVaultDB.delete(db,'learningBackups',item.id);
    const emptyData = Object.fromEntries(stores.map(store => [store,[]]));
    const emptyManifest = Object.fromEntries(stores.map(store => [store,0]));
    for (const [type,count] of [['daily',8],['weekly',4],['monthly',6]]) {
      for (let i=0;i<count;i++) {
        const createdAt = new Date(Date.UTC(2020,0,1) + i*86400000).toISOString();
        await CyberVaultDB.put(db,'learningBackups',{
          id:'retention-'+type+'-'+i,format:'cybervault-local-backup-v1',type,
          periodKey:'retention-'+type+'-'+i,createdAt,data:emptyData,
          manifest:emptyManifest,totalRecords:0
        });
      }
    }
    return {storeCount:stores.length};
  });
  assert.equal(seeded.storeCount,14,'Backup must include every non-backup object store.');

  await page.reload({waitUntil:'load'});
  await page.waitForFunction(() => document.querySelectorAll('#lgBackupList [data-restore-backup]').length >= 17,null,{timeout:15000});
  const retention = await page.evaluate(() => ({
    daily: document.getElementById('backupDailyCount').textContent,
    weekly: document.getElementById('backupWeeklyCount').textContent,
    monthly: document.getElementById('backupMonthlyCount').textContent,
    total: document.querySelectorAll('#lgBackupList [data-restore-backup]').length
  }));
  assert.match(retention.daily,/7 \/ 7 daily/);
  assert.match(retention.weekly,/4 \/ 4 weekly/);
  assert.match(retention.monthly,/6 \/ 6 monthly/);
  assert.equal(retention.total,17,'Only 7 daily, 4 weekly and 6 monthly snapshots should remain.');
  console.log('PASS: Automatic daily/weekly/monthly snapshots are created and retention is capped at 7/4/6.');

  // Invalid snapshots must be rejected before they can appear in the restore UI.
  await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    const valid=(await CyberVaultDB.getAll(db,'learningBackups')).find(item=>item.type==='daily' && item.data?.records);
    const duplicate=structuredClone(valid);
    duplicate.id='invalid-duplicate-row-ids';
    duplicate.periodKey=duplicate.id;
    if(duplicate.data.records.length) duplicate.data.records.push({...duplicate.data.records[0]});
    else duplicate.data.records.push({id:'duplicate-a'},{id:'duplicate-a'});
    duplicate.manifest.records=duplicate.data.records.length;
    duplicate.totalRecords=Object.values(duplicate.manifest).reduce((sum,count)=>sum+count,0);
    await CyberVaultDB.put(db,'learningBackups',duplicate);

    const unexpected=structuredClone(valid);
    unexpected.id='invalid-unexpected-store';
    unexpected.periodKey=unexpected.id;
    const keys=Object.keys(unexpected.data);
    const removed=keys[keys.length-1];
    delete unexpected.data[removed];
    unexpected.data.unexpectedStore=[];
    delete unexpected.manifest[removed];
    unexpected.manifest.unexpectedStore=0;
    await CyberVaultDB.put(db,'learningBackups',unexpected);

    const missingManifest=structuredClone(valid);
    missingManifest.id='invalid-missing-manifest-store';
    missingManifest.periodKey=missingManifest.id;
    delete missingManifest.manifest.files;
    await CyberVaultDB.put(db,'learningBackups',missingManifest);
  });
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(() => document.querySelectorAll('#lgBackupList [data-restore-backup]').length >= 17,null,{timeout:15000});
  const rejected = await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    const ids=(await CyberVaultDB.getAll(db,'learningBackups')).map(item=>item.id);
    return {
      visible:document.querySelectorAll('#lgBackupList [data-restore-backup]').length,
      stored:['invalid-duplicate-row-ids','invalid-unexpected-store','invalid-missing-manifest-store'].every(id=>ids.includes(id))
    };
  });
  assert.equal(rejected.visible,17,'Malformed snapshots must not be offered for restore.');
  assert(rejected.stored,'Validation must reject malformed snapshots without deleting their records.');
  console.log('PASS: Duplicate row IDs, unexpected stores and incomplete manifests are rejected from restore.');

  // Simulate a storage/write failure by aborting after destructive and
  // replacement requests have been queued in the same read-write transaction.
  const atomicity = await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    await CyberVaultDB.put(db,'records',{id:'atomicity-sentinel',kind:'test',title:'Must survive failed transaction'});
    let rejected=false;
    try {
      await CyberVaultDB.runTransaction(db,['records'],'readwrite',tx=>{
        const store=tx.objectStore('records');
        store.clear();
        store.put({id:'atomicity-partial-write',kind:'test',title:'Must not persist'});
        tx.abort();
      });
    } catch(error) { rejected=true; }
    const sentinel=await CyberVaultDB.get(db,'records','atomicity-sentinel');
    const partial=await CyberVaultDB.get(db,'records','atomicity-partial-write');
    return {rejected,sentinelTitle:sentinel?.title,partialExists:!!partial};
  });
  assert(atomicity.rejected,'An aborted IndexedDB transaction must report failure.');
  assert.equal(atomicity.sentinelTitle,'Must survive failed transaction','Aborted clear must not delete pre-existing records.');
  assert.equal(atomicity.partialExists,false,'Aborted writes must not become visible.');
  await page.evaluate(async () => CyberVaultDB.delete(await CyberVaultDB.open(),'records','atomicity-sentinel'));
  console.log('PASS: An interrupted IndexedDB write transaction rolls back both clear and put operations.');

  const backupRows = await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    const backups=await CyberVaultDB.getAll(db,'learningBackups');
    const latest=backups.filter(b=>['daily','weekly','monthly'].includes(b.type) && b.data?.records?.some(r=>r.id==='backup-test-note'));
    const selected=latest.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0];
    return {
      found:!!selected,
      format:selected?.format,
      recordCount:selected?.manifest?.records,
      attachmentCount:selected?.manifest?.noteAttachments,
      hasBlob:selected?.data?.noteAttachments?.find(a=>a.id==='backup-test-attachment')?.blob instanceof Blob,
      snapshotId:selected?.id
    };
  });
  assert(backupRows.found,'A current snapshot must include the seeded note.');
  assert.equal(backupRows.format,'cybervault-local-backup-v1');
  assert.equal(backupRows.recordCount,1);
  assert.equal(backupRows.attachmentCount,1);
  assert(backupRows.hasBlob,'Snapshot must retain Blob evidence.');
  console.log('PASS: Snapshot manifest contains local Notes, Workspace files and Blob attachments.');

  // Mutate and remove data after the snapshot. Preview and cancel must be non-destructive.
  await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    const note=await CyberVaultDB.get(db,'records','backup-test-note');
    note.title='Mutated note after snapshot';
    note.content='This should be replaced by restore.';
    await CyberVaultDB.put(db,'records',note);
    await CyberVaultDB.delete(db,'noteAttachments','backup-test-attachment');
    await CyberVaultDB.delete(db,'files','backup-test-file');
    await CyberVaultDB.delete(db,'learningLogs','backup-test-log');
  });
  await page.locator('#lgBackupList [data-restore-backup]').first().click();
  await page.locator('#backupRestoreDialog').waitFor({state:'visible'});
  assert((await page.locator('#restoreBackupSummary').textContent()).includes('records:'),'Restore preview should show store counts.');
  await page.locator('[data-close-learning-dialog="backupRestoreDialog"]').click();
  assert.equal(await page.evaluate(async()=> (await CyberVaultDB.get(await CyberVaultDB.open(),'records','backup-test-note')).title),'Mutated note after snapshot');
  console.log('PASS: Restore preview can be cancelled without changing current data.');

  // A wrong confirmation must not start a restore.
  await page.locator('#lgBackupList [data-restore-backup]').first().click();
  await page.locator('#restoreConfirmation').fill('not restore');
  await page.locator('#backupRestoreForm button[type="submit"]').click();
  assert.equal(await page.evaluate(async()=> (await CyberVaultDB.get(await CyberVaultDB.open(),'records','backup-test-note')).title),'Mutated note after snapshot');
  console.log('PASS: Restore requires the exact RESTORE confirmation.');

  await page.locator('#restoreConfirmation').fill('RESTORE');
  await Promise.all([
    page.waitForNavigation({waitUntil:'load'}),
    page.locator('#backupRestoreForm button[type="submit"]').click()
  ]);
  const restored = await page.evaluate(async () => {
    const db=await CyberVaultDB.open();
    const note=await CyberVaultDB.get(db,'records','backup-test-note');
    const attachment=await CyberVaultDB.get(db,'noteAttachments','backup-test-attachment');
    const file=await CyberVaultDB.get(db,'files','backup-test-file');
    const log=await CyberVaultDB.get(db,'learningLogs','backup-test-log');
    const backups=await CyberVaultDB.getAll(db,'learningBackups');
    return {
      noteTitle:note?.title,
      noteBody:note?.content,
      attachmentText:attachment?.blob ? await attachment.blob.text() : null,
      fileText:file?.blob ? await file.blob.text() : null,
      learningLogTitle:log?.title,
      backupCount:backups.length,
      backupIds:backups.map(b=>b.id)
    };
  });
  assert.equal(restored.noteTitle,'Original recovery note');
  assert.equal(restored.noteBody,'Original note body');
  assert.equal(restored.attachmentText,'cybervault evidence survives restore');
  assert.equal(restored.fileText,'cybervault evidence survives restore');
  assert.equal(restored.learningLogTitle,'Original learning log');
  assert.equal(restored.backupCount,20,'Restore must preserve existing backup history, including rejected snapshots.');
  assert.equal(new Set(restored.backupIds).size,20,'Backup history must not contain duplicate IDs.');
  console.log('PASS: Restore recovers Notes, Workspace files, Blob attachments and Learning data; backup history remains intact.');
  console.log('Backup and recovery browser checks passed.');
  await context.close();
} finally {
  if (browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
