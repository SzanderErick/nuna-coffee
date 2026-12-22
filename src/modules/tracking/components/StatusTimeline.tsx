import { Check } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { formatLocalDateTime } from '@/lib/domain/time';
import type { OrderStatusEventPublic } from '@/modules/ordering/ordering.types';

export function StatusTimeline({ events }: { events: OrderStatusEventPublic[] }) {
  return (
    <section
      aria-labelledby="timeline-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 id="timeline-title" className="text-lg font-bold">
        Historial del pedido
      </h2>
      <ol className="mt-4 flex flex-col gap-4">
        {events.map((event, index) => {
          const isLast = index === events.length - 1;
          return (
            <li key={event.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                    isLast ? 'bg-[var(--nuna-espresso)]' : 'bg-stone-300'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                {!isLast ? <span className="mt-1 h-full w-px flex-1 bg-stone-200" aria-hidden="true" /> : null}
              </div>
              <div className="pb-1">
                <p className="text-sm font-bold">
                  {COPY.statuses.order[event.toStatus]}
                  {event.toStatus === 'CANCELLED' ? (
                    <span className="ml-2 font-normal text-red-800">Pedido cancelado</span>
                  ) : null}
                </p>
                <p className="text-xs text-stone-600">{formatLocalDateTime(event.createdAt)}</p>
                {event.reason ? (
                  <p className="mt-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-900">
                    Motivo: {event.reason}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
