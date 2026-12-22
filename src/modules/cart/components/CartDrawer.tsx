'use client';

import Link from 'next/link';
import { COPY } from '@/lib/copy/es-BO';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { selectCartTotal, useCartStore } from '../cart.store';
import { CartLineItem } from './CartLineItem';
import { CartSummary } from './CartSummary';

export function CartDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const lines = useCartStore((state) => state.lines);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const removeLine = useCartStore((state) => state.removeLine);
  const totalCents = useCartStore(selectCartTotal);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={COPY.cart.title} className="sm:max-w-md">
        {lines.length === 0 ? (
          <EmptyState
            title={COPY.cart.empty}
            action={
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                {COPY.cart.browseMenu}
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex max-h-[50dvh] flex-col gap-2 overflow-y-auto pr-1">
              {lines.map((line) => (
                <CartLineItem
                  key={line.lineId}
                  line={line}
                  onIncrement={() => increment(line.lineId)}
                  onDecrement={() => decrement(line.lineId)}
                  onRemove={() => removeLine(line.lineId)}
                />
              ))}
            </ul>
            <CartSummary totalCents={totalCents} />
            <Link
              href="/checkout"
              onClick={() => onOpenChange(false)}
              className="inline-flex w-full items-center justify-center rounded-lg bg-[var(--nuna-espresso)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
            >
              {COPY.cart.goToCheckout}
            </Link>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
