import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Flame,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  ExamItem,
  FocusSession,
  NavSection,
  ResolvedThemeId,
  StudyTask,
  Subject,
  UserPreferences,
} from '../types/study';
import {
  buildExamCountdowns,
  buildFocusHeatmap,
  buildUpcomingWeekStrip,
  calculateDailyProgress,
  computePlantGrowth,
  computeStudyBadges,
  computeStudyStreakWithFreeze,
  computeSubjectStats,
  computeXpSummary,
  formatConsistentTaskDate,
  formatGreeting,
  formatHeroEncouragement,
  formatReadableDate,
  formatShortDate,
  getSubjectColorMeta,
  getUpcomingDeadlines,
  groupStudyQueue,
  inferSubjectIcon,
} from '../utils/studyLogic';
import {
  ConfettiBurst,
  CountUpNumber,
  EmptyStateIllustration,
  GrowPlantIllustration,
  OceanWaveDivider,
  ProgressRing,
  SubjectGlyph,
} from './Illustrations';
import { MiniHexHeatmap } from './HexHeatmap';

interface DashboardViewProps {
  todayKey: string;
  resolvedTheme: ResolvedThemeId;
  preferences: UserPreferences;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: FocusSession[];
  exams: ExamItem[];
  onToggleTask: (taskId: string) => void;
  onNavigate: (section: NavSection) => void;
  onOpenTasksForDate: (dateKey: string) => void;
  onOpenNewTask: () => void;
  onStartFocusForSubject: (subjectId: string, taskId?: string) => void;
  onCreateExam: (input: { title: string; subjectId: string; examDate: string }) => void;
  onDeleteExam: (examId: string) => void;
  onLoadSampleData: () => void;
}

