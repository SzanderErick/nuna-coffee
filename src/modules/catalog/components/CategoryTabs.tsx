'use client';

import { COPY } from '@/lib/copy/es-BO';
import type { PublicCategory } from '../catalog.types';

export function CategoryTabs({
  categories,
  selected,
  onSelect,
}: {
  categories: PublicCategory[];
  selected: string;
  onSelect: (categoryId: string) => void;
}) {
  const tabs = [{ id: 'all', name: COPY.menu.allCategories }, ...categories.map((c) => ({ id: c.id, name: c.name }))];
  return (
    <div role="tablist" aria-label="Categorías del menú" className="flex gap-2 overflow-x-auto pb-1">
      {tabs.map((tab) => {
        const active = selected === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(tab.id)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              active
                ? 'border-[var(--nuna-espresso)] bg-[var(--nuna-espresso)] text-white'
                : 'border-[var(--nuna-border)] bg-white text-[var(--nuna-espresso)] hover:bg-stone-100'
            }`}
          >
            {tab.name}
          </button>
        );
      })}
    </div>
  );
}
