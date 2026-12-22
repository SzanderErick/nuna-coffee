import Link from 'next/link';
import { Clock, Coffee, MapPin, MessageCircle } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { buildStoreContactWhatsAppUrl } from '@/lib/domain/whatsapp';
import type { PublicStoreStatus } from '../catalog.types';

export function StoreFooter({ store }: { store: PublicStoreStatus | null }) {
  const contactUrl = store ? buildStoreContactWhatsAppUrl(store.whatsappNumber) : null;
  return (
    <footer className="mt-6 border-t border-[var(--nuna-border)] bg-[#2A1A14] text-[#F3E9DF]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C68B59]/40 bg-[#C68B59]/15 text-[#C68B59]">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="font-serif text-2xl font-bold tracking-tight">Nuna Coffee</p>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#F3E9DF]/70">
            Café de especialidad en Potosí, preparado con calma y pensado para compartir.
          </p>
        </div>

        <div className="flex flex-col gap-3 text-sm">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C68B59]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Dirección</p>
              <p className="text-[#F3E9DF]/75">Renato Prada 20</p>
              <p className="text-[#F3E9DF]/75">entre Eduardo Pérez y G. Pacheco</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C68B59]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Horario</p>
              <p className="text-[#F3E9DF]/75">
                Horario: {store?.hoursSummary ?? COPY.store.hoursValue}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 text-sm">
          <p className="font-semibold text-white">Contacto</p>
          {store && contactUrl ? (
            <a
              href={contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C68B59]/40 bg-[#C68B59]/10 px-4 py-2 font-semibold text-[#F1D8BF] transition hover:bg-[#C68B59]/20"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Contáctanos: {store.whatsappNumber}
            </a>
          ) : (
            <p className="text-[#F3E9DF]/70">Escríbenos por WhatsApp desde el menú.</p>
          )}
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <Link href="/nosotros" className="text-[#F3E9DF]/80 underline underline-offset-4 hover:text-white">
              {COPY.about.title}
            </Link>
            <Link href="/" className="text-[#F3E9DF]/80 underline underline-offset-4 hover:text-white">
              {COPY.nav.menu}
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#F3E9DF]/50 sm:px-6">
        © {new Date().getFullYear()} Nuna Coffee · Potosí, Bolivia
      </div>
    </footer>
  );
}
