# 0003: Storybook and foundation pages

- Date: 2026-12-02
- Status: Accepted
- Branch: `feat/storybook`

## Context

Phase 4 (worked on from 23 Nov to 2 Dec 2026) sets up Storybook (React + Vite) in `packages/ui` by
hand, self-hosts the Inter font and builds four foundation pages from `tokens.json`. These pages
document the tokens and are the base for the components that follow. The Storybook docs are in
English only (developer documentation).

## Decisions

### Packages and versions

- Nine exact dev dependencies in `packages/ui`: `storybook`, `@storybook/react-vite` and
  `@storybook/addon-a11y` 10.6.6, `vite` 8.3.6, `react` and `react-dom` 19.3.1, `@types/react` and
  `@types/react-dom` 19.3.0, `typescript` 6.0.3 (same as the root).
- Before installing, newer versions were checked (age and security fixes). None had a security fix,
  so the checked versions were kept.
- React is a dev dependency for now. It becomes a peer dependency with the first component (Button).

### Supply chain and build scripts

- `allowBuilds` in `pnpm-workspace.yaml`: `esbuild: false` and `fsevents: false`. Their install
  scripts never run; esbuild uses its prebuilt platform package, and Storybook works without the
  fsevents build.
- No `@vitejs/plugin-react`: changes appear without a page reload. Keeping component state while
  editing (React Fast Refresh) is untested.
- `reactDocgen: "react-docgen"` is set explicitly, so the react-docgen-typescript plugin (and its
  minimatch dependency) stays inactive.

### Storybook safety settings

- The dev server listens only on `127.0.0.1:6006`.
- Telemetry is off through two mechanisms: `core.disableTelemetry` in `.storybook/main.ts`, and
  `STORYBOOK_DISABLE_TELEMETRY=true` in both scripts. The variable also applies in CI.
- No update check (`--no-version-updates`), no "What's new" notifications, and the onboarding
  checklist is hidden.

### Inter font

- Inter 4.1, copied by the owner from the official release into `packages/tokens/fonts`, under the
  SIL Open Font License 1.1. `SOURCE.md` records the source and the SHA-256 checksums. They match the
  owner's downloads, and the release archive matched an independent package record.
- `fonts.css` is the only file with `url(`, and it points only to the local file. It is imported once,
  in `.storybook/preview.ts`; the app will use the same import.
- `file` reports "version 4.66" for the font. This is an internal number inside the font, not the
  release number.

### Token data on the pages

- `@heykita/tokens` exports `tokens.json`. The pages read it directly, so they always show the
  current Figma export.
- `src/foundations/tokens.ts` treats the data as unknown and checks its shape when Storybook loads.
- Counts and lists are computed from the data. Where a page has hand-written text, it is checked
  against the data, and the page shows an error instead of wrong content.

### Visual design pass (Step 8b)

Based on the owner's Figma documentation frames, done in four stages (D8): shared layout and Token
Architecture (175e9b9), Colors (ab8b802), Typography (d48f1ec), Spacing, Borders & Type Scale
(c35493e).

- D1: layout values that are not tokens are allowed on the docs pages only, never in components:
  `--docs-content-max-width` 1312px, `--docs-description-width` 320px, `--docs-column-gap` 128px,
  `--docs-lead-max-width` 650px, `--docs-bar-factor` (3, or 4 from 640px card width), and the switch
  points 1024px and 640px, written in their queries.
- D2: below 1024px the two columns stack (description above card).
- D3: a status bar with the library name and the export date from `tokens.json`.
- D4: each token as a chip with swatch and name; CSS name and "→ alias · hex" as small secondary
  text, no "Value" labels.
- D5: Alias colors as a compact section at the end of the Colors page.
- D6: sample text "Find the right Kita for your family. ÄÖÜ äöü ß 0123456789".
- D7: mode order Desktop first.
- D8: four stages; the other pages kept working until their stage.
- D9: the group, role and modifier lists are computed from the data, because the Figma naming page
  is incomplete.
- D10: Colors is one page with three parts (Usage, Primitives, Alias).
- D11: "plain" sections without a card where a card adds nothing.
- D12: primitive and alias bars show color only; step and hex value are written below.
- D13: Usage chips keep the data order (alphabetical), with no hand-written lists. Alias bars are
  sorted lightest to darkest. Bars get a 1px border when their contrast with the page is below 3:1
  (WCAG 1.4.11).
- D14: the size table and fonts moved from Typography to "Spacing, Borders & Type Scale" (stage 4).
- D15: Mobile values in captions only where Mobile differs (computed).
- D16: the Typography page without white boxes, like the Figma frame.
- D17: the short heading sample "Find the right Kita for your family", shown after the style name
  (e.g. "H1 — Find the right Kita for your family").
