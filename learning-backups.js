(() => {
'use strict';
const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href='learning-backups.css';document.head.appendChild(stylesheet);
const DB=window.CyberVaultDB,$=id=>document.getElementById(id);
const FORMAT='cybervault-local-backup-v1',STORES=DB.STORES.filter(name=>name!=='learningBackups');
const RETENTION={daily:7,weekly:4,monthly:6};
const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function periods(){const now=new Date(),day=localDate(now),monday=new Date(now.getFullYear(),now.getMonth(),now.getDate());monday.setDate(monday.getDate()-(monday.getDay()+6)%7);return [{type:'daily',key:'daily:'+day},{type:'weekly',key:'weekly:'+localDate(monday)},{type:'monthly',key:'monthly:'+day.slice(0,7)}];}
function validate(backup){
 if(!backup||backup.format!==FORMAT||!backup.data||!backup.manifest||!['daily','weekly','monthly'].includes(backup.type)||!Number.isFinite(Date.parse(backup.createdAt)))return false;
 const total=STORES.reduce((sum,store)=>{
  const rows=backup.data[store],ids=new Set();
  if(!Array.isArray(rows)||backup.manifest[store]!==rows.length)return NaN;
  for(const row of rows){if(!row||typeof row.id!=='string'||ids.has(row.id))return NaN;ids.add(row.id);}
  return sum+rows.length;
 },0);
 const expected=STORES.slice().sort();
 const dataKeys=Object.keys(backup.data).sort(),manifestKeys=Object.keys(backup.manifest).sort();
 return Number.isFinite(total)&&backup.totalRecords===total&&
  dataKeys.length===expected.length&&dataKeys.every((key,index)=>key===expected[index])&&
  manifestKeys.length===expected.length&&manifestKeys.every((key,index)=>key===expected[index]);
}
async function allBackups(){const db=await DB.open();return DB.getAll(db,'learningBackups');}
async function createSnapshot(type,key){
 const db=await DB.open(),data={},manifest={};
 // Read every store in one readonly transaction so a snapshot represents one
 // consistent database state instead of a mixture of different moments.
 await DB.runTransaction(db,STORES,'readonly',tx=>{
  for(const store of STORES){const request=tx.objectStore(store).getAll();request.onsuccess=()=>{data[store]=request.result;manifest[store]=request.result.length;};}
 });
 const backup={id:key,format:FORMAT,type,periodKey:key,createdAt:new Date().toISOString(),data,manifest,totalRecords:Object.values(manifest).reduce((a,b)=>a+b,0)};
 if(!validate(backup))throw new Error('Snapshot validation failed. The previous backups were not changed.');
 await DB.put(db,'learningBackups',backup);
 return backup;
}
async function prune(type){
 const db=await DB.open(),rows=(await DB.getAll(db,'learningBackups')).filter(x=>x.type===type&&validate(x)).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
 for(const old of rows.slice(RETENTION[type]))await DB.delete(db,'learningBackups',old.id);
}
async function syncPhaseProgress(db){
 for(let phase=1;phase<=3;phase++){
  const key='cyber-roadmap-phase-'+phase;
  const existing=await DB.get(db,'records',key);
  if(existing?.progress&&typeof existing.progress==='object')continue;
  try{
   const legacy=JSON.parse(localStorage.getItem(key)||'{}');
   if(legacy&&typeof legacy==='object'&&Object.keys(legacy).length){
    await DB.put(db,'records',{id:key,kind:'roadmap-phase-progress',phase,progress:legacy,updatedAt:new Date().toISOString()});
   }
  }catch(error){console.warn('Could not migrate legacy phase progress into backup storage.',error);}
 }
}
async function runAutomatic(){
 const db=await DB.open();
 await syncPhaseProgress(db);
 if(navigator.storage?.persist)navigator.storage.persist().catch(()=>false);
 const rows=await DB.getAll(db,'learningBackups');
 for(const period of periods()){
  if(rows.some(x=>x.periodKey===period.key&&validate(x)))continue;
  const snapshot=await createSnapshot(period.type,period.key);
  await prune(period.type);
  window.dispatchEvent(new CustomEvent('cybervault:backup-created',{detail:{id:snapshot.id,type:snapshot.type,createdAt:snapshot.createdAt,totalRecords:snapshot.totalRecords}}));
 }
}
function countsText(backup){return STORES.map(store=>store+': '+backup.manifest[store]).join(' · ');}
const PORTABLE_FORMAT='cybervault-portable-export-v1';
function bytesToBase64(buffer){
 const bytes=new Uint8Array(buffer);let binary='';
 for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
 return btoa(binary);
}
function base64ToBytes(value){
 const binary=atob(value),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes;
}
async function encodePortable(value){
 if(value instanceof Blob)return {$cybervaultBlob:true,type:value.type||'',data:bytesToBase64(await value.arrayBuffer())};
 if(Array.isArray(value))return Promise.all(value.map(encodePortable));
 if(value&&typeof value==='object'){
  const result={};
  for(const [key,item] of Object.entries(value))result[key]=await encodePortable(item);
  return result;
 }
 return value;
}
async function decodePortable(value){
 if(Array.isArray(value))return Promise.all(value.map(decodePortable));
 if(value&&typeof value==='object'){
  const keys=Object.keys(value);
  if(value.$cybervaultBlob===true&&keys.length===3&&typeof value.type==='string'&&typeof value.data==='string'){
   return new Blob([base64ToBytes(value.data)],{type:value.type});
  }
  const result={};
  for(const [key,item] of Object.entries(value))result[key]=await decodePortable(item);
  return result;
 }
 return value;
}
async function freshSnapshot(){
 const db=await DB.open(),data={},manifest={};
 await DB.runTransaction(db,STORES,'readonly',tx=>{
  for(const store of STORES){const request=tx.objectStore(store).getAll();request.onsuccess=()=>{data[store]=request.result;manifest[store]=request.result.length;};}
 });
 const backup={id:'portable-'+Date.now(),format:FORMAT,type:'daily',periodKey:'portable:'+new Date().toISOString(),createdAt:new Date().toISOString(),data,manifest,totalRecords:Object.values(manifest).reduce((a,b)=>a+b,0)};
 if(!validate(backup))throw new Error('The current database snapshot failed validation. No export was created.');
 return backup;
}
async function exportPortable(){
 const backup=await freshSnapshot();
 const envelope={format:PORTABLE_FORMAT,exportedAt:new Date().toISOString(),backup:await encodePortable(backup)};
 const file=new Blob([JSON.stringify(envelope)],{type:'application/json'});
 const url=URL.createObjectURL(file),anchor=document.createElement('a');
 anchor.href=url;anchor.download='cybervault-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
 document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 return backup;
}
async function readPortableFile(file){
 if(!file||file.size===0)throw new Error('Choose a non-empty CyberVault backup file.');
 if(file.size>512*1024*1024)throw new Error('This backup is larger than the 512 MB import safety limit.');
 let envelope;
 try{envelope=JSON.parse(await file.text());}catch{throw new Error('The selected file is not valid JSON.');}
 if(!envelope||envelope.format!==PORTABLE_FORMAT||!envelope.backup)throw new Error('This is not a supported CyberVault portable backup.');
 let backup;
 try{backup=await decodePortable(envelope.backup);}catch{throw new Error('The backup contains invalid or unreadable file data.');}
 if(!validate(backup))throw new Error('Backup validation failed. The file may be incomplete or modified.');
 return backup;
}
function installPortableControls(){
 const section=$('learningBackupSection'),heading=section?.querySelector('.lg-backup-list-head');
 if(!section||!heading)return;
 const controls=document.createElement('div');
 controls.className='lg-portable-controls';
 controls.style.cssText='display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0';
 controls.innerHTML='<button class="primary" id="exportPortableBackup" type="button">Download backup file</button><button id="choosePortableBackup" type="button">Import backup file</button><input id="portableBackupFile" type="file" accept=".json,application/json" hidden><span id="portableBackupStatus" class="muted" role="status" aria-live="polite"></span>';
 heading.before(controls);
 controls.querySelector('#exportPortableBackup').addEventListener('click',async()=>{
  const button=controls.querySelector('#exportPortableBackup');button.disabled=true;controls.querySelector('#portableBackupStatus').textContent='Preparing a complete backup…';
  try{const backup=await exportPortable();controls.querySelector('#portableBackupStatus').textContent='Downloaded '+backup.totalRecords+' records, including attached files.';}
  catch(error){controls.querySelector('#portableBackupStatus').textContent='Export failed: '+error.message;}
  finally{button.disabled=false;}
 });
 controls.querySelector('#choosePortableBackup').addEventListener('click',()=>controls.querySelector('#portableBackupFile').click());
 controls.querySelector('#portableBackupFile').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
   const backup=await readPortableFile(file);selectedBackup=backup;
   $('restoreBackupSummary').textContent='EXTERNAL FILE · '+file.name+' · '+new Date(backup.createdAt).toLocaleString()+' · '+backup.totalRecords+' records. '+countsText(backup);
   $('restoreConfirmation').value='';$('backupRestoreDialog').showModal();
   controls.querySelector('#portableBackupStatus').textContent='Backup validated. Review the restore preview before continuing.';
  }catch(error){controls.querySelector('#portableBackupStatus').textContent='Import rejected: '+error.message;}
  finally{event.target.value='';}
 });
}

