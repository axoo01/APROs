# APROs — Apprenticeship Program Operations

Internal mobile-first PWA + desktop dashboard for cohort ops, daily coaching, and cohort health (AmaliTech).
Built in reviewed milestones: **never start the next step/milestone without explicit approval.**

## Commands
`npm start` (dev :4200) · `npm run test:ci` (Vitest) · `npm run lint` · `npm run build` · `npm run verify` (all three — run before handing off)

## Stack
- Angular 22, standalone only, **zoneless**, `OnPush` everywhere, strict TS (`strict`, `noUncheckedIndexedAccess`) + `strictTemplates`.
- Tailwind CSS v4 (CSS-first tokens), Vitest, angular-eslint, Prettier. Deployed on Vercel (`vercel.json`, SPA rewrite).

## Architecture (dependency direction: features → core/data ports → domain)
```
src/app/
  domain/      Pure TS, no Angular/I/O/Date.now(). models/*.model.ts · rules/*.rules.ts (+spec) · utils/*.util.ts · errors/
  data/        ports/*.repository.ts|*.port.ts (abstract = DI tokens) · adapters/local/ · local-db/ · seed/ · data.providers.ts
  core/        auth/ (service + *.guard.ts) · config/*.token.ts · platform/ (clock, storage) · state/*.store.ts · theme/
               layout/<component>/ (app-shell, top-bar, side-nav, bottom-nav, cohort-switcher, user-menu) · core.providers.ts
  features/<feature>/
               pages/<page>/<page>.page.{ts,html,css}   routed screens
               components/<name>/<name>.component.*     feature-only UI
               data-access/<name>.facade.ts             signals read model / commands
               <feature>.routes.ts                      exports <FEATURE>_ROUTES
  shared/      components/<name>/<name>.component.{ts,html,css} · directives/*.directive.ts · pipes/ · utils/*.util.ts
               (cross-feature building blocks: roster-toolbar + glass-select, shortcuts-help, status-matrix, status-card-list, closeout-bar, date-scope-toolbar,
               apprentice-passport; tones in utils/behavior-rating.const + utils/health-tier.const)
  testing/     provideTestApp()/setupTestApp() — FixedClock, MemoryStorage, zero latency
  app.routes.ts  guards + lazy `loadChildren` per feature only
styles/tokens.css  Brand ramps + semantic roles (light/dark/.theme-dark)
```
- `core/state/cohort-health.store.ts` (`CohortHealthStore`, page-provided, not root) = per-apprentice health + 360° passport +
  1-on-1 brief; Dashboard and Apprentices (`/apprentices`; old `/roster` redirects) build their views on it.
  Dashboard previews the top 3 (radar, standouts); "View all" deep-links to Apprentices
  (`/apprentices?view=risk|flagged|thriving&spec=<id>&sort=vibe-desc`) or, for attendance/EOD rankings, to their logs.
- Components/facades inject **ports only** (`CohortRepository`, `AttendanceRepository`, …). Adapters are bound once in
  `data.providers.ts`. Spring Boot swap = add `adapters/http/*` + one provider branch. Nothing else changes.
- Port contract: `watch*()` streams emit immediately + on change; commands are cold, single-emission, error with a `DomainError`.
- `LocalDbService` is the only persistence touchpoint: one normalized, versioned store (`apros.db`, `schemaVersion` + `MIGRATIONS`),
  pure `write(mutation)` commits, simulated latency, debounced persistence, cross-tab sync, lazy-loaded seed, `resetToSeed()`.
- Local adapters enforce permissions via `ActorContext` exactly like the API will (403/401). Guards are UX, not security.

