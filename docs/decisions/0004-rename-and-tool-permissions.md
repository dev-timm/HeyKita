# 0004: Product rename and Claude Code tool permissions

- Date: 2026-12-02
- Status: Accepted
- Branch: `feat/storybook`

## Context

Two changes made on the Storybook branch that are not about Storybook: the product got a new name,
and Claude Code got rules that limit which connector tools it may use.

## Product rename (KitaConnect → HeyKita)

### Why

The name KitaConnect is already used elsewhere. The product is now called HeyKita.

### New names

- Package scope `@heykita/` (`@heykita/web`, `tokens`, `ui`, `config`), root package `heykita`
- CSS prefix `--hk-` (was `--kc-`)
- Figma library "HK Design System", draft file "HeyKita - AI Drafts"
- Final website frames "HeyKita - Landing Page - Final", "HeyKita - Log in Page - Final",
  "HeyKita - Sign up Page - Final"

### What keeps the old name on purpose

- The local project folder.
- The bodies of decision notes 0001 and 0002. They are historical records, so each got a dated
  rename note at the top and the text below it is unchanged.
- Git history.
- The GitHub repository, until it is renamed in Step 11 (with the remote URL update).

### How it was done and verified

- 9951359: the owner renamed the library in Figma and re-exported the tokens. Only the source block
  of `tokens.json` changed; `tokens.css` stayed byte-for-byte the same.
- a09f8af: the rename in the repo, made with plain find-and-replace per file (no scripts).
  - `pnpm install --offline` updated the lockfile without downloading anything: a 5-line diff, only
    the workspace link names, all still `workspace:*` and local `link:` entries.
  - `tokens.css` was regenerated. Replacing only the prefix and the product name in the old file
    gives exactly the new file, so all 267 values are unchanged.
  - `pnpm install --frozen-lockfile`, `tokens:check`, `format:check`, `lint`, `typecheck` and
    `storybook:build` pass. A final search found the old names only where they are kept on purpose.
  - The owner checked Storybook in the browser.

## Claude Code tool permissions (1b7e22f)

### Situation

The Figma and Claude Docs connectors come from the claude.ai account, not from this repository.
Figma offers tools that read designs and tools that create or change things in Figma files. The
project rules say Claude Code may read Figma but never change the source files.

### Decision

Deny rules in `.claude/settings.json`:

- the whole Claude Docs connector: `mcp__claude_ai_Claude_Docs__*`
- the 22 Figma tools that create or change something, each by its exact name (including
  `use_figma`)

The Figma read tools stay available and ask for approval on every use. `create_session` is kept,
because the Figma connector may need a session even for reading. The rule syntax follows the
official Claude Code permissions documentation.

### Limits

- This is a blocklist. A new Figma tool that changes something would not be covered and would only
  ask for approval. Denying the whole Figma connector would also block reading.
- The rules live in the project settings and only apply inside this project. Deny rules always take
  precedence over ask and allow rules (official Claude Code permissions docs).
- Two other tool sources are outside these rules: the built-in easel plugin (listed as `@builtin`,
  one chart tool) and the VS Code connection claude-vscode (one tool, getDiagnostics, which by its
  name only reads the editor's error markers).

### How it was done and verified

Claude Code is denied editing `.claude/**`, so the owner edited the file by hand. Claude Code then
checked the diff (only the new lines), that the file is valid JSON and that it has no byte order
mark. Right after the save, the denied tools were no longer available in the running session.

## AI and owner

- AI (Claude Code) produced: the rename proposal with file and line counts, the edits (CLAUDE.md
  only after the owner approved the diff), the checks and proofs, and the deny-rule proposal based
  on the official documentation.
- The owner decided the new name and all new names, renamed the library, draft file and frames in
  Figma, re-exported the tokens, approved the CLAUDE.md diff, chose to keep `create_session`
  available, edited `.claude/settings.json` by hand and approved every commit.