let backups=[],selectedBackup=null;
function render(){
 backups.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
 const counts={daily:0,weekly:0,monthly:0};backups.forEach(b=>{if(counts[b.type]!=null)counts[b.type]++;});
 if($('backupDailyCount')){$('backupDailyCount').textContent=counts.daily+' / 7 daily';$('backupWeeklyCount').textContent=counts.weekly+' / 4 weekly';$('backupMonthlyCount').textContent=counts.monthly+' / 6 monthly';}
 if($('backupLastCreated'))$('backupLastCreated').textContent=backups[0]?'Latest: '+new Date(backups[0].createdAt).toLocaleString():'No backup yet';
 if($('lgBackupList')){$('lgBackupList').innerHTML=backups.map(b=>'<article class="lg-backup-item"><div><div class="lg-meta"><span class="tag">'+b.type+'</span><span class="tag">'+b.totalRecords+' records</span></div><h3>'+new Date(b.createdAt).toLocaleString()+'</h3><small>'+countsText(b)+'</small></div><button class="primary" type="button" data-restore-backup="'+b.id+'">Preview restore</button></article>').join('');$('lgBackupEmpty').hidden=backups.length>0;}
 if($('backupStatusTitle')){$('backupStatusTitle').textContent=backups.length?'Local backups available':'Waiting for first backup';$('backupStatusText').textContent=backups.length?'Latest snapshot: '+new Date(backups[0].createdAt).toLocaleString()+'. Automatic rotation is active.':'A snapshot will be created automatically when the app opens.';}
}
async function refresh(){backups=(await allBackups()).filter(validate);render();}
function openRestore(backup){selectedBackup=backup;$('restoreBackupSummary').textContent=backup.type.toUpperCase()+' snapshot · '+new Date(backup.createdAt).toLocaleString()+' · '+backup.totalRecords+' records. '+countsText(backup);$('restoreConfirmation').value='';$('backupRestoreDialog').showModal();}
async function restore(backup){
 if(!validate(backup))throw new Error('This snapshot is incomplete or invalid. Restore was cancelled.');
 const db=await DB.open();
 await DB.runTransaction(db,STORES,'readwrite',tx=>{
  for(const store of STORES){const objectStore=tx.objectStore(store);objectStore.clear();backup.data[store].forEach(row=>objectStore.put(row));}
 });
}
async function init(){
 try{
  await runAutomatic();
  if($('lgBackupList'))await refresh();
  else await allBackups();
 }catch(error){
  console.error('Automatic backup failed',error);
  if($('backupStatusTitle')){$('backupStatusTitle').textContent='Backup could not be completed';$('backupStatusText').textContent=error.message+' Existing valid snapshots were retained.';}
 }
}
if($('lgBackupList')){
 installPortableControls();
 $('lgBackupList').addEventListener('click',event=>{const b=event.target.closest('[data-restore-backup]');if(!b)return;const backup=backups.find(x=>x.id===b.dataset.restoreBackup);if(backup)openRestore(backup);});
 $('backupRestoreForm').addEventListener('submit',async event=>{event.preventDefault();if($('restoreConfirmation').value.trim()!=='RESTORE'){alert('Type RESTORE exactly to confirm.');return;}if(!selectedBackup)return;try{await restore(selectedBackup);$('backupRestoreDialog').close();alert('Snapshot restored. CyberVault will reload to show the restored data.');window.location.reload();}catch(error){alert('Restore failed: '+error.message);}});
 document.querySelectorAll('[data-close-learning-dialog]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.closeLearningDialog).close()));
}
window.addEventListener('cybervault:backup-created',()=>{if($('lgBackupList'))refresh().catch(console.error);});
init();
})();
