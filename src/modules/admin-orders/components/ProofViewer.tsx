import { ExternalLink, FileImage } from 'lucide-react';

export function ProofViewer({
  hasPaymentProof,
  paymentProofUrl,
  paymentProofMimeType,
  showPreview = false,
}: {
  hasPaymentProof: boolean;
  paymentProofUrl: string | null;
  paymentProofMimeType?: string | null;
  showPreview?: boolean;
}) {
  if (!hasPaymentProof) return null;
  if (!paymentProofUrl) {
    return (
      <p className="text-xs font-medium text-stone-600">
        Comprobante recibido. Vuelve a abrir el detalle para generar un enlace nuevo.
      </p>
    );
  }
  const isImage = (paymentProofMimeType ?? 'image/').startsWith('image/');
  return (
    <div className="flex flex-col gap-2">
      <a
        href={paymentProofUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        Ver comprobante
      </a>
      {showPreview && isImage ? (
        <figure className="max-w-sm overflow-hidden rounded-xl border border-[var(--nuna-border)] bg-stone-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={paymentProofUrl}
            alt="Comprobante de pago por QR"
            className="h-auto max-h-96 w-full rounded-lg object-contain"
          />
          <figcaption className="mt-1 flex items-center gap-1 text-xs text-stone-600">
            <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
            Enlace privado temporal (máximo 10 minutos).
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}
