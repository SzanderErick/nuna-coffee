'use client';

import { Clock, MapPin, MessageCircle, Truck } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import { buildStoreContactWhatsAppUrl } from '@/lib/domain/whatsapp';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import { useStoreStatus } from '@/modules/catalog/catalog.hooks';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { CreatorProfileSection } from './CreatorProfileSection';

export function AboutPage() {
  const { data: store, isLoading, isError, refetch } = useStoreStatus();

  return (
    <div className="min-h-dvh">
      <StoreHeader />
      <main id="contenido" className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
        <header>
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--nuna-caramel-dark)]">
            {COPY.brand}
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">{COPY.about.title}</h1>
          <p className="mt-1 text-base text-stone-700">{COPY.about.subtitle}</p>
        </header>

        <section aria-labelledby="story-title" className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-5 shadow-sm">
          <h2 id="story-title" className="text-xl font-bold">
            {COPY.about.storyTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">{COPY.about.story}</p>
        </section>

        {isLoading ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : isError || !store ? (
          <ErrorState message="No pudimos cargar los datos de la tienda." onRetry={() => void refetch()} />
        ) : (
          <>
            <CreatorProfileSection creator={store.creator} />
            <section aria-labelledby="visit-title" className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-5 shadow-sm">
              <h2 id="visit-title" className="text-xl font-bold">
                {COPY.about.visitTitle}
              </h2>
              <dl className="mt-3 grid gap-3 text-sm">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold">{COPY.about.addressLabel}</dt>
                    <dd className="text-stone-700">{store.address} · Potosí, Bolivia</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold">{COPY.about.hoursLabel}</dt>
                    <dd className="text-stone-700">{store.hoursSummary ?? COPY.store.hoursValue}</dd>
                    <dd className="mt-1">
                      <Badge tone={store.isOpenNow ? 'success' : 'danger'}>
                        {store.isOpenNow ? COPY.store.openNow : COPY.store.closedNow}
                      </Badge>
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold">{COPY.about.whatsappLabel}</dt>
                    <dd>
                      <a
                        href={buildStoreContactWhatsAppUrl(store.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--nuna-caramel-dark)] underline underline-offset-2"
                      >
                        {store.whatsappNumber}
                      </a>
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold">{COPY.about.deliveryLabel}</dt>
                    <dd className="text-stone-700">
                      {store.deliveryEnabled ? COPY.about.deliveryOn : COPY.about.deliveryOff}
                    </dd>
                  </div>
                </div>
              </dl>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
