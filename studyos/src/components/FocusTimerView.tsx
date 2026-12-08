import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AmbientSoundType,
  FocusSession,
  ResolvedThemeId,
  StudyTask,
  Subject,
  TimerMode,
  UserPreferences,
} from '../types/study';
import {
  computePlantGrowth,
  formatTimerDisplay,
  getModeDurationMinutes,
  getSubjectColorMeta,
  groupSessionsByDay,
  inferSubjectIcon,
} from '../utils/studyLogic';
import { shouldReduceMotion } from '../utils/themeEngine';
import {
  EmptyStateIllustration,
  GrowPlantIllustration,
  StudyOSLogo,
  SubjectGlyph,
} from './Illustrations';

interface FocusTimerViewProps {
  todayKey: string;
  resolvedTheme: ResolvedThemeId;
  preferences: UserPreferences;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: FocusSession[];
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  completedCycleCount: number;
  selectedSubjectId: string;
  selectedTaskId: string;
  lastLoggedNotice: string;
  onSelectMode: (mode: TimerMode) => void;
  onToggleRunning: () => void;
  onResetTimer: () => void;
  onLogElapsedSession: () => void;
  onChangeSubject: (subjectId: string) => void;
  onChangeTask: (taskId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onUpdateSoundPreferences: (patch: {
    ambientSound?: AmbientSoundType;
    completionChime?: boolean;
  }) => void;
}

const SOUND_OPTIONS: { id: AmbientSoundType; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'cafe', label: 'Cafe' },
  { id: 'whitenoise', label: 'White noise' },
];

