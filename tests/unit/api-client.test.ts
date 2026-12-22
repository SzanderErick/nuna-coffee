import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from '@/lib/api/client';

describe('apiFetch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns parsed JSON on success and includes credentials', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const data = await apiFetch<{ ok: boolean }>('/api/test');
    expect(data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/test', expect.objectContaining({ credentials: 'include' }));
  });

  it('throws ApiError mapped from the error envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'PRICE_CHANGED',
            message: 'Los precios cambiaron.',
            details: { currentTotalCents: 3000 },
          },
        }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    );
    await expect(apiFetch('/api/orders')).rejects.toMatchObject({
      code: 'PRICE_CHANGED',
      status: 409,
      message: 'Los precios cambiaron.',
      details: { currentTotalCents: 3000 },
    });
    await expect(apiFetch('/api/orders')).rejects.toBeInstanceOf(ApiError);
  });

  it('maps network failures to NETWORK_ERROR', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 });
  });
});
