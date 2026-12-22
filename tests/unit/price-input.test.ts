import { describe, expect, it } from 'vitest';
import { formatPriceInput, parsePriceInput } from '@/modules/admin-menu/priceInput';

describe('admin price input conversion', () => {
  it('parses Bs decimal input to centavos', () => {
    expect(parsePriceInput('28')).toBe(2800);
    expect(parsePriceInput('28.5')).toBe(2850);
    expect(parsePriceInput('28,50')).toBe(2850);
    expect(parsePriceInput('0')).toBe(0);
    expect(parsePriceInput('1,000.00')).toBeNull();
  });

  it('rejects invalid and over-precision values', () => {
    expect(parsePriceInput('')).toBeNull();
    expect(parsePriceInput('-1')).toBeNull();
    expect(parsePriceInput('28.555')).toBeNull();
    expect(parsePriceInput('abc')).toBeNull();
  });

  it('formats centavos back to editable decimal strings', () => {
    expect(formatPriceInput(2850)).toBe('28.50');
    expect(formatPriceInput(100000)).toBe('1000.00');
  });
});
