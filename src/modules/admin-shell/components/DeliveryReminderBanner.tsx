'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import type { DeliveryWarningCode } from '@/lib/domain/delivery-warnings';
import { useAdminSettings } from '@/modules/admin-settings/admin-settings.hooks';

function warningMessage(code: DeliveryWarningCode, hoursSummary: string): string {
  if (code === 'OUTSIDE_BUSINESS_HOURS') {
    return `Delivery está activado fuera del horario de atención (${hoursSummary}).`;
  }
  return 'Delivery lleva más de 4 horas activado. Verifica si aún debe estar disponible.';
}

export function DeliveryReminderBanner() {
  const { data: settings } = useAdminSettings();
  if (!settings || !settings.deliveryEnabled || settings.deliveryWarnings.length === 0) {
    return null;
  }
  return (
    <aside
      role="alert"
      aria-labelledby="delivery-reminder-title"
      className="mb-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-amber-950 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div className="flex-1">
          <h2 id="delivery-reminder-title" className="text-sm font-black uppercase tracking-wide">
            Recordatorio de delivery
          </h2>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm font-medium">
            {settings.deliveryWarnings.map((code) => (
              <li key={code}>{warningMessage(code, settings.hoursSummary)}</li>
            ))}
          </ul>
          <Link
            href="/admin/settings"
            className="mt-3 inline-flex rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            Revisar configuración
          </Link>
        </div>
      </div>
    </aside>
  );
}
