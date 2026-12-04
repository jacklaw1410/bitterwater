---
name: Bitter Water
description: A hand-drawn field notebook for interactive water and garden experiments.
colors:
  paper: '#faf7ef'
  paper-raised: '#f3ecdd'
  ink: '#10233d'
  ink-muted: '#54647a'
  brand: '#2563eb'
  brand-deep: '#1d4ed8'
  marker: '#ffd98a'
  marker-strong: '#f5c04a'
  night-paper: '#0b1725'
  night-raised: '#13253a'
  night-text: '#edf3fb'
  night-muted: '#a9bad2'
typography:
  display:
    fontFamily: 'Itim, Segoe Print, cursive'
    fontSize: '2.75rem'
    fontWeight: 400
    lineHeight: 1.12
  title:
    fontFamily: 'Itim, Segoe Print, cursive'
    fontSize: '2.125rem'
    fontWeight: 400
    lineHeight: 1.3
  body:
    fontFamily: 'Itim, Segoe Print, cursive'
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: 'Roboto Mono, ui-monospace, monospace'
    fontSize: '0.75rem'
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: '0.08em'
rounded:
  sm: '8px 6px 10px 7px / 7px 9px 6px 8px'
  md: '14px 9px 16px 11px / 11px 15px 9px 14px'
  lg: '19px 13px 22px 15px / 15px 20px 13px 18px'
  full: '9999px'
spacing:
  tight: '0.5rem'
  base: '0.75rem'
  comfortable: '1.5rem'
  section: '2.5rem'
  page: '72rem'
components:
  button-primary:
    backgroundColor: '{colors.brand}'
    textColor: '#ffffff'
    rounded: '{rounded.md}'
    padding: '0.35rem 1.5rem'
  button-secondary:
    backgroundColor: '{colors.paper-raised}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    padding: '0.3rem 1rem'
  station-card:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    padding: '1.25rem'
  marker-highlight:
    backgroundColor: '{colors.marker}'
    textColor: '{colors.ink}'
---

## Overview

Bitter Water is a hand-drawn field notebook for interactive experiments. The drawing hand carries the personality: wobbly ink outlines, blue marker wash slightly off register, amber crayon highlights, taped paper, and coarse hatching. The result should feel cartoon-ish because a person drew it, never because it uses cartoon props.

The visual system belongs to the site, not to a framework. Light mode is warm cream field-notebook paper. Dark mode is ink on night paper, not a gray inversion. Itim carries voice and hierarchy; Roboto Mono carries measurements, labels, and technical asides.

## Colors

- **Paper** is the page and sheet surface: `--paper-50`, `--paper-100`, `--paper-200`, `--paper-300`. Keep it warm; amber is an accent, not the page tint.
- **Ink** is the drawing and reading color: `--ink-900` through `--ink-100`, exposed as `--text-primary`, `--text-secondary`, and `--text-disabled`.
- **Brand blue** is the water and the action color: `--brand-500`, `--brand-600`, `--brand-700`. Marker wash uses `--brand-200`; the stream uses `--brand-600` with a lighter current.
- **Amber** is crayon emphasis, never a large fill: `--amber-300`, `--amber-400`, `--amber-500`, exposed as `--marker`, `--marker-soft`, and `--marker-text`.
- **Night paper** keeps the same relationships: `--surface-page: #0b1725`, raised sheets at `#13253a`, primary text at `#edf3fb`, secondary text at `#a9bad2`, and focus at `#9dc0ff`.

Text, secondary text, links, placeholders, and marker text meet WCAG AA in both themes. Marker text switches to light ink on a deep amber wash in dark mode.

## Typography

- **Itim** is the voice: headings, body copy, buttons, and station text. It is always set with generous line height and no synthetic weight changes.
- **Roboto Mono** is the instrument: labels, counters, measurements, and the small technical register. Uppercase labels may use letter spacing; prose never does.
- The scale is token-driven from `--text-xs` to `--text-4xl`. The hero uses `--text-4xl`, section titles use `--text-3xl`, station titles use `--text-xl`, and body copy uses `--text-base`.
- Keep measure narrow. Hero copy stays near 34rem; station descriptions stay near 30rem. Do not stretch handwritten prose across the full page.

