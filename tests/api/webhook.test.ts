// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { sendMakeWebhook } from '@/lib/api/webhook';

describe('Make webhook sender', () => {
  it('skips cleanly when MAKE_WEBHOOK_URL is empty', async () => {
    const fetchImpl = vi.fn();
    const outcome = await sendMakeWebhook({ event: 'order.created' }, { url: '', fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(outcome).toBe('skipped');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('posts JSON once when configured and returns sent', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    const outcome = await sendMakeWebhook(
      { event: 'order.created', order: { orderNumber: 'N-20261222-001' } },
      { url: 'https://make.example/hook', fetchImpl: fetchImpl as unknown as typeof fetch, orderNumber: 'N-20261222-001' },
    );
    expect(outcome).toBe('sent');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://make.example/hook');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toMatchObject({ event: 'order.created' });
  });

  it('returns failed and logs a clear console.error for non-2xx without throwing', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchImpl = vi.fn().mockResolvedValue(new Response('error', { status: 500 }));
    const outcome = await sendMakeWebhook(
      {},
      {
        url: 'https://make.example/hook',
        fetchImpl: fetchImpl as unknown as typeof fetch,
        orderId: 'order-1',
        orderNumber: 'N-20261222-001',
      },
    );
    expect(outcome).toBe('failed');
    const logged = errorSpy.mock.calls
      .map((args) => args.map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))).join(' '))
      .join('\n');
    expect(logged).toContain('[make-webhook] Make respondió con error');
    expect(logged).toContain('N-20261222-001');
    expect(logged).not.toContain('https://make.example/hook');
    errorSpy.mockRestore();
  });

  it('aborts a hanging webhook after the timeout, logs console.error, and never throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchImpl = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    });
    const started = Date.now();
    const outcome = await sendMakeWebhook(
      {},
      { url: 'https://make.example/hook', fetchImpl: fetchImpl as unknown as typeof fetch, timeoutMs: 25 },
    );
    expect(outcome).toBe('failed');
    expect(Date.now() - started).toBeLessThan(1000);
    const logged = errorSpy.mock.calls
      .map((args) => args.map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))).join(' '))
      .join('\n');
    expect(logged).toContain('[make-webhook] No se pudo enviar el webhook a Make');
    expect(logged).toContain('timeout');
    expect(logged).not.toContain('https://make.example/hook');
    errorSpy.mockRestore();
  });
});
