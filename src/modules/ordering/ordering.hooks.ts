'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/client';
import type { OrderCreatePayload } from './ordering.schemas';
import type { OrderCreatedResponse } from './ordering.types';
import { createOrderRequest } from './ordering.api';

export function useCreateOrder() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async (
    payload: OrderCreatePayload,
    proof: File | null,
  ): Promise<OrderCreatedResponse | null> => {
    setIsPending(true);
    setError(null);
    try {
      return await createOrderRequest(payload, proof);
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught);
      } else {
        setError(
          new ApiError('INTERNAL_ERROR', 'No pudimos crear tu pedido. Inténtalo de nuevo.', 500),
        );
      }
      return null;
    } finally {
      setIsPending(false);
    }
  };

  const reset = () => setError(null);

  return { submit, isPending, error, reset };
}
