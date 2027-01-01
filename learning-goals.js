(() => {
  'use strict';
  const Data=window.CyberVaultLearningData;
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const dateLabel=value=>value?new Date(value+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'No target date';
  let goals=[],targets=[],milestones=[],selectedTargetId=null,editingGoalId=null,editingTargetId=null,editingMilestoneId=null;
  const goalById=id=>goals.find(goal=>goal.id===id);
  const targetById=id=>targets.find(target=>target.id===id);
  const progress=(target)=>Data.targetProgress(target,milestones);
  function pill(value){const cls=value==='Completed'?'good':value==='Active'?'good':value==='Paused'?'warn':'';return '<span class="pill '+cls+'">'+esc(value||'Planned')+'</span>';}
  function priority(value){return '<span class="lg-priority lg-priority-'+esc((value||'Medium').toLowerCase())+'">'+esc(value||'Medium')+'</span>';}
  function updateStats(){
    $('lgActiveGoals').textContent=goals.filter(g=>g.status==='Active').length;
    $('lgOpenTargets').textContent=targets.filter(t=>t.status!=='Completed').length;
    $('lgCompletedMilestones').textContent=milestones.filter(m=>m.status==='Completed').length;
    $('lgOverdueTargets').textContent=targets.filter(t=>t.targetDate&&t.targetDate<today()&&t.status!=='Completed').length;
  }
  function renderGoals(){
    const query=$('lgSearch').value.trim().toLowerCase();
    const rows=goals.filter(g=>!query||(g.title+' '+(g.description||'')).toLowerCase().includes(query));
    $('lgGoalList').innerHTML=rows.map(goal=>{
      const linked=targets.filter(t=>t.goalId===goal.id).length;
      const value=Data.goalProgress(goal,targets,milestones);
      return '<article class="lg-card"><div class="lg-card-head"><div><div class="lg-meta">'+pill(goal.status)+' '+priority(goal.priority)+'</div><h3>'+esc(goal.title)+'</h3><p>'+esc(goal.description||'No description added.')+'</p></div><div class="lg-actions"><button type="button" data-edit-goal="'+esc(goal.id)+'">Edit</button><button type="button" class="danger-button" data-delete-goal="'+esc(goal.id)+'">Delete</button></div></div><div class="lg-progress-row"><span>'+linked+' linked target'+(linked===1?'':'s')+'</span><strong>'+value+'%</strong></div><div class="progress-track"><div class="progress-fill" style="width:'+value+'%"></div></div><div class="lg-card-foot"><span>Start: '+esc(dateLabel(goal.startDate))+'</span><span>Target: '+esc(dateLabel(goal.targetDate))+'</span></div>'+(goal.successCriteria?'<div class="lg-criteria"><b>Success criteria:</b> '+esc(goal.successCriteria)+'</div>':'')+'</article>';
    }).join('');
    $('lgGoalEmpty').hidden=rows.length>0;
  }
  function renderTargets(){
    const query=$('lgSearch').value.trim().toLowerCase();
    const rows=targets.filter(t=>!query||(t.title+' '+(t.completionCriteria||'')+' '+t.category).toLowerCase().includes(query));
    $('lgTargetList').innerHTML=rows.map(target=>{
      const linked=goalById(target.goalId);
      const value=progress(target);
      return '<article class="lg-target-card"><div class="lg-target-main"><div class="lg-meta"><span class="tag">'+esc(target.category)+'</span>'+pill(target.status)+' '+priority(target.priority)+'</div><h3>'+esc(target.title)+'</h3><p>'+(linked?'Goal: '+esc(linked.title):'Standalone target')+'</p>'+(target.completionCriteria?'<p>'+esc(target.completionCriteria)+'</p>':'')+'<div class="lg-progress-row"><span>'+milestones.filter(m=>m.targetId===target.id&&m.status==='Completed').length+' / '+milestones.filter(m=>m.targetId===target.id).length+' milestones complete</span><strong>'+value+'%</strong></div><div class="progress-track"><div class="progress-fill" style="width:'+value+'%"></div></div><small>Target date: '+esc(dateLabel(target.targetDate))+'</small></div><div class="lg-actions vertical"><button type="button" class="primary" data-show-target="'+esc(target.id)+'">Milestones</button><button type="button" data-edit-target="'+esc(target.id)+'">Edit</button><button type="button" class="danger-button" data-delete-target="'+esc(target.id)+'">Delete</button></div></article>';
    }).join('');
    $('lgTargetEmpty').hidden=rows.length>0;
  }
  function renderMilestones(){
    const target=targetById(selectedTargetId);
    $('lgMilestonePanel').hidden=!target;
    if(!target)return;
    $('lgMilestoneTargetTitle').textContent=target.title;
    $('lgMilestoneTargetMeta').textContent=(goalById(target.goalId)?.title||'Standalone target')+' · '+progress(target)+'% complete';
    const rows=milestones.filter(m=>m.targetId===target.id).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999'));
    $('lgMilestoneList').innerHTML=rows.map(item=>'<article class="lg-milestone '+(item.status==='Completed'?'is-complete':'')+'"><label><input type="checkbox" data-toggle-milestone="'+esc(item.id)+'" '+(item.status==='Completed'?'checked':'')+'><span><b>'+esc(item.title)+'</b><small>'+esc(item.description||'No description')+' · Due '+esc(dateLabel(item.dueDate))+'</small></span></label><div class="lg-actions"><button type="button" data-edit-milestone="'+esc(item.id)+'">Edit</button><button type="button" class="danger-button" data-delete-milestone="'+esc(item.id)+'">×</button></div></article>').join('');
    $('lgMilestoneEmpty').hidden=rows.length>0;
  }
  function render(){updateStats();renderGoals();renderTargets();renderMilestones();}
  async function refresh(){[goals,targets,milestones]=await Promise.all([Data.list('learningGoals'),Data.list('learningTargets'),Data.list('learningMilestones')]);goals.sort((a,b)=>(a.targetDate||'9999').localeCompare(b.targetDate||'9999'));targets.sort((a,b)=>(a.targetDate||'9999').localeCompare(b.targetDate||'9999'));render();}
  function openGoalDialog(goal=null){
    editingGoalId=goal?.id||null;$('goalForm').reset();$('goalDialogTitle').textContent=goal?'Edit goal':'Create goal';
    const f=$('goalForm').elements;f.title.value=goal?.title||'';f.description.value=goal?.description||'';f.startDate.value=goal?.startDate||today();f.targetDate.value=goal?.targetDate||'';f.priority.value=goal?.priority||'Medium';f.status.value=goal?.status||'Planned';f.successCriteria.value=goal?.successCriteria||'';
    $('goalDialog').showModal();
  }
  function openTargetDialog(target=null){
    editingTargetId=target?.id||null;$('targetForm').reset();$('targetDialogTitle').textContent=target?'Edit target':'Create target';
    const select=$('targetForm').elements.goalId;select.innerHTML='<option value="">No parent goal (standalone)</option>'+goals.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.title)+'</option>').join('');
    const f=$('targetForm').elements;f.title.value=target?.title||'';f.category.value=target?.category||'Skill';f.goalId.value=target?.goalId||'';f.priority.value=target?.priority||'Medium';f.status.value=target?.status||'Planned';f.targetDate.value=target?.targetDate||'';f.targetLevel.value=target?.targetLevel||'';f.completionCriteria.value=target?.completionCriteria||'';
    $('targetDialog').showModal();
  }
  function openMilestoneDialog(item=null){
    if(!selectedTargetId)return;editingMilestoneId=item?.id||null;$('milestoneForm').reset();$('milestoneDialogTitle').textContent=item?'Edit milestone':'Add milestone';
    const f=$('milestoneForm').elements;f.title.value=item?.title||'';f.description.value=item?.description||'';f.dueDate.value=item?.dueDate||'';f.status.value=item?.status||'Planned';
    $('milestoneDialog').showModal();
  }
  $('addGoal').addEventListener('click',()=>openGoalDialog());
  $('addTarget').addEventListener('click',()=>openTargetDialog());
  $('goalForm').addEventListener('submit',async event=>{
    event.preventDefault();const f=event.currentTarget.elements;
    try{await Data.saveGoal({id:editingGoalId,title:f.title.value,description:f.description.value,startDate:f.startDate.value,targetDate:f.targetDate.value,priority:f.priority.value,status:f.status.value,successCriteria:f.successCriteria.value});$('goalDialog').close();await refresh();}
    catch(error){alert(error.message);}
  });
  $('targetForm').addEventListener('submit',async event=>{
    event.preventDefault();const f=event.currentTarget.elements;
    try{await Data.saveTarget({id:editingTargetId,title:f.title.value,category:f.category.value,goalId:f.goalId.value,priority:f.priority.value,status:f.status.value,targetDate:f.targetDate.value,targetLevel:f.targetLevel.value,completionCriteria:f.completionCriteria.value});$('targetDialog').close();await refresh();}
    catch(error){alert(error.message);}
  });
  $('milestoneForm').addEventListener('submit',async event=>{
    event.preventDefault();const f=event.currentTarget.elements;
    try{await Data.saveMilestone({id:editingMilestoneId,targetId:selectedTargetId,title:f.title.value,description:f.description.value,dueDate:f.dueDate.value,status:f.status.value});$('milestoneDialog').close();await refresh();}
    catch(error){alert(error.message);}
  });
  $('lgGoalList').addEventListener('click',async event=>{
    const edit=event.target.closest('[data-edit-goal]'),remove=event.target.closest('[data-delete-goal]');
    if(edit){const goal=goalById(edit.dataset.editGoal);if(goal)openGoalDialog(goal);}
    if(remove){const goal=goalById(remove.dataset.deleteGoal);if(goal&&confirm('Delete this goal? Its linked targets will be kept as standalone targets.')){await Data.deleteGoal(goal.id);await refresh();}}
  });
  $('lgTargetList').addEventListener('click',async event=>{
    const show=event.target.closest('[data-show-target]'),edit=event.target.closest('[data-edit-target]'),remove=event.target.closest('[data-delete-target]');
    if(show){selectedTargetId=show.dataset.showTarget;renderMilestones();$('lgMilestonePanel').scrollIntoView({behavior:'smooth',block:'start'});}
    if(edit){const target=targetById(edit.dataset.editTarget);if(target)openTargetDialog(target);}
    if(remove){const target=targetById(remove.dataset.deleteTarget);if(target&&confirm('Delete this target and all its milestones?')){if(selectedTargetId===target.id)selectedTargetId=null;await Data.deleteTarget(target.id);await refresh();}}
  });
  $('lgMilestoneList').addEventListener('change',async event=>{
    const id=event.target.dataset.toggleMilestone;if(!id)return;const item=milestones.find(m=>m.id===id);if(!item)return;
    await Data.setMilestoneStatus(item,event.target.checked?'Completed':'Active');await refresh();
  });
  $('lgMilestoneList').addEventListener('click',async event=>{
    const edit=event.target.closest('[data-edit-milestone]'),remove=event.target.closest('[data-delete-milestone]');
    if(edit){const item=milestones.find(m=>m.id===edit.dataset.editMilestone);if(item)openMilestoneDialog(item);}
    if(remove){const item=milestones.find(m=>m.id===remove.dataset.deleteMilestone);if(item&&confirm('Delete this milestone?')){await Data.deleteMilestone(item.id);await refresh();}}
  });
  $('addMilestone').addEventListener('click',()=>openMilestoneDialog());
  $('closeMilestones').addEventListener('click',()=>{selectedTargetId=null;renderMilestones();});
  $('lgSearch').addEventListener('input',()=>{renderGoals();renderTargets();});
  document.querySelectorAll('[data-close-learning-dialog]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.closeLearningDialog).close()));
  async function init(){try{await refresh();}catch(error){console.error('Learning & Growth could not load',error);$('lgLoadError').hidden=false;$('lgLoadError').textContent='Learning & Growth storage could not be opened. Reload the page and check browser storage permissions.';}}
  init();
})();
