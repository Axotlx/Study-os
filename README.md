# Study-os
A modern student productivity dashboard for managing tasks, subjects, study sessions and academic progress.

# StudyOS

**A calm, all-in-one productivity workspace built for students.**

As a computer science student, I got tired of bouncing between a generic to-do app, a separate Pomodoro timer, calendar sticky notes, and spreadsheets just to figure out what I needed to study today. I built **StudyOS** to unify daily task tracking, course management, timed focus blocks, and study habit analytics into one distraction-free operating system for studying.

---

## Core Features

- **Today Hero & Study Queue**
  - Dynamic greeting, XP & level progress (`Freshman` â†’ `Dean's List`), animated dual SVG progress rings (daily tasks & focus minutes), and a **Next Up** urgent task launcher.
  - Study Queue automatically grouped into **Overdue**, **Today**, and **Upcoming** deadlines so the same tasks aren't duplicated across panels.
  - Interactive **7-Day Deadline Strip** (tap any day to filter tasks) and an inline **Exam Countdown** tracker.
- **Task Manager + 2-Week Drag-and-Drop Calendar**
  - Natural-language **Quick-Add** parser (`"Draft treaty essay Friday 45m !high HIST210"`) plus keyboard shortcuts (`N` to quick-add, `/` to search, `Space` to start/pause timer).
  - Status filter tabs with live counts, sorting (due date, priority, title), collapsed Completed drawer, undoable toast notifications, and a **2-Week Calendar Grid** supporting HTML5 drag-and-drop rescheduling.
- **Subject Manager (Decoupled Course Identity)**
  - Distinct course colors and icons (`Code`, `Math`, `Neuro`, `History`, `Science`, `Econ`, `Geo`, `Literature`) kept completely separate from urgency/status tokens (`danger`, `warning`, `success`).
  - Per-subject weekly focus target tracking and assignment completion bars.
- **Circular Focus Timer & Growing Plant Companion**
  - Subject-first flow with preselected linked tasks, customizable Focus / Short Break / Long Break cycles, browser tab countdown, optional **Web Audio API** procedural ambient noise (Rain, Cafe, White Noise) and completion chime, plus a fullscreen distraction-free **Focus Mode**.
  - **Grow-a-Plant** progresses across **6 daily sessions** (`Seedling` â†’ `Sprout` â†’ `Leafing` â†’ `Branching` â†’ `Budding` â†’ `Full Bloom` â†’ `Radiant Canopy`).
- **Analytics & 12-Week Hexagonal Focus Matrix**
  - Custom interactive SVG **interlocking hexagonal heatmap** (`HexHeatmap`) encoding intensity, concentric facets for multi-session days, diamond markers when daily focus goals are met, and a live per-day subject breakdown inspector.
  - Weekly comparison trend deltas, daily focus/task bar charts with goal line, stacked subject allocation bar, and accessible **Table view fallbacks** on every visualization.
- **Theme Engine & Accessibility**
  - **11 curated themes + System auto-follow** (Bauhaus Studio, Matcha Botanical, Terracotta Press, Coral Lagoon, Tangerine Pop, Risograph Print, Abyssal Cyan, Solaris Mint, Espresso Amber, High Contrast Light, and High Contrast Dark) powered by CSS custom properties.
  - Inline head script prevents theme flash on initial load; live theme gallery preview with keyboard radiogroup navigation and View Transitions API circular reveal.
  - Meets WCAG AA text contrast (`>= 4.5:1`), UI control border contrast (`>= 3:1`), and full `prefers-reduced-motion` support.
- **Offline-First Persistence & Optional Cloud Sync**
  - Works immediately out of the box via `localStorage` with JSON backup **Export / Import** (with strict schema & referential validation).
  - Optional **Google Sign-In + Cloud Firestore** sync protected by strict owner-only security rules.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend / Sync:** Firebase Authentication (Google OAuth popup) & Cloud Firestore
- **Audio & Graphics:** Custom inline SVG graphics, Web Audio API procedural noise synthesizer, CSS custom-property theming + View Transitions API
- **Testing & Quality:** Node built-in test runner (`node:test` + `tsx`), `@firebase/eslint-plugin-security-rules`, TypeScript (`tsc --noEmit`), Playwright E2E verification

