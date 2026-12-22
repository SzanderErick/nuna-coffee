'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import type { AdminCategory } from '../admin-menu.types';
import type { CategoryCreateInput, CategoryUpdateInput } from '../admin-menu.schemas';

export function CategoryForm({
  initial,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: {
  initial?: AdminCategory;
  pending: boolean;
  serverError: string | null;
  onSubmit: (input: CategoryCreateInput | CategoryUpdateInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? 0));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const order = Number(displayOrder);
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      setLocalError('El nombre debe tener entre 1 y 60 caracteres.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug) || trimmedSlug.length > 60) {
      setLocalError('El slug debe usar minúsculas, números y guiones (máx. 60).');
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setLocalError('El orden debe ser un número entero mayor o igual a 0.');
      return;
    }
    setLocalError(null);
    onSubmit({
      name: trimmedName,
      slug: trimmedSlug,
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
      <Field label="Nombre" htmlFor="category-name" required>
        <input
          id="category-name"
          className={inputClasses}
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Temporada"
        />
      </Field>
      <Field label="Slug" htmlFor="category-slug" hint="Minúsculas, números y guiones (ej. temporada)." required>
        <input
          id="category-slug"
          className={inputClasses}
          value={slug}
          maxLength={60}
          onChange={(event) => setSlug(event.target.value)}
          placeholder="temporada"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Orden de visualización" htmlFor="category-order" required>
          <input
            id="category-order"
            type="number"
            min={0}
            className={inputClasses}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Categoría activa
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear categoría'}
        </Button>
      </div>
    </form>
  );
}
