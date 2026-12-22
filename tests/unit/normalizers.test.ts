import { describe, expect, it } from 'vitest';
import {
  cleanOptionalText,
  isValidEmail,
  isValidSlug,
  normalizeEmail,
  normalizePhone,
  normalizeSearchText,
  slugifyName,
  toWhatsAppDigits,
} from '@/lib/domain/normalizers';

describe('normalizers', () => {
  it('normalizes Bolivian phones to +591 + 7-8 digits', () => {
    expect(normalizePhone('71234567')).toBe('+59171234567');
    expect(normalizePhone('+591 712-34567')).toBe('+59171234567');
    expect(normalizePhone('59171234567')).toBe('+59171234567');
    expect(normalizePhone('2 345 678')).toBe('+5912345678');
    expect(normalizePhone('123')).toBeNull();
    expect(normalizePhone('7123456789')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
  });

  it('extracts WhatsApp digits', () => {
    expect(toWhatsAppDigits('+59171234567')).toBe('59171234567');
  });

  it('builds accent-free kebab slugs', () => {
    expect(slugifyName('Café del Día')).toBe('cafe-del-dia');
    expect(isValidSlug('cafe-del-dia')).toBe(true);
    expect(isValidSlug('Cafe Del Dia')).toBe(false);
  });

  it('normalizes search text and emails', () => {
    expect(normalizeSearchText('Café del DÍA')).toBe('cafe del dia');
    expect(normalizeEmail(' Admin@NunaCoffee.Local ')).toBe('admin@nunacoffee.local');
    expect(isValidEmail('admin@nunacoffee.local')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('cleans optional text', () => {
    expect(cleanOptionalText('  hola  ')).toBe('hola');
    expect(cleanOptionalText('   ')).toBeNull();
    expect(cleanOptionalText(null)).toBeNull();
  });
});
