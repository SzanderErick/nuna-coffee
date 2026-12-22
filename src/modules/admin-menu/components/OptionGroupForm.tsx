'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import type { SelectionType } from '@/lib/supabase/types';
import type { AdminOptionGroup } from '../admin-menu.types';
import type { OptionGroupCreateInput, OptionGroupUpdateInput } from '../admin-menu.schemas';

export function OptionGroupForm({
  initial,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: {
  initial?: AdminOptionGroup;
  pending: boolean;
  serverError: string | null;
  onSubmit: (input: OptionGroupCreateInput | OptionGroupUpdateInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [selectionType, setSelectionType] = useState<SelectionType>(
    initial?.selectionType ?? 'SINGLE',
  );
  const [isRequired, setIsRequired] = useState(initial?.isRequired ?? true);
  const [minSelections, setMinSelections] = useState(
    String(initial?.minSelections ?? 1),
  );
  const [maxSelections, setMaxSelections] = useState(
    String(initial?.maxSelections ?? 1),
  );
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? 0));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [localError, setLocalError] = useState<string | null>(null);

  const isSingle = selectionType === 'SINGLE';

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const order = Number(displayOrder);
    const min = isSingle ? (isRequired ? 1 : 0) : Number(minSelections);
    const max = isSingle ? 1 : Number(maxSelections);
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      setLocalError('El nombre debe tener entre 1 y 60 caracteres.');
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setLocalError('El orden debe ser un número entero mayor o igual a 0.');
      return;
    }
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 1 || min > 10 || max > 10) {
      setLocalError('Las selecciones deben estar entre 0 y 10 (máximo al menos 1).');
      return;
    }
    if (isSingle && (max !== 1 || min !== (isRequired ? 1 : 0))) {
      setLocalError('En selección única el máximo es 1 y el mínimo depende de si es obligatorio.');
      return;
    }
    if (!isSingle && min > max) {
      setLocalError('El mínimo no puede ser mayor que el máximo.');
      return;
    }
    if (isRequired && min < 1) {
      setLocalError('Un grupo obligatorio debe permitir al menos 1 selección.');
      return;
    }
    if (min >= 1 && !isRequired) {
      setLocalError('Si el mínimo es 1 o más, el grupo debe ser obligatorio.');
      return;
    }
    setLocalError(null);
    onSubmit({
      name: trimmedName,
      selectionType,
      isRequired,
      minSelections: min,
      maxSelections: max,
      displayOrder: order,
      isActive,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {localError || serverError ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          {localError ?? serverError}
        </p>
      ) : null}
      <Field label="Nombre del grupo" htmlFor="group-name" required>
        <input
          id="group-name"
          className={inputClasses}
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Tamaño"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo de selección" htmlFor="group-type" required>
          <select
            id="group-type"
            className={inputClasses}
            value={selectionType}
            onChange={(event) => {
              const next = event.target.value as SelectionType;
              setSelectionType(next);
              if (next === 'SINGLE') {
                setMaxSelections('1');
                setMinSelections(isRequired ? '1' : '0');
              }
            }}
          >
            <option value="SINGLE">Selección única</option>
            <option value="MULTI">Selección múltiple</option>
          </select>
        </Field>
        <Field label="Orden de visualización" htmlFor="group-order" required>
          <input
            id="group-order"
            type="number"
            min={0}
            className={inputClasses}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mínimo de selecciones" htmlFor="group-min">
          <input
            id="group-min"
            type="number"
            min={0}
            max={10}
            disabled={isSingle}
            className={inputClasses}
            value={isSingle ? (isRequired ? '1' : '0') : minSelections}
            onChange={(event) => setMinSelections(event.target.value)}
          />
        </Field>
        <Field label="Máximo de selecciones" htmlFor="group-max">
          <input
            id="group-max"
            type="number"
            min={1}
            max={10}
            disabled={isSingle}
            className={inputClasses}
            value={isSingle ? '1' : maxSelections}
            onChange={(event) => setMaxSelections(event.target.value)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isRequired}
            onChange={(event) => {
              const checked = event.target.checked;
              setIsRequired(checked);
              if (isSingle) setMinSelections(checked ? '1' : '0');
            }}
          />
          Obligatorio
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Grupo activo
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear grupo'}
        </Button>
      </div>
    </form>
  );
}
