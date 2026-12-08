import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  LayoutDashboard,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Pause,
  Play,
  Settings,
  Sun,
  Timer,
} from 'lucide-react';
import { AppearanceThemeSetting, NavSection, ResolvedThemeId, TimerMode } from '../types/study';
import { getThemeDefinition, isDarkTheme } from '../utils/themeEngine';
import { StudyOSLogo } from './Illustrations';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  displayName: string;
  themeSetting: AppearanceThemeSetting;
  resolvedTheme: ResolvedThemeId;
  onQuickToggleTheme: (originEl: HTMLElement | null) => void;
  pendingTasksCount: number;
  timerRunning: boolean;
  timerHasElapsed: boolean;
  timerMode: TimerMode;
  timerDisplay: string;
  timerSubjectCode?: string;
  onToggleTimerRunning: () => void;
  userEmail: string | null;
  syncBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const AVATAR_SRC = '/src/assets/images/avatar_student_profile_1796747807560.jpg';

const PRIMARY_NAV_ITEMS: {
  id: NavSection;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', mobileLabel: 'Tasks', icon: CheckSquare },
  { id: 'subjects', label: 'Subjects', mobileLabel: 'Subjects', icon: BookOpen },
  { id: 'focus', label: 'Focus Timer', mobileLabel: 'Focus', icon: Timer },
  { id: 'analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: BarChart3 },
];

export function Sidebar({
  activeSection,
  onNavigate,
  displayName,
  themeSetting,
  resolvedTheme,
  onQuickToggleTheme,
  pendingTasksCount,
  timerRunning,
  timerHasElapsed,
  timerMode,
  timerDisplay,
  timerSubjectCode,
  onToggleTimerRunning,
  userEmail,
  syncBusy,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  const [avatarError, setAvatarError] = useState(false);

  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'S';

  const activeDef = getThemeDefinition(resolvedTheme);
  const darkActive = isDarkTheme(resolvedTheme);
  const ThemeIcon = themeSetting === 'system' ? Monitor : darkActive ? Moon : Sun;
  const themeStateLabel =
    themeSetting === 'system'
      ? `System (${activeDef.name})`
      : `${darkActive ? 'Dark' : 'Light'} · ${activeDef.name}`;
  const nextToggleLabel = darkActive ? 'Switch to light theme' : 'Switch to dark theme';

  const showMiniTimer = (timerRunning || timerHasElapsed) && activeSection !== 'focus';
  const modeLabel =
    timerMode === 'focus' ? 'Focus' : timerMode === 'longBreak' ? 'Long break' : 'Break';

  return (
    <>
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-30">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="min-h-[44px] flex items-center gap-2 text-left rounded-lg pr-2"
        >
          <StudyOSLogo size={28} />
          <span className="font-display font-bold text-base text-[var(--text)]">
            StudyOS
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {showMiniTimer && (
            <div className="flex items-center rounded-lg border border-[var(--primary)] bg-[var(--primary-soft)] overflow-hidden">
              <button
                type="button"
                onClick={onToggleTimerRunning}
                aria-label={timerRunning ? 'Pause focus timer' : 'Resume focus timer'}
                className="w-11 h-11 flex items-center justify-center text-[var(--link)] hover:opacity-80"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('focus')}
                aria-label={`Open focus timer (${timerDisplay} remaining)`}
                className="pr-2.5 h-11 font-mono text-xs font-semibold tabular-nums text-[var(--text)]"
              >
                {timerDisplay}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={(e) => onQuickToggleTheme(e.currentTarget)}
            aria-label={`${themeStateLabel}. ${nextToggleLabel}`}
            className="w-11 h-11 flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] study-btn-press"
          >
            <ThemeIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Open Settings"
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            className={`w-11 h-11 flex items-center justify-center rounded-lg border study-btn-press ${
              activeSection === 'settings'
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] min-h-screen sticky top-0 h-screen z-20">
        <div className="flex flex-col h-full justify-between p-4">
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="flex items-center gap-2.5 text-left rounded-lg"
              >
                <StudyOSLogo size={32} />
                <span className="font-display font-bold text-lg text-[var(--text)] whitespace-nowrap">
                  StudyOS
                </span>
              </button>
            </div>

            <nav aria-label="Primary navigation" className="space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-sm)] text-sm font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--primary-soft)] text-[var(--link)] font-semibold'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'tasks' && pendingTasksCount > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
                        {pendingTasksCount}
                        <span className="sr-only"> pending tasks</span>
                      </span>
                    )}
                    {item.id === 'focus' && (timerRunning || timerHasElapsed) && (
                      <span className="font-mono text-xs tabular-nums text-[var(--link)] font-semibold">
                        {timerDisplay}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Interactive Mini-Timer Widget when away from Focus view */}
            {showMiniTimer && (
              <div
                aria-label="Active study timer"
                className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-2)] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--link)]">
                    {modeLabel} {timerSubjectCode ? `· ${timerSubjectCode}` : ''}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--muted)]">
                    {timerRunning ? 'Running' : 'Paused'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('focus')}
                    className="font-mono text-lg font-bold tabular-nums text-[var(--text)] hover:underline"
                  >
                    {timerDisplay}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTimerRunning}
                    aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                    className="px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--on-primary)] text-xs font-medium flex items-center gap-1 study-btn-press"
                  >
                    {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{timerRunning ? 'Pause' : 'Resume'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                {!avatarError ? (
                  <img
                    src={AVATAR_SRC}
                    alt={`${displayName} profile`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-9 h-9 rounded-[var(--radius-sm)] object-cover border border-[var(--border)] shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--surface-2)] text-[var(--text)] font-semibold text-xs flex items-center justify-center shrink-0 border border-[var(--border)]">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text)] truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {userEmail ? userEmail : 'Browser storage'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open Settings"
                aria-current={activeSection === 'settings' ? 'page' : undefined}
                title="Settings & Appearance"
                className={`w-9 h-9 flex items-center justify-center rounded-[var(--radius-sm)] border transition-colors shrink-0 study-btn-press ${
                  activeSection === 'settings'
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--link)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 px-1">
              <button
                type="button"
                onClick={(e) => onQuickToggleTheme(e.currentTarget)}
                aria-label={`${themeStateLabel}. ${nextToggleLabel}`}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] study-btn-press"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ThemeIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{themeStateLabel}</span>
                </span>
                <span className="text-[11px] text-[var(--link)] font-semibold shrink-0 ml-1">
                  {darkActive ? 'Light' : 'Dark'}
                </span>
              </button>

              {userEmail ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={syncBusy}
                  aria-label="Sign out of Google sync"
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] study-btn-press"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={syncBusy}
                  aria-label="Sign in with Google to sync workspace"
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] study-btn-press"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{syncBusy ? 'Connecting...' : 'Sign in to sync'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (5 Primary Items, >= 44px hit targets) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="grid grid-cols-5 h-15">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={
                  item.id === 'tasks' && pendingTasksCount > 0
                    ? `${item.label} (${pendingTasksCount} pending tasks)`
                    : item.label
                }
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-[var(--link)] font-semibold' : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full px-1">{item.mobileLabel}</span>
                {item.id === 'tasks' && pendingTasksCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-[var(--primary)] text-[var(--on-primary)] font-mono text-[10px] leading-4 text-center tabular-nums"
                  >
                    {pendingTasksCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