---

## Project Structure

```text
â”œâ”€â”€ firestore.rules                # Owner-isolated Firestore rules + schema & referential guards
â”œâ”€â”€ firestore.rules.test.ts        # Security rules invariant verification tests
â”œâ”€â”€ index.html                     # Flash-free theme boot script & SEO/OpenGraph metadata
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ App.tsx                    # Workspace state orchestration, Pomodoro loop, shortcuts, sync
â”‚   â”œâ”€â”€ firebase.ts                # Firebase app, Auth, and Firestore initialization
â”‚   â”œâ”€â”€ index.css                  # 11 CSS variable theme palettes, motion tokens, reduced-motion rules
â”‚   â”œâ”€â”€ types/study.ts             # Shared TypeScript domain interfaces
â”‚   â”œâ”€â”€ services/studySync.ts      # LocalStorage + batched Firestore CRUD & cascade deletes
â”‚   â”œâ”€â”€ utils/
â”‚   â”‚   â”œâ”€â”€ studyLogic.ts          # Pure scheduling, streak freeze, plant growth, parser & validation logic
â”‚   â”‚   â”œâ”€â”€ studyLogic.test.ts     # Unit tests for business logic & import sanitization
â”‚   â”‚   â”œâ”€â”€ themeEngine.ts         # Theme catalog, OS preference listeners & View Transitions helper
â”‚   â”‚   â””â”€â”€ soundEngine.ts         # Zero-asset Web Audio API ambient noise & chime synthesizer
â”‚   â””â”€â”€ components/
â”‚       â”œâ”€â”€ DashboardView.tsx      # Today Hero, grouped Study Queue, 7-day strip, exams & badges
â”‚       â”œâ”€â”€ TasksView.tsx          # Quick-Add parser, task filters/sort, 2-week DnD calendar
â”‚       â”œâ”€â”€ SubjectsView.tsx       # Subject cards with decoupled color/icon tokens
â”‚       â”œâ”€â”€ FocusTimerView.tsx     # Circular timer, Focus Mode, ambient audio & session log
â”‚       â”œâ”€â”€ AnalyticsView.tsx      # KPI deltas, goal charts, allocation bar & accessible tables
â”‚       â”œâ”€â”€ HexHeatmap.tsx         # 12-week & 6-week SVG hexagonal honeycomb focus matrices
â”‚       â”œâ”€â”€ Illustrations.tsx      # Bespoke StudyOS logo, 7-stage plant SVG & progress rings
â”‚       â”œâ”€â”€ SettingsView.tsx       # 12-card theme gallery, Pomodoro settings, JSON backup & Danger Zone
â”‚       â”œâ”€â”€ Sidebar.tsx            # Desktop/mobile navigation, live mini-timer & quick theme toggle
â”‚       â””â”€â”€ ErrorBoundary.tsx      # Graceful runtime recovery boundary
```

---

## Getting Started

### Prerequisites
- Node.js 20+ (or Bun)

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

### Production Build & Verification

```bash
# Type-check with TypeScript
npm run lint

# Build production bundle to dist/
npm run build

# Run pure business logic & security rules unit tests
npx tsx --test src/utils/studyLogic.test.ts firestore.rules.test.ts

# Lint Firestore security rules
npx eslint firestore.rules
```

*(Optional Cloud Sync)*: Add your own Firebase Web configuration in `firebase-applet-config.json` and deploy `firestore.rules` to your Firebase project if you want multi-device sync via Google Sign-In. Without signing in, everything persists locally in your browser.

---

## What I Learned Building This

- **Pure functional domain logic pays off:** Separating all date arithmetic, streak-freeze evaluation, heatmap math, and quick-add parsing into `src/utils/studyLogic.ts` made testing edge cases fast and kept React components focused on UI.
- **UTC date keys eliminate timezone bugs:** Storing deadlines and session dates as `YYYY-MM-DD` strings and shifting dates via `Date.UTC(...)` avoids off-by-one DST bugs around midnight.
- **Color semantics matter:** Early on, using red/orange for subjects clashed with High/Medium priority badges. Decoupling subject palettes from status tokensâ€”and pairing every status with an icon and textâ€”made the UI far clearer and WCAG-compliant.
