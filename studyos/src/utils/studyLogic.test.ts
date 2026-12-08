import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnalyticsComparison,
  buildExamCountdowns,
  buildFocusHeatmap,
  buildFocusInsight,
  buildSubjectFocusAllocation,
  buildUpcomingWeekStrip,
  buildWeeklyTrends,
  calculateDailyProgress,
  computePlantGrowth,
  computeStudyBadges,
  computeStudyStreak,
  computeStudyStreakWithFreeze,
  computeSubjectStats,
  computeXpSummary,
  createDefaultSeedData,
  createEmptyWorkspace,
  formatConsistentTaskDate,
  formatDeadlineLabel,
  formatGreeting,
  formatHeroEncouragement,
  formatTimerDisplay,
  getModeDurationMinutes,
  getSubjectColorMeta,
  getUpcomingDeadlines,
  groupSessionsByDay,
  groupStudyQueue,
  parseQuickAddInput,
  shiftDateKey,
  sortTasks,
  validateSubjectInput,
  validateTaskInput,
  validateWorkspaceImport,
} from './studyLogic';
import { normalizeThemeSetting } from './themeEngine';

test('formatTimerDisplay formats minutes and seconds cleanly', () => {
  assert.equal(formatTimerDisplay(1500), '25:00');
  assert.equal(formatTimerDisplay(299), '04:59');
  assert.equal(formatTimerDisplay(0), '00:00');
  assert.equal(formatTimerDisplay(-10), '00:00');
});

test('formatGreeting adapts to time of day and falls back gracefully', () => {
  assert.equal(formatGreeting(9, 'Maya'), 'Good morning, Maya');
  assert.equal(formatGreeting(14, 'Maya'), 'Good afternoon, Maya');
  assert.equal(formatGreeting(20, 'Maya'), 'Good evening, Maya');
  assert.equal(formatGreeting(8, '   '), 'Good morning, Student');
});

test('calculateDailyProgress computes task and focus goals accurately', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const summary = calculateDailyProgress(seed.tasks, seed.sessions, seed.preferences, today);

  assert.equal(summary.tasksCompletedToday, 2);
  assert.equal(summary.dailyTaskGoal, 4);
  assert.equal(summary.taskProgressPct, 50);
  assert.equal(summary.focusMinutesToday, 50);
  assert.equal(summary.dailyFocusMinutesGoal, 100);
  assert.equal(summary.focusProgressPct, 50);
  assert.equal(summary.overallDailyPct, 50);
  assert.equal(summary.pendingCount, 5);
  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.completedFocusSessionsToday, 2);
  assert.equal(summary.dailyGoalReached, false);
  assert.match(formatHeroEncouragement(summary), /Two down, two to go/i);
});

test('computeSubjectStats flags subjects needing attention', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const stats = computeSubjectStats(seed.subjects, seed.tasks, seed.sessions, today);

  const psych = stats.find((s) => s.subject.id === 'sub_psyc112');
  assert.ok(psych);
  assert.equal(psych.overdueTasks, 1);
  assert.equal(psych.needsAttention, true);
  assert.equal(psych.attentionReason, '1 overdue task');

  const cs = stats.find((s) => s.subject.id === 'sub_cs301');
  assert.ok(cs);
  assert.equal(cs.highPriorityPending, 1);
  assert.equal(cs.needsAttention, true);
});

test('getUpcomingDeadlines and groupStudyQueue organize tasks cleanly', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const deadlines = getUpcomingDeadlines(seed.tasks, today);

  assert.equal(deadlines.length, 5);
  assert.equal(deadlines[0].id, 'task_3');
  assert.equal(deadlines[1].id, 'task_1');
  assert.equal(deadlines[2].id, 'task_2');

  const grouped = groupStudyQueue(seed.tasks, today);
  assert.equal(grouped.overdue.length, 1);
  assert.equal(grouped.today.length, 1);
  assert.equal(grouped.upcoming.length, 3);
});

test('sortTasks supports dueDate, priority, and title ordering', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const byPriority = sortTasks(seed.tasks, 'priority');
  assert.equal(byPriority[0].priority, 'high');
  assert.equal(byPriority[byPriority.length - 1].completed, true);

  const byTitle = sortTasks(seed.tasks, 'title');
  assert.equal(byTitle[0].id, 'task_3');
});

