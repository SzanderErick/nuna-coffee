import { describe, expect, it } from 'vitest';
import { centsToBsInput, formatBs, parseBsToCents } from '@/lib/domain/money';

describe('money helpers', () => {
  it('formats integer centavos as Bs 0.00', () => {
    expect(formatBs(2500)).toBe('Bs 25.00');
    expect(formatBs(0)).toBe('Bs 0.00');
    expect(formatBs(123456)).toBe('Bs 1234.56');
  });

  it('parses Bolivian decimal input to integer centavos', () => {
    expect(parseBsToCents('28')).toBe(2800);
    expect(parseBsToCents('28.5')).toBe(2850);
    expect(parseBsToCents('28,50')).toBe(2850);
    expect(parseBsToCents('Bs 28.00')).toBe(2800);
  });

  it('rejects invalid, negative, and over-precision input', () => {
    expect(parseBsToCents('')).toBeNull();
    expect(parseBsToCents('-5')).toBeNull();
    expect(parseBsToCents('28.555')).toBeNull();
    expect(parseBsToCents('abc')).toBeNull();
  });

  it('converts centavos back to input strings', () => {
    expect(centsToBsInput(2850)).toBe('28.50');
  });
});
