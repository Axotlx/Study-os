import {
  AppearanceThemeSetting,
  BadgeId,
  ExamItem,
  FocusSession,
  StudyTask,
  StudyWorkspaceState,
  Subject,
  SubjectColor,
  SubjectIcon,
  TaskPriority,
  TaskSortOption,
  TimerMode,
  UserPreferences,
} from '../types/study';
import { normalizeThemeSetting } from './themeEngine';

export interface SubjectColorMeta {
  id: SubjectColor;
  label: string;
  tokenVar: string;
  softTokenVar: string;
}

export const SUBJECT_COLORS: SubjectColorMeta[] = [
  {
    id: 'cobalt',
    label: 'Cobalt',
    tokenVar: 'var(--sub-cobalt)',
    softTokenVar: 'var(--sub-cobalt-soft)',
  },
  {
    id: 'sky',
    label: 'Cerulean',
    tokenVar: 'var(--sub-sky)',
    softTokenVar: 'var(--sub-sky-soft)',
  },
  {
    id: 'berry',
    label: 'Berry',
    tokenVar: 'var(--sub-berry)',
    softTokenVar: 'var(--sub-berry-soft)',
  },
  {
    id: 'coral',
    label: 'Magenta',
    tokenVar: 'var(--sub-coral)',
    softTokenVar: 'var(--sub-coral-soft)',
  },
  {
    id: 'cyan',
    label: 'Lagoon',
    tokenVar: 'var(--sub-cyan)',
    softTokenVar: 'var(--sub-cyan-soft)',
  },
  {
    id: 'slate',
    label: 'Slate',
    tokenVar: 'var(--sub-slate)',
    softTokenVar: 'var(--sub-slate-soft)',
  },
  {
    id: 'bronze',
    label: 'Terracotta',
    tokenVar: 'var(--sub-bronze)',
    softTokenVar: 'var(--sub-bronze-soft)',
  },
  {
    id: 'teal',
    label: 'Jade',
    tokenVar: 'var(--sub-teal)',
    softTokenVar: 'var(--sub-teal-soft)',
  },
];

export const SUBJECT_ICONS: { id: SubjectIcon; label: string }[] = [
  { id: 'code', label: 'Code' },
  { id: 'sigma', label: 'Math' },
  { id: 'brain', label: 'Neuro' },
  { id: 'landmark', label: 'History' },
  { id: 'flask', label: 'Science' },
  { id: 'book', label: 'Literature' },
  { id: 'calculator', label: 'Econ' },
  { id: 'globe', label: 'Geo' },
];

export function getSubjectColorMeta(color?: SubjectColor): SubjectColorMeta {
  if (!color) return SUBJECT_COLORS[0];
  const direct = SUBJECT_COLORS.find((c) => c.id === color);
  if (direct) return direct;
  if (color === 'indigo') return SUBJECT_COLORS[0];
  if (color === 'violet' || color === 'rose') return SUBJECT_COLORS[2];
  if (color === 'fuchsia') return SUBJECT_COLORS[3];
  if (color === 'rosewood' || color === 'amber') return SUBJECT_COLORS[6];
  if (color === 'emerald') return SUBJECT_COLORS[7];
  return SUBJECT_COLORS[0];
}

export function inferSubjectIcon(sub: { icon?: SubjectIcon; code?: string }): SubjectIcon {
  if (sub.icon && SUBJECT_ICONS.some((i) => i.id === sub.icon)) {
    return sub.icon;
  }
  const code = (sub.code || '').toUpperCase();
  if (code.startsWith('CS') || code.startsWith('SE')) return 'code';
  if (code.startsWith('MATH') || code.startsWith('STAT')) return 'sigma';
  if (code.startsWith('PSYC') || code.startsWith('NEUR')) return 'brain';
  if (code.startsWith('HIST') || code.startsWith('POL')) return 'landmark';
  if (code.startsWith('CHEM') || code.startsWith('BIO') || code.startsWith('PHYS')) return 'flask';
  if (code.startsWith('ECON')) return 'calculator';
  if (code.startsWith('GEO')) return 'globe';
  return 'book';
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: 'Alex Mercer',
  theme: 'paper',
  lastLightTheme: 'paper',
  lastDarkTheme: 'midnight',
  density: 'comfortable',
  motionPref: 'system',
  textSize: 'normal',
  ambientSound: 'off',
  completionChime: false,
  gamificationEnabled: true,
  dailyTaskGoal: 4,
  dailyFocusMinutesGoal: 100,
  focusDurationMinutes: 25,
  breakDurationMinutes: 5,
  longBreakDurationMinutes: 15,
  sessionsBeforeLongBreak: 4,
};