test('formatConsistentTaskDate uses unified short date format', () => {
  const today = '2026-12-08';
  assert.deepEqual(
    formatConsistentTaskDate({ completed: false, completedDate: '', deadline: '2026-12-07' }, today),
    { label: 'Overdue · Dec 7', urgency: 'overdue' },
  );
  assert.deepEqual(
    formatConsistentTaskDate({ completed: false, completedDate: '', deadline: '2026-12-08' }, today),
    { label: 'Today · Dec 8', urgency: 'today' },
  );
  assert.deepEqual(
    formatConsistentTaskDate({ completed: true, completedDate: '2026-12-08', deadline: '2026-12-08' }, today),
    { label: 'Completed Dec 8', urgency: 'completed' },
  );
});

test('formatDeadlineLabel produces clear urgency labels', () => {
  const today = '2026-12-08';
  assert.deepEqual(formatDeadlineLabel('2026-12-07', today), {
    label: '1 day overdue',
    urgency: 'overdue',
  });
  assert.deepEqual(formatDeadlineLabel('2026-12-08', today), {
    label: 'Due today',
    urgency: 'today',
  });
  assert.deepEqual(formatDeadlineLabel('2026-12-09', today), {
    label: 'Due tomorrow',
    urgency: 'soon',
  });
  assert.deepEqual(formatDeadlineLabel('2026-12-14', today), {
    label: 'Due Dec 14',
    urgency: 'upcoming',
  });
});

test('buildWeeklyTrends, buildAnalyticsComparison, and buildSubjectFocusAllocation compute range stats', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const trends = buildWeeklyTrends(seed.tasks, seed.sessions, today, 7);

  assert.equal(trends.length, 7);
  assert.equal(trends[0].dateKey, shiftDateKey(today, -6));
  assert.equal(trends[6].dateKey, today);
  assert.equal(trends[6].focusMinutes, 50);
  assert.equal(trends[6].tasksCompleted, 2);

  const streak = computeStudyStreak(seed.tasks, seed.sessions, today);
  assert.equal(streak, 7);

  const cmp = buildAnalyticsComparison(seed.tasks, seed.sessions, today, 7);
  assert.equal(cmp.currentFocusMinutes, 225);
  assert.equal(cmp.previousFocusMinutes, 0);
  assert.equal(cmp.focusMinutesDelta, 225);
  assert.equal(cmp.peakFocusMinutes, 50);

  const alloc = buildSubjectFocusAllocation(seed.subjects, seed.sessions, today, 7);
  assert.ok(alloc.length >= 3);
  assert.equal(alloc[0].code, 'CS301');
  assert.equal(alloc[0].focusMinutes, 100);
});

test('streak freeze preserves streak across one missed day in the past week', () => {
  const today = '2026-12-08'; // today, -1, -2 skipped, -3, -4 active
  const sessions = [
    { id: '1', subjectId: '', taskId: '', mode: 'focus' as const, durationMinutes: 25, dateKey: today, completedAtIso: '' },
    { id: '2', subjectId: '', taskId: '', mode: 'focus' as const, durationMinutes: 25, dateKey: shiftDateKey(today, -1), completedAtIso: '' },
    { id: '3', subjectId: '', taskId: '', mode: 'focus' as const, durationMinutes: 25, dateKey: shiftDateKey(today, -3), completedAtIso: '' },
    { id: '4', subjectId: '', taskId: '', mode: 'focus' as const, durationMinutes: 25, dateKey: shiftDateKey(today, -4), completedAtIso: '' },
  ];
  const res = computeStudyStreakWithFreeze([], sessions, today);
  assert.equal(res.streak, 4);
  assert.equal(res.freezeUsed, true);
});

