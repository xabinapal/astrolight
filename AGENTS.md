# AGENTS.md

## Purpose and authority

Astrolight is a reusable website and documentation template. Astro
generates the static site and Starlight renders documentation. Keep the
bootstrap content generic until adapting the template for a project. When
adapting it, base project-specific claims and instructions on verified sources.

This file is the repository-wide operating contract for coding agents. Follow
more specific `AGENTS.md` files only within their subtree. `DESIGN.md` records
the website's interface and accessibility guidance.

## Structure and workflows

- `src/pages/` contains Astro pages; `src/content/docs/docs/` contains Starlight
  content served under `/docs/`; `src/styles/` contains website styling.
- Use Node.js 26.8.1+ in the Node 26 line and npm 12. `make dev` installs locked
  dependencies if needed and starts the development server.
- Run `make help` for repository commands. Validate the nearest affected behavior,
  then run applicable formatting, lint, security, test, and build checks. Use
  `make release-gates` for the full site release gate.
- `dist/`, `.astro/`, and `node_modules/` are generated; do not commit them.
  Keep npm's lockfile synchronized using npm when dependencies change.
- Release Please owns version updates and the changelog. The tag workflow
  deploys the checked build to GitHub Pages; see `docs/releasing.md`.

## Working discipline

- Inspect the working tree and relevant source before editing. Preserve unrelated
  user changes and keep changes bounded to the requested outcome.
- Do not deploy, publish, change remote settings or DNS, commit, amend, rebase,
  push, or rewrite history unless explicitly authorized.
- Keep local secrets out of source, generated output, logs, and fixtures. Avoid
  committing machine-local configuration.
- Reuse suitable capabilities. Review the maintenance, license, security,
  transitive impact, and operational cost of dependency changes.
- Keep documentation, configuration, Make targets, and CI synchronized when
  their behavior changes. Public claims and instructions must be verifiable.
- Preserve accessible semantic markup, keyboard navigation, focus visibility,
  readable contrast, responsive layouts, and reduced-motion behavior.

## Commits and completion

Use lowercase Conventional Commit titles without scopes: `feat`, `fix`, `docs`,
`refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert`. Use `!` only
for intentional breaking changes. Do not add AI attribution or generated-by
statements. Commit only when authorized and at validated checkpoints.

Before declaring work complete, run applicable checks, confirm generated output
and the working tree contain no accidental files or secrets, update affected
documentation, and report checks not run and remaining risks. Update this file
when stable repository boundaries or workflows change.
