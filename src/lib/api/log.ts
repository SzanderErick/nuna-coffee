export type LogLevel = 'info' | 'warn' | 'error';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'access_token',
  'refresh_token',
  'cookie',
  'authorization',
  'serviceRoleKey',
  'service_role_key',
  'webhookUrl',
  'makeWebhookUrl',
  'signedUrl',
  'paymentProofUrl',
  'proofUrl',
  'trackingToken',
]);

const FULL_PHONE_REGEX = /^\+591\d{7,8}$/;

/**
 * Recursively redacts secrets, signed URLs, and full phone numbers before logs are emitted.
 */
export function sanitizeLogValue(value: unknown, keyHint?: string): unknown {
  if (keyHint && SENSITIVE_KEYS.has(keyHint)) return '[REDACTED]';
  if (typeof value === 'string') {
    if (FULL_PHONE_REGEX.test(value)) return '+591*******';
    if (/\/storage\/v1\/object\/sign\//.test(value)) return '[REDACTED_SIGNED_URL]';
    if (/^(https?:\/\/)/.test(value) && /(make\.com|integromat|hook)/i.test(value)) {
      return '[REDACTED_URL]';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeLogValue(item));
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      result[key] = sanitizeLogValue(nested, key);
    }
    return result;
  }
  return value;
}

export function sanitizeLogEvent(
  level: LogLevel,
  event: string,
  fields: Record<string, unknown> = {},
): Record<string, unknown> {
  const safeFields = sanitizeLogValue(fields) as Record<string, unknown>;
  return {
    level,
    event,
    time: new Date().toISOString(),
    ...safeFields,
  };
}

export function logEvent(level: LogLevel, event: string, fields: Record<string, unknown> = {}): void {
  const configured = (process.env.LOG_LEVEL ?? 'info').toLowerCase();
  if (configured === 'silent' || (configured === 'warn' && level === 'info')) return;
  if (configured === 'error' && level !== 'error') return;

  const entry = sanitizeLogEvent(level, event, fields);
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}
