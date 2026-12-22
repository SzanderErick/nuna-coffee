import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import NotFound from '@/app/not-found';

describe('app shell', () => {
  it('renders the brand header, navigation links, and accessible cart action', () => {
    render(<StoreHeader cartCount={2} onOpenCart={() => undefined} />);
    expect(screen.getByText('Nuna Coffee')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Menú' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Nosotros' })).toHaveAttribute('href', '/nosotros');
    expect(screen.getByRole('button', { name: /Carrito, 2 productos/ })).toBeInTheDocument();
  });

  it('renders a friendly 404 page with a link back to the menu', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al menú' })).toHaveAttribute('href', '/');
  });
});
