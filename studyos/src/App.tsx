import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { X } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { AnalyticsView } from './components/AnalyticsView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FocusTimerView } from './components/FocusTimerView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SubjectsView } from './components/SubjectsView';
import { TasksView } from './components/TasksView';
import {
  clearCloudWorkspace,
  createExamInCloud,
  createFocusSessionInCloud,
  createSubjectInCloud,
  createTaskInCloud,
  deleteExamInCloud,
  deleteFocusSessionInCloud,
  deleteSubjectInCloud,
  deleteTaskInCloud,
  loadCloudWorkspace,
  loadLocalWorkspace,
  saveLocalWorkspace,
  seedCloudWorkspace,
  syncPreferencesToCloud,
  toggleTaskInCloud,
  updateSubjectInCloud,
  updateTaskInCloud,
} from './services/studySync';
import {
  AmbientSoundType,
  AppearanceThemeSetting,
  ExamItem,
  FocusSession,
  NavSection,
  StudyTask,
  StudyWorkspaceState,
  Subject,
  SubjectColor,
  SubjectIcon,
  TaskPriority,
  TimerMode,
  ToastMessage,
  UserPreferences,
} from './types/study';
import {
  createDefaultSeedData,
  createEmptyWorkspace,
  formatTaskCompletionCopy,
  formatTimerDisplay,
  getLocalDateKey,
  getModeDurationMinutes,
} from './utils/studyLogic';
import { playCompletionChime, stopAmbientSound, syncAmbientSound } from './utils/soundEngine';
import {
  applyDocumentAppearance,
  isDarkTheme,
  persistThemeFlag,
  resolveThemeId,
} from './utils/themeEngine';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function sendTimerNotification(completedMode: TimerMode, durationMinutes: number): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const label =
      completedMode === 'focus'
        ? 'Focus session complete'
        : completedMode === 'longBreak'
          ? 'Long break complete'
          : 'Short break complete';
    new Notification(`StudyOS: ${label}`, {
      body: `Logged ${durationMinutes} minutes. Ready for your next interval.`,
    });
  } catch {
    // Ignore notification restrictions
  }
}

