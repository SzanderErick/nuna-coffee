'use client';

import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { ProofUpload } from './ProofUpload';

export function QrPaymentPanel({
  qrImageUrl,
  totalCents,
  proof,
  proofError,
  onProofSelect,
}: {
  qrImageUrl: string | null;
  totalCents: number;
  proof: File | null;
  proofError: string | null;
  onProofSelect: (file: File | null) => void;
}) {
  return (
    <section
      aria-labelledby="qr-payment-title"
      className="flex flex-col gap-3 rounded-xl border border-[var(--nuna-border)] bg-[#F6EFE6] p-4"
    >
      <div>
        <h3 id="qr-payment-title" className="text-base font-bold">
          {COPY.checkout.qrTitle}
        </h3>
        <p className="mt-0.5 text-xs text-stone-600">{COPY.checkout.qrScanHint}</p>
      </div>
      {qrImageUrl ? (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-[#E6D8C7]/55 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrImageUrl}
            alt="Código QR de pago de Nuna Coffee"
            className="h-auto max-h-72 w-full max-w-xs rounded-lg border border-[var(--nuna-border)] bg-white object-contain"
          />
          <p className="text-center text-lg font-black" aria-live="polite">
            {COPY.checkout.qrTotal}: {formatBs(totalCents)}
          </p>
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          {COPY.checkout.qrUnavailable}
        </p>
      )}
      <ProofUpload file={proof} error={proofError} onSelect={onProofSelect} />
    </section>
  );
}
