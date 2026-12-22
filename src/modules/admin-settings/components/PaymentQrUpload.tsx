'use client';

import { useRef, useState } from 'react';
import { QrCode, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export function PaymentQrUpload({
  currentUrl,
  pending,
  error,
  success,
  onUpload,
}: {
  currentUrl: string | null;
  pending: boolean;
  error: string | null;
  success: string | null;
  onUpload: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSelect = (file: File | null) => {
    setLocalError(null);
    if (!file) {
      setSelected(null);
      return;
    }
    if (!ACCEPTED.includes(file.type) || file.size < 1 || file.size > MAX_BYTES) {
      setSelected(null);
      setLocalError('Elige una imagen JPG, PNG o WebP de hasta 5 MB.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setSelected(file);
  };

  const handleUpload = () => {
    if (!selected) {
      setLocalError('Selecciona una imagen QR para subir.');
      return;
    }
    setLocalError(null);
    onUpload(selected);
  };

  const shownError = localError ?? error;

  return (
    <section
      aria-labelledby="payment-qr-title"
      className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm"
    >
      <h2 id="payment-qr-title" className="flex items-center gap-2 text-lg font-bold">
        <QrCode className="h-4 w-4" aria-hidden="true" />
        Imagen QR de pago
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        Una sola imagen vigente para todos los clientes que elijan pago por QR (Yape, BNB, Banco Unión, etc.).
        Subir una nueva imagen reemplaza la anterior.
      </p>

      <div className="mt-3 grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--nuna-border)] bg-stone-50 p-2">
          {currentUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUrl}
              alt="Imagen QR de pago actual"
              className="h-auto max-h-64 w-full rounded-lg object-contain"
            />
          ) : (
            <p className="px-3 text-center text-xs text-stone-600">
              Aún no hay una imagen QR configurada. El pago por QR permanecerá deshabilitado en el checkout.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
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
          <label
            htmlFor="payment-qr-file"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--nuna-border)] bg-stone-50 px-4 py-3 text-sm font-semibold hover:bg-stone-100"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Elegir imagen QR (JPG, PNG o WebP)
          </label>
          <input
            ref={inputRef}
            id="payment-qr-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => handleSelect(event.target.files?.[0] ?? null)}
          />
          <p className="text-xs text-stone-600">
            {selected ? `Seleccionada: ${selected.name}` : 'Tamaño máximo: 5 MB.'}
          </p>
          <div>
            <Button onClick={handleUpload} disabled={pending || !selected}>
              {pending ? 'Subiendo…' : currentUrl ? 'Reemplazar QR' : 'Subir QR'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
