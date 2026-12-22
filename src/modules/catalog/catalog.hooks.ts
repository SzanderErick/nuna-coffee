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
    staleTime: 0,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

export function useStoreStatus() {
  return useQuery({
    queryKey: catalogKeys.storeStatus,
    queryFn: fetchStoreStatus,
    staleTime: 0,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}
