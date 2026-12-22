// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { POST as uploadQrPost } from '@/app/api/admin/payment-qr/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import { MAX_IMAGE_BYTES, validateImageFile } from '@/lib/supabase/storage';
import { uploadAdminPaymentQr } from '@/modules/admin-settings/admin-settings.service';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

describe('payment QR upload validation and guards', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects the QR upload endpoint with 401 UNAUTHENTICATED', async () => {
    const form = new FormData();
    form.append('file', new File([new Uint8Array([1, 2, 3])], 'qr.png', { type: 'image/png' }));
    const response = await uploadQrPost(
      new Request('http://localhost:3000/api/admin/payment-qr', { method: 'POST', body: form }),
    );
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe('UNAUTHENTICATED');
  });

  it('validates image MIME type, non-empty content, and 5 MB size limit', () => {
    expect(validateImageFile(new File([new Uint8Array([1])], 'qr.jpg', { type: 'image/jpeg' }))).toEqual({
      mime: 'image/jpeg',
      ext: 'jpg',
      size: 1,
    });
    expect(validateImageFile(new File([new Uint8Array([1])], 'qr.webp', { type: 'image/webp' }))).toEqual({
      mime: 'image/webp',
      ext: 'webp',
      size: 1,
    });
    expect(() => validateImageFile(null)).toThrowError(expect.objectContaining({ code: 'PROOF_REQUIRED' }));
    expect(() => validateImageFile(new File([], 'empty.png', { type: 'image/png' }))).toThrowError(
      expect.objectContaining({ code: 'PROOF_REQUIRED' }),
    );
    expect(() =>
      validateImageFile(new File(['text'], 'qr.txt', { type: 'text/plain' })),
    ).toThrowError(expect.objectContaining({ code: 'PROOF_INVALID' }));
    const tooBig = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' });
    expect(() => validateImageFile(tooBig)).toThrowError(expect.objectContaining({ code: 'PROOF_INVALID' }));
    expect(MAX_IMAGE_BYTES).toBe(5 * 1024 * 1024);
  });

  it('rejects missing QR file with PROOF_INVALID before touching storage', async () => {
    const admin = { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', email: 'admin@nunacoffee.local' };
    await expect(uploadAdminPaymentQr(admin, null)).rejects.toMatchObject({ code: 'PROOF_INVALID' });
  });
});
