// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { logEvent, sanitizeLogEvent, sanitizeLogValue } from '@/lib/api/log';
import { sendMakeWebhook } from '@/lib/api/webhook';

describe('structured logging and redaction', () => {
  it('redacts sensitive keys, signed URLs, webhook URLs, and full phone numbers', () => {
    const sanitized = sanitizeLogEvent('info', 'order_created', {
      orderId: 'order-1',
      orderNumber: 'N-20261222-001',
      password: 'secret-password',
      token: 'jwt-token',
      authorization: 'Bearer abc',
      serviceRoleKey: 'service-role-key',
      customerPhone: '+59171234567',
      webhookUrl: 'https://hook.make.com/secret',
      paymentProofUrl: 'https://example.supabase.co/storage/v1/object/sign/payment-proofs/x?token=abc',
      noteUrl: 'https://hook.make.com/another-secret',
      nested: {
        access_token: 'abc',
        signedUrl: 'https://example.supabase.co/storage/v1/object/sign/payment-proofs/y?token=def',
        safe: 'ok',
      },
    });
    expect(sanitized.orderId).toBe('order-1');
    expect(sanitized.orderNumber).toBe('N-20261222-001');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.token).toBe('[REDACTED]');
    expect(sanitized.authorization).toBe('[REDACTED]');
    expect(sanitized.serviceRoleKey).toBe('[REDACTED]');
    expect(sanitized.customerPhone).toBe('+591*******');
    expect(sanitized.webhookUrl).toBe('[REDACTED]');
    expect(sanitized.paymentProofUrl).toBe('[REDACTED]');
    expect(sanitized.noteUrl).toBe('[REDACTED_URL]');
    expect((sanitized.nested as Record<string, unknown>).access_token).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).signedUrl).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).safe).toBe('ok');
    expect(JSON.stringify(sanitized)).not.toContain('secret-password');
    expect(JSON.stringify(sanitized)).not.toContain('+59171234567');
  });

  it('handles arrays and primitives safely', () => {
    expect(sanitizeLogValue(['+59171234567', 'plain'], 'items')).toEqual(['+591*******', 'plain']);
    expect(sanitizeLogValue(42)).toBe(42);
    expect(sanitizeLogValue(null)).toBeNull();
  });

  it('never logs the Make webhook URL or signed proof URL on failures', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const originalLevel = process.env.LOG_LEVEL;
    process.env.LOG_LEVEL = 'info';
    try {
      const fetchImpl = vi.fn().mockResolvedValue(new Response('fail', { status: 500 }));
      const outcome = await sendMakeWebhook(
        { event: 'order.created' },
        {
          url: 'https://hook.make.com/super-secret-hook',
          fetchImpl: fetchImpl as unknown as typeof fetch,
          orderId: 'order-1',
          orderNumber: 'N-20261222-001',
        },
      );
      expect(outcome).toBe('failed');
      const webhookLogged = errorSpy.mock.calls
        .map((args) => args.map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))).join(' '))
        .join('\n');
      expect(webhookLogged).toContain('[make-webhook] Make respondió con error');
      expect(webhookLogged).toContain('N-20261222-001');
      expect(webhookLogged).not.toContain('super-secret-hook');
      expect(webhookLogged).not.toContain('hook.make.com');

      errorSpy.mockClear();
      logEvent('error', 'test_error', {
        password: 'never-log',
        paymentProofUrl: 'https://example.supabase.co/storage/v1/object/sign/payment-proofs/x',
      });
      const loggedErrors = errorSpy.mock.calls.flat().join('\n');
      expect(loggedErrors).not.toContain('never-log');
      expect(loggedErrors).not.toContain('object/sign/payment-proofs');
    } finally {
      process.env.LOG_LEVEL = originalLevel;
      warn.mockRestore();
      info.mockRestore();
      errorSpy.mockRestore();
    }
  });
});
