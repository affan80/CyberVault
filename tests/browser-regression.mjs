import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const requested = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(root, '.' + requested);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const listen = () => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

let browser;
try {
  const port = await listen();
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', async dialog => { console.log('BROWSER DIALOG:', dialog.message()); if(dialog.type()==='confirm') await dialog.accept(); else await dialog.dismiss(); });

  // The existing migration page seeds a real v2 IndexedDB database, upgrades it,
  // and checks that legacy records and a Blob survive.
  await page.goto(`http://127.0.0.1:${port}/tests/db-migration.test.html`);
  await page.waitForFunction(() =>
    document.getElementById('testStatus')?.dataset.status === 'passed' ||
    document.getElementById('testStatus')?.dataset.status === 'failed',
    null,
    { timeout: 15000 }
  );
  const migration = await page.locator('#testResults li').allTextContents();
  assert.equal(await page.locator('#testStatus').getAttribute('data-status'), 'passed',
    'Version 2 → 3 IndexedDB migration must pass in Chromium');
  assert.equal(migration.length, 6, 'All six migration assertions must execute');
  assert(migration.every(line => line.startsWith('PASS')), migration.join('\n'));
  console.log('PASS: v2 → v3 migration preserves legacy stores, records, folders and Blob evidence.');

  // Smoke-test each application entry point in one isolated browser profile.
  const pages = [
    'index.html',
    'phase-1.html',
    'phase-2.html',
    'phase-3.html',
    'planning.html',
    'workspace.html',
    'notes.html',
    'learning.html'
  ];
  for (const file of pages) {
    const before = pageErrors.length;
    await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    assert.equal(pageErrors.length, before, `${file} raised a browser JavaScript exception: ${pageErrors.slice(before).join('; ')}`);
    assert((await page.title()).trim().length > 0, `${file} must set a document title`);
    console.log(`PASS: ${file} loads without uncaught browser exceptions.`);
  }

  // Verify the shared v3 database can write, read and delete a Learning record.
  const integrity = await page.evaluate(async () => {
    const db = await window.CyberVaultDB.open();
    const expectedStores = [
      'records', 'files', 'noteVersions', 'noteFolders', 'noteAttachments',
      'noteSettings', 'learningLogs', 'learningGoals', 'learningTargets',
      'learningMilestones', 'learningSkills', 'learningAssessments',
      'learningReports', 'learningReminders', 'learningBackups'
    ];
    const missing = expectedStores.filter(name => !db.objectStoreNames.contains(name));
    const id = 'browser-integrity-' + crypto.randomUUID();
    const record = { id, title: 'Browser integrity probe', date: '2099-01-01', durationMinutes: 17 };
    await window.CyberVaultDB.put(db, 'learningLogs', record);
    const stored = await window.CyberVaultDB.get(db, 'learningLogs', id);
    await window.CyberVaultDB.delete(db, 'learningLogs', id);
    const deleted = await window.CyberVaultDB.get(db, 'learningLogs', id);
    return {
      version: db.version,
      missing,
      roundTrip: stored?.title === record.title && stored?.durationMinutes === 17,
      deleteWorked: deleted === undefined
    };
  });
  assert.equal(integrity.version, 3, 'Application database must use schema version 3');
  assert.deepEqual(integrity.missing, [], 'All expected legacy and Learning stores must exist');
  assert(integrity.roundTrip, 'Learning log must survive IndexedDB write/read');
  assert(integrity.deleteWorked, 'Learning log test record must be deleted cleanly');
  assert.equal(pageErrors.length, 0, pageErrors.join('; '));
  console.log('PASS: IndexedDB v3 store inventory and Learning log write/read/delete integrity.');
  // Exercise the actual Learning & Growth forms and their linked records.
  await page.goto(`http://127.0.0.1:${port}/learning.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.CyberVaultDB && !document.getElementById('lgLoadError')?.hidden, null, { timeout: 1000 }).catch(() => {});
  await page.waitForTimeout(300);

  await page.locator('#addGoal').click();
  await page.locator('#goalTitle').fill('Browser test: build SOC foundations');
  await page.locator('#goalDescription').fill('Regression-test goal creation.');
  await page.locator('#goalStatus').selectOption('Active');
  await page.locator('#goalForm button[type="submit"]').click();
  await page.locator('#lgGoalList').getByText('Browser test: build SOC foundations').waitFor();
  console.log('PASS: Learning goal can be created through the UI.');

  await page.locator('#addTarget').click();
  await page.locator('#targetTitle').fill('Browser test: complete a Linux lab');
  await page.locator('#targetCategory').selectOption('Practical');
  await page.locator('#targetGoal').selectOption('');
  await page.locator('#targetForm button[type="submit"]').click();
  await page.locator('#lgTargetList').getByText('Browser test: complete a Linux lab').waitFor();
  const targetId = await page.evaluate(async () => {
    const db = await CyberVaultDB.open();
    return (await CyberVaultDB.getAll(db, 'learningTargets')).find(x => x.title === 'Browser test: complete a Linux lab')?.id;
  });
  assert(targetId, 'Standalone target must be persisted.');
  const targetCard = page.locator('#lgTargetList').locator('[data-show-target]').first();
  await targetCard.click();
  await page.locator('#addMilestone').click();
  await page.locator('#milestoneTitle').fill('Browser test: finish first lab');
  await page.locator('#milestoneForm button[type="submit"]').click();
  await page.locator('#lgMilestoneList').getByText('Browser test: finish first lab').waitFor();
  await page.locator('#lgMilestoneList [data-toggle-milestone]').check();
  console.log('PASS: Standalone target and milestone can be created and milestone completion toggled.');

  await page.locator('#addSkill').click();
  await page.locator('#skillName').fill('Browser test: Linux administration');
  await page.locator('#skillCategory').selectOption('Systems');
  await page.locator('#baselineKnowledge').selectOption('2');
  await page.locator('#baselinePractical').selectOption('1');
  await page.locator('#baselineConfidence').selectOption('3');
  await page.locator('#skillForm button[type="submit"]').click();
  await page.locator('#lgSkillList').getByText('Browser test: Linux administration').waitFor();
  const skillId = await page.evaluate(async () => {
    const db = await CyberVaultDB.open();
    return (await CyberVaultDB.getAll(db, 'learningSkills')).find(x => x.name === 'Browser test: Linux administration')?.id;
  });
  assert(skillId, 'Skill profile must be persisted.');

  await page.locator('#lgSkillList [data-open-skill]').click();
  await page.locator('#lgSkillDetail').waitFor({ state: 'visible' });
  await page.waitForTimeout(100);
  assert(await page.locator('#lgLoadError').isHidden(), 'Opening a skill profile must not raise a load error.');
  const skillProfileState = await page.evaluate(() => ({ detailHidden: document.getElementById('lgSkillDetail').hidden, skillCards: document.querySelectorAll('#lgSkillList [data-open-skill]').length }));
  assert(!skillProfileState.detailHidden && skillProfileState.skillCards > 0, 'Opening a skill must reveal its profile.');
  await page.locator('#addAssessment').click();
  await page.locator('#assessmentDialog').waitFor({ state: 'visible' });
  await page.locator('#assessmentTitle').fill('Browser test: Linux baseline assessment');
  await page.locator('#assessmentType').selectOption('self');
  await page.locator('#selfKnowledge').selectOption('4');
  await page.locator('#selfPractical').selectOption('3');
  await page.locator('#selfConfidence').selectOption('2');
  await page.locator('#assessmentForm button[type="submit"]').click();
  await page.locator('#lgAssessmentHistory').getByText('Browser test: Linux baseline assessment').waitFor();
  console.log('PASS: Skill baseline and independent self-assessment can be saved.');

  await page.locator('#addLearningLog').click();
  await page.locator('#learningLogMode').selectOption('detailed');
  await page.locator('#learningLogTitle').fill('Browser test: Linux permissions session');
  await page.locator('#learningLogDuration').fill('17');
  await page.locator('#learningLogSummary').fill('Practised file permissions in a local lab.');
  await page.locator('#learningLogConcepts').fill('chmod, chown, permission bits');
  await page.locator('#learningLogSkills').selectOption(skillId);
  await page.locator('#learningLogPrimarySkill').selectOption(skillId);
  await page.locator('#learningLogForm button[type="submit"]').click();
  await page.locator('#lgLogList').getByText('Browser test: Linux permissions session').waitFor();
  assert((await page.locator('#lgLogMinutes').textContent()).includes('17'), 'Learning log duration should count once.');
  await page.locator('#lgReportPeriod').selectOption('daily');
  await page.locator('#generateReport').click();
  await page.locator('#lgReportContent').getByText('Browser test: Linux permissions session').waitFor().catch(() => {});
  assert((await page.locator('#lgReportContent').textContent()).includes('17m'), 'Daily report should include the 17-minute learning session.');
  console.log('PASS: Detailed learning log and daily report reflect the saved session and duration.');

  await page.locator('#addReminder').click();
  await page.locator('#reminderTitle').fill('Browser test: review Linux notes');
  const today = await page.evaluate(() => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  });
  await page.locator('#reminderDate').fill(today);
  await page.locator('#reminderTime').fill('21:30');
  await page.locator('#reminderForm button[type="submit"]').click();
  await page.locator('#lgReminderList').getByText('Browser test: review Linux notes').waitFor();

  const savedData = await page.evaluate(async () => {
    const db = await CyberVaultDB.open();
    const [goals, targets, milestones, skills, assessments, logs, reminders, reports] = await Promise.all([
      'learningGoals', 'learningTargets', 'learningMilestones', 'learningSkills',
      'learningAssessments', 'learningLogs', 'learningReminders', 'learningReports'
    ].map(store => CyberVaultDB.getAll(db, store)));
    const goal = goals.find(x => x.title === 'Browser test: build SOC foundations');
    const target = targets.find(x => x.title === 'Browser test: complete a Linux lab');
    const milestone = milestones.find(x => x.title === 'Browser test: finish first lab');
    const skill = skills.find(x => x.name === 'Browser test: Linux administration');
    const assessment = assessments.find(x => x.title === 'Browser test: Linux baseline assessment');
    const log = logs.find(x => x.title === 'Browser test: Linux permissions session');
    const reminder = reminders.find(x => x.title === 'Browser test: review Linux notes');
    const report = reports.find(x => x.type === 'daily' && x.summary?.topics?.includes('Browser test: Linux permissions session'));
    return {
      goal: !!goal && goal.status === 'Active',
      targetIsStandalone: !!target && !target.goalId && target.category === 'Practical',
      milestoneCompleted: !!milestone && milestone.status === 'Completed' && milestone.targetId === target?.id,
      assessmentDimensions: !!assessment && assessment.dimensions?.knowledge === 4 &&
        assessment.dimensions?.practicalAbility === 3 && assessment.dimensions?.confidence === 2,
      logLinksSkill: !!log && log.durationMinutes === 17 && log.primarySkillId === skill?.id &&
        log.skillIds?.includes(skill.id),
      reminder: !!reminder && reminder.status === 'Open',
      report: !!report && report.summary.minutes === 17
    };
  });
  for (const [check, passed] of Object.entries(savedData)) {
    assert(passed, `Learning UI data-integrity check failed: ${check}`);
  }
  console.log('PASS: Goals, standalone target, milestone, skill, assessment, learning log, reminder and report are linked and persisted correctly.');

  // Goal deletion must preserve linked targets as standalone; target deletion
  // must then remove only that target's milestones.
  const deletionFixture=await page.evaluate(async()=>{
    const goal=(await CyberVaultLearningData.list('learningGoals')).find(row=>row.title==='Browser test: build SOC foundations');
    if(!goal)throw new Error('Goal deletion fixture is missing.');
    const target=await CyberVaultLearningData.saveTarget({
      title:'Browser test: linked target for deletion',
      goalId:goal.id,
      category:'Practical',
      priority:'Medium',
      status:'Planned',
      completionCriteria:'Verify relationship cleanup.'
    });
    const milestone=await CyberVaultLearningData.saveMilestone({
      targetId:target.id,
      title:'Browser test: deletion milestone',
      description:'Must be removed with its target.',
      status:'Planned'
    });
    return {goalId:goal.id,targetId:target.id,milestoneId:milestone.id};
  });
  await page.reload({waitUntil:'load'});
  const goalCard=page.locator('#lgGoalList .lg-card').filter({hasText:'Browser test: build SOC foundations'});
  await goalCard.locator('[data-delete-goal]').click();
  await page.waitForFunction(async(ids)=>{
    const db=await CyberVaultDB.open();
    const goals=await CyberVaultDB.getAll(db,'learningGoals');
    const targets=await CyberVaultDB.getAll(db,'learningTargets');
    const milestones=await CyberVaultDB.getAll(db,'learningMilestones');
    const target=targets.find(row=>row.id===ids.targetId);
    return !goals.some(row=>row.id===ids.goalId)&&!!target&&target.goalId===null&&
      milestones.some(row=>row.id===ids.milestoneId);
  },deletionFixture,{timeout:10000});
  const targetDeletionCard=page.locator('#lgTargetList .lg-target-card').filter({hasText:'Browser test: linked target for deletion'});
  await targetDeletionCard.locator('[data-delete-target]').click();
  await page.waitForFunction(async(ids)=>{
    const db=await CyberVaultDB.open();
    const targets=await CyberVaultDB.getAll(db,'learningTargets');
    const milestones=await CyberVaultDB.getAll(db,'learningMilestones');
    return !targets.some(row=>row.id===ids.targetId)&&!milestones.some(row=>row.id===ids.milestoneId);
  },deletionFixture,{timeout:10000});
  console.log('PASS: Goal deletion preserves linked targets as standalone; target deletion removes its milestones.');
  const skillCardForDeletion=page.locator('#lgSkillList .lg-card').filter({hasText:'Browser test: Linux administration'});
  await skillCardForDeletion.locator('[data-open-skill]').click();

  // Removing a skill must keep historical learning sessions while cleaning
  // every reference to the deleted skill in the same transaction.
  await page.locator('#deleteSkill').click();
  await page.waitForFunction(async(id)=>{
    const db=await CyberVaultDB.open();
    const skills=await CyberVaultDB.getAll(db,'learningSkills');
    const assessments=await CyberVaultDB.getAll(db,'learningAssessments');
    const logs=await CyberVaultDB.getAll(db,'learningLogs');
    const log=logs.find(item=>item.title==='Browser test: Linux permissions session');
    return !skills.some(item=>item.id===id) &&
      !assessments.some(item=>item.skillId===id) &&
      !!log && !(log.skillIds||[]).includes(id) && log.primarySkillId===null;
  },skillId,{timeout:10000});
  const cleanedLog=await page.evaluate(async()=>{
    const db=await CyberVaultDB.open();
    const logs=await CyberVaultDB.getAll(db,'learningLogs');
    return logs.find(item=>item.title==='Browser test: Linux permissions session');
  });
  assert.equal(cleanedLog.durationMinutes,17,'Deleting a skill must preserve the learning session and its effort.');
  assert.deepEqual(cleanedLog.skillIds,[],'Deleted skill IDs must be removed from the learning log.');
  assert.equal(cleanedLog.primarySkillId,null,'The deleted primary skill must be cleared.');
  console.log('PASS: Deleting a skill preserves learning logs and removes stale skill references.');
  assert.equal(pageErrors.length, 0, pageErrors.join('; '));

  console.log('Browser regression checks passed.');
  await context.close();
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
