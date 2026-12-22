import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock('@/modules/admin-auth/auth.hooks', () => ({
  useAdminLogin: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAdminLogout: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { AdminLoginPage } from '@/modules/admin-auth/components/AdminLoginPage';

describe('AdminLoginPage', () => {
  it('renders the admin-only login form and validates empty fields', async () => {
    const user = userEvent.setup();
    render(<AdminLoginPage nextPath="/admin/orders" />);
    expect(screen.getByRole('heading', { name: 'Acceso administrador' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo electrónico/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa tu correo y contraseña.');
  });
});
