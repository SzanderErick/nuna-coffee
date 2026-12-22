'use client';

import { Coffee, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { COPY } from '@/lib/copy/es-BO';

export function StoreHeader({
  cartCount = 0,
  onOpenCart,
}: {
  cartCount?: number;
  onOpenCart?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--nuna-border)]/80 bg-[#EFE6DA]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2A1A14] text-[#C68B59] shadow-sm">
            <Coffee className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-[#2A1A14] sm:text-xl">
              {COPY.brand}
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A5A36] sm:block">
              Café de especialidad
            </span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-0.5 sm:gap-2">
          <Link
            href="/"
            className="rounded-full px-2 py-2 text-xs font-semibold text-[#2A1A14] transition hover:bg-[#F6EFE6] sm:px-3 sm:text-sm"
          >
            {COPY.nav.menu}
          </Link>
          <Link
            href="/nosotros"
            className="inline-flex rounded-full px-2 py-2 text-xs font-semibold text-[#2A1A14] transition hover:bg-[#F6EFE6] sm:px-3 sm:text-sm"
          >
            {COPY.nav.about}
          </Link>
          <Link
            href="/mis-pedidos"
            className="inline-flex rounded-full px-2 py-2 text-xs font-semibold text-[#2A1A14] transition hover:bg-[#F6EFE6] sm:px-3 sm:text-sm"
          >
            Mis pedidos
          </Link>
          {onOpenCart ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#2A1A14] px-3 py-2 text-xs font-bold text-[#FAF6F1] shadow-sm transition hover:bg-[#3B231A] active:scale-[0.98] sm:px-4 sm:text-sm"
              aria-label={`${COPY.nav.cart}${cartCount > 0 ? `, ${cartCount} productos` : ''}`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{COPY.nav.cart}</span>
              {cartCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C68B59] px-1 text-[11px] font-bold text-[#2A1A14]">
                  {cartCount}
                </span>
              ) : null}
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
