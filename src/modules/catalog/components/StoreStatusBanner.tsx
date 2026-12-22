import { Clock, MapPin, MessageCircle, Truck, Store } from 'lucide-react';
import Link from 'next/link';
import { COPY } from '@/lib/copy/es-BO';
import { buildStoreContactWhatsAppUrl } from '@/lib/domain/whatsapp';
import { Badge } from '@/components/ui/Badge';
import type { PublicStoreStatus } from '../catalog.types';

export function StoreStatusBanner({ store }: { store: PublicStoreStatus }) {
  const contactUrl = buildStoreContactWhatsAppUrl(store.whatsappNumber);
  const open = store.isOpenNow;
  return (
    <section aria-label="Información de la tienda" className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={open ? 'success' : 'danger'}>
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-current" aria-hidden="true" />
          {open ? COPY.store.openNow : COPY.store.closedNow}
        </Badge>
        <Badge tone={store.deliveryEnabled ? 'info' : 'neutral'}>
          <Truck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          {store.deliveryEnabled ? COPY.store.deliveryAvailable : COPY.store.pickupOnly}
        </Badge>
        {store.acceptingOrders ? null : <Badge tone="warning">Pedidos pausados</Badge>}
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
          <div>
            <dt className="font-semibold">{COPY.store.addressLabel}</dt>
            <dd className="text-stone-700">{store.address} · Potosí, Bolivia</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
          <div>
            <dt className="font-semibold">{COPY.store.hoursLabel}</dt>
            <dd className="text-stone-700">{store.hoursSummary ?? COPY.store.hoursValue}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
          <div>
            <dt className="font-semibold">WhatsApp</dt>
            <dd>
              <a
                className="font-medium text-[var(--nuna-caramel-dark)] underline underline-offset-2"
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {store.whatsappNumber}
              </a>
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Store className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
          <div>
            <dt className="font-semibold">Conoce más</dt>
            <dd>
              <Link className="font-medium text-[var(--nuna-caramel-dark)] underline underline-offset-2" href="/nosotros">
                Nosotros / Perfil del Creador
              </Link>
            </dd>
          </div>
        </div>
      </dl>

      {!store.orderingAvailable ? (
        <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {COPY.store.closedBanner}
        </p>
      ) : null}
    </section>
  );
}
