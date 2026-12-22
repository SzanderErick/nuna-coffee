'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Coffee, Plus } from 'lucide-react';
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
  const [imageFailed, setImageFailed] = useState(false);
  const hasPriceRaisingOption = product.optionGroups.some((group) =>
    group.options.some((option) => option.isAvailable && option.priceDeltaCents > 0),
  );
  const showImage = Boolean(product.imageUrl) && !imageFailed;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--nuna-border)] bg-white shadow-[0_2px_12px_rgba(42,26,20,0.05)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(42,26,20,0.11)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EADACA]">
        {showImage && product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#F1E2D3,#E3CDB9_70%)] text-[#9C7251]">
            <div className="flex flex-col items-center gap-2">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C68B59]/30 bg-white/35">
                <Coffee className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="font-serif text-sm font-semibold text-[#8A5A36]">Nuna Coffee</span>
            </div>
          </div>
        )}
        {!product.isAvailable ? (
          <span className="absolute left-3 top-3">
            <Badge tone="danger" className="shadow-sm">
              {COPY.menu.soldOut}
            </Badge>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-lg font-bold leading-snug text-[var(--nuna-espresso)]">
            {product.name}
          </h3>
          <p className="shrink-0 text-right text-base font-extrabold tracking-tight text-[var(--nuna-espresso)]">
            {hasPriceRaisingOption ? (
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--nuna-caramel-dark)]">
                {COPY.menu.from}
              </span>
            ) : null}
            {formatBs(product.basePriceCents)}
          </p>
        </div>
        {product.description ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-stone-600">{product.description}</p>
        ) : null}
        <div className="mt-auto pt-3">
          <button
            type="button"
            onClick={() => onSelect(product)}
            disabled={!product.isAvailable}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--nuna-espresso)] px-4 py-2.5 text-sm font-bold text-[#FAF6F1] transition hover:bg-[#3B231A] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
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
