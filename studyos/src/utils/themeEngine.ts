import {
  AppearanceThemeSetting,
  DensityMode,
  MotionPreference,
  ResolvedThemeId,
  TextSizePreference,
} from '../types/study';

export interface ThemeDefinition {
  id: ResolvedThemeId;
  name: string;
  mode: 'light' | 'dark';
  mood: string;
  isHighContrast?: boolean;
  preview: {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    primary: string;
    reward: string;
    border: string;
  };
}

export const LIGHT_THEMES: ResolvedThemeId[] = [
  'paper',
  'sage',
  'latte',
  'ocean',
  'tangerine',
  'cerise',
  'contrast-light',
];

export const DARK_THEMES: ResolvedThemeId[] = [
  'midnight',
  'aurora',
  'espresso',
  'contrast-dark',
];

export const THEME_CATALOG: ThemeDefinition[] = [
  {
    id: 'paper',
    name: 'Bauhaus Studio',
    mode: 'light',
    mood: 'Crisp alabaster · ultramarine cobalt',
    preview: {
      bg: '#F7F7F3',
      surface: '#FFFFFF',
      text: '#13161C',
      muted: '#4A505E',
      primary: '#1448CC',
      reward: '#B84209',
      border: '#CBD2DC',
    },
  },
  {
    id: 'sage',
    name: 'Matcha Botanical',
    mode: 'light',
    mood: 'Verdant library · soft celadon wash',
    preview: {
      bg: '#EFF5ED',
      surface: '#FFFFFF',
      text: '#132619',
      muted: '#445C4B',
      primary: '#1F6E47',
      reward: '#A95007',
      border: '#C0D4C4',
    },
  },
  {
    id: 'latte',
    name: 'Terracotta Press',
    mode: 'light',
    mood: 'Warm parchment · sienna & teal ink',
    preview: {
      bg: '#FAF3EA',
      surface: '#FFFDF8',
      text: '#281A12',
      muted: '#604B3D',
      primary: '#B63B14',
      reward: '#0D6C69',
      border: '#DCCBB7',
    },
  },
  {
    id: 'ocean',
    name: 'Coral Lagoon',
    mode: 'light',
    mood: 'Sunlit seafoam · deep lagoon wave',
    preview: {
      bg: '#EEFAF8',
      surface: '#FFFFFF',
      text: '#0E3B39',
      muted: '#355E5C',
      primary: '#0B6B73',
      reward: '#B53D18',
      border: '#B3DBD6',
    },
  },
  {
    id: 'tangerine',
    name: 'Tangerine Pop',
    mode: 'light',
    mood: 'Warm chalk · vermilion & cerulean',
    preview: {
      bg: '#FFF7F0',
      surface: '#FFFFFF',
      text: '#23150E',
      muted: '#63483A',
      primary: '#C2390A',
      reward: '#0B5E9E',
      border: '#E5CAB9',
    },
  },
  {
    id: 'cerise',
    name: 'Risograph Print',
    mode: 'light',
    mood: 'Blush paper · berry & jade ink',
    preview: {
      bg: '#FDF3F5',
      surface: '#FFFFFF',
      text: '#27121A',
      muted: '#644551',
      primary: '#AE1B4E',
      reward: '#0B6E53',
      border: '#E4C4CE',
    },
  },
  {
    id: 'midnight',
    name: 'Abyssal Cyan',
    mode: 'dark',
    mood: 'Deep ocean slate · electric cyan',
    preview: {
      bg: '#060D17',
      surface: '#0E1826',
      text: '#EFF6FF',
      muted: '#94A8BF',
      primary: '#22D3EE',
      reward: '#FBBF24',
      border: '#22334A',
    },
  },
  {
    id: 'aurora',
    name: 'Solaris Mint',
    mode: 'dark',
    mood: 'Night obsidian · mint & coral glow',
    preview: {
      bg: '#081316',
      surface: '#102025',
      text: '#E9FBF7',
      muted: '#99C2BD',
      primary: '#2DD4BF',
      reward: '#FB923C',
      border: '#233F46',
    },
  },
  {
    id: 'espresso',
    name: 'Espresso Amber',
    mode: 'dark',
    mood: 'Dark roast · marigold & mint aura',
    preview: {
      bg: '#140F0C',
      surface: '#1F1814',
      text: '#F8EFE6',
      muted: '#C2AE9F',
      primary: '#F59E0B',
      reward: '#34D399',
      border: '#3C2E26',
    },
  },
  {
    id: 'contrast-light',
    name: 'High Contrast Light',
    mode: 'light',
    mood: 'Pure white & black · 2px borders',
    isHighContrast: true,
    preview: {
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#000000',
      muted: '#000000',
      primary: '#000000',
      reward: '#7A3E00',
      border: '#000000',
    },
  },
  {
    id: 'contrast-dark',
    name: 'High Contrast Dark',
    mode: 'dark',
    mood: 'Pure black & white · #FFD60A focus',
    isHighContrast: true,
    preview: {
      bg: '#000000',
      surface: '#000000',
      text: '#FFFFFF',
      muted: '#E5E5E5',
      primary: '#FFFFFF',
      reward: '#FFD60A',
      border: '#FFFFFF',
    },
  },
];

