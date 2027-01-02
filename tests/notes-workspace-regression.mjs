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
  const errors = [];
  let promptValue = null;
  const confirmMessages = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.route('https://esm.sh/**',route=>route.abort());
  page.on('dialog',async d=>{ if(d.type()==='prompt') await d.accept(promptValue||''); else if(d.type()==='confirm'){confirmMessages.push(d.message());await d.accept();} else await d.accept(); });

  // Notes: folder relationships, create/edit, version history and Blob attachments.
  await page.goto(`http://127.0.0.1:${port}/notes.html`,{waitUntil:'load'});
  await page.locator('#newNoteFolder').click();
  await page.locator('#noteFolderName').fill('Regression folder');
  await page.locator('#noteFolderForm button.primary').click();
  await page.locator('#newNote').click();
  await page.locator('#noteTitle').fill('Regression note');
  await page.locator('#noteContent').fill('Original note content');
  await page.locator('#noteFolder').selectOption({label:'Regression folder'});
  await page.locator('#noteEditorForm button[type="submit"]').click();
  await page.locator('#notesRecent').getByText('Regression note').waitFor();

  await page.locator('#notesRecent [data-note-edit]').first().click();
  await page.locator('#noteContent').fill('Edited note content');
  await page.locator('#noteEditorForm button[type="submit"]').click();
  await page.locator('#notesRecent').getByText('Regression note').waitFor();

  await page.locator('#notesRecent [data-note-open]').first().click();
  await page.locator('#historyOpenedNote').click();
  await page.locator('#noteHistoryList [data-restore-version]').first().click();
  await page.waitForTimeout(100);
  const noteState = await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const records=await CyberVaultDB.getAll(db,'records');
    const folders=await CyberVaultDB.getAll(db,'noteFolders');
    const versions=await CyberVaultDB.getAll(db,'noteVersions');
    const note=records.find(r=>r.title==='Regression note');
    return {note,folder:folders.find(f=>f.id===note?.folderId),versions:versions.filter(v=>v.noteId===note?.id)};
  });
  assert.equal(noteState.note?.content,'Original note content','Restoring a prior version must restore its content.');
  assert.equal(noteState.folder?.name,'Regression folder','Note folder relationship must survive edits and restore.');
  assert(noteState.versions.length>=2,'Edits and restore must preserve version history.');
  await page.locator('#closeNoteHistory').click();
  await page.locator('#closeDetail').click();
  console.log('PASS: Notes create/edit, folder relationships, version history and restore.');

  // Attach a real Blob to the saved note and verify it is persisted unchanged.
  await page.locator('#notesRecent [data-note-edit]').first().click();
  const attachment = Buffer.from('notes attachment integrity payload');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('#attachNoteFiles').click()
  ]);
  await chooser.setFiles({name:'note-evidence.txt',mimeType:'text/plain',buffer:attachment});
  await page.waitForTimeout(150);
  const attachmentState = await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const rows=await CyberVaultDB.getAll(db,'noteAttachments');
    const row=rows.find(x=>x.fileName==='note-evidence.txt');
    return {exists:!!row,noteId:row?.noteId,text:row?.blob?await row.blob.text():null};
  });
  assert(attachmentState.exists,'Note attachment must be saved.');
  assert.equal(attachmentState.text,'notes attachment integrity payload');
  assert.equal(attachmentState.noteId,noteState.note.id);
  console.log('PASS: Note attachment Blob is saved and associated with the correct note.');

  // Use a dedicated fixture so the original note remains available for
  // the subsequent Workspace export/import test.
  await page.locator('#closeNoteEditor').click();
  const deletionFixtureId=await page.evaluate(async(originalId)=>{
    const db=await CyberVaultDB.open();
    const [records,versions,attachments]=await Promise.all([
      'records','noteVersions','noteAttachments'
    ].map(store=>CyberVaultDB.getAll(db,store)));
    const original=records.find(row=>row.id===originalId);
    if(!original)throw new Error('Original note fixture is missing.');
    const id='delete-fixture-note';
    await CyberVaultDB.put(db,'records',{...original,id,title:'Deletion regression note'});
    for(const version of versions.filter(row=>row.noteId===originalId)){
      await CyberVaultDB.put(db,'noteVersions',{...version,id:'delete-fixture-version-'+crypto.randomUUID(),noteId:id});
    }
    for(const attachment of attachments.filter(row=>row.noteId===originalId)){
      await CyberVaultDB.put(db,'noteAttachments',{...attachment,id:'delete-fixture-attachment-'+crypto.randomUUID(),noteId:id});
    }
    return id;
  },noteState.note.id);
  await page.reload({waitUntil:'load'});
  await page.locator('#notesRecent').getByText('Deletion regression note').waitFor();
  const deletionCard=page.locator('#notesRecent .note-item').filter({hasText:'Deletion regression note'});
  await deletionCard.locator('[data-note-delete]').click();
  await page.waitForFunction(async(id)=>{
    const db=await CyberVaultDB.open();
    const records=await CyberVaultDB.getAll(db,'records');
    const versions=await CyberVaultDB.getAll(db,'noteVersions');
    const attachments=await CyberVaultDB.getAll(db,'noteAttachments');
    return !records.some(row=>row.id===id)&&
      !versions.some(row=>row.noteId===id)&&
      !attachments.some(row=>row.noteId===id);
  },deletionFixtureId,{timeout:10000});
  const deletedNoteState=await page.evaluate(async(id)=>{
    const db=await CyberVaultDB.open();
    const [records,versions,attachments]=await Promise.all([
      'records','noteVersions','noteAttachments'
    ].map(store=>CyberVaultDB.getAll(db,store)));
    return {
      recordExists:records.some(row=>row.id===id),
      versionCount:versions.filter(row=>row.noteId===id).length,
      attachmentCount:attachments.filter(row=>row.noteId===id).length
    };
  },deletionFixtureId);
  assert.deepEqual(deletedNoteState,{recordExists:false,versionCount:0,attachmentCount:0});
  console.log('PASS: Note deletion removes the note, its version history and attachments together.');

  // Workspace: seed records and binary files, export, then import into a clean profile.
  await page.goto(`http://127.0.0.1:${port}/workspace.html`,{waitUntil:'load'});
  await page.locator('#quickAddAssessment').click();
  await page.locator('[name="title"]').fill('Workspace regression assessment');
  await page.locator('[name="target"]').fill('localhost test fixture');
  await page.locator('#recordForm button[type="submit"]').click();
  await page.locator('#assessmentList').getByText('Workspace regression assessment').waitFor();

  promptValue = 'Workspace regression assessment';
  await page.locator('.side-link[data-view="evidence"]').click();
  const evidence = Buffer.from('workspace evidence integrity payload');
  const [evidenceChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('[data-upload-kind="evidence"]').click()
  ]);
  await evidenceChooser.setFiles({name:'workspace-evidence.txt',mimeType:'text/plain',buffer:evidence});
  await page.waitForTimeout(200);
  promptValue = null;
  await page.locator('.side-link[data-view="overview"]').click();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#exportBackup').click()
  ]);
  const backupPath = await download.path();
  assert(backupPath,'Workspace export must produce a downloadable backup.');
  const backupText = fs.readFileSync(backupPath,'utf8');
  const backup = JSON.parse(backupText);
  assert.equal(backup.format,'cyber-workspace-backup-v1');
  assert(backup.records.some(r=>r.title==='Workspace regression assessment'));
  assert(backup.records.some(r=>r.title==='Regression note'));
  assert(backup.files.some(f=>f.fileName==='workspace-evidence.txt'&&f.data));
  assert(backup.noteAttachments.some(f=>f.fileName==='note-evidence.txt'&&f.data));
  console.log('PASS: Workspace export includes linked records, Notes metadata and binary evidence as base64.');

  const importedContext = await browser.newContext();
  const importedPage = await importedContext.newPage();
  const importedErrors = [];
  importedPage.on('pageerror',e=>importedErrors.push(e.message));
  importedPage.on('dialog',async d=>{ if(d.type()==='confirm') await d.accept(); else if(d.message().includes('imported successfully')) await d.accept(); else { importedErrors.push(d.message()); await d.dismiss(); } });
  await importedPage.goto(`http://127.0.0.1:${port}/workspace.html`,{waitUntil:'load'});
  await importedPage.locator('#importBackup').setInputFiles({name:'workspace-backup.json',mimeType:'application/json',buffer:Buffer.from(backupText)});
  await importedPage.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    return (await CyberVaultDB.getAll(db,'records')).some(r=>r.title==='Workspace regression assessment');
  },null,{timeout:10000});
  const imported = await importedPage.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const [records,files,attachments,versions,folders]=await Promise.all([
      'records','files','noteAttachments','noteVersions','noteFolders'
    ].map(s=>CyberVaultDB.getAll(db,s)));
    const workspaceFile=files.find(f=>f.fileName==='workspace-evidence.txt');
    const noteFile=attachments.find(f=>f.fileName==='note-evidence.txt');
    return {
      assessment:records.some(r=>r.title==='Workspace regression assessment'),
      note:records.some(r=>r.title==='Regression note'&&r.content==='Original note content'),
      workspaceBlob:workspaceFile?.blob?await workspaceFile.blob.text():null,
      noteBlob:noteFile?.blob?await noteFile.blob.text():null,
      history:versions.some(v=>v.noteId===records.find(r=>r.title==='Regression note')?.id),
      folder:folders.some(f=>f.name==='Regression folder')
    };
  });
  assert(imported.assessment&&imported.note&&imported.history&&imported.folder,'Imported records and Notes relationships must be preserved.');
  assert.equal(imported.workspaceBlob,'workspace evidence integrity payload');
  assert.equal(imported.noteBlob,'notes attachment integrity payload');
  assert.equal(importedErrors.length,0,importedErrors.join('; '));
  console.log('PASS: Workspace import restores records, folders, version history and both Workspace/Notes Blob evidence.');

  // A malformed backup must be rejected before any part of it is written.
  const invalidContext = await browser.newContext();
  const invalidPage = await invalidContext.newPage();
  const alerts = [];
  invalidPage.on('dialog',async d=>{alerts.push(d.message());await d.dismiss();});
  await invalidPage.goto(`http://127.0.0.1:${port}/workspace.html`,{waitUntil:'load'});
  const malformed = {
    format:'cyber-workspace-backup-v1',
    records:[{id:'must-not-partially-import',kind:'records',title:'Partial import sentinel'}],
    files:[{id:'broken-file',fileName:'broken.bin',data:'%%%not-base64%%%'}],
    noteVersions:[],noteFolders:[],noteAttachments:[]
  };
  await invalidPage.locator('#importBackup').setInputFiles({name:'malformed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(malformed))});
  await invalidPage.waitForTimeout(200);
  const partialRecord = await invalidPage.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    return CyberVaultDB.get(db,'records','must-not-partially-import');
  });
  assert.equal(partialRecord,undefined,'Invalid backup must not partially write its valid-looking records.');
  assert(alerts.some(x=>x.includes('Could not import backup')),'Invalid backup should show a clear import error.');
  console.log('PASS: Malformed backup is rejected without partially importing records.');

  // Cross-module relationship integrity: deleting an assessment must not orphan
  // or destroy linked Notes, findings, reports, links, or uploaded evidence.
  await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const assessment=(await CyberVaultDB.getAll(db,'records')).find(r=>r.title==='Workspace regression assessment');
    if(!assessment)throw new Error('Assessment fixture is missing.');
    for(const kind of ['findings','notes','links','reports']){
      await CyberVaultDB.put(db,'records',{
        id:'cross-module-'+kind,kind,title:'Linked '+kind,assessmentId:assessment.id,
        noteType:kind==='notes'?'note':undefined,content:kind==='notes'?'Linked note content':undefined,
        url:kind==='links'?'https://example.test/reference':undefined,
        createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()
      });
    }
    const files=await CyberVaultDB.getAll(db,'files');
    const evidence=files.find(f=>f.fileName==='workspace-evidence.txt');
    if(!evidence)throw new Error('Workspace evidence fixture is missing.');
    if(evidence.assessmentId!==assessment.id)throw new Error('Workspace evidence was not linked to the assessment.');
  });
  await page.locator('.side-link[data-view="assessments"]').click();
  const assessmentRow=page.locator('#assessmentList .record-item').filter({hasText:'Workspace regression assessment'});
  await assessmentRow.locator('[data-action="delete"]').click();
  await page.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    const records=await CyberVaultDB.getAll(db,'records');
    const assessment=records.find(r=>r.title==='Workspace regression assessment');
    return !assessment&&['findings','notes','links','reports'].every(kind=>records.find(r=>r.id==='cross-module-'+kind)?.assessmentId==='');
  },null,{timeout:10000});
  const relationshipState=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const records=await CyberVaultDB.getAll(db,'records');
    const files=await CyberVaultDB.getAll(db,'files');
    const evidence=files.find(f=>f.fileName==='workspace-evidence.txt');
    return {
      preservedKinds:['findings','notes','links','reports'].every(kind=>!!records.find(r=>r.id==='cross-module-'+kind)),
      allRecordsUnlinked:['findings','notes','links','reports'].every(kind=>records.find(r=>r.id==='cross-module-'+kind)?.assessmentId===''),
      evidenceUnlinked:evidence?.assessmentId==='',
      evidenceText:evidence?.blob?await evidence.blob.text():null
    };
  });
  assert(relationshipState.preservedKinds&&relationshipState.allRecordsUnlinked,'Related records must remain present and have no stale assessment references.');
  assert.equal(relationshipState.evidenceUnlinked,true,'Uploaded evidence must remain present but unlinked.');
  assert.equal(relationshipState.evidenceText,'workspace evidence integrity payload','Unlinking must preserve the original evidence Blob.');
  console.log('PASS: Deleting an assessment atomically preserves and unlinks related records and binary evidence.');

  assert.equal(errors.length,0,errors.join('; '));
  console.log('Notes and Workspace regression checks passed.');
  await importedContext.close();
  await invalidContext.close();
  await context.close();
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
