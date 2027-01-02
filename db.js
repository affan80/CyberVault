(() => {
'use strict';
// Version 4 is a schema-compatible cache-busting upgrade. Existing stores and records are preserved.
const DB_NAME='cybersecurity-workspace-db',DB_VERSION=4;
const STORES=Object.freeze(['records','files','noteVersions','noteFolders','noteAttachments','noteSettings','learningLogs','learningGoals','learningTargets','learningMilestones','learningSkills','learningAssessments','learningReports','learningReminders','learningBackups']);
const connections=new Map();
function ensureStore(db,name){if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:'id'});}
function open(name=DB_NAME){
 if(typeof indexedDB==='undefined')return Promise.reject(new Error('IndexedDB is not available in this browser context.'));
 if(typeof name!=='string'||!name.trim())return Promise.reject(new TypeError('A non-empty database name is required.'));
 if(connections.has(name))return connections.get(name);
 const promise=new Promise((resolve,reject)=>{
  let req;try{req=indexedDB.open(name,DB_VERSION);}catch(error){connections.delete(name);reject(error);return;}
  req.onupgradeneeded=event=>{try{STORES.forEach(store=>ensureStore(req.result,store));req.result.dispatchEvent(new CustomEvent('cybervault:db-upgraded',{detail:{oldVersion:event.oldVersion,newVersion:event.newVersion,stores:STORES.slice()}}));}catch(error){req.transaction.abort();reject(error);}};
  req.onblocked=()=>{window.dispatchEvent(new CustomEvent('cybervault:db-blocked',{detail:{databaseName:name,version:DB_VERSION}}));console.warn('CyberVault database upgrade is waiting for another open tab to close.');};
  req.onerror=()=>{connections.delete(name);reject(req.error||new Error('Could not open CyberVault local storage.'));};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();connections.delete(name);window.dispatchEvent(new CustomEvent('cybervault:db-versionchange',{detail:{databaseName:name}}));};db.onclose=()=>connections.delete(name);resolve(db);};
 });
 connections.set(name,promise);return promise;
}
async function close(name=DB_NAME){const pending=connections.get(name);if(!pending)return;try{(await pending).close();}finally{connections.delete(name);}}
async function deleteDatabase(name){await close(name);return new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(name);req.onsuccess=()=>resolve(true);req.onerror=()=>reject(req.error||new Error('Could not delete the database.'));req.onblocked=()=>reject(new Error('Database deletion is blocked by another open connection.'));});}
function runTransaction(db,stores,mode,operation){return new Promise((resolve,reject)=>{let tx,result;try{tx=db.transaction(stores,mode);result=operation(tx);}catch(error){reject(error);return;}tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||new Error('IndexedDB transaction was aborted.'));tx.onerror=()=>reject(tx.error||new Error('IndexedDB transaction failed.'));});}
function request(db,store,mode,action){let result;return runTransaction(db,store,mode,tx=>{const req=action(tx.objectStore(store));req.onsuccess=()=>{result=req.result;};return req;}).then(()=>result);}
window.CyberVaultDB=Object.freeze({DB_NAME,DB_VERSION,STORES,open,close,deleteDatabase,runTransaction,getAll:(db,store)=>request(db,store,'readonly',s=>s.getAll()),get:(db,store,id)=>request(db,store,'readonly',s=>s.get(id)),put:(db,store,value)=>request(db,store,'readwrite',s=>s.put(value)),delete:(db,store,id)=>request(db,store,'readwrite',s=>s.delete(id))});
})();
