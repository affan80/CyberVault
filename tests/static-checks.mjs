import fs from 'node:fs';
import assert from 'node:assert/strict';

const html = fs.readFileSync('learning.html', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const idSet = new Set(ids);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicates)], [], 'learning.html must not contain duplicate IDs');

const orderedScripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(match => match[1]);
const requiredOrder = ['db.js','learning-data.js','learning-goals.js','learning-skills.js','learning-logs.js','learning-reports.js','learning-reminders.js','learning-backups.js'];
let previous = -1;
for (const script of requiredOrder) {
  const index = orderedScripts.indexOf(script);
  assert(index > previous, script + ' must load in the correct order');
  previous = index;
  assert.equal(orderedScripts.filter(item => item === script).length, 1, script + ' must load exactly once');
}

for (const file of ['learning-goals.js','learning-skills.js','learning-logs.js','learning-reports.js','learning-reminders.js','learning-backups.js']) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/\$\('([^']+)'\)/g)) {
    assert(idSet.has(match[1]), file + ' references missing DOM id: ' + match[1]);
  }
}

for (const file of ['index.html','phase-1.html','phase-2.html','phase-3.html','planning.html','workspace.html','notes.html','learning.html']) {
  const source = fs.readFileSync(file, 'utf8');
  const dbIndex = source.indexOf('src="db.js"');
  const backupIndex = source.indexOf('src="learning-backups.js"');
  assert(dbIndex >= 0 && backupIndex > dbIndex, file + ' must load db.js before the backup service');
  assert.equal((source.match(/src="learning-backups.js"/g) || []).length, 1, file + ' must load the backup service exactly once');
}


const appPages = ['index.html','phase-1.html','phase-2.html','phase-3.html','planning.html','workspace.html','notes.html','learning.html'];
for (const file of appPages) {
  const source = fs.readFileSync(file, 'utf8');
  assert(source.includes('<nav class="nav" aria-label="Main navigation">'), file + ' must use the shared accessible navigation');
  for (const destination of ['index.html','planning.html','workspace.html','notes.html','learning.html','phase-1.html','phase-2.html','phase-3.html']) {
    assert(source.includes('href="' + destination + '"'), file + ' must link to ' + destination);
  }
  assert(source.includes('aria-current="page"'), file + ' must identify its active destination');
}
const dashboard = fs.readFileSync('index.html', 'utf8');
for (const id of ['overallPercent','overallBar','overallTasks','bar1','bar2','bar3','text1','text2','text3','dashboardTodayTasks','dashboardTodayDone','dashboardActiveRoadmaps','dashboardUpcomingDeadlines']) {
  assert(dashboard.includes('id="' + id + '"'), 'dashboard must preserve existing script target: ' + id);
}
assert(dashboard.includes('dashboard-hero'), 'dashboard must use the refreshed workspace hero');
assert(dashboard.includes('class="nav-menu"'), 'dashboard must group roadmap phases in the navigation');

const learningPage = fs.readFileSync('learning.html', 'utf8');
for (const id of ['learningLogsSection','learningGoalsSection','learningTargetsSection','learningSkillsSection','learningReportsSection','learningRemindersSection','learningBackupSection']) {
  assert(learningPage.includes('id="' + id + '"'), 'learning page must provide a section destination: ' + id);
  assert(learningPage.includes('href="#' + id + '"'), 'learning page quick navigation must link to: ' + id);
}
for (const id of ['lgActiveGoals','lgOpenTargets','lgCompletedMilestones','lgOverdueTargets','lgLogSessions','lgLogMinutes','lgLogToday','lgGoalList','lgTargetList','lgSkillList','lgReportList','lgReminderList']) {
  assert(learningPage.includes('id="' + id + '"'), 'learning page must preserve its existing data target: ' + id);
}
assert(learningPage.includes('learning-hero-copy'), 'learning page must use the refreshed hero');
assert(learningPage.includes('learning-jump-nav'), 'learning page must provide section navigation');

const planningPage = fs.readFileSync('planning.html', 'utf8');
for (const id of ['todayLabel','statDayTasks','statDayDone','statRoadmaps','statRoadmapTasks','statDeadlines','planning-daily','planning-roadmaps','dailyTaskList','dailyProgressBar','roadmapCards','roadmapTableBody','roadmapDetail']) {
  assert(planningPage.includes('id="' + id + '"'), 'planning page must preserve its existing UI target: ' + id);
}
assert(planningPage.includes('planning-hero-copy'), 'planning page must use the refreshed planning hero');
assert(planningPage.includes('href="#planning-daily"'), 'planning hero must link to the daily planner');
assert(planningPage.includes('href="#planning-roadmaps"'), 'planning hero must link to custom roadmaps');
assert(planningPage.includes('href="planning.css"'), 'planning page must load its dedicated responsive styles');

