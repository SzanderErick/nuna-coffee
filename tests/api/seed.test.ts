// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('seed script contract', () => {
  it('exists and is idempotent by design (upsert by slug/id, admin created only if missing)', () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), 'scripts/seed.ts'), 'utf8');
    expect(source).toContain("onConflict: 'slug'");
    expect(source).toContain("onConflict: 'id'");
    expect(source).toContain("select('id')");
    expect(source).toContain('listUsers');
    expect(source).toContain('createUser');
    expect(source).toContain('store_settings');
  });
});