- D18: the page name follows Figma: "Spacing, Borders & Type Scale".
- D19: a compact type table with a hint: values in px, CSS uses rem (px ÷ 16), and the CSS name
  pattern with one computed example.
- D20: the Figma look, with extras as light text (e.g. the computed note that "round" is 64px).
- The sidebar order is set in `preview.ts`: Introduction, Colors, Typography, Spacing, Borders &
  Type Scale.

### Styling exceptions

- Components may use the Primitive font family and font weight tokens (`--hk-font-family-*`,
  `--hk-font-weight-*`) until semantic typography tokens exist (owner, 2026-11-24). This goes into
  CLAUDE.md in the same step.
- No monospace token; `<code>` on the docs pages uses the body font (Inter).

### Accessibility

- Target WCAG 2.2 AA. The a11y addon checks every story. It is set to "todo" (reported, not failing)
  and switches to "error" with the Button.
- Every scrollable table wrapper has its own `aria-label`.
- Contrast finding: the a11y check on the Colors page found low contrast, including white on
  success at 4.48:1; the primitive bars became color only (D12). A full audit of the Figma
  components followed; it also found white on warning at 3.20:1 and further pairs. The owner fixed
  the palette in Figma and re-exported the tokens (6be7065: Light references re-pointed, Dark
  unchanged).
- Only Light mode is in use. Dark values exist under `[data-theme="dark"]` but are not switched on.

### CI

A "Build Storybook" step at the end of the existing job (d3be8d8). Job name, permissions, actions and
timeout are unchanged.

## Verification

- Storybook listens only on `127.0.0.1:6006`. With telemetry debugging on, no event was sent.
- Checksums of the direct packages and the noteworthy indirect ones (esbuild, fsevents, axe-core,
  minimatch, the docgen plugin) matched the registry. No build-script requests.
- Font: checksums matched; it loads from `127.0.0.1`, and the build includes it.
- Counts on the pages match `tokens.json` (e.g. 88 Usage colors, 57 Alias colors, 57 Primitive
  colors; 18 text styles; 19 scale values).
- Browser checks by the owner on every page: a11y with 0 violations, no requests outside
  `127.0.0.1`, Figma spot checks, widths down to 320px without sideways scrolling.
- Final state: `pnpm install --frozen-lockfile`, `format:check`, `lint`, `typecheck`, `tokens:check`
  and `storybook:build` pass locally. The CI run follows after the push.

## Accepted risk

- `minimatch` 10.2.6 (GHSA-g3hv-75wg-m249, Moderate) comes in through the unused docgen plugin
  (`glob`) and through ESLint. It is development only, and the path is checked again with every
  Storybook update.
- Harmless warnings: Node 26 prints a `module.register()` deprecation warning (DEP0205) when
  Storybook starts; Storybook's own UI warns that a `PopoverProvider` prop becomes mandatory in
  Storybook 11; a green dot on the gear icon is undocumented and caused no network traffic.
- axe "Inconclusive": the decorative arrows (hidden from screen readers), and one color-contrast
  result on the Token Architecture page (2 Dec 2026).

## Open questions

- CI job time against the 10-minute timeout (checked after the push).
- Switch a11y from "todo" to "error" with the Button.
- Dark palette design pass (contrast).
- `border radius/round` is 64px, so corners are fully round only up to 128px high. The owner
  decides in Figma whether "round" should be a fully round value.
- The Figma naming page is incomplete (D9).
- Data observation: `success` default points to green 600 and `neutral` default to grey 700; the
  other roles use step 500.
- ESLint and minimatch update (see CLAUDE.md, Open decisions).
- React Fast Refresh untested (see Supply chain).

## AI and owner

- AI (Claude Code) produced: the plan, the configuration, the page code and CSS, the data checks,
  the proposals and draft texts, and the security checks.
- The owner decided the package choices and all D-decisions, read the Figma frames, downloaded the
  font and checked its checksums, fixed the palette in Figma and re-exported the tokens, wrote the
  Usage Guidelines sentences, reviewed every page in the browser, edited the Claude Code permission
  rules by hand and approved every commit.
- AI mistakes found and corrected during review: wrong color counts in the plan (Alias has 66
  tokens but 57 colors), a wrong assumption about the CI file header, a counting slip in a token-name
  check, a wrong claim about CSS rule order (fixed with a more specific selector), a secret scan that
  did not run (variable not split by the shell) and a miscounted URL list in the build output.