export function getModeDurationMinutes(mode: TimerMode, prefs: UserPreferences): number {
  if (mode === 'focus') return prefs.focusDurationMinutes;
  if (mode === 'longBreak') return prefs.longBreakDurationMinutes;
  return prefs.breakDurationMinutes;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(baseDateKey: string, deltaDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDaysBetween(fromDateKey: string, toDateKey: string): number {
  const [fy, fm, fd] = fromDateKey.split('-').map(Number);
  const [ty, tm, td] = toDateKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function formatGreeting(hour: number, name: string): string {
  const trimmed = name.trim() || 'Student';
  if (hour < 12) return `Good morning, ${trimmed}`;
  if (hour < 17) return `Good afternoon, ${trimmed}`;
  return `Good evening, ${trimmed}`;
}

export function formatHeroEncouragement(daily: DailyProgressSummary): string {
  if (daily.tasksCompletedToday >= daily.dailyTaskGoal && daily.focusMinutesToday >= daily.dailyFocusMinutesGoal) {
    return 'Daily task and focus goals reached. Great rhythm today.';
  }
  if (daily.tasksCompletedToday >= daily.dailyTaskGoal) {
    const minsLeft = Math.max(0, daily.dailyFocusMinutesGoal - daily.focusMinutesToday);
    return minsLeft > 0
      ? `Task target complete — ${minsLeft} focus min left for your study goal.`
      : 'Task target complete. Keep the calm momentum going.';
  }
  const remaining = Math.max(0, daily.dailyTaskGoal - daily.tasksCompletedToday);
  if (daily.tasksCompletedToday === 0) {
    return daily.pendingCount > 0
      ? `${daily.pendingCount} pending ${daily.pendingCount === 1 ? 'task' : 'tasks'} queued — pick one block to begin.`
      : 'Fresh workspace today. Add a task or launch a focus block.';
  }
  const doneWord = daily.tasksCompletedToday === 1 ? 'One' : daily.tasksCompletedToday === 2 ? 'Two' : String(daily.tasksCompletedToday);
  const remWord = remaining === 1 ? 'one' : remaining === 2 ? 'two' : String(remaining);
  return `${doneWord} down, ${remWord} to go for today's goal.`;
}

export function formatTaskCompletionCopy(title: string): string {
  const compact = title.length > 36 ? `${title.slice(0, 33).trim()}...` : title;
  return `${compact} done. Nice work.`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatCompactNumericDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [, m, d] = dateKey.split('-').map(Number);
  return `${m}/${d}`;
}

export function formatTimerDisplay(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDeadlineLabel(
  deadline: string,
  todayKey: string,
): { label: string; urgency: 'overdue' | 'today' | 'soon' | 'upcoming' } {
  const delta = diffDaysBetween(todayKey, deadline);
  if (delta < 0) {
    const days = Math.abs(delta);
    return {
      label: days === 1 ? '1 day overdue' : `${days} days overdue`,
      urgency: 'overdue',
    };
  }
  if (delta === 0) {
    return { label: 'Due today', urgency: 'today' };
  }
  if (delta === 1) {
    return { label: 'Due tomorrow', urgency: 'soon' };
  }
  if (delta <= 3) {
    return { label: `Due in ${delta} days`, urgency: 'soon' };
  }
  return { label: `Due ${formatShortDate(deadline)}`, urgency: 'upcoming' };
}

export function formatConsistentTaskDate(
  task: Pick<StudyTask, 'completed' | 'completedDate' | 'deadline'>,
  todayKey: string,
): { label: string; urgency: 'completed' | 'overdue' | 'today' | 'soon' | 'upcoming' } {
  if (task.completed) {
    const completedKey = task.completedDate || task.deadline;
    return {
      label: `Completed ${formatShortDate(completedKey)}`,
      urgency: 'completed',
    };
  }
  const shortDate = formatShortDate(task.deadline);
  const delta = diffDaysBetween(todayKey, task.deadline);
  if (delta < 0) {
    return { label: `Overdue · ${shortDate}`, urgency: 'overdue' };
  }
  if (delta === 0) {
    return { label: `Today · ${shortDate}`, urgency: 'today' };
  }
  if (delta <= 2) {
    return { label: `Due ${shortDate}`, urgency: 'soon' };
  }
  return { label: `Due ${shortDate}`, urgency: 'upcoming' };
}

export interface DailyProgressSummary {
  tasksCompletedToday: number;
  dailyTaskGoal: number;
  taskProgressPct: number;
  focusMinutesToday: number;
  dailyFocusMinutesGoal: number;
  focusProgressPct: number;
  overallDailyPct: number;
  pendingCount: number;
  overdueCount: number;
  completedFocusSessionsToday: number;
  dailyGoalReached: boolean;
}

export function calculateDailyProgress(
  tasks: StudyTask[],
  sessions: FocusSession[],
  prefs: UserPreferences,
  todayKey: string,
): DailyProgressSummary {
  const tasksCompletedToday = tasks.filter((t) => t.completed && t.completedDate === todayKey).length;
  const pendingCount = tasks.filter((t) => !t.completed).length;
  const overdueCount = tasks.filter((t) => !t.completed && t.deadline < todayKey).length;

  const focusSessionsToday = sessions.filter((s) => s.mode === 'focus' && s.dateKey === todayKey);
  const focusMinutesToday = focusSessionsToday.reduce((sum, s) => sum + s.durationMinutes, 0);

  const safeTaskGoal = Math.max(1, prefs.dailyTaskGoal);
  const safeFocusGoal = Math.max(15, prefs.dailyFocusMinutesGoal);

  const taskProgressPct = Math.min(100, Math.round((tasksCompletedToday / safeTaskGoal) * 100));
  const focusProgressPct = Math.min(100, Math.round((focusMinutesToday / safeFocusGoal) * 100));
  const overallDailyPct = Math.round((taskProgressPct + focusProgressPct) / 2);

  return {
    tasksCompletedToday,
    dailyTaskGoal: safeTaskGoal,
    taskProgressPct,
    focusMinutesToday,
    dailyFocusMinutesGoal: safeFocusGoal,
    focusProgressPct,
    overallDailyPct,
    pendingCount,
    overdueCount,
    completedFocusSessionsToday: focusSessionsToday.length,
    dailyGoalReached: taskProgressPct >= 100 && focusProgressPct >= 100,
  };
}

export interface SubjectStat {
  subject: Subject;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  highPriorityPending: number;
  completionPct: number;
  focusMinutesThisWeek: number;
  weeklyTargetPct: number;
  needsAttention: boolean;
  attentionReason: string;
}

export function computeSubjectStats(
  subjects: Subject[],
  tasks: StudyTask[],
  sessions: FocusSession[],
  todayKey: string,
): SubjectStat[] {
  const weekStartKey = shiftDateKey(todayKey, -6);

  return subjects.map((subject) => {
    const subjectTasks = tasks.filter((t) => t.subjectId === subject.id);
    const completedTasks = subjectTasks.filter((t) => t.completed).length;
    const pendingTasksList = subjectTasks.filter((t) => !t.completed);
    const pendingTasks = pendingTasksList.length;
    const overdueTasks = pendingTasksList.filter((t) => t.deadline < todayKey).length;
    const dueSoonTasks = pendingTasksList.filter((t) => diffDaysBetween(todayKey, t.deadline) <= 2).length;
    const highPriorityPending = pendingTasksList.filter((t) => t.priority === 'high').length;
    const totalTasks = subjectTasks.length;
    const completionPct = totalTasks === 0 ? 100 : Math.round((completedTasks / totalTasks) * 100);

    const focusMinutesThisWeek = sessions
      .filter(
        (s) =>
          s.mode === 'focus' &&
          s.subjectId === subject.id &&
          s.dateKey >= weekStartKey &&
          s.dateKey <= todayKey,
      )
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const safeWeeklyTarget = Math.max(30, subject.weeklyTargetMinutes);
    const weeklyTargetPct = Math.min(100, Math.round((focusMinutesThisWeek / safeWeeklyTarget) * 100));

    let needsAttention = false;
    let attentionReason = 'On track';

    if (overdueTasks > 0) {
      needsAttention = true;
      attentionReason = overdueTasks === 1 ? '1 overdue task' : `${overdueTasks} overdue tasks`;
    } else if (highPriorityPending > 0 && dueSoonTasks > 0) {
      needsAttention = true;
      attentionReason = 'Due ≤ 48h';
    } else if (pendingTasks >= 2 && weeklyTargetPct < 40) {
      needsAttention = true;
      attentionReason = `${weeklyTargetPct}% of weekly focus`;
    } else if (pendingTasks > 0 && completionPct < 50) {
      needsAttention = true;
      attentionReason =
        pendingTasks === 1
          ? '1 pending task'
          : `${pendingTasks} pending tasks`;
    }

    return {
      subject,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      highPriorityPending,
      completionPct,
      focusMinutesThisWeek,
      weeklyTargetPct,
      needsAttention,
      attentionReason,
    };
  });
}

export function getUpcomingDeadlines(tasks: StudyTask[], _todayKey: string): StudyTask[] {
  const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
  return tasks
    .filter((t) => !t.completed)
    .slice()
    .sort((a, b) => {
      if (a.deadline !== b.deadline) {
        return a.deadline.localeCompare(b.deadline);
      }
      return priorityRank[a.priority] - priorityRank[b.priority];
    });
}

export function sortTasks(tasks: StudyTask[], sortBy: TaskSortOption): StudyTask[] {
  const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
  return tasks.slice().sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (sortBy === 'priority') {
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }
      return a.deadline.localeCompare(b.deadline);
    }
    if (sortBy === 'title') {
      const titleCmp = a.title.localeCompare(b.title);
      if (titleCmp !== 0) return titleCmp;
      return a.deadline.localeCompare(b.deadline);
    }
    if (a.deadline !== b.deadline) {
      return a.deadline.localeCompare(b.deadline);
    }
    return priorityRank[a.priority] - priorityRank[b.priority];
  });
}

export interface GroupedStudyQueue {
  overdue: StudyTask[];
  today: StudyTask[];
  upcoming: StudyTask[];
}

export function groupStudyQueue(tasks: StudyTask[], todayKey: string): GroupedStudyQueue {
  const ordered = getUpcomingDeadlines(tasks, todayKey);
  const overdue: StudyTask[] = [];
  const today: StudyTask[] = [];
  const upcoming: StudyTask[] = [];

  for (const task of ordered) {
    if (task.deadline < todayKey) {
      overdue.push(task);
    } else if (task.deadline === todayKey) {
      today.push(task);
    } else {
      upcoming.push(task);
    }
  }
  return { overdue, today, upcoming };
}

export interface WeekStripDay {
  dateKey: string;
  dayLabel: string;
  dayNum: string;
  isToday: boolean;
  tasks: StudyTask[];
  highPriorityCount: number;
}

export function buildUpcomingWeekStrip(tasks: StudyTask[], todayKey: string): WeekStripDay[] {
  const pending = tasks.filter((t) => !t.completed);
  const days: WeekStripDay[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dayLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });
    const dayTasks = pending.filter((t) => t.deadline === dateKey);
    days.push({
      dateKey,
      dayLabel,
      dayNum: String(d),
      isToday: offset === 0,
      tasks: dayTasks,
      highPriorityCount: dayTasks.filter((t) => t.priority === 'high').length,
    });
  }
  return days;
}

