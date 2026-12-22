'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import type { SelectionType } from '@/lib/supabase/types';
import type { AdminCategoryWithProducts, AdminProduct } from '../admin-menu.types';
import type {
  OptionGroupCreateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from '../admin-menu.schemas';
import { formatPriceInput, parsePriceInput } from '../priceInput';

interface NestedOption {
  key: string;
  name: string;
  price: string;
  isDefault: boolean;
  isAvailable: boolean;
}

interface NestedGroup {
  key: string;
  name: string;
  selectionType: SelectionType;
  isRequired: boolean;
  minSelections: string;
  maxSelections: string;
  options: NestedOption[];
}

let nestedKeyCounter = 0;
function nextKey(): string {
  nestedKeyCounter += 1;
  return `nested-${nestedKeyCounter}`;
}

export function ProductForm({
  initial,
  categories,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: {
  initial?: AdminProduct;
  categories: AdminCategoryWithProducts[];
  pending: boolean;
  serverError: string | null;
  onSubmit: (input: ProductCreateInput | ProductUpdateInput) => void;
  onCancel: () => void;
}) {
  const firstCategoryId = categories[0]?.id ?? '';
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [priceInput, setPriceInput] = useState(
    initial ? formatPriceInput(initial.basePriceCents) : '',
  );
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? firstCategoryId);
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? 0));
  const [isAvailable, setIsAvailable] = useState(initial?.isAvailable ?? true);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [groups, setGroups] = useState<NestedGroup[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);

  const addGroup = () => {
    setGroups((prev) => [
      ...prev,
      {
        key: nextKey(),
        name: '',
        selectionType: 'SINGLE',
        isRequired: true,
        minSelections: '1',
        maxSelections: '1',
        options: [],
      },
    ]);
  };

  const updateGroup = (key: string, patch: Partial<NestedGroup>) => {
    setGroups((prev) => prev.map((group) => (group.key === key ? { ...group, ...patch } : group)));
  };

  const addOption = (groupKey: string) => {
    setGroups((prev) =>
      prev.map((group) =>
        group.key === groupKey
          ? {
              ...group,
              options: [
                ...group.options,
                { key: nextKey(), name: '', price: '0.00', isDefault: false, isAvailable: true },
              ],
            }
          : group,
      ),
    );
  };

  const updateOption = (groupKey: string, optionKey: string, patch: Partial<NestedOption>) => {
    setGroups((prev) =>
      prev.map((group) =>
        group.key === groupKey
          ? {
              ...group,
              options: group.options.map((option) =>
                option.key === optionKey ? { ...option, ...patch } : option,
              ),
            }
          : group,
      ),
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    const cents = parsePriceInput(priceInput);
    const order = Number(displayOrder);
    if (trimmedName.length < 1 || trimmedName.length > 80) {
      setLocalError('El nombre debe tener entre 1 y 80 caracteres.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug) || trimmedSlug.length > 80) {
      setLocalError('El slug debe usar minúsculas, números y guiones (máx. 80).');
      return;
    }
    if (!categoryId) {
      setLocalError('Selecciona una categoría.');
      return;
    }
    if (cents === null || cents < 100 || cents > 1000000) {
      setLocalError('El precio debe estar entre Bs 1.00 y Bs 10,000.00 (máx. 2 decimales).');
      return;
    }
    if (description.trim().length > 300) {
      setLocalError('La descripción no puede superar 300 caracteres.');
      return;
    }
    if (imageUrl.trim()) {
      try {
        const parsedUrl = new URL(imageUrl.trim());
        if (!['http:', 'https:'].includes(parsedUrl.protocol) || imageUrl.trim().length > 500) {
          throw new Error('invalid');
        }
      } catch {
        setLocalError('La URL de la imagen debe empezar con http:// o https:// (máx. 500).');
        return;
      }
    }
    if (!Number.isInteger(order) || order < 0) {
      setLocalError('El orden debe ser un número entero mayor o igual a 0.');
      return;
    }

    const base = {
      categoryId,
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim().length > 0 ? description.trim() : null,
      basePriceCents: cents,
      imageUrl: imageUrl.trim().length > 0 ? imageUrl.trim() : null,
      displayOrder: order,
      isAvailable,
      isActive,
    };

    if (initial) {
      setLocalError(null);
      onSubmit(base);
      return;
    }

    const optionGroups: OptionGroupCreateInput[] = [];
    for (const group of groups) {
      if (!group.name.trim()) {
        setLocalError('Cada grupo de opciones necesita un nombre.');
        return;
      }
      const isSingle = group.selectionType === 'SINGLE';
      const minSelections = isSingle ? (group.isRequired ? 1 : 0) : Number(group.minSelections);
      const maxSelections = isSingle ? 1 : Number(group.maxSelections);
      const options = [];
      for (const option of group.options) {
        const delta = parsePriceInput(option.price);
        if (!option.name.trim()) {
          setLocalError('Cada opción necesita un nombre.');
          return;
        }
        if (delta === null || delta < 0 || delta > 100000) {
          setLocalError('El adicional de cada opción debe estar entre Bs 0.00 y Bs 1,000.00.');
          return;
        }
        options.push({
          name: option.name.trim(),
          priceDeltaCents: delta,
          isDefault: option.isDefault,
          isAvailable: option.isAvailable,
          displayOrder: options.length,
        });
      }
      optionGroups.push({
        name: group.name.trim(),
        selectionType: group.selectionType,
        isRequired: group.isRequired,
        minSelections,
        maxSelections,
        displayOrder: optionGroups.length,
        isActive: true,
        options,
      });
    }

    setLocalError(null);
    onSubmit({ ...base, optionGroups });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {localError || serverError ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          {localError ?? serverError}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="product-name" required>
          <input
            id="product-name"
            className={inputClasses}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Latte de avena"
          />
        </Field>
        <Field label="Slug" htmlFor="product-slug" required>
          <input
            id="product-slug"
            className={inputClasses}
            value={slug}
            maxLength={80}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="latte-de-avena"
          />
        </Field>
      </div>
      <Field label="Descripción" htmlFor="product-description">
        <textarea
          id="product-description"
          rows={2}
          maxLength={300}
          className={inputClasses}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoría" htmlFor="product-category" required>
          <select
            id="product-category"
            className={inputClasses}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {category.isActive ? '' : ' (archivada)'}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Precio base (Bs)" htmlFor="product-price" hint="Ej. 28 o 28.50" required>
          <input
            id="product-price"
            inputMode="decimal"
            className={inputClasses}
            value={priceInput}
            onChange={(event) => setPriceInput(event.target.value)}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="URL de imagen (opcional)" htmlFor="product-image" hint="Debe empezar con http:// o https://">
          <input
            id="product-image"
            className={inputClasses}
            value={imageUrl}
            maxLength={500}
            onChange={(event) => setImageUrl(event.target.value)}
          />
        </Field>
        <Field label="Orden de visualización" htmlFor="product-order" required>
          <input
            id="product-order"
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
            checked={isAvailable}
            onChange={(event) => setIsAvailable(event.target.checked)}
          />
          Disponible
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Producto activo
        </label>
      </div>

      {!initial ? (
        <section className="rounded-xl border border-[var(--nuna-border)] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Grupos de opciones (opcional)</h3>
            <Button variant="secondary" size="sm" onClick={addGroup}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Agregar grupo
            </Button>
          </div>
          {groups.length === 0 ? (
            <p className="mt-2 text-xs text-stone-600">
              Puedes crear el producto sin opciones y agregar grupos después.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {groups.map((group) => (
                <div key={group.key} className="rounded-lg border border-[var(--nuna-border)] p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nombre del grupo" htmlFor={`nested-group-${group.key}`}>
                      <input
                        id={`nested-group-${group.key}`}
                        className={inputClasses}
                        value={group.name}
                        onChange={(event) => updateGroup(group.key, { name: event.target.value })}
                        placeholder="Ej. Tamaño"
                      />
                    </Field>
                    <Field label="Tipo" htmlFor={`nested-type-${group.key}`}>
                      <select
                        id={`nested-type-${group.key}`}
                        className={inputClasses}
                        value={group.selectionType}
                        onChange={(event) => {
                          const next = event.target.value as SelectionType;
                          updateGroup(group.key, {
                            selectionType: next,
                            maxSelections: next === 'SINGLE' ? '1' : group.maxSelections,
                            minSelections:
                              next === 'SINGLE'
                                ? group.isRequired
                                  ? '1'
                                  : '0'
                                : group.minSelections,
                          });
                        }}
                      >
                        <option value="SINGLE">Selección única</option>
                        <option value="MULTI">Selección múltiple</option>
                      </select>
                    </Field>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={group.isRequired}
                        onChange={(event) =>
                          updateGroup(group.key, {
                            isRequired: event.target.checked,
                            minSelections:
                              group.selectionType === 'SINGLE'
                                ? event.target.checked
                                  ? '1'
                                  : '0'
                                : group.minSelections,
                          })
                        }
                      />
                      Obligatorio
                    </label>
                    {group.selectionType === 'MULTI' ? (
                      <>
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          Mín.
                          <input
                            type="number"
                            min={0}
                            max={10}
                            className="w-16 rounded-md border border-[var(--nuna-border)] px-2 py-1"
                            value={group.minSelections}
                            onChange={(event) =>
                              updateGroup(group.key, { minSelections: event.target.value })
                            }
                          />
                        </label>
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          Máx.
                          <input
                            type="number"
                            min={1}
                            max={10}
                            className="w-16 rounded-md border border-[var(--nuna-border)] px-2 py-1"
                            value={group.maxSelections}
                            onChange={(event) =>
                              updateGroup(group.key, { maxSelections: event.target.value })
                            }
                          />
                        </label>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setGroups((prev) => prev.filter((item) => item.key !== group.key))}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 underline underline-offset-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Quitar grupo
                    </button>
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    {group.options.map((option) => (
                      <div key={option.key} className="grid gap-2 rounded-md bg-stone-50 p-2 sm:grid-cols-[1fr_110px_auto_auto_auto] sm:items-center">
                        <input
                          aria-label="Nombre de opción"
                          className={inputClasses}
                          placeholder="Opción"
                          value={option.name}
                          onChange={(event) =>
                            updateOption(group.key, option.key, { name: event.target.value })
                          }
                        />
                        <input
                          aria-label="Precio adicional en Bs"
                          inputMode="decimal"
                          className={inputClasses}
                          value={option.price}
                          onChange={(event) =>
                            updateOption(group.key, option.key, { price: event.target.value })
                          }
                        />
                        <label className="flex items-center gap-1 text-xs font-semibold">
                          <input
                            type="checkbox"
                            checked={option.isDefault}
                            onChange={(event) =>
                              updateOption(group.key, option.key, { isDefault: event.target.checked })
                            }
                          />
                          Defecto
                        </label>
                        <label className="flex items-center gap-1 text-xs font-semibold">
                          <input
                            type="checkbox"
                            checked={option.isAvailable}
                            onChange={(event) =>
                              updateOption(group.key, option.key, {
                                isAvailable: event.target.checked,
                              })
                            }
                          />
                          Disp.
                        </label>
                        <button
                          type="button"
                          aria-label="Quitar opción"
                          onClick={() =>
                            setGroups((prev) =>
                              prev.map((item) =>
                                item.key === group.key
                                  ? {
                                      ...item,
                                      options: item.options.filter((o) => o.key !== option.key),
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="rounded p-1 text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                    <Button variant="ghost" size="sm" onClick={() => addOption(group.key)}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Agregar opción
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <p className="text-xs text-stone-600">
          Los grupos y opciones se editan desde la tarjeta del producto.
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </div>
    </form>
  );
}
