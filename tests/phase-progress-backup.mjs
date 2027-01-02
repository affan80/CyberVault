import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const requested=pathname==='/'?'/index.html':pathname;
  const file=path.resolve(root,'.'+requested);
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end('Forbidden');
  fs.readFile(file,(error,data)=>{
    if(error)return res.writeHead(404).end('Not found');
    res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
  });
});
const listen=()=>new Promise((resolve,reject)=>{
  server.once('error',reject);
  server.listen(0,'127.0.0.1',()=>resolve(server.address().port));
});

let browser;
try{
  const port=await listen();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  await context.addInitScript(()=>{
    // Simulate progress created by an older version before IndexedDB mirroring existed.
    localStorage.setItem('cyber-roadmap-phase-2',JSON.stringify({'11-0':true,__completedDays:0}));
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{if(d.type()==='confirm')await d.accept();else await d.accept();});

  await page.goto(`http://127.0.0.1:${port}/phase-1.html`,{waitUntil:'load'});
  await page.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    const row=await CyberVaultDB.get(db,'records','cyber-roadmap-phase-2');
    return !!row?.progress?.['11-0'];
  },null,{timeout:10000});
  console.log('PASS: Legacy localStorage-only progress is migrated into the shared IndexedDB records store.');

  // Complete the first phase day and wait for the mirrored record to be durable.
  const firstDay=page.locator('.day-card').first().locator('input[type="checkbox"]');
  const count=await firstDay.count();
  assert(count>0,'Phase 1 first day must contain checklist tasks.');
  for(let i=0;i<count;i++)await firstDay.nth(i).check();
  await page.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    const row=await CyberVaultDB.get(db,'records','cyber-roadmap-phase-1');
    return row?.progress?.__completedDays===1;
  },null,{timeout:10000});
  console.log('PASS: Updated checklist state is mirrored into IndexedDB after user changes.');

  // Remove the initial empty snapshots, then reload so a new automatic snapshot
  // captures the completed phase progress and migrated legacy phase data.
  await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const rows=await CyberVaultDB.getAll(db,'learningBackups');
    for(const row of rows)await CyberVaultDB.delete(db,'learningBackups',row.id);
  });
  await page.reload({waitUntil:'load'});
  // Wait for the complete daily/weekly/monthly rotation. Waiting for only
  // the first snapshot races the remaining asynchronous snapshot writes and
  // can make the restore UI select a later snapshot of the modified state.
  await page.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    const backups=await CyberVaultDB.getAll(db,'learningBackups');
    return ['daily','weekly','monthly'].every(type =>
      backups.some(backup=>backup.type===type)
    );
  },null,{timeout:20000});
  const snapshotState=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const backups=await CyberVaultDB.getAll(db,'learningBackups');
    const latest=backups.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0];
    const phase1=latest?.data?.records?.find(r=>r.id==='cyber-roadmap-phase-1');
    const phase2=latest?.data?.records?.find(r=>r.id==='cyber-roadmap-phase-2');
    return {
      total:backups.length,
      phase1:phase1?.progress?.__completedDays,
      phase1TaskCount:Object.keys(phase1?.progress||{}).filter(k=>/^1-\d+$/.test(k)&&phase1.progress[k]).length,
      legacyPhase2:phase2?.progress?.['11-0']
    };
  });
  console.log('SNAPSHOT DEBUG:',JSON.stringify(snapshotState));
  assert(snapshotState.total>=1,'An automatic snapshot containing phase progress should exist: '+JSON.stringify(snapshotState));
  assert.equal(snapshotState.phase1,1,'Snapshot must contain the completed phase day.');
  assert.equal(snapshotState.phase1TaskCount,count,'Snapshot must include each checked task.');
  assert.equal(snapshotState.legacyPhase2,true,'Snapshot must include migrated legacy progress from other phases.');
  console.log('PASS: Automatic snapshots contain phase checklist progress for all three roadmap phases.');

  // Simulate a stale localStorage cache and changed current state. Restore must
  // bring the IndexedDB copy back, and the phase page must refresh its cache.
  await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const row=await CyberVaultDB.get(db,'records','cyber-roadmap-phase-1');
    row.progress={__completedDays:0};
    await CyberVaultDB.put(db,'records',row);
    localStorage.setItem('cyber-roadmap-phase-1',JSON.stringify({__completedDays:0}));
  });
  await page.goto(`http://127.0.0.1:${port}/learning.html`,{waitUntil:'load'});
  await page.waitForFunction(()=>document.querySelectorAll('#lgBackupList [data-restore-backup]').length>=3,null,{timeout:20000});
  await page.locator('#lgBackupList [data-restore-backup]').first().click();
  await page.locator('#backupRestoreDialog').waitFor({state:'visible'});
  await page.locator('#restoreConfirmation').fill('RESTORE');
  await Promise.all([
    page.waitForNavigation({waitUntil:'load'}),
    page.locator('#backupRestoreForm button[type="submit"]').click()
  ]);

  await page.goto(`http://127.0.0.1:${port}/phase-1.html`,{waitUntil:'load'});
  await page.waitForFunction(()=>document.querySelectorAll('.day-card input[type="checkbox"]:checked').length>0);
  const restored=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const row=await CyberVaultDB.get(db,'records','cyber-roadmap-phase-1');
    return {
      databaseDays:row?.progress?.__completedDays,
      localDays:JSON.parse(localStorage.getItem('cyber-roadmap-phase-1')||'{}').__completedDays,
      checked:document.querySelectorAll('.day-card:first-child input[type="checkbox"]:checked').length
    };
  });
  assert.equal(restored.databaseDays,1);
  assert.equal(restored.localDays,1,'Phase page must refresh stale localStorage from restored IndexedDB data.');
  assert.equal(restored.checked,count,'Restored checklist must show every completed task.');
  console.log('PASS: Restore recovers phase progress and refreshes a stale localStorage compatibility cache.');

  await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});
  await page.waitForFunction(()=>document.getElementById('overallPercent')?.textContent==='3%',null,{timeout:10000});
  assert.equal(await page.locator('#bar1').evaluate(el=>el.style.width),'10%');
  console.log('PASS: Main dashboard reads restored phase progress from IndexedDB.');

  await page.goto(`http://127.0.0.1:${port}/phase-2.html`,{waitUntil:'load'});
  await page.waitForFunction(()=>document.querySelector('.day-card input[data-key="11-0"]')?.checked===true);
  console.log('PASS: Migrated legacy checklist entries remain checked after restore and reload.');

  await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});
  await page.locator('#resetAll').click();
  await page.waitForFunction(()=>document.getElementById('overallPercent')?.textContent==='0%');
  const cleared=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    return Promise.all([1,2,3].map(phase=>CyberVaultDB.get(db,'records','cyber-roadmap-phase-'+phase)));
  });
  assert(cleared.every(row=>row===undefined),'Reset all must remove backed-up phase progress records as well as localStorage keys.');
  console.log('PASS: Reset all clears both the localStorage cache and IndexedDB phase progress records.');

  assert.equal(errors.length,0,errors.join('; '));
  console.log('Phase progress backup integration checks passed.');
  await context.close();
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
