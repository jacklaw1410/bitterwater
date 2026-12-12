# Development Setup

## First-time Setup

```bash
bun upgrade --canary
bun install
bunx playwright install --with-deps
```

`bun fmt`, `bun lint`, and `bun check` are canary-only built-ins, so Bun canary (1.4.6+) is required.

## Build Commands

```bash
bun run dev                    # Start dev server
bun run dev --port 3000        # Dev server on specific port
bun run build                  # Production build
bun run preview                # Preview production build
bun run check                  # Svelte + TypeScript type checks
bun run lint                   # Lint (bun lint)
bun run lint:fix               # Lint and apply safe fixes (bun lint --fix)
bun run format                 # Auto-format code (bun fmt)
bun run format:check           # Check formatting without writing (bun fmt --check)
bun run test:all               # Run all tests (unit + e2e)
bun run test:e2e               # E2E tests (Playwright)
bun run verify                 # The CI-equivalent gate: format + lint + check + unit tests + build + storybook
bun run storybook              # Storybook on port 6006
bun run build-storybook        # Build Storybook static site
bun run generate:sitemap       # Regenerate checked-in static/sitemap.xml + static/robots.txt
```

### Sitemap and robots.txt

`static/sitemap.xml` and `static/robots.txt` (with the `Sitemap:` line) are generated files checked into the repo — they are the source of truth. The generator writes `static/` directly, and SvelteKit's static copy pulls both files into `build/` on every build; there is no generation step in the normal build chain. Generation is deterministic (sorted URLs, no timestamps), derived from the prerendered routes. Each URL's `<lastmod>` is the YYYY-MM-DD date of the last commit touching its route source (`routeSourcePaths` in `src/lib/sitemap.ts`: the home page's own `+page` files and home components, a station's whole route directory, and the shared `[slug]` route directory for blog posts; shared layout, build-stack, and dependency changes are excluded), so unchanged sources regenerate byte-identically; a URL whose source has no commit in history omits `<lastmod>`. After adding, removing, or renaming a gallery route, run `bun run generate:sitemap` (it builds the root artifact for route discovery, then writes `static/` in place) and commit the updated files. CI regenerates into a temp directory and fails if the checked-in files drift from fresh output; the build job checks out with `fetch-depth: 0` so the per-route git history behind `<lastmod>` is present. Every build ships the checked-in files as-is; there is no post-build sitemap step.

### Markdown twins and content negotiation

