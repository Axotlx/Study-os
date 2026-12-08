import {
  DocumentReference,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ExamItem,
  FocusSession,
  StudyTask,
  StudyWorkspaceState,
  Subject,
  TimerMode,
  UserPreferences,
} from '../types/study';
import {
  createDefaultSeedData,
  DEFAULT_PREFERENCES,
  getLocalDateKey,
  inferSubjectIcon,
} from '../utils/studyLogic';
import { normalizeThemeSetting } from '../utils/themeEngine';

const LOCAL_STORAGE_KEY = 'studyos_workspace_v1';

export function loadLocalWorkspace(): StudyWorkspaceState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seed = createDefaultSeedData(getLocalDateKey());
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<StudyWorkspaceState>;
    const rawPrefs = (parsed.preferences ?? {}) as Partial<UserPreferences>;
    const normalizedTheme = normalizeThemeSetting(rawPrefs.theme);
    const mergedPrefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...rawPrefs,
      theme: normalizedTheme,
    };

    const subjects: Subject[] = Array.isArray(parsed.subjects)
      ? parsed.subjects.map((s) => ({
          ...s,
          icon: inferSubjectIcon({ icon: s.icon, code: s.code }),
        }))
      : [];

    const exams: ExamItem[] = Array.isArray(parsed.exams) ? parsed.exams : [];

    return {
      preferences: mergedPrefs,
      subjects,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      exams,
    };
  } catch {
    return createDefaultSeedData(getLocalDateKey());
  }
}

export function saveLocalWorkspace(state: StudyWorkspaceState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function parseTimerMode(val: unknown): TimerMode {
  if (val === 'break' || val === 'longBreak' || val === 'focus') return val;
  return 'focus';
}

export async function loadCloudWorkspace(
  uid: string,
  localSeedFallback: StudyWorkspaceState,
): Promise<StudyWorkspaceState> {
  const userPath = `users/${uid}`;
  const subjectsPath = `users/${uid}/subjects`;
  const tasksPath = `users/${uid}/tasks`;
  const sessionsPath = `users/${uid}/focusSessions`;
  const examsPath = `users/${uid}/exams`;

  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let subjectsSnap;
  try {
    subjectsSnap = await getDocs(
      query(collection(db, subjectsPath), where('ownerId', '==', uid), limit(100)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, subjectsPath);
  }

  if (!userSnap.exists() && subjectsSnap.empty) {
    await seedCloudWorkspace(uid, localSeedFallback);
    return localSeedFallback;
  }

  let tasksSnap;
  try {
    tasksSnap = await getDocs(
      query(collection(db, tasksPath), where('ownerId', '==', uid), limit(200)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, tasksPath);
  }

  let sessionsSnap;
  try {
    sessionsSnap = await getDocs(
      query(collection(db, sessionsPath), where('ownerId', '==', uid), limit(200)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sessionsPath);
  }

  let examsSnap;
  try {
    examsSnap = await getDocs(
      query(collection(db, examsPath), where('ownerId', '==', uid), limit(60)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, examsPath);
  }

  const userData = userSnap.exists() ? userSnap.data() : null;
  const preferences: UserPreferences = userData
    ? {
        displayName: String(userData.displayName ?? localSeedFallback.preferences.displayName),
        theme: normalizeThemeSetting(userData.theme),
        lastLightTheme:
          userData.lastLightTheme && typeof userData.lastLightTheme === 'string'
            ? (normalizeThemeSetting(userData.lastLightTheme) as UserPreferences['lastLightTheme'])
            : DEFAULT_PREFERENCES.lastLightTheme,
        lastDarkTheme:
          userData.lastDarkTheme && typeof userData.lastDarkTheme === 'string'
            ? (normalizeThemeSetting(userData.lastDarkTheme) as UserPreferences['lastDarkTheme'])
            : DEFAULT_PREFERENCES.lastDarkTheme,
        density: userData.density === 'compact' ? 'compact' : 'comfortable',
        motionPref:
          userData.motionPref === 'reduced' || userData.motionPref === 'full'
            ? userData.motionPref
            : 'system',
        textSize: userData.textSize === 'large' ? 'large' : 'normal',
        ambientSound:
          userData.ambientSound === 'rain' ||
          userData.ambientSound === 'cafe' ||
          userData.ambientSound === 'whitenoise'
            ? userData.ambientSound
            : 'off',
        completionChime:
          typeof userData.completionChime === 'boolean' ? userData.completionChime : false,
        gamificationEnabled:
          typeof userData.gamificationEnabled === 'boolean' ? userData.gamificationEnabled : true,
        dailyTaskGoal: Number(userData.dailyTaskGoal ?? DEFAULT_PREFERENCES.dailyTaskGoal),
        dailyFocusMinutesGoal: Number(
          userData.dailyFocusMinutesGoal ?? DEFAULT_PREFERENCES.dailyFocusMinutesGoal,
        ),
        focusDurationMinutes: Number(
          userData.focusDurationMinutes ?? DEFAULT_PREFERENCES.focusDurationMinutes,
        ),
        breakDurationMinutes: Number(
          userData.breakDurationMinutes ?? DEFAULT_PREFERENCES.breakDurationMinutes,
        ),
        longBreakDurationMinutes: Number(
          userData.longBreakDurationMinutes ?? DEFAULT_PREFERENCES.longBreakDurationMinutes,
        ),
        sessionsBeforeLongBreak: Number(
          userData.sessionsBeforeLongBreak ?? DEFAULT_PREFERENCES.sessionsBeforeLongBreak,
        ),
      }
    : localSeedFallback.preferences;

  const subjects: Subject[] = subjectsSnap.docs.map((d) => {
    const data = d.data();
    const code = String(data.code ?? '');
    return {
      id: d.id,
      name: String(data.name ?? ''),
      code,
      color: (data.color as Subject['color']) || 'cobalt',
      icon: inferSubjectIcon({ icon: data.icon as Subject['icon'], code }),
      weeklyTargetMinutes: Number(data.weeklyTargetMinutes ?? 120),
      createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
    };
  });

  const tasks: StudyTask[] = tasksSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      subjectId: String(data.subjectId ?? ''),
      priority: (data.priority as StudyTask['priority']) || 'medium',
      deadline: String(data.deadline ?? getLocalDateKey()),
      completed: Boolean(data.completed),
      completedDate: String(data.completedDate ?? ''),
      estimatedMinutes: Number(data.estimatedMinutes ?? 30),
      notes: String(data.notes ?? ''),
      createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
    };
  });

  const sessions: FocusSession[] = sessionsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      subjectId: String(data.subjectId ?? ''),
      taskId: String(data.taskId ?? ''),
      mode: parseTimerMode(data.mode),
      durationMinutes: Number(data.durationMinutes ?? 25),
      dateKey: String(data.dateKey ?? getLocalDateKey()),
      completedAtIso: data.completedAt?.toDate ? data.completedAt.toDate().toISOString() : new Date().toISOString(),
    };
  });

  const exams: ExamItem[] = examsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      subjectId: String(data.subjectId ?? ''),
      examDate: String(data.examDate ?? getLocalDateKey()),
      createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
    };
  });

  return { preferences, subjects, tasks, sessions, exams };
}

