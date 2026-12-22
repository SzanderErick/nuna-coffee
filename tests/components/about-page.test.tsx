import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { STORE_CONTACT_MESSAGE } from '@/lib/domain/whatsapp';
import { sampleStore } from '../helpers/fixtures';

vi.mock('@/modules/catalog/catalog.hooks', () => ({
  useStoreStatus: () => ({
    data: sampleStore,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useMenu: () => ({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() }),
}));

import { AboutPage } from '@/modules/about/components/AboutPage';

describe('AboutPage (Nosotros / Perfil del Creador)', () => {
  it('renders brand story, creator profile, address, hours, WhatsApp and delivery info', () => {
    render(<AboutPage />);
    expect(screen.getByRole('heading', { name: 'Nosotros' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Perfil del Creador' })).toBeInTheDocument();
    expect(screen.getByText('Perfil del Creador — Nuna Coffee')).toBeInTheDocument();
    expect(screen.getByText(/Café de especialidad hecho con calma en Potosí/)).toBeInTheDocument();
    expect(screen.getByText(/Renato Prada 20, entre Eduardo Pérez y G\. Pacheco/)).toBeInTheDocument();
    expect(screen.getByText('09:00–12:00 y 16:00–21:00')).toBeInTheDocument();
    const whatsappLink = screen.getByRole('link', { name: '+59171234567' });
    expect(whatsappLink.getAttribute('href')).toBe(
      `https://wa.me/59171234567?text=${encodeURIComponent(STORE_CONTACT_MESSAGE)}`,
    );
    expect(screen.getByText('Solo recojo en tienda')).toBeInTheDocument();
  });
});
