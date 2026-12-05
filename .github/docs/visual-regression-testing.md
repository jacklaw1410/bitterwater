---
description: Visual regression testing strategy using the shared Playwright visual runner. Covers the case registry, the 2×3 project matrix, presets, deterministic setup, snapshot naming, and the update workflow.
---

# Visual Regression Testing Strategy

## Overview

Visual-matrix checks run through one Playwright suite, `e2e/visual/visual.test.ts`. The suite reads a case registry and captures every case once per project mode. It does not loop over viewports inside a single test. The `behaviour` project keeps targeted screenshots in individual specs.

| File                        | Responsibility                                       |
| --------------------------- | ---------------------------------------------------- |
| `e2e/visual/modes.ts`       | Canonical viewport and colour-scheme modes           |
| `e2e/visual/cases.ts`       | Case registry: route, preset, and per-case readiness |
| `e2e/visual/runner.ts`      | Fixture: seeding, clock, readiness, and capture      |
| `e2e/visual/visual.test.ts` | One test per registry entry                          |

## Project Matrix

`playwright.config.ts` generates six visual projects from three viewports and two colour schemes. Each visual project uses Desktop Chrome.

| Device  | Viewport   | Colour schemes |
| ------- | ---------- | -------------- |
| desktop | 1440 × 900 | light, dark    |
| tablet  | 834 × 1112 | light, dark    |
| mobile  | 390 × 844  | light, dark    |

The project names are `desktop-light`, `desktop-dark`, `tablet-light`, `tablet-dark`, `mobile-light`, and `mobile-dark`.

A seventh project, `behaviour`, runs every e2e spec outside `e2e/visual/`. It keeps the existing behaviour baselines unsuffixed through an explicit `snapshotPathTemplate`:

```text
{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}{-snapshotSuffix}{ext}
```

Only the six visual projects add the project name to snapshot filenames.

## Case Registry

Every captured page state is an entry in `e2e/visual/cases.ts`. Each entry supplies a stable `name`, the `route` to open, an optional `preset`, and an optional `ready` hook.

```typescript
{
  name: 'pi-estimation',
  route: 'gallery/pi-estimation',
  preset: 'deterministic',
  ready: async (page, runFor) => {
    await page.getByRole('button', { name: 'Play' }).click();
    await runFor(1_000);
    await page.getByRole('button', { name: 'Pause' }).click();
  },
}
```

The runner navigates to the route, prepares deterministic state, calls `ready`, waits for the page to settle, and captures a full-page screenshot. Add a case to the registry; do not add a new test file or viewport loop.

## Presets

The `preset` field selects how the runner waits for stable content.

| Preset          | Behaviour                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------- |
| `static`        | Default. Captures after fonts and images settle, with animations disabled.                   |
| `animated`      | Waits for page animations to go quiet (700 ms), then captures with animations still allowed. |
| `expensive`     | Same as `animated`, with a 20 s quiet-wait timeout for heavy canvases and image processing.  |
| `deterministic` | Installs a fake clock, lets `ready` advance it through `runFor`, then resumes the clock.     |

All presets capture after a second font wait and a stable document height. `static`, `expensive`, and `deterministic` capture with `animations: 'disabled'`; `animated` captures with `animations: 'allow'`.

## Deterministic Setup

The runner applies shared setup to every case, then adds preset-specific setup:

- **Global random seeding**: an init script runs before navigation and replaces `Math.random` with a seeded linear congruential generator. Random particle placement, jitter, and generated geometry are reproducible across runs.
- **Deterministic clock**: `deterministic` cases install `page.clock` before navigation at `2020-01-01T00:00:00.000Z`. The clock pauses before `ready`, so `runFor(milliseconds)` advances animation by an exact amount. It resumes in a `finally` block, even when `ready` throws.
- **Hydration settle**: after navigation, `deterministic` cases wait for `networkidle`, because fake timers can delay client hydration.
- **Full-page capture**: every screenshot uses `fullPage: true`. The runner injects `html { scrollbar-gutter: stable; }` after navigation, so hiding the scrollbar cannot reflow the layout mid-capture.

## Snapshot Directory

Snapshots live beside the visual test:

```text
e2e/
└── visual/
    ├── cases.ts
    ├── modes.ts
    ├── runner.ts
    ├── visual.test.ts
    └── visual.test.ts-snapshots/
        ├── home-page-desktop-light-linux.png
        ├── home-page-desktop-dark-linux.png
        └── ...
```

## Naming Conventions

Visual snapshot names combine the case name, the project mode, and the platform:

```text
{case-name}-{project-name}-{platform}.png
```

For example, `cover-flow-tablet-dark-linux.png` is the `cover-flow` case in the `tablet-dark` project on Linux. Playwright adds the `-darwin` or `-linux` platform suffix automatically.

Do not encode viewport sizes or colour schemes in `toHaveScreenshot()` arguments. The project supplies them, and Playwright adds the project suffix.

## Configuration

The comparison tolerance is configured once in `playwright.config.ts`:

```typescript
expect: {
  toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
},
```

Every project uses `0.01` (1%). Presets handle animation; keep the tolerance global. If a case cannot be made deterministic, raise the tolerance only for that case, and prefer fixing the rendering first.

## Running Tests

```bash
bun run test:e2e
bun run test:e2e -- e2e/visual
bun run test:e2e -- --project=desktop-light
```

`test:e2e` runs the behaviour project and all six visual projects. `test:all` adds the unit suite. `verify` covers format, lint, type checks, unit tests, and builds, but it does not run Playwright. Run both gates before pushing:

```bash
bun run test:e2e
bun run verify
```

### Update Snapshots

> **Warning**: Investigate mismatch root cause first. Update only after confirming:
>
> 1. Change is **intentional**
> 2. New behavior is **correct**
> 3. Change **reviewed and approved**

**Local (macOS):**

```bash
bun run test:e2e -- --update-snapshots
```

**CI (Linux):**

```bash
bun run test:e2e:ci-snapshot
```

Use `--project <name>` to narrow an update to one mode. The repository commits Linux baselines, and `test:e2e:ci-snapshot` regenerates them in the Docker image.

## Common Issues

### Font Rendering Differences

- The runner awaits `document.fonts.ready` before and after `ready`.
- Route chunks can register fonts late; the second wait covers that case.

### Animated Content

- Use `animated` only for content that settles on its own.
- Use `deterministic` when a case must advance time by an exact duration.
- Freeze SVGs with `freezeSVGAt()` when a case needs one frame of an infinite animation.

### Height Changes

- The runner waits for a stable `document.documentElement.scrollHeight` before capture.
- A full-page capture that keeps growing usually means an animation or async layout is still running.

### Platform Differences

- Playwright selects the platform suffix automatically. This repository commits Linux baselines; CI regenerates them in Docker.
- The default tolerance is 1%.
- Check whether a difference indicates a real bug before updating.

## Snapshot Review Checklist

- [ ] Investigate WHY snapshot no longer matches
- [ ] Verify change is intentional UI update
- [ ] Check the Linux baseline required by CI exists
- [ ] Review diff for unexpected changes
- [ ] Ensure the affected project passes with new snapshots
- [ ] Descriptive commit message for visual changes

> If a snapshot fails, don't immediately reach for `--update-snapshots`. Determine if the mismatch indicates a legitimate issue that needs a code fix.
