import { ArrowDown, Clock, MapPin, MessageCircle } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { toWhatsAppDigits } from '@/lib/domain/normalizers';
import type { PublicStoreStatus } from '../catalog.types';

export function HeroSection({ store }: { store: PublicStoreStatus }) {
  const whatsappDigits = toWhatsAppDigits(store.whatsappNumber);
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2A1A14] via-[#3B231A] to-[#2A1A14] px-5 py-8 text-[#FAF6F1] shadow-[0_18px_50px_rgba(42,26,20,0.22)] sm:px-8 sm:py-11 lg:px-12 lg:py-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(198,139,89,0.32),transparent_50%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full border border-[#C68B59]/20 bg-[#C68B59]/5"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 top-16 h-40 w-40 rounded-full border border-[#FAF6F1]/10"
      />

      <div className="relative z-10 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C68B59] sm:text-xs">
          Nuna Coffee · Potosí, Bolivia
        </p>
        <h1
          id="hero-title"
          className="mt-3 font-serif text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
        >
          Café de especialidad en el corazón de Potosí
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F3E9DF]/90 sm:text-base">
          Café recién preparado, opciones para acompañar y pedidos fáciles para recoger o recibir en
          tu puerta. Hecho con calma, como en casa.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="#menu"
            className="inline-flex items-center gap-2 rounded-full bg-[#C68B59] px-5 py-3 text-sm font-bold text-[#2A1A14] shadow-sm transition hover:bg-[#D6A377] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6F1]"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
            Ver menú
          </a>
          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#FAF6F1]/25 bg-white/5 px-4 py-3 text-sm font-semibold text-[#FAF6F1] transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6F1]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Escríbenos por WhatsApp
          </a>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              store.isOpenNow
                ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-100'
                : 'border-red-300/30 bg-red-400/15 text-red-100'
            }`}
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {store.isOpenNow ? COPY.store.openNow : COPY.store.closedNow}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C68B59]/40 bg-[#C68B59]/15 px-3 py-1 text-xs font-bold text-[#F1D8BF]">
            {store.deliveryEnabled ? COPY.store.deliveryAvailable : COPY.store.pickupOnly}
          </span>
        </div>
      </div>

      <div className="relative z-10 mt-7 grid gap-3 border-t border-white/10 pt-5 text-sm text-[#F3E9DF]/85 sm:grid-cols-3">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C68B59]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">Dirección</p>
            <p>{store.address} · Potosí, Bolivia</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C68B59]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">Horario</p>
            <p>{COPY.store.hoursValue}</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C68B59]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">WhatsApp</p>
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#C68B59]/60 underline-offset-4 hover:text-white"
            >
              {store.whatsappNumber}
            </a>
          </div>
        </div>
      </div>

      {!store.orderingAvailable ? (
        <p
          role="status"
          className="relative z-10 mt-5 rounded-xl border border-[#C68B59]/30 bg-white/10 px-4 py-3 text-sm font-medium text-[#FAF6F1]"
        >
          {COPY.store.closedBanner}
        </p>
      ) : null}
    </section>
  );
}
