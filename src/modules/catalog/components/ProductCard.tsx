'use client';

import { Plus } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { Badge } from '@/components/ui/Badge';
import type { PublicProduct } from '../catalog.types';

export function ProductCard({
  product,
  onSelect,
}: {
  product: PublicProduct;
  onSelect: (product: PublicProduct) => void;
}) {
  const hasPriceRaisingOption = product.optionGroups.some((group) =>
    group.options.some((option) => option.isAvailable && option.priceDeltaCents > 0),
  );
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-[var(--nuna-border)] bg-white shadow-sm">
      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-stone-100 to-amber-50">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <span className="text-3xl font-black tracking-tight text-stone-300" aria-hidden="true">
            NC
          </span>
        )}
        {!product.isAvailable ? (
          <span className="absolute left-3 top-3">
            <Badge tone="danger">{COPY.menu.soldOut}</Badge>
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-[var(--nuna-espresso)]">
            {product.name}
          </h3>
          <p className="shrink-0 text-sm font-bold text-[var(--nuna-espresso)]">
            {hasPriceRaisingOption ? (
              <span className="mr-1 text-xs font-medium text-stone-600">{COPY.menu.from}</span>
            ) : null}
            {formatBs(product.basePriceCents)}
          </p>
        </div>
        {product.description ? (
          <p className="text-sm text-stone-600">{product.description}</p>
        ) : null}
        <div className="mt-auto pt-2">
          <button
            type="button"
            onClick={() => onSelect(product)}
            disabled={!product.isAvailable}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--nuna-espresso)] px-3 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {product.isAvailable
              ? product.optionGroups.length > 0
                ? COPY.menu.configure
                : COPY.menu.addToCart
              : COPY.menu.soldOut}
          </button>
        </div>
      </div>
    </article>
  );
}
