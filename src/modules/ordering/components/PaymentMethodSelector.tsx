'use client';

import { Banknote, QrCode } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';

export function PaymentMethodSelector({
  value,
  onChange,
  qrAvailable,
}: {
  value: 'CASH_ON_PICKUP' | 'QR';
  onChange: (value: 'CASH_ON_PICKUP' | 'QR') => void;
  qrAvailable: boolean;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-[var(--nuna-espresso)]">
        {COPY.checkout.paymentMethod}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
            value === 'CASH_ON_PICKUP'
              ? 'border-[var(--nuna-espresso)] bg-[#E6D8C7]'
              : 'border-[var(--nuna-border)] bg-[#F6EFE6]'
          }`}
        >
          <input
            type="radio"
            name="paymentMethod"
            value="CASH_ON_PICKUP"
            checked={value === 'CASH_ON_PICKUP'}
            onChange={() => onChange('CASH_ON_PICKUP')}
            className="h-4 w-4"
          />
          <Banknote className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">{COPY.checkout.cashOnPickup}</span>
        </label>
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
            value === 'QR'
              ? 'border-[var(--nuna-espresso)] bg-[#E6D8C7]'
              : 'border-[var(--nuna-border)] bg-[#F6EFE6]'
          } ${qrAvailable ? '' : 'cursor-not-allowed opacity-60'}`}
        >
          <input
            type="radio"
            name="paymentMethod"
            value="QR"
            checked={value === 'QR'}
            disabled={!qrAvailable}
            onChange={() => onChange('QR')}
            className="h-4 w-4"
          />
          <QrCode className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">{COPY.checkout.qr}</span>
        </label>
      </div>
      {!qrAvailable ? (
        <p className="mt-2 text-xs text-amber-900" role="status">
          {COPY.checkout.qrUnavailable}
        </p>
      ) : null}
    </fieldset>
  );
}
