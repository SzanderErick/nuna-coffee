'use client';

import { FlaskConical, Power, RotateCcw, Store } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { StoreSettingsAdmin } from '../admin-settings.types';
import type { StoreSettingsUpdatePayload } from '../admin-settings.api';

export function StoreAvailabilityControl({
  settings,
  pending,
  error,
  success,
  onUpdate,
}: {
  settings: StoreSettingsAdmin;
  pending: boolean;
  error: string | null;
  success: string | null;
  onUpdate: (payload: StoreSettingsUpdatePayload, successMessage: string) => void;
}) {
  const manualOpen =
    settings.storeStatus === 'OPEN' ||
    (settings.storeStatus === 'AUTO' && settings.scheduleOpenNow && settings.acceptingOrders);
  const effectiveOpen = settings.isOpenNow;
  const isAuto = settings.storeStatus === 'AUTO';

  const toggleStore = () => {
    const nextStatus = manualOpen ? 'CLOSED' : 'OPEN';
    onUpdate(
      { storeStatus: nextStatus },
      nextStatus === 'OPEN'
        ? 'Tienda abierta manualmente. El checkout ya acepta pedidos.'
        : 'Tienda cerrada manualmente. El checkout no aceptará pedidos.',
    );
  };

  return (
    <section
      aria-labelledby="store-availability-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="store-availability-title" className="flex items-center gap-2 text-lg font-bold">
            <Store className="h-4 w-4" aria-hidden="true" />
            Estado de la tienda
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Abre o cierra la tienda al instante. Se guarda en Supabase y se aplica en la tienda
            pública y el checkout. Zona horaria <strong>America/La_Paz</strong>.
          </p>
        </div>
        <span
          role="status"
          aria-label={`Estado efectivo: ${effectiveOpen ? 'Abierta' : 'Cerrada'}`}
        >
          <Badge tone={effectiveOpen ? 'success' : 'danger'}>
            <span className="mr-1 inline-block h-2 w-2 rounded-full bg-current" aria-hidden="true" />
            {effectiveOpen ? 'Abierta ahora' : 'Cerrada ahora'}
          </Badge>
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          role="switch"
          aria-checked={manualOpen}
          aria-label={`Estado de la tienda: ${manualOpen ? 'Abierta' : 'Cerrada'}`}
          disabled={pending}
          onClick={toggleStore}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            manualOpen
              ? 'border-green-300 bg-green-50 text-green-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full ${
              manualOpen ? 'bg-green-600' : 'bg-stone-400'
            }`}
            aria-hidden="true"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                manualOpen ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </span>
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
          {manualOpen ? 'Abierta' : 'Cerrada'}
        </button>

        <Badge tone="neutral">
          {isAuto
            ? `Según horario (${settings.scheduleOpenNow ? 'dentro de horario' : 'fuera de horario'})`
            : settings.storeStatus === 'OPEN'
              ? 'Apertura manual activa'
              : 'Cierre manual activo'}
        </Badge>

        {!isAuto ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() =>
              onUpdate(
                { storeStatus: 'AUTO' },
                'La tienda vuelve a seguir el horario de atención configurado.',
              )
            }
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Volver a horario automático
          </Button>
        ) : null}
      </div>

      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-amber-950">
          <input
            type="checkbox"
            role="switch"
            checked={settings.testModeForceOpen}
            disabled={pending}
            onChange={(event) =>
              onUpdate(
                { testModeForceOpen: event.target.checked },
                event.target.checked
                  ? 'Modo prueba activado: se ignora el horario en el checkout.'
                  : 'Modo prueba desactivado: rige el horario y estado configurados.',
              )
            }
            aria-describedby="test-mode-description"
            className="mt-0.5 h-4 w-4 shrink-0"
          />
          <span>
            <span className="flex flex-wrap items-center gap-2 font-bold">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Forzar apertura para pruebas (temporal)
              {settings.testModeForceOpen ? <Badge tone="warning">Modo prueba/demo activo</Badge> : null}
            </span>
            <span id="test-mode-description" className="mt-1 block text-xs leading-relaxed text-amber-900">
              Ignorar horario en checkout para probar pedidos a cualquier hora. Este modo prueba/demo
              es temporal: desactívalo para volver a respetar el horario real de atención.
            </span>
          </span>
        </label>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
          {success}
        </p>
      ) : null}
    </section>
  );
}
