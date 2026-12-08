import { useState } from 'react';
import { Lightbulb, Sparkles } from 'lucide-react';
import { FocusSession, StudyTask, Subject, UserPreferences } from '../types/study';
import {
  buildAnalyticsComparison,
  buildFocusHeatmap,
  buildFocusInsight,
  buildSubjectFocusAllocation,
  buildWeeklyTrends,
  computeStudyStreakWithFreeze,
  computeSubjectStats,
  getSubjectColorMeta,
  inferSubjectIcon,
} from '../utils/studyLogic';
import { CountUpNumber, SubjectGlyph } from './Illustrations';
import { HexHeatmap } from './HexHeatmap';

interface AnalyticsViewProps {
  todayKey: string;
  preferences: UserPreferences;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: FocusSession[];
}

function formatDeltaLabel(delta: number, unit: string, rangeDays: number): string {
  if (delta > 0) return `+${delta} ${unit} vs prev ${rangeDays}d`;
  if (delta < 0) return `${delta} ${unit} vs prev ${rangeDays}d`;
  return `Same as prev ${rangeDays}d`;
}

export function AnalyticsView({
  todayKey,
  preferences,
  subjects,
  tasks,
  sessions,
}: AnalyticsViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14>(7);
  const [showHeatmapTable, setShowHeatmapTable] = useState(false);
  const [showFocusTable, setShowFocusTable] = useState(false);
  const [showTasksTable, setShowTasksTable] = useState(false);

  const trends = buildWeeklyTrends(tasks, sessions, todayKey, rangeDays);
  const comparison = buildAnalyticsComparison(tasks, sessions, todayKey, rangeDays);
  const subjectStats = computeSubjectStats(subjects, tasks, sessions, todayKey);
  const subjectAllocation = buildSubjectFocusAllocation(subjects, sessions, todayKey, rangeDays);
  const streakInfo = computeStudyStreakWithFreeze(tasks, sessions, todayKey);
  const heatmapWeeks = buildFocusHeatmap(
    sessions,
    todayKey,
    12,
    preferences.dailyFocusMinutesGoal,
    subjects,
  );
  const insightLine = buildFocusInsight(sessions, tasks);

  const totalSessionsInRange = trends.reduce((sum, d) => sum + d.focusSessionsCount, 0);
  const totalTasksCompletedInRange = trends.reduce((sum, d) => sum + d.tasksCompleted, 0);
  const activeDaysInRange = trends.filter((d) => d.focusMinutes > 0 || d.tasksCompleted > 0).length;

  const totalCompletedTasksAll = tasks.filter((t) => t.completed).length;
  const completionRate =
    tasks.length === 0 ? 0 : Math.round((totalCompletedTasksAll / tasks.length) * 100);

  const goalMinutes = preferences.dailyFocusMinutesGoal;
  const maxFocusScale = Math.max(goalMinutes, 50, ...trends.map((d) => d.focusMinutes));
  const goalLinePct = Math.min(100, Math.round((goalMinutes / maxFocusScale) * 100));
  const maxTasksCompleted = Math.max(3, ...trends.map((d) => d.tasksCompleted));

  const heatmapTotalMinutes = heatmapWeeks
    .flat()
    .reduce((sum, cell) => sum + cell.minutes, 0);
  const heatmapActiveDays = heatmapWeeks
    .flat()
    .filter((cell) => cell.minutes > 0).length;

  const focusChartSummary = trends
    .map((pt) => `${pt.dayLabel} ${pt.shortNumericDate}: ${pt.focusMinutes} minutes`)
    .join('; ');
  const tasksChartSummary = trends
    .map((pt) => `${pt.dayLabel} ${pt.shortNumericDate}: ${pt.tasksCompleted} tasks completed`)
    .join('; ');
  const allocationSummary =
    subjectAllocation.length === 0
      ? 'No focus minutes logged in this range.'
      : subjectAllocation
          .map((a) => `${a.code} ${a.name}: ${a.focusMinutes} minutes (${a.sharePct}%)`)
          .join('; ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text)]">
            Productivity Analytics
          </h1>
          <p className="text-sm text-[var(--muted)]">
            12-week focus heatmap, daily goal progress, subject allocation, and study insights.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time window"
          className="flex items-center gap-1 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-sm)] self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            aria-pressed={rangeDays === 7}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              rangeDays === 7
                ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => setRangeDays(14)}
            aria-pressed={rangeDays === 14}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              rangeDays === 14
                ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Last 14 days
          </button>
        </div>
      </div>

      {/* Insight & Summary Banner */}
      <section
        aria-label="Study insight and weekly summary"
        className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hc-border"
      >
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--primary-soft)] text-[var(--link)] flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--link)]">
              Study Insight
            </p>
            <p className="text-sm font-medium text-[var(--text)]">{insightLine}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[var(--muted)] shrink-0">
          <span>{activeDaysInRange}/{rangeDays} active days</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[var(--reward)] font-semibold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {totalSessionsInRange} focus blocks
          </span>
        </div>
      </section>

      {/* KPI Row with Trend Deltas & CountUp */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1 hc-border">
          <p className="text-xs font-medium text-[var(--muted)]">
            Focused time ({rangeDays}d)
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-[var(--text)]">
            <CountUpNumber
              value={comparison.currentFocusMinutes}
              suffix=" min"
              motionPref={preferences.motionPref}
            />
          </p>
          <p
            className="text-xs tabular-nums font-medium"
            style={{
              color:
                comparison.focusMinutesDelta > 0
                  ? 'var(--success)'
                  : comparison.focusMinutesDelta < 0
                    ? 'var(--warning)'
                    : 'var(--muted)',
            }}
          >
            {formatDeltaLabel(comparison.focusMinutesDelta, 'min', rangeDays)}
          </p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1 hc-border">
          <p className="text-xs font-medium text-[var(--muted)]">
            Tasks completed ({rangeDays}d)
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-[var(--text)]">
            <CountUpNumber
              value={comparison.currentTasksCompleted}
              motionPref={preferences.motionPref}
            />
          </p>
          <p
            className="text-xs tabular-nums font-medium"
            style={{
              color:
                comparison.tasksCompletedDelta > 0
                  ? 'var(--success)'
                  : comparison.tasksCompletedDelta < 0
                    ? 'var(--warning)'
                    : 'var(--muted)',
            }}
          >
            {formatDeltaLabel(comparison.tasksCompletedDelta, 'tasks', rangeDays)}
          </p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1 hc-border">
          <p className="text-xs font-medium text-[var(--muted)]">
            Completion rate (all time)
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-[var(--text)]">
            <CountUpNumber
              value={completionRate}
              suffix="%"
              motionPref={preferences.motionPref}
            />
          </p>
          <p className="text-xs tabular-nums text-[var(--muted)]">
            {totalCompletedTasksAll} of {tasks.length} tasks across {subjects.length} subjects
          </p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1 hc-border">
          <p className="text-xs font-medium text-[var(--muted)]">
            Active study streak
          </p>
          <p className="text-2xl font-display font-bold tabular-nums text-[var(--text)]">
            <CountUpNumber
              value={streakInfo.streak}
              suffix={streakInfo.streak === 1 ? ' day' : ' days'}
              motionPref={preferences.motionPref}
            />
          </p>
          <p className="text-xs text-[var(--muted)]">
            {streakInfo.freezeUsed ? '1 weekly freeze applied' : 'Weekly freeze ready'}
          </p>
        </div>
      </section>

      {/* 12-Week Hexagonal Focus Heatmap with Live Day Breakdown & Table Fallback */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hc-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              12-Week Hexagonal Focus Matrix
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {heatmapTotalMinutes} minutes focused across {heatmapActiveDays} active days · hover or focus any hex tile
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowHeatmapTable((v) => !v)}
            className="px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] self-start sm:self-auto shrink-0"
          >
            {showHeatmapTable ? 'Hex Grid' : 'Table'}
          </button>
        </div>

        {showHeatmapTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                  <th className="py-2 pr-3">Week</th>
                  <th className="py-2 px-3 text-right">Date range</th>
                  <th className="py-2 px-3 text-right">Active days</th>
                  <th className="py-2 px-3 text-right">Sessions</th>
                  <th className="py-2 pl-3 text-right">Focus minutes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {heatmapWeeks.map((week, idx) => {
                  const weekTotal = week.reduce((s, c) => s + c.minutes, 0);
                  const weekSessions = week.reduce((s, c) => s + c.sessionsCount, 0);
                  const weekActive = week.filter((c) => c.minutes > 0).length;
                  return (
                    <tr key={idx}>
                      <td className="py-2 pr-3 font-medium text-[var(--text)]">
                        Week {idx + 1}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-[var(--muted)]">
                        {week[0]?.shortDate} – {week[6]?.shortDate}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--text)]">
                        {weekActive}/7
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--muted)]">
                        {weekSessions}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono tabular-nums font-semibold text-[var(--text)]">
                        {weekTotal} min
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <HexHeatmap weeks={heatmapWeeks} dailyGoalMinutes={goalMinutes} />
        )}
      </section>

      {/* Two Trend Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hc-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-[var(--text)]">
                Daily Focus Minutes
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Past {rangeDays} days · Daily goal line at {goalMinutes} min
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-xs tabular-nums font-semibold text-[var(--link)]">
                Peak {comparison.peakFocusMinutes}m
              </span>
              <button
                type="button"
                onClick={() => setShowFocusTable((v) => !v)}
                className="px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                {showFocusTable ? 'Chart' : 'Table'}
              </button>
            </div>
          </div>

          {showFocusTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 px-3 text-right">Focus minutes</th>
                    <th className="py-2 pl-3 text-right">Sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {trends.map((pt) => (
                    <tr key={pt.dateKey}>
                      <td className="py-2 pr-3 text-[var(--text)]">
                        {pt.dayLabel} {pt.shortNumericDate}
                        {pt.dateKey === todayKey ? ' (Today)' : ''}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-[var(--text)]">
                        {pt.focusMinutes} min
                      </td>
                      <td className="py-2 pl-3 text-right font-mono tabular-nums text-[var(--muted)]">
                        {pt.focusSessionsCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              role="img"
              aria-label={`Daily focus minutes for the past ${rangeDays} days compared to ${goalMinutes} minute goal. ${focusChartSummary}`}
              className="pt-2"
            >
              <div className="relative flex items-end gap-1.5 h-44">
                <div
                  aria-hidden="true"
                  className="absolute left-0 right-0 border-t border-dashed border-[var(--border-strong)] pointer-events-none z-10 flex justify-end"
                  style={{ bottom: `calc(28px + (100% - 28px) * ${goalLinePct / 100})` }}
                >
                  <span className="font-mono text-[10px] leading-none px-1.5 py-0.5 -mt-3 rounded bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)]">
                    Goal {goalMinutes}m
                  </span>
                </div>

                {trends.map((point) => {
                  const heightPct = Math.round((point.focusMinutes / maxFocusScale) * 100);
                  const isPeak =
                    comparison.peakFocusMinutes > 0 && point.dateKey === comparison.peakDateKey;
                  const isToday = point.dateKey === todayKey;

                  return (
                    <div
                      key={point.dateKey}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0"
                    >
                      <div className="w-full flex-1 flex flex-col justify-end items-center gap-1">
                        {point.focusMinutes > 0 && (
                          <span
                            className={`font-mono text-[11px] leading-none tabular-nums ${
                              isPeak ? 'text-[var(--link)] font-bold' : 'text-[var(--muted)]'
                            }`}
                          >
                            {point.focusMinutes}
                          </span>
                        )}
                        <div
                          title={`${point.dateKey}: ${point.focusMinutes} min`}
                          className="w-full rounded-t-md"
                          style={{
                            height: `${Math.max(4, heightPct)}%`,
                            backgroundColor:
                              point.focusMinutes > 0
                                ? isPeak
                                  ? 'var(--reward)'
                                  : 'var(--primary)'
                                : 'var(--ring-track)',
                          }}
                        />
                      </div>
                      <div className="text-center leading-tight h-7 flex flex-col justify-center">
                        <span
                          className={`block text-[10px] truncate ${
                            isToday ? 'font-bold text-[var(--link)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {isToday ? 'Today' : rangeDays === 7 ? point.dayLabel : point.dayLabel.slice(0, 1)}
                        </span>
                        <span className="block font-mono text-[10px] tabular-nums text-[var(--muted)]">
                          {point.shortNumericDate}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hc-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-[var(--text)]">
                Daily Tasks Completed
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Assignments finished per day over the past {rangeDays} days
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-xs tabular-nums font-semibold text-[var(--success)]">
                Total {totalTasksCompletedInRange}
              </span>
              <button
                type="button"
                onClick={() => setShowTasksTable((v) => !v)}
                className="px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                {showTasksTable ? 'Chart' : 'Table'}
              </button>
            </div>
          </div>

          {showTasksTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pl-3 text-right">Tasks completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {trends.map((pt) => (
                    <tr key={pt.dateKey}>
                      <td className="py-2 pr-3 text-[var(--text)]">
                        {pt.dayLabel} {pt.shortNumericDate}
                        {pt.dateKey === todayKey ? ' (Today)' : ''}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono tabular-nums font-medium text-[var(--text)]">
                        {pt.tasksCompleted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              role="img"
              aria-label={`Daily tasks completed for the past ${rangeDays} days. ${tasksChartSummary}`}
              className="pt-2"
            >
              <div className="flex items-end gap-1.5 h-44">
                {trends.map((point) => {
                  const heightPct = Math.round((point.tasksCompleted / maxTasksCompleted) * 100);
                  const isToday = point.dateKey === todayKey;
                  return (
                    <div
                      key={point.dateKey}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0"
                    >
                      <div className="w-full flex-1 flex flex-col justify-end items-center gap-1">
                        {point.tasksCompleted > 0 && (
                          <span className="font-mono text-[11px] leading-none tabular-nums text-[var(--text)] font-medium">
                            {point.tasksCompleted}
                          </span>
                        )}
                        <div
                          title={`${point.dateKey}: ${point.tasksCompleted} ${point.tasksCompleted === 1 ? 'task' : 'tasks'}`}
                          className="w-full rounded-t-md"
                          style={{
                            height: `${Math.max(4, heightPct)}%`,
                            backgroundColor:
                              point.tasksCompleted > 0 ? 'var(--success)' : 'var(--ring-track)',
                          }}
                        />
                      </div>
                      <div className="text-center leading-tight h-7 flex flex-col justify-center">
                        <span
                          className={`block text-[10px] truncate ${
                            isToday ? 'font-bold text-[var(--link)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {isToday ? 'Today' : rangeDays === 7 ? point.dayLabel : point.dayLabel.slice(0, 1)}
                        </span>
                        <span className="block font-mono text-[10px] tabular-nums text-[var(--muted)]">
                          {point.shortNumericDate}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Subject Allocation Stacked Bar & Course Table */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden hc-border">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] space-y-3">
          <div>
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              Allocation &amp; Subject Progress
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Focus time share over the past {rangeDays} days and weekly course targets
            </p>
          </div>

          {subjectAllocation.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div
                role="img"
                aria-label={`Focus time share by subject over past ${rangeDays} days: ${allocationSummary}`}
                className="h-3.5 w-full rounded-full overflow-hidden flex bg-[var(--ring-track)] anim-bar-fill"
              >
                {subjectAllocation.map((seg) => {
                  const colorMeta = getSubjectColorMeta(seg.color);
                  return (
                    <div
                      key={seg.subjectId}
                      title={`${seg.code}: ${seg.focusMinutes} min (${seg.sharePct}%)`}
                      className="h-full border-r border-[var(--surface)] last:border-r-0"
                      style={{
                        width: `${Math.max(4, seg.sharePct)}%`,
                        backgroundColor: colorMeta.tokenVar,
                      }}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                {subjectAllocation.map((seg) => {
                  const colorMeta = getSubjectColorMeta(seg.color);
                  return (
                    <span
                      key={seg.subjectId}
                      className="inline-flex items-center gap-1.5 text-[var(--text)]"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: colorMeta.tokenVar }}
                        aria-hidden="true"
                      />
                      <span className="font-mono font-semibold">{seg.code}</span>
                      <span className="font-mono tabular-nums text-[var(--muted)]">
                        {seg.sharePct}% ({seg.focusMinutes}m)
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {subjectStats.length === 0 ? (
          <div className="p-6 text-sm text-[var(--muted)]">
            Add subjects and complete focus sessions to view per-course allocation metrics.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--muted)]">
                  <th className="py-3 px-5">Subject</th>
                  <th className="py-3 px-4 text-right">Tasks Done</th>
                  <th className="py-3 px-4 text-right">Pending</th>
                  <th className="py-3 px-4 text-right">Focus (this wk)</th>
                  <th className="py-3 px-4 text-right">Target</th>
                  <th className="py-3 px-5 text-right">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {subjectStats.map((stat) => {
                  const colorMeta = getSubjectColorMeta(stat.subject.color);
                  return (
                    <tr key={stat.subject.id} className="hover:bg-[var(--surface-2)]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: colorMeta.softTokenVar,
                              color: colorMeta.tokenVar,
                            }}
                          >
                            <SubjectGlyph icon={inferSubjectIcon(stat.subject)} className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <p className="font-medium text-[var(--text)]">
                              {stat.subject.name}
                            </p>
                            <p className="font-mono text-xs text-[var(--muted)]">
                              {stat.subject.code}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--text)]">
                        {stat.completedTasks} / {stat.totalTasks}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--text)]">
                        {stat.pendingTasks}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--text)] font-semibold">
                        {stat.focusMinutesThisWeek} min
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--muted)]">
                        {stat.subject.weeklyTargetMinutes} min
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-[var(--link)]">
                        {stat.weeklyTargetPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
