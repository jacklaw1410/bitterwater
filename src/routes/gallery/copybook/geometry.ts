/**
 * Page geometry for the copybook spread.
 *
 * One arch drives the page contour, the ruled lines and the ink. The arch is a broad hump above a
 * small foredge lift, so each page rises off the spine, crests, and meets a straight vertical
 * foredge.
 */

/** SVG view box width for one page. */
export const PAGE_WIDTH = 600;
/** SVG view box height for one page. */
export const PAGE_HEIGHT = 780;

/** Peak height of the page arch above the flat baseline. */
export const ARCH_LIFT = 66;
/** Height the arch retains at the foredge. */
export const ARCH_EAVE = 22;

/** Top edge of the page ribbon. */
export const PAGE_TOP = 118;
/** Bottom edge of the page ribbon at the spine. */
export const PAGE_BOTTOM = 714;
/** Straight foredge x-position of the page ribbon. */
export const PAGE_FORE = 578;

/** Bottom edge of the page-stack ribbon. */
export const STACK_BOTTOM = 726;
/** Foredge x-position of the page-stack ribbon. */
export const STACK_FORE = 590;
/** Bottom edge of the cover ribbon. */
export const COVER_BOTTOM = 738;
/** Foredge x-position of the cover ribbon. */
export const COVER_FORE = PAGE_WIDTH;

/** Baseline of the first ruled line. */
export const RULE_FIRST = 168;
/** Vertical distance between ruled baselines. */
export const RULE_STEP = 40;
/** Ruled lines per page; the top rule stays clear above the writing. */
export const RULE_COUNT = 13;
/** Left end of each ruled line. */
export const RULE_START = 64;
/** Right end of each ruled line. */
export const RULE_END = 552;
/** Page-local x where the ruled lines meet the spine. */
export const RULE_SPINE: Record<Side, number> = { left: PAGE_WIDTH, right: 0 };

/** Outer margin where writing begins. */
export const PAGE_ORIGIN_X = 80;
/** Inner red margin rule. */
export const MARGIN_X = PAGE_WIDTH - 72;
/** Keep ink clear of the red margin rule. */
export const MAX_LINE_WIDTH = MARGIN_X - 10 - PAGE_ORIGIN_X;

/** Which page of the spread a value belongs to. */
export type Side = 'left' | 'right';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const arch = (u: number) => ARCH_LIFT * 4 * u * (1 - u) + ARCH_EAVE * u;

const archParam = (x: number, side: Side) => {
  const u = clamp01(x / PAGE_WIDTH);
  return side === 'left' ? 1 - u : u;
};

/** How far the paper rises above the flat baseline at page-local x. */
export const surfaceOffset = (x: number, side: Side) => arch(archParam(x, side));

/** Local size multiplier: glyphs grow a little where the crest is closest. */
export const crestScale = (x: number, side: Side) =>
  1 + (0.06 * surfaceOffset(x, side)) / (ARCH_LIFT + ARCH_EAVE);

/** Baseline y for a written line at page-local x. */
export const baselineAt = (baseY: number, x: number, side: Side) => baseY - surfaceOffset(x, side);

const DEG = Math.PI / 180;

/** Pivot for the tilt projection, in page units. */
export const TILT_PIVOT = PAGE_HEIGHT / 2;

/**
 * Projects a flat page point through the notebook tilt.
 *
 * The page's own depth foreshortens with cos, and the gull-wing arch rises into view with sin:
 * face-on (0 degrees) the page is flat, and edge-on (90 degrees) only the arch profile and paper
 * thickness remain.
 */
export const projectY = (x: number, y: number, side: Side, tilt: number, depth = 0) =>
  TILT_PIVOT +
  (y - TILT_PIVOT) * Math.cos(tilt * DEG) -
  surfaceOffset(x, side) * Math.sin(tilt * DEG) +
  depth;

/** Red margin rule for one page, from its top edge to its bottom edge. */
export const marginLine = (side: Side, tilt = 0) => {
  const x = side === 'left' ? MARGIN_X : PAGE_WIDTH - MARGIN_X;
  const top = projectY(x, PAGE_TOP, side, tilt);
  const bottom = projectY(x, PAGE_BOTTOM, side, tilt);
  return `M ${x.toFixed(2)} ${top.toFixed(2)} L ${x.toFixed(2)} ${bottom.toFixed(2)}`;
};

/** Signed slope of the baseline in page space; positive means falling. */
export const baselineSlope = (x: number, side: Side) => {
  const u = clamp01(x / PAGE_WIDTH);
  const direction = side === 'left' ? -1 : 1;
  const rise = (4 * ARCH_LIFT * (1 - 2 * u) + ARCH_EAVE) * direction;
  return -rise / PAGE_WIDTH;
};

/** Thickness of the page stack, in page units. */
export const STACK_DEPTH = STACK_BOTTOM - PAGE_BOTTOM;

const pathOf = (points: readonly (readonly [number, number])[], close = false) => {
  const path = points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ');
  return close ? `${path} Z` : path;
};

const edgePoints = (y: number, side: Side, tilt: number, fore: number, steps = 40) =>
  Array.from({ length: steps + 1 }, (_, index): [number, number] => {
    const value = (fore * index) / steps;
    const x = side === 'left' ? PAGE_WIDTH - value : value;
    return [x, projectY(x, y, side, tilt)];
  });

/** Margin the cover board keeps beyond the page block. */
export const COVER_LIP = 16;

const surfaceShape = (top: number, bottom: number, fore: number, side: Side, tilt: number) =>
  pathOf(
    [...edgePoints(top, side, tilt, fore), ...edgePoints(bottom, side, tilt, fore).reverse()],
    true,
  );

/** Page outline, projected for the current tilt. */
export const pageShape = (side: Side, tilt = 0) =>
  surfaceShape(PAGE_TOP, PAGE_BOTTOM, PAGE_FORE, side, tilt);

/** Cover board outline, so the notebook keeps a visible edge when it faces the viewer. */
export const coverBoardShape = (side: Side, tilt: number) =>
  surfaceShape(PAGE_TOP - COVER_LIP, COVER_BOTTOM, COVER_FORE, side, tilt);

/** Page edge band at the given thickness, so the stack stays visible edge-on. */
export const edgeShape = (side: Side, tilt: number, depth: number, fore: number) => {
  const top = edgePoints(PAGE_BOTTOM, side, tilt, fore);
  const bottom = top.map(([x, y]): [number, number] => [x, y + depth]).reverse();
  return pathOf([...top, ...bottom], true);
};

/** Flat baselines for each ruled line before arch projection. */
export const ruleBases = Array.from(
  { length: RULE_COUNT },
  (_, index) => RULE_FIRST + index * RULE_STEP,
);

const rulePath = (baseY: number, side: Side, tilt: number) => {
  const steps = 24;
  const points: string[] = [];
  const from = side === 'left' ? RULE_START : RULE_SPINE[side];
  const to = side === 'left' ? RULE_SPINE[side] : RULE_END;

  for (let index = 0; index <= steps; index += 1) {
    const x = from + ((to - from) * index) / steps;
    const y = projectY(x, baseY, side, tilt);
    points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return points.join(' ');
};

/** Rule paths for one page at the given tilt. */
export const rulesFor = (side: Side, tilt = 0) =>
  ruleBases.map((baseY) => rulePath(baseY, side, tilt));
