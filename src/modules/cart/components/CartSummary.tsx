import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';

export function CartSummary({ totalCents }: { totalCents: number }) {
  return (
    <div className="flex items-center justify-between border-t border-[var(--nuna-border)] pt-3 text-base font-bold">
      <span>{COPY.cart.subtotal}</span>
      <span>{formatBs(totalCents)}</span>
    </div>
  );
}