function StudyOSWorkspace() {
  const [workspace, setWorkspace] = useState<StudyWorkspaceState>(() => loadLocalWorkspace());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [tasksSubjectFilter, setTasksSubjectFilter] = useState<string>('all');
  const [tasksDateFilter, setTasksDateFilter] = useState<string>('');
  const [createTaskSignal, setCreateTaskSignal] = useState<number>(0);

  // Live theme preview from Settings Theme Gallery + OS listener tick
  const [previewTheme, setPreviewTheme] = useState<AppearanceThemeSetting | null>(null);
  const [, setOsThemeTick] = useState(0);
  const revealOriginRef = useRef<HTMLElement | null>(null);

  // Firebase Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState('');

  // Pomodoro Timer state (persisted across tab navigation)
  const [timerMode, setTimerMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => workspace.preferences.focusDurationMinutes * 60,
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [completedCycleCount, setCompletedCycleCount] = useState(0);
  const [timerSubjectId, setTimerSubjectId] = useState<string>(
    () => workspace.subjects[0]?.id ?? '',
  );
  const [timerTaskId, setTimerTaskId] = useState<string>('');
  const [lastLoggedNotice, setLastLoggedNotice] = useState<string>('');

  // Global toast with Undo support
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tasksSearchRef = useRef<HTMLInputElement | null>(null);
  const tasksQuickAddRef = useRef<HTMLInputElement | null>(null);
  const pendingFocusSearchRef = useRef(false);
  const pendingFocusQuickAddRef = useRef(false);

  const todayKey = getLocalDateKey();
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;

  const activeThemeSetting = previewTheme ?? workspace.preferences.theme;
  const resolvedTheme = resolveThemeId(activeThemeSetting);

  const showToast = useCallback((nextToast: Omit<ToastMessage, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = makeId('toast');
    setToast({ ...nextToast, id });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 6500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  // Apply CSS custom-property theme, density, motion, text size + View Transitions circular reveal
  useEffect(() => {
    const originEl = revealOriginRef.current;
    revealOriginRef.current = null;
    applyDocumentAppearance({
      theme: resolvedTheme,
      density: workspace.preferences.density,
      motionPref: workspace.preferences.motionPref,
      textSize: workspace.preferences.textSize,
      originElement: originEl,
      animateReveal: Boolean(originEl),
    });
    persistThemeFlag(workspace.preferences.theme);
  }, [
    resolvedTheme,
    workspace.preferences.theme,
    workspace.preferences.density,
    workspace.preferences.motionPref,
    workspace.preferences.textSize,
  ]);

  // Listen for live OS color-scheme & high-contrast changes when set to System
  useEffect(() => {
    if (activeThemeSetting !== 'system' || !window.matchMedia) return;
    const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
    const contrastMedia = window.matchMedia('(prefers-contrast: more)');
    const bump = () => setOsThemeTick((n) => n + 1);
    darkMedia.addEventListener('change', bump);
    contrastMedia.addEventListener('change', bump);
    return () => {
      darkMedia.removeEventListener('change', bump);
      contrastMedia.removeEventListener('change', bump);
    };
  }, [activeThemeSetting]);

  // Pause aurora blur animation cleanly when tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      document.documentElement.classList.toggle('tab-hidden', document.hidden);
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Ambient focus audio: plays ONLY when enabled AND Focus timer is actively running
  useEffect(() => {
    syncAmbientSound(
      workspace.preferences.ambientSound,
      timerRunning && timerMode === 'focus',
    );
  }, [workspace.preferences.ambientSound, timerRunning, timerMode]);

  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  // Update browser tab title when timer is actively running or paused mid-block
  const totalModeSeconds = getModeDurationMinutes(timerMode, workspace.preferences) * 60;
  const timerHasElapsed = secondsLeft < totalModeSeconds;

  useEffect(() => {
    if (timerRunning || timerHasElapsed) {
      const modeWord =
        timerMode === 'focus'
          ? 'Focus'
          : timerMode === 'longBreak'
            ? 'Long Break'
            : 'Break';
      document.title = `${formatTimerDisplay(secondsLeft)} · ${modeWord} — StudyOS`;
    } else {
      document.title = 'StudyOS — Student Productivity Workspace';
    }
    return () => {
      document.title = 'StudyOS — Student Productivity Workspace';
    };
  }, [timerRunning, timerHasElapsed, timerMode, secondsLeft]);

  // Persist locally whenever workspace changes
  useEffect(() => {
    saveLocalWorkspace(workspace);
  }, [workspace]);

  // Focus task search or quick-add input after navigating via `/` or `N` shortcut
  useEffect(() => {
    if (activeSection !== 'tasks') return;
    if (pendingFocusSearchRef.current) {
      pendingFocusSearchRef.current = false;
      window.requestAnimationFrame(() => {
        tasksSearchRef.current?.focus();
      });
    } else if (pendingFocusQuickAddRef.current) {
      pendingFocusQuickAddRef.current = false;
      window.requestAnimationFrame(() => {
        if (tasksQuickAddRef.current) {
          tasksQuickAddRef.current.focus();
        } else {
          setCreateTaskSignal((s) => s + 1);
        }
      });
    }
  }, [activeSection]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setSyncBusy(true);
        setSyncError('');
        try {
          const cloudState = await loadCloudWorkspace(user.uid, workspaceRef.current);
          setWorkspace(cloudState);
        } catch {
          setSyncError('Unable to sync cloud workspace right now. Your local copy remains safe.');
        } finally {
          setSyncBusy(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  const recordSession = useCallback(
    (mode: TimerMode, durationMinutes: number) => {
      const dateKey = getLocalDateKey();
      const clampedMinutes = Math.min(180, Math.max(1, Math.round(durationMinutes)));
      const newSession: FocusSession = {
        id: makeId('sess'),
        subjectId: timerSubjectId,
        taskId: timerTaskId,
        mode,
        durationMinutes: clampedMinutes,
        dateKey,
        completedAtIso: new Date().toISOString(),
      };
      setWorkspace((prev) => ({
        ...prev,
        sessions: [newSession, ...prev.sessions],
      }));
      const modeLabel =
        mode === 'focus' ? 'focus' : mode === 'longBreak' ? 'long break' : 'short break';
      setLastLoggedNotice(
        `Logged ${clampedMinutes}-minute ${modeLabel} session${
          timerSubjectId ? '' : ' (general)'
        }.`,
      );
      if (currentUser) {
        void createFocusSessionInCloud(currentUser.uid, newSession);
      }
    },
    [currentUser, timerSubjectId, timerTaskId],
  );

  const getNextModeAfterCompletion = useCallback(
    (completedMode: TimerMode, currentCycleCount: number): { nextMode: TimerMode; nextCycleCount: number } => {
      if (completedMode === 'focus') {
        const nextCycleCount = currentCycleCount + 1;
        const threshold = Math.max(2, workspaceRef.current.preferences.sessionsBeforeLongBreak);
        const nextMode: TimerMode = nextCycleCount % threshold === 0 ? 'longBreak' : 'break';
        return { nextMode, nextCycleCount };
      }
      return { nextMode: 'focus', nextCycleCount: currentCycleCount };
    },
    [],
  );

  // Countdown tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          const duration = getModeDurationMinutes(timerMode, workspaceRef.current.preferences);
          recordSession(timerMode, duration);
          if (workspaceRef.current.preferences.completionChime) {
            playCompletionChime();
          }
          sendTimerNotification(timerMode, duration);

          const { nextMode, nextCycleCount } = getNextModeAfterCompletion(
            timerMode,
            completedCycleCount,
          );
          setCompletedCycleCount(nextCycleCount);
          setTimerMode(nextMode);
          return getModeDurationMinutes(nextMode, workspaceRef.current.preferences) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerMode, completedCycleCount, recordSession, getNextModeAfterCompletion]);

  // Global keyboard shortcuts: N (quick-add task), / (search tasks), Space (start/pause timer on Focus view)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        if (workspaceRef.current.subjects.length === 0) return;
        e.preventDefault();
        setTasksSubjectFilter('all');
        setTasksDateFilter('');
        if (activeSection === 'tasks') {
          if (tasksQuickAddRef.current) {
            tasksQuickAddRef.current.focus();
          } else {
            setCreateTaskSignal((s) => s + 1);
          }
        } else {
          pendingFocusQuickAddRef.current = true;
          setActiveSection('tasks');
        }
      } else if (e.key === '/') {
        e.preventDefault();
        if (activeSection === 'tasks') {
          tasksSearchRef.current?.focus();
        } else {
          pendingFocusSearchRef.current = true;
          setActiveSection('tasks');
        }
      } else if (e.code === 'Space' && activeSection === 'focus') {
        e.preventDefault();
        setTimerRunning((r) => !r);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection]);

  const handleSelectTimerMode = (nextMode: TimerMode) => {
    setTimerRunning(false);
    setTimerMode(nextMode);
    setSecondsLeft(getModeDurationMinutes(nextMode, workspace.preferences) * 60);
    setLastLoggedNotice('');
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(getModeDurationMinutes(timerMode, workspace.preferences) * 60);
    setLastLoggedNotice('');
  };

  const handleLogElapsedSession = () => {
    const totalSeconds = getModeDurationMinutes(timerMode, workspace.preferences) * 60;
    const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
    if (elapsedSeconds === 0) return;

    setTimerRunning(false);
    const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    recordSession(timerMode, loggedMinutes);
    if (workspaceRef.current.preferences.completionChime) {
      playCompletionChime();
    }

    const { nextMode, nextCycleCount } = getNextModeAfterCompletion(
      timerMode,
      completedCycleCount,
    );
    setCompletedCycleCount(nextCycleCount);
    setTimerMode(nextMode);
    setSecondsLeft(getModeDurationMinutes(nextMode, workspace.preferences) * 60);
  };

  const handleSavePreferences = (next: UserPreferences, originEl?: HTMLElement | null) => {
    if (originEl) {
      revealOriginRef.current = originEl;
    }
    setWorkspace((prev) => ({
      ...prev,
      preferences: next,
    }));
    if (!timerRunning && !timerHasElapsed) {
      setSecondsLeft(getModeDurationMinutes(timerMode, next) * 60);
    }
    if (currentUser) {
      void syncPreferencesToCloud(currentUser.uid, next);
    }
  };

  const handleQuickToggleTheme = (originEl: HTMLElement | null) => {
    const currentlyDark = isDarkTheme(resolvedTheme);
    const nextTheme = currentlyDark
      ? workspace.preferences.lastLightTheme
      : workspace.preferences.lastDarkTheme;
    handleSavePreferences(
      {
        ...workspace.preferences,
        theme: nextTheme,
      },
      originEl,
    );
  };

  const handleUpdateSoundPreferences = (patch: {
    ambientSound?: AmbientSoundType;
    completionChime?: boolean;
  }) => {
    handleSavePreferences({
      ...workspace.preferences,
      ...patch,
    });
  };

  const handleToggleTask = (taskId: string) => {
    const existing = workspaceRef.current.tasks.find((t) => t.id === taskId);
    if (!existing) return;
    const prevCompleted = existing.completed;
    const prevCompletedDate = existing.completedDate;
    const nextCompleted = !prevCompleted;
    const nextCompletedDate = nextCompleted ? getLocalDateKey() : '';

    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, completed: nextCompleted, completedDate: nextCompletedDate }
          : t,
      ),
    }));

    if (currentUser) {
      void toggleTaskInCloud(currentUser.uid, taskId, nextCompleted, nextCompletedDate);
    }

    showToast({
      message: nextCompleted
        ? formatTaskCompletionCopy(existing.title)
        : `Reopened "${existing.title}"`,
      tone: 'success',
      action: {
        label: 'Undo',
        onAction: () => {
          setWorkspace((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId
                ? { ...t, completed: prevCompleted, completedDate: prevCompletedDate }
                : t,
            ),
          }));
          if (currentUser) {
            void toggleTaskInCloud(currentUser.uid, taskId, prevCompleted, prevCompletedDate);
          }
          dismissToast();
        },
      },
    });
  };

  const handleCreateTask = (input: {
    title: string;
    subjectId: string;
    priority: TaskPriority;
    deadline: string;
    estimatedMinutes: number;
    notes: string;
  }) => {
    const newTask: StudyTask = {
      id: makeId('task'),
      title: input.title,
      subjectId: input.subjectId,
      priority: input.priority,
      deadline: input.deadline,
      completed: false,
      completedDate: '',
      estimatedMinutes: input.estimatedMinutes,
      notes: input.notes,
      createdAtIso: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    if (currentUser) {
      void createTaskInCloud(currentUser.uid, newTask);
    }
  };

  const handleUpdateTask = (updated: StudyTask) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
    }));
    if (currentUser) {
      void updateTaskInCloud(currentUser.uid, updated);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    const targetIndex = workspaceRef.current.tasks.findIndex((t) => t.id === taskId);
    const deletedTask = workspaceRef.current.tasks[targetIndex];
    if (!deletedTask) return;

    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    if (timerTaskId === taskId) {
      setTimerTaskId('');
    }
    if (currentUser) {
      void deleteTaskInCloud(currentUser.uid, taskId);
    }

    showToast({
      message: `Deleted "${deletedTask.title}"`,
      tone: 'neutral',
      action: {
        label: 'Undo',
        onAction: () => {
          setWorkspace((prev) => {
            if (prev.tasks.some((t) => t.id === deletedTask.id)) return prev;
            const nextTasks = prev.tasks.slice();
            nextTasks.splice(Math.min(targetIndex, nextTasks.length), 0, deletedTask);
            return { ...prev, tasks: nextTasks };
          });
          if (currentUser) {
            void createTaskInCloud(currentUser.uid, deletedTask);
          }
          dismissToast();
        },
      },
    });
  };

  const handleCreateSubject = (input: {
    name: string;
    code: string;
    color: SubjectColor;
    icon: SubjectIcon;
    weeklyTargetMinutes: number;
  }) => {
    const newSubject: Subject = {
      id: makeId('sub'),
      name: input.name,
      code: input.code,
      color: input.color,
      icon: input.icon,
      weeklyTargetMinutes: input.weeklyTargetMinutes,
      createdAtIso: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
    }));
    if (!timerSubjectId) {
      setTimerSubjectId(newSubject.id);
    }
    if (currentUser) {
      void createSubjectInCloud(currentUser.uid, newSubject);
    }
  };

  const handleUpdateSubject = (updated: Subject) => {
    setWorkspace((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
    }));
    if (currentUser) {
      void updateSubjectInCloud(currentUser.uid, updated);
    }
  };

  const handleDeleteSubject = (subjectId: string) => {
    const snapshot = workspaceRef.current;
    const relatedTaskIds = snapshot.tasks
      .filter((t) => t.subjectId === subjectId)
      .map((t) => t.id);
    const relatedExamIds = snapshot.exams
      .filter((ex) => ex.subjectId === subjectId)
      .map((ex) => ex.id);

    setWorkspace((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      tasks: prev.tasks.filter((t) => t.subjectId !== subjectId),
      exams: prev.exams.filter((ex) => ex.subjectId !== subjectId),
    }));

    if (timerSubjectId === subjectId) {
      setTimerSubjectId('');
      setTimerTaskId('');
    }
    if (currentUser) {
      void deleteSubjectInCloud(currentUser.uid, subjectId, relatedTaskIds, relatedExamIds);
    }
  };

  const handleCreateExam = (input: {
    title: string;
    subjectId: string;
    examDate: string;
  }) => {
    const newExam: ExamItem = {
      id: makeId('exam'),
      title: input.title,
      subjectId: input.subjectId,
      examDate: input.examDate,
      createdAtIso: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      exams: [...prev.exams, newExam],
    }));
    if (currentUser) {
      void createExamInCloud(currentUser.uid, newExam);
    }
    showToast({ message: `Added "${newExam.title}" to Exam Countdown.`, tone: 'success' });
  };

  const handleDeleteExam = (examId: string) => {
    const existing = workspaceRef.current.exams.find((e) => e.id === examId);
    setWorkspace((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== examId),
    }));
    if (currentUser) {
      void deleteExamInCloud(currentUser.uid, examId);
    }
    if (existing) {
      showToast({
        message: `Removed exam "${existing.title}"`,
        tone: 'neutral',
        action: {
          label: 'Undo',
          onAction: () => {
            setWorkspace((prev) => ({
              ...prev,
              exams: prev.exams.some((e) => e.id === existing.id)
                ? prev.exams
                : [...prev.exams, existing],
            }));
            if (currentUser) {
              void createExamInCloud(currentUser.uid, existing);
            }
            dismissToast();
          },
        },
      });
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
    if (currentUser) {
      void deleteFocusSessionInCloud(currentUser.uid, sessionId);
    }
  };

  const handleSignIn = async () => {
    setSyncBusy(true);
    setSyncError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.',
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSignOut = async () => {
    setSyncBusy(true);
    setSyncError('');
    try {
      await signOut(auth);
    } finally {
      setSyncBusy(false);
    }
  };

  const handleLoadSampleData = async () => {
    const previous = workspaceRef.current;
    const seed = createDefaultSeedData(getLocalDateKey());
    const mergedState: StudyWorkspaceState = {
      ...seed,
      preferences: { ...previous.preferences },
    };
    setWorkspace(mergedState);
    setTimerRunning(false);
    setTimerMode('focus');
    setCompletedCycleCount(0);
    setSecondsLeft(mergedState.preferences.focusDurationMinutes * 60);
    setTimerSubjectId(mergedState.subjects[0]?.id ?? '');
    setTimerTaskId('');
    setLastLoggedNotice('');
    if (currentUser) {
      await clearCloudWorkspace(currentUser.uid, previous);
      await seedCloudWorkspace(currentUser.uid, mergedState);
    }
    showToast({ message: 'Loaded sample academic workspace.', tone: 'success' });
  };

  const handleClearAllData = async () => {
    const previous = workspaceRef.current;
    const emptyState = createEmptyWorkspace(previous.preferences);
    setWorkspace(emptyState);
    setTimerRunning(false);
    setTimerMode('focus');
    setCompletedCycleCount(0);
    setSecondsLeft(emptyState.preferences.focusDurationMinutes * 60);
    setTimerSubjectId('');
    setTimerTaskId('');
    setLastLoggedNotice('');
    if (currentUser) {
      await clearCloudWorkspace(currentUser.uid, previous);
    }
    showToast({ message: 'Deleted all subjects, tasks, exams, and sessions.', tone: 'danger' });
  };

  const handleImportWorkspace = async (imported: StudyWorkspaceState) => {
    const previous = workspaceRef.current;
    setWorkspace(imported);
    setTimerRunning(false);
    setTimerMode('focus');
    setCompletedCycleCount(0);
    setSecondsLeft(imported.preferences.focusDurationMinutes * 60);
    setTimerSubjectId(imported.subjects[0]?.id ?? '');
    setTimerTaskId('');
    setLastLoggedNotice('');
    if (currentUser) {
      await clearCloudWorkspace(currentUser.uid, previous);
      await seedCloudWorkspace(currentUser.uid, imported);
    }
    showToast({ message: 'Restored workspace from JSON backup.', tone: 'success' });
  };

  const pendingTasksCount = useMemo(
    () => workspace.tasks.filter((t) => !t.completed).length,
    [workspace.tasks],
  );

  const timerSubjectCode = useMemo(
    () => workspace.subjects.find((s) => s.id === timerSubjectId)?.code,
    [workspace.subjects, timerSubjectId],
  );

  const navigateTo = (section: NavSection) => {
    setTasksSubjectFilter('all');
    setTasksDateFilter('');
    setActiveSection(section);
  };

  return (
    <div className="min-h-screen theme-atmosphere-shell flex flex-col lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onNavigate={navigateTo}
        displayName={workspace.preferences.displayName}
        themeSetting={activeThemeSetting}
        resolvedTheme={resolvedTheme}
        onQuickToggleTheme={handleQuickToggleTheme}
        pendingTasksCount={pendingTasksCount}
        timerRunning={timerRunning}
        timerHasElapsed={timerHasElapsed}
        timerMode={timerMode}
        timerDisplay={formatTimerDisplay(secondsLeft)}
        timerSubjectCode={timerSubjectCode}
        onToggleTimerRunning={() => setTimerRunning((r) => !r)}
        userEmail={currentUser?.email ?? null}
        syncBusy={syncBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="theme-atmosphere-main relative flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-10">
        <div key={activeSection} className="relative z-10 max-w-6xl mx-auto anim-page-enter">
          {activeSection === 'dashboard' && (
            <DashboardView
              todayKey={todayKey}
              resolvedTheme={resolvedTheme}
              preferences={workspace.preferences}
              subjects={workspace.subjects}
              tasks={workspace.tasks}
              sessions={workspace.sessions}
              exams={workspace.exams}
              onToggleTask={handleToggleTask}
              onNavigate={navigateTo}
              onOpenTasksForDate={(dateKey) => {
                setTasksSubjectFilter('all');
                setTasksDateFilter(dateKey);
                setActiveSection('tasks');
              }}
              onOpenNewTask={() => {
                setTasksSubjectFilter('all');
                setTasksDateFilter('');
                setActiveSection('tasks');
                setCreateTaskSignal((s) => s + 1);
              }}
              onStartFocusForSubject={(subjectId, taskId) => {
                setTimerSubjectId(subjectId);
                setTimerTaskId(taskId ?? '');
                setActiveSection('focus');
              }}
              onCreateExam={handleCreateExam}
              onDeleteExam={handleDeleteExam}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'tasks' && (
            <TasksView
              key={`${tasksSubjectFilter}_${tasksDateFilter}`}
              todayKey={todayKey}
              subjects={workspace.subjects}
              tasks={workspace.tasks}
              exams={workspace.exams}
              initialFilterSubjectId={tasksSubjectFilter}
              initialFilterDateKey={tasksDateFilter}
              openCreateModalSignal={createTaskSignal}
              searchInputRef={tasksSearchRef}
              quickAddInputRef={tasksQuickAddRef}
              onCreateTask={handleCreateTask}
              onUpdateTask={handleUpdateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onStartFocusForTask={(subjectId, taskId) => {
                setTimerSubjectId(subjectId);
                setTimerTaskId(taskId);
                setActiveSection('focus');
              }}
              onNavigateToSubjects={() => setActiveSection('subjects')}
            />
          )}

          {activeSection === 'subjects' && (
            <SubjectsView
              todayKey={todayKey}
              motionPref={workspace.preferences.motionPref}
              subjects={workspace.subjects}
              tasks={workspace.tasks}
              sessions={workspace.sessions}
              onCreateSubject={handleCreateSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
              onViewSubjectTasks={(subjectId) => {
                setTasksDateFilter('');
                setTasksSubjectFilter(subjectId);
                setActiveSection('tasks');
              }}
              onStartFocusForSubject={(subjectId) => {
                setTimerSubjectId(subjectId);
                setTimerTaskId('');
                setActiveSection('focus');
              }}
            />
          )}

          {activeSection === 'focus' && (
            <FocusTimerView
              todayKey={todayKey}
              resolvedTheme={resolvedTheme}
              preferences={workspace.preferences}
              subjects={workspace.subjects}
              tasks={workspace.tasks}
              sessions={workspace.sessions}
              mode={timerMode}
              secondsLeft={secondsLeft}
              running={timerRunning}
              completedCycleCount={completedCycleCount}
              selectedSubjectId={timerSubjectId}
              selectedTaskId={timerTaskId}
              lastLoggedNotice={lastLoggedNotice}
              onSelectMode={handleSelectTimerMode}
              onToggleRunning={() => setTimerRunning((r) => !r)}
              onResetTimer={handleResetTimer}
              onLogElapsedSession={handleLogElapsedSession}
              onChangeSubject={(subId) => {
                setTimerSubjectId(subId);
                setTimerTaskId('');
              }}
              onChangeTask={setTimerTaskId}
              onDeleteSession={handleDeleteSession}
              onUpdateSoundPreferences={handleUpdateSoundPreferences}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              todayKey={todayKey}
              preferences={workspace.preferences}
              subjects={workspace.subjects}
              tasks={workspace.tasks}
              sessions={workspace.sessions}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              workspace={workspace}
              resolvedTheme={resolvedTheme}
              userEmail={currentUser?.email ?? null}
              syncBusy={syncBusy}
              syncError={syncError}
              onSavePreferences={handleSavePreferences}
              onPreviewTheme={setPreviewTheme}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onImportWorkspace={handleImportWorkspace}
              onLoadSampleData={handleLoadSampleData}
              onClearAllData={handleClearAllData}
            />
          )}
        </div>
      </main>

      {/* Token-styled Global Toast with Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-auto rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] px-4 py-3 flex items-center justify-between gap-3 hc-border anim-toast-enter"
          style={{ boxShadow: 'var(--elev-1)' }}
        >
          <span className="text-xs sm:text-sm font-medium truncate">{toast.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {toast.action && (
              <button
                type="button"
                onClick={toast.action.onAction}
                className="px-2.5 py-1 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] study-btn-press"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="w-7 h-7 flex items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyOSWorkspace />
    </ErrorBoundary>
  );
}
