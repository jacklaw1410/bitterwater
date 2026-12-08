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
STORY: The visitor watches a sentence draw stroke by stroke, notices the ink stay on the curved rules through the opened-book perspective, and understands the single-transform trick.
FIRST VIEWPORT: A notebook spread centered at min(92vw, 900px), spine down the middle; the right page holds three ruled writing lines at reading size; the left page is nearly empty with a small annotation; a replay control and an elevation slider below.
FORM: A bilaterally symmetric open-book spread built from cubic Bézier arches: page, page-stack and cover ribbon all rise from the spine, crest, and meet straight vertical foredges, with a spine-hub ellipse at the base. Each page holds an SVG in flat page coordinates; glyphs take the arch's local tangent, and strokes trace in writing order. One rotateX tilt carries the whole spread, and a slider tunes elevation from facing the screen to facing the ceiling. seed: none (pinned) — "symmetric open book ... gull-wing ... S-curve page contours".
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