test('plant growth, badges, XP summary, exam countdowns, and 12-week heatmap compute accurately', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);

  const plant = computePlantGrowth(seed.sessions, today);
  assert.equal(plant.stage, 'leaf');
  assert.equal(plant.level, 2);
  assert.equal(plant.targetSessions, 6);

  const extraSessions = [3, 4, 5, 6, 7].map((n) => ({
    id: `extra_${n}`,
    subjectId: 'sub_cs301',
    taskId: '',
    mode: 'focus' as const,
    durationMinutes: 25,
    dateKey: today,
    completedAtIso: `${today}T12:00:00.000Z`,
  }));
  assert.equal(computePlantGrowth([...seed.sessions, ...extraSessions.slice(0, 1)], today).stage, 'bush');
  assert.equal(computePlantGrowth([...seed.sessions, ...extraSessions.slice(0, 2)], today).stage, 'bud');
  assert.equal(computePlantGrowth([...seed.sessions, ...extraSessions.slice(0, 3)], today).stage, 'bloom');
  const canopy = computePlantGrowth([...seed.sessions, ...extraSessions], today);
  assert.equal(canopy.stage, 'canopy');
  assert.equal(canopy.level, 6);

  const badges = computeStudyBadges(seed.tasks, seed.sessions, seed.preferences, today);
  assert.equal(badges.find((b) => b.id === 'first_session')?.earned, true);
  assert.equal(badges.find((b) => b.id === 'streak_7')?.earned, true);

  const xp = computeXpSummary(seed.tasks, seed.sessions);
  assert.ok(xp.totalXp > 0);
  assert.ok(['Freshman', 'Sophomore', 'Scholar', "Dean's List"].includes(xp.title));

  const exams = buildExamCountdowns(seed.exams, seed.subjects, today);
  assert.equal(exams.length, 2);
  assert.equal(exams[0].countdownLabel, 'in 6 days');

  const heatmap = buildFocusHeatmap(
    seed.sessions,
    today,
    12,
    seed.preferences.dailyFocusMinutesGoal,
    seed.subjects,
  );
  assert.equal(heatmap.length, 12);
  assert.equal(heatmap[0].length, 7);
  const todayCell = heatmap[11][6];
  assert.equal(todayCell.isToday, true);
  assert.equal(todayCell.minutes, 50);
  assert.equal(todayCell.sessionsCount, 2);
  assert.equal(todayCell.goalReached, false);
  assert.equal(todayCell.monthLabel, 'Dec');
  assert.equal(todayCell.subjectBreakdown.length, 2);

  const insight = buildFocusInsight(seed.sessions, seed.tasks);
  assert.match(insight, /focus best on/i);
});

test('parseQuickAddInput parses natural-language dates, durations, subjects, and priorities', () => {
  const today = '2026-12-08'; // Tuesday Dec 8, 2026
  const seed = createDefaultSeedData(today);

  const res1 = parseQuickAddInput('Draft treaty essay Friday 45m !high HIST210', seed.subjects, today);
  assert.equal(res1.title, 'Draft treaty essay');
  assert.equal(res1.deadline, '2026-12-11'); // Friday after Tuesday Dec 8
  assert.equal(res1.estimatedMinutes, 45);
  assert.equal(res1.priority, 'high');
  assert.equal(res1.subjectId, 'sub_hist210');

  const res2 = parseQuickAddInput('Review proofs tomorrow 1h', seed.subjects, today);
  assert.equal(res2.title, 'Review proofs');
  assert.equal(res2.deadline, '2026-12-09');
  assert.equal(res2.estimatedMinutes, 60);
});

test('theme normalization maps legacy values and accepts all 11 explicit themes', () => {
  assert.equal(normalizeThemeSetting('light'), 'paper');
  assert.equal(normalizeThemeSetting('dark'), 'midnight');
  assert.equal(normalizeThemeSetting('lavender'), 'cerise');
  assert.equal(normalizeThemeSetting('tangerine'), 'tangerine');
  assert.equal(normalizeThemeSetting('espresso'), 'espresso');
  assert.equal(normalizeThemeSetting('aurora'), 'aurora');
  assert.equal(normalizeThemeSetting('contrast-dark'), 'contrast-dark');
  assert.equal(normalizeThemeSetting('unknown'), 'paper');
});

