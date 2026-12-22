import { Coffee, Heart } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';
import type { CreatorProfileDto } from '@/modules/catalog/catalog.types';

export function CreatorProfileSection({ creator }: { creator: CreatorProfileDto | null }) {
  const name = creator?.name || 'Equipo Nuna Coffee';
  const bio = creator?.bio || COPY.about.creatorFallbackBio;
  return (
    <section aria-labelledby="creator-title" className="rounded-2xl border border-[var(--nuna-border)] bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 text-[var(--nuna-caramel-dark)]" aria-hidden="true" />
        <h2 id="creator-title" className="text-xl font-bold">
          {COPY.about.creatorTitle}
        </h2>
      </div>
      <div className="mt-3 flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--nuna-espresso)] text-white" aria-hidden="true">
          <Coffee className="h-5 w-5" />
        </span>
        <div>
          <p className="text-base font-bold">{name}</p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-700">{bio}</p>
        </div>
      </div>
    </section>
  );
}
