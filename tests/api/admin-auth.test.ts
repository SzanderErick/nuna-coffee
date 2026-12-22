// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { POST as login } from '@/app/api/admin/auth/login/route';
import { resetRateLimits } from '@/lib/api/rate-limit';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

describe('admin auth login route', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('rejects malformed JSON with 400 BAD_REQUEST', async () => {
    const request = new Request('http://localhost:3000/api/admin/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: '{not-json',
    });
    const response = await login(request);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('BAD_REQUEST');
  });

  it('validates email and password with 422 field errors', async () => {
    const request = new Request('http://localhost:3000/api/admin/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    const response = await login(request);
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.fieldErrors).toBeTruthy();
  });

  it('fails safely when Supabase env is missing (no crash)', async () => {
    const request = new Request('http://localhost:3000/api/admin/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.3' },
      body: JSON.stringify({ email: 'admin@nunacoffee.local', password: 'password123' }),
    });
    const response = await login(request);
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe('INTERNAL_ERROR');
  });
});
