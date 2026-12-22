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
  const tabs = [
    { id: 'all', name: COPY.menu.allCategories },
    ...categories.map((category) => ({ id: category.id, name: category.name })),
  ];
  return (
    <div
      role="tablist"
      aria-label="Categorías del menú"
      className="flex gap-2 overflow-x-auto px-0.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const active = selected === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(tab.id)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 ease-out ${
              active
                ? 'scale-[1.02] border-[#2A1A14] bg-[#2A1A14] text-[#FAF6F1] shadow-md'
                : 'border-[var(--nuna-border)] bg-[#F6EFE6] text-[#2A1A14] hover:border-[#C68B59] hover:bg-[#E6D8C7]'
            }`}
          >
            {tab.name}
          </button>
        );
      })}
    </div>
  );
}