export function buildCalendarWeekStrip(tasks: StudyTask[], todayKey: string): WeekStripDay[] {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const mondayKey = shiftDateKey(todayKey, mondayOffset);

  const pending = tasks.filter((t) => !t.completed);
  const days: WeekStripDay[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dateKey = shiftDateKey(mondayKey, i);
    const [yy, mm, dd] = dateKey.split('-').map(Number);
    const dayLabel = new Date(Date.UTC(yy, mm - 1, dd)).toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });
    const dayTasks = pending.filter((t) => t.deadline === dateKey);
    days.push({
      dateKey,
      dayLabel,
      dayNum: String(dd),
      isToday: dateKey === todayKey,
      tasks: dayTasks,
      highPriorityCount: dayTasks.filter((t) => t.priority === 'high').length,
    });
  }
  return days;
}

export interface DailyTrendPoint {
  dateKey: string;
  dayLabel: string;
  shortNumericDate: string;
  focusMinutes: number;
  tasksCompleted: number;
  focusSessionsCount: number;
}

export function buildWeeklyTrends(
  tasks: StudyTask[],
  sessions: FocusSession[],
  todayKey: string,
  days = 7,
): DailyTrendPoint[] {
  const points: DailyTrendPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dateKey = shiftDateKey(todayKey, -offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dayLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });

    const daySessions = sessions.filter((s) => s.mode === 'focus' && s.dateKey === dateKey);
    const focusMinutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const tasksCompleted = tasks.filter((t) => t.completed && t.completedDate === dateKey).length;

    points.push({
      dateKey,
      dayLabel,
      shortNumericDate: formatCompactNumericDate(dateKey),
      focusMinutes,
      tasksCompleted,
      focusSessionsCount: daySessions.length,
    });
  }
  return points;
}

export interface AnalyticsComparison {
  currentFocusMinutes: number;
  previousFocusMinutes: number;
  focusMinutesDelta: number;
  currentTasksCompleted: number;
  previousTasksCompleted: number;
  tasksCompletedDelta: number;
  peakDateKey: string | null;
  peakFocusMinutes: number;
}

export function buildAnalyticsComparison(
  tasks: StudyTask[],
  sessions: FocusSession[],
  todayKey: string,
  days: number,
): AnalyticsComparison {
  const currentPoints = buildWeeklyTrends(tasks, sessions, todayKey, days);
  const prevEndKey = shiftDateKey(todayKey, -days);
  const prevPoints = buildWeeklyTrends(tasks, sessions, prevEndKey, days);

  const currentFocusMinutes = currentPoints.reduce((sum, p) => sum + p.focusMinutes, 0);
  const previousFocusMinutes = prevPoints.reduce((sum, p) => sum + p.focusMinutes, 0);
  const currentTasksCompleted = currentPoints.reduce((sum, p) => sum + p.tasksCompleted, 0);
  const previousTasksCompleted = prevPoints.reduce((sum, p) => sum + p.tasksCompleted, 0);

  let peakDateKey: string | null = null;
  let peakFocusMinutes = 0;
  for (const pt of currentPoints) {
    if (pt.focusMinutes > peakFocusMinutes) {
      peakFocusMinutes = pt.focusMinutes;
      peakDateKey = pt.dateKey;
    }
  }

  return {
    currentFocusMinutes,
    previousFocusMinutes,
    focusMinutesDelta: currentFocusMinutes - previousFocusMinutes,
    currentTasksCompleted,
    previousTasksCompleted,
    tasksCompletedDelta: currentTasksCompleted - previousTasksCompleted,
    peakDateKey,
    peakFocusMinutes,
  };
}

export interface HeatmapSubjectShare {
  code: string;
  color: SubjectColor;
  minutes: number;
}

export interface HeatmapCell {
  dateKey: string;
  dayLabel: string;
  shortDate: string;
  monthLabel: string;
  minutes: number;
  sessionsCount: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  goalReached: boolean;
  subjectBreakdown: HeatmapSubjectShare[];
}

export function buildFocusHeatmap(
  sessions: FocusSession[],
  todayKey: string,
  weeks = 12,
  dailyGoalMinutes = 100,
  subjects: Subject[] = [],
): HeatmapCell[][] {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const minutesByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();
  const subjectMinutesByDay = new Map<string, Map<string, number>>();

  for (const s of sessions) {
    if (s.mode === 'focus') {
      minutesByDay.set(s.dateKey, (minutesByDay.get(s.dateKey) ?? 0) + s.durationMinutes);
      countByDay.set(s.dateKey, (countByDay.get(s.dateKey) ?? 0) + 1);
      const daySubMap = subjectMinutesByDay.get(s.dateKey) ?? new Map<string, number>();
      const subKey = s.subjectId || '__general__';
      daySubMap.set(subKey, (daySubMap.get(subKey) ?? 0) + s.durationMinutes);
      subjectMinutesByDay.set(s.dateKey, daySubMap);
    }
  }

  const safeGoal = Math.max(25, dailyGoalMinutes);
  const totalDays = weeks * 7;
  const startKey = shiftDateKey(todayKey, -(totalDays - 1));
  const columns: HeatmapCell[][] = [];

  for (let w = 0; w < weeks; w += 1) {
    const weekCol: HeatmapCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const dateKey = shiftDateKey(startKey, w * 7 + d);
      const mins = minutesByDay.get(dateKey) ?? 0;
      const sessionsCount = countByDay.get(dateKey) ?? 0;
      const ratio = mins / safeGoal;
      let intensity: 0 | 1 | 2 | 3 | 4 = 0;
      if (mins > 0) {
        if (ratio >= 0.9) intensity = 4;
        else if (ratio >= 0.5) intensity = 3;
        else if (ratio >= 0.25) intensity = 2;
        else intensity = 1;
      }

      const [yy, mm, dd] = dateKey.split('-').map(Number);
      const dt = new Date(Date.UTC(yy, mm - 1, dd));
      const dayLabel = dt.toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      });
      const monthLabel = dt.toLocaleDateString('en-US', {
        month: 'short',
        timeZone: 'UTC',
      });

      const subMinsMap = subjectMinutesByDay.get(dateKey);
      const subjectBreakdown: HeatmapSubjectShare[] = [];
      if (subMinsMap) {
        for (const [subId, subMins] of subMinsMap.entries()) {
          const sub = subId === '__general__' ? undefined : subjectMap.get(subId);
          subjectBreakdown.push({
            code: sub ? sub.code : 'GEN',
            color: sub ? getSubjectColorMeta(sub.color).id : 'slate',
            minutes: subMins,
          });
        }
        subjectBreakdown.sort((a, b) => b.minutes - a.minutes);
      }

      weekCol.push({
        dateKey,
        dayLabel,
        shortDate: formatShortDate(dateKey),
        monthLabel,
        minutes: mins,
        sessionsCount,
        intensity,
        isToday: dateKey === todayKey,
        goalReached: mins >= safeGoal,
        subjectBreakdown,
      });
    }
    columns.push(weekCol);
  }

  return columns;
}

