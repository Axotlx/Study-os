import { FormEvent, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Flag,
  List,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExamItem,
  StudyTask,
  Subject,
  TaskPriority,
  TaskSortOption,
  TaskViewMode,
} from '../types/study';
import {
  buildCalendarWeekStrip,
  formatConsistentTaskDate,
  formatShortDate,
  getSubjectColorMeta,
  inferSubjectIcon,
  parseQuickAddInput,
  sortTasks,
  validateTaskInput,
} from '../utils/studyLogic';
import { EmptyStateIllustration, SubjectGlyph } from './Illustrations';

interface TasksViewProps {
  todayKey: string;
  subjects: Subject[];
  tasks: StudyTask[];
  exams: ExamItem[];
  initialFilterSubjectId?: string;
  initialFilterDateKey?: string;
  openCreateModalSignal: number;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  quickAddInputRef?: RefObject<HTMLInputElement | null>;
  onCreateTask: (input: {
    title: string;
    subjectId: string;
    priority: TaskPriority;
    deadline: string;
    estimatedMinutes: number;
    notes: string;
  }) => void;
  onUpdateTask: (task: StudyTask) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onStartFocusForTask: (subjectId: string, taskId: string) => void;
  onNavigateToSubjects: () => void;
}

type StatusFilter = 'all' | 'pending' | 'completed';

