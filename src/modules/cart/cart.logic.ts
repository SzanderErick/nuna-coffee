import { computeLineTotalCents, computeUnitPriceCents } from '@/lib/domain/pricing';

export const MAX_LINE_QUANTITY = 20;
export const MAX_CART_LINES = 20;

export interface SelectedOption {
  optionId: string;
  name: string;
  priceDeltaCents: number;
}

export interface CartLine {
  lineId: string;
  productId: string;
  productName: string;
  basePriceCents: number;
  unitPriceCents: number;
  quantity: number;
  optionIds: string[];
  options: SelectedOption[];
  notes: string | null;
}

export function normalizeNote(notes?: string | null): string | null {
  if (!notes) return null;
  const trimmed = notes.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function buildLineId(
  productId: string,
  optionIds: string[],
  notes?: string | null,
): string {
  const sorted = [...optionIds].sort().join(',');
  return `${productId}|${sorted}|${normalizeNote(notes) ?? ''}`;
}

export function buildCartLine(input: {
  productId: string;
  productName: string;
  basePriceCents: number;
  options: SelectedOption[];
  notes?: string | null;
  quantity?: number;
}): CartLine {
  const optionIds = input.options.map((option) => option.optionId);
  const normalizedNote = normalizeNote(input.notes);
  const quantity = Math.min(MAX_LINE_QUANTITY, Math.max(1, input.quantity ?? 1));
  return {
    lineId: buildLineId(input.productId, optionIds, normalizedNote),
    productId: input.productId,
    productName: input.productName,
    basePriceCents: input.basePriceCents,
    unitPriceCents: computeUnitPriceCents(
      input.basePriceCents,
      input.options.map((option) => option.priceDeltaCents),
    ),
    quantity,
    optionIds: [...optionIds].sort(),
    options: input.options,
    notes: normalizedNote,
  };
}

export function getLineTotalCents(line: CartLine): number {
  return computeLineTotalCents(line.unitPriceCents, line.quantity);
}

export function getCartTotalCents(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + getLineTotalCents(line), 0);
}

export function mergeCartLine(lines: CartLine[], incoming: CartLine): CartLine[] {
  const existing = lines.find((line) => line.lineId === incoming.lineId);
  if (existing) {
    return lines.map((line) =>
      line.lineId === incoming.lineId
        ? { ...line, quantity: Math.min(MAX_LINE_QUANTITY, line.quantity + incoming.quantity) }
        : line,
    );
  }
  if (lines.length >= MAX_CART_LINES) return lines;
  return [...lines, incoming];
}

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.trunc(quantity)));
}
