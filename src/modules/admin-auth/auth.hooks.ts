'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminLoginRequest, adminLogoutRequest, fetchAdminMe, type AdminMe } from './auth.api';

export const adminAuthKeys = {
  me: ['admin-me'] as const,
};

export function useAdminMe() {
  return useQuery<AdminMe>({
    queryKey: adminAuthKeys.me,
    queryFn: fetchAdminMe,
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      adminLoginRequest(input.email, input.password),
    onSuccess: (me) => {
      queryClient.setQueryData(adminAuthKeys.me, me);
    },
  });
}

export function useAdminLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminLogoutRequest,
    onSettled: () => {
      queryClient.clear();
    },
  });
}
