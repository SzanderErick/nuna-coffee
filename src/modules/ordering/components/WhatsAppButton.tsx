import { MessageCircle } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';

export function WhatsAppButton({
  whatsappUrl,
  paymentMethod,
}: {
  whatsappUrl: string;
  paymentMethod: 'CASH_ON_PICKUP' | 'QR';
}) {
  const label =
    paymentMethod === 'QR' ? COPY.confirmation.whatsappSendProof : COPY.confirmation.whatsappWrite;
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-4 py-3 text-sm font-bold text-white hover:bg-[#0e6b60] sm:w-auto"
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      {label}
    </a>
  );
}