export function buildFocusInsight(sessions: FocusSession[], tasks: StudyTask[]): string {
  const focusSessions = sessions.filter((s) => s.mode === 'focus');
  if (focusSessions.length === 0) {
    return 'Complete a focus session to uncover your strongest study days.';
  }

  const totalsByWeekday = new Map<number, number>();
  const daysSeenByWeekday = new Map<number, Set<string>>();

  for (const s of focusSessions) {
    const [y, m, d] = s.dateKey.split('-').map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    totalsByWeekday.set(wd, (totalsByWeekday.get(wd) ?? 0) + s.durationMinutes);
    const set = daysSeenByWeekday.get(wd) ?? new Set<string>();
    set.add(s.dateKey);
    daysSeenByWeekday.set(wd, set);
  }

  const names = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  let bestWd = 1;
  let bestAvg = -1;
  for (const [wd, total] of totalsByWeekday.entries()) {
    const count = Math.max(1, daysSeenByWeekday.get(wd)?.size ?? 1);
    const avg = total / count;
    if (avg > bestAvg) {
      bestAvg = avg;
      bestWd = wd;
    }
  }

  const completedTasksCount = tasks.filter((t) => t.completed).length;
  return `You focus best on ${names[bestWd]} (avg ${Math.round(bestAvg)} min/day) · ${completedTasksCount} total assignments wrapped up.`;
}

export interface SubjectFocusAllocation {
  subjectId: string;
  name: string;
  code: string;
  color: SubjectColor;
  focusMinutes: number;
  sharePct: number;
}

export function buildSubjectFocusAllocation(
  subjects: Subject[],
  sessions: FocusSession[],
  todayKey: string,
  days: number,
): SubjectFocusAllocation[] {
  const startKey = shiftDateKey(todayKey, -(days - 1));
  const focusSessions = sessions.filter(
    (s) => s.mode === 'focus' && s.dateKey >= startKey && s.dateKey <= todayKey,
  );

  const totalsBySubject = new Map<string, number>();
  for (const session of focusSessions) {
    const key = session.subjectId || '__general__';
    totalsBySubject.set(key, (totalsBySubject.get(key) ?? 0) + session.durationMinutes);
  }

  const grandTotal = Array.from(totalsBySubject.values()).reduce((sum, v) => sum + v, 0);
  if (grandTotal === 0) return [];

  const rows: SubjectFocusAllocation[] = [];
  for (const subject of subjects) {
    const mins = totalsBySubject.get(subject.id) ?? 0;
    if (mins > 0) {
      rows.push({
        subjectId: subject.id,
        name: subject.name,
        code: subject.code,
        color: subject.color,
        focusMinutes: mins,
        sharePct: Math.round((mins / grandTotal) * 100),
      });
    }
  }

  const generalMins = totalsBySubject.get('__general__') ?? 0;
  if (generalMins > 0) {
    rows.push({
      subjectId: '__general__',
      name: 'General Study',
      code: 'GEN',
      color: 'slate',
      focusMinutes: generalMins,
      sharePct: Math.round((generalMins / grandTotal) * 100),
    });
  }

  return rows.sort((a, b) => b.focusMinutes - a.focusMinutes);
}

export interface SessionDayGroup {
  dateKey: string;
  label: string;
  totalMinutes: number;
  focusMinutes: number;
  sessions: FocusSession[];
}

export function groupSessionsByDay(
  sessions: FocusSession[],
  todayKey: string,
): SessionDayGroup[] {
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const sorted = sessions
    .slice()
    .sort((a, b) => b.completedAtIso.localeCompare(a.completedAtIso));

  const map = new Map<string, FocusSession[]>();
  for (const session of sorted) {
    const list = map.get(session.dateKey) ?? [];
    list.push(session);
    map.set(session.dateKey, list);
  }

  const groups: SessionDayGroup[] = [];
  for (const [dateKey, daySessions] of map.entries()) {
    const label =
      dateKey === todayKey
        ? 'Today'
        : dateKey === yesterdayKey
          ? 'Yesterday'
          : formatShortDate(dateKey);
    const totalMinutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const focusMinutes = daySessions
      .filter((s) => s.mode === 'focus')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    groups.push({
      dateKey,
      label,
      totalMinutes,
      focusMinutes,
      sessions: daySessions,
    });
  }

  return groups.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

export interface StreakResult {
  streak: number;
  freezeUsed: boolean;
  freezeAvailable: boolean;
  activeToday: boolean;
}

export function computeStudyStreakWithFreeze(
  tasks: StudyTask[],
  sessions: FocusSession[],
  todayKey: string,
): StreakResult {
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.mode === 'focus') activeDates.add(s.dateKey);
  }
  for (const t of tasks) {
    if (t.completed && t.completedDate) activeDates.add(t.completedDate);
  }

  const activeToday = activeDates.has(todayKey);
  let streak = 0;
  let freezeUsedInWindow = false;
  let freezeApplied = false;

  for (let offset = 0; offset < 90; offset += 1) {
    const dateKey = shiftDateKey(todayKey, -offset);
    if (activeDates.has(dateKey)) {
      streak += 1;
      continue;
    }

    if (offset === 0) {
      // Today hasn't had activity yet; check yesterday cleanly without consuming freeze
      continue;
    }

    // Streak freeze: 1 missed day within the past 7-day window does not break an active streak,
    // as long as the day immediately before it has activity
    const prevDayKey = shiftDateKey(dateKey, -1);
    if (offset <= 6 && !freezeUsedInWindow && activeDates.has(prevDayKey)) {
      freezeUsedInWindow = true;
      freezeApplied = true;
      continue;
    }
    break;
  }

  return {
    streak,
    freezeUsed: freezeApplied,
    freezeAvailable: !freezeUsedInWindow,
    activeToday,
  };
}

export function computeStudyStreak(
  tasks: StudyTask[],
  sessions: FocusSession[],
  todayKey: string,
): number {
  return computeStudyStreakWithFreeze(tasks, sessions, todayKey).streak;
}

export type PlantStageName = 'seed' | 'sprout' | 'leaf' | 'bush' | 'bud' | 'bloom' | 'canopy';

export interface PlantGrowthSummary {
  stage: PlantStageName;
  level: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  targetSessions: number;
  sessionsToday: number;
  label: string;
  caption: string;
}

