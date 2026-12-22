// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as catchAllGet } from '@/app/api/[...slug]/route';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { checkRateLimit, enforceRateLimit, resetRateLimits } from '@/lib/api/rate-limit';
import { requireAdmin } from '@/lib/api/auth';
import { AppError } from '@/lib/domain/errors';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

describe('health and API helpers', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
    resetRateLimits();
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  it('returns HealthResponse shape even when Supabase env is missing', async () => {
    const response = await getHealth();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ status: 'degraded', db: 'error' });
    expect(typeof body.time).toBe('string');
  });

  it('returns 404 NOT_FOUND envelope for unknown /api routes', async () => {
    const response = await catchAllGet();
    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('maps AppError to error envelope and success helper sets status', async () => {
    const ok = jsonOk({ ok: true }, 201);
    expect(ok.status).toBe(201);
    expect(await ok.json()).toEqual({ ok: true });

    const response = handleApiError(new AppError('STORE_CLOSED'));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { code: 'STORE_CLOSED' },
    });
  });

  it('requireAdmin throws UNAUTHENTICATED without a Supabase session/config', async () => {
    await expect(requireAdmin()).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
  });

  it('rate limit helper blocks after the configured limit', () => {
    expect(checkRateLimit('k', 2, 60_000, 1000).allowed).toBe(true);
    expect(checkRateLimit('k', 2, 60_000, 1001).allowed).toBe(true);
    expect(checkRateLimit('k', 2, 60_000, 1002).allowed).toBe(false);
    expect(() => enforceRateLimit('k2', 1, 60_000, 1000)).not.toThrow();
    expect(() => enforceRateLimit('k2', 1, 60_000, 1001)).toThrowError(AppError);
  });
});
