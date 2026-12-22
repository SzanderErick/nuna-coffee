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
    <header className="sticky top-0 z-30 border-b border-[var(--nuna-border)] bg-[var(--nuna-cream)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-[var(--nuna-espresso)]">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nuna-espresso)] text-white">
            <Coffee className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-base">{COPY.brand}</span>
            <span className="block text-[11px] font-medium text-stone-600">Potosí, Bolivia</span>
          </span>
        </Link>
        <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
          <Link href="/" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-stone-200/70">
            {COPY.nav.menu}
          </Link>
          <Link href="/nosotros" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-stone-200/70">
            {COPY.nav.about}
          </Link>
          {onOpenCart ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex items-center gap-1.5 rounded-lg bg-[var(--nuna-espresso)] px-3 py-2 text-sm font-semibold text-white hover:bg-stone-800"
              aria-label={`${COPY.nav.cart}${cartCount > 0 ? `, ${cartCount} productos` : ''}`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{COPY.nav.cart}</span>
              {cartCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--nuna-caramel)] px-1 text-[11px] font-bold text-white">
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