export function FocusTimerView({
  todayKey,
  resolvedTheme,
  preferences,
  subjects,
  tasks,
  sessions,
  mode,
  secondsLeft,
  running,
  completedCycleCount,
  selectedSubjectId,
  selectedTaskId,
  lastLoggedNotice,
  onSelectMode,
  onToggleRunning,
  onResetTimer,
  onLogElapsedSession,
  onChangeSubject,
  onChangeTask,
  onDeleteSession,
  onUpdateSoundPreferences,
}: FocusTimerViewProps) {
  const [isFullscreenFocus, setIsFullscreenFocus] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'),
  );

  useEffect(() => {
    if (!isFullscreenFocus) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreenFocus(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isFullscreenFocus]);

  const totalSeconds = getModeDurationMinutes(mode, preferences) * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progressRatio = totalSeconds > 0 ? Math.min(1, Math.max(0, elapsedSeconds / totalSeconds)) : 0;
  const progressPct = Math.round(progressRatio * 100);

  const reducedMotion = shouldReduceMotion(preferences.motionPref);
  const lastTenSecondsPulse = running && secondsLeft > 0 && secondsLeft <= 10 && !reducedMotion;

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const selectedSubject = selectedSubjectId ? subjectMap.get(selectedSubjectId) : undefined;
  const selectedTask = selectedTaskId ? taskMap.get(selectedTaskId) : undefined;

  const availableTasks = tasks.filter(
    (t) => !t.completed && (!selectedSubjectId || t.subjectId === selectedSubjectId),
  );

  const todayFocusSessions = sessions.filter((s) => s.mode === 'focus' && s.dateKey === todayKey);
  const todayFocusMinutes = todayFocusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const plant = computePlantGrowth(sessions, todayKey);
  const dayGroups = groupSessionsByDay(sessions, todayKey);
  const cycleStep = (completedCycleCount % preferences.sessionsBeforeLongBreak) + 1;
  const suggestLongBreak =
    mode === 'focus' &&
    completedCycleCount > 0 &&
    completedCycleCount % preferences.sessionsBeforeLongBreak === 0;

  const statusText = running
    ? mode === 'focus'
      ? 'Focusing'
      : mode === 'longBreak'
        ? 'Long Break'
        : 'Short Break'
    : elapsedSeconds === 0
      ? 'Ready'
      : 'Paused';

  const ringStrokeColor = mode === 'focus' ? 'var(--primary)' : 'var(--success)';
  const ringSize = isFullscreenFocus ? 280 : 232;
  const ringStroke = isFullscreenFocus ? 12 : 10;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
    } catch {
      // Ignore browser notification permission rejection
    }
  };

  const renderCircularTimer = (large: boolean) => (
    <div
      className={`relative mx-auto inline-flex items-center justify-center ${
        lastTenSecondsPulse ? 'anim-timer-pulse' : ''
      }`}
      style={{ width: large ? 280 : 232, height: large ? 280 : 232 }}
    >
      <svg
        width={large ? 280 : 232}
        height={large ? 280 : 232}
        viewBox={`0 0 ${ringSize} ${ringSize}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={ringRadius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={ringStroke}
        />
        <circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={ringRadius}
          fill="none"
          stroke={ringStrokeColor}
          strokeWidth={ringStroke}
          strokeLinecap="round"
          strokeDasharray={ringCircumference}
          strokeDashoffset={ringOffset}
          style={{
            transition: reducedMotion
              ? 'none'
              : 'stroke-dashoffset 1s linear, stroke 400ms var(--ease-out)',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
        <span
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: running ? ringStrokeColor : 'var(--muted)' }}
        >
          {statusText}
        </span>
        <div
          data-testid={large ? 'fullscreen-timer-display' : 'timer-display'}
          className={`font-mono font-bold tracking-tight tabular-nums text-[var(--text)] mt-1 ${
            large ? 'text-6xl' : 'text-5xl'
          }`}
        >
          {formatTimerDisplay(secondsLeft)}
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--muted)] mt-1.5">
          {progressPct}% elapsed
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Fullscreen Distraction-Free Focus Mode */}
      {isFullscreenFocus && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Distraction-free focus mode"
          className="fixed inset-0 z-50 bg-[var(--bg)] text-[var(--text)] flex flex-col justify-between p-6 sm:p-10 overflow-y-auto anim-modal-enter"
        >
          {resolvedTheme === 'paper' && (
            <div aria-hidden="true" className="paper-dot-header absolute inset-0 opacity-35 pointer-events-none" />
          )}
          {resolvedTheme === 'aurora' && <div aria-hidden="true" className="aurora-hero-glow" />}
          {resolvedTheme === 'tangerine' && <div aria-hidden="true" className="tangerine-hero-arc" />}
          {resolvedTheme === 'cerise' && <div aria-hidden="true" className="cerise-hero-riso" />}
          {resolvedTheme === 'espresso' && <div aria-hidden="true" className="espresso-hero-aura" />}

          <div className="relative z-10 flex items-center justify-between gap-4 max-w-4xl w-full mx-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <StudyOSLogo size={28} />
              {selectedSubject && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] font-mono text-xs font-semibold">
                  <SubjectGlyph icon={inferSubjectIcon(selectedSubject)} className="w-3.5 h-3.5" />
                  <span>{selectedSubject.code}</span>
                </span>
              )}
              <span className="text-sm font-medium text-[var(--muted)] truncate">
                {selectedTask ? selectedTask.title : selectedSubject ? selectedSubject.name : 'General study'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreenFocus(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 shrink-0 study-btn-press"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit Focus Mode</span>
            </button>
          </div>

          <div className="relative z-10 flex flex-col items-center justify-center gap-6 my-auto py-8">
            {renderCircularTimer(true)}

            <div className="text-center space-y-1 max-w-md">
              <p className="text-lg font-display font-semibold text-[var(--text)]">
                {selectedTask
                  ? selectedTask.title
                  : selectedSubject
                    ? selectedSubject.name
                    : 'Focused study session'}
              </p>
              <p className="text-xs text-[var(--muted)]">
                Session {cycleStep} of {preferences.sessionsBeforeLongBreak} · Esc to exit
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onToggleRunning}
                className="px-6 py-2.5 text-sm font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] flex items-center gap-2 study-btn-press"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}</span>
              </button>

              <button
                type="button"
                onClick={onResetTimer}
                disabled={elapsedSeconds === 0 && !running}
                className="px-4 py-2.5 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] disabled:opacity-45 flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
            <span className="text-xs font-medium text-[var(--muted)] flex items-center gap-1.5 mr-1">
              {preferences.ambientSound === 'off' ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[var(--primary)]" />
              )}
              <span>Ambience:</span>
            </span>
            {SOUND_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSoundPreferences({ ambientSound: opt.id })}
                aria-pressed={preferences.ambientSound === opt.id}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border ${
                  preferences.ambientSound === opt.id
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)] font-semibold'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text)]">
            Focus Timer
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Select a course and task first, then launch a timed study block or enter fullscreen focus mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreenFocus(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 whitespace-nowrap study-btn-press"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Focus Mode</span>
          </button>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[var(--muted)]">Today&apos;s focus total</p>
            <p className="font-mono text-base font-bold tabular-nums text-[var(--text)]">
              {todayFocusMinutes} min · {todayFocusSessions.length}{' '}
              {todayFocusSessions.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Subject-First Flow + Circular SVG Timer */}
        <section className="lg:col-span-7 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6 hc-border">
          {/* Subject & Linked Task ABOVE Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-5 border-b border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <label
                htmlFor="focus-subject-select"
                className="block text-xs font-medium text-[var(--muted)]"
              >
                Study subject
              </label>
              <select
                id="focus-subject-select"
                value={selectedSubjectId}
                onChange={(e) => onChangeSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              >
                <option value="">General study (unassigned)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="focus-task-select"
                className="block text-xs font-medium text-[var(--muted)]"
              >
                Linked task (optional)
              </label>
              <select
                id="focus-task-select"
                value={selectedTaskId}
                onChange={(e) => onChangeTask(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              >
                <option value="">No specific task</option>
                {availableTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {suggestLongBreak && (
            <div
              role="status"
              className="rounded-[var(--radius-sm)] border border-[var(--success)] bg-[var(--success-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--success)]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Completed {preferences.sessionsBeforeLongBreak} focus sessions — ready for a{' '}
                  {preferences.longBreakDurationMinutes}-minute long break.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectMode('longBreak')}
                className="px-3 py-1 text-xs font-semibold rounded bg-[var(--success)] text-white whitespace-nowrap"
              >
                Switch to Long Break
              </button>
            </div>
          )}

          {/* Mode Tabs & Cycle Step */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Timer interval mode"
              className="flex flex-wrap items-center gap-1 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-sm)]"
            >
              <button
                type="button"
                onClick={() => onSelectMode('focus')}
                aria-pressed={mode === 'focus'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'focus'
                    ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Focus ({preferences.focusDurationMinutes}m)
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('break')}
                aria-pressed={mode === 'break'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'break'
                    ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Short Break ({preferences.breakDurationMinutes}m)
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('longBreak')}
                aria-pressed={mode === 'longBreak'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'longBreak'
                    ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Long Break ({preferences.longBreakDurationMinutes}m)
              </button>
            </div>

            <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
              Session {cycleStep} of {preferences.sessionsBeforeLongBreak}
            </span>
          </div>

          {/* Circular SVG Ring Timer */}
          <div className="py-2 text-center space-y-6">
            {renderCircularTimer(false)}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onToggleRunning}
                className="px-6 py-2.5 text-sm font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] flex items-center gap-2 whitespace-nowrap study-btn-press"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : elapsedSeconds > 0 ? 'Resume Timer' : 'Start Timer'}</span>
              </button>

              <button
                type="button"
                onClick={onResetTimer}
                disabled={elapsedSeconds === 0 && !running}
                className="px-4 py-2.5 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={onLogElapsedSession}
                disabled={elapsedSeconds === 0}
                title={
                  elapsedSeconds === 0
                    ? 'Start the timer before logging an elapsed session'
                    : 'Log elapsed study minutes and advance interval'
                }
                className="px-4 py-2.5 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Log partial session</span>
              </button>
            </div>

            {/* Optional Ambient Sound & Chime Controls + Daily Plant Readout */}
            <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-[var(--muted)] flex items-center gap-1 mr-1">
                    {preferences.ambientSound === 'off' ? (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
                    )}
                    <span>Ambient sound:</span>
                  </span>
                  {SOUND_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSoundPreferences({ ambientSound: opt.id })}
                      aria-pressed={preferences.ambientSound === opt.id}
                      className={`px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border ${
                        preferences.ambientSound === opt.id
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSoundPreferences({ completionChime: !preferences.completionChime })
                    }
                    aria-pressed={preferences.completionChime}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border ${
                      preferences.completionChime
                        ? 'border-[var(--reward)] bg-[var(--reward-soft)] text-[var(--reward)] font-semibold'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    Chime: {preferences.completionChime ? 'On' : 'Off'}
                  </button>
                </div>
                <p className="text-[11px] text-[var(--muted)]">
                  Shortcut: press <kbd className="font-mono px-1.5 py-0.5 rounded border border-[var(--border-strong)]">Space</kbd> to start or pause. Ambient audio plays only while Focus is running.
                </p>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)] shrink-0">
                <GrowPlantIllustration stage={plant.stage} className="w-12 h-12 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--text)]">
                    {plant.label} · {plant.sessionsToday}/{plant.targetSessions}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">{plant.caption}</p>
                  <div aria-hidden="true" className="grid grid-cols-6 gap-1 max-w-[110px] pt-0.5">
                    {Array.from({ length: plant.targetSessions }).map((_, idx) => (
                      <span
                        key={idx}
                        className="h-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            idx < plant.sessionsToday ? 'var(--success)' : 'var(--ring-track)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {lastLoggedNotice && (
              <p role="status" className="text-xs font-semibold text-[var(--success)]">
                {lastLoggedNotice}
              </p>
            )}
          </div>
        </section>

        {/* Right: Recorded Focus Sessions Grouped by Day */}
        <section className="lg:col-span-5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden hc-border">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              Recorded Sessions
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
              {sessions.length} total
            </span>
          </div>

          {dayGroups.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <div className="flex justify-center">
                <EmptyStateIllustration variant="sessions" />
              </div>
              <p className="text-sm font-medium text-[var(--text)]">
                No sessions recorded yet
              </p>
              <p className="text-xs text-[var(--muted)]">
                Start a {preferences.focusDurationMinutes}-minute focus interval and let it finish or log elapsed time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] max-h-[600px] overflow-y-auto">
              {dayGroups.map((group) => (
                <div key={group.dateKey}>
                  <div className="px-5 py-2 bg-[var(--surface-2)] flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text)]">
                      {group.label}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--muted)]">
                      {group.totalMinutes} min total
                    </span>
                  </div>
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {group.sessions.map((session) => {
                      const subject = session.subjectId ? subjectMap.get(session.subjectId) : undefined;
                      const task = session.taskId ? taskMap.get(session.taskId) : undefined;
                      const colorMeta = getSubjectColorMeta(subject?.color);
                      const modeLabel =
                        session.mode === 'focus'
                          ? 'Focus'
                          : session.mode === 'longBreak'
                            ? 'Long Break'
                            : 'Short Break';

                      return (
                        <li
                          key={session.id}
                          className="flex items-center justify-between gap-3 px-5 py-3 density-row"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                              <span
                                className="font-semibold"
                                style={{
                                  color: session.mode === 'focus' ? 'var(--link)' : 'var(--success)',
                                }}
                              >
                                {modeLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1.5 font-mono text-[var(--text)]">
                                {subject && (
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: colorMeta.tokenVar }}
                                    aria-hidden="true"
                                  />
                                )}
                                {subject ? subject.code : 'GEN'}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-[var(--text)] truncate">
                              {task ? task.title : subject ? subject.name : 'General study block'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-xs font-medium tabular-nums text-[var(--text)]">
                              {session.durationMinutes} min
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteSession(session.id)}
                              aria-label={`Delete ${session.durationMinutes} minute ${modeLabel} session on ${session.dateKey}`}
                              className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
