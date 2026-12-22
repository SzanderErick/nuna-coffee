'use client';

import { useEffect, useId, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { inputClasses } from '@/components/ui/Field';
import { PICKUP_TIME_PENDING } from '@/lib/domain/whatsapp';
import type { FulfillmentType } from '@/lib/supabase/types';

export function needsPickupTimeConfirmation(
  fulfillmentType: FulfillmentType,
  pickupTime: string | null | undefined,
): boolean {
  if (fulfillmentType !== 'PICKUP') return false;
  const value = (pickupTime ?? '').trim();
  return value.length === 0 || value === PICKUP_TIME_PENDING;
}

export function PickupTimeControl({
  fulfillmentType,
  pickupTime,
  onSave,
}: {
  fulfillmentType: FulfillmentType;
  pickupTime: string | null;
  onSave?: (pickupTime: string) => Promise<string | null>;
}) {
  const inputId = useId();
  const needsConfirm = needsPickupTimeConfirmation(fulfillmentType, pickupTime);
  const [editing, setEditing] = useState(needsConfirm);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEditing(needsConfirm);
    setValue('');
    setError(null);
  }, [needsConfirm, pickupTime]);

  if (fulfillmentType !== 'PICKUP') return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 1 || trimmed.length > 40) {
      setError('Ingresa una hora estimada de recojo (1 a 40 caracteres).');
      return;
    }
    if (!onSave) {
      setError('No se puede actualizar la hora en este momento.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saveError = await onSave(trimmed);
      if (saveError) {
        setError(saveError);
      } else {
        setEditing(false);
        setValue('');
      }
    } finally {
      setSaving(false);
    }
  };

  if (needsConfirm || editing) {
    return (
      <div
        role={needsConfirm ? 'alert' : undefined}
        className={`mt-3 rounded-xl border-2 p-3 ${
          needsConfirm ? 'border-red-400 bg-red-50 text-red-950' : 'border-[var(--nuna-border)] bg-stone-50 text-stone-800'
        }`}
      >
        {needsConfirm ? (
          <p className="flex items-center gap-1.5 text-sm font-black text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Confirma la hora de recojo
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            Hora de recojo: {pickupTime}
          </p>
        )}
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-2 flex flex-wrap items-center gap-2" noValidate>
          <label htmlFor={inputId} className="sr-only">
            Hora estimada de recojo
          </label>
          <input
            id={inputId}
            aria-label="Hora estimada de recojo"
            className={`${inputClasses} max-w-[220px]`}
            placeholder="Ej. 18:30 o 10:30 a.m."
            maxLength={40}
            value={value}
            disabled={saving}
            onChange={(event) => setValue(event.target.value)}
          />
          <Button type="submit" size="sm" disabled={saving || !onSave}>
            {saving ? 'Guardando…' : needsConfirm ? 'Confirmar hora' : 'Guardar hora'}
          </Button>
          {!needsConfirm ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={saving}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
            >
              Cancelar
            </Button>
          ) : null}
        </form>
        {error ? (
          <p role="alert" className="mt-1.5 text-xs font-semibold text-red-800">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--nuna-border)] bg-stone-50 px-3 py-2 text-sm">
      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-4 w-4 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
        <span className="font-semibold">Hora de recojo:</span> {pickupTime}
      </span>
      {onSave ? (
        <button
          type="button"
          onClick={() => {
            setEditing(true);
            setValue(pickupTime ?? '');
            setError(null);
          }}
          className="text-xs font-bold text-[var(--nuna-caramel-dark)] underline underline-offset-2 hover:text-[var(--nuna-espresso)]"
        >
          Editar hora
        </button>
      ) : null}
    </div>
  );
}
