export function formatOrderNumber(businessDateKey: string, sequence: number): string {
  if (!/^\d{8}$/.test(businessDateKey)) {
    throw new Error('Invalid business date key');
  }
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error('Invalid order sequence');
  }
  return `N-${businessDateKey}-${String(sequence).padStart(3, '0')}`;
}

export const ORDER_NUMBER_REGEX = /^N-\d{8}-\d{3,}$/;
