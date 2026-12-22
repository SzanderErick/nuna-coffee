'use client';

import { Minus, Plus } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { MAX_LINE_QUANTITY } from '../cart.logic';

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  label,
}: {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--nuna-border)] bg-[#F6EFE6] p-1" role="group" aria-label={`${COPY.cart.quantity}: ${label}`}>
      <button
        type="button"
        onClick={onDecrement}
        disabled={quantity <= 1}
        aria-label={`${COPY.cart.decrease} ${label}`}
        className="rounded-md p-1.5 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-7 text-center text-sm font-bold" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={quantity >= MAX_LINE_QUANTITY}
        aria-label={`${COPY.cart.increase} ${label}`}
        className="rounded-md p-1.5 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