## File & naming conventions (Angular style guide, 2016 suffixes — keep predictable)
- **Never inline `template:` or `styles:`.** Every component/page = folder with `.ts` + `.html` + `.css` (css may be empty).
- One concept per file; folder name = file stem = selector (`ap-user-menu` → `user-menu/user-menu.component.*`).
- Suffix ↔ class: `.component.ts` → `XComponent` · `.page.ts` → `XPage` · `.directive.ts` → `XDirective` · `.service.ts` → `XService`
  (abstract platform ports keep plain names: `Clock`, `KeyValueStorage`, `AuthService`) · `.store.ts` · `.facade.ts` · `.guard.ts`
  · `.repository.ts` · `.port.ts` · `.adapter.ts` · `.model.ts` · `.rules.ts` · `.util.ts` · `.const.ts` · `.token.ts` · `.providers.ts` · `.factory.ts`.
- Feature folders always have the same shape; add a new screen by adding `pages/<x>/` + a route in `<feature>.routes.ts`.
- Specs sit next to their file as `<file>.spec.ts`. `domain/index.ts` is the only barrel; elsewhere import the file directly.

## Reactive rules (RxJS + Signals)
- **RxJS** at boundaries: repository streams, debounced input, async pipelines, cross-tab events.
- **Signals** for UI state: facades expose read-only signals + `computed()`; components only read signals.
- Bridge with `toSignal`/`toObservable`; use `streamFor(keySignal, query, initial)` for key-scoped repository streams.
- No `subscribe()` in components except fire-and-forget commands (they complete); otherwise `takeUntilDestroyed()`.
- Signal APIs only: `input()`, `output()`, `model()`, `viewChild()`; control flow `@if/@for/@defer`; `track` by id.

## Domain rules (source of truth: `domain/rules` — keep this list in sync)
- **Roles:** `ADMIN` = everything (cohorts, specializations, onboarding/import, assignments, Phase 2 sprint marks).
  `COACH` = attendance/EOD/behavior for **any** apprentice, dashboards, export. Matrix: `rules/permissions.ts`.
- **Cohort naming:** `code = YY-MM-SS` from `phase1StartDate`; sequence = max+1 **per calendar year**. Default
  `displayName = "Cohort - {code}"` (editable). `code`/`year`/`month`/`sequenceNumber` immutable; reschedules must stay in the code's month.
- **Lifecycle** derived from dates (`resolveCohortPhase`): UPCOMING → PHASE_1 → INTERMISSION → PHASE_2 → COMPLETED; `isArchived` is explicit.
- **Specialization** is data (`id, name, code, colorTag`) — never hardcode tracks. `colorTag` → brand ramp via `colorTagVar()`.
- **Attendance:** one record per apprentice per day (id `${apprenticeId}:${date}`, upsert). Statuses `P` `L` `A` `E`.
  No record = **Not Here Yet** (never implied Absent). `E` requires a reason; `P` never has one.
- **Metrics:** `E` is a neutral day, excluded from penalty denominators; keep raw `P/L/A/E` counts visible.
  Attendance = `(P+L)/(P+L+A)` (100% if 0) · Punctuality = `P/(P+L)` (100% if 0).
- **Sweep buckets:** `Not Here Yet` · `Present` (P, L) · `Absent / Excused` (A, E).
- **Patterns** (`attendance-patterns.rules`): absence streak = consecutive `A` over working days ending today
  (`E` skipped, `P`/`L`/no record breaks; today `P`/`L` → 0). Card pill at streak ≥ 2 or ≥ 2 lates Mon→today.
  **Needs follow-up** (log window): ≥ 2 `A` or ≥ 3 `L`.
- **Log windows** (`attendance-window.rules`): This Week = Mon→today · Last Week = Mon–Fri · Last 30 Days · Single Day;
  KPI deltas compare to the immediately preceding period of the same shape (a day → previous working day).