export function computePlantGrowth(sessions: FocusSession[], todayKey: string): PlantGrowthSummary {
  const sessionsToday = sessions.filter((s) => s.mode === 'focus' && s.dateKey === todayKey).length;
  const targetSessions = 6;
  if (sessionsToday === 0) {
    return {
      stage: 'seed',
      level: 0,
      targetSessions,
      sessionsToday,
      label: 'Seedling',
      caption: '1st focus session plants your seed today',
    };
  }
  if (sessionsToday === 1) {
    return {
      stage: 'sprout',
      level: 1,
      targetSessions,
      sessionsToday,
      label: 'Sprout',
      caption: '1 session today · 5 more to peak canopy',
    };
  }
  if (sessionsToday === 2) {
    return {
      stage: 'leaf',
      level: 2,
      targetSessions,
      sessionsToday,
      label: 'Leafing',
      caption: '2 sessions today · fresh leaves unfurling',
    };
  }
  if (sessionsToday === 3) {
    return {
      stage: 'bush',
      level: 3,
      targetSessions,
      sessionsToday,
      label: 'Branching',
      caption: '3 sessions today · lush side shoots',
    };
  }
  if (sessionsToday === 4) {
    return {
      stage: 'bud',
      level: 4,
      targetSessions,
      sessionsToday,
      label: 'Budding',
      caption: '4 sessions today · flower buds forming',
    };
  }
  if (sessionsToday === 5) {
    return {
      stage: 'bloom',
      level: 5,
      targetSessions,
      sessionsToday,
      label: 'Full Bloom',
      caption: '5 sessions today · vivid blossoms open',
    };
  }
  return {
    stage: 'canopy',
    level: 6,
    targetSessions,
    sessionsToday,
    label: 'Radiant Canopy',
    caption: `${sessionsToday} sessions today · thriving twin blooms`,
  };
}

export interface StudyBadge {
  id: BadgeId;
  label: string;
  description: string;
  earned: boolean;
  progressLabel: string;
}

export function computeStudyBadges(
  tasks: StudyTask[],
  sessions: FocusSession[],
  prefs: UserPreferences,
  todayKey: string,
): StudyBadge[] {
  const focusSessions = sessions.filter((s) => s.mode === 'focus');
  const totalFocusSessions = focusSessions.length;
  const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const { streak } = computeStudyStreakWithFreeze(tasks, sessions, todayKey);
  const daily = calculateDailyProgress(tasks, sessions, prefs, todayKey);

  return [
    {
      id: 'first_session',
      label: 'First Session',
      description: 'Complete your first focus interval',
      earned: totalFocusSessions >= 1,
      progressLabel: `${Math.min(1, totalFocusSessions)}/1`,
    },
    {
      id: 'five_sessions',
      label: 'Study Rhythm',
      description: 'Log 5 focus sessions',
      earned: totalFocusSessions >= 5,
      progressLabel: `${Math.min(5, totalFocusSessions)}/5`,
    },
    {
      id: 'streak_7',
      label: '7-Day Streak',
      description: 'Study 7 days in a row',
      earned: streak >= 7,
      progressLabel: `${Math.min(7, streak)}/7d`,
    },
    {
      id: 'ten_hours',
      label: '10h Deep Focus',
      description: 'Reach 600 focused minutes total',
      earned: totalFocusMinutes >= 600,
      progressLabel: `${Math.min(600, totalFocusMinutes)}/600m`,
    },
    {
      id: 'all_tasks_today',
      label: 'Daily Sweep',
      description: 'Hit your daily task goal',
      earned: daily.tasksCompletedToday >= daily.dailyTaskGoal,
      progressLabel: `${Math.min(daily.dailyTaskGoal, daily.tasksCompletedToday)}/${daily.dailyTaskGoal}`,
    },
  ];
}