export function TasksView({
  todayKey,
  subjects,
  tasks,
  exams,
  initialFilterSubjectId = 'all',
  initialFilterDateKey = '',
  openCreateModalSignal,
  searchInputRef,
  quickAddInputRef,
  onCreateTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onStartFocusForTask,
  onNavigateToSubjects,
}: TasksViewProps) {
  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialFilterSubjectId);
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [dateFilter, setDateFilter] = useState<string>(initialFilterDateKey);
  const [sortBy, setSortBy] = useState<TaskSortOption>('dueDate');
  const [openMenuTaskId, setOpenMenuTaskId] = useState<string | null>(null);
  const [completedExpanded, setCompletedExpanded] = useState(false);

  // Quick-add input with natural-language parser
  const [quickAddText, setQuickAddText] = useState('');
  const quickAddPreview = useMemo(() => {
    if (!quickAddText.trim()) return null;
    return parseQuickAddInput(quickAddText, subjects, todayKey);
  }, [quickAddText, subjects, todayKey]);

  const [formOpen, setFormOpen] = useState(false);
  const [lastHandledSignal, setLastHandledSignal] = useState(0);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState(todayKey);
  const [estimatedMinutes, setEstimatedMinutes] = useState('30');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Drag-and-drop state for Calendar view
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragTargetDate, setDragTargetDate] = useState<string | null>(null);

  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDateFilter(initialFilterDateKey);
  }, [initialFilterDateKey]);

  useEffect(() => {
    if (!openMenuTaskId) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuTaskId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuTaskId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuTaskId]);

  if (openCreateModalSignal !== lastHandledSignal) {
    setLastHandledSignal(openCreateModalSignal);
    if (openCreateModalSignal > 0) {
      setEditingTask(null);
      setTitle('');
      setSubjectId(subjects[0]?.id ?? '');
      setPriority('medium');
      setDeadline(dateFilter || todayKey);
      setEstimatedMinutes('30');
      setNotes('');
      setFormError('');
      setFormOpen(true);
    }
  }

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const counts = useMemo(() => {
    const pending = tasks.filter((t) => !t.completed).length;
    const completed = tasks.length - pending;
    return { all: tasks.length, pending, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matching = tasks.filter((task) => {
      if (statusFilter === 'pending' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (dateFilter && task.deadline !== dateFilter) return false;
      if (q) {
        const subjectName = subjectMap.get(task.subjectId)?.name.toLowerCase() ?? '';
        const subjectCode = subjectMap.get(task.subjectId)?.code.toLowerCase() ?? '';
        const matches =
          task.title.toLowerCase().includes(q) ||
          task.notes.toLowerCase().includes(q) ||
          subjectName.includes(q) ||
          subjectCode.includes(q);
        if (!matches) return false;
      }
      return true;
    });
    return sortTasks(matching, sortBy);
  }, [tasks, statusFilter, subjectFilter, priorityFilter, dateFilter, searchQuery, sortBy, subjectMap]);

  const visiblePending = useMemo(
    () => filteredTasks.filter((t) => !t.completed),
    [filteredTasks],
  );
  const visibleCompleted = useMemo(
    () => filteredTasks.filter((t) => t.completed),
    [filteredTasks],
  );

  // Calendar week strip (14 days starting this Monday)
  const calendarDays = useMemo(() => {
    const week1 = buildCalendarWeekStrip(tasks, todayKey);
    const nextWeekBase = week1[6] ? week1[6].dateKey : todayKey;
    const [y, m, d] = nextWeekBase.split('-').map(Number);
    const nextMondayDate = new Date(Date.UTC(y, m - 1, d + 1));
    const nextMondayKey = `${nextMondayDate.getUTCFullYear()}-${String(nextMondayDate.getUTCMonth() + 1).padStart(2, '0')}-${String(nextMondayDate.getUTCDate()).padStart(2, '0')}`;
    const week2 = buildCalendarWeekStrip(tasks, nextMondayKey).map((day) => ({
      ...day,
      isToday: day.dateKey === todayKey,
    }));
    return [...week1, ...week2];
  }, [tasks, todayKey]);

  const openCreateForm = () => {
    setEditingTask(null);
    setTitle('');
    setSubjectId(subjects[0]?.id ?? '');
    setPriority('medium');
    setDeadline(dateFilter || todayKey);
    setEstimatedMinutes('30');
    setNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (task: StudyTask) => {
    setOpenMenuTaskId(null);
    setEditingTask(task);
    setTitle(task.title);
    setSubjectId(task.subjectId);
    setPriority(task.priority);
    setDeadline(task.deadline);
    setEstimatedMinutes(String(task.estimatedMinutes));
    setNotes(task.notes);
    setFormError('');
    setFormOpen(true);
  };

  const handleQuickAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickAddPreview || subjects.length === 0) return;
    const chosenSubjectId =
      quickAddPreview.subjectId ??
      (subjectFilter !== 'all' ? subjectFilter : subjects[0]?.id ?? '');

    const validation = validateTaskInput({
      title: quickAddPreview.title,
      subjectId: chosenSubjectId,
      deadline: quickAddPreview.deadline,
      estimatedMinutes: quickAddPreview.estimatedMinutes,
      notes: '',
    });
    if (!validation.valid) return;

    onCreateTask({
      title: quickAddPreview.title,
      subjectId: chosenSubjectId,
      priority: quickAddPreview.priority ?? 'medium',
      deadline: quickAddPreview.deadline,
      estimatedMinutes: quickAddPreview.estimatedMinutes,
      notes: '',
    });
    setQuickAddText('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const est = Number(estimatedMinutes);
    const validation = validateTaskInput({
      title,
      subjectId,
      deadline,
      estimatedMinutes: est,
      notes,
    });
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    if (editingTask) {
      onUpdateTask({
        ...editingTask,
        title: title.trim(),
        subjectId,
        priority,
        deadline,
        estimatedMinutes: Math.round(est),
        notes: notes.trim(),
      });
    } else {
      onCreateTask({
        title: title.trim(),
        subjectId,
        priority,
        deadline,
        estimatedMinutes: Math.round(est),
        notes: notes.trim(),
      });
    }
    setFormOpen(false);
    setFormError('');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSubjectFilter('all');
    setPriorityFilter('all');
    setDateFilter('');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    subjectFilter !== 'all' ||
    priorityFilter !== 'all' ||
    dateFilter !== '';

  const renderTaskRow = (task: StudyTask) => {
    const subject = subjectMap.get(task.subjectId);
    const colorMeta = getSubjectColorMeta(subject?.color);
    const dateMeta = formatConsistentTaskDate(task, todayKey);
    const priorityLabel =
      task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low';
    const priorityStyle =
      task.priority === 'high'
        ? {
            color: 'var(--danger)',
            borderColor: 'var(--danger)',
            backgroundColor: 'var(--danger-soft)',
          }
        : task.priority === 'medium'
          ? {
              color: 'var(--warning)',
              borderColor: 'var(--warning)',
              backgroundColor: 'var(--warning-soft)',
            }
          : {
              color: 'var(--muted)',
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface-2)',
            };
    const isMenuOpen = openMenuTaskId === task.id;

    return (
      <li
        key={task.id}
        className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--surface-2)] transition-colors density-row"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleTask(task.id)}
            aria-label={
              task.completed
                ? `Mark '${task.title}' incomplete`
                : `Mark '${task.title}' complete`
            }
            className="w-10 h-10 -ml-2 -my-1.5 flex items-center justify-center shrink-0 rounded-lg"
          >
            <span
              className="w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
              style={
                task.completed
                  ? {
                      backgroundColor: 'var(--primary)',
                      borderColor: 'var(--primary)',
                      color: 'var(--on-primary)',
                    }
                  : {
                      borderColor: 'var(--border-strong)',
                    }
              }
            >
              {task.completed && <Check className="w-3.5 h-3.5" />}
            </span>
          </button>

          <div className="min-w-0 space-y-0.5 flex-1">
            <p
              className={`text-sm font-medium ${
                task.completed ? 'line-through text-[var(--muted)]' : 'text-[var(--text)]'
              }`}
            >
              {task.title}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--muted)]">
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
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">{task.estimatedMinutes} min</span>
              {task.notes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-md">{task.notes}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right-aligned status chips with icons + menu */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-9 sm:pl-0 shrink-0">
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] border whitespace-nowrap"
            style={priorityStyle}
          >
            <Flag className="w-3 h-3" aria-hidden="true" />
            <span>{priorityLabel}</span>
          </span>

          <span
            className="inline-flex items-center justify-end gap-1 font-mono text-xs tabular-nums whitespace-nowrap min-w-[106px]"
            style={{
              color:
                dateMeta.urgency === 'overdue'
                  ? 'var(--danger)'
                  : dateMeta.urgency === 'today'
                    ? 'var(--warning)'
                    : 'var(--muted)',
              fontWeight:
                dateMeta.urgency === 'overdue' || dateMeta.urgency === 'today' ? 600 : 400,
            }}
          >
            {dateMeta.urgency === 'overdue' ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{dateMeta.label}</span>
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenuTaskId(isMenuOpen ? null : task.id)}
              aria-label={`Actions for '${task.title}'`}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                aria-label={`Menu for ${task.title}`}
                className="absolute right-0 mt-1 w-48 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] shadow-lg py-1 z-20 anim-modal-enter"
              >
                {!task.completed && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenuTaskId(null);
                      onStartFocusForTask(task.subjectId, task.id);
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-2"
                  >
                    <Play className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Start focus</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => openEditForm(task)}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-2"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit task</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenMenuTaskId(null);
                    onDeleteTask(task.id);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete task</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text)]">
            Task Manager
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Quick-add assignments with natural dates, filter by course, or reschedule in Calendar view.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Task view mode"
            className="flex items-center gap-1 p-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-2)]"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 ${
                viewMode === 'list'
                  ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              aria-pressed={viewMode === 'calendar'}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 ${
                viewMode === 'calendar'
                  ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            disabled={subjects.length === 0}
            className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-[var(--on-primary)] whitespace-nowrap shrink-0 flex items-center gap-2 study-btn-press"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Natural-Language Quick-Add Bar */}
      {subjects.length > 0 && (
        <form
          onSubmit={handleQuickAddSubmit}
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2 hc-border"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Sparkles
                className="w-4 h-4 text-[var(--primary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={quickAddInputRef}
                type="text"
                aria-label="Quick add task with natural language"
                value={quickAddText}
                onChange={(e) => setQuickAddText(e.target.value)}
                placeholder='Quick add: "Draft treaty essay Friday 45m !high HIST210" (press N)'
                className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>
            <button
              type="submit"
              disabled={!quickAddText.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-45 text-[var(--on-primary)] whitespace-nowrap shrink-0 study-btn-press"
            >
              Quick Add
            </button>
          </div>

          {quickAddPreview && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)] px-1">
              <span className="font-medium text-[var(--text)]">Parsed:</span>
              <span>&ldquo;{quickAddPreview.title}&rdquo;</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{formatShortDate(quickAddPreview.deadline)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{quickAddPreview.estimatedMinutes}m</span>
              {quickAddPreview.subjectId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[var(--link)] font-semibold">
                    {subjectMap.get(quickAddPreview.subjectId)?.code}
                  </span>
                </>
              )}
              {quickAddPreview.priority && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize font-medium text-[var(--warning)]">
                    {quickAddPreview.priority} priority
                  </span>
                </>
              )}
            </div>
          )}
        </form>
      )}

      {/* Detailed Create / Edit Form Modal Panel */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4 hc-border anim-modal-enter"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              {editingTask ? 'Edit Task' : 'Create New Task'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close task form"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="task-title-input" className="block text-xs font-medium text-[var(--muted)]">
                Task title
              </label>
              <input
                id="task-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete Linear Algebra Problem Set 5"
                maxLength={160}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-subject-select" className="block text-xs font-medium text-[var(--muted)]">
                Subject
              </label>
              <select
                id="task-subject-select"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-priority-select" className="block text-xs font-medium text-[var(--muted)]">
                Priority
              </label>
              <select
                id="task-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-deadline-input" className="block text-xs font-medium text-[var(--muted)]">
                Deadline
              </label>
              <input
                id="task-deadline-input"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-estimate-input" className="block text-xs font-medium text-[var(--muted)]">
                Estimated minutes
              </label>
              <input
                id="task-estimate-input"
                type="number"
                min={5}
                max={600}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] tabular-nums"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="task-notes-input" className="block text-xs font-medium text-[var(--muted)]">
                Notes (optional)
              </label>
              <input
                id="task-notes-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key chapters, rubric checklist, or links"
                maxLength={500}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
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
              {editingTask ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      )}

      {viewMode === 'calendar' ? (
        /* 2-Week Schedule Calendar Grid with Drag-to-Reschedule */
        <section
          aria-label="2-week task & exam calendar"
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hc-border"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[var(--primary)]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-display font-semibold text-[var(--text)]">
                  2-Week Planner Grid
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Drag any pending task card to another day to reschedule its deadline.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {calendarDays.map((day) => {
              const dayTasks = tasks.filter(
                (t) =>
                  t.deadline === day.dateKey &&
                  (subjectFilter === 'all' || t.subjectId === subjectFilter),
              );
              const dayExams = exams.filter((ex) => ex.examDate === day.dateKey);
              const isDropTarget = dragTargetDate === day.dateKey;

              return (
                <div
                  key={day.dateKey}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragTargetDate !== day.dateKey) setDragTargetDate(day.dateKey);
                  }}
                  onDragLeave={() => {
                    if (dragTargetDate === day.dateKey) setDragTargetDate(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || draggingTaskId;
                    setDraggingTaskId(null);
                    setDragTargetDate(null);
                    if (!droppedId) return;
                    const task = tasks.find((t) => t.id === droppedId);
                    if (task && task.deadline !== day.dateKey) {
                      onUpdateTask({ ...task, deadline: day.dateKey });
                    }
                  }}
                  className={`min-h-[150px] rounded-[var(--radius-sm)] border p-2.5 flex flex-col gap-2 transition-colors ${
                    isDropTarget
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : day.isToday
                        ? 'border-[var(--primary)] bg-[var(--bg)]'
                        : 'border-[var(--border)] bg-[var(--bg)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-1.5">
                    <span className={day.isToday ? 'font-bold text-[var(--link)]' : 'font-medium text-[var(--muted)]'}>
                      {day.dayLabel}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                      {formatShortDate(day.dateKey)}
                    </span>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {dayExams.map((ex) => (
                      <div
                        key={ex.id}
                        className="px-2 py-1.5 rounded text-[11px] font-semibold border border-[var(--reward)] bg-[var(--reward-soft)] text-[var(--reward)]"
                      >
                        Exam: {ex.title}
                      </div>
                    ))}

                    {dayTasks.map((task) => {
                      const subject = subjectMap.get(task.subjectId);
                      const colorMeta = getSubjectColorMeta(subject?.color);
                      return (
                        <div
                          key={task.id}
                          draggable={!task.completed}
                          onDragStart={(e) => {
                            setDraggingTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                          }}
                          onDragEnd={() => {
                            setDraggingTaskId(null);
                            setDragTargetDate(null);
                          }}
                          className={`p-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] space-y-1 ${
                            task.completed ? 'opacity-65' : 'cursor-grab active:cursor-grabbing'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-[var(--muted)]">
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: colorMeta.tokenVar }}
                                aria-hidden="true"
                              />
                              {subject?.code ?? 'GEN'}
                            </span>
                            <span>{task.estimatedMinutes}m</span>
                          </div>
                          <p
                            className={`text-xs font-medium leading-snug ${
                              task.completed
                                ? 'line-through text-[var(--muted)]'
                                : 'text-[var(--text)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          {!task.completed && (
                            <div className="flex items-center justify-between pt-0.5">
                              <button
                                type="button"
                                onClick={() => onToggleTask(task.id)}
                                className="text-[10px] font-medium text-[var(--success)] hover:underline"
                              >
                                Done
                              </button>
                              <button
                                type="button"
                                onClick={() => onStartFocusForTask(task.subjectId, task.id)}
                                aria-label={`Start focus: ${task.title}`}
                                className="text-[10px] font-medium text-[var(--link)] hover:underline"
                              >
                                Focus
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          {/* Filter & Sort Toolbar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Filter tasks by status"
                className="flex items-center gap-1 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-sm)]"
              >
                {(
                  [
                    { id: 'all', label: 'All', count: counts.all },
                    { id: 'pending', label: 'Pending', count: counts.pending },
                    { id: 'completed', label: 'Completed', count: counts.completed },
                  ] as const
                ).map((status) => (
                  <button
                    key={status.id}
                    type="button"
                    onClick={() => setStatusFilter(status.id)}
                    aria-pressed={statusFilter === status.id}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      statusFilter === status.id
                        ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {status.label}{' '}
                    <span className="font-mono tabular-nums text-[var(--muted)]">
                      {status.count}
                    </span>
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
              >
                <option value="all">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
                className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
              >
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>

              <select
                aria-label="Sort tasks by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TaskSortOption)}
                className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
              >
                <option value="dueDate">Sort: Due date</option>
                <option value="priority">Sort: Priority</option>
                <option value="title">Sort: Title (A–Z)</option>
              </select>

              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)] flex items-center gap-1.5"
                >
                  <span>Due {formatShortDate(dateFilter)}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative w-full xl:w-64">
              <Search
                className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search tasks"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks (press /)"
                className="w-full pl-9 pr-3 py-2 text-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>
          </div>

          {/* Task List */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] hc-border">
            {subjects.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="flex justify-center">
                  <EmptyStateIllustration variant="subjects" />
                </div>
                <p className="text-sm font-medium text-[var(--text)]">
                  Add a subject before creating tasks
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Every assignment links to one of your courses so progress stays organized.
                </p>
                <button
                  type="button"
                  onClick={onNavigateToSubjects}
                  className="px-4 py-2 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)]"
                >
                  Go to Subjects
                </button>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="flex justify-center">
                  <EmptyStateIllustration variant="tasks" />
                </div>
                <p className="text-sm font-medium text-[var(--text)]">
                  {tasks.length === 0
                    ? 'No tasks created yet'
                    : 'No tasks match your current filters'}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {tasks.length === 0
                    ? 'Use Quick Add above or New Task to start organizing deadlines by subject.'
                    : 'Try adjusting your search or clearing filters to view all tasks.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-4 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    Clear Filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="px-4 py-2 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)]"
                  >
                    Create First Task
                  </button>
                )}
              </div>
            ) : (
              <div ref={menuContainerRef}>
                {statusFilter === 'completed' ? (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {visibleCompleted.map(renderTaskRow)}
                  </ul>
                ) : (
                  <>
                    {visiblePending.length > 0 && (
                      <ul className="divide-y divide-[var(--border-subtle)]">
                        {visiblePending.map(renderTaskRow)}
                      </ul>
                    )}

                    {/* Completed tasks collapsed by default when viewing All */}
                    {statusFilter === 'all' && visibleCompleted.length > 0 && (
                      <div className="border-t border-[var(--border)]">
                        <button
                          type="button"
                          onClick={() => setCompletedExpanded((v) => !v)}
                          aria-expanded={completedExpanded}
                          className="w-full px-5 py-3 bg-[var(--surface-2)] hover:opacity-90 flex items-center justify-between text-xs font-semibold text-[var(--muted)]"
                        >
                          <span className="flex items-center gap-2">
                            {completedExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                            <span>
                              Completed ({visibleCompleted.length})
                            </span>
                          </span>
                          <span>{completedExpanded ? 'Hide' : 'Show'}</span>
                        </button>
                        {completedExpanded && (
                          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                            {visibleCompleted.map(renderTaskRow)}
                          </ul>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
