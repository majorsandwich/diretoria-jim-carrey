export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poisson(rng: Rng, lambda: number) {
  const safeLambda = Math.max(0.01, lambda);
  const limit = Math.exp(-safeLambda);
  let k = 0;
  let p = 1;

  do {
    k += 1;
    p *= rng();
  } while (p > limit);

  return k - 1;
}

export function pickWeighted<T>(rng: Rng, items: T[], weight: (item: T) => number): T | null {
  if (items.length === 0) return null;

  const total = items.reduce((sum, item) => sum + Math.max(0, weight(item)), 0);
  if (total <= 0) return items[0] ?? null;

  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(0, weight(item));
    if (roll <= 0) return item;
  }

  return items[items.length - 1] ?? null;
}