function serializePreferences(uid: string, prefs: UserPreferences) {
  return {
    userId: uid,
    displayName: clampString(prefs.displayName, 80) || 'Student',
    theme: normalizeThemeSetting(prefs.theme),
    lastLightTheme: prefs.lastLightTheme,
    lastDarkTheme: prefs.lastDarkTheme,
    density: prefs.density,
    motionPref: prefs.motionPref,
    textSize: prefs.textSize,
    ambientSound: prefs.ambientSound,
    completionChime: prefs.completionChime,
    gamificationEnabled: prefs.gamificationEnabled,
    dailyTaskGoal: Math.min(30, Math.max(1, Math.round(prefs.dailyTaskGoal))),
    dailyFocusMinutesGoal: Math.min(720, Math.max(15, Math.round(prefs.dailyFocusMinutesGoal))),
    focusDurationMinutes: Math.min(120, Math.max(5, Math.round(prefs.focusDurationMinutes))),
    breakDurationMinutes: Math.min(45, Math.max(1, Math.round(prefs.breakDurationMinutes))),
    longBreakDurationMinutes: Math.min(60, Math.max(5, Math.round(prefs.longBreakDurationMinutes))),
    sessionsBeforeLongBreak: Math.min(8, Math.max(2, Math.round(prefs.sessionsBeforeLongBreak))),
    updatedAt: serverTimestamp(),
  };
}

