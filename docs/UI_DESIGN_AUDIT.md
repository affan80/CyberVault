# CyberVault UI audit and design direction

**Status:** UI kickoff / source-level audit  
**Scope:** Dashboard and shared application shell  
**Date:** 2027-01-02

## Audit scope and limitation

This is a source-code audit of the current HTML and CSS on `main`. It identifies structural and consistency issues from the implementation. It is not a screenshot-based visual or accessibility certification; browser viewport review will be part of the dashboard implementation and QA.

## Current experience

CyberVault already has a recognizable dark visual language: deep navy backgrounds, green primary accents, bordered panels, rounded cards, and Inter / DM Mono typography. The existing theme is a good foundation and should be refined rather than replaced.

The application currently has several distinct work areas:
- Dashboard and three roadmap phases
- Planning and custom roadmaps
- Cybersecurity Workspace
- Notes
- Learning & Growth

## Findings

### 1. Dashboard hierarchy is roadmap-first, not workspace-first
- The hero is titled around a "30-DAY CYBERSECURITY INTERNSHIP PLAN", even though the app has grown into a broader local-first cybersecurity workspace.
- The page repeats navigation into Planning, Learning & Growth, and Workspace through multiple promotional panels.
- The "three phases" section is useful, but it competes with the overall progress and planning summaries for attention.
- The current dashboard offers no single, clear primary next action.

### 2. Shared navigation is crowded
- Eight destinations are rendered in the top navigation on most pages.
- The links wrap on smaller desktop widths and can become a tall multi-line header.
- Phase pages and product work areas are all presented at the same navigation level.
- Active-link and navigation markup are not fully consistent between pages.

### 3. Visual language is recognizable but not yet systematized
- Core colors and typography are defined in `style.css`, which is positive.
- Many components still use inline margin styles or page-specific CSS rules.
- Panel, stat, button, input, dialog, and empty-state patterns vary between modules.
- Several pages have their own layout systems, so spacing and responsive behaviour can drift.

### 4. Responsive rules are distributed
- The shared stylesheet and page-specific styles use different breakpoints.
- The source has mobile layouts, but the main navigation and dense dashboard sections need deliberate compact behaviour.
- The UI should be tested at narrow mobile, tablet, laptop, and wide desktop widths before calling the redesign complete.

### 5. Preserve the working product
- Existing DOM IDs are consumed by JavaScript and browser tests.
- IndexedDB is the source of truth for user data and must not be altered by visual work.
- Dashboard metrics and existing actions should be retained unless a behaviour change is explicitly planned.
- Existing local-only storage and backup behaviour must remain intact.

## Recommended visual direction

**Direction: Dark Cyber Operations Workspace**

Keep the current dark navy + mint identity, but make it calmer and more structured:
- Deep navy page background with restrained atmospheric gradients.
- Consistent elevated surface, border, radius, and spacing tokens.
- Mint for primary actions and positive progress; blue for secondary information; amber/red reserved for warnings and destructive states.
- Clear page title and supporting description, followed by a small number of high-value summary cards.
- One consistent navigation shell. Keep Dashboard, Planning, Workspace, Notes, and Learning & Growth as primary destinations; group the three roadmap phases under a single Roadmap destination or compact submenu.
- Responsive navigation that does not wrap into an uncontrolled second row.
- Consistent button, input, focus, dialog, table, empty-state, and card patterns.
- Use icons only where they improve recognition; avoid decorative clutter.

This direction deliberately retains CyberVault's existing identity instead of turning it into a generic light SaaS dashboard.

## Dashboard target structure

1. **Workspace header:** CyberVault identity, primary navigation, and a compact mobile navigation pattern.
2. **Welcome / overview:** "Your security workspace" with a concise explanation and a primary action to continue work.
3. **Progress summary:** overall roadmap progress and phase status.
4. **Today:** tasks due today, active roadmaps, and upcoming deadlines.
5. **Continue working:** clear links to Learning & Growth, Workspace, and Notes, without repeating large promotional panels.
6. **Roadmap:** three compact phase cards with progress and direct links.
7. **Footer:** local-first storage and backup reminder.

## Implementation and QA guardrails

- Preserve existing data models, IndexedDB stores, and storage keys.
- Preserve IDs and JS hooks used by current scripts and browser tests, or update all dependent tests in the same PR.
- Avoid inline styles for new layout work; prefer shared classes and tokens.
- Keep all primary actions keyboard accessible with visible focus states and meaningful labels.
- Test all existing browser regression suites after each UI PR.
- Treat responsive behaviour and no-console-error checks as acceptance criteria.

## Suggested UI sequence

1. Dashboard and shared navigation shell.
2. Learning & Growth.
3. Planning.
4. Workspace.
5. Notes and Roadmap phase pages.
6. Cross-page responsive and accessibility polish.

**Next implementation:** Dashboard and shared navigation, on a dedicated branch and PR. No database migration is required for this UI work.
