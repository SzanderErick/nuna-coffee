import { centsToBsInput, parseBsToCents } from '@/lib/domain/money';

/** Parses a Bs price input ("28", "28.5", "28,50") into integer centavos, or null. */
export function parsePriceInput(input: string): number | null {
  return parseBsToCents(input);
}

export function formatPriceInput(cents: number): string {
  return centsToBsInput(cents);
}