export async function seedCloudWorkspace(uid: string, state: StudyWorkspaceState): Promise<void> {
  const batch = writeBatch(db);

  batch.set(doc(db, 'users', uid), serializePreferences(uid, state.preferences));

  for (const subject of state.subjects.slice(0, 20)) {
    batch.set(doc(db, `users/${uid}/subjects`, subject.id), {
      ownerId: uid,
      name: clampString(subject.name, 80),
      code: clampString(subject.code, 16),
      color: subject.color,
      icon: subject.icon,
      weeklyTargetMinutes: Math.min(2400, Math.max(30, Math.round(subject.weeklyTargetMinutes))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const task of state.tasks.slice(0, 40)) {
    batch.set(doc(db, `users/${uid}/tasks`, task.id), {
      ownerId: uid,
      title: clampString(task.title, 160),
      subjectId: task.subjectId,
      priority: task.priority,
      deadline: task.deadline,
      completed: task.completed,
      completedDate: task.completedDate,
      estimatedMinutes: Math.min(600, Math.max(5, Math.round(task.estimatedMinutes))),
      notes: task.notes.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const session of state.sessions.slice(0, 40)) {
    batch.set(doc(db, `users/${uid}/focusSessions`, session.id), {
      ownerId: uid,
      subjectId: session.subjectId,
      taskId: session.taskId,
      mode: session.mode,
      durationMinutes: Math.min(180, Math.max(1, Math.round(session.durationMinutes))),
      dateKey: session.dateKey,
      completedAt: serverTimestamp(),
    });
  }

  for (const exam of state.exams.slice(0, 20)) {
    batch.set(doc(db, `users/${uid}/exams`, exam.id), {
      ownerId: uid,
      title: clampString(exam.title, 120),
      subjectId: exam.subjectId,
      examDate: exam.examDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

async function commitChunkedDeletes(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function clearCloudWorkspace(uid: string, currentState: StudyWorkspaceState): Promise<void> {
  const refs: DocumentReference[] = [
    ...currentState.tasks.map((task) => doc(db, `users/${uid}/tasks`, task.id)),
    ...currentState.sessions.map((session) => doc(db, `users/${uid}/focusSessions`, session.id)),
    ...currentState.exams.map((exam) => doc(db, `users/${uid}/exams`, exam.id)),
    ...currentState.subjects.map((subject) => doc(db, `users/${uid}/subjects`, subject.id)),
  ];
  try {
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function syncPreferencesToCloud(uid: string, prefs: UserPreferences): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), serializePreferences(uid, prefs), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSubjectInCloud(uid: string, subject: Subject): Promise<void> {
  const path = `users/${uid}/subjects/${subject.id}`;
  try {
    await setDoc(doc(db, `users/${uid}/subjects`, subject.id), {
      ownerId: uid,
      name: clampString(subject.name, 80),
      code: clampString(subject.code, 16),
      color: subject.color,
      icon: subject.icon,
      weeklyTargetMinutes: Math.min(2400, Math.max(30, Math.round(subject.weeklyTargetMinutes))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubjectInCloud(uid: string, subject: Subject): Promise<void> {
  const path = `users/${uid}/subjects/${subject.id}`;
  try {
    await updateDoc(doc(db, `users/${uid}/subjects`, subject.id), {
      name: clampString(subject.name, 80),
      code: clampString(subject.code, 16),
      color: subject.color,
      icon: subject.icon,
      weeklyTargetMinutes: Math.min(2400, Math.max(30, Math.round(subject.weeklyTargetMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubjectInCloud(
  uid: string,
  subjectId: string,
  relatedTaskIds: string[],
  relatedExamIds: string[] = [],
): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    const refs: DocumentReference[] = [
      ...relatedTaskIds.map((taskId) => doc(db, `users/${uid}/tasks`, taskId)),
      ...relatedExamIds.map((examId) => doc(db, `users/${uid}/exams`, examId)),
      doc(db, `users/${uid}/subjects`, subjectId),
    ];
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTaskInCloud(uid: string, task: StudyTask): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  try {
    await setDoc(doc(db, `users/${uid}/tasks`, task.id), {
      ownerId: uid,
      title: clampString(task.title, 160),
      subjectId: task.subjectId,
      priority: task.priority,
      deadline: task.deadline,
      completed: task.completed,
      completedDate: task.completedDate,
      estimatedMinutes: Math.min(600, Math.max(5, Math.round(task.estimatedMinutes))),
      notes: task.notes.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskInCloud(
  uid: string,
  taskId: string,
  completed: boolean,
  completedDate: string,
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, taskId), {
      completed,
      completedDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskInCloud(uid: string, task: StudyTask): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, task.id), {
      title: clampString(task.title, 160),
      subjectId: task.subjectId,
      priority: task.priority,
      deadline: task.deadline,
      completed: task.completed,
      completedDate: task.completedDate,
      estimatedMinutes: Math.min(600, Math.max(5, Math.round(task.estimatedMinutes))),
      notes: task.notes.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInCloud(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/tasks`, taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFocusSessionInCloud(uid: string, session: FocusSession): Promise<void> {
  const path = `users/${uid}/focusSessions/${session.id}`;
  try {
    await setDoc(doc(db, `users/${uid}/focusSessions`, session.id), {
      ownerId: uid,
      subjectId: session.subjectId,
      taskId: session.taskId,
      mode: session.mode,
      durationMinutes: Math.min(180, Math.max(1, Math.round(session.durationMinutes))),
      dateKey: session.dateKey,
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFocusSessionInCloud(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/focusSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/focusSessions`, sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createExamInCloud(uid: string, exam: ExamItem): Promise<void> {
  const path = `users/${uid}/exams/${exam.id}`;
  try {
    await setDoc(doc(db, `users/${uid}/exams`, exam.id), {
      ownerId: uid,
      title: clampString(exam.title, 120),
      subjectId: exam.subjectId,
      examDate: exam.examDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExamInCloud(uid: string, exam: ExamItem): Promise<void> {
  const path = `users/${uid}/exams/${exam.id}`;
  try {
    await updateDoc(doc(db, `users/${uid}/exams`, exam.id), {
      title: clampString(exam.title, 120),
      subjectId: exam.subjectId,
      examDate: exam.examDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExamInCloud(uid: string, examId: string): Promise<void> {
  const path = `users/${uid}/exams/${examId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/exams`, examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
