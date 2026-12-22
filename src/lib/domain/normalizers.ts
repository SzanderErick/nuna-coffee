const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalizes a Bolivian phone number to +591 + 7-8 national digits, or null. */
export function normalizePhone(input: string): string | null {
  if (typeof input !== 'string') return null;
  let cleaned = input.trim().replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) cleaned = cleaned.slice(1);
  if (!/^\d+$/.test(cleaned)) return null;
  if (cleaned.startsWith('591')) cleaned = cleaned.slice(3);
  if (cleaned.length < 7 || cleaned.length > 8) return null;
  return `+591${cleaned}`;
}

export function toWhatsAppDigits(normalizedPhone: string): string {
  return normalizedPhone.replace(/\D/g, '');
}

export function slugifyName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isValidSlug(value: string): boolean {
  return SLUG_REGEX.test(value) && value.length >= 1 && value.length <= 80;
}

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidEmail(input: string): boolean {
  const email = normalizeEmail(input);
  return email.length >= 3 && email.length <= 254 && EMAIL_REGEX.test(email);
}

export function cleanOptionalText(input: string | null | undefined): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Collapses whitespace and trims. */
export function normalizeFullName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/** Requires at least two words (name and surname), 2–60 chars after normalizing. */
export function isValidFullName(input: string): boolean {
  const normalized = normalizeFullName(input);
  if (normalized.length < 2 || normalized.length > 60) return false;
  return normalized.split(' ').filter(Boolean).length >= 2;
}