`bun run build` ends with `scripts/generate-markdown.ts`, which writes a Markdown twin (`<path>.md`) beside every prerendered page in `build/` (converting the page's `<main>` content; blog posts render from their `.svx` source, falling back to the rendered page when a post uses Svelte components). Redirect stubs and `404.html` get no twin (content-free pages get a frontmatter-only twin). At the edge, `worker.ts` (the Worker `main` in `wrangler.jsonc`, with `run_worker_first`) answers requests whose `Accept` explicitly allows `text/markdown` with the twin at the same URL (`Vary: Accept`, `Link` alternate to the web version, `Content-Signal` matching `_headers`); all other requests pass through to the static assets unchanged. Negotiation exists only behind `wrangler dev` and production — `vite dev`/`preview` always serve HTML. The preview workflow's static sync carries the inert `.md` files along harmlessly.

### Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: the `build` job builds the root artifact (`SITE_ORIGIN=https://www.bitterwater.dev`; the root base is the build default) after the format, lint, type-check, home-bundle, Storybook, and sitemap-drift gates; `test-unit` and `test-e2e` run in parallel. The `deploy` job then deploys that artifact unconditionally once the build and both test jobs succeed. It needs two Cloudflare credentials, and fails loudly if either is missing: the `CLOUDFLARE_API_TOKEN` secret and the `CLOUDFLARE_ACCOUNT_ID` variable. Pull requests run the build and test gates only; deploy and health check are skipped.

### Post-deploy health check

After a deploy, the deploy workflow's `health-check` job runs `scripts/health-check.sh` against the live site: `/` and `/gallery/pixelation` plus every `/_app/immutable/...` asset they reference must return 200, and an unknown path must return 404, with bounded retries for transient propagation failures. Every served page also carries a `<meta name="version" content="...">` tag holding the build's commit SHA (with a `-dirty` suffix when the build tree was uncommitted; resolution order `BUILD_SHA` > `GITHUB_SHA` > local git HEAD — see the `version` field from `resolveSiteConfig` in `src/lib/site.ts`), so the health check can prove the new version serves, not just a healthy one. The workflow passes the run's `github.sha` as the expected version. Run the same check manually against the live site with one command:

```bash
sh scripts/health-check.sh   # defaults to https://www.bitterwater.dev; pass a base URL to override
```

Without an expected version the script only reports the served version (`version=none` before the marker shipped). To assert freshness, pass the expected commit SHA as the second argument (or set `HEALTH_CHECK_EXPECTED_VERSION`); a mismatch — including a missing meta tag — is retried within the bounded attempts, then fails naming served vs expected:

```bash
sh scripts/health-check.sh https://www.bitterwater.dev <expected-commit-sha>
```

### Verification (the standard gate)

Before opening a PR — and before every dependency change — run the CI-equivalent gate:

```bash
bun run verify
```

`bun run verify` runs, in order:

1. **`bun fmt --check` + `bun lint`** (format + lint) with `CI=1`.
2. **Type check** (`bun run check`) with `CI=1`.
3. **Unit tests** (`vitest --run`) with `CI=1`.
4. **Production build** (`vite build`) with `CI=1`.
5. **Storybook build** (`bun run build-storybook`) with `CI=1`.

### Local browser tests

`bun run verify` includes Vitest browser tests, and `bun run test:e2e` runs Playwright. Both need Chromium's system libraries. Install them once per host:

```bash
bun run browser:deps
```

`install-deps` may ask for `sudo`. Check without changing anything:

```bash
bun run browser:deps:check
```

After that, local unit and e2e runs need no Docker. Docker is still used only for the CI snapshot image (`bun run test:e2e:ci-snapshot`). That script builds `linux/amd64` and bind-mounts `e2e` and `test-results`, so run it from the repository root.

### Dependency notes

- **opencv-js (`@techstark/opencv-js`): 4.x and 5.x are both supported.** OpenCV 5.0 changed the `HoughLinesP` output layout from one row per line (`N×4`) to a single flat row (`1×4N`); the pixelation mesh reader counts lines from the data length, which is layout-agnostic (issue #36). The mesh-sanity canary and the mesh probe (browser test project, real wasm) are the upgrade gates: they must pass with whichever major is installed.
- **TypeScript: keep below 7.** The project pins `typescript` to `~6.0.3` and Renovate caps it at `<7`. TypeScript 7's JS API shim exposes no `ScriptTarget`, which breaks svelte2tsx's docgen transform and fails the storybook build (issue #54). Do not bump to 7 until svelte2tsx supports it.

So "verified locally" always means "verified like CI".

**Pin policy.** `vite` and `vitest` are exact pins in `devDependencies`. Renovate's `testing` group updates them together, so the pair moves as one unit.

### Running Single Test

```bash
bunx vitest src/routes/gallery/brownian-motion/utils.spec.ts
bunx vitest --project storybook src/stories/Button.stories.svelte
```

## Code Style

### Formatting (Oxfmt)

- 2 spaces, no tabs
- Single quotes
- Trailing commas: all
- Print width: 100

> Note: Formatting handled by Oxfmt. Config lives in `.oxfmtrc.json`.

### TypeScript

- **Strict mode enabled** - no implicit any
- Prefer `interface` for object shapes, `type` for unions/aliases
- Avoid `any` - use `unknown` and narrow
- Export types separately from values
- Document exports with JSDoc

### Svelte 5 Runes (MANDATORY)

- Use `$state`, `$derived`, `$props`, `$effect` for all reactivity
- Use `$state.raw` for large objects only reassigned (not mutated)
- Prefer inline mutations for deeply reactive `$state` objects (`array.push()`)
- Use `$derived.by` for complex expressions
- Use `$effect` sparingly - prefer event handlers
- Prefer `$inspect.trace()` for debugging reactivity

### UI Primitives & Accessibility

- **RULE: NEVER build primitives (Dialog, Select, Accordion, Dropdown) from scratch.**
- You MUST import and use `bits-ui` for complex UI components. Custom accessibility logic will be rejected.

### Legacy Svelte Features to AVOID

| Old              | Use Instead                |
| ---------------- | -------------------------- |
| `on:click={...}` | `onclick={...}`            |
| `<slot>`         | `{#snippet}` + `{@render}` |
| `export let`     | `$props()`                 |
| `$:`             | `$derived` / `$effect`     |
| `let count = 0`  | `$state(0)`                |
| `class:name`     | `class={clsx}`             |

### Naming Conventions

- Components: PascalCase (`PlayPauseToggle.svelte`)
- Stories: PascalCase (`PlayPauseToggle.stories.svelte`)
- Utils/tests: kebab-case (`utils.spec.ts`, `brownian-motion/`)
- Props/functions: camelCase
- Types/interfaces: PascalCase

### Imports

- Use `$app/state` for page state (SvelteKit 2.1+)
- Use `$lib/` path alias for lib imports
- Imports auto-organized by Oxfmt

## Testing Strategy

### Unit Tests (Vitest)

- Test pure functions, utilities, and complex logic in `*.spec.ts` files.
- ALWAYS mock external dependencies (APIs, stores).
- Location: Place alongside the code being tested (e.g., `utils.spec.ts` next to `utils.ts`).

### Component Tests (Storybook)

- Use Storybook interaction tests (`play` function) for UI components.
- Import from `storybook/test` (NOT `@testing-library`).
- **Query priority (STRICT):** `getByRole` > `getByLabelText` > `getByText` > `getByTestId`.
- Location: `*.stories.svelte` files.

### E2E Tests (Playwright)

- Test full user journeys and integration points.
- Location: Files in `e2e/` directory, named `*.test.ts`.
- **Query priority (STRICT):** Use `page.getByRole()`, `page.getByLabel()`. NEVER use CSS/XPath selectors.
- Include screenshot snapshots with `expect(page).toHaveScreenshot()`.

### Visual Regression Testing

- Uses platform-specific snapshots (`*-darwin.png`, `*-linux.png`).
- Configure tolerance via `maxDiffPixelRatio` to prevent flaky tests.

## UI & Styling Constraints

**RULE: NEVER use subjective or inline CSS styling. Use deterministic CSS tokens.**

1. **Spacing & Layout:**
   - NEVER use hardcoded pixel values for spacing (`margin`, `padding`, `gap`).
   - YOU MUST use the token scale: `var(--spacing-xs)` through `var(--spacing-xl)`.
   - Avoid rigid grids. Favor flex layouts using `gap: var(--spacing-md)` or similar for "organic" flow.

2. **Colors:**
   - NEVER use raw hex codes (e.g., `#000000`).
   - YOU MUST use the brand palette (e.g., `var(--color-brand-blue)`, `var(--color-bg)`, `var(--color-text)`).

3. **Radii & Borders (The "Playful" Aesthetic):**
   - NEVER use perfectly square corners (`border-radius: 0`) for containers.
   - YOU MUST apply `var(--radius-lg)` or `var(--radius-xl)` to achieve the soft, approachable style.

4. **Typography:**
   - Headers/Display Text MUST use `var(--font-itim)`.
   - Technical Data, Code Blocks, and Numbers MUST use `var(--font-roboto-mono)`.

5. **Interactions:**
   - All interactive elements (buttons, cards) MUST include motion.
   - YOU MUST use: `transition: transform 0.2s var(--ease-out-back);` and `transform: scale(0.98);` on `:active` states.

## Worktree Management

**RULE: Automatically create a worktree for tasks spanning multiple files/sessions or risky refactors. Use the current branch for quick fixes.**

### Worktree Lifecycle

1. **Create**: `git worktree add ../<name> -b <branch-name>`
2. **Work**: Implement changes
3. **Commit**: Clear commit message
4. **Tear down**:

   ```bash
   git worktree remove ../<worktree-name>
   git branch -d <branch-name>
   rm -rf ../<worktree-name>
   ```

### Git Safety Protocol

- **Never force push** to main
- **Never update git config**
- **Never skip hooks** (--no-verify) unless explicitly requested
- **Never run destructive commands** (hard reset, --force) without explicit request

## Review Checklist

Before submitting changes:

- [ ] `bun run check` - type errors
- [ ] `bun run lint` - linting issues
- [ ] `bun run test:all` - unit and E2E tests
- [ ] `bun run build` - production build
