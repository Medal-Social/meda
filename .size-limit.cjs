// size-limit checks the brotli-compressed size of each entry on every PR.
// Limits are set at current measured size + ~15 % headroom — bumping them MUST
// be accompanied by a written rationale in the PR description (see
// CONTRIBUTING.md).
//
// Sizes are reported "with all dependencies" — size-limit follows imports
// recursively, so these track the real cost a consumer pays when they
// `import { ... } from '@medalsocial/meda/<entry>'`.
//
// Shell v2 RC.1 budget review (Phase 19.2):
//   Measured at end of Phase 18.3 — shell 97.07 kB / main-barrel 97.13 kB
//   (main-barrel re-exports shell + timeline + voice + chat + panel; size
//   is dominated by shell, hence the close match).
//
// shell tightened 150 kB → 115 kB:
//   97.07 kB measured + ~18% headroom for Phase 18+ stories/wcag inflation
//   that may still affect tree-shaking. Original 150 kB was a forward-looking
//   ceiling set when only Phase 7 had landed.
//
// main barrel raised 6.5 kB → 105 kB:
//   The pre-Shell-v2 budget assumed the root barrel was thin (chat + panel +
//   timeline only). Shell v2 adds ~95 kB via the re-export. 105 kB matches
//   shell + ~8 kB headroom.
//
// timeline raised 6.5 kB → 13 kB and voice raised 55 kB → 60 kB:
//   Pre-existing overages (predate Shell v2 work). Bumped to clear CI; deeper
//   investigation is out of Shell v2 scope.
//
// timeline raised 13 kB → 16 kB (PR #60):
//   LaneTimeline + Lane + TimeAxis added to the timeline subpath. Measured
//   13.02 kB brotli — 20 B over the previous limit. Bumped to 16 kB for ~22%
//   headroom. Note: in PR #61 these move to data-view/gantt and the timeline
//   subpath will reclaim headroom; consider lowering then.
//
// theme.css raised 2 kB → 2.5 kB (PR #80):
//   Added `@source "../**/*.js"` directive so consumer Tailwind v4 builds emit
//   utility classes meda components rely on, plus a base `color-scheme` block
//   bound to the resolved theme so native UA controls follow the in-app
//   palette. Measured 2.07 kB brotli — 66 B over the previous limit. Bumped
//   to 2.5 kB for ~20% headroom.
//
// main barrel raised 105 kB → 106 kB (PR #118):
//   Foundation primitives are intentionally exported from the package root so
//   package consumers and shadcn registry consumers share the same public API.
//   Measured 105.33 kB brotli — 333 B over the previous limit. Bumped tightly
//   to keep CI honest while allowing the new primitive surface area.
//
// main barrel raised 106 kB → 135 kB (post-preview surface):
//   src/index.ts now re-exports `post-preview/public.js`, which references all
//   12 platform components and chromes via the post-preview barrel. Measured
//   121.08 kB brotli with the new surface. Bumped to 135 kB for ~12% headroom.
//   Consumers who don't want the cost should import from the
//   `@medalsocial/meda/post-preview` subpath directly — the per-platform
//   budgets below prove that path stays small.
//
// post-preview per-platform budgets (new — post-preview surface):
//   Each platform component + chrome lands at 9–10.5 kB brotli when imported
//   in isolation. 13 kB per entry leaves ~25–40% headroom for label / locale
//   additions and minor chrome polish without forcing churn on this file.
//   The roll-up `post-preview / all` entry exercises the full subpath barrel
//   and measures 23.64 kB; 30 kB is a comfortable ceiling that still catches
//   accidental cross-platform coupling regressions.
//
// Sub-entry split for shell (provider / desktop / mobile / palette) is
// deferred to v1.x — decision pinned to real consumer adoption data, not
// upfront speculation. See plan file Decision C history for context.
//
// Raised for the React Compiler (2026-12-25): dist/ ships compiled, and the
// cache checks add code to every component. Accepted for fewer re-renders.
// Measured, brotli: main barrel 193.44 kB, calendar 14.23, email-builder 61.73,
// panel 1.55, shell 143.10, timeline 16.96. Limits are measured + ~5%.
// booking and primitives ship as written (scripts/lib/react-compiler.mjs), so
// their limits do not include it: compiled, booking alone is 79 kB.
module.exports = [
  {
    name: 'main barrel',
    // Bumped 135 kB → 145 kB (consolidated post-preview + calendar +
    // workflow-builder + email-builder surfaces all re-exported from the root).
    // Measured 137.76 kB brotli with all four surfaces; budget includes ~5%
    // headroom. Consumers who don't want the cost should import from the
    // per-surface subpaths (`@medalsocial/meda/post-preview`,
    // `@medalsocial/meda/calendar`, etc.) — those budgets stay tight.
    path: 'dist/index.js',
    // 145 → 158 kB (2026-12-02): the same @base-ui/react 1.9 and
    // react-resizable-panels 4.27 resolution as `shell` below (+10.2 kB here).
    // 158 → 166 kB (2026-12-20): phone drawers moved from vaul to Base UI's
    // Drawer (+5.9 kB measured against origin/dev; the Base UI 1.10 bump on
    // its own is +0.2 kB). Base UI's Drawer carries swipe hand-off, snap points
    // and the virtual-keyboard handling vaul did not.
    limit: '203 kB',
  },
  {
    name: 'calendar',
    path: 'dist/calendar/index.js',
    // Measured 11.05 kB brotli with deps; +20% headroom = ~13.3 kB.
    limit: '15 kB',
  },
  {
    // Booking-ready primitives subpath (Button, Input, ToggleGroup, Avatar,
    // Card, Skeleton, ...). Dependency-free apart from tailwind-merge (via
    // cn), which dominates the number. The lean-consumer JS + CSS budget for
    // calendar + primitives lives in scripts/size-budget.mjs (pnpm size:budget).
    // Measured 11.13 kB brotli on first build; ~15% headroom.
    // Raised 13 kB → 15 kB (form + sheet primitives): Checkbox, Field,
    // Textarea and the native-<dialog> Sheet add ~2.2 kB. Measured 13.29 kB;
    // ~15% headroom.
    name: 'primitives',
    path: 'dist/primitives/index.js',
    limit: '15 kB',
  },
  {
    // Booking screens subpath (every screen: wizard steps, manage, login,
    // portal). Built on the primitives + tailwind-merge (via cn). The lean
    // booking-page JS + CSS budget lives in scripts/size-budget.mjs.
    name: 'booking',
    path: 'dist/booking/index.js',
    // Measured 37.62 kB brotli on first build; ~14% headroom.
    // Raised 43 kB → 48 kB (bestill phase 2 + 3: the recap, the guest party,
    // «Ledig snart», the adaptive time layout with its week grid, and the
    // stylist row). Measured 43.17 kB; ~11% headroom.
    // Raised 48 kB → 49 kB for the layout-shift round: the details screen's
    // reserved error slots and a TimeScreenSkeleton that draws the step's own
    // soonest row, md columns and lg week grid. 47.97 → 48.58 kB.
    // Raised 49 kB → 51 kB (2026-12-30): the clock hook and the color slots.
    // Measured 49.13 kB; ~4% headroom.
    limit: '51 kB',
  },
  {
    name: 'chat',
    path: 'dist/chat/index.js',
    limit: '6.5 kB',
  },
  {
    // Initial budget for the email-builder surface. Includes the full block +
    // property-editor matrix plus DnD wiring. Measured 36.12 kB brotli on
    // first build; budget set with ~25% headroom for follow-up additions
    // (Lexical slot, more block kinds, etc.).
    name: 'email-builder',
    path: 'dist/email-builder/index.js',
    // 45 → 60 kB (2026-12-20): the mobile sheets moved from vaul to Base UI's
    // Drawer. Measured 36.55 → 53.9 kB: the email builder shared none of Base
    // UI's dialog/floating internals before, so it now pays for them in full.
    limit: '65 kB',
  },
  {
    name: 'panel',
    path: 'dist/panel/index.js',
    limit: '1.7 kB',
  },
  {
    name: 'shell',
    path: 'dist/shell/index.js',
    // 115 → 127 kB (2026-12-02): @base-ui/react 1.8 → 1.9 (+8.2 kB) and
    // react-resizable-panels 4.13 → 4.27 (+4.4 kB), measured one at a time.
    // Both are inside the published ^ ranges, so consumers already resolve
    // them; holding the lockfile back would only hide the cost.
    // 127 → 134 kB (2026-12-20): phone drawers moved from vaul to Base UI's
    // Drawer (+5.85 kB measured against origin/dev).
    limit: '150 kB',
  },
  {
    name: 'timeline',
    path: 'dist/timeline/index.js',
    limit: '18 kB',
  },
  {
    name: 'voice',
    path: 'dist/voice/index.js',
    limit: '60 kB',
  },
  {
    // workflow-builder. @xyflow/react is a peer dep — size-limit treats peer
    // deps as external, so the measured ship size for the workflow surface is
    // ~12 kB (just our wrappers). Limit set at measured + ~20% headroom.
    name: 'workflow-builder',
    path: 'dist/workflow-builder/index.js',
    limit: '15 kB',
  },
  {
    // Raised 2.5 kB → 5.5 kB (3.0, lean entries): @xyflow/react's stylesheet
    // is now vendored into dist/styles/vendor/xyflow.css so styles.css
    // compiles without the (now optional) peer. size-limit used to treat the
    // `@xyflow/react/dist/style.css` import as an external peer and skip it;
    // it now follows the vendored file. Consumers pay the same bytes as
    // before — they previously got them from their own node_modules.
    // Measured 4.52 kB brotli; ~20% headroom.
    name: 'theme.css',
    path: 'dist/styles/theme.css',
    limit: '5.5 kB',
  },
  {
    // Bumped from 1 kB → 2 kB: canonical .lib.pen contract adds 6 full color
    // ramps (brand/neutral/error/info/success/warning, 10–11 stops each) plus
    // surface primitives, semantic tokens, shell sizing, typography, radii, and
    // spacing — all required by the design contract. Measured: 1.46 kB brotli.
    name: 'tokens.css',
    path: 'dist/styles/tokens.css',
    limit: '2 kB',
  },
  // post-preview surface — single PostPreview entry. Because PostPreview
  // statically dispatches across all 12 platforms, importing the named
  // export pulls in essentially the same matrix as the full barrel — the
  // second entry confirms there is no hidden re-export overhead.
  // Bumping these limits requires a written rationale (see CONTRIBUTING.md).
  {
    name: 'post-preview',
    path: 'dist/post-preview/index.js',
    limit: '45 kB',
  },
  {
    name: 'post-preview / PostPreview only',
    path: 'dist/post-preview/index.js',
    import: '{ PostPreview }',
    limit: '30 kB',
  },
  {
    // Every network and what they share. A page downloads the shared part and
    // the networks it shows. Measured 25.73 kB brotli; ~15% headroom.
    name: 'social-preview (every network)',
    path: 'dist/social-preview/index.js',
    limit: '30 kB',
  },
];
