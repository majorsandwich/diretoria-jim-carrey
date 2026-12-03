import { clamp, roundTo } from "./math";
import type { Position } from "./types";

const INITIAL_BASE: Record<Position, number> = {
  GOL: 32,
  LAT: 34,
  ZAG: 34,
  MEI: 44,
  ATA: 52,
};

const EXPECTED_BASE: Record<Position, number> = {
  GOL: 4,
  LAT: 5,
  ZAG: 5,
  MEI: 6,
  ATA: 7,
};

export const MIN_PRICE = 5;
export const MAX_PRICE = 400;

export function initialPrice(position: Position, clubStrength: number, star = 1) {
  const raw = INITIAL_BASE[position] * (0.85 + clubStrength * 0.45) * star;
  return roundTo(clamp(raw, 8, 320), 1);
}

export function expectedScore(position: Position, price: number) {
  return roundTo(EXPECTED_BASE[position] + price * 0.025, 2);
}

export type PriceChange = {
  oldPrice: number;
  newPrice: number;
  change: number;
  changePct: number;
  reasons: string[];
};

export function nextPrice(args: {
  currentPrice: number;
  score: number;
  expectedScore: number;
  demand: number;
}): PriceChange {
  const { currentPrice, score, expectedScore, demand } = args;

  const performance = clamp(
    (score - expectedScore) / Math.max(expectedScore, 2),
    -0.75,
    0.75,
  );
  const demandFactor = clamp(demand / 500, -0.5, 0.5);
  const pct = clamp(0.65 * performance + 0.35 * demandFactor, -0.15, 0.15);

  const newPrice = roundTo(clamp(currentPrice * (1 + pct), MIN_PRICE, MAX_PRICE), 1);
  const change = roundTo(newPrice - currentPrice, 1);
  const changePct = currentPrice > 0 ? roundTo((change / currentPrice) * 100, 2) : 0;

  const reasons: string[] = [];
  if (score > expectedScore + 1) reasons.push("pontuação acima da expectativa");
  if (score < expectedScore - 1) reasons.push("pontuação abaixo da expectativa");
  if (demand >= 50) reasons.push(`${demand} compras líquidas`);
  if (demand <= -50) reasons.push(`${Math.abs(demand)} vendas líquidas`);

  return {
    oldPrice: currentPrice,
    newPrice,
    change,
    changePct,
    reasons,
  };
}
