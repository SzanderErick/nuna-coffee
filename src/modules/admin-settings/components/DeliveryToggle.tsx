'use client';

import { Truck } from 'lucide-react';
import { formatLocalDateTime } from '@/lib/domain/time';
import type { DeliveryWarningCode } from '@/lib/domain/delivery-warnings';

const WARNING_LABEL: Record<DeliveryWarningCode, string> = {
  OUTSIDE_BUSINESS_HOURS: 'Fuera del horario de atención (09:00–12:00 y 16:00–21:00).',
  ENABLED_OVER_4_HOURS: 'Activado por más de 4 horas continuas.',
};

export function DeliveryToggle({
  deliveryEnabled,
  deliveryEnabledAt,
  warnings,
  pending,
  onChange,
}: {
  deliveryEnabled: boolean;
  deliveryEnabledAt: string | null;
  warnings: DeliveryWarningCode[];
  pending: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <section
      aria-labelledby="delivery-toggle-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="delivery-toggle-title" className="flex items-center gap-2 text-lg font-bold">
            <Truck className="h-4 w-4" aria-hidden="true" />
            Delivery
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Si está desactivado, los clientes solo podrán elegir recojo en tienda.
          </p>
          {deliveryEnabled && deliveryEnabledAt ? (
            <p className="mt-1 text-xs text-stone-600">
              Activado desde: {formatLocalDateTime(deliveryEnabledAt)}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={deliveryEnabled}
          disabled={pending}
          onClick={() => onChange(!deliveryEnabled)}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 ${
            deliveryEnabled
              ? 'border-green-300 bg-green-50 text-green-900'
              : 'border-stone-300 bg-stone-100 text-stone-800'
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full ${
              deliveryEnabled ? 'bg-green-600' : 'bg-stone-400'
            }`}
            aria-hidden="true"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                deliveryEnabled ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </span>
          {deliveryEnabled ? 'Delivery activado' : 'Delivery desactivado'}
        </button>
      </div>
      {warnings.length > 0 ? (
        <ul className="mt-3 list-disc space-y-1 rounded-lg border border-amber-300 bg-amber-50 py-2 pl-8 pr-3 text-sm font-medium text-amber-950">
          {warnings.map((code) => (
            <li key={code}>{WARNING_LABEL[code]}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
