(() => {
  'use strict';
  const DB=window.CyberVaultDB;
  const now=()=>new Date().toISOString();
  const id=()=>crypto.randomUUID?crypto.randomUUID():'lg-'+Date.now()+'-'+Math.random().toString(16).slice(2);
  const priorities=['High','Medium','Low'];
  const statuses=['Planned','Active','Paused','Completed'];
  const categories=['Skill','Knowledge','Practical','Time','Project','Certification','Career','Habit'];
  const text=value=>String(value??'').trim();
  function validateBase(record){
    if(!text(record.title))throw new Error('A title is required.');
    if(record.startDate&&record.targetDate&&record.targetDate<record.startDate)throw new Error('Target date cannot be before the start date.');
    if(record.priority&&!priorities.includes(record.priority))throw new Error('Choose a valid priority.');
    if(record.status&&!statuses.includes(record.status))throw new Error('Choose a valid status.');
  }
  function prepare(record){return {...record,id:record.id||id(),createdAt:record.createdAt||now(),updatedAt:now()};}
  async function list(store){const db=await DB.open();return DB.getAll(db,store);}
  async function save(store,record){const db=await DB.open();const value=prepare(record);await DB.put(db,store,value);return value;}
  async function saveGoal(input){
    const value={...input,title:text(input.title),description:text(input.description),successCriteria:text(input.successCriteria),priority:input.priority||'Medium',status:input.status||'Planned'};
    validateBase(value);return save('learningGoals',value);
  }
  async function saveTarget(input){
    const value={...input,title:text(input.title),goalId:input.goalId||null,completionCriteria:text(input.completionCriteria),category:input.category||'Skill',priority:input.priority||'Medium',status:input.status||'Planned',skillIds:Array.isArray(input.skillIds)?input.skillIds:[]};
    validateBase(value);if(!categories.includes(value.category))throw new Error('Choose a valid target category.');return save('learningTargets',value);
  }
  async function saveMilestone(input){
    const value={...input,title:text(input.title),description:text(input.description),status:input.status||'Planned'};
    if(!value.targetId)throw new Error('A milestone must belong to a target.');
    if(!value.title)throw new Error('A milestone title is required.');
    if(!statuses.includes(value.status))throw new Error('Choose a valid milestone status.');
    return save('learningMilestones',value);
  }
  async function deleteGoal(goalId){
    const db=await DB.open();
    await DB.runTransaction(db,['learningGoals','learningTargets'],'readwrite',tx=>{
      tx.objectStore('learningGoals').delete(goalId);
      const request=tx.objectStore('learningTargets').getAll();
      request.onsuccess=()=>request.result.filter(target=>target.goalId===goalId).forEach(target=>{target.goalId=null;target.updatedAt=now();tx.objectStore('learningTargets').put(target);});
    });
  }
  async function deleteTarget(targetId){
    const db=await DB.open();
    await DB.runTransaction(db,['learningTargets','learningMilestones'],'readwrite',tx=>{
      tx.objectStore('learningTargets').delete(targetId);
      const request=tx.objectStore('learningMilestones').getAll();
      request.onsuccess=()=>request.result.filter(item=>item.targetId===targetId).forEach(item=>tx.objectStore('learningMilestones').delete(item.id));
    });
  }
  async function deleteMilestone(milestoneId){const db=await DB.open();await DB.delete(db,'learningMilestones',milestoneId);}
  async function setMilestoneStatus(milestone,status){return saveMilestone({...milestone,status});}
  function targetProgress(target,milestones){if(target.status==='Completed')return 100;const items=milestones.filter(item=>item.targetId===target.id);return items.length?Math.round(items.filter(item=>item.status==='Completed').length/items.length*100):0;}
  function goalProgress(goal,targets,milestones){const linked=targets.filter(target=>target.goalId===goal.id);return linked.length?Math.round(linked.reduce((sum,target)=>sum+targetProgress(target,milestones),0)/linked.length):0;}
  window.CyberVaultLearningData=Object.freeze({categories,priorities,statuses,list,saveGoal,saveTarget,saveMilestone,deleteGoal,deleteTarget,deleteMilestone,setMilestoneStatus,targetProgress,goalProgress});
})();
