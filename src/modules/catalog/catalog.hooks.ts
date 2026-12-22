'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchMenu, fetchStoreStatus } from './catalog.api';

export const catalogKeys = {
  menu: ['public-menu'] as const,
  storeStatus: ['public-store-status'] as const,
};

export function useMenu() {
  return useQuery({
    queryKey: catalogKeys.menu,
    queryFn: fetchMenu,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

export function useStoreStatus() {
  return useQuery({
    queryKey: catalogKeys.storeStatus,
    queryFn: fetchStoreStatus,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}
