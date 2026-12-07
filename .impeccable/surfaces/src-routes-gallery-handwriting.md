---
version: 1
slug: 'src-routes-gallery-handwriting'
primary_target: 'src/routes/gallery/handwriting'
related_targets: []
---

# Handwriting spike — surface brief

Mode: Experience
Audience: curious developers/designers arriving from the gallery or a direct link.
Job: watch a sentence appear in ink on an open notebook and understand that flat page-space layout can inherit the page's perspective.
Status: unlisted spike; no gallery metadata until the approach is proven.
Constraints: no new dependencies; SVG + CSS 3D; deterministic output; honor reduced motion; readable text alternative.

## Direction contract

THESIS: One open notebook written into by an unseen hand, the writing lensing with the page — not a flat font demo. It refuses the centered headline card and the typing-cursor trope.
OWN-WORLD: paper surfaces, ink-800 strokes, blue-gray ruled lines, a single red margin rule, and seeded sketch tremble adapted from InkFrame's wave model.
STORY: The visitor watches a sentence accumulate letter by letter, notices the ink stay on the curved rules through the tent-shaped perspective, and understands the single-transform trick.
FIRST VIEWPORT: A notebook spread centered at min(92vw, 1080px), spine down the middle; the right page holds two ruled writing lines at reading size; the left page is nearly empty with a small taped annotation; one quiet replay control below.
FORM: Two page planes rotated around a shared spine, each holding an SVG in flat page coordinates; glyphs follow a pre-warped baseline. seed: none (pinned) — "notebook ... half-open ... tent-like ... letters ... not strictly following a font, but mutating the glyph".
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
