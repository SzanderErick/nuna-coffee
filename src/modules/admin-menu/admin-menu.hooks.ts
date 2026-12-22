'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogKeys } from '@/modules/catalog/catalog.hooks';
import { fetchAdminMenu } from './admin-menu.api';

export const adminMenuKeys = {
  menu: ['admin-menu'] as const,
};

export function useAdminMenu() {
  return useQuery({
    queryKey: adminMenuKeys.menu,
    queryFn: fetchAdminMenu,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

export function useInvalidateAdminMenu(): () => Promise<void> {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminMenuKeys.menu }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.menu }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.storeStatus }),
    ]);
  };
}
