export interface PricedLineInput {
  basePriceCents: number;
  optionDeltasCents: number[];
  quantity: number;
}

export function computeUnitPriceCents(basePriceCents: number, optionDeltasCents: number[]): number {
  return optionDeltasCents.reduce((total, delta) => total + delta, basePriceCents);
}

export function computeLineTotalCents(unitPriceCents: number, quantity: number): number {
  return unitPriceCents * quantity;
}

export function computeOrderTotals(lines: PricedLineInput[]): {
  lines: Array<{ unitPriceCents: number; lineTotalCents: number }>;
  subtotalCents: number;
  totalCents: number;
} {
  const priced = lines.map((line) => {
    const unitPriceCents = computeUnitPriceCents(line.basePriceCents, line.optionDeltasCents);
    return {
      unitPriceCents,
      lineTotalCents: computeLineTotalCents(unitPriceCents, line.quantity),
    };
  });
  const subtotalCents = priced.reduce((sum, line) => sum + line.lineTotalCents, 0);
  return { lines: priced, subtotalCents, totalCents: subtotalCents };
}
