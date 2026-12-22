import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { formatLocalDateTime } from '@/lib/domain/time';
import type { OrderPublic } from '@/modules/ordering/ordering.types';

export function OrderSummaryCard({ order }: { order: OrderPublic }) {
  return (
    <section
      aria-labelledby="order-summary-title"
      className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
            {COPY.confirmation.orderNumber}
          </p>
          <h2 id="order-summary-title" className="text-xl font-black">
            {order.orderNumber}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge kind="payment" value={order.paymentStatus} />
          <StatusBadge kind="paymentMethod" value={order.paymentMethod} />
        </div>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
            {COPY.confirmation.fulfillment}
          </dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="info">{COPY.statuses.fulfillment[order.fulfillmentType]}</Badge>
            {order.fulfillmentType === 'PICKUP' ? (
              <span>{COPY.checkout.pickupTime}: {order.pickupTime}</span>
            ) : (
              <span>{COPY.checkout.deliveryReference}: {order.deliveryReference}</span>
            )}
          </dd>
        </div>
        <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
            Creado
          </dt>
          <dd className="mt-1 font-medium">{formatLocalDateTime(order.createdAt)}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <h3 className="text-base font-bold">Tu pedido</h3>
        <ul className="mt-2 divide-y divide-[var(--nuna-border)] rounded-xl border border-[var(--nuna-border)]">
          {order.items.map((item) => (
            <li key={item.id} className="p-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {item.quantity} × {item.productName}
                  </p>
                  {item.options.length > 0 ? (
                    <p className="mt-0.5 text-xs text-stone-600">
                      {item.options.map((option) => option.optionName).join(' · ')}
                    </p>
                  ) : null}
                  {item.notes ? (
                    <p className="mt-0.5 text-xs italic text-stone-600">Nota: {item.notes}</p>
                  ) : null}
                </div>
                <p className="shrink-0 font-semibold">{formatBs(item.lineTotalCents)}</p>
              </div>
            </li>
          ))}
        </ul>
        {order.notes ? (
          <p className="mt-2 text-sm text-stone-700">
            <span className="font-semibold">Notas:</span> {order.notes}
          </p>
        ) : null}
        <div className="mt-3 flex items-center justify-between border-t border-[var(--nuna-border)] pt-3 text-base font-bold">
          <span>{COPY.confirmation.total}</span>
          <span>{formatBs(order.totalCents)}</span>
        </div>
      </div>
    </section>
  );
}
