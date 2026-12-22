import { apiFetch } from '@/lib/api/client';

export interface AdminMe {
  id: string;
  email: string;
}

export function adminLoginRequest(email: string, password: string): Promise<AdminMe> {
  return apiFetch<AdminMe>('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function adminLogoutRequest(): Promise<null> {
  return apiFetch<null>('/api/admin/auth/logout', { method: 'POST' });
}

export function fetchAdminMe(): Promise<AdminMe> {
  return apiFetch<AdminMe>('/api/admin/auth/me');
}
