export function formatBs(cents: number): string {
  const safe = Number.isFinite(cents) ? cents : 0;
  return `Bs ${(safe / 100).toFixed(2)}`;
}

/**
 * Parses a user-entered Bs amount ("28", "28.5", "28,50", "Bs 28.00") to integer centavos.
 * Returns null for invalid, negative, or more-than-2-decimal inputs.
 */
export function parseBsToCents(input: string): number | null {
  const normalized = input
    .trim()
    .replace(/^bs\.?\s*/i, '')
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, decimals = ''] = normalized.split('.');
  if (!whole) return null;
  const padded = (decimals + '00').slice(0, 2);
  const cents = Number(whole) * 100 + Number(padded);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function centsToBsInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
