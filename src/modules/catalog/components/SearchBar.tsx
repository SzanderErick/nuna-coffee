'use client';

import { Search, X } from 'lucide-react';
import { COPY } from '@/lib/copy/es-BO';

export function SearchBar({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A5A36]"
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
        className="w-full rounded-full border border-[var(--nuna-border)] bg-[#F6EFE6] py-3 pl-11 pr-11 text-sm text-[#2A1A14] shadow-[0_2px_10px_rgba(42,26,20,0.04)] placeholder:text-stone-500 focus:border-[#C68B59] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={COPY.menu.clearSearch}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-stone-600 transition hover:bg-stone-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