- **EOD pacing** (`eod.rules`): one record per apprentice per working day (`ON_PACE` · `NEEDS_SUPPORT` · `BLOCKED`,
  optional tag + note). Queue = today's `P`/`L`; `A`/`E` and not-checked-in are muted (override allowed).
  Behind streak = consecutive NS/BL working days (today On Pace → 0, unrated past day breaks); pill at ≥ 2.
  EOD log "Behind": longest consecutive NS/BL run in the window ≥ 2 (`longestBehindRun`). Today's EOD defaults to Mine
  for a coach with a group. Log KPI cards toggle a filter/rank (worst first); click again to clear.
- **EOD presets** (`EOD_PRESETS`): 3 per status; a preset selects its tag and pre-fills the note, never overwriting
  custom text ("Reset text" restores it).
- **Weekly behavior** (`behavior.rules`): 6 tiers `+H +M +L` (positive) · `-H -M -L` (needs attention; `-L` = urgent),
  one per apprentice per cohort week (`id = apprenticeId:weekStart`, Monday). A rating pre-fills its standard definition
  unless the note is custom. Closeout = remaining → `+M`. Coaching screens default to Mine for a coach with a group.
- **Health score** (`health-score.rules`): composite 0–100 = Attendance 35 · Punctuality 15 · EOD on-pace 25 · Behavior 25
  (mean of the last 4 weeks' tiers, `+H`=1 … `-L`=0); missing EOD/behavior pillars are dropped and weights renormalized.
  **At Risk**: absence streak ≥ 2, latest `-L`, behind streak ≥ 3 or ≥ 2 Blocked in the last 5 working days, or score < 60.
  **Watchlist**: **Silent Drift** (attendance ≥ 90% but EOD dipped — behind streak ≥ 2 or recent on-pace ≥ 20 pts below overall and < 60% —
  or behavior flagged / slid ≥ 2 tiers), a flagged rating, or score < 75. Weak pillars are reasons only, never a trigger.
  **Phase 2 ready** = score ≥ 70 and not At Risk. **Close to ready** = 65–69 and not At Risk. **Ready to watch** = ready but on the Watchlist or with a weak pillar (`readyWatchNote`). Each assessment carries a `focus` (Attendance · EOD pace · Behavior) behind its first reason. **Systemic blocker** = same EOD tag (not `OTHER`) on NS/BL days for ≥ 2 apprentices this week.
- **Sprints** (`sprint.rules`): Phase 2, Sprint 1–4, one mark per apprentice per sprint (`id = apprenticeId:S{n}`, upsert), whole score
  0–100, required project + summary. `ADMIN` only (`sprint.record`). Dashboard adds sprint delivery for PHASE_2/COMPLETED cohorts; the Phase 2 readiness
  forecast/report (+ CSV) lives on Apprentices for earlier phases.
- **Coach filter** (`shared/utils/roster-scope.util`): `ALL` · `MINE` · a coach id — every active apprentice has a coach.
- **Non-working days:** weekends + `cohort.nonWorkingDays` block recording in production; **Demo Mode never blocks** (warns only).
- Dates are local `YYYY-MM-DD` (`IsoDate`); timestamps ISO-8601. Inject `Clock` — never `new Date()` in domain/services.

## Design system (AmaliTech "Unified Experience Design" Figma)
- Brand: navy `primary-500 #08283B`, orange `orange-500 #FF5A00`; headings Poppins, body Inter; radius-xl 12px.
- Use semantic utilities (`bg-surface`, `text-fg-muted`, `bg-status-p-soft`, `btn btn-primary`, `card`, `field`, `glass`, `glass-panel`, `lens`, `chip`, `sheet`). No raw hex in components.
- Modals = native `<dialog class="sheet">` (bottom sheet on phones, centered from `sm`); detail panels = `<dialog class="slide-over">` (right-hand, full width on phones). Status colours per P/L/A/E: `features/attendance/attendance-status.const.ts`.
- **Liquid glass, speed first.** Static ambient backdrop (`--ap-ambient` on a fixed `body::before`, painted once, never animated).
  `bg-surface`/`card`/`glass-panel` = translucent panel + specular top edge, **no blur** (blur over a smooth static gradient is
  invisible and costly). Real blur (`glass`) only where content scrolls underneath: top-bar capsule, mobile dock, sticky
  islands/toolbars, closeout capsule, menus, toasts; dialogs (`sheet`, `slide-over`) use `--ap-glass-thick`. `glass-tile` = content
  inside a panel. `lens` (+ `--lens-tone`) = selected item of a segmented control/tab set; `chip`, `spec-glow` (`--tone`), `lift`.
  **Sticky/overlaid elements use `bg-surface-solid`** (translucent surfaces would show scrolled content). Sticky offsets use
  `--shell-top` / `--dock-clear`. Never nest backdrop-filters or put one on an *ancestor* of menus/sheets.
- Route transitions: only `<main>` (`view-transition-name: page`) cross-fades; the active nav pill (`nav-pill` / `dock-pill`) glides.
  `prefers-reduced-transparency` and missing backdrop-filter support fall back to solid surfaces.
- **Minimalist rule:** colour only where it carries meaning (status once set, the selected item, the one primary action);
  nothing shown twice (date/cohort live in the top bar, not page subtitles). Roster screens share one `ap-roster-toolbar`
  (projected segmented control + search + Coach (All · Mine (first name) · coaches) + Track `ap-glass-select` dropdowns;
  `glass-select`/`shortcuts-help` render in the top layer via `popover` + `glass-menu`). Sweep/EOD closeouts appear after the
  first mark and use `btn-liquid`; the toolbar and closeout use `--ap-glass-bar` (thicker frost). KPI cards show their
  "tap to clear" hint only while active.
  Buttons: `btn-liquid` = the page's main action (orange glass) · `btn-secondary` = other actions · `btn-link` = navigation
  (arrows nudge on hover) · solid `btn-primary` only for the final confirm in a dialog/drawer and the login submit.
  Phone top bar is one 52px row (compact `Wk n/N` pill, date in the cohort sheet). Shortcuts live behind a "Shortcuts [?]" row (`?` key), never in permanent panels.
- Avatars are one monochrome frosted badge (`--ap-avatar-*` tokens) — never coloured, so they can't clash with status/rating/specialization colours.
- `.theme-dark` forces dark tokens on a subtree (login brand scene) regardless of the user's theme.
- Don't put display utilities on a component host that callers may need to hide — wrap instead.
- Accessibility: WCAG 2.2 AA, ≥44px targets, full keyboard paths (listbox/menu patterns), `aria-live` for counts, reduced motion respected.
- Performance: lazy routes + `PreloadAllModules` (feature chunks fetched in the background after boot), initial ≤ 250 kB gzipped
  (currently ~102 kB), virtualize lists > 100 rows.

## Conventions
- Files kebab-case; selectors `ap-`; entity ids string UUIDs; entities `readonly`, state immutable.
- **Testing pace (current):** no new unit tests for UI/screens/components — ship visual flows fast. Pure `domain/` rules
  still get a small spec. Existing specs must keep passing (`npm run verify`). Types stay strict; structure stays production-grade.
- Seed data is deterministic (`Prng`) — keep it stable across resets. Live cohort (`26-11-04`) = last 20 working days
  before today (clamped to its start), real 30-person roster (`LIVE_ROSTER`, 5 coaches) + planted absence streaks and
  late runs ending yesterday, starting with the coach persona's (Axcel) group. Planted EOD behind streaks go to high-attendance
  apprentices (Blocked days tagged `ENVIRONMENT`) with a dipped last-week rating → Silent Drift + a systemic blocker.
  Attendance/EOD history runs to yesterday (today stays empty); behavior covers completed weeks only (this week unrated).
  Sprint marks: `26-08-03` (Phase 2) Sprints 1–3 · `26-05-02` (completed) Sprints 1–4. Schema v4 (`sprintMarks`).
