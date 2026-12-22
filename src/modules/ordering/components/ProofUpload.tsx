'use client';

import { Upload } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';

export function ProofUpload({
  file,
  error,
  onSelect,
}: {
  file: File | null;
  error: string | null;
  onSelect: (file: File | null) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor="payment-proof"
        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--nuna-caramel-dark)] bg-[#F6EFE6] px-4 py-3 text-sm font-bold text-[var(--nuna-caramel-dark)] hover:bg-[#E6D8C7]"
      >
        <Upload className="h-4 w-4" aria-hidden="true" />
        {COPY.checkout.qrSendProof}
      </label>
      <input
        id="payment-proof"
        name="paymentProof"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-describedby={error ? 'payment-proof-error' : 'payment-proof-hint'}
        onChange={(event) => onSelect(event.target.files?.[0] ?? null)}
      />
      {file ? (
        <p className="text-xs font-medium text-green-800">
          {COPY.checkout.proofSelected}: {file.name}
        </p>
      ) : (
        <p id="payment-proof-hint" className="text-xs text-stone-600">
          {COPY.checkout.proofHint}
        </p>
      )}
      {error ? (
        <p id="payment-proof-error" role="alert" className="text-xs font-medium text-[var(--nuna-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