export function DashboardView({
  todayKey,
  resolvedTheme,
  preferences,
  subjects,
  tasks,
  sessions,
  exams,
  onToggleTask,
  onNavigate,
  onOpenTasksForDate,
  onOpenNewTask,
  onStartFocusForSubject,
  onCreateExam,
  onDeleteExam,
  onLoadSampleData,
}: DashboardViewProps) {
  const currentHour = new Date().getHours();
  const greeting = formatGreeting(currentHour, preferences.displayName);
  const readableDate = formatReadableDate(todayKey);

  const daily = calculateDailyProgress(tasks, sessions, preferences, todayKey);
  const heroEncouragement = formatHeroEncouragement(daily);
  const subjectStats = computeSubjectStats(subjects, tasks, sessions, todayKey);
  const groupedQueue = groupStudyQueue(tasks, todayKey);
  const orderedPending = getUpcomingDeadlines(tasks, todayKey);
  const nextUpTask = orderedPending[0] ?? null;

  const weekStrip = buildUpcomingWeekStrip(tasks, todayKey);
  const streakInfo = computeStudyStreakWithFreeze(tasks, sessions, todayKey);
  const plant = computePlantGrowth(sessions, todayKey);
  const badges = computeStudyBadges(tasks, sessions, preferences, todayKey);
  const xpSummary = computeXpSummary(tasks, sessions);
  const examCountdowns = buildExamCountdowns(exams, subjects, todayKey);
  const miniHeatmap = buildFocusHeatmap(
    sessions,
    todayKey,
    6,
    preferences.dailyFocusMinutesGoal,
    subjects,
  );

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const attentionSubjects = subjectStats.filter((s) => s.needsAttention);
  const displayedSubjects =
    attentionSubjects.length > 0 ? attentionSubjects.slice(0, 4) : subjectStats.slice(0, 4);

  const isCompletelyEmpty = subjects.length === 0 && tasks.length === 0 && sessions.length === 0;

  // Trigger daily goal confetti once per day
  const [celebrateToday, setCelebrateToday] = useState(false);
  useEffect(() => {
    if (!daily.dailyGoalReached) return;
    try {
      const storageKey = `studyos_confetti_${todayKey}`;
      if (!localStorage.getItem(storageKey)) {
        localStorage.setItem(storageKey, '1');
        setCelebrateToday(true);
      }
    } catch {
      setCelebrateToday(true);
    }
  }, [daily.dailyGoalReached, todayKey]);

  // Trigger one-time flame flicker when streak increments during session
  const [prevStreak, setPrevStreak] = useState(streakInfo.streak);
  const [flameFlicker, setFlameFlicker] = useState(false);
  useEffect(() => {
    if (streakInfo.streak > prevStreak) {
      setFlameFlicker(true);
      const timer = window.setTimeout(() => setFlameFlicker(false), 650);
      setPrevStreak(streakInfo.streak);
      return () => window.clearTimeout(timer);
    }
    setPrevStreak(streakInfo.streak);
  }, [streakInfo.streak, prevStreak]);

  // Quick Add Exam inline drawer
  const [examFormOpen, setExamFormOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examSubjectId, setExamSubjectId] = useState(subjects[0]?.id ?? '');
  const [examDate, setExamDate] = useState(todayKey);
  const [examError, setExamError] = useState('');

  const handleAddExamSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = examTitle.trim();
    if (!trimmed) {
      setExamError('Enter an exam name (e.g. Midterm Exam).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      setExamError('Choose a valid exam date.');
      return;
    }
    onCreateExam({ title: trimmed, subjectId: examSubjectId, examDate });
    setExamTitle('');
    setExamError('');
    setExamFormOpen(false);
  };

  const queueSections: {
    id: string;
    label: string;
    colorVar: string;
    items: StudyTask[];
  }[] = [
    {
      id: 'overdue',
      label: 'Overdue',
      colorVar: 'var(--danger)',
      items: groupedQueue.overdue,
    },
    {
      id: 'today',
      label: 'Today',
      colorVar: 'var(--warning)',
      items: groupedQueue.today,
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      colorVar: 'var(--muted)',
      items: groupedQueue.upcoming.slice(0, 4),
    },
  ].filter((sec) => sec.items.length > 0);

  const nextUpSubject = nextUpTask ? subjectMap.get(nextUpTask.subjectId) : undefined;
  const nextUpColor = getSubjectColorMeta(nextUpSubject?.color);

  return (
    <div className="space-y-6 relative">
      {/* Today Hero Band */}
      <section
        aria-label="Today overview"
        className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 hc-border anim-stagger-item"
        style={{
          boxShadow: 'var(--elev-1)',
          ['--stagger-i' as string]: 0,
        }}
      >
        {resolvedTheme === 'paper' && (
          <div aria-hidden="true" className="paper-dot-header absolute inset-0 opacity-45 pointer-events-none" />
        )}
        {resolvedTheme === 'tangerine' && <div aria-hidden="true" className="tangerine-hero-arc" />}
        {resolvedTheme === 'cerise' && <div aria-hidden="true" className="cerise-hero-riso" />}
        {resolvedTheme === 'espresso' && <div aria-hidden="true" className="espresso-hero-aura" />}
        {resolvedTheme === 'aurora' && <div aria-hidden="true" className="aurora-hero-glow" />}

        <div className="relative z-10 space-y-6">
          {/* Greeting + Actions */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--muted)]">
                <span className="tabular-nums">{readableDate}</span>
                {preferences.gamificationEnabled && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--reward)]">
                      <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Lv.{xpSummary.levelNumber} {xpSummary.title} · {xpSummary.totalXp} XP
                      </span>
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--text)]">
                {greeting}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-[var(--muted)]">{heroEncouragement}</p>
                <ConfettiBurst active={celebrateToday} motionPref={preferences.motionPref} />
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('focus')}
                className="min-h-[40px] px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] whitespace-nowrap flex items-center gap-2 study-btn-press"
              >
                <Clock className="w-4 h-4" />
                <span>Timer</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewTask}
                disabled={subjects.length === 0}
                title={subjects.length === 0 ? 'Add a subject first to create tasks' : undefined}
                className="min-h-[40px] px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-[var(--on-primary)] whitespace-nowrap flex items-center gap-2 study-btn-press"
              >
                <Plus className="w-4 h-4" />
                <span>New Task</span>
              </button>
            </div>
          </div>

          {resolvedTheme === 'ocean' && <OceanWaveDivider />}

          {!isCompletelyEmpty && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch pt-1">
              {/* Two Progress Rings + Plant + Streak */}
              <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Ring 1: Tasks */}
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-center gap-3 hc-border">
                  <ProgressRing
                    pct={daily.taskProgressPct}
                    size={80}
                    colorVar="var(--primary)"
                    centerLabel={`${daily.tasksCompletedToday}/${daily.dailyTaskGoal}`}
                    centerSublabel="tasks"
                    ariaLabel={`Daily tasks goal: ${daily.tasksCompletedToday} of ${daily.dailyTaskGoal} completed (${daily.taskProgressPct}%)`}
                    motionPref={preferences.motionPref}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-[var(--muted)]">Tasks today</p>
                    <p className="font-mono text-lg font-bold tabular-nums text-[var(--text)]">
                      <CountUpNumber
                        value={daily.taskProgressPct}
                        suffix="%"
                        motionPref={preferences.motionPref}
                      />
                    </p>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      {daily.pendingCount} pending
                    </p>
                  </div>
                </div>

                {/* Ring 2: Focus Minutes */}
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-center gap-3 hc-border">
                  <ProgressRing
                    pct={daily.focusProgressPct}
                    size={80}
                    colorVar="var(--reward)"
                    centerLabel={`${daily.focusMinutesToday}m`}
                    centerSublabel={`/${daily.dailyFocusMinutesGoal}m`}
                    ariaLabel={`Daily focus goal: ${daily.focusMinutesToday} of ${daily.dailyFocusMinutesGoal} minutes (${daily.focusProgressPct}%)`}
                    motionPref={preferences.motionPref}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-[var(--muted)]">Focus today</p>
                    <p className="font-mono text-lg font-bold tabular-nums text-[var(--text)]">
                      <CountUpNumber
                        value={daily.focusProgressPct}
                        suffix="%"
                        motionPref={preferences.motionPref}
                      />
                    </p>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      {daily.completedFocusSessionsToday}{' '}
                      {daily.completedFocusSessionsToday === 1 ? 'session' : 'sessions'}
                    </p>
                  </div>
                </div>

                {/* Grow-a-Plant & Streak Card */}
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-center gap-3 hc-border">
                  <GrowPlantIllustration stage={plant.stage} className="w-14 h-14 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Flame
                        className={`w-4 h-4 text-[var(--reward)] shrink-0 ${
                          flameFlicker ? 'anim-flame-once' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-sm font-bold tabular-nums text-[var(--text)] whitespace-nowrap">
                        {streakInfo.streak}d streak
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[var(--text)] whitespace-nowrap">
                      {plant.label} · {plant.sessionsToday}/{plant.targetSessions} today
                    </p>
                    <div
                      aria-hidden="true"
                      className="grid grid-cols-6 gap-1 pt-0.5 max-w-[120px]"
                    >
                      {Array.from({ length: plant.targetSessions }).map((_, idx) => {
                        const filled = idx < plant.sessionsToday;
                        return (
                          <span
                            key={idx}
                            className="h-1.5 rounded-full transition-colors"
                            style={{
                              backgroundColor: filled ? 'var(--success)' : 'var(--ring-track)',
                            }}
                          />
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[var(--muted)] flex items-center gap-1 whitespace-nowrap">
                      <ShieldCheck className="w-3 h-3 text-[var(--success)] shrink-0" aria-hidden="true" />
                      <span>
                        {streakInfo.freezeUsed ? 'Freeze active' : 'Freeze ready'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Next Up Urgent Task Card */}
              <div className="xl:col-span-4 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg)] p-4 flex flex-col justify-between gap-3 hc-border">
                {nextUpTask ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--link)]">
                          Next up
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-medium"
                          style={{
                            color:
                              nextUpTask.deadline < todayKey
                                ? 'var(--danger)'
                                : nextUpTask.deadline === todayKey
                                  ? 'var(--warning)'
                                  : 'var(--muted)',
                          }}
                        >
                          {nextUpTask.deadline < todayKey ? (
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{formatConsistentTaskDate(nextUpTask, todayKey).label}</span>
                        </span>
                      </div>

                      <p className="text-base font-display font-semibold text-[var(--text)] line-clamp-2">
                        {nextUpTask.title}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--text)] px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: nextUpColor.tokenVar }}
                            aria-hidden="true"
                          />
                          {nextUpSubject && (
                            <SubjectGlyph icon={inferSubjectIcon(nextUpSubject)} className="w-3.5 h-3.5" />
                          )}
                          {nextUpSubject?.code ?? 'GEN'}
                        </span>
                        <span className="tabular-nums font-mono">{nextUpTask.estimatedMinutes}m est.</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleTask(nextUpTask.id)}
                        className="text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] underline underline-offset-2"
                      >
                        Mark complete
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartFocusForSubject(nextUpTask.subjectId, nextUpTask.id)}
                        aria-label={`Start focus: ${nextUpTask.title}`}
                        className="px-4 py-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] flex items-center gap-1.5 whitespace-nowrap study-btn-press"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start focus</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col justify-between h-full gap-3">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--success)]">
                        Queue clear
                      </span>
                      <p className="text-base font-display font-semibold text-[var(--text)]">
                        All pending assignments wrapped up
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Review flash notes or schedule a 25-minute review session.
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => onNavigate('focus')}
                        className="px-4 py-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)] flex items-center gap-1.5 study-btn-press"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Open Focus Timer</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {isCompletelyEmpty ? (
        <section className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 text-center space-y-4 hc-border">
          <div className="flex justify-center">
            <EmptyStateIllustration variant="subjects" />
          </div>
          <h2 className="text-lg font-display font-semibold text-[var(--text)]">
            Welcome to your fresh StudyOS workspace
          </h2>
          <p className="text-sm text-[var(--muted)] max-w-lg mx-auto">
            Add your courses to start planning deadlines, or load the starter academic workspace to
            explore the Today hero, focus ring, and 12-week heatmap.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] study-btn-press"
            >
              Add First Subject
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-2 study-btn-press"
            >
              <Sparkles className="w-4 h-4 text-[var(--link)]" />
              <span>Load sample data</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Grouped Study Queue (Overdue / Today / Upcoming) */}
          <section
            className="lg:col-span-7 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] hc-border anim-stagger-item"
            style={{ ['--stagger-i' as string]: 1 }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <div>
                <h2 className="text-base font-display font-semibold text-[var(--text)]">
                  Study Queue
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Grouped by overdue, today, and upcoming deadlines
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-[var(--link)] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 rounded"
              >
                <span>View all tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {queueSections.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="flex justify-center">
                  <EmptyStateIllustration variant="tasks" />
                </div>
                <p className="text-sm font-medium text-[var(--text)]">
                  Nothing pending on your study queue
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Enjoy the breathing room, or add a new reading or problem set when ready.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewTask}
                  disabled={subjects.length === 0}
                  className="px-4 py-2 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-[var(--on-primary)] study-btn-press"
                >
                  Add Task
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {queueSections.map((group) => (
                  <div key={group.id}>
                    <div className="px-5 py-2 bg-[var(--surface-2)] flex items-center justify-between">
                      <span
                        className="text-xs font-semibold uppercase tracking-wide"
                        style={{ color: group.colorVar }}
                      >
                        {group.label}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
                        {group.items.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {group.items.map((task) => {
                        const subject = subjectMap.get(task.subjectId);
                        const colorMeta = getSubjectColorMeta(subject?.color);
                        const dateMeta = formatConsistentTaskDate(task, todayKey);
                        const priorityLabel =
                          task.priority === 'high'
                            ? 'High'
                            : task.priority === 'medium'
                              ? 'Medium'
                              : 'Low';
                        const priorityColorVar =
                          task.priority === 'high'
                            ? 'var(--danger)'
                            : task.priority === 'medium'
                              ? 'var(--warning)'
                              : 'var(--muted)';

                        return (
                          <li
                            key={task.id}
                            className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[var(--surface-2)] transition-colors density-row"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onToggleTask(task.id)}
                                aria-label={`Mark '${task.title}' complete`}
                                className="w-10 h-10 -ml-2 -my-1.5 flex items-center justify-center shrink-0 rounded-lg group"
                              >
                                <span className="w-5 h-5 rounded border-2 border-[var(--border-strong)] group-hover:border-[var(--primary)] flex items-center justify-center transition-colors">
                                  {task.completed && (
                                    <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                                  )}
                                </span>
                              </button>

                              <div className="min-w-0 space-y-1">
                                <p className="text-sm font-medium text-[var(--text)]">
                                  {task.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--muted)]">
                                  <span className="inline-flex items-center gap-1.5 font-mono font-medium text-[var(--text)]">
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: colorMeta.tokenVar }}
                                      aria-hidden="true"
                                    />
                                    {subject && (
                                      <SubjectGlyph icon={inferSubjectIcon(subject)} className="w-3.5 h-3.5" />
                                    )}
                                    {subject?.code ?? 'GEN'}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1 font-medium"
                                    style={{ color: priorityColorVar }}
                                  >
                                    <Flag className="w-3 h-3" aria-hidden="true" />
                                    {priorityLabel}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1 tabular-nums"
                                    style={{
                                      color:
                                        dateMeta.urgency === 'overdue'
                                          ? 'var(--danger)'
                                          : dateMeta.urgency === 'today'
                                            ? 'var(--warning)'
                                            : 'var(--muted)',
                                      fontWeight:
                                        dateMeta.urgency === 'overdue' || dateMeta.urgency === 'today'
                                          ? 600
                                          : 400,
                                    }}
                                  >
                                    {dateMeta.urgency === 'overdue' ? (
                                      <AlertCircle className="w-3 h-3" aria-hidden="true" />
                                    ) : (
                                      <Clock className="w-3 h-3" aria-hidden="true" />
                                    )}
                                    {dateMeta.label}
                                  </span>
                                  <span className="tabular-nums font-mono">{task.estimatedMinutes}m</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onStartFocusForSubject(task.subjectId, task.id)}
                              aria-label={`Start focus: ${task.title}`}
                              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] whitespace-nowrap shrink-0 study-btn-press"
                            >
                              Focus
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right Rail: Tappable 7-Day Strip, Exam Countdown, Heatmap Preview, Badges, Subjects */}
          <div className="lg:col-span-5 space-y-5">
            {/* Tappable 7-Day Schedule Strip */}
            <section
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3.5 hc-border anim-stagger-item"
              style={{ ['--stagger-i' as string]: 2 }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-display font-semibold text-[var(--text)]">
                    Next 7 Days
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Tap any day to filter tasks by deadline
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="text-xs font-medium text-[var(--link)] hover:underline whitespace-nowrap shrink-0 rounded"
                >
                  Open Tasks
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {weekStrip.map((day) => {
                  const count = day.tasks.length;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      onClick={() => onOpenTasksForDate(day.dateKey)}
                      aria-label={`Filter tasks for ${day.dayLabel} ${day.dayNum}: ${count} ${count === 1 ? 'task' : 'tasks'} due`}
                      className={`min-h-[68px] flex flex-col items-center justify-center py-2 px-1 rounded-[var(--radius-sm)] border text-center study-btn-press ${
                        day.isToday
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                          : 'border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-2)]'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          day.isToday ? 'text-[var(--link)] font-semibold' : 'text-[var(--muted)]'
                        }`}
                      >
                        {day.dayLabel}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text)] mt-0.5">
                        {day.dayNum}
                      </span>
                      <div className="mt-1.5 flex items-center gap-1">
                        {count > 0 && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                day.highPriorityCount > 0 ? 'var(--danger)' : 'var(--primary)',
                            }}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className="font-mono text-[11px] tabular-nums font-medium"
                          style={{
                            color:
                              count === 0
                                ? 'var(--muted)'
                                : day.highPriorityCount > 0
                                  ? 'var(--danger)'
                                  : 'var(--link)',
                          }}
                        >
                          {count === 0 ? '—' : count}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Exam Countdown Card */}
            <section
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 hc-border anim-stagger-item"
              style={{ ['--stagger-i' as string]: 3 }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[var(--reward)] shrink-0" aria-hidden="true" />
                  <h2 className="text-base font-display font-semibold text-[var(--text)]">
                    Exam Countdown
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!examFormOpen && examSubjectId && !subjects.some((s) => s.id === examSubjectId)) {
                      setExamSubjectId(subjects[0]?.id ?? '');
                    } else if (!examFormOpen && !examSubjectId && subjects[0]) {
                      setExamSubjectId(subjects[0].id);
                    }
                    setExamFormOpen((v) => !v);
                    setExamError('');
                  }}
                  aria-label="Add upcoming exam"
                  className="px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1"
                >
                  {examFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{examFormOpen ? 'Close' : 'Add exam'}</span>
                </button>
              </div>

              {examFormOpen && (
                <form
                  onSubmit={handleAddExamSubmit}
                  className="p-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] space-y-2.5 anim-modal-enter"
                >
                  {examError && (
                    <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                      {examError}
                    </p>
                  )}
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. MATH204 Midterm Exam"
                    maxLength={120}
                    aria-label="Exam title"
                    className="w-full px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      aria-label="Exam subject"
                      value={examSubjectId}
                      onChange={(e) => setExamSubjectId(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
                    >
                      <option value="">General exam</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      aria-label="Exam date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] tabular-nums"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)]"
                    >
                      Save exam
                    </button>
                  </div>
                </form>
              )}

              {examCountdowns.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">
                  No upcoming exams scheduled. Add a midterm or quiz date to keep it visible.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {examCountdowns.slice(0, 3).map(({ exam, daysUntil, countdownLabel, subject }) => {
                    const colorMeta = getSubjectColorMeta(subject?.color);
                    return (
                      <li
                        key={exam.id}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {subject && (
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: colorMeta.tokenVar }}
                                aria-hidden="true"
                              />
                            )}
                            <p className="text-sm font-medium text-[var(--text)] truncate">
                              {exam.title}
                            </p>
                          </div>
                          <p className="text-xs text-[var(--muted)] tabular-nums mt-0.5">
                            {formatShortDate(exam.examDate)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className="font-mono text-xs font-semibold tabular-nums"
                            style={{
                              color: daysUntil <= 3 ? 'var(--warning)' : 'var(--link)',
                            }}
                          >
                            {countdownLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteExam(exam.id)}
                            aria-label={`Remove exam '${exam.title}'`}
                            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Weekly Heatmap Preview & Achievements */}
            <section
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hc-border anim-stagger-item"
              style={{ ['--stagger-i' as string]: 4 }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-semibold text-[var(--text)]">
                    Focus Rhythm &amp; Milestones
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Last 6 weeks activity &amp; study badges
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-[var(--link)] hover:underline whitespace-nowrap shrink-0"
                >
                  Full heatmap
                </button>
              </div>

              {/* Mini 6-week Hex Heatmap Preview */}
              <div
                role="img"
                aria-label="6-week hexagonal focus activity heatmap preview"
                className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)]"
              >
                <div className="flex-1 min-w-0">
                  <MiniHexHeatmap weeks={miniHeatmap} />
                </div>
                <div className="text-right pl-2 shrink-0">
                  <p className="font-mono text-sm font-bold tabular-nums text-[var(--text)]">
                    {badges.filter((b) => b.earned).length}/{badges.length}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">badges earned</p>
                </div>
              </div>

              {/* Compact Achievements Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {badges.slice(0, 4).map((badge) => (
                  <div
                    key={badge.id}
                    className={`px-3 py-2 rounded-[var(--radius-sm)] border flex items-center justify-between gap-2 ${
                      badge.earned
                        ? 'border-[var(--reward)] bg-[var(--reward-soft)]'
                        : 'border-[var(--border)] bg-[var(--bg)] opacity-85'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {badge.earned ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--reward)] shrink-0" aria-hidden="true" />
                      ) : (
                        <Award className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-xs font-medium text-[var(--text)] truncate">
                        {badge.label}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--muted)] shrink-0">
                      {badge.progressLabel}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Subjects Needing Attention */}
            <section
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] hc-border anim-stagger-item"
              style={{ ['--stagger-i' as string]: 5 }}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
                <h2 className="text-base font-display font-semibold text-[var(--text)]">
                  {attentionSubjects.length > 0
                    ? 'Subjects Needing Attention'
                    : 'Subjects Overview'}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="text-xs font-medium text-[var(--link)] hover:underline whitespace-nowrap shrink-0 rounded"
                >
                  All subjects
                </button>
              </div>

              {displayedSubjects.length === 0 ? (
                <div className="p-5 text-sm text-[var(--muted)]">
                  No subjects added yet. Create a subject to monitor weekly focus and completion.
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {displayedSubjects.map((stat) => {
                    const colorMeta = getSubjectColorMeta(stat.subject.color);
                    return (
                      <li key={stat.subject.id} className="px-5 py-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--text)]">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: colorMeta.tokenVar }}
                                  aria-hidden="true"
                                />
                                <SubjectGlyph
                                  icon={inferSubjectIcon(stat.subject)}
                                  className="w-3.5 h-3.5"
                                />
                                {stat.subject.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className="whitespace-nowrap font-medium"
                                style={{
                                  color: stat.needsAttention
                                    ? stat.overdueTasks > 0
                                      ? 'var(--danger)'
                                      : 'var(--warning)'
                                    : 'var(--success)',
                                }}
                              >
                                {stat.attentionReason}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-[var(--text)] truncate mt-0.5">
                              {stat.subject.name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartFocusForSubject(stat.subject.id)}
                            aria-label={`Start focus: ${stat.subject.name}`}
                            className="text-xs font-medium text-[var(--link)] hover:underline whitespace-nowrap shrink-0 rounded"
                          >
                            Study now
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 flex-1 bg-[var(--ring-track)] rounded-full overflow-hidden">
                            <div
                              className="h-full anim-bar-fill rounded-full"
                              style={{
                                width: `${stat.completionPct}%`,
                                backgroundColor: colorMeta.tokenVar,
                              }}
                            />
                          </div>
                          <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
                            {stat.completedTasks} / {stat.totalTasks}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