export interface XpSummary {
  totalXp: number;
  levelNumber: number;
  title: 'Freshman' | 'Sophomore' | 'Scholar' | "Dean's List";
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export function computeXpSummary(tasks: StudyTask[], sessions: FocusSession[]): XpSummary {
  const focusMins = sessions
    .filter((s) => s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const completedCount = tasks.filter((t) => t.completed).length;
  const totalXp = focusMins * 5 + completedCount * 40;

  if (totalXp < 400) {
    return {
      totalXp,
      levelNumber: 1,
      title: 'Freshman',
      currentLevelXp: totalXp,
      nextLevelXp: 400,
      progressPct: Math.min(100, Math.round((totalXp / 400) * 100)),
    };
  }
  if (totalXp < 1000) {
    return {
      totalXp,
      levelNumber: 2,
      title: 'Sophomore',
      currentLevelXp: totalXp - 400,
      nextLevelXp: 600,
      progressPct: Math.min(100, Math.round(((totalXp - 400) / 600) * 100)),
    };
  }
  if (totalXp < 2000) {
    return {
      totalXp,
      levelNumber: 3,
      title: 'Scholar',
      currentLevelXp: totalXp - 1000,
      nextLevelXp: 1000,
      progressPct: Math.min(100, Math.round(((totalXp - 1000) / 1000) * 100)),
    };
  }
  return {
    totalXp,
    levelNumber: 4,
    title: "Dean's List",
    currentLevelXp: totalXp - 2000,
    nextLevelXp: 1000,
    progressPct: 100,
  };
}

export interface ExamCountdownItem {
  exam: ExamItem;
  daysUntil: number;
  countdownLabel: string;
  subject?: Subject;
}

export function buildExamCountdowns(
  exams: ExamItem[],
  subjects: Subject[],
  todayKey: string,
): ExamCountdownItem[] {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  return exams
    .filter((ex) => ex.examDate >= todayKey)
    .slice()
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .map((exam) => {
      const daysUntil = diffDaysBetween(todayKey, exam.examDate);
      const subject = exam.subjectId ? subjectMap.get(exam.subjectId) : undefined;
      const countdownLabel =
        daysUntil === 0
          ? 'Today'
          : daysUntil === 1
            ? 'in 1 day'
            : `in ${daysUntil} days`;
      return { exam, daysUntil, countdownLabel, subject };
    });
}

export interface QuickAddParseResult {
  title: string;
  deadline: string;
  estimatedMinutes: number;
  subjectId?: string;
  priority?: TaskPriority;
}

const WEEKDAY_MAP: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function parseQuickAddInput(
  raw: string,
  subjects: Subject[],
  todayKey: string,
): QuickAddParseResult {
  let working = raw.trim();
  let deadline = todayKey;
  let estimatedMinutes = 30;
  let priority: TaskPriority | undefined;
  let subjectId: string | undefined;

  // 1. Duration (e.g. "45m", "45 min", "1h", "1.5h")
  const hourMatch = working.match(/\b(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  if (hourMatch) {
    estimatedMinutes = Math.min(600, Math.max(5, Math.round(Number(hourMatch[1]) * 60)));
    working = working.replace(hourMatch[0], ' ');
  } else {
    const minMatch = working.match(/\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
    if (minMatch) {
      estimatedMinutes = Math.min(600, Math.max(5, Math.round(Number(minMatch[1]))));
      working = working.replace(minMatch[0], ' ');
    }
  }

  // 2. Priority (!high, !med, !medium, !low)
  const prioMatch = working.match(/(?:^|\s)!(high|medium|med|low)\b/i);
  if (prioMatch) {
    const p = prioMatch[1].toLowerCase();
    priority = p === 'high' ? 'high' : p === 'low' ? 'low' : 'medium';
    working = working.replace(prioMatch[0], ' ');
  }

  // 3. Subject code match (e.g. "CS301" or "#CS301")
  for (const sub of subjects) {
    const escaped = sub.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|\\s)#?${escaped}(?=\\s|$)`, 'i');
    if (regex.test(working)) {
      subjectId = sub.id;
      working = working.replace(regex, ' ');
      break;
    }
  }

  // 4. Relative / weekday / Month Day dates
  const todayMatch = working.match(/\b(today|tomorrow|tmrw)\b/i);
  if (todayMatch) {
    const word = todayMatch[1].toLowerCase();
    deadline = word === 'today' ? todayKey : shiftDateKey(todayKey, 1);
    working = working.replace(todayMatch[0], ' ');
  } else {
    const monthDayMatch = working.match(
      /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i,
    );
    if (monthDayMatch) {
      const mNum = MONTH_MAP[monthDayMatch[1].toLowerCase()];
      const dNum = Number(monthDayMatch[2]);
      if (mNum && dNum >= 1 && dNum <= 31) {
        const [todayYear] = todayKey.split('-').map(Number);
        const candidate = `${todayYear}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
        deadline = candidate < shiftDateKey(todayKey, -30)
          ? `${todayYear + 1}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`
          : candidate;
        working = working.replace(monthDayMatch[0], ' ');
      }
    } else {
      const wdMatch = working.match(
        /\b(?:on\s+)?(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)\b/i,
      );
      if (wdMatch) {
        const targetWd = WEEKDAY_MAP[wdMatch[1].toLowerCase()];
        if (targetWd !== undefined) {
          const [y, m, d] = todayKey.split('-').map(Number);
          const currentWd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
          let diff = (targetWd - currentWd + 7) % 7;
          if (diff === 0) diff = 7; // next Friday if today is Friday
          deadline = shiftDateKey(todayKey, diff);
          working = working.replace(wdMatch[0], ' ');
        }
      }
    }
  }

  const cleanTitle = working.replace(/\s+/g, ' ').trim();
  return {
    title: cleanTitle || raw.trim(),
    deadline,
    estimatedMinutes,
    subjectId,
    priority,
  };
}

export function validateTaskInput(input: {
  title: string;
  subjectId: string;
  deadline: string;
  estimatedMinutes: number;
  notes?: string;
}): { valid: true } | { valid: false; error: string } {
  const title = input.title.trim();
  if (!title) {
    return { valid: false, error: 'Task title is required.' };
  }
  if (title.length > 160) {
    return { valid: false, error: 'Task title must be 160 characters or fewer.' };
  }
  if (!input.subjectId.trim()) {
    return { valid: false, error: 'Please select a subject.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.deadline)) {
    return { valid: false, error: 'Please enter a valid deadline date.' };
  }
  if (!Number.isFinite(input.estimatedMinutes) || input.estimatedMinutes < 5 || input.estimatedMinutes > 600) {
    return { valid: false, error: 'Estimated time must be between 5 and 600 minutes.' };
  }
  if (input.notes && input.notes.length > 500) {
    return { valid: false, error: 'Notes must be 500 characters or fewer.' };
  }
  return { valid: true };
}

export function validateSubjectInput(input: {
  name: string;
  code: string;
  weeklyTargetMinutes: number;
}): { valid: true } | { valid: false; error: string } {
  const name = input.name.trim();
  const code = input.code.trim();
  if (!name) {
    return { valid: false, error: 'Subject name is required.' };
  }
  if (name.length > 80) {
    return { valid: false, error: 'Subject name must be 80 characters or fewer.' };
  }
  if (!code) {
    return { valid: false, error: 'Course code is required.' };
  }
  if (code.length > 16) {
    return { valid: false, error: 'Course code must be 16 characters or fewer.' };
  }
  if (
    !Number.isFinite(input.weeklyTargetMinutes) ||
    input.weeklyTargetMinutes < 30 ||
    input.weeklyTargetMinutes > 2400
  ) {
    return { valid: false, error: 'Weekly focus target must be between 30 and 2400 minutes.' };
  }
  return { valid: true };
}

export function validateWorkspaceImport(
  raw: unknown,
): { valid: true; state: StudyWorkspaceState } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.subjects) || !Array.isArray(obj.tasks) || !Array.isArray(obj.sessions)) {
    return { valid: false, error: 'Backup file is missing subjects, tasks, or sessions.' };
  }

  const rawPrefs = (obj.preferences && typeof obj.preferences === 'object'
    ? obj.preferences
    : {}) as Record<string, unknown>;

  const theme: AppearanceThemeSetting = normalizeThemeSetting(rawPrefs.theme);
  const lastLightNormalized = normalizeThemeSetting(rawPrefs.lastLightTheme);
  const lastDarkNormalized = normalizeThemeSetting(rawPrefs.lastDarkTheme);

  const preferences: UserPreferences = {
    displayName:
      typeof rawPrefs.displayName === 'string' && rawPrefs.displayName.trim()
        ? rawPrefs.displayName.trim().slice(0, 80)
        : DEFAULT_PREFERENCES.displayName,
    theme,
    lastLightTheme:
      lastLightNormalized === 'paper' ||
      lastLightNormalized === 'sage' ||
      lastLightNormalized === 'latte' ||
      lastLightNormalized === 'ocean' ||
      lastLightNormalized === 'tangerine' ||
      lastLightNormalized === 'cerise' ||
      lastLightNormalized === 'contrast-light'
        ? lastLightNormalized
        : DEFAULT_PREFERENCES.lastLightTheme,
    lastDarkTheme:
      lastDarkNormalized === 'midnight' ||
      lastDarkNormalized === 'aurora' ||
      lastDarkNormalized === 'espresso' ||
      lastDarkNormalized === 'contrast-dark'
        ? lastDarkNormalized
        : DEFAULT_PREFERENCES.lastDarkTheme,
    density: rawPrefs.density === 'compact' ? 'compact' : 'comfortable',
    motionPref:
      rawPrefs.motionPref === 'reduced' || rawPrefs.motionPref === 'full'
        ? rawPrefs.motionPref
        : 'system',
    textSize: rawPrefs.textSize === 'large' ? 'large' : 'normal',
    ambientSound:
      rawPrefs.ambientSound === 'rain' ||
      rawPrefs.ambientSound === 'cafe' ||
      rawPrefs.ambientSound === 'whitenoise'
        ? rawPrefs.ambientSound
        : 'off',
    completionChime: typeof rawPrefs.completionChime === 'boolean' ? rawPrefs.completionChime : false,
    gamificationEnabled:
      typeof rawPrefs.gamificationEnabled === 'boolean' ? rawPrefs.gamificationEnabled : true,
    dailyTaskGoal: Math.min(30, Math.max(1, Math.round(Number(rawPrefs.dailyTaskGoal) || DEFAULT_PREFERENCES.dailyTaskGoal))),
    dailyFocusMinutesGoal: Math.min(720, Math.max(15, Math.round(Number(rawPrefs.dailyFocusMinutesGoal) || DEFAULT_PREFERENCES.dailyFocusMinutesGoal))),
    focusDurationMinutes: Math.min(120, Math.max(5, Math.round(Number(rawPrefs.focusDurationMinutes) || DEFAULT_PREFERENCES.focusDurationMinutes))),
    breakDurationMinutes: Math.min(45, Math.max(1, Math.round(Number(rawPrefs.breakDurationMinutes) || DEFAULT_PREFERENCES.breakDurationMinutes))),
    longBreakDurationMinutes: Math.min(60, Math.max(5, Math.round(Number(rawPrefs.longBreakDurationMinutes) || DEFAULT_PREFERENCES.longBreakDurationMinutes))),
    sessionsBeforeLongBreak: Math.min(8, Math.max(2, Math.round(Number(rawPrefs.sessionsBeforeLongBreak) || DEFAULT_PREFERENCES.sessionsBeforeLongBreak))),
  };

  const validColors = new Set<SubjectColor>([
    'cobalt',
    'sky',
    'berry',
    'coral',
    'cyan',
    'slate',
    'bronze',
    'teal',
    'indigo',
    'violet',
    'fuchsia',
    'rosewood',
    'emerald',
    'amber',
    'rose',
  ]);

  const isSafeId = (val: unknown): val is string =>
    typeof val === 'string' && /^[a-zA-Z0-9_\-]{1,128}$/.test(val);

  if (obj.subjects.length > 50 || obj.tasks.length > 500 || obj.sessions.length > 1000) {
    return { valid: false, error: 'Backup file exceeds supported workspace item limits.' };
  }

  const subjects: Subject[] = [];
  const seenSubjectIds = new Set<string>();
  for (const item of obj.subjects) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (
      !isSafeId(s.id) ||
      typeof s.name !== 'string' ||
      !s.name.trim() ||
      typeof s.code !== 'string' ||
      !s.code.trim()
    ) {
      return { valid: false, error: 'One or more subjects in the backup are malformed.' };
    }
    if (seenSubjectIds.has(s.id)) continue;
    seenSubjectIds.add(s.id);
    const rawColor = validColors.has(s.color as SubjectColor) ? (s.color as SubjectColor) : 'cobalt';
    const color = getSubjectColorMeta(rawColor).id;
    subjects.push({
      id: s.id,
      name: s.name.trim().slice(0, 80),
      code: s.code.trim().toUpperCase().slice(0, 16),
      color,
      icon: inferSubjectIcon({ icon: s.icon as SubjectIcon, code: s.code }),
      weeklyTargetMinutes: Math.min(2400, Math.max(30, Math.round(Number(s.weeklyTargetMinutes) || 120))),
      createdAtIso: typeof s.createdAtIso === 'string' ? s.createdAtIso : new Date().toISOString(),
    });
  }

  const tasks: StudyTask[] = [];
  const seenTaskIds = new Set<string>();
  for (const item of obj.tasks) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    if (
      !isSafeId(t.id) ||
      typeof t.title !== 'string' ||
      !t.title.trim() ||
      !isSafeId(t.subjectId) ||
      !seenSubjectIds.has(t.subjectId)
    ) {
      return { valid: false, error: 'One or more tasks in the backup are malformed or reference an unknown subject.' };
    }
    if (seenTaskIds.has(t.id)) continue;
    seenTaskIds.add(t.id);
    const priority: TaskPriority =
      t.priority === 'high' || t.priority === 'medium' || t.priority === 'low' ? t.priority : 'medium';
    const deadline = typeof t.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)
      ? t.deadline
      : getLocalDateKey();
    const completed = Boolean(t.completed);
    const completedDate =
      completed && typeof t.completedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.completedDate)
        ? t.completedDate
        : '';

    tasks.push({
      id: t.id,
      title: t.title.trim().slice(0, 160),
      subjectId: t.subjectId,
      priority,
      deadline,
      completed,
      completedDate,
      estimatedMinutes: Math.min(600, Math.max(5, Math.round(Number(t.estimatedMinutes) || 30))),
      notes: typeof t.notes === 'string' ? t.notes.slice(0, 500) : '',
      createdAtIso: typeof t.createdAtIso === 'string' ? t.createdAtIso : new Date().toISOString(),
    });
  }

  const sessions: FocusSession[] = [];
  const seenSessionIds = new Set<string>();
  for (const item of obj.sessions) {
    if (!item || typeof item !== 'object') continue;
    const fs = item as Record<string, unknown>;
    if (!isSafeId(fs.id)) {
      return { valid: false, error: 'One or more sessions in the backup are malformed.' };
    }
    if (seenSessionIds.has(fs.id)) continue;
    seenSessionIds.add(fs.id);
    const mode: TimerMode =
      fs.mode === 'break' || fs.mode === 'longBreak' || fs.mode === 'focus' ? fs.mode : 'focus';
    const dateKey =
      typeof fs.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fs.dateKey)
        ? fs.dateKey
        : getLocalDateKey();

    const safeSubjectId =
      isSafeId(fs.subjectId) && seenSubjectIds.has(fs.subjectId) ? fs.subjectId : '';
    const safeTaskId =
      isSafeId(fs.taskId) && seenTaskIds.has(fs.taskId) ? fs.taskId : '';

    sessions.push({
      id: fs.id,
      subjectId: safeSubjectId,
      taskId: safeTaskId,
      mode,
      durationMinutes: Math.min(180, Math.max(1, Math.round(Number(fs.durationMinutes) || 25))),
      dateKey,
      completedAtIso: typeof fs.completedAtIso === 'string' ? fs.completedAtIso : new Date().toISOString(),
    });
  }

  const exams: ExamItem[] = [];
  const seenExamIds = new Set<string>();
  if (Array.isArray(obj.exams)) {
    for (const item of obj.exams.slice(0, 100)) {
      if (!item || typeof item !== 'object') continue;
      const ex = item as Record<string, unknown>;
      if (!isSafeId(ex.id) || typeof ex.title !== 'string' || !ex.title.trim()) continue;
      if (typeof ex.examDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ex.examDate)) continue;
      if (seenExamIds.has(ex.id)) continue;
      seenExamIds.add(ex.id);
      const safeExamSubId =
        isSafeId(ex.subjectId) && seenSubjectIds.has(ex.subjectId) ? ex.subjectId : '';
      exams.push({
        id: ex.id,
        title: ex.title.trim().slice(0, 120),
        subjectId: safeExamSubId,
        examDate: ex.examDate,
        createdAtIso: typeof ex.createdAtIso === 'string' ? ex.createdAtIso : new Date().toISOString(),
      });
    }
  }

  return {
    valid: true,
    state: { preferences, subjects, tasks, sessions, exams },
  };
}

export function createEmptyWorkspace(preferences: UserPreferences = DEFAULT_PREFERENCES): StudyWorkspaceState {
  return {
    preferences: { ...preferences },
    subjects: [],
    tasks: [],
    sessions: [],
    exams: [],
  };
}

export function createDefaultSeedData(todayKey: string = getLocalDateKey()): StudyWorkspaceState {
  const yesterday = shiftDateKey(todayKey, -1);
  const twoDaysAgo = shiftDateKey(todayKey, -2);
  const threeDaysAgo = shiftDateKey(todayKey, -3);
  const fourDaysAgo = shiftDateKey(todayKey, -4);
  const fiveDaysAgo = shiftDateKey(todayKey, -5);
  const sixDaysAgo = shiftDateKey(todayKey, -6);

  const tomorrow = shiftDateKey(todayKey, 1);
  const inTwoDays = shiftDateKey(todayKey, 2);
  const inFourDays = shiftDateKey(todayKey, 4);
  const inSixDays = shiftDateKey(todayKey, 6);
  const inElevenDays = shiftDateKey(todayKey, 11);

  const subjects: Subject[] = [
    {
      id: 'sub_cs301',
      name: 'Algorithms & Data Structures',
      code: 'CS301',
      color: 'cobalt',
      icon: 'code',
      weeklyTargetMinutes: 240,
      createdAtIso: `${sixDaysAgo}T09:00:00.000Z`,
    },
    {
      id: 'sub_math204',
      name: 'Linear Algebra',
      code: 'MATH204',
      color: 'teal',
      icon: 'sigma',
      weeklyTargetMinutes: 180,
      createdAtIso: `${sixDaysAgo}T09:05:00.000Z`,
    },
    {
      id: 'sub_psyc112',
      name: 'Cognitive Psychology',
      code: 'PSYC112',
      color: 'sky',
      icon: 'brain',
      weeklyTargetMinutes: 150,
      createdAtIso: `${sixDaysAgo}T09:10:00.000Z`,
    },
    {
      id: 'sub_hist210',
      name: 'Modern European History',
      code: 'HIST210',
      color: 'berry',
      icon: 'landmark',
      weeklyTargetMinutes: 120,
      createdAtIso: `${sixDaysAgo}T09:15:00.000Z`,
    },
  ];

  const tasks: StudyTask[] = [
    {
      id: 'task_1',
      title: 'Implement Dijkstra shortest-path lab tests',
      subjectId: 'sub_cs301',
      priority: 'high',
      deadline: todayKey,
      completed: false,
      completedDate: '',
      estimatedMinutes: 60,
      notes: 'Cover edge cases for disconnected nodes and weighted cycles.',
      createdAtIso: `${twoDaysAgo}T10:00:00.000Z`,
    },
    {
      id: 'task_2',
      title: 'Eigenvalues & diagonalization problem set 4',
      subjectId: 'sub_math204',
      priority: 'high',
      deadline: tomorrow,
      completed: false,
      completedDate: '',
      estimatedMinutes: 50,
      notes: 'Focus on symmetric matrices and orthogonal eigenvectors.',
      createdAtIso: `${twoDaysAgo}T14:00:00.000Z`,
    },
    {
      id: 'task_3',
      title: 'Annotate working memory seminar reading',
      subjectId: 'sub_psyc112',
      priority: 'medium',
      deadline: yesterday,
      completed: false,
      completedDate: '',
      estimatedMinutes: 35,
      notes: 'Summarize Baddeley model updates for Thursday discussion.',
      createdAtIso: `${fourDaysAgo}T11:00:00.000Z`,
    },
    {
      id: 'task_4',
      title: 'Draft primary source outline for 1919 treaty essay',
      subjectId: 'sub_hist210',
      priority: 'medium',
      deadline: inTwoDays,
      completed: false,
      completedDate: '',
      estimatedMinutes: 45,
      notes: 'Include three archival dispatches from seminar packet.',
      createdAtIso: `${yesterday}T16:00:00.000Z`,
    },
    {
      id: 'task_5',
      title: 'Review dynamic programming memoization notes',
      subjectId: 'sub_cs301',
      priority: 'low',
      deadline: inFourDays,
      completed: false,
      completedDate: '',
      estimatedMinutes: 30,
      notes: 'Re-read knapsack state transition examples.',
      createdAtIso: `${yesterday}T18:00:00.000Z`,
    },
    {
      id: 'task_6',
      title: 'Practice Gram-Schmidt orthogonalization proofs',
      subjectId: 'sub_math204',
      priority: 'medium',
      deadline: todayKey,
      completed: true,
      completedDate: todayKey,
      estimatedMinutes: 40,
      notes: 'Completed all 5 proof exercises cleanly.',
      createdAtIso: `${threeDaysAgo}T09:00:00.000Z`,
    },
    {
      id: 'task_7',
      title: 'Complete cognitive bias flashcards deck',
      subjectId: 'sub_psyc112',
      priority: 'low',
      deadline: todayKey,
      completed: true,
      completedDate: todayKey,
      estimatedMinutes: 25,
      notes: 'Reviewed 32 cards.',
      createdAtIso: `${threeDaysAgo}T15:00:00.000Z`,
    },
    {
      id: 'task_8',
      title: 'Submit binary heap complexity worksheet',
      subjectId: 'sub_cs301',
      priority: 'high',
      deadline: inSixDays,
      completed: true,
      completedDate: yesterday,
      estimatedMinutes: 45,
      notes: 'Uploaded PDF before midnight.',
      createdAtIso: `${fiveDaysAgo}T12:00:00.000Z`,
    },
  ];

  // Historical focus sessions >15 days back populate the 12-week heatmap cleanly
  const archiveOffsets = [
    { daysBack: 17, subjectId: 'sub_cs301', duration: 50 },
    { daysBack: 19, subjectId: 'sub_math204', duration: 25 },
    { daysBack: 22, subjectId: 'sub_psyc112', duration: 50 },
    { daysBack: 24, subjectId: 'sub_cs301', duration: 75 },
    { daysBack: 29, subjectId: 'sub_hist210', duration: 25 },
    { daysBack: 31, subjectId: 'sub_math204', duration: 50 },
    { daysBack: 35, subjectId: 'sub_cs301', duration: 100 },
    { daysBack: 38, subjectId: 'sub_psyc112', duration: 25 },
    { daysBack: 43, subjectId: 'sub_math204', duration: 75 },
    { daysBack: 48, subjectId: 'sub_cs301', duration: 50 },
    { daysBack: 54, subjectId: 'sub_hist210', duration: 25 },
    { daysBack: 61, subjectId: 'sub_cs301', duration: 50 },
    { daysBack: 70, subjectId: 'sub_math204', duration: 25 },
  ];

  const sessions: FocusSession[] = [
    {
      id: 'sess_1',
      subjectId: 'sub_math204',
      taskId: 'task_6',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: todayKey,
      completedAtIso: `${todayKey}T08:05:00.000Z`,
    },
    {
      id: 'sess_2',
      subjectId: 'sub_psyc112',
      taskId: 'task_7',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: todayKey,
      completedAtIso: `${todayKey}T08:40:00.000Z`,
    },
    {
      id: 'sess_3',
      subjectId: 'sub_cs301',
      taskId: 'task_8',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: yesterday,
      completedAtIso: `${yesterday}T14:25:00.000Z`,
    },
    {
      id: 'sess_4',
      subjectId: 'sub_cs301',
      taskId: 'task_8',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: yesterday,
      completedAtIso: `${yesterday}T15:00:00.000Z`,
    },
    {
      id: 'sess_5',
      subjectId: 'sub_hist210',
      taskId: 'task_4',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: twoDaysAgo,
      completedAtIso: `${twoDaysAgo}T16:30:00.000Z`,
    },
    {
      id: 'sess_6',
      subjectId: 'sub_math204',
      taskId: 'task_2',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: threeDaysAgo,
      completedAtIso: `${threeDaysAgo}T11:25:00.000Z`,
    },
    {
      id: 'sess_7',
      subjectId: 'sub_cs301',
      taskId: 'task_1',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: fourDaysAgo,
      completedAtIso: `${fourDaysAgo}T17:15:00.000Z`,
    },
    {
      id: 'sess_8',
      subjectId: 'sub_math204',
      taskId: '',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: fiveDaysAgo,
      completedAtIso: `${fiveDaysAgo}T10:15:00.000Z`,
    },
    {
      id: 'sess_9',
      subjectId: 'sub_cs301',
      taskId: '',
      mode: 'focus',
      durationMinutes: 25,
      dateKey: sixDaysAgo,
      completedAtIso: `${sixDaysAgo}T15:45:00.000Z`,
    },
    ...archiveOffsets.map((item, idx) => {
      const dk = shiftDateKey(todayKey, -item.daysBack);
      return {
        id: `sess_hist_${idx + 1}`,
        subjectId: item.subjectId,
        taskId: '',
        mode: 'focus' as const,
        durationMinutes: item.duration,
        dateKey: dk,
        completedAtIso: `${dk}T15:00:00.000Z`,
      };
    }),
  ];

  const exams: ExamItem[] = [
    {
      id: 'exam_math204_mid',
      title: 'MATH204 Midterm Exam',
      subjectId: 'sub_math204',
      examDate: inSixDays,
      createdAtIso: `${sixDaysAgo}T09:20:00.000Z`,
    },
    {
      id: 'exam_cs301_quiz',
      title: 'CS301 Graph Algorithms Quiz',
      subjectId: 'sub_cs301',
      examDate: inElevenDays,
      createdAtIso: `${sixDaysAgo}T09:25:00.000Z`,
    },
  ];

  return {
    preferences: { ...DEFAULT_PREFERENCES },
    subjects,
    tasks,
    sessions,
    exams,
  };
}
