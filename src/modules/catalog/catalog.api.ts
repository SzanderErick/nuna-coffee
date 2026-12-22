import { apiFetch } from '@/lib/api/client';
import type { MenuResponse, PublicProduct, PublicStoreStatus } from './catalog.types';

export function fetchMenu(): Promise<MenuResponse> {
  return apiFetch<MenuResponse>('/api/menu', { cache: 'no-store' });
}

export function fetchStoreStatus(): Promise<PublicStoreStatus> {
  return apiFetch<PublicStoreStatus>('/api/store/status', { cache: 'no-store' });
}

export function fetchProduct(slug: string): Promise<PublicProduct> {
  return apiFetch<PublicProduct>(`/api/products/${encodeURIComponent(slug)}`);
}
