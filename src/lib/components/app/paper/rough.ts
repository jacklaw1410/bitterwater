/** Deterministic PRNG, so a frame keeps the same hand-drawn shape across renders. */
const random = (seed: number) => {
  let state = seed;

  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const WAVES = [
  { amplitude: 1.2, wavelength: 260 },
  { amplitude: 0.7, wavelength: 140 },
  { amplitude: 0.35, wavelength: 48 },
  { amplitude: 0.25, wavelength: 28 },
] as const;

const CORNER_DRIFT = 0.15;
const SAMPLE_STEP = 8;

interface RoughRoundedRect {
  width: number;
  height: number;
  radius: number;
  seed: number;
}

interface Point {
  x: number;
  y: number;
  nx: number;
  ny: number;
  distance: number;
}

/**
 * Build a rounded rectangle with layered, low-amplitude waves along its perimeter. The waves have
 * independent phases, so the edge reads as hand-drawn tremble rather than a repeating scallop. The
 * result is deterministic and filter-free.
 */
export const roughRoundedRect = ({ width, height, radius, seed }: RoughRoundedRect) => {
  const next = random(seed);
  const jitter = (amount: number) => (next() * 2 - 1) * amount;
  const inset = 1;
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  const cornerRadius = (base: number) => Math.max(3, base * (1 + jitter(CORNER_DRIFT)));
  const topLeft = cornerRadius(radius);
  const topRight = cornerRadius(radius);
  const bottomRight = cornerRadius(radius);
  const bottomLeft = cornerRadius(radius);

  const points: Point[] = [];
  let distance = 0;

  const push = (x: number, y: number, nx: number, ny: number) => {
    const previous = points[points.length - 1];

    if (previous) distance += Math.hypot(x - previous.x, y - previous.y);
    points.push({ x, y, nx, ny, distance });
  };

  const line = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
    const length = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(length / SAMPLE_STEP));

    for (let step = 0; step < steps; step += 1) {
      const position = step / steps;
      push(ax + (bx - ax) * position, ay + (by - ay) * position, nx, ny);
    }
  };

  const arc = (cx: number, cy: number, arcRadius: number, start: number, end: number) => {
    const length = Math.abs(end - start) * arcRadius;
    const steps = Math.max(2, Math.ceil(length / SAMPLE_STEP));

    for (let step = 0; step < steps; step += 1) {
      const angle = start + ((end - start) * step) / steps;
      push(
        cx + Math.cos(angle) * arcRadius,
        cy + Math.sin(angle) * arcRadius,
        Math.cos(angle),
        Math.sin(angle),
      );
    }
  };

  line(left + topLeft, top, right - topRight, top, 0, -1);
  arc(right - topRight, top + topRight, topRight, -Math.PI / 2, 0);
  line(right, top + topRight, right, bottom - bottomRight, 1, 0);
  arc(right - bottomRight, bottom - bottomRight, bottomRight, 0, Math.PI / 2);
  line(right - bottomRight, bottom, left + bottomLeft, bottom, 0, 1);
  arc(left + bottomLeft, bottom - bottomLeft, bottomLeft, Math.PI / 2, Math.PI);
  line(left, bottom - bottomLeft, left, top + topLeft, -1, 0);
  arc(left + topLeft, top + topLeft, topLeft, Math.PI, (Math.PI * 3) / 2);

  const first = points[0];
  const last = points[points.length - 1];

  if (!first || !last) return '';

  const total = last.distance + Math.hypot(first.x - last.x, first.y - last.y);
  const phases = WAVES.map(() => next() * Math.PI * 2);

  for (const point of points) {
    const position = point.distance / total;
    let offset = 0;

    for (const [index, wave] of WAVES.entries()) {
      const phase = phases[index] ?? 0;
      const revolutions = Math.max(2, Math.round(total / wave.wavelength));
      offset += wave.amplitude * Math.sin(2 * Math.PI * revolutions * position + phase);
    }

    point.x += point.nx * offset;
    point.y += point.ny * offset;
  }

  const path = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];
  const count = points.length;

  for (let index = 0; index < count; index += 1) {
    const previous = points[(index - 1 + count) % count];
    const current = points[index];
    const nextPoint = points[(index + 1) % count];
    const after = points[(index + 2) % count];

    if (!previous || !current || !nextPoint || !after) continue;

    const firstControlX = current.x + (nextPoint.x - previous.x) / 6;
    const firstControlY = current.y + (nextPoint.y - previous.y) / 6;
    const secondControlX = nextPoint.x - (after.x - current.x) / 6;
    const secondControlY = nextPoint.y - (after.y - current.y) / 6;

    path.push(
      `C ${firstControlX.toFixed(2)} ${firstControlY.toFixed(2)} ${secondControlX.toFixed(2)} ${secondControlY.toFixed(2)} ${nextPoint.x.toFixed(2)} ${nextPoint.y.toFixed(2)}`,
    );
  }

  return `${path.join(' ')} Z`;
};
