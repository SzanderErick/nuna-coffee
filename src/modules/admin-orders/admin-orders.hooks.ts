'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminOrderDetail, AdminOrderListResponse } from './admin-orders.types';
import {
  cleanupAdminOrderHistoryRequest,
  deleteAdminOrderRequest,
  fetchAdminOrder,
  fetchAdminOrders,
  updateAdminOrderPaymentRequest,
  updateAdminOrderPickupTimeRequest,
  updateAdminOrderStatusRequest,
  type AdminOrderListParams,
} from './admin-orders.api';

export const adminOrderKeys = {
  lists: ['admin-orders'] as const,
  list: (params: AdminOrderListParams) => ['admin-orders', params] as const,
  detail: (orderId: string) => ['admin-order', orderId] as const,
};

export function useAdminOrders(params: AdminOrderListParams) {
  return useQuery<AdminOrderListResponse>({
    queryKey: adminOrderKeys.list(params),
    queryFn: () => fetchAdminOrders(params),
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
    retry: 1,
  });
}

export function useAdminOrder(orderId: string) {
  return useQuery<AdminOrderDetail>({
    queryKey: adminOrderKeys.detail(orderId),
    queryFn: () => fetchAdminOrder(orderId),
    enabled: orderId.length > 0,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function useUpdateAdminOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      orderId: string;
      toStatus: 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
      reason?: string | null;
    }) => updateAdminOrderStatusRequest(input.orderId, input.toStatus, input.reason),
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists });
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.detail(variables.orderId) });
    },
  });
}

export function useUpdateAdminOrderPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { orderId: string; paymentStatus: 'PAID' | 'UNPAID' }) =>
      updateAdminOrderPaymentRequest(input.orderId, input.paymentStatus),
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists });
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.detail(variables.orderId) });
    },
  });
}

export function useUpdateAdminOrderPickupTime() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { orderId: string; pickupTime: string }) =>
      updateAdminOrderPickupTimeRequest(input.orderId, input.pickupTime),
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists });
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.detail(variables.orderId) });
    },
  });
}

export function useDeleteAdminOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => deleteAdminOrderRequest(orderId),
    onSuccess: (_data, orderId) => {
      queryClient.removeQueries({ queryKey: adminOrderKeys.detail(orderId) });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists });
    },
  });
}

export function useCleanupAdminOrderHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cleanupAdminOrderHistoryRequest(),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists });
    },
  });
}
