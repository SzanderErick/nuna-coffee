// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { validateContractResponse } from './contract-validator';
import { sampleOrder, sampleStore } from '../helpers/fixtures';

describe('OpenAPI contract validator', () => {
  it('validates HealthResponse and ErrorResponse fixtures', async () => {
    const healthErrors = await validateContractResponse('/api/health', 'get', 200, {
      status: 'ok',
      db: 'ok',
      time: new Date().toISOString(),
    });
    expect(healthErrors).toEqual([]);

    const errorErrors = await validateContractResponse('/api/orders', 'post', 409, {
      error: { code: 'STORE_CLOSED', message: 'La tienda no está recibiendo pedidos en este momento.' },
    });
    expect(errorErrors).toEqual([]);
  });

  it('rejects a malformed error envelope', async () => {
    const errors = await validateContractResponse('/api/orders', 'post', 409, {
      error: { code: 'NOT_A_CODE', message: 'x' },
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('validates PublicStoreStatus and OrderCreatedResponse shapes from OpenAPI', async () => {
    const storeErrors = await validateContractResponse('/api/store/status', 'get', 200, sampleStore);
    expect(storeErrors).toEqual([]);
    const orderErrors = await validateContractResponse('/api/orders', 'post', 201, sampleOrder);
    expect(orderErrors).toEqual([]);
  });
});
