'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogKeys } from '@/modules/catalog/catalog.hooks';
import {
  fetchAdminSettings,
  updateAdminSettingsRequest,
  uploadPaymentQrRequest,
  type StoreSettingsUpdatePayload,
} from './admin-settings.api';

export const adminSettingsKeys = {
  settings: ['admin-settings'] as const,
};

export function useAdminSettings() {
  return useQuery({
    queryKey: adminSettingsKeys.settings,
    queryFn: fetchAdminSettings,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
    retry: 1,
  });
}

export function useUpdateAdminSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StoreSettingsUpdatePayload) => updateAdminSettingsRequest(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(adminSettingsKeys.settings, settings);
      void queryClient.invalidateQueries({ queryKey: catalogKeys.menu });
      void queryClient.invalidateQueries({ queryKey: catalogKeys.storeStatus });
    },
  });
}

export function useUploadPaymentQr() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadPaymentQrRequest(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminSettingsKeys.settings });
      void queryClient.invalidateQueries({ queryKey: catalogKeys.menu });
      void queryClient.invalidateQueries({ queryKey: catalogKeys.storeStatus });
    },
  });
}
