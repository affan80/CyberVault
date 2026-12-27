(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const localDate = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const shiftDate = (date,days) => { const next=new Date(date);next.setDate(next.getDate()+days);return next; };
  const openDB = () => new Promise((resolve,reject) => {
    const req=indexedDB.open('cybersecurity-workspace-db',2);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('records'))req.result.createObjectStore('records',{keyPath:'id'});};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  async function loadSummary() {
    try {
      const db=await openDB();
      const rows=await new Promise((resolve,reject)=>{
        const tx=db.transaction('records','readonly'),req=tx.objectStore('records').getAll();
        req.onsuccess=()=>resolve(req.result||[]);
        req.onerror=()=>reject(req.error);
      });
      db.close();
      const today=localDate(new Date()),limit=localDate(shiftDate(new Date(),14));
      const day=rows.find(row=>row.kind==='planning-day'&&row.date===today);
      const tasks=Array.isArray(day?.tasks)?day.tasks:[];
      const roadmaps=rows.filter(row=>row.kind==='custom-roadmap');
      const active=roadmaps.filter(row=>row.status==='Active').length;
      const deadlines=roadmaps.filter(row=>row.targetDate&&row.targetDate>=today&&row.targetDate<=limit&&row.status!=='Completed').length;
      $('dashboardTodayTasks').textContent=tasks.length;
      $('dashboardTodayDone').textContent=tasks.filter(task=>task.done).length+' completed';
      $('dashboardActiveRoadmaps').textContent=active;
      $('dashboardUpcomingDeadlines').textContent=deadlines;
    } catch(error) {
      console.warn('Planning dashboard summary unavailable',error);
      $('dashboardTodayDone').textContent='Open Planning to view your tasks';
      $('dashboardTodayTasks').textContent='—';
      $('dashboardActiveRoadmaps').textContent='—';
      $('dashboardUpcomingDeadlines').textContent='—';
    }
  }
  loadSummary();
})();