test('buildUpcomingWeekStrip and groupSessionsByDay format schedule and history cleanly', () => {
  const today = '2026-12-08';
  const seed = createDefaultSeedData(today);
  const strip = buildUpcomingWeekStrip(seed.tasks, today);
  assert.equal(strip.length, 7);
  assert.equal(strip[0].isToday, true);
  assert.equal(strip[0].tasks.length, 1);

  const grouped = groupSessionsByDay(seed.sessions, today);
  assert.equal(grouped[0].label, 'Today');
  assert.equal(grouped[0].focusMinutes, 50);
  assert.equal(grouped[1].label, 'Yesterday');
});

test('subject color decoupling avoids status colors and supports legacy fallback', () => {
  const seed = createDefaultSeedData('2026-12-08');
  for (const sub of seed.subjects) {
    assert.ok(!['rose', 'amber', 'emerald', 'indigo', 'violet'].includes(sub.color));
  }
  assert.equal(getSubjectColorMeta('rose').id, 'berry');
  assert.equal(getSubjectColorMeta('indigo').id, 'cobalt');
  assert.equal(getModeDurationMinutes('longBreak', seed.preferences), 15);
});

test('validateWorkspaceImport accepts exported workspace and rejects invalid JSON payloads', () => {
  const seed = createDefaultSeedData('2026-12-08');
  const validResult = validateWorkspaceImport(seed);
  assert.equal(validResult.valid, true);

  const empty = createEmptyWorkspace();
  assert.equal(empty.subjects.length, 0);
  assert.equal(empty.tasks.length, 0);

  const invalidResult = validateWorkspaceImport({ subjects: 'bad' });
  assert.equal(invalidResult.valid, false);

  const badIdResult = validateWorkspaceImport({
    subjects: [{ id: 'bad$id', name: 'Math', code: 'M101' }],
    tasks: [],
    sessions: [],
  });
  assert.equal(badIdResult.valid, false);

  const orphanTaskResult = validateWorkspaceImport({
    subjects: [{ id: 'sub_1', name: 'Math', code: 'M101' }],
    tasks: [{ id: 'task_1', title: 'Homework', subjectId: 'missing_sub' }],
    sessions: [],
  });
  assert.equal(orphanTaskResult.valid, false);

  const sanitizedRefs = validateWorkspaceImport({
    subjects: [{ id: 'sub_1', name: 'Math', code: 'M101' }],
    tasks: [{ id: 'task_1', title: 'Homework', subjectId: 'sub_1' }],
    sessions: [{ id: 'sess_1', subjectId: 'ghost_sub', taskId: 'ghost_task', durationMinutes: 25 }],
    exams: [{ id: 'exam_1', title: 'Final', subjectId: 'ghost_sub', examDate: '2026-12-20' }],
  });
  assert.equal(sanitizedRefs.valid, true);
  if (sanitizedRefs.valid) {
    assert.equal(sanitizedRefs.state.sessions[0].subjectId, '');
    assert.equal(sanitizedRefs.state.sessions[0].taskId, '');
    assert.equal(sanitizedRefs.state.exams[0].subjectId, '');
  }
});

test('validators reject empty or out-of-range inputs', () => {
  assert.equal(
    validateTaskInput({ title: '   ', subjectId: 'sub_1', deadline: '2026-12-08', estimatedMinutes: 30 }).valid,
    false,
  );
  assert.equal(
    validateTaskInput({ title: 'Read chapter 3', subjectId: '', deadline: '2026-12-08', estimatedMinutes: 30 }).valid,
    false,
  );
  assert.equal(
    validateTaskInput({ title: 'Read chapter 3', subjectId: 'sub_1', deadline: '2026-12-08', estimatedMinutes: 30 }).valid,
    true,
  );

  assert.equal(
    validateSubjectInput({ name: '', code: 'CS101', weeklyTargetMinutes: 120 }).valid,
    false,
  );
  assert.equal(
    validateSubjectInput({ name: 'Physics', code: 'PHYS101', weeklyTargetMinutes: 10 }).valid,
    false,
  );
  assert.equal(
    validateSubjectInput({ name: 'Physics', code: 'PHYS101', weeklyTargetMinutes: 180 }).valid,
    true,
  );
});
