import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright';

const root=process.cwd(),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname),requested=pathname==='/'?'/index.html':pathname,file=path.resolve(root,'.'+requested);
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end('Forbidden');
 fs.readFile(file,(error,data)=>{if(error)return res.writeHead(404).end('Not found');res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}).end(data);});
});
let browser;
try{
 const port=await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server.address().port));});
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({acceptDownloads:true}),page=await context.newPage();
 page.on('dialog',dialog=>dialog.accept());
 await page.goto(`http://127.0.0.1:${port}/learning.html`,{waitUntil:'load'});
 await page.waitForFunction(()=>document.querySelector('#exportPortableBackup'));
 const fixture=await page.evaluate(async()=>{
  const db=await CyberVaultDB.open(),blob=new Blob(['portable evidence survives export/import'],{type:'text/plain'});
  await CyberVaultDB.put(db,'records',{id:'portable-test-note',kind:'notes',title:'Portable original',content:'Original body'});
  await CyberVaultDB.put(db,'files',{id:'portable-test-file',fileName:'evidence.txt',size:blob.size,type:blob.type,blob});
  await CyberVaultDB.put(db,'noteAttachments',{id:'portable-test-attachment',noteId:'portable-test-note',fileName:'attachment.txt',size:blob.size,type:blob.type,blob});
  return {stores:CyberVaultDB.STORES.length};
 });
 assert.equal(fixture.stores,15);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#exportPortableBackup').click()]);
 const downloadedPath=await download.path();
 assert(download.suggestedFilename().startsWith('cybervault-backup-'));
 const envelope=JSON.parse(fs.readFileSync(downloadedPath,'utf8'));
 assert.equal(envelope.format,'cybervault-portable-export-v1');
 assert.equal(envelope.backup.data.files[0].blob.$cybervaultBlob,true);
 console.log('PASS: Portable export downloads a validated JSON snapshot and encodes Blob evidence.');

 await page.evaluate(async()=>{
  const db=await CyberVaultDB.open();
  await CyberVaultDB.put(db,'records',{id:'portable-test-note',kind:'notes',title:'Changed after export',content:'Changed body'});
  await CyberVaultDB.delete(db,'files','portable-test-file');
  await CyberVaultDB.delete(db,'noteAttachments','portable-test-attachment');
 });
 await page.locator('#portableBackupFile').setInputFiles(downloadedPath);
 await page.locator('#backupRestoreDialog').waitFor({state:'visible'});
 assert((await page.locator('#restoreBackupSummary').textContent()).includes('EXTERNAL FILE'));
 await page.locator('#restoreConfirmation').fill('RESTORE');
 await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.locator('#backupRestoreForm button[type=submit]').click()]);
 const restored=await page.evaluate(async()=>{
  const db=await CyberVaultDB.open(),note=await CyberVaultDB.get(db,'records','portable-test-note'),file=await CyberVaultDB.get(db,'files','portable-test-file'),attachment=await CyberVaultDB.get(db,'noteAttachments','portable-test-attachment');
  return {title:note?.title,content:note?.content,fileText:file?.blob?await file.blob.text():null,attachmentText:attachment?.blob?await attachment.blob.text():null};
 });
 assert.equal(restored.title,'Portable original');
 assert.equal(restored.content,'Original body');
 assert.equal(restored.fileText,'portable evidence survives export/import');
 assert.equal(restored.attachmentText,'portable evidence survives export/import');
 console.log('PASS: Import restores records, Workspace Blob files and Notes Blob attachments from the downloaded file.');

 const invalid=path.join(os.tmpdir(),'cybervault-invalid-import.json');
 fs.writeFileSync(invalid,JSON.stringify({format:'not-cybervault',backup:{}}));
 await page.locator('#portableBackupFile').setInputFiles(invalid);
 await page.waitForFunction(()=>document.querySelector('#portableBackupStatus')?.textContent.startsWith('Import rejected'));
 assert.match(await page.locator('#portableBackupStatus').textContent(),/Import rejected/);
 assert.equal(await page.evaluate(async()=>(await CyberVaultDB.get(await CyberVaultDB.open(),'records','portable-test-note')).title),'Portable original');
 fs.rmSync(invalid,{force:true});
 console.log('PASS: Unsupported import files are rejected without changing current data.');
 console.log('Portable backup browser checks passed.');
 await context.close();
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
