'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { computeUnitPriceCents } from '@/lib/domain/pricing';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import type { PublicProduct } from '../catalog.types';
import type { SelectedOption } from '@/modules/cart/cart.logic';
import { OptionGroupSelector } from './OptionGroupSelector';

export interface ConfiguredProductInput {
  productId: string;
  productName: string;
  basePriceCents: number;
  options: SelectedOption[];
}

export function ProductDetailDialog({
  product,
  open,
  onOpenChange,
  onAddToCart,
}: {
  product: PublicProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddToCart: (input: ConfiguredProductInput) => void;
}) {
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open || !product) return;
    const defaults: Record<string, string[]> = {};
    for (const group of product.optionGroups) {
      const defaultOptions = group.options
        .filter((option) => option.isDefault && option.isAvailable)
        .map((option) => option.id);
      const fallback =
        group.selectionType === 'SINGLE' && group.isRequired && defaultOptions.length === 0
          ? []
          : defaultOptions.slice(0, group.maxSelections);
      defaults[group.id] = fallback;
    }
    setSelectedByGroup(defaults);
  }, [open, product]);

  const selectedOptions = useMemo<SelectedOption[]>(() => {
    if (!product) return [];
    const result: SelectedOption[] = [];
    for (const group of product.optionGroups) {
      const selectedIds = selectedByGroup[group.id] ?? [];
      for (const option of group.options) {
        if (selectedIds.includes(option.id) && option.isAvailable) {
          result.push({
            optionId: option.id,
            name: option.name,
            priceDeltaCents: option.priceDeltaCents,
          });
        }
      }
    }
    return result;
  }, [product, selectedByGroup]);

  const valid = useMemo(() => {
    if (!product || !product.isAvailable) return false;
    return product.optionGroups.every((group) => {
      const count = (selectedByGroup[group.id] ?? []).filter((id) =>
        group.options.some((option) => option.id === id && option.isAvailable),
      ).length;
      return count >= group.minSelections && count <= group.maxSelections;
    });
  }, [product, selectedByGroup]);

  if (!product) return null;

  const unitPriceCents = computeUnitPriceCents(
    product.basePriceCents,
    selectedOptions.map((option) => option.priceDeltaCents),
  );

  const handleAdd = () => {
    if (!valid) return;
    onAddToCart({
      productId: product.id,
      productName: product.name,
      basePriceCents: product.basePriceCents,
      options: selectedOptions,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={product.name} description={product.description ?? undefined}>
        {!product.isAvailable ? (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {COPY.menu.soldOut}
          </p>
        ) : null}

        <div className="flex flex-col gap-3">
          {product.optionGroups.map((group) => (
            <OptionGroupSelector
              key={group.id}
              group={group}
              selectedIds={selectedByGroup[group.id] ?? []}
              onChange={(next) =>
                setSelectedByGroup((prev) => ({
                  ...prev,
                  [group.id]: next,
                }))
              }
            />
          ))}
        </div>

        {!valid && product.isAvailable ? (
          <p className="mt-3 text-sm text-amber-900" role="status">
            {COPY.menu.optionsUnavailable}
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--nuna-border)] pt-4">
          <p className="text-base font-bold" aria-live="polite">
            {formatBs(unitPriceCents)}
          </p>
          <Button onClick={handleAdd} disabled={!valid}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {COPY.menu.addToCart}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
