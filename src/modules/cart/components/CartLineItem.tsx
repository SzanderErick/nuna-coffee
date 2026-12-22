'use client';

import { Trash2 } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import type { CartLine } from '../cart.logic';
import { getLineTotalCents } from '../cart.logic';
import { QuantityStepper } from './QuantityStepper';

export function CartLineItem({
  line,
  onIncrement,
  onDecrement,
  onRemove,
}: {
  line: CartLine;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
}) {
  return (
    <li className="rounded-xl border border-[var(--nuna-border)] bg-[#F6EFE6] p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold">{line.productName}</p>
          {line.options.length > 0 ? (
            <p className="mt-0.5 text-xs text-stone-600">
              {line.options.map((option) => option.name).join(' · ')}
            </p>
          ) : null}
          {line.notes ? <p className="mt-1 text-xs italic text-stone-600">Nota: {line.notes}</p> : null}
          <p className="mt-1 text-xs text-stone-600">
            {formatBs(line.unitPriceCents)} c/u
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${COPY.cart.remove} ${line.productName}`}
          className="rounded-md p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <QuantityStepper
          quantity={line.quantity}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
          label={line.productName}
        />
        <p className="text-sm font-bold">{formatBs(getLineTotalCents(line))}</p>
      </div>
    </li>
  );
}
