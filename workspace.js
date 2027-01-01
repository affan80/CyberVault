(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  let db, activeEdit = null, pendingKind = null, currentView = 'overview';
  const state = { assessments: [], findings: [], screenshots: [], evidence: [], links: [], notes: [], reports: [] };
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateLabel = (v) => v ? new Date(v).toLocaleDateString() : 'Not set';
  const dbReady = () => window.CyberVaultDB.open();
  const request = (store, mode, action) => new Promise((resolve,reject) => { const tx=db.transaction(store,mode); const req=action(tx.objectStore(store)); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
  const all = async (store) => request(store,'readonly',s=>s.getAll());
  const put = async (store,value) => request(store,'readwrite',s=>s.put(value));
  const remove = async (store,id) => request(store,'readwrite',s=>s.delete(id));
  async function deleteAssessmentAndUnlink(id){
    return new Promise((resolve,reject)=>{
      let tx;
      try{
        tx=db.transaction(['records','files'],'readwrite');
        const records=tx.objectStore('records');
        records.delete(id);
        const recordRequest=records.getAll();
        recordRequest.onsuccess=()=>{
          for(const record of recordRequest.result){
            if(record.assessmentId===id){
              record.assessmentId='';
              record.updatedAt=new Date().toISOString();
              records.put(record);
            }
          }
        };
        const files=tx.objectStore('files');
        const fileRequest=files.getAll();
        fileRequest.onsuccess=()=>{
          for(const file of fileRequest.result){
            if(file.assessmentId===id){
              file.assessmentId='';
              files.put(file);
            }
          }
        };
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error||new Error('Assessment deletion was aborted.'));
        tx.onerror=()=>reject(tx.error||new Error('Assessment deletion failed.'));
      }catch(error){
        if(tx)tx.abort();
        reject(error);
      }
    });
  }
  const get = async (store,id) => request(store,'readonly',s=>s.get(id));
  async function refresh(){
    const rows=await all('records'); Object.keys(state).forEach(k=>state[k]=rows.filter(x=>x.kind===k).sort((a,b)=>(b.updatedAt||b.createdAt||'').localeCompare(a.updatedAt||a.createdAt||'')));
    const files=await all('files'); state.screenshots=files.filter(f=>f.kind==='screenshot').sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); state.evidence=files.filter(f=>f.kind==='evidence').sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); state.reportFiles=files.filter(f=>f.kind==='report').sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    render();
  }
  function assessmentName(id){ return state.assessments.find(a=>a.id===id)?.title || 'Unlinked'; }
  function empty(msg){ return `<div class="empty-state">${esc(msg)}</div>`; }
  function recordRow(item,kind,sub=''){
    const status=item.status?`<span class="pill ${item.status==='Completed'?'good':item.status==='In Progress'?'warn':''}">${esc(item.status)}</span>`:'';
    return `<article class="record-item"><div class="record-main"><h3>${esc(item.title||item.name||item.fileName||'Untitled')}</h3><p>${status}${esc(sub||item.type||item.category||'')} · Updated ${dateLabel(item.updatedAt||item.createdAt)}</p>${item.description?`<p>${esc(item.description.slice(0,220))}</p>`:''}</div><div class="record-actions"><button class="small-button" data-action="view" data-kind="${kind}" data-id="${item.id}">Open</button><button class="small-button" data-action="edit" data-kind="${kind}" data-id="${item.id}">Edit</button><button class="small-button" data-action="delete" data-kind="${kind}" data-id="${item.id}">Delete</button></div></article>`;
  }
  function render(){
    $('statAssessments').textContent=state.assessments.length;
    $('statFindings').textContent=state.findings.filter(f=>!['Fixed','Accepted Risk'].includes(f.status)).length;
    $('statFiles').textContent=state.screenshots.length+state.evidence.length;
    $('statDocs').textContent=state.notes.length+state.reports.length;
    const recent=state.assessments.slice(0,4); $('recentAssessments').innerHTML=recent.length?recent.map(a=>recordRow(a,'assessments',a.type)).join(''):empty('No assessments yet. Create your first assessment to get started.');
    const q=($('assessmentSearch')?.value||'').toLowerCase(), st=$('assessmentStatus')?.value||'', ty=$('assessmentTypeFilter')?.value||'';
    const assessments=state.assessments.filter(a=>(a.title+' '+a.description+' '+a.target).toLowerCase().includes(q)&&(!st||a.status===st)&&(!ty||a.type===ty));
    $('assessmentList').innerHTML=assessments.length?assessments.map(a=>recordRow(a,'assessments',`${a.type||'Assessment'} · ${a.target||'No target'}`)).join(''):empty('No matching assessments.');
    $('findingList').innerHTML=state.findings.length?state.findings.map(f=>recordRow(f,'findings',`${f.severity||'Unrated'} · ${assessmentName(f.assessmentId)} · ${f.status||'Open'}`)).join(''):empty('No findings recorded. Add findings from an assessment.');
    $('linkList').innerHTML=state.links.length?state.links.map(l=>recordRow(l,'links',`${l.url||''} · ${assessmentName(l.assessmentId)}`)).join(''):empty('No reference links saved.');
    if($('noteList')) $('noteList').innerHTML=state.notes.length?state.notes.map(n=>recordRow(n,'notes',n.category||'Note')).join(''):empty('No notes yet.');
    $('reportList').innerHTML=state.reports.length?state.reports.map(r=>recordRow(r,'reports',`${r.category||'Report'} · ${assessmentName(r.assessmentId)}`)).join(''):empty('No reports yet.');
    renderFiles('screenshotList',state.screenshots); renderFiles('evidenceList',state.evidence); renderFiles('reportFileList',state.reportFiles);
  }
  function renderFiles(target,files){
    $(target).innerHTML=files.length?files.map(f=>`<article class="file-card">${f.kind==='screenshot'&&f.blobType?.startsWith('image/')?`<img data-file-preview="${f.id}" alt="${esc(f.fileName)}">`:`<div class="file-card-body">▣</div>`}<div class="file-card-body"><strong>${esc(f.fileName)}</strong><p>${esc(f.kind)} · ${formatBytes(f.size)}<br>${esc(assessmentName(f.assessmentId))}</p><div class="record-actions"><button class="small-button" data-action="download-file" data-id="${f.id}">Download</button><button class="small-button" data-action="delete-file" data-id="${f.id}">Remove</button></div></div></article>`).join(''):empty('No files uploaded yet.');
    files.filter(f=>f.kind==='screenshot'&&f.blobType?.startsWith('image/')).forEach(async f=>{const el=document.querySelector(`[data-file-preview="${f.id}"]`); if(el){const rec=await get('files',f.id); if(rec?.blob) el.src=URL.createObjectURL(rec.blob);}});
  }
  function formatBytes(n=0){if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(1)+' MB';}
  function switchView(view){currentView=view;document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+view));document.querySelectorAll('.side-link').forEach(b=>b.classList.toggle('selected',b.dataset.view===view));}
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.go)));
  function field(name,label,type='text',opts={}){
    const full=opts.full?' full':''; let control='';
    if(type==='textarea') control=`<textarea name="${name}" ${opts.required?'required':''} placeholder="${opts.placeholder||''}">${esc(opts.value||'')}</textarea>`;
    else if(type==='select') control=`<select name="${name}" ${opts.required?'required':''}>${(opts.options||[]).map(x=>`<option ${x===opts.value?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
    else if(type==='file') control=`<input name="${name}" type="file" ${opts.multiple?'multiple':''} ${opts.accept?`accept="${opts.accept}"`:''}>`;
    else control=`<input name="${name}" type="${type}" value="${esc(opts.value||'')}" ${opts.required?'required':''} placeholder="${opts.placeholder||''}">`;
    return `<div class="field${full}"><label>${label}${opts.required?' *':''}</label>${control}${opts.help?`<small>${opts.help}</small>`:''}</div>`;
  }
  const assessmentOptions=()=>[''].concat(state.assessments.map(a=>a.id));
  function assessmentSelect(){return `<div class="field"><label>Related assessment</label><select name="assessmentId"><option value="">Not linked</option>${state.assessments.map(a=>`<option value="${a.id}">${esc(a.title)}</option>`).join('')}</select></div>`;}
  function openForm(kind,item=null){activeEdit=item?.id||null; const edit=item||{}; let title='',fields='';
    if(kind==='assessments'){
      title=edit.id?'Edit assessment':'New assessment';
      fields=field('title','Assessment title','text',{required:true,value:edit.title,full:true})+field('type','Assessment type','select',{required:true,value:edit.type||'Vulnerability Assessment',options:['Vulnerability Assessment','Network Security Assessment','Web Application Security','Penetration Testing','Digital Forensics','Incident Response','Security Audit','Configuration Audit','Malware Analysis','Other']})+field('status','Status','select',{value:edit.status||'Draft',options:['Draft','In Progress','Under Review','Completed','Archived']})+field('description','Description','textarea',{value:edit.description,full:true})+field('target','Target name / IP / domain','text',{value:edit.target})+field('environment','Environment','select',{value:edit.environment||'Local Lab',options:['Local Lab','Development','Staging','Production','CTF','Other']})+field('scope','Authorized scope','textarea',{value:edit.scope,full:true,help:'Record the assets and activities explicitly authorized for this assessment.'})+field('authorization','Authorization reference','text',{value:edit.authorization,full:true})+field('assessor','Assessor','text',{value:edit.assessor})+field('startedAt','Date started','date',{value:edit.startedAt})+field('completedAt','Date completed','date',{value:edit.completedAt})+field('methodology','Methodology','textarea',{value:edit.methodology,full:true})+field('tools','Tools used (comma separated)','text',{value:edit.tools,full:true,placeholder:'Nmap, Wireshark, Burp Suite'})+field('summary','Executive summary','textarea',{value:edit.summary,full:true});
    } else if(kind==='findings'){
      title=edit.id?'Edit finding':'Add finding'; fields=field('title','Finding title','text',{required:true,value:edit.title,full:true})+assessmentSelect()+field('severity','Severity','select',{value:edit.severity||'Informational',options:['Critical','High','Medium','Low','Informational']})+field('status','Status','select',{value:edit.status||'Open',options:['Open','In Progress','Fixed','Accepted Risk']})+field('affectedAsset','Affected asset','text',{value:edit.affectedAsset})+field('description','Description','textarea',{value:edit.description,full:true})+field('evidenceNotes','Evidence / reproduction notes','textarea',{value:edit.evidenceNotes,full:true})+field('recommendation','Remediation recommendation','textarea',{value:edit.recommendation,full:true});
    } else if(kind==='links'){
      title=edit.id?'Edit reference link':'Add reference link';fields=field('title','Link title','text',{required:true,value:edit.title})+assessmentSelect()+field('url','URL','url',{required:true,value:edit.url,full:true,placeholder:'https://...'})+field('description','Why is this useful?','textarea',{value:edit.description,full:true})+field('category','Category','text',{value:edit.category,placeholder:'Documentation, advisory, tool…'});
    } else if(kind==='notes'){
      title=edit.id?'Edit note':'New note';fields=field('title','Note title','text',{required:true,value:edit.title,full:true})+assessmentSelect()+field('category','Category','text',{value:edit.category,placeholder:'Networking, Linux, Web Security…'})+field('tags','Tags (comma separated)','text',{value:edit.tags})+field('content','Note content (plain text / Markdown)','textarea',{value:edit.content,full:true,required:true});
    } else if(kind==='reports'){
      title=edit.id?'Edit report record':'Add report';fields=field('title','Report title','text',{required:true,value:edit.title,full:true})+assessmentSelect()+field('category','Report type','select',{value:edit.category||'Vulnerability Assessment',options:['Vulnerability Assessment','Network Scan','Security Audit','Incident Report','Penetration Test','Executive Summary','Other']})+field('status','Status','select',{value:edit.status||'Draft',options:['Draft','Under Review','Final']})+field('description','Summary','textarea',{value:edit.description,full:true})+field('reportFile','Attach report file','file',{accept:'.pdf,.doc,.docx,.txt,.md',help:'Upload the report after saving, using the Reports page upload action.'});
    }
    $('dialogKicker').textContent=kind.toUpperCase();$('dialogTitle').textContent=title;$('dialogFields').innerHTML=fields;$('recordDialog').dataset.kind=kind;$('recordDialog').showModal();
    const select=$('dialogFields').querySelector('[name="assessmentId"]'); if(select&&edit.assessmentId)select.value=edit.assessmentId;
  }
  function closeForm(){$('recordDialog').close();activeEdit=null;}
  $('closeDialog').onclick=closeForm;$('cancelDialog').onclick=closeForm;
  $('recordForm').addEventListener('submit',async e=>{e.preventDefault();const kind=$('recordDialog').dataset.kind,fd=new FormData(e.currentTarget),obj={};for(const [k,v] of fd.entries())if(!(v instanceof File))obj[k]=v;
    if(kind==='assessments'&&!obj.title.trim())return;
    if(kind==='links'){try{const u=new URL(obj.url);if(!['http:','https:'].includes(u.protocol))throw new Error();}catch{alert('Enter a valid http:// or https:// URL.');return;}}
    const now=new Date().toISOString(),old=activeEdit?await get('records',activeEdit):null;const record={...(old||{}),...obj,id:activeEdit||uid(),kind,createdAt:old?.createdAt||now,updatedAt:now};
    try{await put('records',record);closeForm();await refresh();}catch(err){alert('Could not save this record: '+err.message);}
  });
  $('newAssessment').onclick=$('quickAddAssessment').onclick=()=>{switchView('assessments');openForm('assessments');};
  $('newFinding').onclick=()=>openForm('findings');$('newLink').onclick=()=>openForm('links');$('newReport').onclick=()=>openForm('reports');
  $('assessmentSearch').oninput=render;$('assessmentStatus').onchange=render;$('assessmentTypeFilter').onchange=render;
  document.body.addEventListener('click',async e=>{
    const action=e.target.closest('[data-action]'); if(action){const {action:act,kind,id}=action.dataset;
      if(act==='edit'){const rec=await get('records',id);if(rec)openForm(kind,rec);}
      if(act==='delete'){
        const record=await get('records',id);
        if(!record)return;
        const isAssessment=record.kind==='assessments';
        const message=isAssessment
          ?'Delete this assessment? Related findings, notes, links, reports and uploaded files will be kept but unlinked.'
          :'Delete this record? Related uploaded files will remain in the file library.';
        if(confirm(message)){
          if(isAssessment)await deleteAssessmentAndUnlink(id);
          else await remove('records',id);
          await refresh();
        }
      }
      if(act==='view'){if(kind==='assessments')await showAssessment(id);else await showRecord(kind,id);}
      if(act==='download-file')await downloadFile(id);
      if(act==='delete-file'&&confirm('Remove this uploaded file permanently from this browser?')){await remove('files',id);await refresh();}
    }
    const upload=e.target.closest('[data-upload-kind]');if(upload){pendingKind=upload.dataset.uploadKind;$('globalFileInput').click();}
  });
  async function showRecord(kind,id){const r=await get('records',id);if(!r)return; $('detailContent').innerHTML=`<div class="dialog-head"><div><div class="kicker">${esc(kind)}</div><h2>${esc(r.title||'Record')}</h2></div></div><div class="detail-section"><p>${esc(r.content||r.description||r.url||'No additional details.')}</p>${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open reference ↗</a>`:''}</div>${r.assessmentId?`<p class="muted">Assessment: ${esc(assessmentName(r.assessmentId))}</p>`:''}`;$('detailDialog').showModal();}
  async function showAssessment(id){const a=await get('records',id);if(!a)return;const findings=state.findings.filter(f=>f.assessmentId===id),files=(await all('files')).filter(f=>f.assessmentId===id),links=state.links.filter(l=>l.assessmentId===id),reports=state.reports.filter(r=>r.assessmentId===id);
    $('detailContent').innerHTML=`<div class="dialog-head"><div><div class="kicker">${esc(a.type||'ASSESSMENT')} · ${esc(a.status||'Draft')}</div><h2>${esc(a.title)}</h2><p class="muted">${esc(a.target||'No target specified')} · ${dateLabel(a.startedAt)}</p></div><button class="small-button" id="editFromDetail">Edit</button></div>
    <div class="detail-section"><h3>Overview & scope</h3><p>${esc(a.description||'No description')}</p><p><b>Environment:</b> ${esc(a.environment||'—')} &nbsp; <b>Assessor:</b> ${esc(a.assessor||'—')}</p><p><b>Authorized scope:</b> ${esc(a.scope||'Not recorded')}</p><p><b>Authorization reference:</b> ${esc(a.authorization||'—')}</p></div>
    <div class="detail-section"><h3>Methodology & tools</h3><p>${esc(a.methodology||'Not recorded')}</p><p>${esc(a.tools||'No tools recorded')}</p></div>
    <div class="detail-section"><h3>Findings (${findings.length})</h3>${findings.length?findings.map(f=>`<p><b>${esc(f.title)}</b> · ${esc(f.severity)} · ${esc(f.status)}</p>`).join(''):'<p>No findings linked.</p>'}</div>
    <div class="detail-section"><h3>Files (${files.length})</h3>${files.map(f=>`<p>${esc(f.fileName)} · ${esc(f.kind)} · ${formatBytes(f.size)}</p>`).join('')||'<p>No files attached.</p>'}</div>
    <div class="detail-section"><h3>References (${links.length})</h3>${links.map(l=>`<p><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.title)}</a></p>`).join('')||'<p>No links attached.</p>'}</div>
    <div class="detail-section"><h3>Reports (${reports.length})</h3>${reports.map(r=>`<p>${esc(r.title)} · ${esc(r.status||'')}</p>`).join('')||'<p>No reports linked.</p>'}</div>`;
    $('detailDialog').showModal();$('editFromDetail').onclick=()=>{$('detailDialog').close();openForm('assessments',a);};
  }
  $('closeDetail').onclick=()=>$('detailDialog').close();
  $('globalFileInput').addEventListener('change',async e=>{const files=[...e.target.files];if(!files.length)return;const tooLarge=files.find(f=>f.size>50*1024*1024);if(tooLarge){alert('File exceeds the 50 MB per-file limit: '+tooLarge.name);e.target.value='';return;}let assessmentId=prompt('Optional: enter the assessment title to link these files to. Leave blank to keep them unlinked.');let linked=state.assessments.find(a=>a.title.toLowerCase()===String(assessmentId||'').toLowerCase());
    for(const file of files){const id=uid(),digest=await sha256(file);await put('files',{id,kind:pendingKind,fileName:file.name,size:file.size,blobType:file.type||'application/octet-stream',blob:file,sha256:digest,assessmentId:linked?.id||'',createdAt:new Date().toISOString()});}
    e.target.value='';await refresh();switchView(pendingKind==='screenshot'?'screenshots':pendingKind==='report'?'reports':'evidence');
  });
  async function sha256(file){try{if(!crypto.subtle)return 'Unavailable';const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}catch{return 'Unavailable';}}
  async function downloadFile(id){const f=await get('files',id);if(!f?.blob)return;const url=URL.createObjectURL(f.blob),a=document.createElement('a');a.href=url;a.download=f.fileName;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('exportBackup').onclick=async()=>{const records=await all('records'),files=await all('files'),noteVersions=await all('noteVersions'),noteFolders=await all('noteFolders'),noteAttachments=await all('noteAttachments');const pack=async rows=>{const out=[];for(const f of rows){const data=f.blob?await blobToBase64(f.blob):undefined;out.push({...f,blob:undefined,data});}return out;};const backup={format:'cyber-workspace-backup-v1',exportedAt:new Date().toISOString(),records,files:await pack(files),noteVersions,noteFolders,noteAttachments:await pack(noteAttachments)};downloadBlob(new Blob([JSON.stringify(backup)],{type:'application/json'}),'cyber-workspace-backup.json');};
  function blobToBase64(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob);});}
  function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function validateBackupRows(rows,label,blobField){
    if(!Array.isArray(rows))throw new Error(`Backup ${label} must be an array.`);
    const ids=new Set();
    return rows.map((item,index)=>{
      if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.id!=='string'||!item.id.trim())throw new Error(`Backup ${label} item ${index+1} has no valid ID.`);
      if(ids.has(item.id))throw new Error(`Backup ${label} contains duplicate ID: ${item.id}`);
      ids.add(item.id);
      const row={...item};
      if(Object.prototype.hasOwnProperty.call(row,'data')){
        if(typeof row.data!=='string'||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(row.data))throw new Error(`Backup ${label} contains invalid base64 data for ${row.id}.`);
        const raw=atob(row.data),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        row.blob=new Blob([bytes],{type:row[blobField]||'application/octet-stream'});
        delete row.data;
      }
      return row;
    });
  }
  $('importBackup').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      if(!data||data.format!=='cyber-workspace-backup-v1')throw new Error('Unsupported backup format');
      const records=validateBackupRows(data.records,'records','type');
      const files=validateBackupRows(data.files||[],'files','blobType');
      const noteVersions=validateBackupRows(data.noteVersions||[],'note versions','type');
      const noteFolders=validateBackupRows(data.noteFolders||[],'note folders','type');
      const noteAttachments=validateBackupRows(data.noteAttachments||[],'note attachments','type');
      const counts={records:records.length,files:files.length,noteVersions:noteVersions.length,noteFolders:noteFolders.length,noteAttachments:noteAttachments.length};
      if(!confirm(`Import ${counts.records} records, ${counts.files} files, ${counts.noteVersions} note versions, ${counts.noteFolders} folders and ${counts.noteAttachments} note attachments? Existing items with matching IDs will be replaced.`))return;
      await new Promise((resolve,reject)=>{
        let tx;
        try{
          tx=db.transaction(['records','files','noteVersions','noteFolders','noteAttachments'],'readwrite');
          tx.oncomplete=resolve;
          tx.onabort=()=>reject(tx.error||new Error('Import transaction was aborted.'));
          tx.onerror=()=>reject(tx.error||new Error('Import transaction failed.'));
          for(const row of records)tx.objectStore('records').put(row);
          for(const row of files)tx.objectStore('files').put(row);
          for(const row of noteVersions)tx.objectStore('noteVersions').put(row);
          for(const row of noteFolders)tx.objectStore('noteFolders').put(row);
          for(const row of noteAttachments)tx.objectStore('noteAttachments').put(row);
        }catch(error){if(tx)tx.abort();reject(error);}
      });
      await refresh();alert('Workspace backup imported successfully.');
    }catch(err){alert('Could not import backup: '+err.message);}
    e.target.value='';
  };
  async function init(){try{db=await dbReady();await refresh();}catch(err){alert('This browser could not open local workspace storage. Try a current version of Chrome, Firefox or Safari. '+err.message);}}
  init();
})();
