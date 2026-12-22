// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { POST as uploadImagePost } from '@/app/api/admin/products/[id]/image/route';
import { resetRateLimits } from '@/lib/api/rate-limit';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const ID = '11111111-1111-4111-8111-111111111111';

describe('admin product image upload endpoint', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('requires Supabase admin authentication', async () => {
    const form = new FormData();
    form.append('file', new File([new Uint8Array([1, 2, 3])], 'foto.webp', { type: 'image/webp' }));
    const response = await uploadImagePost(
      new Request(`http://localhost:3000/api/admin/products/${ID}/image`, {
        method: 'POST',
        body: form,
      }),
      { params: Promise.resolve({ id: ID }) },
    );
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe('UNAUTHENTICATED');
  });
});
