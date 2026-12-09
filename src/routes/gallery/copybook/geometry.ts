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

/** Red margin rule for one page, from its top edge to its bottom edge. */
export const marginLine = (side: Side) => {
  const x = side === 'left' ? MARGIN_X : PAGE_WIDTH - MARGIN_X;
  const top = PAGE_TOP - surfaceOffset(x, side);
  const bottom = PAGE_BOTTOM - surfaceOffset(x, side);
  return `M ${x.toFixed(2)} ${top.toFixed(2)} L ${x.toFixed(2)} ${bottom.toFixed(2)}`;
};

/** Signed slope of the baseline in page space; positive means falling. */
export const baselineSlope = (x: number, side: Side) => {
  const u = clamp01(x / PAGE_WIDTH);
  const direction = side === 'left' ? -1 : 1;
  const rise = (4 * ARCH_LIFT * (1 - 2 * u) + ARCH_EAVE) * direction;
  return -rise / PAGE_WIDTH;
};

const ribbon = (top: number, bottom: number, fore: number, side: Side) => {
  const rise = (4 * ARCH_LIFT + ARCH_EAVE) / 3;
  const fall = (4 * ARCH_LIFT + 2 * ARCH_EAVE) / 3;
  const x = (value: number) => (side === 'left' ? PAGE_WIDTH - value : value);
  return `M ${x(0)} ${top}
    C ${x(fore / 3)} ${top - rise} ${x((fore * 2) / 3)} ${top - fall} ${x(fore)} ${top - ARCH_EAVE}
    L ${x(fore)} ${bottom - ARCH_EAVE}
    C ${x((fore * 2) / 3)} ${bottom - fall} ${x(fore / 3)} ${bottom - rise} ${x(0)} ${bottom}
    Z`;
};

/** Ribbon path for the page itself. */
export const pageShape = (side: Side) => ribbon(PAGE_TOP, PAGE_BOTTOM, PAGE_FORE, side);
/** Ribbon path just below the page, showing the stack. */
export const stackShape = (side: Side) => ribbon(PAGE_TOP, STACK_BOTTOM, STACK_FORE, side);
/** Outer cover ribbon path. */
export const coverShape = (side: Side) => ribbon(PAGE_TOP, COVER_BOTTOM, COVER_FORE, side);

/** Flat baselines for each ruled line before arch projection. */
export const ruleBases = Array.from(
  { length: RULE_COUNT },
  (_, index) => RULE_FIRST + index * RULE_STEP,
);

const rulePath = (baseY: number, side: Side) => {
  const steps = 24;
  const points: string[] = [];
  const from = side === 'left' ? RULE_START : RULE_SPINE[side];
  const to = side === 'left' ? RULE_SPINE[side] : RULE_END;

  for (let index = 0; index <= steps; index += 1) {
    const x = from + ((to - from) * index) / steps;
    const y = baselineAt(baseY, x, side);
    points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return points.join(' ');
};

const ruleCache: Record<Side, string[]> = {
  left: ruleBases.map((baseY) => rulePath(baseY, 'left')),
  right: ruleBases.map((baseY) => rulePath(baseY, 'right')),
};

/** Rule paths for one page, cached per baseline. */
export const rulesFor = (side: Side) => ruleCache[side];
