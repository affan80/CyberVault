(() => {
  'use strict';

  const DB_NAME = 'cybersecurity-workspace-db';
  const DB_VERSION = 2;
  const $ = id => document.getElementById(id);
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'plan-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const today = () => { const d = new Date(); return localDate(d); };
  const localDate = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  const shiftDate = (value, amount) => { const d = new Date(value + 'T12:00:00'); d.setDate(d.getDate()+amount); return localDate(d); };
  const prettyDate = value => value ? new Date(value + 'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}) : 'No target date';
  const dbReady = () => new Promise((resolve,reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('records')) request.result.createObjectStore('records',{keyPath:'id'}); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  let db;
  const request = (mode, action) => new Promise((resolve,reject) => {
    const tx = db.transaction('records',mode);
    const req = action(tx.objectStore('records'));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const allRecords = () => request('readonly', store => store.getAll());
  const saveRecord = record => request('readwrite', store => store.put(record));
  const deleteRecord = id => request('readwrite', store => store.delete(id));
  let dailyRecord = null;
  let dailyTasks = [];
  let roadmaps = [];
  let selectedRoadmapId = null;
  let editingTaskId = null;
  let editingRoadmapId = null;
  let debounceTimer = null;
  let roadmapView = 'cards';

  function statusPill(status) {
    const cls = status === 'Active' ? 'good' : status === 'Completed' ? 'good' : status === 'Paused' ? 'warn' : '';
    return '<span class="pill ' + cls + '">' + esc(status || 'Planned') + '</span>';
  }
  function priorityPill(priority) {
    const safePriority = ['High','Medium','Low'].includes(priority) ? priority : 'Medium';
    return '<span class="priority-pill priority-' + safePriority.toLowerCase() + '">' + safePriority + '</span>';
  }
  function progressOf(roadmap) {
    const tasks = (roadmap.milestones || []).flatMap(m => m.tasks || []);
    const done = tasks.filter(task => task.done).length;
    return {total:tasks.length,done,percent:tasks.length ? Math.round(done/tasks.length*100) : 0};
  }
  function updateStats() {
    const p = progressOf({milestones:roadmaps.flatMap(r=>r.milestones||[])});
    const selectedCount = dailyTasks.length;
    $('statDayTasks').textContent = selectedCount;
    $('statDayDone').textContent = dailyTasks.filter(t=>t.done).length + ' completed';
    $('statRoadmaps').textContent = roadmaps.filter(r=>r.status!=='Completed').length;
    $('statRoadmapTasks').textContent = p.percent + '%';
    const limit = shiftDate(today(),14);
    $('statDeadlines').textContent = roadmaps.filter(r=>r.targetDate && r.targetDate>=today() && r.targetDate<=limit && r.status!=='Completed').length;
  }
  function selectedDate() { return $('plannerDate').value || today(); }
  async function loadDaily() {
    const date = selectedDate();
    const records = await allRecords();
    dailyRecord = records.find(r=>r.kind==='planning-day' && r.date===date) || {id:'planning-day:'+date,kind:'planning-day',date,focus:'',reflection:'',tasks:[],updatedAt:new Date().toISOString()};
    dailyTasks = Array.isArray(dailyRecord.tasks) ? dailyRecord.tasks : [];
    $('dailyFocus').value = dailyRecord.focus || '';
    $('dailyReflection').value = dailyRecord.reflection || '';
    renderDaily();
  }
  function renderDaily() {
    const tasks = [...dailyTasks].sort((a,b)=>(a.start||'').localeCompare(b.start||'') || a.title.localeCompare(b.title));
    const done = tasks.filter(t=>t.done).length;
    const percent = tasks.length ? Math.round(done/tasks.length*100) : 0;
    $('dailyTaskCount').textContent = tasks.length + (tasks.length===1?' task':' tasks') + ' · ' + done + ' completed';
    $('dailyProgressText').textContent = percent + '% complete';
    $('dailyProgressBar').style.width = percent + '%';
    $('dailyEmpty').hidden = tasks.length > 0;
    $('dailyTaskList').innerHTML = tasks.map(task => {
      const time = task.start ? esc(task.start) + (task.end ? ' – ' + esc(task.end) : '') : 'No time set';
      return '<article class="daily-task ' + (task.done?'is-done':'') + '"><label class="daily-task-check"><input type="checkbox" data-task-toggle="' + esc(task.id) + '" ' + (task.done?'checked':'') + ' aria-label="Mark ' + esc(task.title) + ' complete"><span class="checkmark"></span></label><div class="daily-task-copy"><strong>' + esc(task.title) + '</strong><span>' + time + (task.notes?' · '+esc(task.notes):'') + '</span></div>' + priorityPill(task.priority) + '<div class="daily-task-actions"><button type="button" data-edit-daily="' + esc(task.id) + '" aria-label="Edit task">Edit</button><button type="button" data-delete-daily="' + esc(task.id) + '" aria-label="Delete task">×</button></div></article>';
    }).join('');
    updateStats();
  }
  async function persistDaily() {
    dailyRecord = {...dailyRecord,focus:$('dailyFocus').value,reflection:$('dailyReflection').value,tasks:dailyTasks,updatedAt:new Date().toISOString()};
    try {
      await saveRecord(dailyRecord);
      $('dailySaveStatus').textContent = 'Saved locally · ' + new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      updateStats();
    } catch (error) {
      $('dailySaveStatus').textContent = 'Could not save. Check browser storage settings.';
      console.error('Daily plan save failed',error);
    }
  }
  function scheduleDailySave() {
    $('dailySaveStatus').textContent = 'Saving…';
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(persistDaily,350);
  }
  function openTaskDialog(task=null) {
    editingTaskId = task?.id || null;
    const form = $('taskForm');
    form.reset();
    $('taskDialogTitle').textContent = task ? 'Edit task' : 'Add task';
    form.elements.title.value = task?.title || '';
    form.elements.date.value = task?.date || selectedDate();
    form.elements.priority.value = task?.priority || 'Medium';
    form.elements.start.value = task?.start || '';
    form.elements.end.value = task?.end || '';
    form.elements.notes.value = task?.notes || '';
    $('taskDialog').showModal();
  }
  $('taskForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.start && data.end && data.end < data.start) { alert('End time must be after the start time.'); return; }
    const date = data.date;
    const record = {id:editingTaskId || uid(),title:data.title.trim(),date,priority:data.priority,start:data.start,end:data.end,notes:data.notes.trim(),done:editingTaskId ? !!dailyTasks.find(t=>t.id===editingTaskId)?.done : false};
    $('taskDialog').close();
    if (date !== selectedDate()) {
      if (editingTaskId) {
        dailyTasks = dailyTasks.filter(task => task.id !== editingTaskId);
        await persistDaily();
        renderDaily();
      }
      const records = await allRecords();
      let target = records.find(r=>r.kind==='planning-day'&&r.date===date) || {id:'planning-day:'+date,kind:'planning-day',date,focus:'',reflection:'',tasks:[]};
      target.tasks = Array.isArray(target.tasks)?target.tasks:[];
      const index = target.tasks.findIndex(t=>t.id===record.id);
      if(index>=0) target.tasks[index]=record; else target.tasks.push(record);
      target.updatedAt = new Date().toISOString();
      await saveRecord(target);
      $('plannerDate').value = date;
      await loadDaily();
    } else {
      const index = dailyTasks.findIndex(t=>t.id===record.id);
      if(index>=0) dailyTasks[index]=record; else dailyTasks.push(record);
      await persistDaily();
      renderDaily();
    }
  });
  $('addDailyTask').onclick = () => openTaskDialog();
  $('dailyFocus').addEventListener('input',scheduleDailySave);
  $('dailyReflection').addEventListener('input',scheduleDailySave);
  $('plannerDate').addEventListener('change',async()=>{clearTimeout(debounceTimer);await persistDaily();await loadDaily();});
  $('dailyTaskList').addEventListener('change',async event=>{
    const id=event.target.dataset.taskToggle;
    if(!id)return;
    const task=dailyTasks.find(t=>t.id===id); if(task){task.done=event.target.checked;await persistDaily();renderDaily();}
  });
  $('dailyTaskList').addEventListener('click',async event=>{
    const edit=event.target.closest('[data-edit-daily]'), remove=event.target.closest('[data-delete-daily]');
    if(edit){const task=dailyTasks.find(t=>t.id===edit.dataset.editDaily);if(task)openTaskDialog(task);}
    if(remove){if(!confirm('Delete this task?'))return;dailyTasks=dailyTasks.filter(t=>t.id!==remove.dataset.deleteDaily);await persistDaily();renderDaily();}
  });
  $('carryTasks').onclick = async () => {
    const date=selectedDate(), previous=shiftDate(date,-1);
    const records=await allRecords(), source=records.find(r=>r.kind==='planning-day'&&r.date===previous);
    const unfinished=(source?.tasks||[]).filter(t=>!t.done);
    if(!unfinished.length){alert('There are no unfinished tasks on the previous day.');return;}
    const existing=new Set(dailyTasks.map(t=>t.title.toLowerCase()));
    const copies=unfinished.filter(t=>!existing.has(t.title.toLowerCase())).map(t=>({...t,id:uid(),date,done:false}));
    if(!copies.length){alert('Those unfinished tasks are already on this day.');return;}
    dailyTasks.push(...copies);await persistDaily();renderDaily();
  };

  function renderRoadmaps() {
    const query=$('roadmapSearch').value.trim().toLowerCase();
    const status=$('roadmapStatusFilter').value;
    const sort=$('roadmapSort').value;
    let rows=roadmaps.filter(r=>(!status||r.status===status)&&(!query||(r.title+' '+(r.description||'')).toLowerCase().includes(query)));
    rows.sort((a,b)=>{
      if(sort==='deadline')return (a.targetDate||'9999').localeCompare(b.targetDate||'9999');
      if(sort==='progress')return progressOf(b).percent-progressOf(a).percent;
      if(sort==='priority')return ({High:0,Medium:1,Low:2}[a.priority]??1)-({High:0,Medium:1,Low:2}[b.priority]??1);
      if(sort==='name')return a.title.localeCompare(b.title);
      return (b.updatedAt||'').localeCompare(a.updatedAt||'');
    });
    $('roadmapEmpty').hidden=rows.length>0 || !!selectedRoadmapId;
    $('roadmapCards').hidden=roadmapView!=='cards'||!!selectedRoadmapId;
    $('roadmapTableWrap').hidden=roadmapView!=='table'||!!selectedRoadmapId;
    $('roadmapCards').innerHTML=rows.map(r=>{
      const p=progressOf(r);
      return '<article class="roadmap-card"><button class="roadmap-card-open" type="button" data-open-roadmap="' + esc(r.id) + '"><span class="kicker">CUSTOM ROADMAP</span><strong>' + esc(r.title) + '</strong><span class="roadmap-card-description">' + esc(r.description||'No description added yet.') + '</span><span class="roadmap-card-progress"><span>' + p.done + ' / ' + p.total + ' tasks complete</span><b>' + p.percent + '%</b></span><span class="progress-track"><span class="progress-fill" style="width:' + p.percent + '%"></span></span><span class="roadmap-card-footer">' + statusPill(r.status) + priorityPill(r.priority) + '<small>Due ' + esc(prettyDate(r.targetDate)) + '</small></span></button></article>';
    }).join('');
    $('roadmapTableBody').innerHTML=rows.map(r=>{
      const p=progressOf(r);
      return '<tr><td><button class="table-roadmap-link" data-open-roadmap="' + esc(r.id) + '">' + esc(r.title) + '</button><small>' + esc(r.description||'') + '</small></td><td>' + p.done + ' / ' + p.total + '</td><td><div class="table-progress"><span>' + p.percent + '%</span><span class="progress-track"><span class="progress-fill" style="width:' + p.percent + '%"></span></span></div></td><td>' + priorityPill(r.priority) + '</td><td>' + statusPill(r.status) + '</td><td>' + esc(prettyDate(r.targetDate)) + '</td><td><button class="small-button" data-open-roadmap="' + esc(r.id) + '">Open</button></td></tr>';
    }).join('');
    $('roadmapEmpty').hidden=rows.length>0 || !!selectedRoadmapId;
    if(selectedRoadmapId) renderRoadmapDetail();
    updateStats();
  }
  function openRoadmapDialog(roadmap=null) {
    editingRoadmapId=roadmap?.id||null;
    const form=$('roadmapForm');form.reset();
    $('roadmapDialogTitle').textContent=roadmap?'Edit roadmap':'Create roadmap';
    form.elements.title.value=roadmap?.title||'';
    form.elements.description.value=roadmap?.description||'';
    form.elements.priority.value=roadmap?.priority||'Medium';
    form.elements.status.value=roadmap?.status||'Planned';
    form.elements.targetDate.value=roadmap?.targetDate||'';
    $('roadmapDialog').showModal();
  }
  $('roadmapForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const old=roadmaps.find(r=>r.id===editingRoadmapId);
    const record={...(old||{}),id:editingRoadmapId||uid(),kind:'custom-roadmap',title:data.title.trim(),description:data.description.trim(),priority:data.priority,status:data.status,targetDate:data.targetDate,milestones:old?.milestones||[],createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
    await saveRecord(record);$('roadmapDialog').close();await refreshRoadmaps();if(!old)openRoadmap(record.id);
  });
  $('createRoadmap').onclick=$('createFirstRoadmap').onclick=()=>openRoadmapDialog();
  $('roadmapSearch').addEventListener('input',renderRoadmaps);
  $('roadmapStatusFilter').addEventListener('change',renderRoadmaps);
  $('roadmapSort').addEventListener('change',renderRoadmaps);
  document.querySelectorAll('[data-roadmap-view]').forEach(button=>button.addEventListener('click',()=>{
    roadmapView=button.dataset.roadmapView;
    document.querySelectorAll('[data-roadmap-view]').forEach(b=>{const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    renderRoadmaps();
  }));
  $('roadmapCards').addEventListener('click',event=>{const button=event.target.closest('[data-open-roadmap]');if(button)openRoadmap(button.dataset.openRoadmap);});
  $('roadmapTableBody').addEventListener('click',event=>{const button=event.target.closest('[data-open-roadmap]');if(button)openRoadmap(button.dataset.openRoadmap);});
  function openRoadmap(id) {
    selectedRoadmapId=id;
    $('roadmapCards').hidden=true;$('roadmapTableWrap').hidden=true;$('roadmapEmpty').hidden=true;$('roadmapDetail').hidden=false;
    renderRoadmapDetail();
  }
  $('backToRoadmaps').onclick=()=>{selectedRoadmapId=null;$('roadmapDetail').hidden=true;renderRoadmaps();};
  function renderRoadmapDetail() {
    const roadmap=roadmaps.find(r=>r.id===selectedRoadmapId);
    if(!roadmap){selectedRoadmapId=null;$('roadmapDetail').hidden=true;renderRoadmaps();return;}
    const p=progressOf(roadmap);
    $('detailRoadmapKicker').textContent=(roadmap.status||'PLANNED').toUpperCase()+' · '+p.percent+'% COMPLETE';
    $('detailRoadmapTitle').textContent=roadmap.title;
    $('detailRoadmapDescription').textContent=roadmap.description||'No description added yet.';
    $('detailRoadmapMeta').innerHTML=priorityPill(roadmap.priority)+statusPill(roadmap.status)+'<span class="roadmap-meta-date">Target: '+esc(prettyDate(roadmap.targetDate))+'</span><span class="roadmap-meta-date">'+p.done+' of '+p.total+' tasks complete</span>';
    const milestones=roadmap.milestones||[];
    $('milestoneEmpty').hidden=milestones.length>0;
    $('milestoneList').innerHTML=milestones.map(m=>{
      const tasks=m.tasks||[],done=tasks.filter(t=>t.done).length;
      return '<article class="milestone-card"><div class="milestone-head"><div><h4>'+esc(m.title)+'</h4><p>'+esc(m.description||'')+'</p><small>'+done+'/'+tasks.length+' tasks complete</small></div><div><button class="small-button" data-edit-milestone="'+esc(m.id)+'">Edit</button> <button class="small-button" data-delete-milestone="'+esc(m.id)+'">Remove</button></div></div><div class="milestone-tasks">'+tasks.map(t=>'<div class="roadmap-task '+(t.done?'is-done':'')+'"><input type="checkbox" aria-label="Mark '+esc(t.title)+' complete" data-roadmap-task-toggle="'+esc(m.id)+'|'+esc(t.id)+'" '+(t.done?'checked':'')+'><span>'+esc(t.title)+'</span>'+priorityPill(t.priority)+(t.dueDate?'<small>'+esc(prettyDate(t.dueDate))+'</small>':'')+'<button type="button" data-edit-roadmap-task="'+esc(m.id)+'|'+esc(t.id)+'">Edit</button><button type="button" data-delete-roadmap-task="'+esc(m.id)+'|'+esc(t.id)+'" aria-label="Delete task">×</button></div>').join('')+'</div><button class="text-button add-milestone-task" data-add-roadmap-task="'+esc(m.id)+'">＋ Add task to milestone</button></article>';
    }).join('');
  }
  $('editRoadmap').onclick=()=>{const r=roadmaps.find(x=>x.id===selectedRoadmapId);if(r)openRoadmapDialog(r);};
  $('deleteRoadmap').onclick=async()=>{const r=roadmaps.find(x=>x.id===selectedRoadmapId);if(!r||!confirm('Delete "'+r.title+'" and all its milestones and tasks?'))return;await deleteRecord(r.id);selectedRoadmapId=null;await refreshRoadmaps();};
  function openMilestoneDialog(milestone=null) {
    editingMilestoneId=milestone?.id||null;
    $('milestoneForm').reset();
    $('milestoneDialogTitle').textContent=milestone?'Edit milestone':'Add milestone';
    $('milestoneForm').elements.title.value=milestone?.title||'';
    $('milestoneForm').elements.description.value=milestone?.description||'';
    $('milestoneDialog').showModal();
  }
  $('addMilestone').onclick=()=>openMilestoneDialog();
  $('milestoneForm').addEventListener('submit',async event=>{
    event.preventDefault();const roadmap=roadmaps.find(r=>r.id===selectedRoadmapId);if(!roadmap)return;
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    roadmap.milestones=roadmap.milestones||[];
    const existing=roadmap.milestones.find(m=>m.id===editingMilestoneId);
    if(existing){existing.title=data.title.trim();existing.description=data.description.trim();}
    else roadmap.milestones.push({id:uid(),title:data.title.trim(),description:data.description.trim(),tasks:[]});
    roadmap.updatedAt=new Date().toISOString();
    await saveRecord(roadmap);$('milestoneDialog').close();await refreshRoadmaps();
  });
  let activeMilestoneId=null;
  let editingMilestoneId=null;
  let editingRoadmapTaskId=null;
  $('milestoneList').addEventListener('click',async event=>{
    const add=event.target.closest('[data-add-roadmap-task]'),remove=event.target.closest('[data-delete-milestone]'),deleteTask=event.target.closest('[data-delete-roadmap-task]');
    const roadmap=roadmaps.find(r=>r.id===selectedRoadmapId);if(!roadmap)return;
    const editMilestone=event.target.closest('[data-edit-milestone]');
    const editTask=event.target.closest('[data-edit-roadmap-task]');
    if(add){activeMilestoneId=add.dataset.addRoadmapTask;openRoadmapTaskDialog(activeMilestoneId);}
    if(editMilestone){const milestone=roadmap.milestones.find(m=>m.id===editMilestone.dataset.editMilestone);if(milestone)openMilestoneDialog(milestone);}
    if(editTask){const [milestoneId,taskId]=editTask.dataset.editRoadmapTask.split('|');const milestone=roadmap.milestones.find(m=>m.id===milestoneId),task=milestone?.tasks.find(t=>t.id===taskId);if(task)openRoadmapTaskDialog(milestoneId,task);}
    if(remove){if(!confirm('Remove this milestone and its tasks?'))return;roadmap.milestones=roadmap.milestones.filter(m=>m.id!==remove.dataset.deleteMilestone);roadmap.updatedAt=new Date().toISOString();await saveRecord(roadmap);await refreshRoadmaps();}
    if(deleteTask){const [milestoneId,taskId]=deleteTask.dataset.deleteRoadmapTask.split('|');const milestone=roadmap.milestones.find(m=>m.id===milestoneId);if(milestone){milestone.tasks=milestone.tasks.filter(t=>t.id!==taskId);roadmap.updatedAt=new Date().toISOString();await saveRecord(roadmap);await refreshRoadmaps();}}
  });
  $('milestoneList').addEventListener('change',async event=>{
    const raw=event.target.dataset.roadmapTaskToggle;if(!raw)return;
    const [milestoneId,taskId]=raw.split('|'),roadmap=roadmaps.find(r=>r.id===selectedRoadmapId),milestone=roadmap?.milestones.find(m=>m.id===milestoneId),task=milestone?.tasks.find(t=>t.id===taskId);
    if(task){task.done=event.target.checked;roadmap.updatedAt=new Date().toISOString();await saveRecord(roadmap);await refreshRoadmaps();}
  });
  function openRoadmapTaskDialog(milestoneId,task=null) {
    activeMilestoneId=milestoneId;
    editingRoadmapTaskId=task?.id||null;
    $('roadmapTaskForm').reset();
    $('roadmapTaskForm').elements.title.value=task?.title||'';
    $('roadmapTaskForm').elements.priority.value=task?.priority||'Medium';
    $('roadmapTaskForm').elements.dueDate.value=task?.dueDate||'';
    $('roadmapTaskDialog').querySelector('h2').textContent=task?'Edit milestone task':'Add milestone task';
    $('roadmapTaskDialog').showModal();
  }
  $('roadmapTaskForm').addEventListener('submit',async event=>{
    event.preventDefault();const roadmap=roadmaps.find(r=>r.id===selectedRoadmapId),milestone=roadmap?.milestones.find(m=>m.id===activeMilestoneId);if(!milestone)return;
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());milestone.tasks=milestone.tasks||[];
    const existing=milestone.tasks.find(t=>t.id===editingRoadmapTaskId);
    if(existing){existing.title=data.title.trim();existing.priority=data.priority;existing.dueDate=data.dueDate;}
    else milestone.tasks.push({id:uid(),title:data.title.trim(),priority:data.priority,dueDate:data.dueDate,done:false});
    roadmap.updatedAt=new Date().toISOString();await saveRecord(roadmap);$('roadmapTaskDialog').close();await refreshRoadmaps();
  });
  document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.closeDialog).close()));
  function switchTab(tab) {
    document.querySelectorAll('[data-planning-tab]').forEach(button=>{const active=button.dataset.planningTab===tab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));});
    document.querySelectorAll('.planning-panel').forEach(panel=>panel.classList.toggle('active',panel.id==='planning-'+tab));
  }
  document.querySelectorAll('[data-planning-tab]').forEach(button=>button.addEventListener('click',()=>switchTab(button.dataset.planningTab)));
  async function refreshRoadmaps() {
    const records=await allRecords();
    roadmaps=records.filter(r=>r.kind==='custom-roadmap').sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
    if(selectedRoadmapId&&!roadmaps.some(r=>r.id===selectedRoadmapId))selectedRoadmapId=null;
    renderRoadmaps();
  }
  async function init() {
    try {
      db=await dbReady();
      $('plannerDate').value=shiftDate(today(),1);
      $('todayLabel').textContent=new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
      await loadDaily();
      await refreshRoadmaps();
    } catch(error) {
      console.error('CyberVault Planning could not initialize',error);
      $('dailyTaskList').innerHTML='<div class="empty-state">Planning storage could not be opened. Check browser storage permissions and reload.</div>';
      $('roadmapEmpty').hidden=false;
      $('roadmapEmpty').innerHTML='<strong>Planning storage unavailable.</strong><span>Check browser storage permissions and reload this page.</span>';
    }
  }
  init();
})();