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

interface RoughRoundedRect {
  width: number;
  height: number;
  radius: number;
  seed: number;
}

/**
 * Build a rounded rectangle with low-frequency bowed edges and drifted corners. The wobble is
 * smooth and deterministic, unlike a displacement filter.
 */
export const roughRoundedRect = ({ width, height, radius, seed }: RoughRoundedRect) => {
  const next = random(seed);
  const jitter = (amount = 3) => (next() * 2 - 1) * amount;
  const inset = 1;
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  const cornerRadius = (base: number) => Math.max(2, base * (0.7 + Math.abs(jitter(0.6))));
  const topLeft = cornerRadius(radius);
  const topRight = cornerRadius(radius);
  const bottomRight = cornerRadius(radius);
  const bottomLeft = cornerRadius(radius);

  const edge = (ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const first = jitter() * 1.5;
    const second = jitter() * 1.5;

    return `C ${(ax + dx / 3 + nx * first).toFixed(2)} ${(ay + dy / 3 + ny * first).toFixed(2)} ${(ax + (dx * 2) / 3 + nx * second).toFixed(2)} ${(ay + (dy * 2) / 3 + ny * second).toFixed(2)} ${bx.toFixed(2)} ${by.toFixed(2)}`;
  };

  const corner = (cx: number, cy: number, bx: number, by: number) =>
    `Q ${(cx + jitter(1.6)).toFixed(2)} ${(cy + jitter(1.6)).toFixed(2)} ${bx.toFixed(2)} ${by.toFixed(2)}`;

  return [
    `M ${(left + topLeft + jitter(0.8)).toFixed(2)} ${(top + jitter(0.8)).toFixed(2)}`,
    edge(left + topLeft, top, right - topRight, top),
    corner(right, top, right, top + topRight),
    edge(right, top + topRight, right, bottom - bottomRight),
    corner(right, bottom, right - bottomRight, bottom),
    edge(right - bottomRight, bottom, left + bottomLeft, bottom),
    corner(left, bottom, left, bottom - bottomLeft),
    edge(left, bottom - bottomLeft, left, top + topLeft),
    corner(left, top, left + topLeft, top),
    'Z',
  ].join(' ');
};
