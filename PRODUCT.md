<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner, a developer-designer who publishes interactive web experiments, and visitors — curious developers and designers — who browse the home stream and gallery to see what was made and how.

## Product Purpose

Bitter Water is a personal digital garden of interactive web experiments. It exists to make each experiment understandable as a mechanism, not only as a visual. Success means a visitor understands how an effect works and wants to try it.

## Positioning

Hand-built experiments published as a living document of the author's learning in Svelte and creative coding. Each piece demonstrates a mechanism on the real web platform rather than presenting a marketing claim or a screenshot of one.

## Operating Context

Visitors move between the home stream, the gallery index, and individual experiment routes. Experiments are evaluated on the rendered web page and, when the author wants to inspect the code, by running the repository locally with Bun.

## Capabilities and Constraints

Svelte 5 and SvelteKit, built with Vite and managed with Bun. Gallery routes are discovered from per-experiment metadata. The product has no accounts, billing, or backend service; experiments run in the visitor's browser.

## Brand Commitments

The name Bitter Water and the personal digital-garden voice are fixed. The interface speaks in an ink-on-paper material language: sketch-like edges, paper surfaces, and restrained annotation. Experiments may be expressive, but they remain part of that world.

## Evidence on Hand

Real, working experiment routes under `src/routes/gallery`, the home stream and station components, project README, and the design tokens in `static/app.css`. There are no testimonials, customer claims, or benchmarks to reuse.

## Product Principles

- Show the mechanism, not just the result.
- Build the real interaction; do not substitute a picture of it.
- Keep each experiment isolated enough to study and small enough to read.
- Let the artifact lead and keep the surrounding interface quiet.

## Accessibility & Inclusion

No formal conformance target is confirmed. Experiments must keep their content readable by assistive technology and must honor `prefers-reduced-motion`; animation is never the only way to reach the result.
