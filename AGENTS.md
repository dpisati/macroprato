<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## MealMate UI guidance

- **Always use UI primitives. Alignment is key.** For quantity, unit and action rows use ControlRow with Input, Select and ActionButton from src/ui. Use the same shared height, radius, vertical centering and gap for every control, including disabled or single-option selects. Reserve consistent columns when only some rows have an edit action. Verify actual top and bottom coordinates, column edges and remove-button position across mixed ingredient rows at mobile and desktop widths. Fix inconsistencies in the primitive rather than compensating with per-field margins.
- **Alignment is a release criterion.** Verify shared left and right edges, column boundaries, text baselines, optical icon centers, control heights and consistent gaps at each breakpoint. Compare actual rendered positions across states and locales. Fix misalignment in the shared layout before handing off.

- Always leave a visible gap between adjacent controls, icons, labels and sections. Use consistent spacing tokens. Allow at least 12px between header actions and the close button, including on mobile. Check both hit areas and visual edges.
- Always use the shared UI primitives exported from `src/ui`. Verify the rendered result, including styles inherited from parent containers. All regular Settings selects must share the same height, typography, padding, arrow alignment and corner radius. Compare Diet and Health selects, and align Language, Appearance and Units using the same SegmentedChoice primitive. Reuse Button, ActionButton, InfoButton, Checkbox, Select, SegmentedChoice, ToggleButton, AccordionRow and DialogActions wherever applicable. Add missing variants to that folder. Avoid duplicate controls, page-specific imitations and conflicting CSS overrides.
- Use shared primary, secondary, destructive, disabled and focus styles in both themes. Match the height, radius, icon alignment, padding and spacing of adjacent controls. Align related fields and values on the same grid.
- Use the shared StableLabel primitive for buttons whose text changes. Reserve the longest translated state from first render, including icon space. Scan and Stop camera must have identical bounds. Check both states and adjacent controls on mobile and desktop to prevent flicker or reflow.
- Prevent layout shifts. Reserve space for counters at their largest possible value, translated labels, status messages, icons, actions, progress tracks, images and loading placeholders. Use tabular numerals and stable columns. Changing a value, hover, focus, selection or pending state must not move unrelated content. Keep stable component keys and preserve focus and scroll.
- Add brief, purposeful feedback for opening and closing, toggles, adding, saving, favorites and completed actions. Prefer opacity and transform. Respect reduced motion. Keep hover, keyboard and touch feedback equivalent and avoid color as the sole status cue.
- For async work, show immediate loading or progress in the existing space, prevent duplicate submissions, announce status accessibly and provide a clear recovery on error. Show success only after it is confirmed.
- Verify affected flows in English and Portuguese, light and dark, narrow mobile and desktop. Check clipping, keyboard use, focus, long labels, zero/partial/full states, reload and offline behavior. Measure control positions before and after changes, including 0 → 1, 9 → 10 and completion. Run tests and a production build before handing off.

### Shared selection menus
- Always compose screens from the reusable UI Primitives in src/ui. Check for an existing primitive before adding a control. Extend it centrally when a new variant is needed.
- Use the same Select from src/ui for every select box, including Health, Nutrition Profile, ingredients and filters. Use its multiple mode for checklists. Never add a native select, a separate menu implementation or screen-specific copies of the trigger styles.
- Verify the open menu as well as the closed field. Keep alignment, focus, keyboard navigation, typeahead, touch, disabled items and Escape consistent. Single selection closes the menu. Multiple selection stays open until dismissed. Check both themes and languages on narrow and wide screens.
- Use Modal from src/ui for every dialog. Preserve rounded corners around scrolling content. Keep headers and footer actions visible, and test short screens and long lists.
