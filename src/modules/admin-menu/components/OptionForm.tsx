'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import type { AdminOption } from '../admin-menu.types';
import type { OptionCreateInput, OptionUpdateInput } from '../admin-menu.schemas';
import { formatPriceInput, parsePriceInput } from '../priceInput';

export function OptionForm({
  initial,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: {
  initial?: AdminOption;
  pending: boolean;
  serverError: string | null;
  onSubmit: (input: OptionCreateInput | OptionUpdateInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [priceInput, setPriceInput] = useState(
    initial ? formatPriceInput(initial.priceDeltaCents) : '0.00',
  );
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false);
  const [isAvailable, setIsAvailable] = useState(initial?.isAvailable ?? true);
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? 0));
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const cents = parsePriceInput(priceInput);
    const order = Number(displayOrder);
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      setLocalError('El nombre debe tener entre 1 y 60 caracteres.');
      return;
    }
    if (cents === null || cents < 0 || cents > 100000) {
      setLocalError('El adicional debe estar entre Bs 0.00 y Bs 1,000.00 (máx. 2 decimales).');
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setLocalError('El orden debe ser un número entero mayor o igual a 0.');
      return;
    }
    setLocalError(null);
    onSubmit({
      name: trimmedName,
      priceDeltaCents: cents,
      isDefault,
      isAvailable,
      displayOrder: order,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {localError || serverError ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          {localError ?? serverError}
        </p>
      ) : null}
      <Field label="Nombre de la opción" htmlFor="option-name" required>
        <input
          id="option-name"
          className={inputClasses}
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Grande"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Precio adicional (Bs)" htmlFor="option-price" hint="Ej. 5 o 5.50. Usa 0 si no tiene costo." required>
          <input
            id="option-price"
            inputMode="decimal"
            className={inputClasses}
            value={priceInput}
            onChange={(event) => setPriceInput(event.target.value)}
          />
        </Field>
        <Field label="Orden de visualización" htmlFor="option-order" required>
          <input
            id="option-order"
            type="number"
            min={0}
            className={inputClasses}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
          Opción por defecto (solo grupos únicos)
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isAvailable}
            onChange={(event) => setIsAvailable(event.target.checked)}
          />
          Disponible
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear opción'}
        </Button>
      </div>
    </form>
  );
}
