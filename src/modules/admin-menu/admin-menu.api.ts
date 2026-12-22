import { apiFetch } from '@/lib/api/client';
import type {
  AdminCategory,
  AdminMenuResponse,
  AdminOption,
  AdminOptionGroup,
  AdminProduct,
  AvailabilityResponse,
  DeleteResponse,
} from './admin-menu.types';
import type {
  CategoryCreateInput,
  CategoryUpdateInput,
  OptionCreateInput,
  OptionGroupCreateInput,
  OptionGroupUpdateInput,
  OptionUpdateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from './admin-menu.schemas';

function jsonRequest<T>(url: string, method: string, body?: unknown): Promise<T> {
  return apiFetch<T>(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function fetchAdminMenu(): Promise<AdminMenuResponse> {
  return apiFetch<AdminMenuResponse>('/api/admin/menu');
}

export function createCategoryRequest(input: CategoryCreateInput): Promise<AdminCategory> {
  return jsonRequest<AdminCategory>('/api/admin/menu/categories', 'POST', input);
}
export function updateCategoryRequest(id: string, input: CategoryUpdateInput): Promise<AdminCategory> {
  return jsonRequest<AdminCategory>(`/api/admin/menu/categories/${id}`, 'PATCH', input);
}
export function deleteCategoryRequest(id: string): Promise<DeleteResponse> {
  return jsonRequest<DeleteResponse>(`/api/admin/menu/categories/${id}`, 'DELETE');
}

export function createProductRequest(input: ProductCreateInput): Promise<AdminProduct> {
  return jsonRequest<AdminProduct>('/api/admin/menu/products', 'POST', input);
}
export function updateProductRequest(id: string, input: ProductUpdateInput): Promise<AdminProduct> {
  return jsonRequest<AdminProduct>(`/api/admin/menu/products/${id}`, 'PATCH', input);
}
export function deleteProductRequest(id: string): Promise<DeleteResponse> {
  return jsonRequest<DeleteResponse>(`/api/admin/menu/products/${id}`, 'DELETE');
}
export function updateProductAvailabilityRequest(
  id: string,
  isAvailable: boolean,
): Promise<AvailabilityResponse> {
  return jsonRequest<AvailabilityResponse>(`/api/admin/menu/products/${id}/availability`, 'PATCH', {
    isAvailable,
  });
}

export function createOptionGroupRequest(
  productId: string,
  input: OptionGroupCreateInput,
): Promise<AdminOptionGroup> {
  return jsonRequest<AdminOptionGroup>(`/api/admin/menu/products/${productId}/option-groups`, 'POST', input);
}
export function updateOptionGroupRequest(
  groupId: string,
  input: OptionGroupUpdateInput,
): Promise<AdminOptionGroup> {
  return jsonRequest<AdminOptionGroup>(`/api/admin/menu/option-groups/${groupId}`, 'PATCH', input);
}
export function deleteOptionGroupRequest(groupId: string): Promise<DeleteResponse> {
  return jsonRequest<DeleteResponse>(`/api/admin/menu/option-groups/${groupId}`, 'DELETE');
}

export function createOptionRequest(
  groupId: string,
  input: OptionCreateInput,
): Promise<AdminOption> {
  return jsonRequest<AdminOption>(`/api/admin/menu/option-groups/${groupId}/options`, 'POST', input);
}
export function updateOptionRequest(optionId: string, input: OptionUpdateInput): Promise<AdminOption> {
  return jsonRequest<AdminOption>(`/api/admin/menu/options/${optionId}`, 'PATCH', input);
}
export function deleteOptionRequest(optionId: string): Promise<DeleteResponse> {
  return jsonRequest<DeleteResponse>(`/api/admin/menu/options/${optionId}`, 'DELETE');
}
export function updateOptionAvailabilityRequest(
  optionId: string,
  isAvailable: boolean,
): Promise<AvailabilityResponse> {
  return jsonRequest<AvailabilityResponse>(`/api/admin/menu/options/${optionId}/availability`, 'PATCH', {
    isAvailable,
  });
}

export async function uploadProductImageRequest(
  productId: string,
  file: File,
): Promise<AdminProduct> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<AdminProduct>(`/api/admin/products/${encodeURIComponent(productId)}/image`, {
    method: 'POST',
    body: form,
  });
}