## Layout

The home page is the gallery. It has one offer in the first viewport and one visual index below it.

- The content column is capped by `--max-width: 72rem`.
- The stream is a narrow vertical spine with two columns of station sheets alternating left and right. The spine is the index; do not add a separate register.
- Every station connector must meet the stream. Left cards end at the stream, right cards begin at it.
- Below `900px` the copy stays left and the stream stays right. Station sheets stack in one column, still ending at the stream.
- At `560px` and `320px` the same order holds. Nothing may clip, overlap, or create horizontal scroll.
- The page uses fluid spacing from the token scale, not per-breakpoint pixel patches.

## Elevation & Depth

Depth is pencil and paper, not glass or neon.

- `--shadow-sm`, `--shadow-md`, and `--shadow-lg` are soft ink shadows.
- `--shadow-sketch` adds a short offset pencil mark under cards and buttons.
- Sheets sit above the page with `--surface-default`; raised or hovered surfaces use `--surface-raised`.
- Tape is a translucent amber or paper strip. It overlaps the sheet edge and moves with the card, never against it.

## Shapes

- Corners are deliberately unequal, like cut paper: `--radius-sm`, `--radius-md`, `--radius-lg`, `--sketch-radius`, and `--sketch-radius-alt`.
- Borders use `--stroke-thin`, `--stroke`, and `--stroke-bold`. A card has a visible ink edge; do not remove it in favour of a shadow-only card.
- `InkFrame` draws the wobbly outline. The frame is decorative and `aria-hidden`.
- The stream is a hand-drawn line with a marker wash, a head circle, and small radiating strokes at the top. The wash and head must never clip at the viewport edge.

## Components

- **Header**: wordmark as the only header link, theme toggle as the only control, and a hand-ruled divider. No Gallery nav item, no Home item.
- **Hero**: one heading, one supporting paragraph, and one primary CTA. The CTA uses a blue marker fill and a drawn arrow. It has no underline; focus remains a visible ring.
- **Station sheet**: linked paper card with a title, short description, optional thumbnail, `InkFrame`, and `Tape`. Left and right cards use the same lift and tilt on hover and keyboard focus. No sequence numbers and no ghost "Visit station" control.
- **Stream**: decorative spine, `aria-hidden`, with a markered line and spring head.
- **Buttons**: sketch radius, token color, and a small rotate. Primary buttons fill with brand blue; secondary buttons use paper; ghost buttons use tinted wash.
- **Canvas demos**: each canvas carries fallback text that describes the visualization. Decorative SVGs are `aria-hidden`; meaningful SVGs need an accessible name.
- **Motion**: `--duration-fast: 150ms`, `--duration-normal: 300ms`, `--duration-slow: 600ms` with `--ease-ink` and `--ease-out-bounce`. Hover lift is brief. Reduced motion removes entrance delays, stream motion, and smooth scrolling, leaving the final state.
- **Focus**: `--border-focus` provides a visible 3px ring on every interactive element. Never remove it.

## Do's and Don'ts

- Do keep the drawing hand visible: uneven edges, marker wash, tape, and hatching.
- Do keep the first viewport focused on the offer and the gallery action.
- Do keep dark mode as ink on night paper.
- Do preserve WCAG AA contrast, keyboard access, and reduced-motion behavior.
- Do use Roboto Mono only for technical voice.
- Don't add a second gallery navigation item, sequence numbers, or decorative CTA clones.
- Don't wash the paper out to cool gray; the page stays warm.
- Don't turn the style into literal cartoon furniture: no googly eyes, speech bubbles, mascots, or joke fonts.
- Don't use hard offset blocks, glassmorphism, or neon glows for depth.
