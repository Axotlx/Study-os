# StudyOS — Technical Architecture & Engineering Deep-Dive

This document captures the system architecture, design rationale, core algorithms, security model, performance considerations, and interview Q&A for **StudyOS**.

---

## 1. System Architecture & State Flow

StudyOS is designed as an **offline-first, single-page React + TypeScript application** with optional real-time cloud synchronization via Firebase Auth and Cloud Firestore.

### Core Design Pattern: Optimistic Local-First State + Asynchronous Cloud Sync
- **Single Source of Truth in UI (`src/App.tsx`):**
  - All workspace entities (`preferences`, `subjects`, `tasks`, `sessions`, `exams`) live in a unified `StudyWorkspaceState` object hydrated synchronously on startup from `localStorage` (`loadLocalWorkspace()`).
  - Every user mutation (toggling a task, starting/logging a focus block, editing a subject, deleting an exam) immediately updates React state and triggers `saveLocalWorkspace(workspace)` via `useEffect`, ensuring zero UI latency even offline.
  - Because React event callbacks can capture stale state across async operations or rapid clicks, `App.tsx` maintains a `workspaceRef` (`useRef(workspace)`) synced on render so handlers (`handleDeleteSubject`, `handleDeleteTask`, `handleLoadSampleData`, `handleClearAllData`, `handleImportWorkspace`) always operate on the latest committed snapshot.
- **Cloud Sync Hydration (`onAuthStateChanged` + `src/services/studySync.ts`):**
  - When a user signs in via Google (`signInWithPopup`), `loadCloudWorkspace(uid, localSeedFallback)` queries `/users/{uid}` and its 4 subcollections (`subjects`, `tasks`, `focusSessions`, `exams`) with `where('ownerId', '==', uid)` and explicit `limit(...)` bounds.
  - First-time authenticated users have their local starter workspace atomically seeded via `writeBatch` (`seedCloudWorkspace`).
  - Subsequent mutations fire targeted Firestore writes (`setDoc`, `updateDoc`, `deleteDoc`) using `serverTimestamp()`.
- **Batch Limit & Cascading Delete Protection (`commitChunkedDeletes`):**
  - Cloud Firestore enforces a hard limit of **500 operations per `writeBatch`**. `clearCloudWorkspace` and `deleteSubjectInCloud` route deletions through `commitChunkedDeletes(refs)` in chunks of `450` references so large workspaces or cascading subject deletes (which remove the subject **plus** all linked `tasks` and `exams`) never fail with `INVALID_ARGUMENT`.

---

## 2. Security & Data Integrity Model

Even though StudyOS uses a client-side Firebase Web SDK (where `apiKey` / `projectId` in `firebase-applet-config.json` are public project identifiers, not private secrets), all multi-tenant isolation and schema enforcement happen server-side inside **`firestore.rules`**, backed by client-side sanitization in **`src/utils/studyLogic.ts`**.

