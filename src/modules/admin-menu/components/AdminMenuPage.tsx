'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatBs } from '@/lib/domain/money';
import {
  deleteCategoryRequest,
  deleteOptionGroupRequest,
  deleteOptionRequest,
  deleteProductRequest,
  createCategoryRequest,
  createOptionGroupRequest,
  createOptionRequest,
  createProductRequest,
  updateCategoryRequest,
  updateOptionGroupRequest,
  updateOptionRequest,
  updateProductAvailabilityRequest,
  updateProductRequest,
  updateOptionAvailabilityRequest,
  uploadProductImageRequest,
} from '../admin-menu.api';
import { useAdminMenu, useInvalidateAdminMenu } from '../admin-menu.hooks';
import type {
  AdminCategoryWithProducts,
  AdminOption,
  AdminOptionGroup,
  AdminProduct,
} from '../admin-menu.types';
import type {
  CategoryCreateInput,
  CategoryUpdateInput,
  OptionCreateInput,
  OptionGroupCreateInput,
  OptionGroupUpdateInput,
  OptionUpdateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from '../admin-menu.schemas';
import { adminMenuErrorMessage } from '../error-message';
import { AvailabilityToggle } from './AvailabilityToggle';
import { CategoryForm } from './CategoryForm';
import { OptionForm } from './OptionForm';
import { OptionGroupForm } from './OptionGroupForm';
import { ProductForm } from './ProductForm';

type DialogState =
  | { type: 'category-create' }
  | { type: 'category-edit'; category: AdminCategoryWithProducts }
  | { type: 'product-create' }
  | { type: 'product-edit'; product: AdminProduct }
  | { type: 'group-create'; productId: string; productName: string }
  | { type: 'group-edit'; group: AdminOptionGroup }
  | { type: 'option-create'; groupId: string; groupName: string }
  | { type: 'option-edit'; option: AdminOption; groupName: string }
  | { type: 'delete'; kind: 'category' | 'product' | 'group' | 'option'; id: string; name: string }
  | null;

function deleteConfirmMessage(kind: 'category' | 'product' | 'group' | 'option', name: string): string {
  switch (kind) {
    case 'category':
      return `¿Eliminar la categoría «${name}»? Solo se puede eliminar si no tiene productos asociados. Esta acción no se puede deshacer.`;
    case 'product':
      return `¿Eliminar el producto «${name}»? También se eliminarán sus grupos de opciones y opciones. Los pedidos históricos conservarán sus datos. Esta acción no se puede deshacer.`;
    case 'group':
      return `¿Eliminar el grupo de opciones «${name}»? También se eliminarán sus opciones. Los pedidos históricos conservarán sus datos. Esta acción no se puede deshacer.`;
    case 'option':
      return `¿Eliminar la opción «${name}»? Los pedidos históricos conservarán sus datos. Esta acción no se puede deshacer.`;
  }
}

export function AdminMenuPage() {
  const { data, isLoading, isError, refetch } = useAdminMenu();
  const invalidate = useInvalidateAdminMenu();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [pending, setPending] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const categories = data?.categories ?? [];

  const openDialog = (next: DialogState) => {
    setDialogError(null);
    setDialog(next);
  };

  const closeDialog = () => {
    if (pending) return;
    setDialog(null);
    setDialogError(null);
  };

  const runAction = async (action: () => Promise<unknown>, close = true) => {
    setPending(true);
    setDialogError(null);
    try {
      await action();
      await invalidate();
      if (close) setDialog(null);
    } catch (error) {
      setDialogError(adminMenuErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const toggleProductAvailability = async (product: AdminProduct, next: boolean) => {
    setStatusError(null);
    setPending(true);
    try {
      await updateProductAvailabilityRequest(product.id, next);
      await invalidate();
    } catch (error) {
      setStatusError(adminMenuErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const toggleOptionAvailability = async (option: AdminOption, next: boolean) => {
    setStatusError(null);
    setPending(true);
    try {
      await updateOptionAvailabilityRequest(option.id, next);
      await invalidate();
    } catch (error) {
      setStatusError(adminMenuErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const dialogTitle = (() => {
    if (!dialog) return '';
    switch (dialog.type) {
      case 'category-create':
        return 'Nueva categoría';
      case 'category-edit':
        return `Editar categoría: ${dialog.category.name}`;
      case 'product-create':
        return 'Nuevo producto';
      case 'product-edit':
        return `Editar producto: ${dialog.product.name}`;
      case 'group-create':
        return `Nuevo grupo de opciones · ${dialog.productName}`;
      case 'group-edit':
        return `Editar grupo: ${dialog.group.name}`;
      case 'option-create':
        return `Nueva opción · ${dialog.groupName}`;
      case 'option-edit':
        return `Editar opción: ${dialog.option.name}`;
      case 'delete':
        return 'Confirmar eliminación';
    }
  })();

  const renderDialogContent = () => {
    if (!dialog) return null;
    switch (dialog.type) {
      case 'category-create':
        return (
          <CategoryForm
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() => createCategoryRequest(input as CategoryCreateInput))
            }
          />
        );
      case 'category-edit':
        return (
          <CategoryForm
            key={dialog.category.id}
            initial={dialog.category}
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() =>
                updateCategoryRequest(dialog.category.id, input as CategoryUpdateInput),
              )
            }
          />
        );
      case 'product-create':
        return (
          <ProductForm
            categories={categories}
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input, imageFile) =>
              void runAction(async () => {
                const created = await createProductRequest(input as ProductCreateInput);
                if (imageFile) await uploadProductImageRequest(created.id, imageFile);
              })
            }
          />
        );
      case 'product-edit':
        return (
          <ProductForm
            key={dialog.product.id}
            initial={dialog.product}
            categories={categories}
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input, imageFile) =>
              void runAction(async () => {
                await updateProductRequest(dialog.product.id, input as ProductUpdateInput);
                if (imageFile) await uploadProductImageRequest(dialog.product.id, imageFile);
              })
            }
          />
        );
      case 'group-create':
        return (
          <OptionGroupForm
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() =>
                createOptionGroupRequest(dialog.productId, input as OptionGroupCreateInput),
              )
            }
          />
        );
      case 'group-edit':
        return (
          <OptionGroupForm
            key={dialog.group.id}
            initial={dialog.group}
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() =>
                updateOptionGroupRequest(dialog.group.id, input as OptionGroupUpdateInput),
              )
            }
          />
        );
      case 'option-create':
        return (
          <OptionForm
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() =>
                createOptionRequest(dialog.groupId, input as OptionCreateInput),
              )
            }
          />
        );
      case 'option-edit':
        return (
          <OptionForm
            key={dialog.option.id}
            initial={dialog.option}
            pending={pending}
            serverError={dialogError}
            onCancel={closeDialog}
            onSubmit={(input) =>
              void runAction(() =>
                updateOptionRequest(dialog.option.id, input as OptionUpdateInput),
              )
            }
          />
        );
      case 'delete': {
        const target = dialog;
        return (
          <div className="flex flex-col gap-4">
            {dialogError ? (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                {dialogError}
              </p>
            ) : null}
            <p className="text-sm text-stone-700">{deleteConfirmMessage(target.kind, target.name)}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={closeDialog} disabled={pending}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() =>
                  void runAction(async () => {
                    if (target.kind === 'category') await deleteCategoryRequest(target.id);
                    if (target.kind === 'product') await deleteProductRequest(target.id);
                    if (target.kind === 'group') await deleteOptionGroupRequest(target.id);
                    if (target.kind === 'option') await deleteOptionRequest(target.id);
                  })
                }
              >
                {pending ? 'Eliminando…' : 'Eliminar'}
              </Button>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Administrar menú</h1>
          <p className="text-sm text-stone-600">
            Categorías, productos, opciones y disponibilidad. Los cambios se reflejan en el menú público.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => openDialog({ type: 'category-create' })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva categoría
          </Button>
          <Button
            onClick={() => openDialog({ type: 'product-create' })}
            disabled={categories.length === 0}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo producto
          </Button>
        </div>
      </div>

      {statusError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <span>{statusError}</span>
          <button type="button" onClick={() => setStatusError(null)} className="text-xs font-bold underline underline-offset-2">
            Cerrar
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : isError || !data ? (
        <ErrorState message="No pudimos cargar el menú de administración." onRetry={() => void refetch()} />
      ) : categories.length === 0 ? (
        <EmptyState
          title="Aún no hay categorías"
          description="Crea una categoría para empezar a armar el menú."
          action={<Button onClick={() => openDialog({ type: 'category-create' })}>Nueva categoría</Button>}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {categories.map((category) => (
            <section
              key={category.id}
              aria-labelledby={`admin-category-${category.id}`}
              className={`rounded-2xl border-2 bg-white p-4 shadow-sm ${
                category.isActive ? 'border-[var(--nuna-border)]' : 'border-stone-300 bg-stone-50'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id={`admin-category-${category.id}`} className="text-xl font-black">
                      {category.name}
                    </h2>
                    {category.isActive ? (
                      <Badge tone="success">Activa</Badge>
                    ) : (
                      <Badge tone="neutral">Archivada</Badge>
                    )}
                    <span className="text-xs text-stone-600">
                      slug: {category.slug} · orden: {category.displayOrder}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      openDialog({
                        type: 'product-create',
                      })
                    }
                  >
                    Nuevo producto en esta categoría
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openDialog({ type: 'category-edit', category })}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      openDialog({ type: 'delete', kind: 'category', id: category.id, name: category.name })
                    }
                  >
                    Eliminar
                  </Button>
                </div>
              </div>

              {category.products.length === 0 ? (
                <p className="mt-3 text-sm text-stone-600">No hay productos en esta categoría.</p>
              ) : (
                <div className="mt-4 flex flex-col gap-4">
                  {category.products.map((product) => (
                    <article
                      key={product.id}
                      className={`rounded-xl border p-3 ${
                        product.isActive ? 'border-[var(--nuna-border)]' : 'border-stone-300 bg-stone-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold">{product.name}</h3>
                            {!product.isActive ? <Badge tone="neutral">Archivado</Badge> : null}
                            {!product.isAvailable ? <Badge tone="danger">Agotado</Badge> : null}
                          </div>
                          <p className="text-xs text-stone-600">
                            {formatBs(product.basePriceCents)} · slug: {product.slug} · orden:{' '}
                            {product.displayOrder}
                          </p>
                          {product.description ? (
                            <p className="mt-1 text-sm text-stone-700">{product.description}</p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <AvailabilityToggle
                            itemLabel={product.name}
                            isAvailable={product.isAvailable}
                            disabled={pending}
                            onChange={(next) => void toggleProductAvailability(product, next)}
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openDialog({ type: 'product-edit', product })}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              openDialog({
                                type: 'delete',
                                kind: 'product',
                                id: product.id,
                                name: product.name,
                              })
                            }
                          >
                            Eliminar
                          </Button>
                        </div>
                      </div>

                      {product.categoryId !== category.id ? null : (
                        <div className="mt-3 border-t border-[var(--nuna-border)] pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold">Grupos de opciones</h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                openDialog({
                                  type: 'group-create',
                                  productId: product.id,
                                  productName: product.name,
                                })
                              }
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              Agregar grupo
                            </Button>
                          </div>
                          {product.optionGroups.length === 0 ? (
                            <p className="mt-1 text-xs text-stone-600">Sin grupos de opciones.</p>
                          ) : (
                            <div className="mt-2 flex flex-col gap-2">
                              {product.optionGroups.map((group) => (
                                <div
                                  key={group.id}
                                  className={`rounded-lg border p-2.5 ${
                                    group.isActive ? 'border-[var(--nuna-border)] bg-stone-50/50' : 'border-stone-300 bg-stone-100'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                                      {group.name}
                                      <Badge tone="neutral">
                                        {group.selectionType === 'SINGLE' ? 'Única' : 'Múltiple'}
                                      </Badge>
                                      {group.isRequired ? <Badge tone="warning">Obligatorio</Badge> : null}
                                      <span className="text-xs font-normal text-stone-600">
                                        min {group.minSelections} / máx {group.maxSelections}
                                      </span>
                                      {!group.isActive ? <Badge tone="neutral">Archivado</Badge> : null}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          openDialog({
                                            type: 'option-create',
                                            groupId: group.id,
                                            groupName: group.name,
                                          })
                                        }
                                      >
                                        Agregar opción
                                      </Button>
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => openDialog({ type: 'group-edit', group })}
                                      >
                                        Editar
                                      </Button>
                                      <Button
                                        variant="danger"
                                        size="sm"
                                        onClick={() =>
                                          openDialog({
                                            type: 'delete',
                                            kind: 'group',
                                            id: group.id,
                                            name: `${group.name} (${product.name})`,
                                          })
                                        }
                                      >
                                        Eliminar
                                      </Button>
                                    </div>
                                  </div>
                                  {group.options.length > 0 ? (
                                    <ul className="mt-2 flex flex-col gap-1.5">
                                      {group.options
                                        .filter((option) => option.isActive || !group.isActive)
                                        .map((option) => (
                                          <li
                                            key={option.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--nuna-border)] bg-white px-2.5 py-1.5 text-sm"
                                          >
                                            <span className="flex flex-wrap items-center gap-2">
                                              <span className="font-medium">{option.name}</span>
                                              <span className="text-xs text-stone-600">
                                                + {formatBs(option.priceDeltaCents)}
                                              </span>
                                              {option.isDefault ? <Badge tone="info">Por defecto</Badge> : null}
                                              {!option.isActive ? <Badge tone="neutral">Archivado</Badge> : null}
                                            </span>
                                            <span className="flex flex-wrap items-center gap-1.5">
                                              <AvailabilityToggle
                                                itemLabel={`${option.name} (${group.name})`}
                                                isAvailable={option.isAvailable}
                                                disabled={pending}
                                                onChange={(next) => void toggleOptionAvailability(option, next)}
                                              />
                                              <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={() =>
                                                  openDialog({
                                                    type: 'option-edit',
                                                    option,
                                                    groupName: group.name,
                                                  })
                                                }
                                              >
                                                Editar
                                              </Button>
                                              <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() =>
                                                  openDialog({
                                                    type: 'delete',
                                                    kind: 'option',
                                                    id: option.id,
                                                    name: `${option.name} (${group.name})`,
                                                  })
                                                }
                                              >
                                                Eliminar
                                              </Button>
                                            </span>
                                          </li>
                                        ))}
                                    </ul>
                                  ) : (
                                    <p className="mt-1 text-xs text-stone-600">Sin opciones todavía.</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <Dialog open={dialog !== null} onOpenChange={(next) => (next ? undefined : closeDialog())}>
        <DialogContent
          title={dialogTitle}
          className={dialog?.type === 'product-create' || dialog?.type === 'product-edit' ? 'max-w-2xl' : undefined}
        >
          {renderDialogContent()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
