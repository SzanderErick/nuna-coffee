import { apiFetch } from '@/lib/api/client';
import type { MenuResponse, PublicProduct, PublicStoreStatus } from './catalog.types';

export function fetchMenu(): Promise<MenuResponse> {
  return apiFetch<MenuResponse>('/api/menu');
}

export function fetchStoreStatus(): Promise<PublicStoreStatus> {
  return apiFetch<PublicStoreStatus>('/api/store/status');
}

export function fetchProduct(slug: string): Promise<PublicProduct> {
  return apiFetch<PublicProduct>(`/api/products/${encodeURIComponent(slug)}`);
}