### Server-Side Enforcement (`firestore.rules`)
1. **Default-Deny Safety Net:** `match /{document=**} { allow read, write: if false; }` ensures no undeclared path is ever accessible.
2. **Strict Namespace & Email Verification:** Every read/write under `/users/{userId}` requires `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true` for writes. Listing `/users` at the root is explicitly disabled (`allow list: if false;`).
3. **ID Poisoning Prevention:** `isValidId(id)` enforces `^[a-zA-Z0-9_\-]+$` and length `1–128` on `userId`, `subjectId`, `taskId`, `sessionId`, and `examId`.
4. **Strict Schema & Shadow-Field Blocking:** Every validator (`isValidUserPreferences`, `isValidSubject`, `isValidStudyTask`, `isValidFocusSession`, `isValidExam`) checks exact field membership via `data.keys().hasAll([...]) && data.keys().hasOnly([...])`, blocking arbitrary extra fields (e.g., `isAdmin: true`).
5. **Immutable Ownership & Server Timestamps:**
   - `ownerId` / `userId` and `createdAt` cannot be modified on `update` (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`).
   - `createdAt`, `updatedAt`, and `completedAt` must equal `request.time`, preventing client-side clock spoofing or backdating.
   - `focusSessions` are **append-only** (`allow update: if false`), preserving study log integrity while allowing deletion by the owner.
6. **Cross-Collection Referential Integrity:** Creating or reassigning a `task` requires `existsAfter(/databases/$(database)/documents/users/$(userId)/subjects/$(incoming().subjectId))`, preventing orphaned tasks. Similar `existsAfter` guards protect linked `focusSessions` and `exams`.
7. **Bounds Checking (DoS / Payload Bloat Prevention):** Strings are bounded (`title <= 160`, `notes <= 500`, `name <= 80`, `code <= 16`), integers are range-checked (`estimatedMinutes` 5–600, `durationMinutes` 1–180), and enums (`theme`, `color`, `icon`, `priority`, `mode`) are validated against explicit allowlists.

### Client-Side Input & Import Defense
- **Zero Unsafe DOM Sinks:** All rendering uses standard React JSX bindings (automatic escaping); zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
- **Hardened JSON Backup Import (`SettingsView.tsx` + `validateWorkspaceImport`):**
  - Enforces a `2 MB` file size cap before parsing.
  - Constructs clean plain objects (neutralizing prototype-pollution keys), enforces collection upper bounds (`subjects <= 50`, `tasks <= 500`, `sessions <= 1000`, `exams <= 100`), validates all IDs against `^[a-zA-Z0-9_\-]{1,128}$`, rejects empty trimmed strings or tasks pointing to missing subjects, and strips dangling `subjectId`/`taskId` links from sessions and exams before updating state or syncing to Firestore.
- **Privacy-Clean Error Handling (`src/firebase.ts`):** `handleFirestoreError` logs only operation type, path, and error message without leaking user email or auth provider arrays to console logs or UI alerts.

---

## 3. Core Algorithms & Domain Logic (`src/utils/studyLogic.ts`)

All business logic is decoupled from React into pure, deterministic functions tested via `node:test`.

### A. Timezone-Safe Date Math (`YYYY-MM-DD` Keys)
- Rather than comparing raw millisecond timestamps (which break across Daylight Saving Time transitions or midnight boundaries), dates are represented as `YYYY-MM-DD` strings via `getLocalDateKey()`.
- `shiftDateKey(base, deltaDays)` and `diffDaysBetween(from, to)` convert strings to `Date.UTC(y, m - 1, d)` before adding/subtracting days or dividing by `86_400_000` ms, guaranteeing exact calendar arithmetic regardless of the user's local DST offset.

### B. Natural-Language Quick-Add Parser (`parseQuickAddInput`)
Extracts structured fields sequentially from a single string while stripping matched tokens to reconstruct a clean task title:
1. **Duration:** Matches decimal hours (`1.5h`) or minutes (`45m`, `45 min`) clamped to `[5, 600]`.
2. **Priority:** Matches `!high`, `!med`, `!medium`, or `!low`.
3. **Course Code:** Dynamically escapes and matches active subject codes (e.g., `HIST210` or `#CS301`).
4. **Dates:** Resolves `today`, `tomorrow`/`tmrw`, `Month Day` (`Dec 14`, rolling to next year if >30 days in the past), or weekday names (`Friday` → next upcoming occurrence).

### C. Supportive Streak Freeze (`computeStudyStreakWithFreeze`)
- Builds a `Set<string>` of active days (days with >=1 completed task or >=1 focus session).
- Iterates backward from `todayKey` (up to 90 days):
  - If `offset === 0` (today) has no activity yet, skips today cleanly without breaking or consuming the freeze.
  - Grants **1 freeze day per rolling 7-day window** (`offset <= 6`) whenever a single missed day is immediately preceded by an active day (`activeDates.has(prevDayKey)`).

### D. 12-Week Interlocking Hexagonal Matrix (`buildFocusHeatmap` & `HexHeatmap.tsx`)
- Computes an `N × 7` column matrix ending on `todayKey` (`12` weeks on Analytics, `6` weeks on Dashboard).
- Each cell tracks `minutes`, `sessionsCount`, `goalReached`, `intensity` (`0–4` scaled against `dailyFocusMinutesGoal`), and a sorted `subjectBreakdown[]` (`{ code, color, minutes }`).
- **Pointy-Top Honeycomb Geometry:**
  - Vertices are computed at angles `60° * i - 30°` around `(cx, cy)`.
  - Odd rows (`dIdx % 2 === 1`) shift right by `colPitch / 2`, interlocking hexagons seamlessly with `rowPitch = 28` and `colPitch = 32.5`.
  - Multi-layer visual cues encode rich state: empty wireframe center dots (`intensity === 0`), stepped primary fills, concentric inner facets (`sessionsCount >= 2 || intensity >= 2`), reward diamond sparks (`goalReached`), and `Today` double-stroke rings.
  - Every hexagon is a keyboard-focusable `<g role="button" tabIndex={0}>` updating a live side inspector, plus an explicit HTML `<table>` toggle for screen-reader and tabular accessibility.

### E. 7-Stage Growing Plant & Gamification
- `computePlantGrowth` maps `0` through `6+` completed focus sessions today to 7 visual SVG stages (`seed`, `sprout`, `leaf`, `bush`, `bud`, `bloom`, `canopy`), rendered in `GrowPlantIllustration` with ceramic pot, soil pebbles, dual-tone veined foliage, twin blooms, and a CSS sway animation paused on hidden tabs (`html.tab-hidden`) and disabled under `prefers-reduced-motion`.

---

## 4. Theme Engine, Contrast & Motion Engineering

- **Flash-Free Boot (`index.html`):** A tiny synchronous inline `<script>` in `<head>` reads `studyos_theme` / `studyos_workspace_v1` from `localStorage`, resolves `system` against `matchMedia('(prefers-color-scheme: dark)')` and `matchMedia('(prefers-contrast: more)')`, and sets `data-theme`, `data-density`, `data-motion`, `data-text-size`, and `.dark` on `<html>` **before first paint**.
- **Semantic Token Architecture (`src/index.css` & `src/utils/themeEngine.ts`):**
  - 11 explicit themes (7 light, 4 dark, including High Contrast Light/Dark with `2px` borders and `#FFD60A` focus ring) define surface, text, muted (`>= 4.5:1`), border-strong (`>= 3:1`), primary action, reward accent, and status tokens.
  - **Subject Hues vs. Status Tokens:** Subject colors (`cobalt`, `sky`, `berry`, `coral`, `cyan`, `slate`, `bronze`, `teal`) are re-tinted per theme (e.g., higher luminance in dark themes) and intentionally exclude red/amber/green so urgency badges (`Overdue`, `High priority`) never visually collide with course identity.
- **View Transitions Circular Reveal:** When supported (`document.startViewTransition`), theme switching calculates the Euclidean distance (`Math.hypot`) from the clicked toggle button's bounding box to the farthest viewport corner (`--vt-x`, `--vt-y`, `--vt-r`) and animates a smooth `clip-path: circle(...)` reveal (automatically skipped under reduced motion).

---

## 5. Procedural Web Audio Engine (`src/utils/soundEngine.ts`)

- Generates **Rain**, **Cafe**, and **White Noise** loops on the fly using a 3-second `AudioBuffer` fed through pink/brown noise coefficients, `BiquadFilterNode` (`bandpass` at `1400 Hz` for rain, `lowpass` at `680 Hz` / `2400 Hz` for cafe/white noise), and smooth `GainNode` fades—requiring **zero external audio files**.
- `syncAmbientSound` is strictly coupled to `timerRunning && timerMode === 'focus'` and cleans up nodes on stop or component unmount.

---

## 6. Verification & Testing Strategy

| Layer | Command / Tool | What It Validates |
|---|---|---|
| **Domain Logic Unit Tests** | `npx tsx --test src/utils/studyLogic.test.ts` | Date math, Quick-Add parsing, streak freeze, 7-stage plant growth, theme normalization, heatmap breakdown, and backup validation. |
| **Security Rules Invariants** | `npx tsx --test firestore.rules.test.ts` | Verifies default-deny, email verification, `ownerId` immutability, `request.time`, field allowlists, and referential checks in `firestore.rules`. |
| **Rules Static Analysis** | `npx eslint firestore.rules` | `@firebase/eslint-plugin-security-rules` checks for rule anti-patterns. |
| **Type Safety & Bundle** | `npm run lint` & `npm run build` | `tsc --noEmit` strict type check + Vite production bundle build. |
| **Browser & Visual QA** | Playwright (`1440×900` & `390×844`) | Zero console/runtime errors, zero horizontal overflow, responsive grids, keyboard accessibility, and live theme/chart rendering. |

---

## 7. Engineering Interview Q&A Prep

**Q1: Why did you choose an offline-first `localStorage` architecture backed by Firestore instead of making Firestore mandatory on first load?**
> A student opening a study planner wants zero friction—no forced sign-up wall before adding a homework task. By hydrating synchronously from `localStorage` and treating Firestore as an opt-in sync layer via `studySync.ts`, initial render is instant with zero loading spinners, works offline in classrooms, and avoids unauthenticated read/write security compromises.

**Q2: How do you guarantee that a user signing in cannot corrupt or overwrite another user's Firestore data, or inject invalid documents?**
> Isolation is enforced in `firestore.rules`, not just in the client UI. Every path under `/users/{userId}` requires `request.auth.uid == userId` and `email_verified == true`. Every schema function enforces `hasAll` + `hasOnly` (blocking shadow fields), validates string lengths and enum allowlists, locks `ownerId` and `createdAt` against mutation, requires `request.time` for timestamps, and uses `existsAfter(...)` so a task cannot reference a non-existent subject.

**Q3: Why did you use `YYYY-MM-DD` strings and `Date.UTC` instead of storing Unix timestamps or using local `Date` constructors?**
> Local `Date` arithmetic across Daylight Saving Time transitions (23-hour or 25-hour days) can shift midnight dates by a day when adding/subtracting days. Normalizing calendar dates to `YYYY-MM-DD` strings and doing arithmetic in `Date.UTC` makes streak calculations, 7-day strips, and 12-week heatmap indexing completely deterministic across timezones.

**Q4: What happens in your cloud sync layer if a student deletes a course that has 50 tasks and 3 exams, or resets a workspace with 600 records?**
> Firestore `writeBatch` fails past 500 writes. In `studySync.ts`, `deleteSubjectInCloud` collects the subject ID plus all linked `relatedTaskIds` and `relatedExamIds` from a `workspaceRef` snapshot (so nothing becomes orphaned in the cloud) and passes them to `commitChunkedDeletes`, which commits batches in chunks of 450 operations.

**Q5: How did you prevent the "flash of unstyled/wrong theme" (FOUC) with 11 themes?**
> React mounts after JS executes, which is too late to avoid a flash if the user uses a dark theme like Espresso Amber or Abyssal Cyan. I placed a small synchronous inline script in `index.html`'s `<head>` that reads the persisted theme preference, evaluates OS dark/contrast media queries when set to `system`, and sets `data-theme`, `.dark`, `data-density`, and `data-text-size` on `document.documentElement` before the browser parses `<body>`.

**Q6: How did you make a custom SVG hexagonal heatmap accessible to keyboard users and screen readers?**
> The SVG container exposes an `aria-label` summarizing total minutes, active days, and goals met. Each hexagon `<g>` acts as a keyboard-focusable control (`role="button"`, `tabIndex={0}`, `onFocus`, `onKeyDown` for Enter/Space) with its own descriptive `aria-label` and a visible high-contrast focus halo (`--focus-ring`). On top of that, `AnalyticsView` provides a one-click `Table` toggle rendering exact weekly totals in a semantic HTML `<table>`.

**Q7: Why did you synthesize ambient sounds with the Web Audio API instead of bundling `.mp3` or `.ogg` audio files?**
> Bundling looping audio files adds megabytes to the Vite bundle and introduces network buffering glitches on loop boundaries. Using a 3-second generated noise buffer shaped through `BiquadFilterNode` (`bandpass` for rain, `lowpass` for cafe/white noise) creates gapless ambient audio with ~130 lines of TypeScript and zero external media assets, and cleanly tears down `AudioBufferSourceNode` when the timer pauses or unmounts.

**Q8: How do you handle `JSON` workspace imports safely without breaking Firestore rules or exposing XSS?**
> `SettingsView.tsx` caps imported files at `2 MB` before reading. Then `validateWorkspaceImport` builds fresh objects field-by-field (no blind object spreading), enforces the exact same regex (`^[a-zA-Z0-9_\-]{1,128}$`), string length caps, and bounds that `firestore.rules` expects, rejects tasks with invalid `subjectId` references, and strips dangling links from sessions/exams. React JSX handles escaping so imported text can never execute as HTML/JS.

**Q9: What subtle concurrency/React closure bugs did you guard against in `App.tsx`?**
> Async cloud handlers like `handleLoadSampleData`, `handleDeleteSubject`, and `handleClearAllData` need the exact state *before* an optimistic `setWorkspace(...)` call (for instance, knowing which document IDs to delete in Firestore before replacing them). Storing the latest state in `workspaceRef.current` prevents stale closures inside callbacks, timer intervals, and keyboard shortcut listeners.

**Q10: How did you enforce accessibility and visual hierarchy across 11 very different light and dark themes?**
> Every component references semantic CSS custom properties (`--bg`, `--surface`, `--text`, `--muted`, `--border-strong`, `--primary`, `--reward`, `--danger`, `--warning`, `--success`) defined per `[data-theme=...]` in `src/index.css`. Status colors are reserved strictly for urgency/completion and paired with icons and text labels, while subjects use 8 distinct non-status hues (`cobalt`, `sky`, `berry`, `coral`, `cyan`, `slate`, `bronze`, `teal`) so a course badge never looks like an error or warning.
