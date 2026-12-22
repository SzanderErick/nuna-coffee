'use client';

import { Search, X } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';

export function SearchBar({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
        aria-hidden="true"
      />
      <label htmlFor="menu-search" className="sr-only">
        Buscar productos
      </label>
      <input
        id="menu-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={COPY.menu.searchPlaceholder}
        className="w-full rounded-xl border border-[var(--nuna-border)] bg-white py-2.5 pl-9 pr-10 text-sm placeholder:text-stone-400"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={COPY.menu.clearSearch}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-stone-600 hover:bg-stone-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
