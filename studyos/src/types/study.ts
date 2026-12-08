export type SubjectColor =
  | 'cobalt'
  | 'sky'
  | 'berry'
  | 'coral'
  | 'cyan'
  | 'slate'
  | 'bronze'
  | 'teal'
  | 'indigo'
  | 'violet'
  | 'fuchsia'
  | 'rosewood'
  | 'emerald'
  | 'amber'
  | 'rose';

export type SubjectIcon =
  | 'code'
  | 'sigma'
  | 'brain'
  | 'landmark'
  | 'flask'
  | 'book'
  | 'calculator'
  | 'globe';

export type TaskPriority = 'high' | 'medium' | 'low';
export type TimerMode = 'focus' | 'break' | 'longBreak';

export type ResolvedThemeId =
  | 'paper'
  | 'sage'
  | 'latte'
  | 'ocean'
  | 'tangerine'
  | 'cerise'
  | 'midnight'
  | 'aurora'
  | 'espresso'
  | 'contrast-light'
  | 'contrast-dark';

export type AppearanceThemeSetting = 'system' | ResolvedThemeId;
export type ThemeMode = AppearanceThemeSetting | 'light' | 'dark' | 'lavender';

export type DensityMode = 'comfortable' | 'compact';
export type MotionPreference = 'system' | 'reduced' | 'full';
export type TextSizePreference = 'normal' | 'large';
export type AmbientSoundType = 'off' | 'rain' | 'cafe' | 'whitenoise';

export type NavSection = 'dashboard' | 'tasks' | 'subjects' | 'focus' | 'analytics' | 'settings';
export type TaskSortOption = 'dueDate' | 'priority' | 'title';
export type TaskViewMode = 'list' | 'calendar';
export type BadgeId =
  | 'first_session'
  | 'five_sessions'
  | 'streak_7'
  | 'ten_hours'
  | 'all_tasks_today';

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: SubjectColor;
  icon: SubjectIcon;
  weeklyTargetMinutes: number;
  createdAtIso: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  priority: TaskPriority;
  deadline: string; // YYYY-MM-DD
  completed: boolean;
  completedDate: string; // YYYY-MM-DD or ''
  estimatedMinutes: number;
  notes: string;
  createdAtIso: string;
}

export interface FocusSession {
  id: string;
  subjectId: string;
  taskId: string;
  mode: TimerMode;
  durationMinutes: number;
  dateKey: string; // YYYY-MM-DD
  completedAtIso: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subjectId: string;
  examDate: string; // YYYY-MM-DD
  createdAtIso: string;
}

export interface UserPreferences {
  displayName: string;
  theme: AppearanceThemeSetting;
  lastLightTheme: ResolvedThemeId;
  lastDarkTheme: ResolvedThemeId;
  density: DensityMode;
  motionPref: MotionPreference;
  textSize: TextSizePreference;
  ambientSound: AmbientSoundType;
  completionChime: boolean;
  gamificationEnabled: boolean;
  dailyTaskGoal: number;
  dailyFocusMinutesGoal: number;
  focusDurationMinutes: number;
  breakDurationMinutes: number;
  longBreakDurationMinutes: number;
  sessionsBeforeLongBreak: number;
}

export interface StudyWorkspaceState {
  preferences: UserPreferences;
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: FocusSession[];
  exams: ExamItem[];
}

export interface ToastAction {
  label: string;
  onAction: () => void;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'neutral' | 'success' | 'danger';
  action?: ToastAction;
}
