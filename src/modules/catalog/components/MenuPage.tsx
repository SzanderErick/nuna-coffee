'use client';

import { useMemo, useState } from 'react';
import { COPY } from '@/lib/copy/es-BO';
import { normalizeSearchText } from '@/lib/domain/normalizers';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { useMenu } from '../catalog.hooks';
import type { PublicProduct } from '../catalog.types';
import { StoreHeader } from './StoreHeader';
import { HeroSection } from './HeroSection';
import { StoreFooter } from './StoreFooter';
import { CategoryTabs } from './CategoryTabs';
import { SearchBar } from './SearchBar';
import { ProductCard } from './ProductCard';
import { ProductDetailDialog, type ConfiguredProductInput } from './ProductDetailDialog';
import { CartDrawer } from '@/modules/cart/components/CartDrawer';
import { selectCartCount, useCartStore } from '@/modules/cart/cart.store';

export function MenuPage() {
  const { data, isLoading, isError, refetch } = useMenu();
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const cartCount = useCartStore(selectCartCount);
  const addItem = useCartStore((state) => state.addItem);

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    const term = normalizeSearchText(search);
    return data.categories
      .filter((category) => categoryId === 'all' || category.id === categoryId)
      .map((category) => ({
        ...category,
        products: category.products.filter((product) => {
          if (!term) return true;
          const haystack = normalizeSearchText(`${product.name} ${product.description ?? ''}`);
          return haystack.includes(term);
        }),
      }));
  }, [data, categoryId, search]);

  const hasResults = filteredCategories.some((category) => category.products.length > 0);

  const handleAddToCart = (input: ConfiguredProductInput) => {
    const result = addItem(input);
    if (!result.ok) {
      setCartNotice(COPY.cart.lineLimitReached);
      return;
    }
    setCartNotice(`${input.productName} se agregó al carrito.`);
  };

  return (
    <div className="min-h-dvh bg-[var(--nuna-cream)]">
      <StoreHeader cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />
      <main
        id="contenido"
        className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-5 sm:px-6 sm:pt-7"
      >
        {isLoading ? (
          <div className="flex flex-col gap-6" aria-busy="true" aria-label={COPY.menu.loadingMenu}>
            <Skeleton className="h-72 w-full rounded-3xl sm:h-96" />
            <div className="flex flex-col gap-3">
              <Skeleton className="h-12 w-full rounded-full" />
              <div className="flex gap-2">
                <Skeleton className="h-10 w-24 rounded-full" />
                <Skeleton className="h-10 w-28 rounded-full" />
                <Skeleton className="h-10 w-24 rounded-full" />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-80 w-full rounded-2xl" />
              <Skeleton className="h-80 w-full rounded-2xl" />
              <Skeleton className="h-80 w-full rounded-2xl" />
            </div>
          </div>
        ) : isError || !data ? (
          <div className="rounded-2xl border border-[var(--nuna-border)] bg-white/70 px-5 py-8">
            <p className="mb-3 text-sm text-stone-700">{COPY.menu.menuError}</p>
            <ErrorState message={COPY.menu.menuError} onRetry={() => void refetch()} />
          </div>
        ) : (
          <>
            <HeroSection store={data.store} />

            <section id="menu" aria-labelledby="menu-title" className="scroll-mt-24 flex flex-col gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--nuna-caramel-dark)]">
                  Menú
                </p>
                <h2
                  id="menu-title"
                  className="mt-1 font-serif text-3xl font-bold tracking-tight text-[var(--nuna-espresso)] sm:text-4xl"
                >
                  Elige tu favorito
                </h2>
              </div>
              <SearchBar value={search} onChange={setSearch} />
              <CategoryTabs
                categories={data.categories}
                selected={categoryId}
                onSelect={setCategoryId}
              />
            </section>

            {cartNotice ? (
              <p
                role="status"
                aria-live="polite"
                className="rounded-full border border-[#C68B59]/30 bg-[#2A1A14] px-4 py-2 text-sm font-medium text-[#FAF6F1] shadow-sm"
              >
                {cartNotice}
              </p>
            ) : null}

            {!hasResults ? (
              <EmptyState
                title={COPY.menu.emptySearch}
                description="Prueba con otro nombre o revisa todas las categorías."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setCategoryId('all');
                    }}
                  >
                    {COPY.menu.clearSearch}
                  </Button>
                }
              />
            ) : (
              <div className="flex flex-col gap-10">
                {filteredCategories.map((category) =>
                  category.products.length === 0 ? null : (
                    <section key={category.id} aria-labelledby={`category-${category.id}`}>
                      <div className="mb-4 flex items-end justify-between gap-3">
                        <h2
                          id={`category-${category.id}`}
                          className="font-serif text-2xl font-bold tracking-tight text-[var(--nuna-espresso)]"
                        >
                          {category.name}
                        </h2>
                        <span className="text-xs font-medium text-stone-500">
                          {category.products.length}{' '}
                          {category.products.length === 1 ? 'opción' : 'opciones'}
                        </span>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {category.products.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onSelect={(selected) => setSelectedProduct(selected)}
                          />
                        ))}
                      </div>
                    </section>
                  ),
                )}
              </div>
            )}
          </>
        )}
      </main>

      <StoreFooter store={data?.store ?? null} />

      <ProductDetailDialog
        product={selectedProduct}
        open={selectedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
        onAddToCart={handleAddToCart}
      />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
}