const workspacePage = fs.readFileSync('workspace.html', 'utf8');
for (const id of ['workspaceStats','statAssessments','statFindings','statFiles','statDocs','recentAssessments','assessmentList','findingList','screenshotList','evidenceList','linkList','reportList','reportFileList','recordDialog','recordForm','detailDialog','detailContent','exportBackup','importBackup','globalFileInput']) {
  assert(workspacePage.includes('id="' + id + '"'), 'workspace must preserve its existing application target: ' + id);
}
for (const view of ['overview','assessments','findings','screenshots','evidence','links','reports']) {
  assert(workspacePage.includes('data-view="' + view + '"'), 'workspace navigation must retain view: ' + view);
  assert(workspacePage.includes('id="view-' + view + '"'), 'workspace must retain view container: ' + view);
}
assert(workspacePage.includes('workspace-hero-copy'), 'workspace must use the refreshed operations hero');
assert(workspacePage.includes('workspace-backup-panel'), 'workspace must surface portable backup controls');
assert(workspacePage.includes('href="workspace.css"'), 'workspace must load its dedicated responsive styles');
const workspaceStyles = fs.readFileSync('workspace.css', 'utf8');
assert(workspaceStyles.includes('@media(max-width:900px)'), 'workspace styles must adapt the section navigation for smaller screens');
assert(workspaceStyles.includes('@media(max-width:680px)'), 'workspace styles must provide a mobile layout');

const notesPage = fs.readFileSync('notes.html', 'utf8');
assert(notesPage.includes('href="notes.css"'), 'Notes must load its dedicated responsive design layer');
for (const id of ['newNote','newNoteFolder','notesFolderList','notesSearch','notesTypeFilter','notesStats','notesRecent','notesList','notesCollections','noteEditorDialog','noteEditorForm','noteTitle','noteContent','notePreview','noteAttachmentsInput','noteVersionHistory','noteHistoryDialog','noteHistoryList','noteSyncDialog']) {
  assert(notesPage.includes('id="' + id + '"'), 'Notes must preserve its existing application target: ' + id);
}
assert(notesPage.includes('notes-heading-copy'), 'Notes must use the refreshed knowledge-base hero');
assert(notesPage.includes('notes-local-status'), 'Notes must communicate local-first storage');
const notesStyles = fs.readFileSync('notes.css', 'utf8');
assert(notesStyles.includes('@media (max-width: 900px)'), 'Notes styles must adapt the layout for tablets');
assert(notesStyles.includes('@media (max-width: 680px)'), 'Notes styles must provide a mobile layout');

const roadmapDashboard = fs.readFileSync('index.html', 'utf8');
assert(roadmapDashboard.includes('href="roadmap.css"'), 'roadmap dashboard must load its dedicated responsive styles');
assert(roadmapDashboard.includes('roadmap-dashboard-hero'), 'roadmap dashboard must use the refreshed hero');
assert(roadmapDashboard.includes('roadmap-phase-grid'), 'roadmap dashboard must group phase cards');
for (const id of ['overallPercent','overallBar','overallTasks','bar1','bar2','bar3','text1','text2','text3','resetAll']) {
  assert(roadmapDashboard.includes('id="' + id + '"'), 'roadmap dashboard must preserve progress control: ' + id);
}
for (let phaseNumber = 1; phaseNumber <= 3; phaseNumber++) {
  const phaseHtml = fs.readFileSync('phase-' + phaseNumber + '.html', 'utf8');
  assert(phaseHtml.includes('href="roadmap.css"'), 'phase ' + phaseNumber + ' must load its dedicated responsive styles');
  assert(phaseHtml.includes('class="hero phase-hero"'), 'phase ' + phaseNumber + ' must use the refreshed phase hero');
  assert(phaseHtml.includes('phase-progress-grid'), 'phase ' + phaseNumber + ' must use the refreshed progress layout');
  assert(phaseHtml.includes('id="days" class="phase-day-list"'), 'phase ' + phaseNumber + ' must preserve its daily task container');
  for (const id of ['phaseLabel','phaseTitle','phaseSubtitle','progressPercent','progressFill','completedDays','completedTasks','resetButton','days']) {
    assert(phaseHtml.includes('id="' + id + '"'), 'phase ' + phaseNumber + ' must preserve existing script target: ' + id);
  }
}
const roadmapStyles = fs.readFileSync('roadmap.css', 'utf8');
assert(roadmapStyles.includes('@media (max-width: 900px)'), 'roadmap styles must adapt to tablet layouts');
assert(roadmapStyles.includes('@media (max-width: 680px)'), 'roadmap styles must provide mobile layouts');

const db = fs.readFileSync('db.js', 'utf8');
assert(db.includes('DB_VERSION=3'), 'database schema version must remain 3');
assert(db.includes("'learningBackups'"), 'database must include the backup store');
const backup = fs.readFileSync('learning-backups.js', 'utf8');
assert(backup.includes("DB.STORES.filter(name=>name!=='learningBackups')"), 'backup snapshots must not recursively include the backup store');
const planningDashboard = fs.readFileSync('planning-dashboard.js', 'utf8');
assert(!planningDashboard.includes('db.close()'), 'shared database connections must not be closed by a page-specific module');

const reports = fs.readFileSync('learning-reports.js', 'utf8');
assert(reports.includes('sum+(Number(x.durationMinutes)||0)'), 'report duration must count each session once');

console.log('CyberVault static integration checks passed.');


const sharedAccessibilityStyles = fs.readFileSync('style.css', 'utf8');
for (const file of appPages) {
  const source = fs.readFileSync(file, 'utf8');
  assert(source.includes('class="skip-link" href="#main-content"'), file + ' must provide a keyboard skip link');
  assert(source.includes('<main') && source.includes('id="main-content"'), file + ' must provide the skip-link main landmark');
}
for (const rule of ['.skip-link:focus', ':focus-visible', 'prefers-reduced-motion: reduce', 'forced-colors: active']) {
  assert(sharedAccessibilityStyles.includes(rule), 'shared styles must include accessibility rule: ' + rule);
}
