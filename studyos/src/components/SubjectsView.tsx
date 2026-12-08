import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  FocusSession,
  MotionPreference,
  StudyTask,
  Subject,
  SubjectColor,
  SubjectIcon,
} from '../types/study';
import {
  computeSubjectStats,
  getSubjectColorMeta,
  inferSubjectIcon,
  SUBJECT_COLORS,
  SUBJECT_ICONS,
  validateSubjectInput,
} from '../utils/studyLogic';
import { EmptyStateIllustration, SubjectGlyph } from './Illustrations';

interface SubjectsViewProps {
  todayKey: string;
  motionPref?: MotionPreference;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: FocusSession[];
  onCreateSubject: (input: {
    name: string;
    code: string;
    color: SubjectColor;
    icon: SubjectIcon;
    weeklyTargetMinutes: number;
  }) => void;
  onUpdateSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onViewSubjectTasks: (subjectId: string) => void;
  onStartFocusForSubject: (subjectId: string) => void;
}

export function SubjectsView({
  todayKey,
  subjects,
  tasks,
  sessions,
  onCreateSubject,
  onUpdateSubject,
  onDeleteSubject,
  onViewSubjectTasks,
  onStartFocusForSubject,
}: SubjectsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState<SubjectColor>('cobalt');
  const [icon, setIcon] = useState<SubjectIcon>('code');
  const [weeklyTargetMinutes, setWeeklyTargetMinutes] = useState('180');
  const [formError, setFormError] = useState('');

  const subjectStats = computeSubjectStats(subjects, tasks, sessions, todayKey);

  const openCreateForm = () => {
    setEditingSubject(null);
    setName('');
    setCode('');
    setColor('cobalt');
    setIcon('code');
    setWeeklyTargetMinutes('180');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (subject: Subject) => {
    setEditingSubject(subject);
    setName(subject.name);
    setCode(subject.code);
    setColor(getSubjectColorMeta(subject.color).id);
    setIcon(inferSubjectIcon(subject));
    setWeeklyTargetMinutes(String(subject.weeklyTargetMinutes));
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const target = Number(weeklyTargetMinutes);
    const validation = validateSubjectInput({
      name,
      code,
      weeklyTargetMinutes: target,
    });
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    if (editingSubject) {
      onUpdateSubject({
        ...editingSubject,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        color,
        icon,
        weeklyTargetMinutes: Math.round(target),
      });
    } else {
      onCreateSubject({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        color,
        icon,
        weeklyTargetMinutes: Math.round(target),
      });
    }
    setFormOpen(false);
    setFormError('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text)]">
            Subject Manager
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Distinct subject hues &amp; icons keep courses separate from priority status colors.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] whitespace-nowrap shrink-0 flex items-center gap-2 self-start sm:self-auto study-btn-press"
        >
          <Plus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-5 hc-border anim-modal-enter"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close subject form"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-[var(--danger)] font-medium">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="subject-name-input" className="block text-xs font-medium text-[var(--muted)]">
                Subject name
              </label>
              <input
                id="subject-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Chemistry"
                maxLength={80}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="subject-code-input" className="block text-xs font-medium text-[var(--muted)]">
                Course code
              </label>
              <input
                id="subject-code-input"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. CHEM202"
                maxLength={16}
                className="w-full px-3 py-2 text-sm font-mono uppercase rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="subject-target-input" className="block text-xs font-medium text-[var(--muted)]">
                Weekly focus target (min)
              </label>
              <input
                id="subject-target-input"
                type="number"
                min={30}
                max={2400}
                value={weeklyTargetMinutes}
                onChange={(e) => setWeeklyTargetMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">
                Course hue (non-status palette)
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {SUBJECT_COLORS.map((c) => {
                  const selected = color === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor(c.id)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border flex items-center gap-2 study-btn-press ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)] font-semibold'
                          : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.tokenVar }}
                        aria-hidden="true"
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">
                Course icon
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {SUBJECT_ICONS.map((item) => {
                  const selected = icon === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setIcon(item.id)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border flex items-center gap-2 study-btn-press ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)] font-semibold'
                          : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <SubjectGlyph icon={item.id} className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] study-btn-press"
            >
              {editingSubject ? 'Save Subject' : 'Create Subject'}
            </button>
          </div>
        </form>
      )}

      {subjectStats.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3 hc-border">
          <div className="flex justify-center">
            <EmptyStateIllustration variant="subjects" />
          </div>
          <p className="text-sm font-medium text-[var(--text)]">
            No subjects added yet
          </p>
          <p className="text-xs text-[var(--muted)]">
            Add your courses with distinct colors and icons to organize tasks and weekly focus targets.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] study-btn-press"
          >
            Add First Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjectStats.map((stat, idx) => {
            const colorMeta = getSubjectColorMeta(stat.subject.color);
            const resolvedIcon = inferSubjectIcon(stat.subject);
            const isOverdue = stat.needsAttention && stat.overdueTasks > 0;
            const isAttention = stat.needsAttention && stat.overdueTasks === 0;
            const statusColor = isOverdue
              ? 'var(--danger)'
              : isAttention
                ? 'var(--warning)'
                : 'var(--success)';
            const statusBg = isOverdue
              ? 'var(--danger-soft)'
              : isAttention
                ? 'var(--warning-soft)'
                : 'var(--success-soft)';

            return (
              <article
                key={stat.subject.id}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col justify-between hc-border study-card-hover anim-stagger-item"
                style={{
                  boxShadow: 'var(--elev-1)',
                  ['--stagger-i' as string]: Math.min(idx, 6),
                }}
              >
                <div>
                  {/* 12–15% Tinted Subject Header with Icon Tile & Non-Wrapping Status Chip */}
                  <div
                    className="p-4 border-b border-[var(--border-subtle)] space-y-3"
                    style={{ backgroundColor: colorMeta.softTokenVar }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-10 h-10 rounded-[var(--radius-sm)] bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center shrink-0"
                          style={{ color: colorMeta.tokenVar }}
                        >
                          <SubjectGlyph icon={resolvedIcon} className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: colorMeta.tokenVar }}
                              aria-hidden="true"
                            />
                            <span className="font-mono font-semibold text-[var(--text)]">
                              {stat.subject.code}
                            </span>
                          </div>
                          <h2 className="text-base font-display font-semibold text-[var(--text)] truncate">
                            {stat.subject.name}
                          </h2>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(stat.subject)}
                          aria-label={`Edit '${stat.subject.name}'`}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-2)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(
                              confirmDeleteId === stat.subject.id ? null : stat.subject.id,
                            )
                          }
                          aria-label={`Delete '${stat.subject.name}'`}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-sm)] border text-xs font-semibold whitespace-nowrap shrink-0"
                        style={{
                          color: statusColor,
                          backgroundColor: statusBg,
                          borderColor: statusColor,
                        }}
                      >
                        {isOverdue ? (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : isAttention ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{stat.attentionReason}</span>
                      </span>

                      <span className="font-mono text-xs tabular-nums font-medium text-[var(--muted)] whitespace-nowrap">
                        {stat.weeklyTargetPct}% of week goal
                      </span>
                    </div>
                  </div>

                  {/* Body: Delete Confirmation + Single Clear Subject-Colored Progress Bars */}
                  <div className="p-4 space-y-3.5">
                    {confirmDeleteId === stat.subject.id && (
                      <div className="p-3 rounded-[var(--radius-sm)] border border-[var(--danger)] bg-[var(--danger-soft)] space-y-2">
                        <p className="text-xs font-medium text-[var(--danger)]">
                          Delete {stat.subject.code} and its {stat.totalTasks} tasks?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSubject(stat.subject.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 text-xs font-medium rounded bg-[var(--danger)] text-white"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium rounded border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--muted)]">Weekly focus</span>
                        <span className="font-mono tabular-nums text-[var(--text)] font-semibold">
                          {stat.focusMinutesThisWeek} / {stat.subject.weeklyTargetMinutes} min
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[var(--ring-track)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full anim-bar-fill"
                          style={{
                            width: `${stat.weeklyTargetPct}%`,
                            backgroundColor: colorMeta.tokenVar,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--muted)]">Assignments completed</span>
                        <span className="font-mono tabular-nums text-[var(--text)] font-semibold">
                          {stat.completedTasks} / {stat.totalTasks} ({stat.completionPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[var(--ring-track)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full anim-bar-fill"
                          style={{
                            width: `${stat.completionPct}%`,
                            backgroundColor: colorMeta.tokenVar,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Links */}
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg)]">
                  <button
                    type="button"
                    onClick={() => onViewSubjectTasks(stat.subject.id)}
                    className="text-xs font-semibold text-[var(--link)] hover:underline whitespace-nowrap rounded"
                  >
                    View {stat.pendingTasks} pending {stat.pendingTasks === 1 ? 'task' : 'tasks'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartFocusForSubject(stat.subject.id)}
                    aria-label={`Start focus: ${stat.subject.name}`}
                    className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] whitespace-nowrap flex items-center gap-1.5 study-btn-press"
                  >
                    <Play className="w-3 h-3" />
                    <span>Start Focus</span>
                  </button>
                </div>
              </article>
            );
          })}

          {/* Dashed + Add Subject Tile */}
          <button
            type="button"
            onClick={openCreateForm}
            className="min-h-[240px] rounded-[var(--radius-md)] border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] flex flex-col items-center justify-center gap-2.5 p-6 text-[var(--muted)] hover:text-[var(--link)] transition-colors study-btn-press"
          >
            <span className="w-10 h-10 rounded-full border border-[var(--border-strong)] flex items-center justify-center bg-[var(--bg)]">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-sm font-medium">Add subject</span>
          </button>
        </div>
      )}
    </div>
  );
}
