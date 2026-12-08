import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  Download,
  LogIn,
  LogOut,
  Minus,
  Monitor,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  AmbientSoundType,
  AppearanceThemeSetting,
  DensityMode,
  MotionPreference,
  ResolvedThemeId,
  StudyWorkspaceState,
  TextSizePreference,
  UserPreferences,
} from '../types/study';
import { validateWorkspaceImport } from '../utils/studyLogic';
import {
  getOsMoreContrastPreference,
  isDarkTheme,
  resolveSystemTheme,
  THEME_CATALOG,
} from '../utils/themeEngine';

interface SettingsViewProps {
  workspace: StudyWorkspaceState;
  resolvedTheme: ResolvedThemeId;
  userEmail: string | null;
  syncBusy: boolean;
  syncError: string;
  onSavePreferences: (next: UserPreferences, originEl?: HTMLElement | null) => void;
  onPreviewTheme: (preview: AppearanceThemeSetting | null) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportWorkspace: (nextState: StudyWorkspaceState) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

interface StepperFieldProps {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: string;
  onChange: (val: string) => void;
}

function StepperField({
  id,
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}: StepperFieldProps) {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : min;

  const adjust = (delta: number) => {
    const next = Math.min(max, Math.max(min, safeNum + delta));
    onChange(String(next));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-medium text-[var(--muted)]">
          {label}
        </label>
        <span className="text-[11px] font-mono tabular-nums text-[var(--muted)]">
          {min}–{max} {unit}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => adjust(-step)}
          aria-label={`Decrease ${label}`}
          className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] shrink-0 study-btn-press"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <div className="relative flex-1">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 pr-14 text-sm tabular-nums rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted)] pointer-events-none">
            {unit}
          </span>
        </div>
        <button
          type="button"
          onClick={() => adjust(step)}
          aria-label={`Increase ${label}`}
          className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] shrink-0 study-btn-press"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

const SOUND_OPTIONS: { id: AmbientSoundType; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'cafe', label: 'Cafe' },
  { id: 'whitenoise', label: 'White noise' },
];

