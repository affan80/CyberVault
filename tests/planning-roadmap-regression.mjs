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
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{if(d.type()==='confirm')await d.accept();else await d.accept();});

  const dates=await page.evaluate(()=>{
    const date=(d)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    const today=new Date(),yesterday=new Date(today);yesterday.setDate(yesterday.getDate()-1);
    const deadline=new Date(today);deadline.setDate(deadline.getDate()+2);
    return {today:date(today),yesterday:date(yesterday),deadline:date(deadline)};
  });

  // Daily planner: create a task, complete it, and verify it survives reload.
  await page.goto(`http://127.0.0.1:${port}/planning.html`,{waitUntil:'load'});
  await page.locator('#plannerDate').fill(dates.today);
  await page.locator('#plannerDate').dispatchEvent('change');
  await page.locator('#addDailyTask').click();
  await page.locator('#taskForm [name="title"]').fill('Planning regression: daily task');
  await page.locator('#taskForm [name="priority"]').selectOption('High');
  await page.locator('#taskForm button[type="submit"]').click();
  await page.locator('#dailyTaskList').getByText('Planning regression: daily task').waitFor();
  await page.locator('#dailyTaskList [data-task-toggle]').check();
  await page.waitForFunction(()=>document.getElementById('dailyProgressText')?.textContent==='100% complete');
  await page.reload({waitUntil:'load'});
  await page.locator('#plannerDate').fill(dates.today);
  await page.locator('#plannerDate').dispatchEvent('change');
  await page.locator('#dailyTaskList').getByText('Planning regression: daily task').waitFor();
  assert.equal(await page.locator('#dailyProgressText').textContent(),'100% complete');
  console.log('PASS: Daily tasks and completion state persist across reload.');

  // Carry an unfinished task forward from yesterday without deleting the source.
  await page.locator('#plannerDate').fill(dates.yesterday);
  await page.locator('#plannerDate').dispatchEvent('change');
  await page.locator('#addDailyTask').click();
  await page.locator('#taskForm [name="title"]').fill('Planning regression: carry forward');
  await page.locator('#taskForm [name="priority"]').selectOption('Medium');
  await page.locator('#taskForm button[type="submit"]').click();
  await page.locator('#dailyTaskList').getByText('Planning regression: carry forward').waitFor();
  await page.locator('#plannerDate').fill(dates.today);
  await page.locator('#plannerDate').dispatchEvent('change');
  await page.locator('#dailyTaskList').getByText('Planning regression: daily task').waitFor();
  await page.locator('#carryTasks').click();
  await page.locator('#dailyTaskList').getByText('Planning regression: carry forward').waitFor();
  const carryState=await page.evaluate(async({today,yesterday})=>{
    const db=await CyberVaultDB.open(),rows=await CyberVaultDB.getAll(db,'records');
    const current=rows.find(r=>r.kind==='planning-day'&&r.date===today);
    const previous=rows.find(r=>r.kind==='planning-day'&&r.date===yesterday);
    const original=previous?.tasks.find(t=>t.title==='Planning regression: carry forward');
    const copied=current?.tasks.find(t=>t.title==='Planning regression: carry forward');
    return {original:!!original,originalDone:original?.done,copied:!!copied,copiedDone:copied?.done,idsDiffer:!!original&&!!copied&&original.id!==copied.id};
  },dates);
  assert(carryState.original&&carryState.copied&&carryState.idsDiffer,'Carry forward must retain the original task and create a separate copy.');
  assert.equal(carryState.originalDone,false);
  assert.equal(carryState.copiedDone,false);
  console.log('PASS: Carry-forward copies unfinished tasks without mutating or removing the previous day.');

  // Custom roadmap: create, add milestone/task, complete task and verify aggregate progress.
  await page.locator('[data-planning-tab="roadmaps"]').click();
  await page.locator('#createRoadmap').click();
  await page.locator('#roadmapForm [name="title"]').fill('Planning regression: SOC roadmap');
  await page.locator('#roadmapForm [name="description"]').fill('Browser test roadmap.');
  await page.locator('#roadmapForm [name="status"]').selectOption('Active');
  await page.locator('#roadmapForm [name="targetDate"]').fill(dates.deadline);
  await page.locator('#roadmapForm button[type="submit"]').click();
  await page.locator('#roadmapDetail').waitFor({state:'visible'});
  await page.locator('#detailRoadmapTitle').getByText('Planning regression: SOC roadmap').waitFor();

  await page.locator('#addMilestone').click();
  await page.locator('#milestoneForm [name="title"]').fill('Linux foundations');
  await page.locator('#milestoneForm [name="description"]').fill('Build and verify Linux fundamentals.');
  await page.locator('#milestoneForm button[type="submit"]').click();
  await page.locator('#milestoneList').getByText('Linux foundations').waitFor();
  await page.locator('#milestoneList [data-add-roadmap-task]').click();
  await page.locator('#roadmapTaskForm [name="title"]').fill('Complete permissions lab');
  await page.locator('#roadmapTaskForm [name="priority"]').selectOption('High');
  await page.locator('#roadmapTaskForm button[type="submit"]').click();
  await page.locator('#milestoneList').getByText('Complete permissions lab').waitFor();
  await page.locator('#milestoneList [data-roadmap-task-toggle]').check();
  await page.waitForFunction(()=>document.getElementById('statRoadmapTasks')?.textContent==='100%');
  const roadmapState=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open(),rows=await CyberVaultDB.getAll(db,'records');
    const r=rows.find(x=>x.kind==='custom-roadmap'&&x.title==='Planning regression: SOC roadmap');
    return {status:r?.status,targetDate:r?.targetDate,milestoneCount:r?.milestones?.length,taskDone:r?.milestones?.[0]?.tasks?.[0]?.done};
  });
  assert.equal(roadmapState.status,'Active');
  assert.equal(roadmapState.targetDate,dates.deadline);
  assert.equal(roadmapState.milestoneCount,1);
  assert.equal(roadmapState.taskDone,true);
  console.log('PASS: Custom roadmap, milestone, task completion and aggregate progress persist.');

  // Main dashboard summary must use the same Planning records.
  await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});
  await page.waitForFunction(()=>document.getElementById('dashboardTodayTasks')?.textContent!=='—');
  assert.equal(await page.locator('#dashboardTodayTasks').textContent(),'2');
  assert.equal(await page.locator('#dashboardTodayDone').textContent(),'1 completed');
  assert.equal(await page.locator('#dashboardActiveRoadmaps').textContent(),'1');
  assert.equal(await page.locator('#dashboardUpcomingDeadlines').textContent(),'1');
  console.log('PASS: Dashboard Planning summary matches daily tasks, completion, active roadmap and deadline.');

  // Phase pages must persist completed-day metadata consumed by the main dashboard.
  await page.evaluate(()=>{for(const key of ['cyber-roadmap-phase-1','cyber-roadmap-phase-2','cyber-roadmap-phase-3'])localStorage.removeItem(key);});
  await page.goto(`http://127.0.0.1:${port}/phase-1.html`,{waitUntil:'load'});
  const firstDay=page.locator('.day-card').first().locator('input[type="checkbox"]');
  const firstDayCount=await firstDay.count();
  assert(firstDayCount>0,'Phase 1 must expose first-day checklist items.');
  for(let i=0;i<firstDayCount;i++)await firstDay.nth(i).check();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cyber-roadmap-phase-1')||'{}').__completedDays===1,null,{timeout:10000});
  const completedDays=await page.evaluate(()=>JSON.parse(localStorage.getItem('cyber-roadmap-phase-1')||'{}').__completedDays);
  assert.equal(completedDays,1,'Completing every task on one day must persist one completed day.');
  await page.waitForFunction(async()=>{
    const db=await CyberVaultDB.open();
    const row=await CyberVaultDB.get(db,'records','cyber-roadmap-phase-1');
    return row?.progress?.__completedDays===1;
  },null,{timeout:10000});
  await page.reload({waitUntil:'load'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cyber-roadmap-phase-1')||'{}').__completedDays),1);
  await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});
  assert.equal(await page.locator('#bar1').evaluate(el=>el.style.width),'10%');
  assert.equal(await page.locator('#overallPercent').textContent(),'3%');
  assert.equal(await page.locator('#text1').textContent(),'1 / 10 days completed');
  console.log('PASS: Phase checklist completion persists and updates the main roadmap dashboard.');

  assert.equal(errors.length,0,errors.join('; '));
  console.log('Planning and Roadmap regression checks passed.');
  await context.close();
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
