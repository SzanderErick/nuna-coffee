import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AvailabilityToggle } from '@/modules/admin-menu/components/AvailabilityToggle';
import { CategoryForm } from '@/modules/admin-menu/components/CategoryForm';

describe('AvailabilityToggle', () => {
  it('exposes an accessible switch and toggles availability', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <AvailabilityToggle
        itemLabel="Latte"
        isAvailable
        onChange={onChange}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Disponibilidad de Latte' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveTextContent('Disponible');
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe('CategoryForm', () => {
  it('validates slug and name before submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CategoryForm pending={false} serverError={null} onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/Nombre/), 'Temporada');
    const slugInput = screen.getByLabelText(/Slug/);
    await user.clear(slugInput);
    await user.type(slugInput, 'Temporada Mala');
    await user.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.clear(slugInput);
    await user.type(slugInput, 'temporada');
    await user.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Temporada',
      slug: 'temporada',
      displayOrder: 0,
      isActive: true,
    });
  });

  it('shows server validation errors passed from the page', () => {
    render(
      <CategoryForm
        pending={false}
        serverError="Ya existe un elemento con ese slug."
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Ya existe un elemento con ese slug.');
  });
});
