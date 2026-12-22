'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/client';
import type { OrderPublic } from '@/modules/ordering/ordering.types';
import { fetchOrderTracking } from './tracking.api';

export const trackingKeys = {
  order: (token: string) => ['order-tracking', token] as const,
};

export function useOrderTracking(trackingToken: string) {
  return useQuery<OrderPublic, ApiError>({
    queryKey: trackingKeys.order(trackingToken),
    queryFn: () => fetchOrderTracking(trackingToken),
    enabled: trackingToken.length > 0,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return failureCount < 1;
    },
    refetchInterval: (query) => {
      const error = query.state.error;
      if (error instanceof ApiError && error.status === 404) return false;
      const data = query.state.data;
      if (data && (data.status === 'COMPLETED' || data.status === 'CANCELLED')) return false;
      return 5000;
    },
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