export function SettingsView({
  workspace,
  userEmail,
  syncBusy,
  syncError,
  onSavePreferences,
  onPreviewTheme,
  onSignIn,
  onSignOut,
  onImportWorkspace,
  onLoadSampleData,
  onClearAllData,
}: SettingsViewProps) {
  const { preferences } = workspace;

  const [displayName, setDisplayName] = useState(preferences.displayName);
  const [dailyTaskGoal, setDailyTaskGoal] = useState(String(preferences.dailyTaskGoal));
  const [dailyFocusMinutesGoal, setDailyFocusMinutesGoal] = useState(
    String(preferences.dailyFocusMinutesGoal),
  );
  const [focusDurationMinutes, setFocusDurationMinutes] = useState(
    String(preferences.focusDurationMinutes),
  );
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(
    String(preferences.breakDurationMinutes),
  );
  const [longBreakDurationMinutes, setLongBreakDurationMinutes] = useState(
    String(preferences.longBreakDurationMinutes),
  );
  const [sessionsBeforeLongBreak, setSessionsBeforeLongBreak] = useState(
    String(preferences.sessionsBeforeLongBreak),
  );

  const [savedNotice, setSavedNotice] = useState('');
  const [validationError, setValidationError] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const osMoreContrast = getOsMoreContrastPreference();
  const showContrastSuggestion =
    osMoreContrast &&
    preferences.theme !== 'contrast-light' &&
    preferences.theme !== 'contrast-dark';

  useEffect(() => {
    setDisplayName(preferences.displayName);
    setDailyTaskGoal(String(preferences.dailyTaskGoal));
    setDailyFocusMinutesGoal(String(preferences.dailyFocusMinutesGoal));
    setFocusDurationMinutes(String(preferences.focusDurationMinutes));
    setBreakDurationMinutes(String(preferences.breakDurationMinutes));
    setLongBreakDurationMinutes(String(preferences.longBreakDurationMinutes));
    setSessionsBeforeLongBreak(String(preferences.sessionsBeforeLongBreak));
  }, [preferences]);

  useEffect(() => {
    return () => {
      onPreviewTheme(null);
    };
  }, [onPreviewTheme]);

  const galleryOrder: AppearanceThemeSetting[] = [
    'system',
    ...THEME_CATALOG.map((t) => t.id),
  ];

  const selectTheme = (nextTheme: AppearanceThemeSetting, originEl?: HTMLElement | null) => {
    onPreviewTheme(null);
    let nextLight = preferences.lastLightTheme;
    let nextDark = preferences.lastDarkTheme;
    if (nextTheme !== 'system') {
      if (isDarkTheme(nextTheme)) {
        nextDark = nextTheme;
      } else {
        nextLight = nextTheme;
      }
    }
    onSavePreferences(
      {
        ...preferences,
        theme: nextTheme,
        lastLightTheme: nextLight,
        lastDarkTheme: nextDark,
      },
      originEl,
    );
  };

  const handleRadioKeyDown = (idx: number, e: KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % galleryOrder.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + galleryOrder.length) % galleryOrder.length;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const targetId = galleryOrder[nextIdx];
      const el = radioRefs.current[nextIdx];
      el?.focus();
      selectTheme(targetId, el ?? null);
    }
  };

  const isDirty =
    displayName.trim() !== preferences.displayName ||
    dailyTaskGoal !== String(preferences.dailyTaskGoal) ||
    dailyFocusMinutesGoal !== String(preferences.dailyFocusMinutesGoal) ||
    focusDurationMinutes !== String(preferences.focusDurationMinutes) ||
    breakDurationMinutes !== String(preferences.breakDurationMinutes) ||
    longBreakDurationMinutes !== String(preferences.longBreakDurationMinutes) ||
    sessionsBeforeLongBreak !== String(preferences.sessionsBeforeLongBreak);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const taskGoalNum = Number(dailyTaskGoal);
    const focusGoalNum = Number(dailyFocusMinutesGoal);
    const focusDurNum = Number(focusDurationMinutes);
    const breakDurNum = Number(breakDurationMinutes);
    const longBreakNum = Number(longBreakDurationMinutes);
    const cycleNum = Number(sessionsBeforeLongBreak);

    if (!trimmedName || trimmedName.length > 80) {
      setValidationError('Display name must be between 1 and 80 characters.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(taskGoalNum) || taskGoalNum < 1 || taskGoalNum > 30) {
      setValidationError('Daily task goal must be between 1 and 30.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(focusGoalNum) || focusGoalNum < 15 || focusGoalNum > 720) {
      setValidationError('Daily focus goal must be between 15 and 720 minutes.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(focusDurNum) || focusDurNum < 5 || focusDurNum > 120) {
      setValidationError('Focus timer duration must be between 5 and 120 minutes.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(breakDurNum) || breakDurNum < 1 || breakDurNum > 45) {
      setValidationError('Short break duration must be between 1 and 45 minutes.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(longBreakNum) || longBreakNum < 5 || longBreakNum > 60) {
      setValidationError('Long break duration must be between 5 and 60 minutes.');
      setSavedNotice('');
      return;
    }
    if (!Number.isFinite(cycleNum) || cycleNum < 2 || cycleNum > 8) {
      setValidationError('Sessions before long break must be between 2 and 8.');
      setSavedNotice('');
      return;
    }

    setValidationError('');
    onSavePreferences({
      ...preferences,
      displayName: trimmedName,
      dailyTaskGoal: Math.round(taskGoalNum),
      dailyFocusMinutesGoal: Math.round(focusGoalNum),
      focusDurationMinutes: Math.round(focusDurNum),
      breakDurationMinutes: Math.round(breakDurNum),
      longBreakDurationMinutes: Math.round(longBreakNum),
      sessionsBeforeLongBreak: Math.round(cycleNum),
    });
    setSavedNotice('Preferences saved.');
  };

  const handleExportJson = () => {
    setBackupError('');
    const payload = JSON.stringify(workspace, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `studyos-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupNotice('Exported workspace backup as JSON.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    setBackupNotice('');
    setBackupError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBackupError('Backup file is too large (2 MB maximum).');
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateWorkspaceImport(parsed);
      if (!result.valid) {
        setBackupError(result.error);
        return;
      }
      onImportWorkspace(result.state);
      setBackupNotice(
        `Imported ${result.state.subjects.length} subjects, ${result.state.tasks.length} tasks, and ${result.state.sessions.length} sessions.`,
      );
    } catch {
      setBackupError('Could not read backup file. Make sure it is valid StudyOS JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const systemMatchedDef =
    THEME_CATALOG.find((t) => t.id === resolveSystemTheme()) ?? THEME_CATALOG[0];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[var(--border)]">
        <h1 className="text-2xl font-display font-bold text-[var(--text)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Explore themes with live preview, tune motion and density, adjust Pomodoro intervals, and manage backups.
        </p>
      </div>

      <div className="space-y-6 max-w-4xl">
        {/* Visual Appearance & Theme Gallery */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6 hc-border">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[var(--primary)]" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-[var(--text)]">
                  Appearance &amp; Theme Gallery
                </h2>
              </div>
              <p className="text-xs text-[var(--muted)]">
                Hover or focus any card for a live app preview. Click or press Space/Enter to apply.
              </p>
            </div>
          </div>

          {showContrastSuggestion && (
            <div className="rounded-[var(--radius-sm)] border border-[var(--primary)] bg-[var(--primary-soft)] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-[var(--text)]">
                Your system prefers higher contrast. Switch to a 2px-border High Contrast theme?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => selectTheme('contrast-light', e.currentTarget)}
                  className="px-3 py-1 text-xs font-semibold rounded border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
                >
                  High Contrast Light
                </button>
                <button
                  type="button"
                  onClick={(e) => selectTheme('contrast-dark', e.currentTarget)}
                  className="px-3 py-1 text-xs font-semibold rounded bg-[var(--primary)] text-[var(--on-primary)]"
                >
                  High Contrast Dark
                </button>
              </div>
            </div>
          )}

          {/* Theme Radio-Group Grid (System first, then all 11 curated themes — 12 balanced cards) */}
          <div
            role="radiogroup"
            aria-label="Choose StudyOS appearance theme"
            onMouseLeave={() => onPreviewTheme(null)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            {/* System Card */}
            {(() => {
              const selected = preferences.theme === 'system';
              return (
                <button
                  ref={(el) => {
                    radioRefs.current[0] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={(e) => selectTheme('system', e.currentTarget)}
                  onMouseEnter={() => onPreviewTheme('system')}
                  onFocus={() => onPreviewTheme('system')}
                  onBlur={() => onPreviewTheme(null)}
                  onKeyDown={(e) => handleRadioKeyDown(0, e)}
                  className={`text-left rounded-[var(--radius-md)] border p-3 space-y-2.5 transition-all study-card-hover ${
                    selected
                      ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {/* Split Light/Dark miniature preview */}
                  <div
                    className="h-16 rounded-[var(--radius-sm)] border overflow-hidden grid grid-cols-2"
                    style={{ borderColor: systemMatchedDef.preview.border }}
                    aria-hidden="true"
                  >
                    <div className="p-2 flex flex-col justify-between" style={{ backgroundColor: '#F7F7F3' }}>
                      <div className="h-2 w-8 rounded" style={{ backgroundColor: '#1448CC' }} />
                      <div className="h-5 rounded border" style={{ backgroundColor: '#FFFFFF', borderColor: '#CBD2DC' }} />
                    </div>
                    <div className="p-2 flex flex-col justify-between" style={{ backgroundColor: '#060D17' }}>
                      <div className="h-2 w-8 rounded" style={{ backgroundColor: '#22D3EE' }} />
                      <div className="h-5 rounded border" style={{ backgroundColor: '#0E1826', borderColor: '#22334A' }} />
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
                        <span className="text-sm font-semibold text-[var(--text)]">System</span>
                      </div>
                      <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                        Follows OS · {systemMatchedDef.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]">
                        Auto
                      </span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })()}

            {/* All 11 Explicit Theme Cards */}
            {THEME_CATALOG.map((def, i) => {
              const radioIdx = i + 1;
              const selected = preferences.theme === def.id;
              return (
                <button
                  key={def.id}
                  ref={(el) => {
                    radioRefs.current[radioIdx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={(e) => selectTheme(def.id, e.currentTarget)}
                  onMouseEnter={() => onPreviewTheme(def.id)}
                  onFocus={() => onPreviewTheme(def.id)}
                  onBlur={() => onPreviewTheme(null)}
                  onKeyDown={(e) => handleRadioKeyDown(radioIdx, e)}
                  className={`text-left rounded-[var(--radius-md)] border p-3 space-y-2.5 transition-all study-card-hover ${
                    selected
                      ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {/* Miniature Dashboard Built From Card's Own Preview Palette */}
                  <div
                    className="h-16 rounded-[var(--radius-sm)] border p-2 flex gap-2"
                    style={{
                      backgroundColor: def.preview.bg,
                      borderColor: def.preview.border,
                      borderWidth: def.isHighContrast ? 2 : 1,
                    }}
                    aria-hidden="true"
                  >
                    <div
                      className="w-6 rounded-sm border flex flex-col gap-1 p-1"
                      style={{
                        backgroundColor: def.preview.surface,
                        borderColor: def.preview.border,
                      }}
                    >
                      <span className="h-1.5 w-full rounded-sm" style={{ backgroundColor: def.preview.primary }} />
                      <span className="h-1 w-3 rounded-sm" style={{ backgroundColor: def.preview.muted, opacity: 0.5 }} />
                      <span className="h-1 w-3 rounded-sm" style={{ backgroundColor: def.preview.muted, opacity: 0.5 }} />
                    </div>
                    <div className="flex-1 flex flex-col justify-between gap-1.5">
                      <div
                        className="h-5 rounded-sm border px-1.5 flex items-center justify-between"
                        style={{
                          backgroundColor: def.preview.surface,
                          borderColor: def.preview.border,
                        }}
                      >
                        <span className="h-1.5 w-10 rounded-sm" style={{ backgroundColor: def.preview.text }} />
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: def.preview.reward }} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-4 flex-1 rounded-sm border"
                          style={{
                            backgroundColor: def.preview.surface,
                            borderColor: def.preview.border,
                          }}
                        />
                        <span
                          className="h-4 w-8 rounded-sm"
                          style={{ backgroundColor: def.preview.primary }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[var(--text)] block truncate">
                        {def.name}
                      </span>
                      <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                        {def.mood}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] capitalize">
                        {def.mode}
                      </span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Density, Motion, Text Size, Timer Audio & Study Rewards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">Layout density</span>
              <div
                role="group"
                aria-label="Layout density"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)]"
              >
                {(['comfortable', 'compact'] as DensityMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={preferences.density === mode}
                    onClick={() => onSavePreferences({ ...preferences, density: mode })}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize ${
                      preferences.density === mode
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">Motion &amp; animations</span>
              <div
                role="group"
                aria-label="Motion preference"
                className="grid grid-cols-3 gap-1 p-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)]"
              >
                {(
                  [
                    { id: 'system', label: 'System' },
                    { id: 'reduced', label: 'Reduced' },
                    { id: 'full', label: 'Full' },
                  ] as { id: MotionPreference; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={preferences.motionPref === item.id}
                    onClick={() => onSavePreferences({ ...preferences, motionPref: item.id })}
                    className={`py-1.5 text-xs font-medium rounded-md ${
                      preferences.motionPref === item.id
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">Text size</span>
              <div
                role="group"
                aria-label="Text size"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)]"
              >
                {(['normal', 'large'] as TextSizePreference[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={preferences.textSize === size}
                    onClick={() => onSavePreferences({ ...preferences, textSize: size })}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize ${
                      preferences.textSize === size
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--muted)]">
                XP, levels &amp; study rewards
              </span>
              <div
                role="group"
                aria-label="Study rewards XP and levels"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg)]"
              >
                <button
                  type="button"
                  aria-pressed={preferences.gamificationEnabled}
                  onClick={() => onSavePreferences({ ...preferences, gamificationEnabled: true })}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    preferences.gamificationEnabled
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Shown
                </button>
                <button
                  type="button"
                  aria-pressed={!preferences.gamificationEnabled}
                  onClick={() => onSavePreferences({ ...preferences, gamificationEnabled: false })}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    !preferences.gamificationEnabled
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Hidden
                </button>
              </div>
            </div>

            {/* Optional Focus Timer Sounds */}
            <div className="sm:col-span-2 pt-2 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
                <Volume2 className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
                <span>Timer sounds (all off by default)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {SOUND_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={preferences.ambientSound === opt.id}
                    onClick={() => onSavePreferences({ ...preferences, ambientSound: opt.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border ${
                      preferences.ambientSound === opt.id
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)] font-semibold'
                        : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    Ambience: {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={preferences.completionChime}
                  onClick={() =>
                    onSavePreferences({
                      ...preferences,
                      completionChime: !preferences.completionChime,
                    })
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] border ${
                    preferences.completionChime
                      ? 'border-[var(--reward)] bg-[var(--reward-soft)] text-[var(--reward)] font-semibold'
                      : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Completion chime: {preferences.completionChime ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Profile, Daily Goals & Pomodoro Schedule */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6 hc-border"
        >
          <div>
            <h2 className="text-base font-display font-semibold text-[var(--text)]">
              Profile, Goals &amp; Pomodoro Schedule
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Set daily study targets and focus/break durations tailored to your routine.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="pref-name-input" className="block text-xs font-medium text-[var(--muted)]">
                Student display name
              </label>
              <input
                id="pref-name-input"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setSavedNotice('');
                }}
                maxLength={80}
                className="w-full px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)]"
              />
            </div>

            <StepperField
              id="pref-task-goal"
              label="Daily task goal"
              unit="tasks"
              min={1}
              max={30}
              step={1}
              value={dailyTaskGoal}
              onChange={(val) => {
                setDailyTaskGoal(val);
                setSavedNotice('');
              }}
            />

            <StepperField
              id="pref-focus-goal"
              label="Daily focus goal"
              unit="min"
              min={15}
              max={720}
              step={15}
              value={dailyFocusMinutesGoal}
              onChange={(val) => {
                setDailyFocusMinutesGoal(val);
                setSavedNotice('');
              }}
            />

            <StepperField
              id="pref-pomo-focus"
              label="Focus interval"
              unit="min"
              min={5}
              max={120}
              step={5}
              value={focusDurationMinutes}
              onChange={(val) => {
                setFocusDurationMinutes(val);
                setSavedNotice('');
              }}
            />

            <StepperField
              id="pref-pomo-break"
              label="Short break interval"
              unit="min"
              min={1}
              max={45}
              step={1}
              value={breakDurationMinutes}
              onChange={(val) => {
                setBreakDurationMinutes(val);
                setSavedNotice('');
              }}
            />

            <StepperField
              id="pref-pomo-long-break"
              label="Long break interval"
              unit="min"
              min={5}
              max={60}
              step={5}
              value={longBreakDurationMinutes}
              onChange={(val) => {
                setLongBreakDurationMinutes(val);
                setSavedNotice('');
              }}
            />

            <StepperField
              id="pref-pomo-cycles"
              label="Focus sessions before long break"
              unit="cycles"
              min={2}
              max={8}
              step={1}
              value={sessionsBeforeLongBreak}
              onChange={(val) => {
                setSessionsBeforeLongBreak(val);
                setSavedNotice('');
              }}
            />
          </div>

          {validationError && (
            <p role="alert" className="text-sm text-[var(--danger)] font-medium">
              {validationError}
            </p>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <span role="status" className="text-xs font-semibold text-[var(--success)]">
              {savedNotice}
            </span>
            <button
              type="submit"
              disabled={!isDirty}
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-[var(--on-primary)] study-btn-press"
            >
              {isDirty ? 'Save Preferences' : 'Preferences Saved'}
            </button>
          </div>
        </form>

        {/* Cloud Sync & Local Backup */}
        <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 hc-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[var(--link)]" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-[var(--text)]">
                  Cloud Sync &amp; Local Backup
                </h2>
              </div>
              <p className="text-xs text-[var(--muted)]">
                {userEmail
                  ? `Signed in as ${userEmail}. Tasks, subjects, exams, sessions, and settings sync to your account.`
                  : 'Local only: your data lives in this browser until you export a backup or sign in with Google to sync across devices.'}
              </p>
            </div>

            {userEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={syncBusy}
                className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-2 whitespace-nowrap shrink-0 study-btn-press"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={syncBusy}
                className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-2 whitespace-nowrap shrink-0 study-btn-press"
              >
                <LogIn className="w-4 h-4" />
                <span>{syncBusy ? 'Connecting...' : 'Sign in to sync'}</span>
              </button>
            )}
          </div>

          {syncError && (
            <p role="alert" className="text-xs text-[var(--danger)] font-medium">
              {syncError}
            </p>
          )}

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text)]">
                Export or import JSON backup
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Download a copy of your courses, tasks, exams, sessions, and settings, or restore from a file.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                aria-label="Import StudyOS JSON backup file"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {backupNotice && (
            <p role="status" className="text-xs font-semibold text-[var(--success)]">
              {backupNotice}
            </p>
          )}
          {backupError && (
            <p role="alert" className="text-xs font-semibold text-[var(--danger)]">
              {backupError}
            </p>
          )}

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text)]">
                Sample academic workspace
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Populate starter subjects, tasks, exams, and 12 weeks of focus history to explore StudyOS.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-2)] flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Load sample data</span>
            </button>
          </div>
        </section>

        {/* Separated Danger Zone */}
        <section className="rounded-[var(--radius-md)] border-2 border-[var(--danger)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-display font-semibold">Danger zone</h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text)]">
                Delete all workspace data
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Permanently remove all subjects, tasks, exams, and recorded focus sessions. Export a JSON backup first if you want to keep a copy.
              </p>
            </div>

            {!confirmClearAll && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="px-3.5 py-2 text-xs font-semibold rounded-[var(--radius-sm)] border border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete everything</span>
              </button>
            )}
          </div>

          {confirmClearAll && (
            <div
              role="alertdialog"
              aria-labelledby="danger-confirm-heading"
              className="p-4 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] border border-[var(--danger)] space-y-3 anim-modal-enter"
            >
              <p id="danger-confirm-heading" className="text-sm font-semibold text-[var(--danger)]">
                Delete all tasks, subjects, exams and sessions?
              </p>
              <p className="text-xs text-[var(--text)]">
                This clears your entire workspace ({workspace.subjects.length} subjects, {workspace.tasks.length} tasks, {workspace.exams.length} exams, and {workspace.sessions.length} sessions) and cannot be undone unless you exported a backup.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClearAll(false);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-[var(--radius-sm)] bg-[var(--danger)] text-white"
                >
                  Delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
                >
                  Keep my data
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
