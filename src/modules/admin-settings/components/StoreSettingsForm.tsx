'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import { COPY } from '@/lib/copy/es-BO';
import { normalizePhone } from '@/lib/domain/normalizers';
import type { StoreSettingsAdmin } from '../admin-settings.types';
import type { StoreSettingsUpdatePayload } from '../admin-settings.api';

export function StoreSettingsForm({
  settings,
  pending,
  error,
  success,
  onSubmit,
}: {
  settings: StoreSettingsAdmin;
  pending: boolean;
  error: string | null;
  success: string | null;
  onSubmit: (payload: StoreSettingsUpdatePayload) => void;
}) {
  const [storeName, setStoreName] = useState(settings.storeName);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setStoreName(settings.storeName);
    setWhatsappNumber(settings.whatsappNumber);
  }, [settings.storeName, settings.whatsappNumber]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = storeName.trim();
    if (name.length < 1 || name.length > 60) {
      setLocalError('El nombre de la tienda debe tener entre 1 y 60 caracteres.');
      return;
    }
    if (!normalizePhone(whatsappNumber)) {
      setLocalError('Ingresa un número boliviano válido (7 u 8 dígitos, opcional +591).');
      return;
    }
    setLocalError(null);
    onSubmit({
      storeName: name,
      whatsappNumber: whatsappNumber.trim(),
    });
  };

  const shownError = localError ?? error;

  return (
    <section
      aria-labelledby="store-settings-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <h2 id="store-settings-title" className="text-lg font-bold">
        Datos de la tienda y pedidos
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        El número de WhatsApp recibe el botón de contacto de los clientes. La dirección es fija; el
        estado y horario se configuran arriba.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
        {shownError ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
            {shownError}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
            {success}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre de la tienda" htmlFor="store-name" required>
            <input
              id="store-name"
              className={inputClasses}
              value={storeName}
              maxLength={60}
              onChange={(event) => setStoreName(event.target.value)}
            />
          </Field>
          <Field
            label="Número de WhatsApp de recepción"
            htmlFor="store-whatsapp"
            hint="Ej. 71234567 o +591 71234567. Se guarda como +591XXXXXXXX."
            required
          >
            <input
              id="store-whatsapp"
              type="tel"
              inputMode="tel"
              className={inputClasses}
              value={whatsappNumber}
              onChange={(event) => setWhatsappNumber(event.target.value)}
            />
          </Field>
        </div>
        <dl className="grid gap-3 rounded-xl bg-stone-50 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              {COPY.store.addressLabel}
            </dt>
            <dd className="mt-0.5 font-medium">{settings.address}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              Horario y estado
            </dt>
            <dd className="mt-0.5 font-medium">
              {settings.hoursSummary} (America/La_Paz) ·{' '}
              {settings.orderingAvailable ? 'Recibiendo pedidos' : 'Sin pedidos ahora'}
            </dd>
          </div>
        </dl>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar datos de la tienda'}
          </Button>
        </div>
      </form>
    </section>
  );
}
