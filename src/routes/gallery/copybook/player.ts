interface TimedStroke {
  element: SVGPathElement;
  start: number;
  end: number;
  offset: number;
}

/**
 * Keeps stroke reveals in sync with one playback time. Elements register from the rendered SVG, so
 * a frame only writes the strokes whose offset changed. Paths use `pathLength="1"`, so an offset
 * runs from 1 (hidden) to 0 (drawn).
 */
export class InkPlayer {
  private strokes = new Map<SVGPathElement, TimedStroke>();
  private time = 0;

  attach(root: ParentNode) {
    for (const element of root.querySelectorAll<SVGPathElement>('[data-stroke-start]')) {
      const start = Number(element.dataset.strokeStart ?? 0);
      const end = Number(element.dataset.strokeEnd ?? start);
      const stroke: TimedStroke = { element, start, end, offset: 1 };
      this.strokes.set(element, stroke);
      this.apply(stroke, this.time);
    }
  }

  detach() {
    this.strokes.clear();
  }

  seek(time: number) {
    this.time = time;
    for (const stroke of this.strokes.values()) {
      this.apply(stroke, time);
    }
  }

  private apply(stroke: TimedStroke, time: number) {
    const offset =
      time >= stroke.end
        ? 0
        : time <= stroke.start
          ? 1
          : 1 - (time - stroke.start) / (stroke.end - stroke.start);

    if (Math.abs(offset - stroke.offset) < 0.001) return;
    stroke.offset = offset;
    stroke.element.style.strokeDashoffset = offset.toFixed(3);
  }
}
