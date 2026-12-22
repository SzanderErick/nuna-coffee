import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutForm } from '@/modules/ordering/components/CheckoutForm';
import { sampleStore } from '../helpers/fixtures';
import { buildCartLine } from '@/modules/cart/cart.logic';

const line = buildCartLine({
  productId: '11111111-1111-4111-8111-111111111111',
  productName: 'Latte',
  basePriceCents: 2000,
  options: [
    { optionId: 'opt-grande', name: 'Grande', priceDeltaCents: 500 },
    { optionId: 'opt-avena', name: 'Leche de avena', priceDeltaCents: 400 },
  ],
  quantity: 1,
});

describe('CheckoutForm', () => {
  it('renders delivery disabled when toggle OFF and shows QR panel with total and proof upload', async () => {
    const user = userEvent.setup();
    render(
      <CheckoutForm
        store={sampleStore}
        lines={[line]}
        totalCents={line.unitPriceCents}
        isPending={false}
        serverError={null}
        onSubmit={vi.fn().mockResolvedValue(null)}
        onUpdateItemNote={vi.fn()}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Delivery' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Recojo en tienda' })).toBeChecked();
    expect(screen.queryByLabelText(/Hora de recojo/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'El local te confirmará la hora estimada de recojo de tu pedido en cuanto lo revisemos.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'La información que ingreses en tus datos es importante para la seguridad y entrega correcta de tu pedido. Declaro que mis datos son reales.',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Pago por QR' }));
    expect(screen.getByAltText('Código QR de pago de Nuna Coffee')).toBeInTheDocument();
    expect(screen.getByText(/Total a pagar: Bs 29.00/)).toBeInTheDocument();
    expect(screen.getByText('Ya pagué - Enviar comprobante')).toBeInTheDocument();
  });

  it('validates required fields and does not submit invalid data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(
      <CheckoutForm
        store={sampleStore}
        lines={[line]}
        totalCents={line.unitPriceCents}
        isPending={false}
        serverError={null}
        onSubmit={onSubmit}
        onUpdateItemNote={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Por favor ingresa tu nombre y apellido.')).toBeInTheDocument();
    expect(screen.getByText('Ingresa un número boliviano válido (7 u 8 dígitos).')).toBeInTheDocument();
    expect(
      screen.getByText('Debes marcar la declaración de que tus datos son reales para continuar.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Single-word name must still be rejected with the exact message.
    await user.type(screen.getByLabelText(/Nombre completo/), 'Ana');
    await user.type(screen.getByLabelText(/Teléfono \/ WhatsApp/), '71234567');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Por favor ingresa tu nombre y apellido.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid cash pickup order payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(
      <CheckoutForm
        store={sampleStore}
        lines={[line]}
        totalCents={line.unitPriceCents}
        isPending={false}
        serverError={null}
        onSubmit={onSubmit}
        onUpdateItemNote={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/Nombre completo/), '  Ana   Quispe ');
    await user.type(screen.getByLabelText(/Teléfono \/ WhatsApp/), '71234567');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [payload, proof] = onSubmit.mock.calls[0] as [Record<string, unknown>, File | null];
    expect(payload).toMatchObject({
      customerName: 'Ana Quispe',
      customerPhone: '71234567',
      fulfillmentType: 'PICKUP',
      pickupTime: null,
      paymentMethod: 'CASH_ON_PICKUP',
      expectedTotalCents: 2900,
    });
    expect(proof).toBeNull();
  });

  it('requires a valid proof image for QR orders and rejects wrong file types client-side', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(
      <CheckoutForm
        store={sampleStore}
        lines={[line]}
        totalCents={line.unitPriceCents}
        isPending={false}
        serverError={null}
        onSubmit={onSubmit}
        onUpdateItemNote={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/Nombre completo/), 'Ana Quispe');
    await user.type(screen.getByLabelText(/Teléfono \/ WhatsApp/), '71234567');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('radio', { name: 'Pago por QR' }));

    const badFile = new File(['hello'], 'proof.txt', { type: 'text/plain' });
    const fileInput = screen.getByLabelText('Ya pagué - Enviar comprobante');
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(
      await screen.findByText('Elige una imagen JPG, PNG o WebP de hasta 5 MB.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Adjunta tu comprobante de pago para continuar.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    const goodFile = new File([new Uint8Array([1, 2, 3])], 'proof.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Ya pagué - Enviar comprobante'), {
      target: { files: [goodFile] },
    });
    expect(await screen.findByText(/Comprobante seleccionado: proof.png/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect((onSubmit.mock.calls[0] as [Record<string, unknown>, File | null])[1]).toBe(goodFile);
  });
});