const THEME_SET = new Set<ResolvedThemeId>(THEME_CATALOG.map((t) => t.id));
const DARK_SET = new Set<ResolvedThemeId>(DARK_THEMES);

export function normalizeThemeSetting(raw: unknown): AppearanceThemeSetting {
  if (raw === 'system') return 'system';
  if (raw === 'light') return 'paper';
  if (raw === 'dark') return 'midnight';
  if (raw === 'lavender') return 'cerise';
  if (typeof raw === 'string' && THEME_SET.has(raw as ResolvedThemeId)) {
    return raw as ResolvedThemeId;
  }
  return 'paper';
}

export function isDarkTheme(themeId: ResolvedThemeId): boolean {
  return DARK_SET.has(themeId);
}

export function getThemeDefinition(themeId: ResolvedThemeId): ThemeDefinition {
  return THEME_CATALOG.find((t) => t.id === themeId) ?? THEME_CATALOG[0];
}

export function resolveSystemTheme(): ResolvedThemeId {
  if (typeof window === 'undefined' || !window.matchMedia) return 'paper';
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const prefersContrast = window.matchMedia('(prefers-contrast: more)').matches;
  if (prefersContrast) {
    return prefersDark ? 'contrast-dark' : 'contrast-light';
  }
  return prefersDark ? 'midnight' : 'paper';
}

export function resolveThemeId(setting: AppearanceThemeSetting): ResolvedThemeId {
  const normalized = normalizeThemeSetting(setting);
  if (normalized === 'system') {
    return resolveSystemTheme();
  }
  return normalized;
}

export function shouldReduceMotion(motionPref: MotionPreference = 'system'): boolean {
  if (motionPref === 'reduced') return true;
  if (motionPref === 'full') return false;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getOsMoreContrastPreference(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-contrast: more)').matches;
}

export function persistThemeFlag(theme: AppearanceThemeSetting): void {
  try {
    localStorage.setItem('studyos_theme', theme);
  } catch {
    // Ignore storage quota issues
  }
}

export function applyDocumentAppearance(options: {
  theme: ResolvedThemeId;
  density: DensityMode;
  motionPref: MotionPreference;
  textSize: TextSizePreference;
  originElement?: HTMLElement | null;
  animateReveal?: boolean;
}): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const commit = () => {
    root.dataset.theme = options.theme;
    root.classList.toggle('dark', isDarkTheme(options.theme));
    root.dataset.density = options.density;
    root.dataset.motion = options.motionPref;
    root.dataset.textSize = options.textSize;
  };

  const reduce = shouldReduceMotion(options.motionPref);
  const docWithTransition = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (
    options.animateReveal &&
    !reduce &&
    typeof docWithTransition.startViewTransition === 'function'
  ) {
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    if (options.originElement) {
      const rect = options.originElement.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.style.setProperty('--vt-x', `${Math.round(x)}px`);
    root.style.setProperty('--vt-y', `${Math.round(y)}px`);
    root.style.setProperty('--vt-r', `${Math.ceil(endRadius)}px`);

    const transition = docWithTransition.startViewTransition(() => {
      commit();
    });
    transition.ready.catch(() => {
      commit();
    });
    return;
  }

  commit();
}
