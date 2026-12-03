# @heykita/ui

React components of the HeyKita design system, documented in Storybook.

Status: Storybook and the four foundation pages are built. Components are planned; the first one
will be the Button.

## Storybook

Run from the repo root:

| Command                | What it does                                                                     |
| ---------------------- | -------------------------------------------------------------------------------- |
| `pnpm storybook`       | Starts the dev server at http://127.0.0.1:6006 and opens the browser             |
| `pnpm storybook:build` | Builds the static Storybook into `packages/ui/storybook-static/` (not committed) |

They call this package's `storybook` and `build-storybook` scripts. CI also runs the build (pull
requests and pushes to main).

Safety settings:

- The dev server listens only on `127.0.0.1`, not on the local network.
- No telemetry: `STORYBOOK_DISABLE_TELEMETRY=true` in both scripts and `core.disableTelemetry` in
  `.storybook/main.ts`.
- No update check (`--no-version-updates`) and no "What's new" notifications.
- The build scripts of `esbuild` and `fsevents` never run (`allowBuilds` in `pnpm-workspace.yaml`).

## Tokens and fonts

`.storybook/preview.ts` imports `@heykita/tokens/tokens.css` and `@heykita/tokens/fonts.css`
once. The Inter font is stored in `packages/tokens/fonts` (SIL Open Font License 1.1, source and
checksums in `SOURCE.md`). Nothing is loaded from external sites.

Styling rules (the full rules are in CLAUDE.md):

- Only token variables (`var(--hk-…)`), never raw color, font, spacing, radius or shadow values.
- Components use Usage tokens. Temporary exceptions until more Usage tokens exist:
  - border width and radius come from Alias (`--hk-border-width-*`, `--hk-border-radius-*`)
  - spacing uses the Primitives scale (`--hk-scale-*`)
  - font family and font weight use the Primitives (`--hk-font-family-*`, `--hk-font-weight-*`)
- Text comes in through props, so components stay language-independent.

## Foundation pages

| Page                              | Shows                                                      |
| --------------------------------- | ---------------------------------------------------------- |
| Introduction (Token Architecture) | The three token layers, naming, modes and how to update    |
| Colors                            | Usage colors, Alias roles and Primitive ramps              |
| Typography                        | The 18 text styles with Mobile and Desktop sizes           |
| Spacing, Borders & Type Scale     | Spacing scale, border tokens, font settings and type table |

The pages read `tokens.json` directly, so they always match the current Figma export. Its shape
is checked when Storybook loads (`src/foundations/tokens.ts`). Counts and lists are computed from
the data. Where a page has hand-written text, it is checked against the data, and the page shows
an error instead of wrong content.

Docs layout exception: a few layout widths, a bar factor and two switch points (1024px and 640px)
in `Foundations.module.css` are not tokens. They are allowed only on these docs pages, never in
components.

## Accessibility

Target: WCAG 2.2 AA. The a11y addon checks every story. For now it reports problems in the a11y
panel without failing ("todo"); from the Button onwards it will fail ("error"). Only Light mode is
in use: the Dark values exist under `[data-theme="dark"]` but are not switched on yet.

## Known dependency note

`@storybook/react-vite` brings in `minimatch` 10.2.6 through
`@joshwooding/vite-plugin-react-docgen-typescript` and `glob`. That plugin is not used
(`reactDocgen: "react-docgen"` in `.storybook/main.ts`), and it is only a development dependency.
Check this path again with every Storybook update (`pnpm why minimatch`).

## Decisions

Key decisions are recorded in `docs/decisions/` (0001 monorepo skeleton, 0002 design tokens).
The Storybook decisions follow in 0003 (planned).
