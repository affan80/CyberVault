(() => {
'use strict';
const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href='learning-reports-reminders.css';document.head.appendChild(stylesheet);
const DB=window.CyberVaultDB,$=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function startOfWeek(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x;}
function bounds(type,date=new Date()){if(type==='daily'){const d=localDate(date);return {startDate:d,endDate:d,key:'daily:'+d};}if(type==='weekly'){const s=startOfWeek(date),e=new Date(s);e.setDate(e.getDate()+6);return {startDate:localDate(s),endDate:localDate(e),key:'weekly:'+localDate(s)};}if(type==='monthly'){const s=new Date(date.getFullYear(),date.getMonth(),1),e=new Date(date.getFullYear(),date.getMonth()+1,0);return {startDate:localDate(s),endDate:localDate(e),key:'monthly:'+localDate(s).slice(0,7)};}return null;}
function inRange(value,b){return value&&value>=b.startDate&&value<=b.endDate;}
async function all(store){const db=await DB.open();return DB.getAll(db,store);}
function maxUpdated(rows){return rows.reduce((max,row)=>{const value=row.updatedAt||row.createdAt||row.assessedAt||'';return value>max?value:max;},'');}
function build(type,b,logs,skills,assessments,goals,targets,milestones){
 const periodLogs=logs.filter(x=>inRange(x.date,b)),periodAssessments=assessments.filter(x=>inRange(x.assessedAt,b));
 const minutes=periodLogs.reduce((sum,x)=>sum+(Number(x.durationMinutes)||0),0);
 const topics=[...new Set(periodLogs.flatMap(x=>(x.conceptsLearned||'').split(/[\n,;]/).map(v=>v.trim()).filter(Boolean)).concat(periodLogs.map(x=>x.title)))].slice(0,20);
 const quiz=periodAssessments.filter(x=>x.type==='knowledge'),practical=periodAssessments.filter(x=>x.type==='practical'),self=periodAssessments.filter(x=>x.type==='self');
 const quizAverage=quiz.length?Math.round(quiz.reduce((s,x)=>s+(x.score/x.maxScore*100),0)/quiz.length):null;
 const weakTopics=[...new Set(quiz.map(x=>x.weakTopics).filter(Boolean))];
 const goalRows=goals.map(g=>{const linked=targets.filter(t=>t.goalId===g.id),pct=linked.length?Math.round(linked.reduce((sum,t)=>{const ms=milestones.filter(m=>m.targetId===t.id);return sum+(t.status==='Completed'?100:ms.length?ms.filter(m=>m.status==='Completed').length/ms.length*100:0);},0)/linked.length):0;return {title:g.title,progress:pct,status:g.status};});
 const skillChanges=skills.map(skill=>{const latest=self.filter(a=>a.skillId===skill.id).sort((a,b)=>(b.assessedAt||'').localeCompare(a.assessedAt||''))[0];return {name:skill.name,baseline:skill.baseline||{},current:latest?.dimensions||null};});
 return {type,periodKey:b.key,startDate:b.startDate,endDate:b.endDate,title:(type==='custom'?'Custom':type[0].toUpperCase()+type.slice(1))+' report · '+b.startDate+(b.endDate!==b.startDate?' to '+b.endDate:''),summary:{sessions:periodLogs.length,minutes,topics,challenges:periodLogs.map(x=>x.challenges).filter(Boolean),nextSteps:periodLogs.map(x=>x.nextSteps).filter(Boolean),quizCount:quiz.length,quizAverage,weakTopics,practicalAchievements:practical.map(x=>({title:x.title,task:x.task,level:x.level,independence:x.independence})),selfAssessments:self.length,goalProgress:goalRows,skillChanges},sourceLogIds:periodLogs.map(x=>x.id),sourceAssessmentIds:periodAssessments.map(x=>x.id),generatedAt:new Date().toISOString()};
}
let reports=[],selectedId=null;
async function generate(type,b,force=false){
 const db=await DB.open(),[logs,skills,assessments,goals,targets,milestones]=await Promise.all(['learningLogs','learningSkills','learningAssessments','learningGoals','learningTargets','learningMilestones'].map(s=>DB.getAll(db,s)));
 const sourceUpdatedAt=maxUpdated([...logs,...skills,...assessments,...goals,...targets,...milestones]);
 const report=build(type,b,logs,skills,assessments,goals,targets,milestones);
 const existing=await DB.get(db,'learningReports',report.periodKey);
 if(!force&&existing&&existing.sourceUpdatedAt===sourceUpdatedAt)return existing;
 report.id=report.periodKey;report.sourceUpdatedAt=sourceUpdatedAt;report.createdAt=existing?.createdAt||report.generatedAt;
 await DB.put(db,'learningReports',report);return report;
}
function fmtMinutes(m){return m>=60?Math.floor(m/60)+'h '+(m%60?m%60+'m':''):m+'m';}
function renderDetail(report){
 selectedId=report?.id||null;$('lgReportDetail').hidden=!report;$('printReport').disabled=!report;if(!report)return;
 $('lgReportType').textContent=report.type.toUpperCase()+' REPORT';$('lgReportTitle').textContent=report.title;$('lgReportMeta').textContent='Generated '+new Date(report.generatedAt).toLocaleString()+' · Source updated '+(report.sourceUpdatedAt?new Date(report.sourceUpdatedAt).toLocaleString():'Not available');
 const s=report.summary;
 $('lgReportContent').innerHTML='<div class="lg-report-metrics"><article><span>Sessions</span><strong>'+s.sessions+'</strong></article><article><span>Learning time</span><strong>'+fmtMinutes(s.minutes)+'</strong></article><article><span>Knowledge quizzes</span><strong>'+s.quizCount+'</strong></article><article><span>Practical demonstrations</span><strong>'+s.practicalAchievements.length+'</strong></article></div><h3>Topics covered</h3><p>'+esc(s.topics.join(' · ')||'No topics recorded.')+'</p><h3>Challenges and next focus</h3><ul>'+s.challenges.map(x=>'<li>'+esc(x)+'</li>').join('')+s.nextSteps.map(x=>'<li>Next: '+esc(x)+'</li>').join('')+'</ul><h3>Knowledge checks</h3><p>'+(s.quizAverage==null?'No knowledge quiz recorded in this period.':'Average quiz score: '+s.quizAverage+'% across '+s.quizCount+' quiz record(s).')+'</p><p>'+esc(s.weakTopics.join(' · ')||'No weak topics recorded.')+'</p><h3>Practical achievements</h3><ul>'+s.practicalAchievements.map(x=>'<li>'+esc(x.title)+' — '+esc(x.task||'Task not described')+' · '+esc(x.level)+'/5 · '+esc(x.independence)+'</li>').join('')+'</ul><h3>Goal progress</h3><ul>'+s.goalProgress.map(x=>'<li>'+esc(x.title)+' — '+x.progress+'% · '+esc(x.status)+'</li>').join('')+'</ul><h3>Skill assessment comparison</h3><div class="lg-report-skill-grid">'+s.skillChanges.map(x=>'<article><b>'+esc(x.name)+'</b><p>Baseline: K '+esc(x.baseline.knowledge??'—')+'/5 · P '+esc(x.baseline.practicalAbility??'—')+'/5 · C '+esc(x.baseline.confidence??'—')+'/5</p><p>Latest self-assessment in period: '+(x.current?'K '+x.current.knowledge+'/5 · P '+x.current.practicalAbility+'/5 · C '+x.current.confidence+'/5':'Not assessed')+'</p></article>').join('')+'</div><p class="muted">Effort, quiz results, practical demonstrations and self-assessments are shown separately. Missing assessments are not treated as zero.</p>';
}
function renderList(){reports.sort((a,b)=>(b.generatedAt||'').localeCompare(a.generatedAt||''));$('lgReportList').innerHTML=reports.map(r=>'<button type="button" class="lg-report-list-item '+(r.id===selectedId?'selected':'')+'" data-open-report="'+esc(r.id)+'"><b>'+esc(r.title)+'</b><small>'+esc(r.type)+' · '+r.summary.sessions+' sessions · '+fmtMinutes(r.summary.minutes)+'</small></button>').join('');$('lgReportEmpty').hidden=reports.length>0;}
async function refresh(){reports=await all('learningReports');renderList();if(selectedId)renderDetail(reports.find(r=>r.id===selectedId));else if(reports.length)renderDetail(reports[0]);}
async function autoGenerate(){const current=new Date();for(const type of ['daily','weekly','monthly'])await generate(type,bounds(type,current));await refresh();}
$('generateReport').addEventListener('click',async()=>{const type=$('lgReportPeriod').value;const report=await generate(type,bounds(type),true);await refresh();renderDetail(report);});
$('generateCustomReport').addEventListener('click',async()=>{const start=$('customReportStart').value,end=$('customReportEnd').value;if(!start||!end||end<start){alert('Choose a valid custom date range.');return;}const b={startDate:start,endDate:end,key:'custom:'+start+':'+end};const report=await generate('custom',b,true);await refresh();renderDetail(report);});
$('lgReportList').addEventListener('click',e=>{const b=e.target.closest('[data-open-report]');if(!b)return;const report=reports.find(r=>r.id===b.dataset.openReport);if(report){renderDetail(report);renderList();}});
$('regenerateReport').addEventListener('click',async()=>{const r=reports.find(x=>x.id===selectedId);if(!r)return;const b={startDate:r.startDate,endDate:r.endDate,key:r.periodKey};const updated=await generate(r.type,b,true);await refresh();renderDetail(updated);});
$('printReport').addEventListener('click',()=>window.print());
autoGenerate().catch(error=>{console.error('Report generation failed',error);});
})();
